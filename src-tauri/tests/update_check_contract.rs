//! In-app update (FR111, AD-74): check, download and install against a fake HTTP server that
//! counts requests per path, signed fixture packages for the download and signature cases, plus a
//! source scan that nothing under the update code writes a file or starts a process.

use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::TcpListener;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use tauri::Manager as _;
use tauri::test::{MockRuntime, mock_builder, mock_context, noop_assets};
use tauri_plugin_updater::UpdaterExt as _;
use thoixao_lib::commands::config::put_config;
use thoixao_lib::commands::update::{
    UpdateCheckWire, open_release_page, run_update_check, run_update_download, run_update_install,
};
use thoixao_lib::core::i18n::MessageKey;
use thoixao_lib::core::store::{Store, StoreSpec, Tuning};
use thoixao_lib::core::update::PendingUpdate;

#[path = "support/boundary_scan.rs"]
#[allow(dead_code)] // shared module: not every helper is used in this file
mod boundary_scan;
use boundary_scan::{code_lines, rust_sources, src_root, without_test_modules};

const FIXTURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fixtures/update");

fn fixture(name: &str) -> Vec<u8> {
    std::fs::read(format!("{FIXTURES}/{name}")).unwrap_or_else(|e| panic!("fixture {name}: {e}"))
}

fn fixture_text(name: &str) -> String {
    String::from_utf8(fixture(name))
        .expect("utf-8 fixture")
        .trim()
        .to_owned()
}

const PUBKEY: &str = "dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk6IDMzNTYwMDlDMkU2QTIyRDEKUldUUkltb3VuQUJXTXprbVZGTVVlcCtKdWgrNCsrR1ZYUjJxVE1vMjl4WXNJWG90eTQrRENxbmsK";

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

fn temp_dir() -> PathBuf {
    let dir = std::env::temp_dir().join(format!(
        "thoixao-update-{}-{}",
        std::process::id(),
        NEXT_DIR.fetch_add(1, Ordering::Relaxed)
    ));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).expect("temp dir");
    dir
}

fn open_store(dir: &std::path::Path) -> Store {
    Store::open(StoreSpec {
        tuning: Tuning {
            checkpoint_tick: Duration::from_millis(50),
            idle_before_passive: Duration::from_secs(3600),
            wal_threshold_bytes: u64::MAX,
            ..Tuning::default()
        },
        ..StoreSpec::global(dir.join("global.db"))
    })
    .expect("open global store")
}

enum Reply {
    Body(&'static str, Vec<u8>),
    /// Announces the whole body, sends only the first `usize` bytes, then drops the connection.
    Cut(Vec<u8>, usize),
}

struct Fake {
    base: String,
    routes: Arc<Mutex<HashMap<String, Arc<Reply>>>>,
    paths: Arc<Mutex<Vec<String>>>,
}

impl Fake {
    fn start() -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").expect("bind");
        let base = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
        let routes: Arc<Mutex<HashMap<String, Arc<Reply>>>> = Arc::default();
        let paths: Arc<Mutex<Vec<String>>> = Arc::default();
        let (served, seen) = (routes.clone(), paths.clone());
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let Ok(mut stream) = stream else { return };
                let mut buf = [0u8; 4096];
                let n = stream.read(&mut buf).unwrap_or(0);
                let head = String::from_utf8_lossy(&buf[..n]);
                let path = head
                    .lines()
                    .next()
                    .and_then(|l| l.split_whitespace().nth(1))
                    .unwrap_or("")
                    .to_owned();
                seen.lock().unwrap().push(path.clone());
                let reply = served
                    .lock()
                    .unwrap()
                    .get(&path)
                    .cloned()
                    .unwrap_or_else(|| Arc::new(Reply::Body("404 Not Found", Vec::new())));
                let (status, body, sent) = match &*reply {
                    Reply::Body(status, body) => (*status, body, body.len()),
                    Reply::Cut(body, sent) => ("200 OK", body, *sent),
                };
                let head = format!(
                    "HTTP/1.1 {status}\r\nContent-Type: application/octet-stream\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
                    body.len()
                );
                let _ = stream.write_all(head.as_bytes());
                let _ = stream.write_all(&body[..sent]);
                let _ = stream.flush();
            }
        });
        Self {
            base,
            routes,
            paths,
        }
    }

    fn route(&self, path: &str, status: &'static str, body: String) {
        self.serve(path, Reply::Body(status, body.into_bytes()));
    }

    fn serve(&self, path: &str, reply: Reply) {
        self.routes
            .lock()
            .unwrap()
            .insert(path.to_owned(), Arc::new(reply));
    }

    fn hits(&self, path: &str) -> usize {
        self.paths
            .lock()
            .unwrap()
            .iter()
            .filter(|p| *p == path)
            .count()
    }

    fn total_hits(&self) -> usize {
        self.paths.lock().unwrap().len()
    }

    fn latest_json(&self, version: &str) -> String {
        self.manifest(version, Some("c2lnbmF0dXJl"))
    }

    fn manifest(&self, version: &str, signature: Option<&str>) -> String {
        let mut entry = serde_json::json!({ "url": format!("{}/package.tar.gz", self.base) });
        if let Some(signature) = signature {
            entry["signature"] = signature.into();
        }
        serde_json::json!({
            "version": version,
            "platforms": {
                "darwin-x86_64": entry,
                "darwin-aarch64": entry,
                "windows-x86_64": entry,
                "linux-x86_64": entry,
            }
        })
        .to_string()
    }
}

struct Harness {
    app: tauri::App<MockRuntime>,
    dir: PathBuf,
}

impl Harness {
    fn new() -> Self {
        Self::with_pubkey(PUBKEY)
    }

    fn with_pubkey(pubkey: &str) -> Self {
        let mut context = mock_context(noop_assets());
        context.config_mut().plugins.0.insert(
            "updater".to_owned(),
            serde_json::json!({
                "pubkey": pubkey,
                "endpoints": ["http://127.0.0.1:9/never-used"],
                "dangerousInsecureTransportProtocol": true,
            }),
        );
        let app = mock_builder()
            .plugin(tauri_plugin_updater::Builder::new().build())
            .build(context)
            .expect("mock app");
        let dir = temp_dir();
        app.manage(open_store(&dir));
        app.manage(PendingUpdate::default());
        Self { app, dir }
    }

    fn current(&self) -> String {
        self.app.package_info().version.to_string()
    }

    fn check(&self, fake: &Fake) -> Result<UpdateCheckWire, thoixao_lib::core::i18n::IpcError> {
        let updater = self
            .app
            .handle()
            .updater_builder()
            .endpoints(vec![format!("{}/latest.json", fake.base).parse().unwrap()])
            .unwrap()
            .build()
            .expect("updater");
        let store = self.app.state::<Store>();
        let pending = self.app.state::<PendingUpdate>();
        tauri::async_runtime::block_on(run_update_check(
            Some(&store),
            &updater,
            &self.current(),
            &pending,
        ))
    }
}

impl Drop for Harness {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

#[test]
fn nothing_runs_until_a_command_is_called() {
    let fake = Fake::start();
    fake.route("/latest.json", "200 OK", fake.latest_json("9.9.9"));
    let _harness = Harness::new();
    std::thread::sleep(Duration::from_millis(200));
    assert_eq!(fake.total_hits(), 0);
}

#[test]
fn a_newer_manifest_is_reported_and_no_package_byte_is_requested() {
    let fake = Fake::start();
    fake.route("/latest.json", "200 OK", fake.latest_json("9.9.9"));
    let harness = Harness::new();
    assert_eq!(
        harness.check(&fake).unwrap(),
        UpdateCheckWire::Available {
            latest: "9.9.9".to_owned()
        }
    );
    assert_eq!(fake.hits("/latest.json"), 1);
    assert_eq!(fake.hits("/package.tar.gz"), 0);
    let pending = harness.app.state::<PendingUpdate>();
    assert!(pending.has_update());
    assert!(!pending.has_bytes());
}

#[test]
fn the_running_version_in_the_manifest_is_up_to_date() {
    let fake = Fake::start();
    let harness = Harness::new();
    let current = harness.current();
    fake.route("/latest.json", "200 OK", fake.latest_json(&current));
    assert_eq!(
        harness.check(&fake).unwrap(),
        UpdateCheckWire::UpToDate { current }
    );
    assert!(!harness.app.state::<PendingUpdate>().has_update());
}

#[test]
fn a_missing_or_unreadable_manifest_is_an_update_failed_error_with_the_plugin_text() {
    let fake = Fake::start();
    let harness = Harness::new();
    let err = harness.check(&fake).unwrap_err();
    assert_eq!(err.code(), "update.failed");
    assert_eq!(err.message_key(), MessageKey::UpdateFailed);
    assert!(err.retryable());

    fake.route("/latest.json", "200 OK", "not json".to_owned());
    let err = harness.check(&fake).unwrap_err();
    assert_eq!(err.code(), "update.failed");
}

#[test]
fn the_switch_off_refuses_the_check_and_opens_zero_connections() {
    let fake = Fake::start();
    fake.route("/latest.json", "200 OK", fake.latest_json("9.9.9"));
    let harness = Harness::new();
    let store = harness.app.state::<Store>();
    put_config(Some(&store), "app_config", "update_check_enabled", "off").expect("write switch");
    let err = harness.check(&fake).unwrap_err();
    assert_eq!(err.code(), "update.disabled");
    assert_eq!(fake.total_hits(), 0);

    put_config(Some(&store), "app_config", "update_check_enabled", "").expect("clear switch");
    assert!(harness.check(&fake).is_ok());
    assert_eq!(fake.hits("/latest.json"), 1, "empty value reads as on");
}

#[test]
fn a_missing_store_is_a_store_error_not_a_connection() {
    let fake = Fake::start();
    let harness = Harness::new();
    let updater = harness
        .app
        .handle()
        .updater_builder()
        .endpoints(vec![format!("{}/latest.json", fake.base).parse().unwrap()])
        .unwrap()
        .build()
        .expect("updater");
    let pending = PendingUpdate::default();
    let err = tauri::async_runtime::block_on(run_update_check(
        None,
        &updater,
        &harness.current(),
        &pending,
    ))
    .unwrap_err();
    assert_eq!(err.code(), "store.open_failed");
    assert_eq!(fake.total_hits(), 0);
}

#[test]
fn install_without_a_downloaded_package_never_calls_the_installer() {
    let fake = Fake::start();
    fake.route("/latest.json", "200 OK", fake.latest_json("9.9.9"));
    let harness = Harness::new();
    let pending = harness.app.state::<PendingUpdate>();
    let calls = std::cell::Cell::new(0);
    let installer = |_: &tauri_plugin_updater::Update, _: &[u8]| {
        calls.set(calls.get() + 1);
        Ok(())
    };

    let err = run_update_install(&pending, installer).unwrap_err();
    assert_eq!(err.code(), "update.failed");

    harness.check(&fake).unwrap();
    assert!(run_update_install(&pending, installer).is_err());
    assert_eq!(calls.get(), 0, "found but not downloaded");
}

fn signed_harness(fake: &Fake, signature: Option<&str>, package: Reply) -> Harness {
    fake.route("/latest.json", "200 OK", fake.manifest("9.9.9", signature));
    fake.serve("/package.tar.gz", package);
    let harness = Harness::with_pubkey(&fixture_text("test-key.pub"));
    harness.check(fake).expect("a newer manifest is found");
    harness
}

fn download(
    harness: &Harness,
    progress: &mut Vec<(u64, Option<u64>)>,
) -> Result<(), thoixao_lib::core::i18n::IpcError> {
    let pending = harness.app.state::<PendingUpdate>();
    let store = harness.app.state::<Store>();
    tauri::async_runtime::block_on(run_update_download(
        Some(&store),
        &pending,
        |done, total| {
            progress.push((done, total));
        },
    ))
}

fn install_calls(harness: &Harness) -> (usize, bool) {
    let pending = harness.app.state::<PendingUpdate>();
    let calls = std::cell::Cell::new(0);
    let outcome = run_update_install(&pending, |_, _| {
        calls.set(calls.get() + 1);
        Ok(())
    });
    (calls.get(), outcome.is_ok())
}

#[test]
fn a_package_signed_by_the_fixture_key_downloads_with_progress_and_installs_once() {
    let fake = Fake::start();
    let package = fixture("package.bin");
    let signature = fixture_text("package.bin.sig");
    let harness = signed_harness(
        &fake,
        Some(&signature),
        Reply::Body("200 OK", package.clone()),
    );
    assert_eq!(
        fake.hits("/package.tar.gz"),
        0,
        "a check never fetches the package"
    );

    let mut progress = Vec::new();
    download(&harness, &mut progress).expect("download");
    assert_eq!(fake.hits("/package.tar.gz"), 1);
    let len = package.len() as u64;
    assert_eq!(progress.last(), Some(&(len, Some(len))));
    assert!(
        progress.len() >= 2,
        "a package over 512 KiB reports more than once: {progress:?}"
    );
    assert!(progress.windows(2).all(|w| w[0].0 <= w[1].0));
    assert!(harness.app.state::<PendingUpdate>().has_bytes());

    assert_eq!(install_calls(&harness), (1, true));
}

#[test]
fn a_signature_from_another_key_is_refused_and_the_installer_never_runs() {
    let fake = Fake::start();
    let other = fixture_text("package.bin.other-key.sig");
    let harness = signed_harness(
        &fake,
        Some(&other),
        Reply::Body("200 OK", fixture("package.bin")),
    );
    let err = download(&harness, &mut Vec::new()).unwrap_err();
    assert_eq!(err.code(), "update.failed");
    assert!(err.retryable());
    let pending = harness.app.state::<PendingUpdate>();
    assert!(!pending.has_bytes());
    assert!(pending.has_update(), "the found update stays for a retry");
    assert_eq!(install_calls(&harness), (0, false));
}

#[test]
fn a_package_that_does_not_match_its_signature_is_refused() {
    let fake = Fake::start();
    let signature = fixture_text("package.bin.sig");
    let mut tampered = fixture("package.bin");
    tampered[0] ^= 0xff;
    let harness = signed_harness(&fake, Some(&signature), Reply::Body("200 OK", tampered));
    assert!(download(&harness, &mut Vec::new()).is_err());
    assert!(!harness.app.state::<PendingUpdate>().has_bytes());
    assert_eq!(install_calls(&harness), (0, false));
}

#[test]
fn a_manifest_with_no_signature_never_becomes_an_update() {
    let fake = Fake::start();
    fake.route("/latest.json", "200 OK", fake.manifest("9.9.9", None));
    let harness = Harness::with_pubkey(&fixture_text("test-key.pub"));
    let err = harness.check(&fake).unwrap_err();
    assert_eq!(err.code(), "update.failed");
    assert!(!harness.app.state::<PendingUpdate>().has_update());
    assert_eq!(fake.hits("/package.tar.gz"), 0);
    assert_eq!(install_calls(&harness), (0, false));
}

#[test]
fn a_connection_cut_in_the_package_body_fails_and_a_retry_then_succeeds() {
    let fake = Fake::start();
    let package = fixture("package.bin");
    let signature = fixture_text("package.bin.sig");
    let harness = signed_harness(
        &fake,
        Some(&signature),
        Reply::Cut(package.clone(), package.len() / 2),
    );
    let err = download(&harness, &mut Vec::new()).unwrap_err();
    assert_eq!(err.code(), "update.failed");
    let pending = harness.app.state::<PendingUpdate>();
    assert!(!pending.has_bytes());
    assert!(pending.has_update());
    assert_eq!(install_calls(&harness), (0, false));

    fake.serve("/package.tar.gz", Reply::Body("200 OK", package));
    download(&harness, &mut Vec::new()).expect("retry");
    assert_eq!(fake.hits("/package.tar.gz"), 2);
    assert_eq!(install_calls(&harness), (1, true));
}

#[test]
fn the_switch_off_after_a_check_refuses_the_download_and_opens_no_connection() {
    let fake = Fake::start();
    let package = fixture("package.bin");
    let signature = fixture_text("package.bin.sig");
    let harness = signed_harness(&fake, Some(&signature), Reply::Body("200 OK", package));
    let store = harness.app.state::<Store>();
    put_config(Some(&store), "app_config", "update_check_enabled", "off").expect("write switch");
    let err = download(&harness, &mut Vec::new()).unwrap_err();
    assert_eq!(err.code(), "update.disabled");
    assert_eq!(fake.hits("/package.tar.gz"), 0);
    assert!(!harness.app.state::<PendingUpdate>().has_bytes());
}

#[test]
fn download_without_a_checked_update_requests_nothing() {
    let fake = Fake::start();
    let harness = Harness::new();
    let err = download(&harness, &mut Vec::new()).unwrap_err();
    assert_eq!(err.code(), "update.failed");
    assert_eq!(fake.total_hits(), 0);
}

#[test]
fn the_release_page_opens_the_latest_or_a_tag_built_from_a_checked_version() {
    let opened = std::cell::RefCell::new(Vec::<String>::new());
    let open = |url: &str| {
        opened.borrow_mut().push(url.to_owned());
        Ok(())
    };
    open_release_page(None, &open).unwrap();
    open_release_page(Some("0.2.0"), &open).unwrap();
    assert_eq!(
        opened.borrow().as_slice(),
        [
            "https://github.com/vannamhh/ThoiXao/releases/latest",
            "https://github.com/vannamhh/ThoiXao/releases/tag/v0.2.0"
        ]
    );
    for bad in [
        "../x",
        "1.2",
        "v1.2.3",
        "1.2.3.4",
        "1.2.x",
        "",
        "1.2.3/../../x",
        " 1.2.3",
    ] {
        let err = open_release_page(Some(bad), &open).unwrap_err();
        assert_eq!(
            err.message_key(),
            MessageKey::UpdateInvalidVersion,
            "{bad:?}"
        );
    }
    assert_eq!(opened.borrow().len(), 2, "bad patterns opened nothing");
}

const FORBIDDEN: [&str; 9] = [
    "std::fs",
    "tokio::fs",
    "std::process",
    "open_path",
    "File::create",
    "Command::new",
    "include_bytes",
    "tokio::process",
    "OpenOptions",
];

fn update_sources() -> Vec<(String, String)> {
    rust_sources(&src_root())
        .into_iter()
        .filter(|(rel, _)| rel.starts_with("core/update/") || rel == "commands/update.rs")
        .collect()
}

fn forbidden_hits(sources: &[(String, String)]) -> Vec<String> {
    let mut hits = Vec::new();
    for (rel, text) in sources {
        for (line, code) in code_lines(&without_test_modules(text)) {
            if FORBIDDEN.iter().any(|t| code.contains(t)) {
                hits.push(format!("{rel}:{line}  {code}"));
            }
        }
    }
    hits
}

#[test]
fn update_code_never_writes_a_file_or_starts_a_process() {
    let sources = update_sources();
    assert_eq!(
        sources.len(),
        2,
        "scan population: core/update/mod.rs + commands/update.rs"
    );
    let lines: usize = sources.iter().map(|(_, t)| code_lines(t).count()).sum();
    assert!(lines > 50, "scan must read real code lines, read {lines}");
    assert_eq!(forbidden_hits(&sources), Vec::<String>::new());

    let planted = vec![(
        "core/update/mod.rs".to_owned(),
        "fn x() {\n    std::fs::write(\"a\", b\"b\").ok();\n}\n".to_owned(),
    )];
    assert_eq!(
        forbidden_hits(&planted).len(),
        1,
        "positive case: a real write is caught"
    );
    let commented = vec![(
        "core/update/mod.rs".to_owned(),
        "// std::fs::write(\"a\", b\"b\");\nfn x() {}\n".to_owned(),
    )];
    assert!(
        forbidden_hits(&commented).is_empty(),
        "negative case: a comment is not code"
    );
}

//! AD-73 startup order and data copy (Story 10-11, AC2-AC10): every case runs on temp
//! directories through `open_startup_stores`, the function `setup()` calls, or through
//! `migrate_app_data` where the case is about the copy alone.

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

use thoixao_lib::commands::project::LEGACY_DOCUMENTS_SUBFOLDER;
use thoixao_lib::core::identity_migration::{LEGACY_IDENTIFIER, migrate_app_data};
use thoixao_lib::core::library::indexer::WorkQuery;
use thoixao_lib::core::library::meta::{META_SCHEMA_VERSION, WorkMeta};
use thoixao_lib::core::quick_translation::QuickTranslationStore;
use thoixao_lib::core::scope::{load_global_config, save_value};
use thoixao_lib::core::store::{Store, StoreSpec};
use thoixao_lib::{StartupInputs, StartupStores, open_startup_stores};

const DOCUMENTS_SUBFOLDER: &str = "ThoiXao";
const NEW_IDENTIFIER: &str = "com.ztavi.thoixao";
const MARKER_KEY: &str = "identity_marker";

static NEXT_DIR: AtomicU64 = AtomicU64::new(0);

struct Sandbox {
    root: PathBuf,
}

impl Sandbox {
    fn new(tag: &str) -> Self {
        let n = NEXT_DIR.fetch_add(1, Ordering::Relaxed);
        let root = std::env::temp_dir().join(format!(
            "thoixao-identity-{}-{}-{}",
            std::process::id(),
            tag,
            n
        ));
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap_or_else(|e| panic!("tao {}: {e}", root.display()));
        Self { root }
    }

    fn data_dir(&self) -> PathBuf {
        self.root.join("data")
    }
    fn legacy(&self) -> PathBuf {
        self.data_dir().join(LEGACY_IDENTIFIER)
    }
    fn new_dir(&self) -> PathBuf {
        self.data_dir().join(NEW_IDENTIFIER)
    }
    fn documents(&self) -> PathBuf {
        self.root.join("documents")
    }
    fn inputs(&self) -> StartupInputs {
        StartupInputs {
            data_dir: Some(self.data_dir()),
            app_data_dir: Some(self.new_dir()),
            document_dir: Some(self.documents()),
            data_dir_override: None,
            library_root_override: None,
        }
    }
}

impl Drop for Sandbox {
    fn drop(&mut self) {
        restore_writable(&self.documents());
        let _ = fs::remove_dir_all(&self.root);
    }
}

fn restore_writable(dir: &Path) {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(dir, fs::Permissions::from_mode(0o755));
    }
    let _ = dir;
}

fn write_atproj(root: &Path, folder: &str, work_id: &str) {
    let dir = root.join(format!("{folder}.atproj"));
    fs::create_dir_all(&dir).unwrap_or_else(|e| panic!("tao {}: {e}", dir.display()));
    let meta = WorkMeta {
        meta_schema_version: META_SCHEMA_VERSION,
        work_id: work_id.to_owned(),
        name: folder.to_owned(),
        source_lang: "en".to_owned(),
        genre: String::new(),
        created_at: "2026-08-01T00:00:00.000Z".to_owned(),
        updated_at: "2026-08-01T00:00:00.000Z".to_owned(),
        chapter_count: 1,
        status: Some("not_started".to_owned()),
        status_is_override: false,
        chapter_done_count: Some(0),
    };
    meta.write_atomic(&dir)
        .unwrap_or_else(|e| panic!("ghi meta.json: {e}"));
    fs::write(dir.join("project.db"), b"not sqlite").expect("ghi project.db");
}

fn two_works_in(library: &Path) {
    write_atproj(library, "Alpha", "11111111-1111-1111-1111-111111111111");
    write_atproj(library, "Beta", "22222222-2222-2222-2222-222222222222");
}

/// A legacy `$APPDATA` with a `global.db` whose latest rows still sit in the `-wal` file, a
/// `quick-translation.db`, a `bak-v` backup and a derived `library-index.db`.
fn build_legacy_app_data(sandbox: &Sandbox, marker: &str) {
    let legacy = sandbox.legacy();
    fs::create_dir_all(&legacy).expect("tao thu muc cu");

    let scratch = sandbox.root.join("wal-scratch");
    fs::create_dir_all(&scratch).expect("tao scratch");
    {
        let live = Store::open(StoreSpec::global(scratch.join("global.db"))).expect("mo global");
        save_value(&live, "app_config", MARKER_KEY, marker).expect("ghi marker");
        let wal = scratch.join("global.db-wal");
        let wal_len = fs::metadata(&wal).map(|m| m.len()).unwrap_or(0);
        assert!(wal_len > 0, "fixture phai co du lieu con trong -wal");
        fs::copy(scratch.join("global.db"), legacy.join("global.db")).expect("chep global.db");
        fs::copy(&wal, legacy.join("global.db-wal")).expect("chep -wal");
    }
    let _ = fs::remove_dir_all(&scratch);

    drop(QuickTranslationStore::open(legacy.join("quick-translation.db")).expect("mo quick"));
    fs::write(
        legacy.join("global.db.bak-v7"),
        b"backup bytes \x00\x01\x02",
    )
    .expect("bak");
    fs::write(legacy.join("library-index.db"), b"derived index").expect("index");
}

fn snapshot_without_shm(dir: &Path) -> BTreeMap<String, Vec<u8>> {
    let mut out = BTreeMap::new();
    for entry in fs::read_dir(dir).expect("doc thu muc") {
        let entry = entry.expect("doc muc");
        let name = entry.file_name().to_string_lossy().into_owned();
        if name.ends_with("-shm") || !entry.path().is_file() {
            continue;
        }
        out.insert(name, fs::read(entry.path()).expect("doc tep"));
    }
    out
}

fn assert_unchanged(dir: &Path, before: &BTreeMap<String, Vec<u8>>) {
    let after = snapshot_without_shm(dir);
    for (name, bytes) in before {
        let now = after
            .get(name)
            .unwrap_or_else(|| panic!("{name} cua thu muc cu bi mat"));
        assert!(now == bytes, "{name} cua thu muc cu bi doi byte");
    }
    // A read-only connection on a WAL database makes SQLite create an empty `-wal` beside it
    // (and a `-shm`); nothing else may appear in the legacy directory.
    for (name, bytes) in &after {
        if !before.contains_key(name) {
            assert!(
                name.ends_with("-wal") && bytes.is_empty(),
                "tep la xuat hien trong thu muc cu: {name}"
            );
        }
    }
}

fn read_only(path: &Path) -> rusqlite::Connection {
    rusqlite::Connection::open_with_flags(path, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)
        .unwrap_or_else(|e| panic!("mo {}: {e}", path.display()))
}

fn marker_in(path: &Path) -> Option<String> {
    read_only(path)
        .query_row(
            "SELECT value FROM config_value WHERE kind = 'app_config' AND key = ?1",
            [MARKER_KEY],
            |row| row.get(0),
        )
        .ok()
}

fn user_version(path: &Path) -> i64 {
    read_only(path)
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .expect("doc user_version")
}

fn work_count(stores: &StartupStores) -> usize {
    stores
        .library_index
        .as_ref()
        .expect("chi muc phai mo duoc")
        .list_works(WorkQuery::default())
        .expect("list_works")
        .total
}

fn orphan_count(stores: &StartupStores) -> usize {
    stores
        .library_index
        .as_ref()
        .expect("chi muc phai mo duoc")
        .list_orphans(stores.global.as_ref())
        .expect("list_orphans")
        .len()
}

fn configured_root(stores: &StartupStores) -> Option<String> {
    load_global_config(stores.global.as_ref().expect("global"))
        .expect("doc cau hinh")
        .library_root()
}

fn put_configured_root(app_data: &Path, root: &Path) {
    fs::create_dir_all(app_data).expect("tao app data");
    let store = Store::open(StoreSpec::global(app_data.join("global.db"))).expect("mo global");
    save_value(
        &store,
        "app_config",
        "library_root",
        &root.display().to_string(),
    )
    .expect("ghi library_root");
}

// AC2
#[test]
fn first_launch_copies_the_sqlite_files_and_backups_but_not_the_derived_index() {
    let sb = Sandbox::new("ac2");
    build_legacy_app_data(&sb, "tu-wal");
    let before = snapshot_without_shm(&sb.legacy());

    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());

    assert_eq!(used, sb.new_dir());
    for name in ["global.db", "quick-translation.db", "global.db.bak-v7"] {
        assert!(sb.new_dir().join(name).is_file(), "{name} phai duoc chep");
    }
    assert!(!sb.new_dir().join("library-index.db").exists());
    assert!(!sb.new_dir().join("global.db-wal").exists());
    assert_eq!(
        marker_in(&sb.new_dir().join("global.db")).as_deref(),
        Some("tu-wal"),
        "dong con trong -wal phai sang ban chep"
    );
    assert_eq!(
        fs::read(sb.new_dir().join("global.db.bak-v7")).unwrap(),
        before["global.db.bak-v7"]
    );
    assert_unchanged(&sb.legacy(), &before);
}

// AC3
#[test]
fn an_existing_new_global_db_means_the_legacy_directory_is_not_read() {
    let sb = Sandbox::new("ac3");
    fs::create_dir_all(sb.legacy()).unwrap();
    fs::write(sb.legacy().join("global.db"), b"not sqlite at all").unwrap();
    fs::write(sb.legacy().join("extra.bin"), b"x").unwrap();
    put_configured_root(&sb.new_dir(), &sb.documents());
    let new_before = snapshot_without_shm(&sb.new_dir());

    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());

    assert_eq!(used, sb.new_dir());
    assert_eq!(snapshot_without_shm(&sb.new_dir()), new_before);
    assert!(!sb.new_dir().join("extra.bin").exists());
}

// AC4
#[test]
fn a_source_that_is_not_sqlite_falls_back_to_the_legacy_directory_and_retries_next_launch() {
    let sb = Sandbox::new("ac4-bad-source");
    build_legacy_app_data(&sb, "van-con");
    let good_quick = fs::read(sb.legacy().join("quick-translation.db")).unwrap();
    fs::write(
        sb.legacy().join("quick-translation.db"),
        b"garbage, not sqlite",
    )
    .unwrap();

    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());

    assert_eq!(used, sb.legacy(), "chep hong thi dung thu muc cu");
    assert!(!sb.new_dir().join("global.db").exists());
    assert!(
        !sb.data_dir()
            .join(format!("{NEW_IDENTIFIER}.migrating"))
            .exists()
    );

    fs::write(sb.legacy().join("quick-translation.db"), good_quick).unwrap();
    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());
    assert_eq!(used, sb.new_dir(), "lan sau phai chep lai");
    assert_eq!(
        marker_in(&sb.new_dir().join("global.db")).as_deref(),
        Some("van-con")
    );
}

#[test]
fn a_leftover_staging_directory_is_discarded_and_an_existing_new_directory_is_filled_in() {
    let sb = Sandbox::new("ac4-leftover");
    build_legacy_app_data(&sb, "sau-dang-do");
    let staging = sb.data_dir().join(format!("{NEW_IDENTIFIER}.migrating"));
    fs::create_dir_all(&staging).unwrap();
    fs::write(staging.join("global.db"), b"half written").unwrap();
    fs::write(staging.join("junk.txt"), b"junk").unwrap();
    fs::create_dir_all(sb.new_dir().join("EBWebView")).unwrap();
    fs::write(sb.new_dir().join("keep.txt"), b"keep").unwrap();

    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());

    assert_eq!(used, sb.new_dir());
    assert_eq!(
        marker_in(&sb.new_dir().join("global.db")).as_deref(),
        Some("sau-dang-do")
    );
    assert!(!sb.new_dir().join("junk.txt").exists());
    assert!(sb.new_dir().join("keep.txt").is_file());
    assert!(sb.new_dir().join("EBWebView").is_dir());
    assert!(!staging.exists());
}

// AC5
#[test]
fn copying_never_changes_the_schema_version_of_the_legacy_file() {
    let sb = Sandbox::new("ac5");
    fs::create_dir_all(sb.legacy()).unwrap();
    {
        let conn = rusqlite::Connection::open(sb.legacy().join("global.db")).unwrap();
        conn.execute_batch(
            "PRAGMA journal_mode = DELETE; CREATE TABLE t (x TEXT); INSERT INTO t VALUES ('cu'); \
             PRAGMA user_version = 1;",
        )
        .unwrap();
    }
    let before = snapshot_without_shm(&sb.legacy());

    let used = migrate_app_data(&sb.legacy(), &sb.new_dir());

    assert_eq!(used, sb.new_dir());
    assert_eq!(user_version(&sb.legacy().join("global.db")), 1);
    assert_eq!(
        user_version(&sb.new_dir().join("global.db")),
        1,
        "ban chep khong duoc nang luoc do"
    );
    assert_unchanged(&sb.legacy(), &before);
}

// AC6
#[test]
fn renaming_the_default_library_folder_leaves_no_orphans_and_no_configured_root() {
    let sb = Sandbox::new("ac6");
    two_works_in(&sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER));

    let stores = open_startup_stores(sb.inputs());

    assert!(sb.documents().join(DOCUMENTS_SUBFOLDER).is_dir());
    assert!(!sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER).exists());
    assert_eq!(work_count(&stores), 2);
    assert_eq!(orphan_count(&stores), 0);
    assert_eq!(configured_root(&stores), None);
}

// AC7
#[test]
fn a_chosen_root_even_the_legacy_default_path_is_never_renamed() {
    let sb = Sandbox::new("ac7");
    let legacy_library = sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER);
    two_works_in(&legacy_library);
    put_configured_root(&sb.new_dir(), &legacy_library);

    let stores = open_startup_stores(sb.inputs());

    assert!(legacy_library.is_dir());
    assert!(!sb.documents().join(DOCUMENTS_SUBFOLDER).exists());
    assert_eq!(work_count(&stores), 2);
    assert_eq!(orphan_count(&stores), 0);
}

// AC8
#[test]
fn an_empty_new_folder_is_replaced_but_a_new_folder_with_content_wins() {
    let empty = Sandbox::new("ac8-empty");
    two_works_in(&empty.documents().join(LEGACY_DOCUMENTS_SUBFOLDER));
    fs::create_dir_all(empty.documents().join(DOCUMENTS_SUBFOLDER)).unwrap();
    let stores = open_startup_stores(empty.inputs());
    assert!(!empty.documents().join(LEGACY_DOCUMENTS_SUBFOLDER).exists());
    assert_eq!(
        work_count(&stores),
        2,
        "thu muc moi rong bi thay bang thu muc cu doi ten"
    );
    assert_eq!(orphan_count(&stores), 0);
    drop(stores);

    let full = Sandbox::new("ac8-full");
    let legacy_library = full.documents().join(LEGACY_DOCUMENTS_SUBFOLDER);
    two_works_in(&legacy_library);
    write_atproj(
        &full.documents().join(DOCUMENTS_SUBFOLDER),
        "Gamma",
        "33333333-3333-3333-3333-333333333333",
    );
    let legacy_before = snapshot_without_shm(&legacy_library.join("Alpha.atproj"));
    let stores = open_startup_stores(full.inputs());
    assert_eq!(work_count(&stores), 1, "goc la thu muc moi co noi dung");
    assert!(
        legacy_library.join("Beta.atproj").is_dir(),
        "thu muc cu nguyen"
    );
    assert_eq!(
        snapshot_without_shm(&legacy_library.join("Alpha.atproj")),
        legacy_before
    );
}

// AC9
#[cfg(unix)]
#[test]
fn a_failed_rename_keeps_every_work_visible_and_is_retried_next_launch() {
    use std::os::unix::fs::PermissionsExt;
    let sb = Sandbox::new("ac9");
    two_works_in(&sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER));
    fs::set_permissions(sb.documents(), fs::Permissions::from_mode(0o555)).unwrap();

    let stores = open_startup_stores(sb.inputs());
    assert!(
        sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER).is_dir(),
        "rename phai that bai"
    );
    assert!(!sb.documents().join(DOCUMENTS_SUBFOLDER).exists());
    assert_eq!(work_count(&stores), 2, "goc la thu muc cu, du Tac pham");
    assert_eq!(orphan_count(&stores), 0);
    drop(stores);

    restore_writable(&sb.documents());
    let stores = open_startup_stores(sb.inputs());
    assert!(
        sb.documents().join(DOCUMENTS_SUBFOLDER).is_dir(),
        "lan sau phai thu lai"
    );
    assert_eq!(work_count(&stores), 2);
    assert_eq!(orphan_count(&stores), 0);
}

// AC10
#[test]
fn migrating_app_data_and_library_together_leaves_no_orphans_after_the_first_rebuild() {
    let sb = Sandbox::new("ac10");
    build_legacy_app_data(&sb, "du-lieu-cu");
    two_works_in(&sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER));

    let stores = open_startup_stores(sb.inputs());

    assert_eq!(
        marker_in(&sb.new_dir().join("global.db")).as_deref(),
        Some("du-lieu-cu"),
        "(a) phai chay truoc (b)"
    );
    assert!(
        sb.documents().join(DOCUMENTS_SUBFOLDER).is_dir(),
        "(c) phai chay truoc (d)"
    );
    assert!(!sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER).exists());
    assert!(sb.new_dir().join("library-index.db").is_file());
    assert_eq!(work_count(&stores), 2);
    assert_eq!(orphan_count(&stores), 0);
    assert!(stores.global.is_some() && stores.quick_translation.is_some());
}

// AC4 through the startup function: a failed copy makes the legacy directory the data dir.
#[test]
fn startup_with_a_failed_copy_opens_the_legacy_global_store() {
    let sb = Sandbox::new("ac4-startup");
    build_legacy_app_data(&sb, "con-o-thu-muc-cu");
    fs::write(
        sb.legacy().join("quick-translation.db"),
        b"garbage, not sqlite",
    )
    .unwrap();

    let stores = open_startup_stores(sb.inputs());

    assert!(stores.global.is_some());
    assert!(!sb.new_dir().join("global.db").exists());
    assert_eq!(
        marker_in(&sb.legacy().join("global.db")).as_deref(),
        Some("con-o-thu-muc-cu")
    );
    let global = stores.global.as_ref().unwrap();
    let seen: String = global
        .read(|conn| {
            conn.query_row(
                "SELECT value FROM config_value WHERE kind = 'app_config' AND key = ?1",
                [MARKER_KEY],
                |row| row.get(0),
            )
        })
        .expect("doc marker tu kho da mo");
    assert_eq!(
        seen, "con-o-thu-muc-cu",
        "kho mo ra phai la kho cua thu muc cu"
    );
}

// AC7 when the global store cannot be opened: the configured root is unknown, so nothing is renamed.
#[test]
fn an_unopenable_global_store_never_triggers_the_library_rename() {
    let sb = Sandbox::new("ac7-unopenable");
    let legacy_library = sb.documents().join(LEGACY_DOCUMENTS_SUBFOLDER);
    two_works_in(&legacy_library);
    fs::create_dir_all(sb.new_dir()).unwrap();
    {
        let conn = rusqlite::Connection::open(sb.new_dir().join("global.db")).unwrap();
        conn.execute_batch("PRAGMA user_version = 9999;").unwrap();
    }

    let stores = open_startup_stores(sb.inputs());

    assert!(stores.global.is_none(), "global.db phai khong mo duoc");
    assert!(legacy_library.is_dir());
    assert!(!sb.documents().join(DOCUMENTS_SUBFOLDER).exists());
}

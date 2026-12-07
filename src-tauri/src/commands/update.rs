//! IPC surface of the in-app update (FR111, AD-74). Pure functions first; `wire` holds the thin
//! `#[tauri::command]` shells. The only network exit is `core::update`.

use std::collections::BTreeMap;

use serde::Serialize;

use crate::core::i18n::{IpcError, MessageKey};
use crate::core::scope;
use crate::core::store::{Store, StoreError, StoreKind};
use crate::core::update::{self, CheckOutcome, PendingUpdate, UpdateFailure};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum UpdateCheckWire {
    UpToDate { current: String },
    Available { latest: String },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum UpdateProgressWire {
    Progress { downloaded: u64, total: Option<u64> },
}

fn error(code: &'static str, key: MessageKey, retryable: bool) -> IpcError {
    IpcError::new(code, key, BTreeMap::new(), retryable)
}

pub fn update_failed(failure: UpdateFailure) -> IpcError {
    IpcError::new(
        "update.failed",
        MessageKey::UpdateFailed,
        BTreeMap::from([("detail".to_owned(), failure.detail)]),
        true,
    )
}

/// Reads the switch before any connection is opened.
pub fn update_check_allowed(store: Option<&Store>) -> Result<(), IpcError> {
    let store = store.ok_or_else(|| {
        IpcError::from(StoreError::OpenFailed {
            store: StoreKind::Global,
            detail: "the global store was never managed".to_owned(),
        })
    })?;
    if !scope::load_global_config(store)?.update_check_enabled() {
        return Err(error("update.disabled", MessageKey::UpdateDisabled, false));
    }
    Ok(())
}

pub async fn run_update_check(
    store: Option<&Store>,
    updater: &tauri_plugin_updater::Updater,
    current: &str,
    pending: &PendingUpdate,
) -> Result<UpdateCheckWire, IpcError> {
    update_check_allowed(store)?;
    Ok(
        match update::check(updater, current, pending)
            .await
            .map_err(update_failed)?
        {
            CheckOutcome::UpToDate { current } => UpdateCheckWire::UpToDate { current },
            CheckOutcome::Available { latest } => UpdateCheckWire::Available { latest },
        },
    )
}

pub async fn run_update_download(
    store: Option<&Store>,
    pending: &PendingUpdate,
    on_progress: impl FnMut(u64, Option<u64>),
) -> Result<(), IpcError> {
    update_check_allowed(store)?;
    update::download(pending, on_progress)
        .await
        .map_err(update_failed)
}

pub fn run_update_install(
    pending: &PendingUpdate,
    installer: impl FnOnce(&tauri_plugin_updater::Update, &[u8]) -> tauri_plugin_updater::Result<()>,
) -> Result<(), IpcError> {
    update::install(pending, installer).map_err(update_failed)
}

/// `None` opens the latest release; `Some` must be `X.Y.Z` and opens that tag.
pub fn open_release_page(
    version: Option<&str>,
    open: &dyn Fn(&str) -> Result<(), String>,
) -> Result<(), IpcError> {
    let url = update::release_page_url(version).ok_or_else(|| {
        error(
            "update.invalid_version",
            MessageKey::UpdateInvalidVersion,
            false,
        )
    })?;
    open(&url).map_err(|_| error("update.open_failed", MessageKey::UpdateOpenFailed, false))
}

pub mod wire {
    use tauri::Manager as _;
    use tauri::ipc::Channel;
    use tauri_plugin_opener::OpenerExt as _;
    use tauri_plugin_updater::UpdaterExt as _;

    use super::{
        UpdateCheckWire, UpdateProgressWire, open_release_page, run_update_check,
        run_update_download, run_update_install,
    };
    use crate::core::i18n::IpcError;
    use crate::core::store::Store;
    use crate::core::update::{PendingUpdate, UpdateFailure};

    const CONNECT_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(10);
    const READ_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(30);

    fn build_updater(app: &tauri::AppHandle) -> Result<tauri_plugin_updater::Updater, IpcError> {
        let handle = app.clone();
        let mut builder = app
            .updater_builder()
            .configure_client(|client| {
                client
                    .connect_timeout(CONNECT_TIMEOUT)
                    .read_timeout(READ_TIMEOUT)
            })
            .on_before_exit(move || crate::run_exit_close(&handle));
        if let Some(endpoint) = crate::update_endpoint_override() {
            builder = builder.endpoints(vec![endpoint]).map_err(|e| {
                super::update_failed(UpdateFailure {
                    detail: e.to_string(),
                })
            })?;
        }
        builder.build().map_err(|e| {
            super::update_failed(UpdateFailure {
                detail: e.to_string(),
            })
        })
    }

    fn pending(app: &tauri::AppHandle) -> Result<tauri::State<'_, PendingUpdate>, IpcError> {
        app.try_state::<PendingUpdate>().ok_or_else(|| {
            super::update_failed(UpdateFailure {
                detail: "the update state was never managed".to_owned(),
            })
        })
    }

    /// Runs only when the user clicks. Refused with `update.disabled` while the switch is off.
    #[tauri::command]
    pub async fn update_check(app: tauri::AppHandle) -> Result<UpdateCheckWire, IpcError> {
        let store = app.try_state::<Store>();
        let updater = build_updater(&app)?;
        let state = pending(&app)?;
        run_update_check(
            store.as_deref(),
            &updater,
            env!("CARGO_PKG_VERSION"),
            &state,
        )
        .await
    }

    /// Runs only after a check found a version and the user clicked Cập nhật.
    #[tauri::command]
    pub async fn update_download(
        app: tauri::AppHandle,
        on_progress: Channel<UpdateProgressWire>,
    ) -> Result<(), IpcError> {
        let store = app.try_state::<Store>();
        let state = pending(&app)?;
        run_update_download(store.as_deref(), &state, |downloaded, total| {
            let _ = on_progress.send(UpdateProgressWire::Progress { downloaded, total });
        })
        .await
    }

    /// The webview flushes the Editor first; this command does not know whether it did.
    #[tauri::command]
    pub async fn update_install(app: tauri::AppHandle) -> Result<(), IpcError> {
        let join = tauri::async_runtime::spawn_blocking(move || {
            let state = pending(&app)?;
            run_update_install(&state, |update, bytes| update.install(bytes))?;
            app.request_restart();
            Ok(())
        });
        match join.await {
            Ok(outcome) => outcome,
            Err(e) => Err(super::update_failed(UpdateFailure {
                detail: e.to_string(),
            })),
        }
    }

    #[tauri::command]
    pub fn update_open_release_page(
        app: tauri::AppHandle,
        version: Option<String>,
    ) -> Result<(), IpcError> {
        let open = |url: &str| {
            app.opener()
                .open_url(url, None::<&str>)
                .map_err(|e| e.to_string())
        };
        open_release_page(version.as_deref(), &open)
    }
}

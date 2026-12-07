//! In-app update (FR111, AD-74): network exit (2) of AD-15. Every step runs only when the user
//! asks. `tauri-plugin-updater` does the request, the version comparison and the minisign check;
//! this module keeps the checked `Update` and the downloaded bytes between the three steps.

use std::sync::Mutex;

use tauri_plugin_updater::{Update, Updater};

pub const RELEASE_LATEST_URL: &str = "https://github.com/vannamhh/ThoiXao/releases/latest";
const RELEASE_TAG_PREFIX: &str = "https://github.com/vannamhh/ThoiXao/releases/tag/";
const PROGRESS_STEP_BYTES: u64 = 512 * 1024;

/// Plugin error text, verbatim (AD-74 Rule 7), or a step called out of order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UpdateFailure {
    pub detail: String,
}

impl UpdateFailure {
    fn new(detail: impl Into<String>) -> Self {
        Self {
            detail: detail.into(),
        }
    }

    fn plugin(e: &tauri_plugin_updater::Error) -> Self {
        Self::new(e.to_string())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CheckOutcome {
    UpToDate { current: String },
    Available { latest: String },
}

#[derive(Default)]
struct Slot {
    update: Option<Update>,
    bytes: Option<Vec<u8>>,
}

/// The update found by the last check and the package downloaded for it.
#[derive(Default)]
pub struct PendingUpdate {
    slot: Mutex<Slot>,
}

impl PendingUpdate {
    fn lock(&self) -> std::sync::MutexGuard<'_, Slot> {
        self.slot
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }

    pub fn has_update(&self) -> bool {
        self.lock().update.is_some()
    }

    pub fn has_bytes(&self) -> bool {
        self.lock().bytes.is_some()
    }
}

pub fn release_page_url(version: Option<&str>) -> Option<String> {
    match version {
        None => Some(RELEASE_LATEST_URL.to_owned()),
        Some(text) => {
            let mut parts = text.split('.');
            let numeric = |p: Option<&str>| {
                p.filter(|s| !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit()))
                    .is_some()
            };
            let ok = numeric(parts.next())
                && numeric(parts.next())
                && numeric(parts.next())
                && parts.next().is_none();
            ok.then(|| format!("{RELEASE_TAG_PREFIX}v{text}"))
        }
    }
}

/// One request to the endpoint. A found update replaces whatever the slot held, bytes included.
pub async fn check(
    updater: &Updater,
    current: &str,
    pending: &PendingUpdate,
) -> Result<CheckOutcome, UpdateFailure> {
    let found = updater
        .check()
        .await
        .map_err(|e| UpdateFailure::plugin(&e))?;
    let mut slot = pending.lock();
    match found {
        Some(update) => {
            let latest = update.version.clone();
            *slot = Slot {
                update: Some(update),
                bytes: None,
            };
            Ok(CheckOutcome::Available { latest })
        }
        None => {
            *slot = Slot::default();
            Ok(CheckOutcome::UpToDate {
                current: current.to_owned(),
            })
        }
    }
}

/// Downloads and verifies the package of the pending update. `on_progress(downloaded, total)`
/// runs about every half MiB and once more when the last byte arrived. A failed download keeps
/// the update so the user can retry.
pub async fn download(
    pending: &PendingUpdate,
    mut on_progress: impl FnMut(u64, Option<u64>),
) -> Result<(), UpdateFailure> {
    let update = pending.lock().update.clone().ok_or_else(|| {
        UpdateFailure::new("no update was checked, so there is nothing to download")
    })?;
    let mut downloaded: u64 = 0;
    let mut reported: u64 = 0;
    let mut total: Option<u64> = None;
    let bytes = update
        .download(
            |chunk, len| {
                downloaded += chunk as u64;
                total = len;
                if downloaded - reported >= PROGRESS_STEP_BYTES {
                    reported = downloaded;
                    on_progress(downloaded, len);
                }
            },
            || {},
        )
        .await
        .map_err(|e| UpdateFailure::plugin(&e))?;
    on_progress(downloaded, total);
    pending.lock().bytes = Some(bytes);
    Ok(())
}

/// Hands the downloaded package to `installer`; with no package it is never called. A failed
/// install keeps the package for a retry.
pub fn install(
    pending: &PendingUpdate,
    installer: impl FnOnce(&Update, &[u8]) -> tauri_plugin_updater::Result<()>,
) -> Result<(), UpdateFailure> {
    let slot = pending.lock();
    let (Some(update), Some(bytes)) = (slot.update.as_ref(), slot.bytes.as_deref()) else {
        return Err(UpdateFailure::new(
            "no update package was downloaded, so there is nothing to install",
        ));
    };
    installer(update, bytes).map_err(|e| UpdateFailure::plugin(&e))
}

//! One-time copy of the pre-rename `$APPDATA` directory (AD-73 Rule 2).
//!
//! The legacy directory is only ever read, and only through read-only SQLite connections:
//! `Store::open` would run migrations and upgrade the schema the old build still expects.

use std::fs;
use std::path::{Path, PathBuf};

use crate::core::store::StoreKind;
use crate::core::store::readonly::snapshot_into;

pub const LEGACY_IDENTIFIER: &str = "com.auratranslate.desktop";

const GLOBAL_DB_FILE: &str = "global.db";
const SQLITE_FILES: [&str; 2] = [GLOBAL_DB_FILE, "quick-translation.db"];
const DERIVED_PREFIX: &str = "library-index.db";

/// Returns the directory this run must use as its data directory.
///
/// `new_dir` once `global.db` is there (or there is nothing to copy); `legacy_dir` when the
/// copy failed, so a run never opens an empty `global.db` while the legacy one has data.
pub fn migrate_app_data(legacy_dir: &Path, new_dir: &Path) -> PathBuf {
    if new_dir.join(GLOBAL_DB_FILE).exists() || !legacy_dir.join(GLOBAL_DB_FILE).is_file() {
        return new_dir.to_path_buf();
    }
    match copy_legacy(legacy_dir, new_dir) {
        Ok(()) => new_dir.to_path_buf(),
        Err(err) => {
            eprintln!(
                "identity[app-data] copy from {} failed, using it as the data dir: {err}",
                legacy_dir.display()
            );
            legacy_dir.to_path_buf()
        }
    }
}

fn staging_dir(new_dir: &Path) -> PathBuf {
    let mut name = new_dir.file_name().unwrap_or_default().to_owned();
    name.push(".migrating");
    new_dir.with_file_name(name)
}

fn copy_legacy(legacy_dir: &Path, new_dir: &Path) -> Result<(), String> {
    let staging = staging_dir(new_dir);
    if staging.exists() {
        fs::remove_dir_all(&staging).map_err(|e| format!("clear {}: {e}", staging.display()))?;
    }
    let result = stage_and_publish(legacy_dir, new_dir, &staging);
    if result.is_err() {
        let _ = fs::remove_dir_all(&staging);
    }
    result
}

fn stage_and_publish(legacy_dir: &Path, new_dir: &Path, staging: &Path) -> Result<(), String> {
    fs::create_dir_all(staging).map_err(|e| format!("create {}: {e}", staging.display()))?;

    let entries = fs::read_dir(legacy_dir).map_err(|e| format!("read legacy dir: {e}"))?;
    for entry in entries {
        let entry = entry.map_err(|e| format!("read legacy dir: {e}"))?;
        if !entry.file_type().map_err(|e| e.to_string())?.is_file() {
            continue;
        }
        let name = entry.file_name();
        let Some(name_str) = name.to_str() else {
            continue;
        };
        if name_str.starts_with(DERIVED_PREFIX)
            || name_str.ends_with("-wal")
            || name_str.ends_with("-shm")
            || name_str.ends_with("-journal")
        {
            continue;
        }
        let target = staging.join(&name);
        if SQLITE_FILES.contains(&name_str) {
            snapshot_sqlite(&entry.path(), &target)?;
        } else {
            fs::copy(entry.path(), &target)
                .map_err(|e| format!("copy {}: {e}", entry.path().display()))?;
        }
    }

    if !new_dir.exists() {
        return fs::rename(staging, new_dir)
            .map_err(|e| format!("rename {} to {}: {e}", staging.display(), new_dir.display()));
    }

    let mut staged: Vec<PathBuf> = Vec::new();
    for entry in fs::read_dir(staging).map_err(|e| e.to_string())? {
        staged.push(entry.map_err(|e| e.to_string())?.path());
    }
    staged.sort_by_key(|path| path.file_name() == Some(GLOBAL_DB_FILE.as_ref()));
    for path in staged {
        let target = new_dir.join(path.file_name().unwrap_or_default());
        fs::rename(&path, &target)
            .map_err(|e| format!("move {} to {}: {e}", path.display(), target.display()))?;
    }
    let _ = fs::remove_dir_all(staging);
    Ok(())
}

fn snapshot_sqlite(source: &Path, target: &Path) -> Result<(), String> {
    snapshot_into(source, target, StoreKind::Global)
        .map_err(|e| format!("snapshot {}: {e}", source.display()))
}

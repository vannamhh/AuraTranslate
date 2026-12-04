//! Bề mặt IPC "Quét lại thư mục" (Story 5.3, FR99) VÀ đường ĐỌC "Bốn trạng thái vòng đời"
//! (Story 5.4, FR5/FR6 — chỉ vế LỌC/LIỆT KÊ; vế GHI sống ở `commands::lifecycle`).
//!
//! Cùng khuôn `commands::config`/`commands::project`: hai lớp, hàm thuần trước
//! ([`rescan`]/[`forget_orphan`]/[`list_works`], nhận `Option<&Indexer>` — thứ `tests/**` gọi
//! được không cần webview), `#[tauri::command]` chỉ là vỏ mỏng trong `mod wire`.
//!
//! ─────────────────────────────────────────────────────────────────────────────
//! 🔴 MODULE NÀY GỌI XUỐNG `Indexer` QUA `try_state` — KHÔNG TỰ DỰNG `StoreSpec`
//! ─────────────────────────────────────────────────────────────────────────────
//! `tests/library_index_boundary.rs` canh: chỉ `core/library/indexer.rs` (chỗ gọi) và
//! `core/store/mod.rs` (điểm khai) được nhắc `StoreSpec::library_index`/
//! `StoreKind::LibraryIndex`. Tệp này KHÔNG bao giờ được nhắc hai định danh đó — cần đọc/ghi
//! `library-index.db` thì gọi qua `Indexer::rebuild`/`Indexer::forget_orphan`, đúng những gì
//! hai hàm thuần dưới đây làm. 🔵 **SỬA (2026-08-27, phán quyết Ice #1)** — cờ mồ côi (bảng
//! `library_orphan`) sống ở `global.db`, KHÔNG ở `library-index.db`; `rescan`/`forget_orphan`
//! nay nhận thêm một `Option<&Store>` (toàn cục) để ghi/đọc bảng đó, truyền tiếp xuống
//! `Indexer::rebuild`/`forget_orphan`. Tệp này vẫn không tự viết SQL cho bảng đó — xem
//! `core::library::orphan_store`.
//!
//! `library_choose_root` là vỏ CHẶN duy nhất của tệp này (hộp thoại chọn thư mục) — cả ba
//! vỏ đều mang `#[tauri::command(async)]` vì `library_rescan` quét đĩa + ghi kho đồng bộ có
//! thể mất thời gian trên một thư viện lớn (AC1: giao diện phải còn bấm/gõ được suốt lượt).
//!
//! ⚠️ Mọi chuỗi trong tệp này viết KHÔNG DẤU — `scripts/check-i18n.mjs` Kiểm A quét
//! `src-tauri/**/*.rs`.

use std::collections::BTreeMap;
use std::path::Path;

use crate::core::i18n::{IpcError, MessageKey};
use crate::core::library::indexer::{
    AppearedWork, DEFAULT_SEARCH_LIMIT, IndexError, IndexedWork, Indexer, MovedWork,
    RebuildOutcome, SearchFilter, SearchHit as CoreSearchHit, SearchReport as CoreSearchReport,
    SearchScope, TextHarvestSkipped, WorkIdConflict, WorkQuery, WorkSortKey,
};
use crate::core::library::orphan_store::OrphanRecord;
use crate::core::lifecycle::LifecycleStatus;
use crate::core::store::{Store, StoreError, StoreKind};

/// Một hàng mồ côi, gói lại cho dây IPC — hình dạng trên dây TRÙNG [`OrphanRecord`] (đường
/// dẫn đã là `String` từ tầng `Indexer`, xem phán quyết Ice #1) nên đây gần như một alias,
/// nhưng vẫn giữ struct RIÊNG ở tầng lệnh: `core::library::orphan_store` là chi tiết triển
/// khai của lõi, còn struct này là HỢP ĐỒNG trên dây — hai vai khác nhau dù hôm nay trùng
/// hình dạng (cùng khuôn `RescanReport`/`RebuildOutcome` không phải cùng một struct).
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật mọi struct qua biên (AD-21):
/// `snake_case` giữ nguyên ở chiều TRẢ VỀ.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct OrphanEntry {
    pub work_id: String,
    pub name: String,
    /// Đường dẫn CŨ mà hàng này từng trỏ tới — giữ nguyên, không xoá/làm rỗng (AC3: "nêu rõ
    /// nó trỏ tới đâu").
    pub atproj_path: String,
}

impl From<OrphanRecord> for OrphanEntry {
    fn from(record: OrphanRecord) -> Self {
        Self {
            work_id: record.work_id,
            name: record.name,
            atproj_path: record.atproj_path,
        }
    }
}

/// **THÊM (2026-08-27, phán quyết Ice #3)** — một cặp `.atproj` cùng `work_id`, gói lại cho
/// dây IPC. Thay thế con số trần `conflicts: usize` mà bản trước gửi — AC4 nói *"phát hiện
/// **VÀ** cảnh báo"*, và một con số trần không đủ dữ kiện để một màn hình nêu ĐÍCH DANH chỗ
/// trùng (AC4 đòi "hai Tác phẩm cùng `work.id`", không chỉ "có N xung đột").
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật mọi struct qua biên (AD-21).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct ConflictEntry {
    pub work_id: String,
    /// Đường dẫn `.atproj` **đang có mặt** trong chỉ mục (mục ĐẦU, theo thứ tự quét đã sắp).
    pub kept_path: String,
    /// Đường dẫn `.atproj` **trùng `work_id`**, bị loại khỏi lượt ghi này.
    pub duplicate_path: String,
}

impl From<WorkIdConflict> for ConflictEntry {
    fn from(conflict: WorkIdConflict) -> Self {
        Self {
            work_id: conflict.work_id,
            kept_path: conflict.kept_path.display().to_string(),
            duplicate_path: conflict.duplicate_path.display().to_string(),
        }
    }
}

/// **THÊM (retro Epic 5, AI-2/AI-3 — 2026-09-03)** — một Tác phẩm mà lượt thu hoạch VĂN BẢN
/// của lượt quét này bị bỏ qua, gói lại cho dây IPC. Trước bản vá này `RescanReport` VỨT hẳn
/// `RebuildOutcome::text_skipped` (`grep -rn "text_skipped\|textSkipped" src/` = 0) — người
/// dùng gõ một câu tìm, nhận "không tìm thấy", và không một pixel nào nói rằng phần lớn thư
/// viện chưa vào chỉ mục.
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật mọi struct qua biên (AD-21). `reason`
/// là [`crate::core::library::indexer::HarvestSkipReason::code`] — mã máy đọc ỔN ĐỊNH, KHÔNG
/// chuỗi chẩn đoán thô (AD-21 cấm lỗi SQLite nguyên văn đi qua dây).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct TextSkippedEntry {
    pub work_id: String,
    pub reason: String,
}

impl From<TextHarvestSkipped> for TextSkippedEntry {
    fn from(entry: TextHarvestSkipped) -> Self {
        Self {
            work_id: entry.work_id,
            reason: entry.reason.code().to_owned(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct AppearedEntry {
    pub work_id: String,
    pub name: String,
    pub atproj_path: String,
}

impl From<AppearedWork> for AppearedEntry {
    fn from(work: AppearedWork) -> Self {
        Self {
            work_id: work.work_id,
            name: work.name,
            atproj_path: work.atproj_path,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct MovedEntry {
    pub work_id: String,
    pub name: String,
    pub from_path: String,
    pub to_path: String,
}

impl From<MovedWork> for MovedEntry {
    fn from(work: MovedWork) -> Self {
        Self {
            work_id: work.work_id,
            name: work.name,
            from_path: work.from_path,
            to_path: work.to_path,
        }
    }
}

/// Kết quả một lượt [`rescan`] — ba con số của AC1 cộng danh sách mồ côi hiện tại (sau lượt
/// quét này), để một lượt gọi `library.rescan` là đủ cho cả màn hình, không cần một lệnh
/// đọc riêng ngay sau đó.
#[derive(Debug, Clone, serde::Serialize)]
pub struct RescanReport {
    /// Thư mục gốc VỪA quét — màn hình tối thiểu của story này phải hiện được nó (§Never:
    /// "thư mục gốc, nút quét lại, danh sách mục mồ côi, ba con số kết quả"), và chỉ Rust
    /// mới biết bộ phân giải (móc e2e ⇒ cấu hình ⇒ mặc định) đã chọn đường nào.
    pub root: String,
    /// 🔵 **THÊM (2026-08-27, vòng rà bốn lớp P1)** — `true` ⇒ `root` KHÔNG tồn tại trên đĩa
    /// ở lượt quét này. Trước bản vá, `RebuildOutcome::root_missing` (đã tính đúng) bị VỨT ở
    /// đây, nên `indexed == 0` một mình phải gánh CẢ HAI nghĩa: "gốc vắng mặt" VÀ "gốc có
    /// tồn tại nhưng thật sự rỗng" — đúng lớp "rỗng im lặng" mà `AGENTS.md::Known pitfalls`
    /// gọi là lỗi trung tâm của dự án, và ngược §Always của story ("danh sách rỗng phải nói
    /// vì sao rỗng"). Màn hình phải hiện một câu RIÊNG khi trường này `true`.
    pub root_missing: bool,
    pub indexed: usize,
    /// 🔵 **SỬA (2026-08-27, phán quyết Ice #3) — đổi từ `usize` sang `Vec<ConflictEntry>`.**
    /// AC4 viết *"phát hiện **VÀ** cảnh báo"* — hai vế, và một con số nén không đủ dữ kiện
    /// cho vế "cảnh báo": nó không nói được CHỖ NÀO trùng. `.len()` vẫn cho con số cũ khi một
    /// chỗ gọi chỉ cần đếm (dòng ba-con-số của màn hình) — không mất khả năng cũ, chỉ thêm
    /// dữ kiện. Đóng băng ở `tests/ipc_contract.rs` cùng lượt.
    pub conflicts: Vec<ConflictEntry>,
    pub skipped: usize,
    pub orphans: Vec<OrphanEntry>,
    /// 🔵 **THÊM (retro Epic 5, AI-2/AI-3 — 2026-09-03)** — thay vì VỨT
    /// `RebuildOutcome::text_skipped`, chở NGUYÊN nó (mã lý do + `work_id`) — đúng khuôn
    /// `conflicts`/`orphans` ngay trên: một lượt gọi `library.rescan` là đủ cho cả màn hình.
    pub text_skipped: Vec<TextSkippedEntry>,
    pub appeared: Vec<AppearedEntry>,
    pub moved: Vec<MovedEntry>,
    pub newly_orphaned: Vec<OrphanEntry>,
    pub rebuilt_at: Option<String>,
}

impl RescanReport {
    fn from_outcome(root: &Path, outcome: RebuildOutcome) -> Self {
        Self {
            root: root.display().to_string(),
            root_missing: outcome.root_missing,
            indexed: outcome.indexed,
            conflicts: outcome
                .conflicts
                .into_iter()
                .map(ConflictEntry::from)
                .collect(),
            skipped: outcome.skipped.len(),
            orphans: outcome
                .current_orphans
                .into_iter()
                .map(OrphanEntry::from)
                .collect(),
            text_skipped: outcome
                .text_skipped
                .into_iter()
                .map(TextSkippedEntry::from)
                .collect(),
            appeared: outcome
                .appeared
                .into_iter()
                .map(AppearedEntry::from)
                .collect(),
            moved: outcome.moved.into_iter().map(MovedEntry::from).collect(),
            newly_orphaned: outcome
                .newly_orphaned
                .into_iter()
                .map(OrphanEntry::from)
                .collect(),
            rebuilt_at: outcome.rebuilt_at,
        }
    }
}

/// `Indexer` chưa được quản lý (mở `library-index.db` thất bại lúc khởi động) — tái dùng
/// [`MessageKey::StoreOpenFailed`] thay vì đúc một khoá thứ ba (danh mục đóng của story chỉ
/// thêm ĐÚNG HAI khoá: `LibraryNotOrphaned`/`LibraryRootInvalid`).
///
/// 🔴 Không dựng `StoreError::OpenFailed { store: StoreKind::LibraryIndex, .. }` ở đây: viết
/// định danh đó trong tệp này vi phạm chính cổng ranh giới mà doc-comment module vừa nhắc.
pub(crate) fn indexer_is_missing() -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("store".to_owned(), "library_index".to_owned());
    IpcError::new(
        "library.indexer_missing",
        MessageKey::StoreOpenFailed,
        params,
        false,
    )
}

/// Thư mục người dùng chọn qua hộp thoại không dùng được làm gốc Library.
fn root_invalid() -> IpcError {
    IpcError::new(
        "library.root_invalid",
        MessageKey::LibraryRootInvalid,
        BTreeMap::new(),
        false,
    )
}

/// **THÊM (2026-08-27, vòng rà bốn lớp P8)** — kho `global.db` vắng mặt ⇒ lỗi *mở kho*, cùng
/// khuôn `commands::glossary::store_is_missing`/`commands::pinned::store_is_missing`: đi qua
/// `From<StoreError> for IpcError`, không dựng `IpcError` bằng struct literal.
fn store_is_missing() -> IpcError {
    StoreError::OpenFailed {
        store: StoreKind::Global,
        detail: "the global store was never managed; see lib.rs::open_global_store".to_owned(),
    }
    .into()
}

/// **Hàm thuần** — quét lại `root`, trả ba con số của AC1 cộng danh sách mồ côi hiện tại.
///
/// 🔵 **THÊM tham số `global` (2026-08-27, phán quyết Ice #1).** Cờ mồ côi nay sống ở
/// `library_orphan` (`global.db`) — `Indexer::rebuild` cần một `&Store` đã mở tới kho đó để
/// ghi/đọc. Vỏ [`wire::library_rescan`] đã fetch `Store` sẵn cho [`crate::commands::project::resolve_library_root`],
/// nên đây không phải một chỗ gọi `try_state` thứ hai — chỉ là truyền tiếp cùng một giá trị.
///
/// # Lỗi
/// `indexer = None` ⇒ `library.indexer_missing`; `global = None` hoặc quét/ghi trượt ⇒ lỗi của
/// [`crate::core::library::indexer::IndexError`] (qua `From<IndexError> for IpcError`).
pub fn rescan(
    indexer: Option<&Indexer>,
    global: Option<&Store>,
    root: &Path,
) -> Result<RescanReport, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;

    let outcome = indexer.rebuild(root, global)?;
    // Cùng đường chẩn đoán CHUNG mà `lib.rs::open_library_index` và
    // `commands::project::wire::reindex_library` (đổi tên ở Story 5.4) đã dùng — một chỗ gọi
    // KHÁC (người dùng bấm "Quét lại") không được đứng ngoài quy ước đó.
    outcome.log_if_notable("rescan");

    Ok(RescanReport::from_outcome(root, outcome))
}

/// **THÊM (2026-08-27, vòng rà THỨ HAI P9)** — `err.library.not_orphaned` phải nói được
/// TÊN mục, không chỉ `work_id` (một UUID trần không phải thứ người dùng nhận ra).
fn not_orphaned(work_id: String, name: String) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("work_id".to_owned(), work_id);
    params.insert("name".to_owned(), name);
    IpcError::new(
        "library.not_orphaned",
        MessageKey::LibraryNotOrphaned,
        params,
        false,
    )
}

/// **Hàm thuần** — gỡ đúng một hàng mồ côi, trả danh sách mồ côi CÒN LẠI (§I/O Matrix:
/// "trả danh sách mồ côi còn lại").
///
/// 🔵 **THÊM tham số `name` (2026-08-27, vòng rà THỨ HAI P9).** `Indexer::forget_orphan`
/// không biết "tên mà người dùng đang thấy" — đó là dữ liệu của TẦNG GỌI
/// (`LibraryMode.vue` đang hiển thị `currentLibraryOrphan.name` ngay lúc người dùng bấm),
/// nên hàm này nhận nó qua tham số và tự dựng `IpcError` cho ca từ chối thay vì đi qua
/// `From<IndexError>` chung (nó chỉ có `work_id`).
///
/// # Lỗi
/// `indexer = None` ⇒ `library.indexer_missing`; `global = None` ⇒ lỗi kho toàn cục;
/// `work_id` không tồn tại hoặc đang sống ⇒ `library.not_orphaned` (mang CẢ `work_id` LẪN
/// `name` vừa truyền vào).
pub fn forget_orphan(
    indexer: Option<&Indexer>,
    global: Option<&Store>,
    work_id: &str,
    name: &str,
) -> Result<Vec<OrphanEntry>, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;

    // `Indexer::forget_orphan` tự trả danh sách mồ côi còn lại (chụp trong cùng phạm vi
    // khoá) — không một lượt `list_orphans()` riêng, không khoá, chạy SAU.
    match indexer.forget_orphan(work_id, global) {
        Ok(orphans) => Ok(orphans.into_iter().map(OrphanEntry::from).collect()),
        // P9 -- KHÔNG uỷ quyền cho `From<IndexError> for IpcError` ở ca này: hàm đó chỉ biết
        // `work_id`. Bắt riêng để nạp thêm `name` do chỗ gọi cung cấp.
        Err(IndexError::NotOrphaned { work_id }) => Err(not_orphaned(work_id, name.to_owned())),
        Err(other) => Err(other.into()),
    }
}

/// **Hàm thuần** — ĐỌC THUẦN danh sách mồ côi, không quét lại `library-index.db`. Trước bản
/// vá này khối "gốc thư mục + mồ côi" của `LibraryMode.vue`
/// chỉ nạp sau khi người dùng bấm Rescan/đổi gốc — khác khối "Works" (đã tự nạp qua
/// [`list_works`] từ Story 5.4/5.6) — một mồ côi có thật không hiện ra cho tới lượt bấm đó.
///
/// `Indexer::list_orphans` đã là một đường ĐỌC THUẦN từ trước (Story 5.3); hàm này chỉ là vỏ
/// chuyển đổi kiểu dây, cùng khuôn [`list_works`].
///
/// # Lỗi
/// `indexer = None` ⇒ `library.indexer_missing`; `global = None` hoặc lỗi kho ⇒ lỗi kho toàn
/// cục, qua `From<IndexError>`.
pub fn list_orphans(
    indexer: Option<&Indexer>,
    global: Option<&Store>,
) -> Result<Vec<OrphanEntry>, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let orphans = indexer.list_orphans(global)?;
    Ok(orphans.into_iter().map(OrphanEntry::from).collect())
}

/// **Hàm thuần** — mọi thứ xảy ra SAU khi hộp thoại chọn thư mục đã đóng.
///
/// `picked = None` (người dùng HUỶ) ⇒ `Ok(None)`: **không** ghi cấu hình, **không** quét
/// lại, và **không** một biến thể lỗi nào (§I/O Matrix "Huỷ hộp thoại").
///
/// 🔴 **Vì sao tách khỏi vỏ, chứ không để inline như bản dựng đầu.** `blocking_pick_folder()`
/// cần một cửa sổ THẬT, nên nhánh huỷ nằm trong vỏ là một nhánh **không ca nào chạy được** —
/// và §I/O Matrix của story có một hàng đòi đúng nhánh đó. `Option<&Path>` là ranh giới XA
/// NHẤT còn viết được một ca hợp đồng cho nó, đúng cùng lý lẽ mà
/// `core/library/indexer.rs::partition_dir_entries` đã tách ra khỏi `scan_atproj_dirs`.
/// Đo: `tests/library_commands_contract.rs::cancelling_the_folder_dialog_writes_no_config_and_leaves_the_index_alone`.
///
/// Thứ tự CÓ CHỦ: ghi cấu hình TRƯỚC, quét sau. Một lượt quét trượt vẫn để lại lựa chọn của
/// người dùng trên đĩa — ngược lại thì người dùng chọn xong thư mục, thấy lỗi, và lần mở sau
/// vẫn ở gốc cũ mà không hiểu vì sao.
///
/// # Lỗi
/// đường dẫn không phải thư mục ⇒ `library.root_invalid`; ghi cấu hình trượt ⇒ lỗi kho;
/// `indexer = None` ⇒ `library.indexer_missing` (SAU khi cấu hình đã ghi — xem trên).
pub fn apply_chosen_root(
    store: Option<&Store>,
    indexer: Option<&Indexer>,
    picked: Option<&Path>,
) -> Result<Option<RescanReport>, IpcError> {
    let Some(path) = picked else {
        return Ok(None);
    };
    if !path.is_dir() {
        return Err(root_invalid());
    }

    crate::commands::config::put_config(
        store,
        "app_config",
        "library_root",
        &path.display().to_string(),
    )?;

    // `store` LÀ `global.db` -- cùng giá trị `rescan`/`Indexer::rebuild` cần cho
    // `library_orphan` (phán quyết Ice #1). Không một `try_state` thứ hai.
    let report = rescan(indexer, store, path)?;
    Ok(Some(report))
}

fn relocate_mismatch(name: &str) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("name".to_owned(), name.to_owned());
    IpcError::new(
        "library.relocate_mismatch",
        MessageKey::LibraryRelocateMismatch,
        params,
        false,
    )
}

fn relocate_outside_root(name: &str) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("name".to_owned(), name.to_owned());
    IpcError::new(
        "library.relocate_outside_root",
        MessageKey::LibraryRelocateOutsideRoot,
        params,
        false,
    )
}

/// `picked = None` (dialog cancelled) returns `Ok(None)` and changes nothing.
pub fn relocate_orphan(
    indexer: Option<&Indexer>,
    global: Option<&Store>,
    work_id: &str,
    picked: Option<&Path>,
    root: &Path,
) -> Result<Option<RescanReport>, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let Some(picked) = picked else {
        return Ok(None);
    };

    let orphan = indexer
        .list_orphans(global)?
        .into_iter()
        .find(|record| record.work_id == work_id)
        .ok_or_else(|| not_orphaned(work_id.to_owned(), work_id.to_owned()))?;

    let canonical_root = root
        .canonicalize()
        .map_err(|_| relocate_outside_root(&orphan.name))?;
    let canonical_picked = picked
        .canonicalize()
        .map_err(|_| relocate_mismatch(&orphan.name))?;
    if !canonical_picked.starts_with(&canonical_root) {
        return Err(relocate_outside_root(&orphan.name));
    }

    let is_direct_atproj_child = canonical_picked.parent() == Some(canonical_root.as_path())
        && canonical_picked.extension().and_then(|ext| ext.to_str()) == Some("atproj");
    if !is_direct_atproj_child {
        return Err(relocate_mismatch(&orphan.name));
    }
    if !Indexer::dir_holds_work(&canonical_picked, work_id) {
        return Err(relocate_mismatch(&orphan.name));
    }

    let outcome = indexer.rebuild(root, global)?;
    outcome.log_if_notable("relocate");
    Ok(Some(RescanReport::from_outcome(root, outcome)))
}

pub fn rebuild_index(
    indexer: Option<&Indexer>,
    global: Option<&Store>,
    root: &Path,
) -> Result<RescanReport, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let outcome = indexer.rebuild_all(root, global)?;
    outcome.log_if_notable("rebuild_index");
    Ok(RescanReport::from_outcome(root, outcome))
}

pub fn index_rebuilt_at(indexer: Option<&Indexer>) -> Result<Option<String>, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    Ok(indexer.index_state()?.map(|state| state.rebuilt_at))
}

/// `opener` receives the `atproj_path` stored in the index; the webview never sends a path.
pub fn open_work_folder(
    indexer: Option<&Indexer>,
    work_id: &str,
    opener: &dyn Fn(&Path) -> std::io::Result<()>,
) -> Result<(), IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let work = indexer.find_work(work_id)?.ok_or_else(|| {
        let mut params = BTreeMap::new();
        params.insert("work_id".to_owned(), work_id.to_owned());
        IpcError::new(
            "library.work_not_found",
            MessageKey::LibraryWorkNotFound,
            params,
            false,
        )
    })?;
    opener(&work.atproj_path).map_err(|_| {
        let mut params = BTreeMap::new();
        params.insert("name".to_owned(), work.name.clone());
        IpcError::new(
            "library.open_folder_failed",
            MessageKey::LibraryOpenFolderFailed,
            params,
            false,
        )
    })
}

/// Deletes a Work's `.atproj` folder. `open` is the Work taken out of `OpenWorkState` when it was
/// the open one (the caller has already cleared its per-Work state); its `Store` is closed here.
/// Rust resolves the folder itself, the webview never sends a path.
///
/// # Errors
/// - `work_id` in neither the index nor `open` => `library.work_not_found`;
/// - closed Work whose indexed folder no longer exists => the index is rebuilt; found at a new
///   path => `library.work_not_found`, nothing is deleted; found nowhere => deleted, orphan forgotten;
/// - folder not deletable => `work.delete_failed` (an open Work is already closed by then).
pub fn delete_work(
    work_id: &str,
    open: Option<crate::commands::project::OpenWork>,
    indexer: Option<&Indexer>,
    global: Option<&Store>,
    root: Option<&Path>,
) -> Result<(), IpcError> {
    if let Some(open) = open {
        return crate::commands::chapter::remove_closed_work(
            open,
            indexer,
            global,
            root,
            library_delete_failed,
        );
    }
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let work = indexer
        .find_work(work_id)?
        .ok_or_else(|| work_not_found(work_id))?;
    if !work.atproj_path.exists() {
        if let Some(root) = root {
            crate::commands::lifecycle::reindex_after_lifecycle_write(Some(indexer), global, root);
            if indexer.find_work(work_id)?.is_some() {
                return Err(work_not_found(work_id));
            }
        }
        // `None` root so the tail does not rebuild the index a second time.
        return crate::commands::chapter::remove_work_folder_and_index(
            &work.atproj_path,
            work_id,
            &work.name,
            Some(indexer),
            global,
            None,
            library_delete_failed,
        );
    }
    crate::commands::chapter::remove_work_folder_and_index(
        &work.atproj_path,
        work_id,
        &work.name,
        Some(indexer),
        global,
        root,
        library_delete_failed,
    )
}

fn library_delete_failed(err: crate::core::library::WorkError) -> IpcError {
    use crate::core::library::WorkError;

    match err {
        WorkError::DeleteFailed { name, .. } => {
            let mut params = BTreeMap::new();
            params.insert("name".to_owned(), name);
            IpcError::new(
                "work.delete_failed",
                MessageKey::WorkLibraryDeleteFailed,
                params,
                false,
            )
        }
        other => IpcError::from(other),
    }
}

fn work_not_found(work_id: &str) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("work_id".to_owned(), work_id.to_owned());
    IpcError::new(
        "library.work_not_found",
        MessageKey::LibraryWorkNotFound,
        params,
        false,
    )
}

/// [`delete_work`] against the managed states of a running app. The `AppendInProgressState` lock
/// is held for the whole call, so no append can start into the Work being deleted.
pub fn delete_work_in_app<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    work_id: &str,
) -> Result<(), IpcError> {
    use tauri::Manager as _;

    let store = app.try_state::<Store>();
    let indexer = app.try_state::<Indexer>();
    let root = crate::commands::project::resolve_library_root(app, store.as_deref())?;
    let append = app.try_state::<crate::commands::project::AppendInProgressState>();
    let append_guard = append.as_ref().map(|state| {
        state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    });
    if let Some(guard) = &append_guard
        && guard.contains(work_id)
    {
        let name = indexer
            .as_ref()
            .and_then(|indexer| indexer.find_work(work_id).ok().flatten())
            .map_or_else(|| work_id.to_owned(), |work| work.name);
        let mut params = BTreeMap::new();
        params.insert("name".to_owned(), name);
        return Err(IpcError::new(
            "work.delete_append_in_progress",
            MessageKey::WorkDeleteAppendInProgress,
            params,
            false,
        ));
    }

    let open = app
        .try_state::<crate::commands::project::OpenWorkState>()
        .and_then(|state| {
            let mut guard = state
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            if guard
                .as_ref()
                .is_some_and(|open| open.meta.work_id == work_id)
            {
                guard.take()
            } else {
                None
            }
        });
    if open.is_some() {
        crate::commands::project::clear_closed_work_state(app);
    }

    delete_work(
        work_id,
        open,
        indexer.as_deref(),
        store.as_deref(),
        Some(&root),
    )
}

// ═════════════════════════════════════════════════════════════════════════════════
// Story 5.4 — đường ĐỌC "bốn trạng thái vòng đời": danh sách Tác phẩm + bộ lọc.
// ═════════════════════════════════════════════════════════════════════════════════

/// Một hàng của `library_work`, gói lại cho dây IPC — hình dạng `snake_case`, đóng băng ở
/// `tests/ipc_contract.rs`.
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật mọi struct qua biên (AD-21).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct WorkRow {
    pub work_id: String,
    pub atproj_path: String,
    pub name: String,
    pub source_lang: String,
    pub genre: String,
    pub created_at: String,
    pub updated_at: String,
    pub chapter_count: u32,
    pub status: Option<String>,
    pub status_is_override: bool,
    /// 🔵 **THÊM (2026-08-28, Story 5.5)** — số Chương đã xong (FR7), hoặc `None` (*"chưa
    /// biết"*). Xem doc-comment của `IndexedWork::chapter_done_count`.
    pub chapter_done_count: Option<u32>,
}

impl From<IndexedWork> for WorkRow {
    fn from(work: IndexedWork) -> Self {
        Self {
            work_id: work.work_id,
            atproj_path: work.atproj_path.display().to_string(),
            name: work.name,
            source_lang: work.source_lang,
            genre: work.genre,
            created_at: work.created_at,
            updated_at: work.updated_at,
            chapter_count: work.chapter_count,
            status: work.status,
            status_is_override: work.status_is_override,
            chapter_done_count: work.chapter_done_count,
        }
    }
}

/// Kết quả một lượt [`list_works`] — `total` (tổng số hàng CHƯA LỌC) VÀ `matched`
/// (`works.len()`, tường minh trên dây) trong **MỘT** lượt đọc, để hai con số không bao giờ
/// đến từ hai ảnh chụp khác nhau (§Always: *"một danh sách rỗng phải nói vì sao rỗng"*).
///
/// ⚠️ `matched` LÀ `works.len()` — trường tường minh trên dây có chủ ý (không suy luận từ
/// `.length` phía TypeScript, AD-1), khác [`crate::core::library::indexer::WorksReport`] ở
/// tầng dưới, nơi một trường thứ hai mang cùng con số là thứ có thể trôi khỏi nhau nên bị bỏ.
///
/// 🔵 **THÊM (2026-08-28, Story 5.6)** — `genres`/`source_langs`: hai tập giá trị CÓ THẬT,
/// chép NGUYÊN VẸN từ [`crate::core::library::indexer::WorksReport`] (đã `DISTINCT` trên bảng
/// CHƯA LỌC ở tầng dưới) — giao diện dựng `<option>` từ ĐÂY, không tự suy từ `works` đã lọc
/// (AD-1, §Always: suy vậy làm lựa chọn TEO DẦN theo mỗi lượt lọc).
#[derive(Debug, Clone, serde::Serialize)]
pub struct WorkListReport {
    pub total: usize,
    pub matched: usize,
    pub works: Vec<WorkRow>,
    pub genres: Vec<String>,
    pub source_langs: Vec<String>,
}

/// Giá trị khoá sắp ngoài danh mục hai giá trị đóng của [`WorkSortKey`] — chép khuôn
/// [`crate::commands::lifecycle::unknown_status`] (Story 5.6, §Tasks).
fn unknown_sort(sort: &str) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("sort".to_owned(), sort.to_owned());
    IpcError::new(
        "library.unknown_sort",
        MessageKey::LibraryUnknownSort,
        params,
        false,
    )
}

fn unknown_search_scope(scope: &str) -> IpcError {
    let mut params = BTreeMap::new();
    params.insert("scope".to_owned(), scope.to_owned());
    IpcError::new(
        "library.unknown_search_scope",
        MessageKey::LibraryUnknownSearchScope,
        params,
        false,
    )
}

/// **Hàm thuần** — liệt kê + lọc + sắp Tác phẩm cho Library, Story 5.4 (bộ lọc trạng thái) +
/// Story 5.6 (lĩnh vực · ngôn ngữ nguồn · sắp xếp).
///
/// Bộ lọc trạng thái là danh sách chuỗi trên dây (0 hoặc nhiều trong bốn giá trị của
/// [`LifecycleStatus`]); `filter = None` hoặc `Some(&[])` ⇒ không lọc trạng thái — mọi hàng,
/// kể cả hàng `status IS NULL`. `genre`/`source_lang`: `None` ⇒ không lọc lĩnh vực/ngôn ngữ
/// tương ứng — KHÔNG chuẩn hoá chuỗi rỗng thành `None` ở đây (đó là việc của tầng gọi, nếu
/// nó muốn); một `Some("")` lọc đúng nghĩa đen "lĩnh vực RỖNG". `sort = None` ⇒ mặc định
/// [`WorkSortKey::UpdatedDesc`] (§I/O Matrix "Sắp mặc định").
///
/// # Lỗi
/// `indexer = None` ⇒ `library.indexer_missing`; một giá trị trong `filter` ngoài danh mục
/// bốn giá trị đóng ⇒ `err.lifecycle.unknown_status` `{status}` (tái dùng
/// [`crate::commands::lifecycle::unknown_status`], KHÔNG im lặng bỏ qua giá trị lạ); `sort`
/// ngoài danh mục hai giá trị đóng ⇒ `err.library.unknown_sort` `{sort}`, KHÔNG rơi về mặc
/// định (§Always).
pub fn list_works(
    indexer: Option<&Indexer>,
    filter: Option<&[String]>,
    genre: Option<&str>,
    source_lang: Option<&str>,
    sort: Option<&str>,
) -> Result<WorkListReport, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;

    let parsed_filter: Option<Vec<LifecycleStatus>> = match filter {
        None => None,
        Some([]) => None,
        Some(raw) => {
            let mut statuses = Vec::with_capacity(raw.len());
            for value in raw {
                let status = LifecycleStatus::from_wire(value)
                    .ok_or_else(|| crate::commands::lifecycle::unknown_status(value))?;
                statuses.push(status);
            }
            Some(statuses)
        }
    };

    let parsed_sort = match sort {
        None => WorkSortKey::default(),
        Some(raw) => WorkSortKey::from_wire(raw).ok_or_else(|| unknown_sort(raw))?,
    };

    let query = WorkQuery {
        status: parsed_filter,
        genre: genre.map(str::to_owned),
        source_lang: source_lang.map(str::to_owned),
        sort: parsed_sort,
    };

    let report = indexer.list_works(query)?;
    let works: Vec<WorkRow> = report.works.into_iter().map(WorkRow::from).collect();
    Ok(WorkListReport {
        total: report.total,
        matched: works.len(),
        works,
        genres: report.genres,
        source_langs: report.source_langs,
    })
}

// ═════════════════════════════════════════════════════════════════════════════════
// Story 5.9 — "Tìm kiếm full-text xuyên Library" (FR8).
// ═════════════════════════════════════════════════════════════════════════════════

/// Một kết quả tìm kiếm, gói lại cho dây IPC — hình dạng `snake_case`, đóng băng ở
/// `tests/ipc_contract.rs`. Story 5.9.
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật mọi struct qua biên (AD-21).
/// `field` là `String` ("target"/"source"), KHÔNG một enum Rust lộ ra dây — [`SearchField`]
/// (`core::library::indexer`) là chi tiết TRIỂN KHAI của lõi; hình dạng trên dây tự nó là hợp
/// đồng, đúng khuôn `WorkRow`/`IndexedWork` ngay trên.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct SearchHit {
    pub work_id: String,
    pub work_name: String,
    pub chapter_id: i64,
    pub chapter_ord: i64,
    pub chapter_title: Option<String>,
    /// `null` ⇒ hit CẤP CHƯƠNG (Chương chưa tách segment sống nào). Lượt mở kết quả
    /// (`src/modes/librarySearch.ts::openSearchHit`) truyền nó nguyên vẹn xuống
    /// `openChapterById(chapterId, segmentId)` — `undefined` khi `null`, để Rust quyết con trỏ.
    pub segment_id: Option<i64>,
    pub field: String,
    /// Đoạn trích văn bản THUẦN, cặp dấu `‹…›` bao quanh phần khớp — KHÔNG một thẻ HTML nào
    /// (AD-16). Render bằng nội suy Vue thường, không `v-html`.
    pub snippet: String,
    /// **THÊM Story 5.10.** `"exact"`/`"lenient"` — vị từ nào đã tìm ra hit này (xem
    /// [`crate::core::library::indexer::MatchKind`]). `rowid` nội bộ của lõi KHÔNG đi qua đây
    /// (§Never: chi tiết triển khai, không phải hợp đồng dây).
    pub match_kind: String,
    pub segment_ord: Option<i64>,
    /// As stale as the snippet: refreshed only on index rebuild, not when a segment is confirmed.
    pub segment_status: Option<String>,
    pub work_status: Option<String>,
    pub source_lang: String,
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct WorkSearchCount {
    pub work_id: String,
    pub target_count: usize,
    pub source_count: usize,
    pub source_count_is_lower_bound: bool,
}

impl From<CoreSearchHit> for SearchHit {
    fn from(hit: CoreSearchHit) -> Self {
        Self {
            work_id: hit.work_id,
            work_name: hit.work_name,
            chapter_id: hit.chapter_id,
            chapter_ord: hit.chapter_ord,
            chapter_title: hit.chapter_title,
            segment_id: hit.segment_id,
            field: hit.field.as_str().to_owned(),
            snippet: hit.snippet,
            match_kind: hit.match_kind.as_str().to_owned(),
            segment_ord: hit.segment_ord,
            segment_status: hit.segment_status,
            work_status: hit.work_status,
            source_lang: hit.source_lang,
        }
    }
}

/// Kết quả một lượt [`search_library`] — Story 5.9. Ba trường ngoài `hits` cho
/// `src/modes/librarySearch.ts` đủ dữ kiện phân biệt NĂM ca rỗng của §I/O Matrix mà không cần
/// một lượt IPC thứ hai: `indexed_segments == 0` ⇒ chỉ mục chưa có gì; `short_query` ⇒ dưới
/// sàn trigram; `hits` rỗng mà cả hai trường kia không rơi vào hai ca trên ⇒ không khớp thật.
#[derive(Debug, Clone, serde::Serialize)]
pub struct SearchReport {
    pub hits: Vec<SearchHit>,
    /// `hits.len()` — trường TƯỜNG MINH, không suy từ `.length` phía TypeScript (AD-1, cùng lý
    /// lẽ `WorkListReport::matched`).
    pub total: usize,
    pub indexed_segments: usize,
    pub short_query: bool,
    /// 🔴 `true` ⇔ danh sách đã bị trần `limit` CẮT — `total` khi đó là *"số hàng đang hiện"*,
    /// không phải *"số hàng khớp"*. Xem [`crate::core::library::indexer::SearchReport::truncated`]
    /// cho lý do trường này tồn tại (một trần cắt trong im lặng là một câu khẳng định sai).
    pub truncated: bool,
    /// **THÊM Story 5.10.** `"exact"`/`"lenient"` — chế độ NGƯỜI DÙNG (hoặc chỗ gọi) đã yêu cầu.
    pub mode: String,
    /// **THÊM Story 5.10.** `"exact"`/`"lenient"` — chế độ THỰC SỰ đã chạy, có thể khác `mode`
    /// khi [`Self::widened`] là `true`.
    pub effective_mode: String,
    /// **THÊM Story 5.10.** `true` ⇔ đây là một lượt TỰ NỚI (`mode == "exact"` nhưng lượt
    /// chính xác trả 0 hàng trên một chỉ mục KHÔNG rỗng). Bất biến:
    /// `widened == (mode == "exact" && effective_mode == "lenient")`.
    pub widened: bool,
    /// **THÊM (retro Epic 5, AI-3 — 2026-09-03).** Tổng số Tác phẩm ĐANG có mặt trong chỉ mục
    /// — xem [`crate::core::library::indexer::SearchReport::works_total`]. Bề mặt ĐỘC LẬP với
    /// `hits`/`total`: phải hiện được cả khi lượt tìm CÓ kết quả (`3 kết quả` trong khi 35/47
    /// Tác phẩm vô hình là đúng thứ trường này tồn tại để nói ra).
    pub works_total: usize,
    /// **THÊM (retro Epic 5, AI-3).** Số Tác phẩm CÓ văn bản trong chỉ mục — xem
    /// [`crate::core::library::indexer::SearchReport::works_with_text`].
    pub works_with_text: usize,
    pub scope: String,
    pub chapters_total: usize,
    pub chapters_filtered_out: usize,
    pub work_counts: Vec<WorkSearchCount>,
    /// A count at the candidate ceiling is a lower bound; Works sorted after the cut may be missing.
    pub source_counts_capped: bool,
}

impl From<CoreSearchReport> for SearchReport {
    fn from(report: CoreSearchReport) -> Self {
        Self {
            hits: report.hits.into_iter().map(SearchHit::from).collect(),
            total: report.total,
            indexed_segments: report.indexed_segments,
            short_query: report.short_query,
            truncated: report.truncated,
            mode: report.mode.as_str().to_owned(),
            effective_mode: report.effective_mode.as_str().to_owned(),
            widened: report.widened,
            works_total: report.works_total,
            works_with_text: report.works_with_text,
            scope: String::new(),
            chapters_total: report.chapters_total,
            chapters_filtered_out: report.chapters_filtered_out,
            work_counts: report
                .work_counts
                .into_iter()
                .map(|count| WorkSearchCount {
                    work_id: count.work_id,
                    target_count: count.target_count,
                    source_count: count.source_count,
                    source_count_is_lower_bound: count.source_count_is_lower_bound,
                })
                .collect(),
            source_counts_capped: report.source_counts_capped,
        }
    }
}

/// **Hàm thuần** — tìm kiếm full-text xuyên TOÀN BỘ Library (FR8), Story 5.9. `query` KHÔNG
/// được `trim()`/chuẩn hoá ở đây — đó là việc của tầng gọi (frontend không phát IPC cho một ô
/// tìm rỗng, §I/O Matrix "Truy vấn rỗng"); [`Indexer::search`] tự an toàn với một chuỗi rỗng
/// nếu nó lỡ tới đây.
///
/// `limit = None` ⇒ [`DEFAULT_SEARCH_LIMIT`] — chỗ gọi (webview) không phải biết con số đó.
///
/// The diacritic mode is derived from the query (AD-61); there is no `mode` parameter.
///
/// # Lỗi
/// `indexer = None` ⇒ `library.indexer_missing` (tái dùng [`indexer_is_missing`], cùng khuôn
/// mọi lệnh khác của tệp này — danh mục `MessageKey` ĐÓNG của story chỉ tái dùng khoá đã có,
/// không đúc khoá mới).
pub fn search_library(
    indexer: Option<&Indexer>,
    query: &str,
    limit: Option<u32>,
) -> Result<SearchReport, IpcError> {
    search_library_scoped(indexer, query, limit, &SearchArgs::default())
}

#[derive(Debug, Clone, Default)]
pub struct SearchArgs<'a> {
    pub scope: Option<&'a str>,
    /// Empty means no filter, unlike `SearchFilter::status` where `Some(vec![])` matches zero rows.
    pub status: Option<&'a [String]>,
    pub source_lang: Option<&'a str>,
    pub sort: Option<&'a str>,
    pub work_id: Option<&'a str>,
}

/// Every unknown wire value is rejected before any SQL runs.
pub fn search_library_scoped(
    indexer: Option<&Indexer>,
    query: &str,
    limit: Option<u32>,
    args: &SearchArgs<'_>,
) -> Result<SearchReport, IpcError> {
    let indexer = indexer.ok_or_else(indexer_is_missing)?;
    let limit = limit.map(|l| l as usize).unwrap_or(DEFAULT_SEARCH_LIMIT);
    let scope = match args.scope {
        None => SearchScope::default(),
        Some(raw) => SearchScope::from_wire(raw).ok_or_else(|| unknown_search_scope(raw))?,
    };
    let status = match args.status {
        None | Some([]) => None,
        Some(raw) => {
            let mut parsed = Vec::with_capacity(raw.len());
            for value in raw {
                parsed.push(
                    LifecycleStatus::from_wire(value)
                        .ok_or_else(|| crate::commands::lifecycle::unknown_status(value))?,
                );
            }
            Some(parsed)
        }
    };
    let sort = match args.sort {
        None => None,
        Some(raw) => Some(WorkSortKey::from_wire(raw).ok_or_else(|| unknown_sort(raw))?),
    };
    if let Some(lang) = args.source_lang
        && !matches!(lang, "zh" | "en")
    {
        let mut params = BTreeMap::new();
        params.insert("source_lang".to_owned(), lang.to_owned());
        return Err(IpcError::new(
            "import.unsupported_source_lang",
            MessageKey::ImportUnsupportedSourceLang,
            params,
            false,
        ));
    }
    let filter = SearchFilter {
        scope,
        status,
        source_lang: args.source_lang.map(str::to_owned),
        sort,
        work_id: args.work_id.map(str::to_owned),
    };
    let report = indexer.search_filtered(query, limit, filter)?;
    let mut wire = SearchReport::from(report);
    wire.scope = scope.as_str().to_owned();
    Ok(wire)
}

/// One row of the import entry list: the verdict of [`classify_import_files`] for one path.
/// `kind`: `text` / `bilingual` / `docx` / `unsupported`; `problem`: `None` or the reason the row blocks
/// the batch (`unsupported` / `kind_mismatch` / `one_bilingual_only`).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct ClassifiedImportFileWire {
    pub path: String,
    pub stem: String,
    pub kind: String,
    pub problem: Option<String>,
}

/// `verdict`: `empty` / `text` / `bilingual` / `docx` / `has_unsupported` / `mixed_kinds` /
/// `multiple_bilingual`; only `text`, `bilingual` and `docx` let the primary button go on.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct ImportClassificationWire {
    pub files: Vec<ClassifiedImportFileWire>,
    pub verdict: String,
}

/// The one classification both entry points (OS dialog and drop) end in.
pub fn classify_import_files(paths: &[String]) -> ImportClassificationWire {
    let classified = crate::core::segment::import::classify_import_paths(paths);
    ImportClassificationWire {
        files: classified
            .files
            .into_iter()
            .map(|file| ClassifiedImportFileWire {
                path: file.path,
                stem: file.stem,
                kind: file.kind.as_str().to_owned(),
                problem: file.problem.map(|p| p.as_str().to_owned()),
            })
            .collect(),
        verdict: classified.verdict.as_str().to_owned(),
    }
}

/// Sáu vỏ `#[tauri::command]` — ba của Story 5.3, [`library_list_works`] của Story 5.4,
/// [`library_search`] của Story 5.9, cộng [`library_list_orphans`].
/// **Không một quy tắc nào sống ở đây.**
pub mod wire {
    use tauri::Manager as _;
    use tauri_plugin_dialog::DialogExt as _;

    use tauri_plugin_opener::OpenerExt as _;

    use super::{
        OrphanEntry, RescanReport, WorkListReport, indexer_is_missing, root_invalid,
        store_is_missing,
    };
    use crate::core::i18n::IpcError;
    use crate::core::library::indexer::Indexer;
    use crate::core::store::Store;

    /// Vỏ IPC của [`super::rescan`] — nhìn CÙNG thư mục gốc mà
    /// [`crate::commands::project::resolve_library_root`] cho lượt tạo Tác phẩm nhìn.
    ///
    /// 🔴 **`(async)` KHÔNG PHẢI TRANG TRÍ.** Một lượt quét chạm mọi `.atproj` trong gốc —
    /// trên một thư viện lớn đó là I/O đồng bộ đáng kể cộng một lượt ghi qua
    /// `store::Writer`; chạy trên luồng chính sẽ chặn đúng vòng lặp sự kiện mà AC1 đòi giữ
    /// mượt ("giao diện còn bấm/gõ được suốt lượt"). `#[tauri::command(async)]` đưa THÂN HÀM
    /// sang một luồng worker của runtime tokio đa luồng (`async_runtime::spawn`), không đổi
    /// một dòng thân hàm — cùng khuôn năm vỏ CHẶN của `commands/glossary.rs`. Cổng canh:
    /// `config_invariants.rs::the_blocking_wires_run_off_the_main_thread`.
    #[tauri::command(async)]
    pub fn library_rescan(app: tauri::AppHandle) -> Result<RescanReport, IpcError> {
        let indexer = app.try_state::<Indexer>();
        let store = app.try_state::<Store>();
        let root = crate::commands::project::resolve_library_root(&app, store.as_deref())?;
        // Cùng `store` vừa dùng cho `resolve_library_root` -- `Indexer::rebuild` cần nó để
        // ghi/đọc `library_orphan` (phán quyết Ice #1). Một `try_state` DUY NHẤT cho cả hai.
        super::rescan(indexer.as_deref(), store.as_deref(), &root)
    }

    /// Vỏ IPC của [`super::forget_orphan`].
    ///
    /// 🔴 `(async)` — cùng lý do [`library_rescan`]: một lượt ghi qua `store::Writer` là một
    /// chờ đồng bộ trên luồng gọi, và cổng `the_blocking_wires_run_off_the_main_thread` canh
    /// TẤT CẢ ba vỏ của tệp này như một nhóm, không phân biệt "nặng"/"nhẹ".
    #[tauri::command(async)]
    pub fn library_forget_orphan(
        app: tauri::AppHandle,
        work_id: String,
        // 🔵 THÊM (2026-08-27, vòng rà THỨ HAI P9) — frontend gửi `name` (đã hiển thị sẵn
        // trên màn hình) để một lượt từ chối nói được TÊN, không chỉ UUID trần.
        name: String,
    ) -> Result<Vec<OrphanEntry>, IpcError> {
        let indexer = app.try_state::<Indexer>();
        // `library_orphan` sống ở `global.db` (phán quyết Ice #1) -- fetch cùng khuôn hai vỏ
        // kia của tệp này.
        let store = app.try_state::<Store>();
        super::forget_orphan(indexer.as_deref(), store.as_deref(), &work_id, &name)
    }

    /// Vỏ IPC mở hộp thoại CHỌN THƯ MỤC rồi đổi `AppConfig::library_root` + quét lại ngay
    /// trên thư mục vừa chọn — AD-48.
    ///
    /// 🔴 **P1 (khuôn chép từ `commands::glossary::wire::glossary_export_tier`) — kiểm
    /// `Indexer` có mặt TRƯỚC khi mở hộp thoại.** Không lãng phí một lượt tương tác người
    /// dùng cho một thao tác chắc chắn trượt vì `Indexer` chưa được quản lý.
    ///
    /// Huỷ hộp thoại ⇒ `Ok(None)` — không ghi cấu hình, không quét, không một biến thể lỗi
    /// (§I/O Matrix "Huỷ hộp thoại").
    ///
    /// 🔴 **`(async)` KHÔNG PHẢI TRANG TRÍ — thiếu nó là TREO ỨNG DỤNG.**
    /// `blocking_pick_folder()` chặn vòng lặp sự kiện mà chính hộp thoại đang chờ, đúng lớp
    /// lỗi đã ĐO ở Story 3.10b (macOS báo "Not Responding"). `#[tauri::command(async)]` chạy
    /// nó trên một luồng worker của runtime tokio đa luồng, ngoài luồng chính.
    #[tauri::command(async)]
    pub fn library_choose_root(app: tauri::AppHandle) -> Result<Option<RescanReport>, IpcError> {
        // 🔵 THÊM (2026-08-27, vòng rà bốn lớp P8) — kiểm CẢ `Store` lẫn `Indexer` TRƯỚC khi
        // mở hộp thoại, không chỉ `Indexer`. `apply_chosen_root` sẽ tự trả lỗi qua
        // `put_config` nếu `Store` vắng mặt, nhưng CHỈ SAU KHI người dùng đã duyệt xong một
        // thư mục -- đúng thứ khuôn P1 (chép từ `commands::glossary::wire::glossary_export_tier`)
        // tồn tại để tránh: "không lãng phí một lượt tương tác người dùng cho một thao tác
        // chắc chắn trượt".
        if app.try_state::<Store>().is_none() {
            return Err(store_is_missing());
        }
        // Chỉ kiểm SỰ CÓ MẶT trước dialog (P1) -- khoá LẠI sau khi đóng.
        if app.try_state::<Indexer>().is_none() {
            return Err(indexer_is_missing());
        }

        let picked = app.dialog().file().blocking_pick_folder();
        // Huy hop thoai di qua CUNG mot ham thuan voi nhanh chon that -- vo nay khong tu
        // quyet dinh gi. Xem doc-comment cua `super::apply_chosen_root`.
        let path = match picked {
            Some(picked) => Some(picked.into_path().map_err(|_| root_invalid())?),
            None => None,
        };

        // Khoa MOI, sau khi hop thoai da dong (P1) -- khong tai dung gia tri doc truoc dialog.
        let store = app.try_state::<Store>();
        let indexer = app.try_state::<Indexer>();
        super::apply_chosen_root(store.as_deref(), indexer.as_deref(), path.as_deref())
    }

    fn picked_to_wire(picked: tauri_plugin_dialog::FilePath) -> Result<String, IpcError> {
        picked
            .into_path()
            .ok()
            .and_then(|path| path.to_str().map(str::to_owned))
            .ok_or_else(import_path_invalid)
    }

    fn import_path_invalid() -> IpcError {
        IpcError::new(
            "library.import_path_invalid",
            crate::core::i18n::MessageKey::Unknown,
            Default::default(),
            false,
        )
    }

    /// Only paths cross to the webview, as with a drop; `None` is a cancelled dialog. The files
    /// come back already classified, through the same function as a drop.
    /// `(async)`: `blocking_pick_files()` blocks the calling thread.
    #[tauri::command(async)]
    pub fn library_pick_import_files(
        app: tauri::AppHandle,
    ) -> Result<Option<super::ImportClassificationWire>, IpcError> {
        let Some(picked) = app
            .dialog()
            .file()
            .add_filter(
                "Import",
                &crate::core::segment::import::IMPORT_ENTRY_EXTENSIONS,
            )
            .blocking_pick_files()
        else {
            return Ok(None);
        };
        let paths = picked
            .into_iter()
            .map(picked_to_wire)
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Some(super::classify_import_files(&paths)))
    }

    #[tauri::command]
    pub fn library_classify_import_paths(paths: Vec<String>) -> super::ImportClassificationWire {
        super::classify_import_files(&paths)
    }

    /// `(async)`: `blocking_pick_folder()` blocks the calling thread.
    #[tauri::command(async)]
    pub fn library_relocate_orphan(
        app: tauri::AppHandle,
        work_id: String,
    ) -> Result<Option<RescanReport>, IpcError> {
        if app.try_state::<Store>().is_none() {
            return Err(store_is_missing());
        }
        if app.try_state::<Indexer>().is_none() {
            return Err(indexer_is_missing());
        }
        let root = {
            let store = app.try_state::<Store>();
            crate::commands::project::resolve_library_root(&app, store.as_deref())?
        };

        let picked = app
            .dialog()
            .file()
            .set_directory(&root)
            .blocking_pick_folder();
        let path = match picked {
            Some(picked) => Some(picked.into_path().map_err(|_| root_invalid())?),
            None => None,
        };

        let store = app.try_state::<Store>();
        let indexer = app.try_state::<Indexer>();
        super::relocate_orphan(
            indexer.as_deref(),
            store.as_deref(),
            &work_id,
            path.as_deref(),
            &root,
        )
    }

    /// IPC shell of [`super::delete_work`]. Wire parameter: `workId`.
    #[tauri::command(async)]
    pub fn library_delete_work(app: tauri::AppHandle, work_id: String) -> Result<(), IpcError> {
        super::delete_work_in_app(&app, &work_id)
    }

    #[tauri::command(async)]
    pub fn library_rebuild_index(app: tauri::AppHandle) -> Result<RescanReport, IpcError> {
        let indexer = app.try_state::<Indexer>();
        let store = app.try_state::<Store>();
        let root = crate::commands::project::resolve_library_root(&app, store.as_deref())?;
        super::rebuild_index(indexer.as_deref(), store.as_deref(), &root)
    }

    #[tauri::command]
    pub fn library_index_rebuilt_at(app: tauri::AppHandle) -> Result<Option<String>, IpcError> {
        let indexer = app.try_state::<Indexer>();
        super::index_rebuilt_at(indexer.as_deref())
    }

    #[tauri::command(async)]
    pub fn library_open_work_folder(
        app: tauri::AppHandle,
        work_id: String,
    ) -> Result<(), IpcError> {
        let indexer = app.try_state::<Indexer>();
        let opener = |path: &std::path::Path| {
            app.opener()
                .open_path(path.display().to_string(), None::<&str>)
                .map_err(std::io::Error::other)
        };
        super::open_work_folder(indexer.as_deref(), &work_id, &opener)
    }

    /// Vỏ IPC của [`super::list_works`] — Story 5.4 (bộ lọc trạng thái) + Story 5.6 (lĩnh vực
    /// · ngôn ngữ nguồn · sắp xếp). `invoke()` gửi camelCase: `sourceLang` trên dây, không
    /// `source_lang` (`src/AGENTS.md`).
    ///
    /// Đọc thuần khỏi `library-index.db` -- không ghi, không cần `(async)` (khác ba vỏ trên
    /// của tệp này: chúng chặn vì I/O đồng bộ trên `.atproj`/hộp thoại, còn đây là một câu
    /// `SELECT` duy nhất qua kết nối đọc của pool).
    #[tauri::command]
    pub fn library_list_works(
        app: tauri::AppHandle,
        filter: Option<Vec<String>>,
        genre: Option<String>,
        source_lang: Option<String>,
        sort: Option<String>,
    ) -> Result<WorkListReport, IpcError> {
        let indexer = app.try_state::<Indexer>();
        super::list_works(
            indexer.as_deref(),
            filter.as_deref(),
            genre.as_deref(),
            source_lang.as_deref(),
            sort.as_deref(),
        )
    }

    /// Vỏ IPC của [`super::list_orphans`] — cùng khuôn [`library_list_works`]: đọc
    /// thuần, không `(async)` (một câu `SELECT` qua kết nối đọc của pool cộng một lượt đọc
    /// `global.db`, không I/O đồng bộ trên `.atproj`/hộp thoại).
    #[tauri::command]
    pub fn library_list_orphans(app: tauri::AppHandle) -> Result<Vec<OrphanEntry>, IpcError> {
        let indexer = app.try_state::<Indexer>();
        let store = app.try_state::<Store>();
        super::list_orphans(indexer.as_deref(), store.as_deref())
    }

    /// Vỏ IPC của [`super::search_library`] — Story 5.9, FR8.
    ///
    /// 🔴 **`(async)`** — khác [`library_list_works`] (một `SELECT` duy nhất): mỗi lượt tìm
    /// chạy CẢ HAI chỉ mục FTS5 (§Always: không một bộ điều phối chọn một nhánh), và nhánh
    /// `trigram` còn kéo theo một bước xác minh chuỗi con Ở RUST trên TOÀN BỘ tập ứng viên
    /// (`search_candidate_ceiling`, tới 50× `limit`) trước khi cắt còn `limit` — nặng hơn hẳn
    /// một lượt liệt kê `library_work`. Cổng canh:
    /// `config_invariants.rs::the_blocking_wires_run_off_the_main_thread`.
    #[expect(
        clippy::too_many_arguments,
        reason = "IPC command parameters mirror the wire contract field for field"
    )]
    #[tauri::command(async)]
    pub fn library_search(
        app: tauri::AppHandle,
        query: String,
        limit: Option<u32>,
        scope: Option<String>,
        status: Option<Vec<String>>,
        source_lang: Option<String>,
        sort: Option<String>,
        work_id: Option<String>,
    ) -> Result<super::SearchReport, IpcError> {
        let indexer = app.try_state::<Indexer>();
        let args = super::SearchArgs {
            scope: scope.as_deref(),
            status: status.as_deref(),
            source_lang: source_lang.as_deref(),
            sort: sort.as_deref(),
            work_id: work_id.as_deref(),
        };
        super::search_library_scoped(indexer.as_deref(), &query, limit, &args)
    }
}

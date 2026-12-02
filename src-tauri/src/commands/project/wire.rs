use super::{
    FileImportBatchWire, ImportEncodingPreview, IpcError, OpenWork, OpenWorkState,
    PendingImportSourceState, Tier2BlockOverridesState, cancel_import_preview,
    no_pending_import_source, replace_open_work, resolve_library_root, spawn_import_scan,
};
use crate::core::cleanup::CleanupRule;
use crate::core::i18n::MessageKey;
use crate::core::library::WorkMeta;
use crate::core::library::indexer::Indexer;
use crate::core::scope::ScopeResolver;
use crate::core::store::Store;
use crate::core::webimport;

/// Luật làm sạch ĐÃ PHÂN GIẢI (hai tầng hợp nhất qua `ScopeResolver::apply_merge`) cho
/// lượt gọi HIỆN TẠI — Story 6.5. Đọc CẢ HAI tầng MỖI LƯỢT gọi (không cache): `global.db`
/// luôn có; `project.db` chỉ có khi một Tác phẩm đang mở (`OpenWorkState`).
///
/// Lỗi (kho vắng mặt, `ScopeResolver::apply_merge` từ chối) rơi về **0 luật** kèm chẩn
/// đoán — cùng khuôn `resolve_configured_library_root`: luật làm sạch là một tiện ích
/// bổ trợ, một sự cố ở đây không được phép làm cả màn xem trước sập.
///
/// Takes no destination: only [`resolve_cleanup_rules_for`] calls it, for a new-Work destination.
fn resolve_cleanup_rules<R: tauri::Runtime>(app: &tauri::AppHandle<R>) -> Vec<CleanupRule> {
    use tauri::Manager as _;

    let global_state = app.try_state::<Store>();
    let Some(global) = global_state.as_deref() else {
        eprintln!("cleanup[rules] global.db chua duoc quan ly, roi ve 0 luat");
        return Vec::new();
    };

    let Some(work_state) = app.try_state::<OpenWorkState>() else {
        return resolve_cleanup_rules_against(&ScopeResolver::global_only(), global, None);
    };
    let guard = work_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    match guard.as_ref() {
        Some(open) => resolve_cleanup_rules_against(&open.scope, global, Some(&open.store)),
        None => resolve_cleanup_rules_against(&ScopeResolver::global_only(), global, None),
    }
}

/// **THÊM 2026-09-16 (Story 6.7b, AC3)** — luật làm sạch cho một chỗ gọi CÓ khái niệm
/// đích (every import preview and confirm shell). `Some(work_id)` ⇒ tầng Tác
/// phẩm phân giải từ ĐÍCH đó, KHÔNG từ `OpenWorkState` — xem
/// [`resolve_cleanup_rules_for_destination`]. `None` (đích = Tác phẩm MỚI) uỷ thác
/// NGUYÊN VẸN cho [`resolve_cleanup_rules`] ở trên — giữ đúng hành vi hôm nay: hợp nhất
/// luật của bất kỳ Tác phẩm nào đang mở. Đó là một khiếm khuyết ĐÃ BIẾT cho đích "Tác
/// phẩm mới" (`deferred-work.md §*Deferred from: 6-5-luat-lam-sach-lo-ra-va-hien-thu-sap-xoa (2026-09-05)*`), không phải điều story này sửa — story chỉ
/// mở nửa ĐỌC cho đích LÀ một Tác phẩm có sẵn (§Never: "This story needs only the read
/// half").
fn resolve_cleanup_rules_for<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    destination: Option<&str>,
) -> Vec<CleanupRule> {
    use tauri::Manager as _;

    let Some(work_id) = destination else {
        return resolve_cleanup_rules(app);
    };
    let global_state = app.try_state::<Store>();
    let Some(global) = global_state.as_deref() else {
        eprintln!("cleanup[rules] global.db chua duoc quan ly, roi ve 0 luat");
        return Vec::new();
    };
    resolve_cleanup_rules_for_destination(app, global, work_id)
}

/// Story 6.7b (AC3) — tầng Tác phẩm cho MỘT đích cụ thể, KHÔNG từ `OpenWorkState`. Tái
/// dùng `Store` đang mở nếu đích TRÙNG Tác phẩm đang mở (không mở lần hai cùng một
/// `project.db` — `src-tauri/AGENTS.md:30`); ngược lại mở TẠM qua [`super::open_work`]
/// (giữ nguyên kiểm `db_path.exists()` của nó trước khi chạm `Store::open` — đúng
/// doc-comment `open_work`, không ghi đĩa cho một đích chưa từng có `project.db`) rồi
/// ĐÓNG NGAY sau khi đọc xong — đây chỉ là một lượt ĐỌC cho màn xem trước, không phải một
/// lượt GHI, nên không có lý do giữ kết nối đó sống lâu hơn lượt gọi này.
///
/// Lỗi (không có trong chỉ mục, `project.db` không mở được, …) rơi về **0 luật** kèm chẩn
/// đoán — cùng triết lý `resolve_cleanup_rules`. Lỗi CỨNG (từ chối xác nhận thật sự) cho
/// một đích đã biến mất sống ở chỗ khác: [`super::open_work`] được gọi LẠI, nghiêm túc, ở
/// `confirm_import_with_encoding` lúc xác nhận.
/// 🔵 **SỬA 2026-09-16 (Story 6.7b, Phase 4)** — thân hàm nay CHỈ lo phần KHÔNG THUẦN
/// (lấy `open`/`destination` ra khỏi `OpenWorkState`/`Indexer`); quyết định "tầng Work của
/// AI thắng" chuyển hẳn vào [`super::resolve_work_tier_cleanup_rules_for_destination`] — lõi
/// THUẦN mà `tests/cleanup_contract.rs` gọi thẳng không cần `AppHandle`. Hành vi cho MỌI
/// chỗ gọi sản phẩm không đổi (đọc CẢ HAI nhánh trước/sau sửa: khớp `open` ⇒ tái dùng store
/// đang mở; không khớp/không mở gì ⇒ mở tạm qua `Indexer`+`open_work` rồi đóng ngay).
fn resolve_cleanup_rules_for_destination<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    global: &Store,
    work_id: &str,
) -> Vec<CleanupRule> {
    use tauri::Manager as _;

    let report_err = |detail: std::fmt::Arguments| {
        eprintln!("cleanup[rules] {detail}");
        Vec::new()
    };

    let work_state = app.try_state::<OpenWorkState>();
    let guard = work_state
        .as_ref()
        .map(|s| s.lock().unwrap_or_else(std::sync::PoisonError::into_inner));
    let open_ref: Option<&OpenWork> = guard.as_ref().and_then(|g| g.as_ref());

    if let Some(open) = open_ref
        && open.meta.work_id == work_id
    {
        return super::resolve_work_tier_cleanup_rules_for_destination(open, Some(open), global)
            .unwrap_or_else(|err| {
                report_err(format_args!("phan giai that bai, roi ve 0 luat: {err}"))
            });
    }

    let Some(indexer) = app.try_state::<Indexer>() else {
        return report_err(format_args!(
            "Indexer chua duoc quan ly, roi ve 0 luat cho dich {work_id}"
        ));
    };
    let indexed = match indexer.find_work(work_id) {
        Ok(found) => found,
        Err(err) => {
            return report_err(format_args!(
                "khong doc duoc chi muc cho dich {work_id}: {err}"
            ));
        }
    };
    let opened = match super::open_work(work_id, indexed.as_ref()) {
        Ok(opened) => opened,
        Err(err) => {
            return report_err(format_args!("khong mo duoc dich {work_id}: {err:?}"));
        }
    };
    let rules = super::resolve_work_tier_cleanup_rules_for_destination(&opened, open_ref, global)
        .unwrap_or_else(|err| {
            eprintln!("cleanup[rules] phan giai that bai, roi ve 0 luat: {err}");
            Vec::new()
        });
    opened.store.close();
    rules
}

/// **THÊM 2026-09-16 (Story 6.7b, AC3)** — đích ĐANG CẤT của phiên xem trước hiện tại
/// (nếu có), best-effort `None` khi [`PendingImportSourceState`] chưa được quản lý —
/// cùng triết lý mọi state Tauri vắng mặt khác trong tệp này: một vỏ TINH CHỈNH giữa
/// phiên (đổi override khối tầng 2, dời con trỏ Chương xem trước) không được phép sập vì
/// thiếu dây, nó chỉ rơi về hành vi hôm nay (tầng Tác phẩm từ `OpenWorkState`). Dùng bởi
/// `tier2_block_set_kept`/`tier2_block_confirm_range`/`preview_chapter_detail` —
/// `reload_url_import_item`/`remove_url_import_item` đã giữ sẵn `pending_state` nên đọc
/// thẳng qua [`super::current_pending_destination`] mà không cần hàm này.
fn pending_destination(app: &tauri::AppHandle) -> Option<String> {
    use tauri::Manager as _;

    app.try_state::<PendingImportSourceState>()
        .and_then(|state| super::current_pending_destination(&state))
}

fn resolve_cleanup_rules_against(
    resolver: &ScopeResolver,
    global: &Store,
    work: Option<&Store>,
) -> Vec<CleanupRule> {
    match crate::core::cleanup::resolve_two_tiers(resolver, global, work) {
        Ok(rules) => rules,
        Err(err) => {
            eprintln!("cleanup[rules] phan giai that bai, roi ve 0 luat: {err}");
            Vec::new()
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.9 — trạng thái giữ/loại khối tầng 2, `Tier2BlockOverridesState`.
// ─────────────────────────────────────────────────────────────────────────

/// Đọc bản sao HIỆN HÀNH của `Tier2BlockOverridesState` — best-effort RỖNG khi state chưa
/// được `.manage(...)` (lỗi lắp dây ở `lib.rs`), cùng triết lý `resolve_cleanup_rules`:
/// một tiện ích bổ trợ trượt không được làm sập cả lượt IPC chính.
fn resolve_tier2_block_overrides<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
) -> Vec<Option<bool>> {
    use tauri::Manager as _;

    match app.try_state::<Tier2BlockOverridesState>() {
        Some(state) => {
            let guard = state
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            guard.clone()
        }
        None => {
            eprintln!(
                "webimport[tier2] Tier2BlockOverridesState chua duoc quan ly, roi ve 0 override"
            );
            Vec::new()
        }
    }
}

/// Dọn `Tier2BlockOverridesState` — best-effort (state vắng mặt không phải một lỗi để mà
/// ném, cùng lý do [`resolve_tier2_block_overrides`]).
fn reset_tier2_block_overrides<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    use tauri::Manager as _;

    if let Some(state) = app.try_state::<Tier2BlockOverridesState>() {
        super::reset_block_overrides(&state);
    }
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.15 — trạng thái xuất xứ NGƯỜI DÙNG gõ đè, theo Chương —
// `ChapterOriginOverridesState`. Cùng khuôn hai hàm ngay trên.
// ─────────────────────────────────────────────────────────────────────────

/// Đọc bản sao HIỆN HÀNH của `ChapterOriginOverridesState` — best-effort RỖNG khi state
/// chưa được `.manage(...)`.
fn resolve_chapter_origin_overrides<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
) -> Vec<Option<super::ChapterOriginOverride>> {
    use tauri::Manager as _;

    match app.try_state::<super::ChapterOriginOverridesState>() {
        Some(state) => {
            let guard = state
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            guard.clone()
        }
        None => {
            eprintln!(
                "webimport[origin] ChapterOriginOverridesState chua duoc quan ly, roi ve 0 override"
            );
            Vec::new()
        }
    }
}

/// Dọn `ChapterOriginOverridesState` — best-effort.
fn reset_chapter_origin_overrides<R: tauri::Runtime>(app: &tauri::AppHandle<R>) {
    use tauri::Manager as _;

    if let Some(state) = app.try_state::<super::ChapterOriginOverridesState>() {
        super::reset_chapter_origin_overrides(&state);
    }
}

/// Vỏ IPC — ghi một lượt sửa tay xuất xứ (một hoặc nhiều trong bốn ô) cho Chương thứ
/// `chapter_index` (0-based, vị trí trong danh sách Chương của lượt nhập ĐANG XEM TRƯỚC)
/// vào `ChapterOriginOverridesState`. **Không một quy tắc nào sống ở đây** — đọc
/// [`super::set_chapter_origin_override`].
///
/// ⚠️ Bốn tham số Option: `None` ⇔ ô đó CHƯA bị chạm (dùng nguyên giá trị máy);
/// `Some(v)` ⇔ đã chạm, `v` rỗng sau khi cắt ⇒ cột ghi `NULL` lúc xác nhận. Frontend GỌI
/// LẠI lệnh này với TOÀN BỘ bốn trường mỗi lần một ô đổi (form "sửa tại chỗ" giữ trạng
/// thái bốn ô trong một draft duy nhất — xem `src/ChapterOrigin.vue`).
#[tauri::command]
pub fn set_chapter_origin_override(
    app: tauri::AppHandle,
    chapter_index: usize,
    author: Option<String>,
    site_name: Option<String>,
    url: Option<String>,
    published_at: Option<String>,
) {
    use tauri::Manager as _;

    let Some(state) = app.try_state::<super::ChapterOriginOverridesState>() else {
        eprintln!(
            "webimport[origin] ChapterOriginOverridesState chua duoc quan ly, bo qua luot sua"
        );
        return;
    };
    super::set_chapter_origin_override(
        &state,
        chapter_index,
        super::ChapterOriginOverride {
            author,
            site_name,
            url,
            published_at,
        },
    );
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.8 (NFR19, AD-41) — nhật ký domain: nối bản ghi + đọc số domain phân biệt.
// ─────────────────────────────────────────────────────────────────────────
//
// 🔴 Cả hai hàm dưới đây coi `webimport::DomainLogState` VẮNG MẶT là một lỗi LẮP DÂY
// (`lib.rs::open_work_slot` không `.manage` nó), không phải một lý do để chặn thao tác
// sản phẩm chính (tải/tải lại một URL) — cùng triết lý `resolve_cleanup_rules` ngay
// trên: một tiện ích bổ trợ (ở đây là TÍNH MINH BẠCH, không phải đường ghi chính) trượt
// thì rơi về giá trị AN TOÀN kèm chẩn đoán, không làm sập cả lượt IPC.

/// Nối `entries` vào nhật ký của phiên chạy — best-effort, xem lý do ở trên.
fn append_domain_log(app: &tauri::AppHandle, entries: Vec<webimport::DomainLogEntry>) {
    use tauri::Manager as _;

    if entries.is_empty() {
        return;
    }
    match app.try_state::<webimport::DomainLogState>() {
        Some(state) => webimport::append_domain_log_entries(&state, entries),
        None => eprintln!(
            "webimport[domain_log] DomainLogState chua duoc quan ly - bo qua {} ban ghi",
            entries.len()
        ),
    }
}

/// Số domain PHÂN BIỆT trong nhật ký của cả phiên chạy — best-effort, xem lý do ở trên.
fn domain_log_domain_count(app: &tauri::AppHandle) -> usize {
    use tauri::Manager as _;

    match app.try_state::<webimport::DomainLogState>() {
        Some(state) => webimport::distinct_domain_count(&state),
        None => {
            eprintln!("webimport[domain_log] DomainLogState chua duoc quan ly - dem tra ve 0");
            0
        }
    }
}

/// Thứ hai lệnh trả về — [`WorkMeta`] **cộng đường dẫn thư mục trên đĩa**.
///
/// ─────────────────────────────────────────────────────────────────────────────
/// 🔴 VÌ SAO `folder` PHẢI ĐI RA — AC6 KHÔNG GIAO ĐƯỢC NẾU THIẾU NÓ
/// ─────────────────────────────────────────────────────────────────────────────
/// AC6 hứa với người dùng *"copy thư mục là đủ để sao lưu"*. Một lời hứa về **một
/// thư mục cụ thể** mà không nói thư mục đó ở đâu thì không thực hiện được.
/// Và tên thư mục **không** suy ra được từ `meta.name`: `sanitize_name` thay ký tự
/// cấm (`Tập 1: Khởi đầu` → `Tập 1_ Khởi đầu`), và trùng tên thì thêm hậu tố
/// ` (2)` — nên chỉ Rust mới biết tên thật. Code review 2026-08-06.
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật với mọi struct qua biên.
#[derive(Debug, Clone, serde::Serialize)]
pub struct CreatedWork {
    /// Metadata vừa ghi xuống `meta.json`.
    pub meta: WorkMeta,
    /// Đường dẫn **tuyệt đối** tới `<Tên>.atproj/` trên máy này.
    ///
    /// ⚠️ Đây là một giá trị **qua IPC**, không phải một giá trị **ghi xuống đĩa** —
    /// AC5 cấm đường dẫn tuyệt đối bên trong `meta.json`/`project.db`, không cấm
    /// nói cho người dùng biết Tác phẩm của họ nằm ở đâu.
    pub folder: String,
    /// **THÊM 2026-09-08 (Story 6.11, FR127)** — số HÀNG `asset` đã chèn. `0` cho mọi
    /// lượt tạo KHÔNG đi qua đường URL (dán văn bản, tệp) — không `#[serde(rename_all
    /// = "camelCase")]` (cùng luật mọi struct qua dây, `project_contract.rs` khoá dây).
    ///
    /// 🔵 **SỬA 2026-09-09 (vòng rà đối kháng 3, mục T1).** Câu cũ khai "số ảnh đã tải &
    /// ghi thành công" — SAI trong ca DEDUP (D2, `commands::project::OpenWork::images_saved`
    /// đã sửa CÙNG câu này ở bản `OpenWork`, nhưng bỏ sót đúng bản SONG SINH này mà
    /// frontend thật sự đọc qua dây): cùng một URL ảnh dùng lại ở hai Chương chỉ tải/ghi
    /// MỘT tệp nhưng sinh HAI hàng `asset` ⇒ `images_saved == 2` trong khi số TỆP thật là
    /// 1. Trường này đếm HÀNG, không đếm TỆP.
    pub images_saved: u32,
    /// **THÊM 2026-09-08 (Story 6.11, FR127)** — số ảnh GIỮ nhưng không có hàng `asset`.
    /// Bề mặt HIỂN THỊ con số này là nợ có chủ (`deferred-work.md`) — trường có mặt ở đây
    /// để KHÔNG bị bịa lại một lần nữa khi bề mặt đó được dựng.
    pub images_failed: u32,
    /// Cảnh báo KHÔNG CHẶN — `true` khi nội dung vừa ghi/thêm trông như một ngôn ngữ khác
    /// `source_lang` đã khai. Xem
    /// `commands::project::OpenWork::source_lang_mismatch`/`source_lang_looks_mismatched`.
    pub source_lang_mismatch: bool,
}

impl CreatedWork {
    /// Gói một [`OpenWork`] thành thứ đi qua dây được — `Store` không `Serialize`.
    fn from_open(open: &OpenWork) -> Self {
        Self {
            meta: open.meta.clone(),
            folder: open.dir.display().to_string(),
            images_saved: open.images_saved,
            images_failed: open.images_failed,
            source_lang_mismatch: open.source_lang_mismatch,
        }
    }
}

/// **THÊM Story 5.7.** Kết quả của [`open_work`] (vỏ IPC) — hình dạng [`CreatedWork`]
/// MỞ RỘNG thêm `chapter_id`: mở một Tác phẩm đã có luôn kèm Chương nó sẽ mở (Chương
/// đầu theo `(ord, id)`, xem §Design Notes "Vì sao KHÔNG có Chương mở gần nhất" của
/// `5-7-danh-sach-chuong-va-mo-chuong-vao-workspace.md`), nên trả cả hai trong MỘT lượt
/// IPC thay vì bắt webview gọi thêm `read_open_chapter` ngay sau khi mở.
///
/// ⚠️ `#[serde(rename_all = ...)]` KHÔNG đặt — cùng luật với mọi struct qua biên.
#[derive(Debug, Clone, serde::Serialize)]
pub struct OpenedWork {
    /// Metadata của Tác phẩm vừa mở lại.
    pub meta: WorkMeta,
    /// Đường dẫn **tuyệt đối** tới `<Tên>.atproj/` trên máy này — cùng lý do
    /// [`CreatedWork::folder`].
    pub folder: String,
    /// [`OpenWork::chapter_id`] as is: `None` for a Work with no Chapter left.
    pub chapter_id: Option<i64>,
}

impl OpenedWork {
    /// Gói một [`OpenWork`] thành thứ đi qua dây được — cùng khuôn `CreatedWork::from_open`.
    fn from_open(open: &OpenWork) -> Self {
        Self {
            meta: open.meta.clone(),
            folder: open.dir.display().to_string(),
            chapter_id: open.chapter_id,
        }
    }
}

/// `Indexer` chưa được quản lý (mở `library-index.db` thất bại lúc khởi động) — tái dùng
/// [`MessageKey::StoreOpenFailed`] thay vì đúc một khoá thứ ba, đúng khuôn
/// `commands::library::indexer_is_missing` (danh mục đóng của story này chỉ thêm ĐÚNG BA
/// khoá: `WorkMetaTooNew`/`WorkOpenFailed`/`LibraryWorkNotIndexed`).
fn indexer_is_missing() -> IpcError {
    let mut params = std::collections::BTreeMap::new();
    params.insert("store".to_owned(), "library_index".to_owned());
    IpcError::new(
        "library.indexer_missing",
        MessageKey::StoreOpenFailed,
        params,
        false,
    )
}

/// Đưa Tác phẩm/trạng thái vòng đời vừa ghi vào `library-index.db` — Story 5.2, AD-8
/// "`.atproj` ghi trước, chỉ mục ghi sau".
///
/// ─────────────────────────────────────────────────────────────────────────────
/// 🔴 VÌ SAO Ở LỚP VỎ, KHÔNG BÊN TRONG MỘT HÀM THUẦN
/// ─────────────────────────────────────────────────────────────────────────────
/// `Indexer` sống trong state của Tauri — chỉ có ở lớp vỏ, không trong các hàm thuần của
/// `super::create_work`/`commands::lifecycle` (nhận `&Path`/`Option<&OpenWork>`, không
/// `AppHandle`, để `tests::` gọi được không cần webview, cùng khuôn `src-tauri/AGENTS.md`).
/// Gọi tới đây **chỉ khi** hàm thuần tương ứng đã trả `Ok` — tức `write_atomic` đã chạy
/// xong và `.atproj` đã đầy đủ trên đĩa (§Boundaries "Thứ tự ghi") — nên đặt lời gọi này
/// ở lớp vỏ, ngay sau khi hàm thuần trả về, giữ NGUYÊN thứ tự mà đặt nó bên trong hàm
/// thuần sẽ cho ra.
///
/// 🔴 Lỗi chỉ mục **KHÔNG** được làm hỏng lượt ghi đã commit vào `.atproj` — chẩn đoán
/// rồi ĐI TIẾP, trả `Ok` cho người dùng như bình thường. Đây chính là "chỉ mục lỗi không
/// làm hỏng `.atproj`" viết bằng mã.
///
/// 🔵 **SỬA (2026-08-27, Story 5.4) — đổi tên từ `reindex_after_create_work`, và mệnh đề
/// "chỗ gọi thứ hai" đã HẾT ĐÚNG.** Tên cũ chỉ đúng khi có ĐÚNG hai chỗ gọi
/// (`lib.rs::open_library_index` lúc khởi động, và chính hàm này sau khi tạo Tác phẩm).
/// Story này thêm chỗ gọi THỨ BA: `commands::lifecycle::wire` gọi lại đúng hàm này sau
/// MỖI lượt ghi trạng thái Chương/ghi đè Tác phẩm (§Always: *"vỏ IPC gọi lại đúng hàm
/// reindex đã có, không tự UPDATE library_work"*) — tên mới nói đúng vai trò CHUNG của
/// nó (đưa mọi thay đổi vào chỉ mục), không còn khoá vào MỘT sự kiện cụ thể.
pub(crate) fn reindex_library<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    root: &std::path::Path,
) {
    use tauri::Manager as _;

    let Some(indexer) = app.try_state::<crate::core::library::indexer::Indexer>() else {
        eprintln!("library[index] Indexer chua duoc quan ly -- bo qua luot dua vao chi muc");
        return;
    };
    // Phan quyet Ice #1 (2026-08-27) -- co mo coi song o `library_orphan` (global.db),
    // nen `rebuild` can mot `&Store` toan cuc. `open_global_store` chay TRUOC setup nay
    // (xem `resolve_library_root` ngay tren chinh ham goi), nen Store da (co the) duoc
    // `app.manage()`.
    let global = app.try_state::<Store>();
    match indexer.rebuild(root, global.as_deref()) {
        // Vòng rà ba lớp, P7 — `RebuildOutcome` không còn bị vứt: xung đột `work_id`/
        // entry bị bỏ qua phải có ÍT NHẤT một dòng chẩn đoán, cùng khuôn `lib.rs::open_library_index`.
        Ok(outcome) => outcome.log_if_notable("reindex"),
        Err(err) => {
            eprintln!("library[index] rebuild that bai: {err}");
        }
    }
}

/// Vỏ IPC của [`super::create_work_from_text`].
///
/// ⚠️ Trả về [`CreatedWork`] — vỏ **không** trả `OpenWork` ra ngoài (nó mang `Store`,
/// không `Serialize`); quản lý `OpenWork` trong state qua [`replace_open_work`].
///
/// 🔴 **VÌ SAO VỎ NÀY Ở LẠI, DÙ 0 CHỖ GỌI SẢN PHẨM (vòng rà đối kháng 2, mục 5)** —
/// `src/**` không còn chỗ nào gọi tới đây kể từ Story 6.3 (nộp form đi qua màn xem
/// trước bảng mã, xem `wire::confirm_import_with_encoding`), và adapter TS
/// `createWorkFromText` (`src/config/project.ts`) đã bị XOÁ vì lý do đó. Vỏ RUST này
/// KHÔNG bị xoá theo: 15+ tệp `e2e/specs/**` gọi thẳng
/// `internals.invoke('create_work_from_text', {...})` để dựng fixture NHANH, cố ý đi
/// đường IPC trực tiếp — bỏ qua UI, bỏ qua màn xem trước, đúng ý đồ của một bàn fixture
/// (xem `e2e/support/workspace.mjs`). Xoá vỏ này phá TOÀN BỘ hạ tầng đó.
///
/// Bất biến "không byte nào xuống đĩa trước khi xác nhận" (§Always spec 6.3) vì thế là
/// một mệnh đề về ĐƯỜNG SẢN PHẨM (`src/**`), không phải về TOÀN BỘ bề mặt IPC — cổng
/// canh nó là `tests/frontend/noProductPathBypassesEncodingPreview.test.ts` (quét
/// `src/**`, không quét `e2e/**` — `e2e/**` được PHÉP đi tắt có chủ ý).
///
/// 🔴 **`#[tauri::command(async)]` trên một hàm ĐỒNG BỘ — CƠ CHẾ, viết một lần ở đây và
/// năm vỏ dưới trỏ về.** Macro sinh `body_async`
/// (`tauri-macros-2.6.3/src/command/wrapper.rs:361-396`), bọc lời gọi đồng bộ trong
/// `async move { … }` rồi giao cho `respond_async_serialized`
/// (`tauri-2.11.5/src/ipc/mod.rs:343`) → `respond_async_serialized_inner` (`:371`) →
/// `async_runtime::spawn` (`:375`) → **`tokio::spawn` trên runtime ĐA LUỒNG**
/// (`async_runtime.rs:103-113`; `default_runtime` ở `:222` dựng `TokioRuntime::new()`).
/// ⇒ thân hàm chạy trên một **luồng worker tokio**, không phải luồng chính — đó là thứ gỡ
/// lượt treo cửa sổ. **KHÔNG** phải một "sync threadpool": `spawn_blocking`
/// (`async_runtime.rs:290`) không nằm trên đường này, và chuỗi `"sync_threadpool"` ở
/// `wrapper.rs:264` chỉ được `tracing::debug_span!` ở `:278` đọc — một nhãn log, không
/// điều khiển gì. Không đổi một dòng thân hàm; chỉ tham số phải `Send`, và vỏ này nhận
/// `AppHandle` cùng các giá trị sở hữu.
///
/// **Vỏ này CHẶN vì:** `reindex_library` ngay dưới là một lượt quét TOÀN BỘ thư mục gốc
/// Library (`Indexer::rebuild(root)`), chạy sau mỗi lượt tạo. Không phải mạng: hình `Blob`
/// để `blocks` rỗng nên `prepare_chapter_images` không với tới `webimport::fetch` từ đây.
/// 🔵 **SỬA 2026-09-15 (vòng rà 3)** — câu này từng trỏ `core/segment/pipeline.rs:702`.
/// Dòng ấy là `blocks: vec![None; n]` trong khởi tạo `Flow` DÙNG CHUNG, mà cả ba hình
/// (`Blob`, `Chapters`, `Bilingual`) đều đi qua như nhau (`match` ở `:680-692`) — nên nó
/// không phân biệt được `Blob` với đường URL và không đỡ được kết luận. Lý do ĐÚNG: bước
/// rót `blocks` chỉ chạy trên đường HTML/URL (`Step::ExtractMainContent`), nói rõ tại
/// `pipeline.rs:1554-1560`. Kết luận không đổi, chỉ chỗ trỏ đổi.
/// Cổng canh: `config_invariants.rs::the_blocking_wires_run_off_the_main_thread`.
#[tauri::command(async)]
pub fn create_work_from_text(
    app: tauri::AppHandle,
    name: String,
    source_lang: String,
    genre: String,
    text: String,
) -> Result<CreatedWork, IpcError> {
    use tauri::Manager as _;
    // 🔴 Story 5.3 — resolve_library_root, KHÔNG default_library_root: một Tác phẩm
    // mới phải sinh ra trong đúng thư mục người dùng đã chọn, nếu không AC5 của story
    // mở ra một chỗ rỗng im lặng thứ hai (xem doc-comment của resolve_library_root).
    let root = resolve_library_root(&app, app.try_state::<Store>().as_deref())?;
    let opened = super::create_work_from_text(&root, &name, &source_lang, &genre, text)?;
    let created = CreatedWork::from_open(&opened);
    reindex_library(&app, &root);
    // 🔴 Chốt `work_id`/`chapter_ids`/`source_lang` TRƯỚC khi `opened` bị `move` vào
    // `replace_open_work` — Story 3.5, spawn lượt quét SAU khi Tác phẩm đã vào state.
    let work_id = opened.meta.work_id.clone();
    let chapter_ids = opened.new_chapter_ids.clone();
    let scan_source_lang = source_lang.clone();
    replace_open_work(&app, opened);
    // Import đã commit và `OpenWorkState` đã thay xong. Spawn lỗi chỉ làm mất lượt
    // quét nền; biến một thành công đã ghi xuống đĩa thành lỗi IPC sẽ khiến người
    // dùng thử lại và tạo một Tác phẩm trùng.
    Ok(super::keep_committed_import_when_scan_spawn_fails(
        created,
        || spawn_import_scan(app, work_id, chapter_ids, scan_source_lang),
    ))
}

/// Vỏ IPC của [`super::create_work_from_file`]. Cùng lý do "ở lại dù 0 chỗ gọi sản
/// phẩm" với `create_work_from_text` ngay trên — đọc doc-comment ở đó.
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ ⇒ thân hàm chạy trên một **luồng
/// worker tokio** (`tokio::spawn`, KHÔNG phải `spawn_blocking`, không phải luồng chính) —
/// chuỗi dẫn chứng đầy đủ ở doc-comment `create_work_from_text` ngay trên.
///
/// **Vỏ này CHẶN vì:** `import_file` đọc TRỌN tệp vào bộ nhớ, trần `MAX_IMPORT_BYTES` =
/// 100 MB (`core/segment/import.rs:82`, kiểm ở `:684`), cộng một lượt giải nén `.docx`;
/// rồi mới tới trọn pipeline và `reindex_library`. Đây là chi phí theo KÍCH THƯỚC TỆP,
/// khác hẳn lý do của `create_work_from_text` (theo kích thước THƯ VIỆN).
#[tauri::command(async)]
pub fn create_work_from_file(
    app: tauri::AppHandle,
    name: String,
    source_lang: String,
    genre: String,
    path: String,
) -> Result<CreatedWork, IpcError> {
    use tauri::Manager as _;
    // 🔴 Cùng lý do nhánh `create_work_from_text` ngay trên.
    let root = resolve_library_root(&app, app.try_state::<Store>().as_deref())?;
    let opened = super::create_work_from_file(
        &root,
        &name,
        &source_lang,
        &genre,
        std::path::Path::new(&path),
    )?;
    let created = CreatedWork::from_open(&opened);
    reindex_library(&app, &root);
    // 🔴 Cùng lý do nhánh `create_work_from_text` ngay trên — chốt trước khi `move`.
    let work_id = opened.meta.work_id.clone();
    let chapter_ids = opened.new_chapter_ids.clone();
    let scan_source_lang = source_lang.clone();
    replace_open_work(&app, opened);
    Ok(super::keep_committed_import_when_scan_spawn_fails(
        created,
        || spawn_import_scan(app, work_id, chapter_ids, scan_source_lang),
    ))
}

/// Vỏ IPC — nhánh DÁN VĂN BẢN của màn xem trước bảng mã (Story 6.3, FR126). Văn bản dán
/// tay đã LÀ `String` từ lúc rời webview — không byte thô nào để đọc lại, nên đây KHÔNG
/// thể trượt bằng chính lượt đọc (`Result` vẫn cần: xem lỗi "state chưa quản lý" dưới
/// đây).
/// **Không một quy tắc nào sống ở đây** — đọc [`super::preview_import_encoding`] và
/// [`super::stash_pending_import_source_for`].
///
/// 🔵 **THÊM 2026-09-04 (Story 6.4) — tham số `source_lang`.** KHÔNG phải một command
/// mới, KHÔNG một lượt đọc thêm: `sourceLang` đã có sẵn ở form phía frontend TRƯỚC khi
/// lệnh này được gọi (`src/importPreviewState.ts::openWith` đã nhận nó làm tham số từ
/// trước Story 6.3) — chỉ là trước story này chưa có lý do để gửi nó xuống.
///
/// # Lỗi
/// - [`PendingImportSourceState`] chưa được `app.manage(...)` (lỗi cấu hình `setup()`) ⇒
///   `import.no_pending_source`, TƯỜNG MINH. 🔴 SỬA (vòng rà đối kháng 2, mục 1) — bản
///   trước `eprintln!` rồi vẫn trả `Ok(preview)`: người dùng thấy màn xem trước chạy
///   BÌNH THƯỜNG, chọn một ứng viên, bấm "Xác nhận" — rồi mọi lượt xác nhận đều trượt
///   với `no_pending_source`, không một manh mối nào giải thích vì sao. Đây là một lượt
///   XUỐNG CẤP IM LẶNG đúng lớp lỗi mà AGENTS.md gọi tên là trung tâm của dự án.
/// 🔵 **THÊM 2026-09-05 (Story 6.6) — tham số `chapter_pattern`.** Mẫu phân tách Chương
/// là tham số MỖI LƯỢT NHẬP (§Always spec 6.6) — KHÔNG lưu ở đâu cả giữa hai lượt gọi,
/// frontend gửi lại nó ở MỌI lượt xem trước/xác nhận (`src/importPreviewState.ts`).
/// 🔴 **THÊM 2026-09-16 (Story 6.7b, FR122 nửa hai) — tham số `destination`.**
/// `None` ⇒ đích Tác phẩm MỚI (hành vi hôm nay, KHÔNG đổi một byte — AC "New Work
/// (regression)"); `Some(work_id)` ⇒ luật làm sạch tầng Tác phẩm phân giải từ ĐÍCH đó,
/// không từ `OpenWorkState` (AC3). Chỉ ảnh hưởng màn xem trước hiển thị — xác nhận đọc
/// LẠI đích của chính nó, không tin tham số này (§Always: mọi tham số per-call của vỏ
/// này đều nạp lại lúc xác nhận, cùng khuôn `cleanup_rules`/`chapter_pattern`).
///
/// 🔴 **`(async)`.** Vỏ này `.lock()`
/// [`PendingImportSourceState`] (qua [`super::stash_pending_import_source_for`]) TRÊN LUỒNG
/// CHÍNH nếu còn đồng bộ, trong khi `confirm_import_with_encoding`/`confirm_bilingual_import`
/// (đã `(async)`) GIỮ khoá đó xuyên suốt phần đọc-rồi-ghi — có thể tới N × 20 giây khi đang
/// tải ảnh (xem doc-comment `confirm_import_with_encoding`). Một vỏ ĐỒNG BỘ gọi `.lock()`
/// trong cửa sổ đó chặn LUỒNG CHÍNH tới khi lượt kia xong — đúng lớp rủi ro mà
/// `config_invariants.rs::the_blocking_wires_run_off_the_main_thread`'s doc-comment đã tự
/// nêu tên cho `OpenWorkState` ("GIỚI HẠN THẬT của cổng này"), áp lại cho
/// `PendingImportSourceState`. `(async)` đưa thân hàm ra khỏi luồng chính — cùng cơ chế
/// `tokio::spawn` trên runtime đa luồng, xem doc-comment `create_work_from_text`.
#[tauri::command(async)]
pub fn preview_import_encoding_from_text(
    app: tauri::AppHandle,
    text: String,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    destination: Option<String>,
) -> Result<ImportEncodingPreview, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    let shape = super::import_text(text);
    let source_lang = super::resolve_preview_source_lang(Some(&shape), &source_lang)?;
    // Story 6.9 — đường dán văn bản KHÔNG BAO GIỜ bóc nội dung chính (`extract_main_content
    // == false`), nên `&[]` không mất gì; dọn `Tier2BlockOverridesState` cho nhất quán
    // VÒNG ĐỜI của một lượt xem trước MỚI (xem doc-comment kiểu đó).
    reset_tier2_block_overrides(&app);
    // 🔴 SỬA 2026-09-10 (Story 6.15, lượt rà) — dọn `ChapterOriginOverridesState` CÙNG lượt.
    // Thiếu dòng này, một lượt gõ đè xuất xứ ở màn URL bị HUỶ rồi mở lại bằng dán tay/tệp
    // vẫn ĐỌC ĐƯỢC override CŨ lúc `confirm_import_with_encoding` (state đó chỉ được đọc,
    // không được RESET, ở lượt HUỶ — xem doc-comment `ChapterOriginOverridesState` mục
    // "Reset khi nào") — bốn ô của một Chương dán tay/tệp thật sự sẽ mang xuất xứ của một
    // lượt nhập URL đã bỏ, đúng lớp lỗi "rỗng/hỏng ngầm" mà AGENTS.md gọi tên là trung tâm.
    reset_chapter_origin_overrides(&app);
    let preview = super::preview_import_encoding_resolved(
        &shape,
        &source_lang,
        &cleanup_rules,
        pattern.as_ref(),
        &[],
        // Đường tệp/dán tay — 0 mục URL để mà hỏng (§Always spec 6.10: "đường tệp/dán
        // tay truyền 0").
        0,
        // Đường tệp/dán tay không bao giờ bóc xuất xứ (`extract_main_content == false`)
        // — Story 6.15, cùng lý lẽ `&[]` của `block_overrides` ngay trên.
        &[],
    );
    // Văn bản dán tay không bao giờ có một `DocxSidecar` (xem doc-comment kiểu đó).
    super::stash_pending_import_source_for(&state, shape, None, destination);
    Ok(preview)
}

/// Vỏ IPC — nhánh TỆP của màn xem trước bảng mã (Story 6.3, FR126; mở rộng N tệp Story
/// 6.6b, FR14). [`super::import_files`] đọc byte thô ĐÚNG MỘT LẦN mỗi tệp ở đây;
/// `confirm_import_with_encoding` CLONE từ [`PendingImportSourceState`], không đọc lại
/// đĩa.
///
/// 🔵 **SỬA 2026-09-15 (Story 6.6b) — tham số đổi từ `path: String` sang `paths:
/// Vec<String>`, kiểu trả đổi từ `ImportEncodingPreview` sang [`FileImportBatchWire`].**
/// Đây là hình dạng DÂY MỚI của vỏ này — một envelope PER-ITEM cho MỌI N (kể cả N = 1,
/// §Always spec 6.6b: "one shape to reason about"), thay vì trả thẳng
/// `ImportEncodingPreview`. `paths` rỗng ⇒ [`super::import_files`] trả
/// `Err(ImportError::EmptyFileList)`, đi thẳng qua `?` (I/O Matrix "Empty list"). Một mục
/// KHÔNG đọc được (quyền, quá cỡ, `.docx`/`.csv`/`.tsv` bên trong một batch N > 1) không
/// làm hỏng cả lượt — nó ở lại trong `items` với lý do riêng, và `encoding_preview`
/// chuyển `None` (điều kiện ĐỦ để khoá xác nhận, §Decisions).
///
/// # Lỗi
/// - [`PendingImportSourceState`] chưa được quản lý ⇒ `import.no_pending_source`, cùng lý
///   do nhánh DÁN VĂN BẢN ngay trên.
/// - `paths` rỗng ⇒ `import.empty_file_list` (`?` từ [`super::import_files`]).
/// - `paths.len() == 1` và tệp đó không đọc được ⇒ lỗi TOÀN CỤC của chính tệp đó (không
///   có "phần còn lại" để mà giữ — §Always spec 6.6b: N = 1 y hệt hôm nay).
/// 🔵 **THÊM 2026-09-05 (Story 6.6) — tham số `chapter_pattern`**, cùng lý do nhánh DÁN
/// VĂN BẢN ngay trên.
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ ⇒ thân hàm chạy trên một **luồng
/// worker tokio** (`tokio::spawn`, KHÔNG phải `spawn_blocking`, không phải luồng chính) —
/// chuỗi dẫn chứng đầy đủ ở doc-comment `create_work_from_text`.
///
/// **Vỏ này CHẶN vì:** cùng trần 100 MB của `import_file`
/// (`core/segment/import.rs:82`/`:684`) — đọc TRỌN MỖI tệp cộng giải nén `.docx` khi
/// N = 1 — nhưng ở lượt XEM TRƯỚC, tức TRƯỚC khi người dùng xác nhận bất cứ điều gì; lượt
/// treo rơi vào đúng nhịp người dùng còn đang cân nhắc, không phải nhịp họ đã chấp nhận
/// chờ.
/// 🔴 **THÊM 2026-09-16 (Story 6.7b) — tham số `destination`**, cùng lý do nhánh DÁN
/// VĂN BẢN (`preview_import_encoding_from_text`).
#[tauri::command(async)]
pub fn preview_import_encoding_from_file<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    paths: Vec<String>,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    destination: Option<String>,
) -> Result<FileImportBatchWire, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    // 🔴 SỬA 2026-09-16 (phản biện) — `import_files` trượt (danh sách rỗng, hoặc MỘT
    // đường dẫn không đọc được ở N = 1) KHÔNG còn thoát bằng `?` trần. `?` trả lỗi TRƯỚC
    // khi chạm `state` — một `PipelineShape` đã cất từ một lượt xem trước TRƯỚC ĐÓ (còn
    // hợp lệ, `PendingImportSourceState` chưa từng dọn) sống sót qua lượt gọi TRƯỢT này và
    // vẫn xác nhận được, dù màn hình vừa báo lỗi. Dọn Ô ĐANG CHỜ trên đường lỗi này, cùng
    // khuôn `cancel_import_preview` ở nhánh "còn mục hỏng" ngay dưới.
    let lone_docx = match paths.as_slice() {
        [only] if crate::core::segment::import::is_docx(std::path::Path::new(only)) => {
            match crate::core::segment::import::read_docx_source(std::path::Path::new(only)) {
                Ok(source) => Some(source),
                Err(err) => {
                    cancel_import_preview(&state);
                    return Err(err.into());
                }
            }
        }
        _ => None,
    };
    let outcome = match &lone_docx {
        Some(source) => super::docx_text_outcome(source),
        None => match super::import_files(&paths) {
            Ok(outcome) => outcome,
            Err(err) => {
                cancel_import_preview(&state);
                return Err(err.into());
            }
        },
    };
    // Story 6.9 — cùng lý do nhánh DÁN VĂN BẢN ở trên: đường tệp KHÔNG BAO GIỜ bóc nội
    // dung chính (kể cả `.docx` — Story 6.12: nó không đi qua `dom_smoothie`).
    reset_tier2_block_overrides(&app);
    // 🔴 SỬA 2026-09-10 (Story 6.15, lượt rà) — cùng lý do nhánh DÁN VĂN BẢN ở trên.
    reset_chapter_origin_overrides(&app);

    // 🔵 SỬA 2026-09-16 (phản biện) — quyết định "mọi mục OK / khoá / cất" nay sống trong
    // [`super::build_file_import_batch_wire`] (hàm THUẦN, `tests/**` gọi được không cần
    // `tauri::AppHandle`) thay vì chỉ ở đây.
    let source_lang = match super::resolve_preview_source_lang(Some(&outcome.shape), &source_lang) {
        Ok(resolved) => resolved,
        Err(err) => {
            cancel_import_preview(&state);
            return Err(err);
        }
    };
    let (batch, all_ok) = super::build_file_import_batch_wire(
        &outcome,
        &source_lang,
        &cleanup_rules,
        pattern.as_ref(),
    );
    if all_ok {
        super::stash_pending_docx_import_source(
            &state,
            outcome.shape,
            outcome.docx_sidecar,
            lone_docx,
            destination,
        );
    } else {
        // Một mục hỏng: không có gì hợp lệ để mà cất — dọn ô đang chờ, cùng khuôn
        // `sync_pending_from_url_items` (đường URL) khi còn mục hỏng.
        cancel_import_preview(&state);
    }
    Ok(batch)
}

/// Vỏ IPC — xác nhận lượt nhập với bảng mã đã chọn (Story 6.3, FR126). **Không một quy
/// tắc nào sống ở đây** — lõi là [`super::confirm_import_with_encoding`] (hàm thuần,
/// điểm gọi [`super::create_work`] DUY NHẤT của đường CÓ xem trước bảng mã — không một
/// chỗ gọi `run_import` thứ hai, §Always spec 6.3); vỏ này chỉ phân giải thư mục gốc,
/// gói kết quả thành [`CreatedWork`], và nối tiếp lượt tái lập chỉ mục + quét Glossary
/// đúng khuôn `create_work_from_text`/`create_work_from_file`.
///
/// # Lỗi
/// - `encoding` không giải ngược được thành một bảng mã ⇒ `import.unrecognized_encoding`,
///   TƯỜNG MINH, không âm thầm rơi về UTF-8 (§Design Notes spec 6.3);
/// - không có lượt xem trước nào đang treo ⇒ `import.no_pending_source`;
/// - byte không giải mã được với CHÍNH bảng mã đã chọn ⇒ `import.undecodable_bytes`, nêu
///   đích danh bảng mã đó — ô đang chờ GIỮ NGUYÊN, chọn một ứng viên khác rồi xác nhận
///   lại không đòi đọc nguồn lần hai.
/// 🔵 **THÊM 2026-09-05 (Story 6.6) — tham số `chapter_pattern`.** Xem trước và xác nhận
/// phải trùng từng byte (§Always spec 6.6) — frontend gửi lại CÙNG mẫu đã dùng ở lượt
/// xem trước gần nhất, không một cơ chế "nhớ mẫu" nào ở tầng Rust.
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ ⇒ thân hàm chạy trên một **luồng
/// worker tokio** (`tokio::spawn`, KHÔNG phải `spawn_blocking`, không phải luồng chính) —
/// chuỗi dẫn chứng đầy đủ ở doc-comment `create_work_from_text`.
///
/// 🔴 **Vỏ này CHẶN vì MẠNG, TUẦN TỰ — vỏ nặng nhất của cả tệp.** `create_work` →
/// [`super::prepare_chapter_images`] (`:975`) → `fetch_and_write_one_asset` (`:1402`) →
/// `webimport::fetch` (`:1282`): một vòng lặp TUẦN TỰ, mỗi ảnh chờ tới `REQUEST_TIMEOUT`
/// = 20 giây (`core/webimport/fetcher.rs:85`). ⇒ một lượt nhập từ URL có N ảnh trên một
/// host chết đứng cửa sổ tới **N × 20 giây**, và suốt khoảng đó vỏ này còn GIỮ khoá
/// [`PendingImportSourceState`].
///
/// ⚠️ `(async)` **không rút ngắn** lượt chờ đó — nó chỉ dời chỗ chờ khỏi luồng giao diện.
/// Ngân sách thời gian, tiến độ và huỷ giữa chừng cho vòng lặp ảnh là nợ CÓ CHỦ riêng
/// (`deferred-work.md`, Story 6.11, chủ Ice).
///
/// 🔴 **THÊM 2026-09-16 (Story 6.7b, FR122 nửa hai) — đích đọc từ
/// `PendingImportSourceState`, KHÔNG một tham số riêng.** `None` (phiên đang treo nhắm
/// Tác phẩm MỚI, hoặc không có gì đang treo) ⇒ hành vi hôm nay KHÔNG đổi một byte (AC
/// "New Work (regression)"): nhánh này gọi lại ĐÚNG [`super::confirm_import_with_encoding`]
/// / `create_work` như trước story này. `Some(work_id)` ⇒ đường APPEND: phân giải đích qua
/// `OpenWorkState` nếu nó TRÙNG Tác phẩm đang mở (tái dùng `Store`, không mở kết nối ghi
/// thứ hai tới cùng `project.db` — `src-tauri/AGENTS.md:30`), ngược lại qua
/// [`super::open_work`] (đúng khuôn `wire::open_work` ngay dưới) — rồi gọi
/// [`super::confirm_append_import_with_encoding_with_progress`]. Đích được đọc LẠI ở đây qua
/// [`super::current_pending_destination`] (không phải một cache của lớp gọi) và
/// [`super::open_work`]/`Indexer::find_work` chạy LẠI, nghiêm túc — đích có thể đã biến
/// mất giữa lượt xem trước và lượt xác nhận này (§I/O Matrix "Destination vanished") —
/// trả lỗi CÓ TÊN (`library.work_not_indexed`/`work.open_failed`/`work.meta_too_new` —
/// tái dùng nguyên vẹn, không đúc khoá mới, xem Implementation Notes).
///
/// ⚠️ **Vì sao KHÔNG một tham số `destination`/`destination_work_id` riêng cho vỏ này** —
/// xem doc-comment [`super::PendingImportSource::destination_work_id`]: đích của một
/// phiên là bất biến trong suốt phiên (không màn hình nào cho đổi đích giữa chừng), và
/// NĂM vỏ khác của cùng phiên (`reload_url_import_item`/`remove_url_import_item`/
/// `tier2_block_set_kept`/`tier2_block_confirm_range`/`preview_chapter_detail`) cũng cần
/// đúng giá trị này để dựng lại màn xem trước đang hiện — nó thuộc về state CỦA PHIÊN,
/// không phải tham số của một LƯỢT GỌI, và đọc nó ở đây theo đúng nguồn đó thay vì một
/// tham số riêng vừa tránh trùng lặp vừa tránh một chỗ hai nguồn có thể lệch nhau.
#[tauri::command(async)]
pub fn confirm_import_with_encoding<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    name: String,
    source_lang: String,
    genre: String,
    encoding: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
) -> Result<CreatedWork, IpcError> {
    use tauri::Manager as _;

    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let destination_work_id = super::current_pending_destination(&pending_state);
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    // 🔴 Nạp luật NGAY LÚC XÁC NHẬN, không tái dùng bộ đã nạp lúc xem trước — luật có
    // thể đã đổi giữa hai nhịp qua một lượt bật/tắt/soạn khác (§Always spec 6.5).
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination_work_id.as_deref());
    // 🔴 **THÊM 2026-09-07 (Story 6.9) — đúng cái vòng rà 1 đã hụt.** Đọc
    // `Tier2BlockOverridesState` NGAY LÚC XÁC NHẬN (cùng kỷ luật `cleanup_rules` ở trên),
    // truyền NGUYÊN VẸN xuống `create_work` — state đó chỉ RESET ở dưới, SAU KHI `?` đã
    // xác nhận thành công (đường lỗi giữ nguyên override để người dùng thử lại một ứng
    // viên bảng mã khác mà không mất lượt sửa tay vừa làm).
    let block_overrides = resolve_tier2_block_overrides(&app);
    // 🔴 **THÊM 2026-09-10 (Story 6.15)** — cùng kỷ luật `block_overrides` ngay trên.
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    let root = resolve_library_root(&app, app.try_state::<Store>().as_deref())?;
    // 🔴 **THÊM 2026-09-08 (Story 6.11, mục B1 vòng rà đối kháng 3 lớp)** — nhật ký domain
    // của PHA ẢNH nay được PUSH THẲNG vào state THẬT của phiên chạy TỪ BÊN TRONG
    // `create_work` (mỗi lời gọi `fetch` một lần, ngay khi hoàn tất) — KỂ CẢ khi
    // `confirm_import_with_encoding` sau đó trả `Err` (đĩa đầy giữa lúc ghi ảnh, §Always
    // "kể cả lượt trượt"). Không còn một bước `append_domain_log` RỜI sau `?` — bước đó
    // sẽ KHÔNG BAO GIỜ chạy trên đường lỗi (chính vấn đề mục B1 sửa), và giữ nó trên
    // đường thành công sẽ nối trùng hai lần cùng một lô entry.
    //
    // ⚠️ Vắng `DomainLogState` (lỗi lắp dây ở `lib.rs`) ⇒ rơi về một kho TẠM cục bộ,
    // best-effort — cùng triết lý mọi state Tauri vắng mặt khác trong tệp này (chẩn đoán,
    // không chặn nghiệp vụ). Kho tạm này chỉ SỐNG trong lượt gọi này rồi mất — chấp nhận
    // được vì đây là đường KHÔNG BAO GIỜ xảy ra trên một app đã khởi động đúng
    // (`open_work_slot` luôn `.manage()` nó).
    let fallback_domain_log_state: webimport::DomainLogState = std::sync::Mutex::new(Vec::new());
    let domain_log_state = app.try_state::<webimport::DomainLogState>();
    let domain_log_state_ref = domain_log_state.as_deref().unwrap_or_else(|| {
        eprintln!("webimport[domain_log] DomainLogState chua duoc quan ly - dung kho tam");
        &fallback_domain_log_state
    });

    // A missing ImageDownloadGeneration state (a wiring bug) falls back to a local
    // best-effort counter, same as fallback_domain_log_state above: cancellation won't
    // work, but progress still emits.
    use tauri::Emitter as _;
    let image_generation_owned: super::ImageDownloadGeneration = app
        .try_state::<super::ImageDownloadGeneration>()
        .as_deref()
        .cloned()
        .unwrap_or_default();
    let image_generation = image_generation_owned.next();
    let should_cancel_images = move || !image_generation_owned.is_current(image_generation);
    let app_for_image_progress = app.clone();
    let mut on_image_progress = move |completed: usize, total: usize| {
        if let Err(err) = app_for_image_progress.emit(
            super::URL_IMPORT_IMAGE_PROGRESS_EVENT,
            super::ImportProgressEvent { completed, total },
        ) {
            eprintln!("project[image_progress] phat su kien that bai: {err}");
        }
    };

    let Some(work_id) = destination_work_id else {
        // Đường Tác phẩm MỚI — KHÔNG đổi so với trước Story 6.7b.
        let opened = super::confirm_import_with_encoding_with_progress(
            &root,
            &pending_state,
            &name,
            &source_lang,
            &genre,
            &encoding,
            cleanup_rules,
            pattern,
            block_overrides,
            origin_overrides,
            domain_log_state_ref,
            &mut on_image_progress,
            &should_cancel_images,
        )?;
        reset_tier2_block_overrides(&app);
        reset_chapter_origin_overrides(&app);
        if let Some(items_state) = app.try_state::<super::UrlImportItemsState>() {
            super::clear_url_import_items_after_successful_confirm(&items_state);
        }
        let created = CreatedWork::from_open(&opened);
        reindex_library(&app, &root);
        let work_id = opened.meta.work_id.clone();
        let chapter_ids = opened.new_chapter_ids.clone();
        let scan_source_lang = source_lang.clone();
        replace_open_work(&app, opened);
        return Ok(super::keep_committed_import_when_scan_spawn_fails(
            created,
            || spawn_import_scan(app, work_id, chapter_ids, scan_source_lang),
        ));
    };

    // Đường APPEND (Story 6.7b) — choreography dùng chung với song ngữ: `append_into_destination`.
    let (created, new_chapter_ids) = append_into_destination(&app, &root, &work_id, |open| {
        super::confirm_append_import_with_encoding_with_progress(
            open,
            &pending_state,
            &source_lang,
            &encoding,
            cleanup_rules,
            pattern,
            block_overrides,
            origin_overrides,
            domain_log_state_ref,
            &mut on_image_progress,
            &should_cancel_images,
        )
    })?;

    reset_tier2_block_overrides(&app);
    reset_chapter_origin_overrides(&app);
    if let Some(items_state) = app.try_state::<super::UrlImportItemsState>() {
        super::clear_url_import_items_after_successful_confirm(&items_state);
    }
    // Đường APPEND nay CŨNG quét Glossary, đúng khuôn nhánh
    // Tác phẩm MỚI ngay trên: `new_chapter_ids` là Chương VỪA GHI bởi CHÍNH lượt gọi này
    // (`OpenWork::new_chapter_ids`, không phải `Chương đang mở` — hai khái niệm khác nhau,
    // xem doc-comment trường đó), nên quét nó nói đúng về nội dung MỚI. Import đã commit —
    // spawn lỗi chỉ làm mất lượt quét nền, không phải lỗi IPC (cùng lý lẽ nhánh Tác phẩm
    // MỚI).
    Ok(super::keep_committed_import_when_scan_spawn_fails(
        created,
        || spawn_import_scan(app, work_id, new_chapter_ids, source_lang),
    ))
}

fn append_into_destination<R: tauri::Runtime>(
    app: &tauri::AppHandle<R>,
    root: &std::path::Path,
    work_id: &str,
    write: impl FnOnce(&mut OpenWork) -> Result<(), IpcError>,
) -> Result<(CreatedWork, Vec<i64>), IpcError> {
    use tauri::Manager as _;

    // Held across both branches: replace_open_work sweeps before it takes the
    // OpenWorkState lock, so it could delete images written but not yet referenced.
    let append_in_progress_state = app.try_state::<super::AppendInProgressState>();
    let append_in_progress_guard = append_in_progress_state
        .as_deref()
        .map(|state| super::AppendInProgressGuard::new(state, work_id.to_owned()));
    let open_state = app.try_state::<OpenWorkState>();
    let already_open = open_state.as_ref().is_some_and(|state| {
        let guard = state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        guard
            .as_ref()
            .is_some_and(|open| open.meta.work_id == work_id)
    });

    let changed_under_us = || -> IpcError {
        crate::core::library::WorkError::OpenFailed {
            name: work_id.to_owned(),
            detail: "OpenWorkState da doi Tac pham giua luc kiem tra va luc khoa lai".to_string(),
        }
        .into()
    };
    let (created, new_chapter_ids) = if already_open {
        let Some(state) = open_state.as_ref() else {
            return Err(changed_under_us());
        };
        let mut guard = state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        // The lock was released since the check above, so the open Work may have changed.
        let Some(open) = guard.as_mut().filter(|open| open.meta.work_id == work_id) else {
            return Err(changed_under_us());
        };
        write(open)?;
        (CreatedWork::from_open(open), open.new_chapter_ids.clone())
    } else {
        let Some(indexer) = app.try_state::<Indexer>() else {
            return Err(indexer_is_missing());
        };
        // Re-read the index: the destination may have vanished since the preview opened.
        // `open_destination_for_append` names the Work (`work.open_failed`) on a broken
        // project.db instead of the store-level code.
        let indexed = indexer.find_work(work_id)?;
        let mut opened = super::open_destination_for_append(work_id, indexed.as_ref())?;
        let global = app.try_state::<Store>();
        crate::commands::lifecycle::finish_lifecycle_write(
            write(&mut opened),
            Some(indexer.inner()),
            global.as_deref(),
            root,
        )?;
        let created = CreatedWork::from_open(&opened);
        let new_chapter_ids = opened.new_chapter_ids.clone();
        replace_open_work(app, opened);
        (created, new_chapter_ids)
    };
    drop(append_in_progress_guard);

    // The open-Work branch reindexes here, after the OpenWorkState lock is gone, so the
    // lock is not held across a Library disk scan.
    if already_open {
        reindex_library(app, root);
    }
    Ok((created, new_chapter_ids))
}

/// Vỏ IPC — màn xem trước bảng mã của đường nhập song ngữ (Story 6.16, FR115). Cùng
/// khuôn `preview_import_encoding_from_file`: **không một quy tắc nào sống ở đây** — đọc
/// [`super::preview_bilingual_import`] và [`super::stash_pending_import_source_for`] (tái
/// dùng, KHÔNG một state thứ ba — §Design Notes đầu mục Story 6.16 của `commands::project`).
///
/// Chỉ lượt MỞ đi qua vỏ này. Mọi lượt đổi cột, đảo vai, bật/tắt tiêu đề, sửa mẫu phân
/// tách sau đó đi qua `rebuild_bilingual_import_preview` — không đọc lại tệp.
///
/// # Lỗi
/// - [`PendingImportSourceState`] chưa được quản lý ⇒ `import.no_pending_source`;
/// - đuôi tệp không phải `.csv`/`.tsv`/`.docx` ⇒ `import.bilingual_unsupported_format`;
/// - `.docx` không có bảng hai cột ⇒ `import.bilingual_no_table`; `table_index` ngoài danh
///   sách ⇒ `import.bilingual_table_out_of_range`;
/// - ứng viên bảng mã đang chọn gặp một ô mở ngoặc kép không bao giờ đóng, hoặc tệp có ít
///   hơn hai cột ⇒ `import.bilingual_unterminated_quoted_field` /
///   `import.bilingual_too_few_columns`, TỪ CHỐI trước khi có gì để xem trước, và ô đang
///   chờ được dọn để không một nguồn CŨ nào nằm lại sau một lượt mở MỚI bị từ chối.
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ ⇒ thân hàm chạy trên một **luồng
/// worker tokio** (`tokio::spawn`, KHÔNG phải `spawn_blocking`, không phải luồng chính) —
/// chuỗi dẫn chứng đầy đủ ở doc-comment `create_work_from_text`.
///
/// **Vỏ này CHẶN vì:** [`super::import_bilingual_file`] (`core/segment/import.rs:737`)
/// gọi `std::fs::read` ở `:763` — đọc TRỌN tệp `.csv`/`.tsv` vào bộ nhớ, cùng trần
/// `MAX_IMPORT_BYTES` = 100 MB. Chỉ lượt MỞ đi qua đây; các lượt đổi cột/vai/tiêu đề sau
/// đó đi qua `rebuild_bilingual_import_preview` và KHÔNG đọc lại đĩa, nên đây là điểm
/// duy nhất của đường song ngữ trả giá đọc tệp.
#[expect(
    clippy::too_many_arguments,
    reason = "IPC command parameters mirror the wire contract field for field"
)]
#[tauri::command(async)]
pub fn preview_bilingual_import_from_file(
    app: tauri::AppHandle,
    path: String,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    source_column: usize,
    target_column: usize,
    has_header: bool,
    table_index: Option<usize>,
    destination: Option<String>,
    paragraph_blocks: bool,
) -> Result<super::BilingualImportEncodingPreview, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let shape = super::import_bilingual_file(std::path::Path::new(&path))?;
    // Cùng lý do `preview_import_encoding_from_file` dọn hai state này cho MỌI lượt xem
    // trước MỚI, kể cả khi đường hiện tại không đọc chúng — vòng đời NHẤT QUÁN quan
    // trọng hơn một lượt dọn thừa (xem doc-comment `Tier2BlockOverridesState`/
    // `ChapterOriginOverridesState` mục "Reset khi nào").
    reset_tier2_block_overrides(&app);
    reset_chapter_origin_overrides(&app);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    let preview = match super::preview_bilingual_import(
        &shape,
        &source_lang,
        &cleanup_rules,
        pattern.as_ref(),
        source_column,
        target_column,
        has_header,
        // Lượt MỞ luôn bắt đầu 0 quy nhóm — người dùng chưa thấy hàng lệch cặp nào để mà
        // sửa.
        &[],
        table_index,
        bilingual_unit(paragraph_blocks),
    ) {
        Ok(preview) => preview,
        Err(err) => {
            super::cancel_import_preview(&state);
            return Err(err);
        }
    };
    super::stash_pending_import_source_for(&state, shape, None, destination);
    Ok(preview)
}

fn bilingual_unit(paragraph_blocks: bool) -> crate::core::segment::bilingual::BilingualUnit {
    if paragraph_blocks {
        crate::core::segment::bilingual::BilingualUnit::Paragraph
    } else {
        crate::core::segment::bilingual::BilingualUnit::Sentence
    }
}

/// Opens a lone `.docx`: one read, shape detected from its content, both shapes buildable from
/// the stash afterwards. The envelope names the shape of the preview that was built.
/// `(async)`: reads and unzips the file, then locks `PendingImportSourceState`.
#[tauri::command(async)]
pub fn preview_docx_import(
    app: tauri::AppHandle,
    path: String,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    destination: Option<String>,
    paragraph_blocks: bool,
) -> Result<super::DocxImportPreviewWire, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let result = (|| {
        let source = crate::core::segment::import::read_docx_source(std::path::Path::new(&path))?;
        let shape = source.detected;
        let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
        super::preview_docx_import_shape(
            &state,
            source,
            shape,
            &source_lang,
            &cleanup_rules,
            pattern.as_ref(),
            destination,
            bilingual_unit(paragraph_blocks),
        )
    })();
    match result {
        Ok(wire) => {
            reset_tier2_block_overrides(&app);
            reset_chapter_origin_overrides(&app);
            Ok(wire)
        }
        Err(err) => {
            cancel_import_preview(&state);
            Err(err)
        }
    }
}

/// Rebuilds the other preview of the pending `.docx` from the stash, without reading the file
/// path; a refusal leaves the pending source as it was. `(async)`: locks
/// `PendingImportSourceState`.
#[tauri::command(async)]
pub fn switch_docx_import_shape(
    app: tauri::AppHandle,
    shape: String,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    paragraph_blocks: bool,
) -> Result<super::DocxImportPreviewWire, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let Some(shape) = super::docx_shape_from_wire(&shape) else {
        return Err(no_pending_import_source());
    };
    let wire = super::switch_docx_import_shape(
        &state,
        shape,
        &source_lang,
        &|destination| resolve_cleanup_rules_for(&app, destination),
        pattern.as_ref(),
        bilingual_unit(paragraph_blocks),
    )?;
    reset_tier2_block_overrides(&app);
    reset_chapter_origin_overrides(&app);
    Ok(wire)
}

/// Vỏ IPC — DỰNG LẠI màn xem trước song ngữ trên nguồn ĐANG CHỜ (Story 6.16, FR115), cho
/// mọi lượt đổi cột nguồn/đích, đảo vai, bật/tắt tiêu đề, sửa mẫu phân tách.
///
/// 🔴 **KHÔNG đọc tệp, KHÔNG cất lại nguồn, KHÔNG dọn override.** Quyết định Ice
/// 2026-09-11: *"toggling rebuilds the preview in memory"*. Bản đầu gọi lại
/// `preview_bilingual_import_from_file` với CÙNG `path` cho mọi lượt đổi — tức ĐỌC LẠI TỆP
/// mỗi lần, và một tệp bị sửa trên đĩa giữa hai lượt đổi cột sẽ lặng lẽ thay nguồn đang
/// xem trước. Vỏ này clone `shape` từ [`PendingImportSourceState`] — đúng byte mà lượt mở
/// đã đọc — rồi gọi lại [`super::preview_bilingual_import`]. Canh bằng
/// `ipc_contract.rs::the_three_bilingual_import_wires_are_registered_read_cleanup_rules_and_rebuild_never_reads_the_file`.
///
/// # Lỗi
/// - không có nguồn đang chờ ⇒ `import.no_pending_source`;
/// - lỗi hình dạng bảng của ứng viên đang chọn ⇒ như [`super::preview_bilingual_import`].
///
/// 🔴 **`(async)`.** `.lock()` [`PendingImportSourceState`]
/// TRỰC TIẾP ngay dưới, cùng lý do doc-comment `preview_import_encoding_from_text` (đọc ở
/// đó cho chuỗi dẫn chứng đầy đủ) — một lượt xác nhận `(async)` đang tải ảnh có thể giữ khoá
/// đó tới N × 20 giây.
#[expect(
    clippy::too_many_arguments,
    reason = "IPC command parameters mirror the wire contract field for field"
)]
#[tauri::command(async)]
pub fn rebuild_bilingual_import_preview(
    app: tauri::AppHandle,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    source_column: usize,
    target_column: usize,
    has_header: bool,
    // 🔴 **THÊM 2026-09-12 (Story 6.17, FR116)** — quy nhóm ĐANG có (mỗi lượt gõ một chỗ
    // cắt gọi lại vỏ này, cùng khuôn `chapter_pattern`) — Rust re-validate TOÀN BỘ danh
    // sách này ngay ở đây, đúng chữ "Rust re-validates every regrouping at rebuild".
    regroupings: Vec<super::BilingualRegroupingWire>,
    table_index: Option<usize>,
    paragraph_blocks: bool,
) -> Result<super::BilingualImportEncodingPreview, IpcError> {
    use tauri::Manager as _;
    let Some(state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let (shape, destination) = {
        let guard = state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let p = guard.as_ref().ok_or_else(no_pending_import_source)?;
        (p.shape.clone(), p.destination_work_id.clone())
    };
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    let resolved: Vec<crate::core::segment::bilingual::BilingualRegrouping> =
        regroupings.into_iter().map(Into::into).collect();
    super::preview_bilingual_import(
        &shape,
        &source_lang,
        &cleanup_rules,
        pattern.as_ref(),
        source_column,
        target_column,
        has_header,
        &resolved,
        table_index,
        bilingual_unit(paragraph_blocks),
    )
}

/// Vỏ IPC — xác nhận lượt nhập song ngữ (Story 6.16, FR115). Cùng khuôn
/// `confirm_import_with_encoding`: without a stashed destination the core is
/// [`super::confirm_bilingual_import_with_policy`] (`create_work`) and the shell reindexes; with
/// one, [`super::confirm_bilingual_append_import_with_policy`] runs through `append_into_destination`.
///
/// ⚠️ **KHÔNG spawn quét Glossary** — khác `confirm_import_with_encoding`: một Chương
/// song ngữ đã có bản dịch, quét ứng viên Glossary (Story 3.5, FR47) là nghĩa vụ của
/// đường văn xuôi (câu chưa dịch cần gợi ý thuật ngữ); không nằm trong Task list spec
/// 6.16, và spawn nó vào đây sẽ là một bề mặt MỚI không AC nào của story này canh.
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ ⇒ thân hàm chạy trên một **luồng
/// worker tokio** (`tokio::spawn`, KHÔNG phải `spawn_blocking`, không phải luồng chính) —
/// chuỗi dẫn chứng đầy đủ ở doc-comment `create_work_from_text`.
///
/// **Vỏ này CHẶN vì:** trọn pipeline cộng một lô chèn `segment` hàng loạt cộng các lượt
/// ghi đĩa, rồi `reindex_library`.
///
/// 🔵 **KHÔNG phải mạng** — một bản ghi trước đó nói ngược lại. Nhánh song ngữ dựng mọi
/// `ImportedChapter` với `blocks: None` (`core/segment/pipeline.rs:1011`, nhánh từ
/// `:986`), và [`super::prepare_chapter_images`] bỏ qua đúng những Chương đó (`:1011`,
/// `let Some(blocks) = &chapter.blocks else { continue }` — KHÔNG phải `:636-637`, chỗ đó
/// là vòng dệt của `create_work`, có thêm điều kiện `weave_this_import`)
/// ⇒ `webimport::fetch` không với tới được từ đây.
#[expect(
    clippy::too_many_arguments,
    reason = "IPC command parameters mirror the wire contract field for field"
)]
#[tauri::command(async)]
pub fn confirm_bilingual_import(
    app: tauri::AppHandle,
    name: String,
    source_lang: String,
    genre: String,
    encoding: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
    source_column: usize,
    target_column: usize,
    has_header: bool,
    // 🔴 **THÊM 2026-09-12 (Story 6.17, FR116)** — quy nhóm ĐANG có, cùng khuôn
    // `rebuild_bilingual_import_preview` — "Rust re-validates every regrouping ... at
    // confirm".
    regroupings: Vec<super::BilingualRegroupingWire>,
    table_index: Option<usize>,
    import_mismatched_rows: bool,
    paragraph_blocks: bool,
) -> Result<CreatedWork, IpcError> {
    use tauri::Manager as _;

    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let root = resolve_library_root(&app, app.try_state::<Store>().as_deref())?;
    let destination_work_id = super::current_pending_destination(&pending_state);
    // Đọc hai tầng luật LÚC XÁC NHẬN — cùng kỷ luật `confirm_import_with_encoding`.
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination_work_id.as_deref());
    let resolved: Vec<crate::core::segment::bilingual::BilingualRegrouping> =
        regroupings.into_iter().map(Into::into).collect();
    let mismatched_rows = if import_mismatched_rows {
        crate::core::segment::bilingual::MismatchedRowPolicy::ImportUnlinked
    } else {
        crate::core::segment::bilingual::MismatchedRowPolicy::Refuse
    };
    if let Some(work_id) = destination_work_id {
        let (created, _) = append_into_destination(&app, &root, &work_id, |open| {
            super::confirm_bilingual_append_import_with_policy(
                open,
                &pending_state,
                &source_lang,
                &encoding,
                cleanup_rules,
                pattern,
                source_column,
                target_column,
                has_header,
                resolved,
                table_index,
                mismatched_rows,
                bilingual_unit(paragraph_blocks),
            )
        })?;
        return Ok(created);
    }
    let opened = super::confirm_bilingual_import_with_policy(
        &root,
        &pending_state,
        &name,
        &source_lang,
        &genre,
        &encoding,
        cleanup_rules,
        pattern,
        source_column,
        target_column,
        has_header,
        resolved,
        table_index,
        mismatched_rows,
        bilingual_unit(paragraph_blocks),
    )?;

    let created = CreatedWork::from_open(&opened);
    reindex_library(&app, &root);
    replace_open_work(&app, opened);
    Ok(created)
}

/// Vỏ IPC — mở lại một `.atproj` **đã có trên đĩa** (Story 5.7, FR12).
///
/// 🔴 Tham số là `work_id`, KHÔNG một đường dẫn hệ tệp (§Never của story):
/// `atproj_path` phân giải Ở RUST, từ `library-index.db`, qua [`Indexer::find_work`] —
/// webview không bao giờ tự dựng hay truyền một đường dẫn.
/// Async: `Store::open` may run a migration with a file backup.
#[tauri::command(async)]
pub fn open_work<R: tauri::Runtime>(
    app: tauri::AppHandle<R>,
    work_id: String,
) -> Result<OpenedWork, IpcError> {
    use tauri::Manager as _;

    let Some(indexer) = app.try_state::<Indexer>() else {
        return Err(indexer_is_missing());
    };

    // 🔴 **Không một quy tắc nào sống ở đây** — `indexed` (kể cả `None`) chuyển thẳng
    // xuống hàm thuần [`super::open_work`], nơi quyết định *"`None` ⇒
    // `library.work_not_indexed`"* thật sự sống (xem doc-comment của hàm đó).
    let indexed = indexer.find_work(&work_id)?;
    let opened = super::open_work(&work_id, indexed.as_ref())?;
    let index_stale = indexed.as_ref().is_some_and(|row| {
        row.status != opened.meta.status
            || row.status_is_override != opened.meta.status_is_override
            || row.chapter_done_count != opened.meta.chapter_done_count
    });
    let result = OpenedWork::from_open(&opened);
    replace_open_work(&app, opened);
    if index_stale {
        match resolve_library_root(&app, app.try_state::<Store>().as_deref()) {
            Ok(root) => reindex_library(&app, &root),
            Err(err) => {
                eprintln!("project[open] khong giai quyet duoc thu muc goc Library: {err:?}")
            }
        }
    }
    Ok(result)
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.7 — Nhập từ URL bằng danh sách link (AD-15 · AD-40 · AD-41 · FR122)
// ─────────────────────────────────────────────────────────────────────────

/// Vỏ IPC — tải TUẦN TỰ đúng thứ tự đã dán, dựng trạng thái từng mục, ĐỒNG BỘ
/// [`PendingImportSourceState`] (khoá/mở xác nhận tự động qua máy Story 6.3 — xem
/// doc-comment [`super::sync_pending_from_url_items`]).
///
/// `#[tauri::command(async)]` trên một hàm ĐỒNG BỘ — khuôn đã có nhiều tiền lệ trong kho
/// này (đếm hiện hành ở `config_invariants.rs::COMMAND_FILE_CENSUS`, đừng chép tay một
/// con số ở đây) để `reqwest::blocking` (gọi tuần tự, có thể mất tới N × 20 giây) không
/// chặn luồng chính (Task 0 — xem `core::webimport` doc-comment cho phép đo).
///
/// 🔴 **THÊM 2026-09-16 (Story 6.7b) — tham số `destination`**, cùng lý do nhánh DÁN VĂN
/// BẢN/TỆP (`preview_import_encoding_from_text`) — đây là mục thứ ba trong BA đường đơn
/// ngữ của Quyết định 1. `reload_url_import_item`/`remove_url_import_item` (mục hỏng/bỏ
/// một mục của CÙNG danh sách này) không nhận lại tham số này — chúng chỉ tinh chỉnh một
/// danh sách đã có đích, không mở một lượt mới.
#[tauri::command(async)]
pub fn start_url_import(
    app: tauri::AppHandle,
    urls: Vec<String>,
    source_lang: String,
    destination: Option<String>,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    use tauri::Emitter as _;
    let app_for_page_progress = app.clone();
    let mut on_page_progress = move |completed: usize, total: usize| {
        if let Err(err) = app_for_page_progress.emit(
            super::URL_IMPORT_PAGE_PROGRESS_EVENT,
            super::ImportProgressEvent { completed, total },
        ) {
            eprintln!("project[page_progress] phat su kien that bai: {err}");
        }
    };

    let (deduped_urls, duplicate_urls_dropped) = super::prepare_url_import_list(urls)?;
    let (items, log_entries) =
        super::fetch_url_import_items_with_progress(deduped_urls, &mut on_page_progress);
    append_domain_log(&app, log_entries);
    let source_lang = super::resolve_url_import_source_lang(&items, &source_lang)?;
    // Phiên MỚI — đích là giá trị người dùng vừa chọn, cất ngay từ đây (Story 6.7b).
    super::sync_pending_from_url_items(&pending_state, &items, destination);
    // Story 6.9 — danh sách HOÀN TOÀN MỚI, dọn override CŨ trước khi dựng dây (xem
    // doc-comment `Tier2BlockOverridesState` mục "Reset khi nào").
    reset_tier2_block_overrides(&app);
    // Story 6.15 — cùng lý do: danh sách MỚI, chỉ số Chương cũ không còn khớp gì.
    reset_chapter_origin_overrides(&app);
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    let wire = super::url_import_batch_wire(
        &items,
        &source_lang,
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        duplicate_urls_dropped,
    );

    let mut guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    *guard = Some(items);
    Ok(wire)
}

/// Vỏ IPC — tải lại ĐÚNG MỘT mục hỏng (I/O Matrix spec 6.7: "đúng 1 lời gọi mạng, chỉ
/// tới URL của mục k"). Trượt lần nữa ⇒ mục mang lý do MỚI (có thể khác lý do cũ).
#[tauri::command(async)]
pub fn reload_url_import_item(
    app: tauri::AppHandle,
    index: usize,
    source_lang: String,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    // 🔴 **THÊM 2026-09-16 (Story 6.7b, AC3)** — đọc đích ĐANG CÓ TRƯỚC khi làm gì khác:
    // đây là GIỮA một phiên đã mở (đích không đổi ở vỏ này, chỉ danh sách đổi), nên đích
    // phải đọc lại từ chính state của phiên chứ không tin `OpenWorkState`. Đọc TRƯỚC
    // `sync_pending_from_url_items` (dưới) vì lượt đó có thể DỌN state nếu danh sách sau
    // khi tải lại còn mục hỏng — đọc sau sẽ có lúc thấy `None` sai.
    let destination = super::current_pending_destination(&pending_state);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    let mut guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_mut() else {
        return Err(super::url_import_internal_error());
    };
    let Some(url) = items.get(index).map(|it| it.url.clone()) else {
        return Err(super::url_import_internal_error());
    };
    // Đúng MỘT lời gọi mạng — `fetch_url_import_item` gọi thẳng `webimport::fetch`,
    // không có vòng lặp nào bọc quanh nó ở đây. Allowlist dựng từ TOÀN BỘ danh sách hiện
    // tại (§Always spec 6.8) — xem doc-comment [`super::allowlist_from_items`].
    let allowlist = super::allowlist_from_items(items.as_slice());
    let log_entries = if let Some(slot) = items.get_mut(index) {
        let (new_item, log_entries) = super::fetch_url_import_item(&url, &allowlist);
        *slot = new_item;
        log_entries
    } else {
        Vec::new()
    };
    append_domain_log(&app, log_entries);
    // Cùng đích ĐÃ ĐỌC ở trên — một lượt tải lại không đổi đích của phiên.
    super::sync_pending_from_url_items(&pending_state, items, destination);
    let source_lang = super::resolve_url_import_source_lang(items, &source_lang)
        .unwrap_or_else(|_| super::ResolvedSourceLang::manual(&source_lang));
    // Story 6.9 — CHỈ mục 0 (Chương tầng 2 đang hiển thị) làm override cũ SAI Ý NGHĨA khi
    // tải lại — xem doc-comment `Tier2BlockOverridesState` mục "Reset khi nào".
    if super::mutated_index_invalidates_tier2_blocks(index) {
        reset_tier2_block_overrides(&app);
    }
    // Story 6.15 — một lượt tải LẠI đổi nội dung (và có thể cả xuất xứ) của ĐÚNG mục
    // `index`; khác Tier2 (chỉ mục 0 có ý nghĩa), xuất xứ áp cho MỌI Chương — dọn TOÀN BỘ
    // là lựa chọn AN TOÀN, không giữ một override có thể đã sai cho đúng chỉ số đó.
    reset_chapter_origin_overrides(&app);
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    let wire = super::url_import_batch_wire(
        items,
        &source_lang,
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        0,
    );
    Ok(wire)
}

/// Rebuilds the preview from already-fetched items; no network call.
#[tauri::command(async)]
pub fn rebuild_url_import_preview(
    app: tauri::AppHandle,
    source_lang: String,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let destination = pending_destination(&app);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    let guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_ref() else {
        return Err(super::url_import_internal_error());
    };
    let source_lang = super::resolve_url_import_source_lang(items, &source_lang)?;
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    let wire = super::url_import_batch_wire(
        items,
        &source_lang,
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        0,
    );
    Ok(wire)
}

/// Vỏ IPC — bỏ MỘT mục khỏi danh sách (I/O Matrix spec 6.7: "N−1 link · N−1 Chương — hai
/// số cùng giảm"). **0 lời gọi mạng** — chỉ đổi state trong bộ nhớ.
///
/// 🔴 **`(async)`.** `.lock()` [`super::UrlImportItemsState`]
/// TRỰC TIẾP ngay dưới, cùng lý do doc-comment `preview_import_encoding_from_text` (đọc ở
/// đó cho chuỗi dẫn chứng đầy đủ) — 0 lời gọi mạng CỦA CHÍNH VỎ NÀY không đổi được việc một
/// lượt xác nhận `(async)` khác có thể đang giữ khoá `PendingImportSourceState` (đọc qua
/// [`super::current_pending_destination`] ngay dưới) tới N × 20 giây.
#[tauri::command(async)]
pub fn remove_url_import_item(
    app: tauri::AppHandle,
    index: usize,
    source_lang: String,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    // Cùng lý lẽ `reload_url_import_item` — đọc đích của phiên TRƯỚC khi có thể bị dọn.
    let destination = super::current_pending_destination(&pending_state);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    let mut guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_mut() else {
        return Err(super::url_import_internal_error());
    };
    if index >= items.len() {
        return Err(super::url_import_internal_error());
    }
    items.remove(index);
    super::sync_pending_from_url_items(&pending_state, items, destination);
    // Story 6.9 — cùng lý do `reload_url_import_item`: chỉ mục 0 làm cấu trúc khối của
    // Chương tầng 2 khác đi.
    if super::mutated_index_invalidates_tier2_blocks(index) {
        reset_tier2_block_overrides(&app);
    }
    // Story 6.15 — bỏ một mục dời chỉ số của MỌI mục đứng sau nó; dọn TOÀN BỘ override
    // xuất xứ thay vì cố dịch chuyển từng chỉ số, cùng lý lẽ `reload_url_import_item`.
    reset_chapter_origin_overrides(&app);
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    let source_lang = super::resolve_url_import_source_lang(items, &source_lang)
        .unwrap_or_else(|_| super::ResolvedSourceLang::manual(&source_lang));
    let wire = super::url_import_batch_wire(
        items,
        &source_lang,
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        0,
    );
    Ok(wire)
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.9 — sửa ranh giới BÓC bằng bàn phím (FR123): hai lệnh ghi override, cả hai trả
// lại `UrlImportBatchWire` TƯƠI, cùng khuôn ba lệnh URL ngay trên (đặt/gỡ trạng thái rồi
// dựng lại dây từ CHÍNH state đó — không một lệnh "làm mới" riêng).
// ─────────────────────────────────────────────────────────────────────────

/// Vỏ IPC — đổi trạng thái giữ/loại của MỘT khối (`Space`). **0 lời gọi mạng**: chỉ đổi
/// `Tier2BlockOverridesState` trong bộ nhớ rồi dựng lại xem trước từ byte ĐÃ TẢI
/// (`UrlImportItemsState`). Không một quy tắc nào sống ở đây — [`super::set_block_override`]
/// là hàm thuần (`src-tauri/AGENTS.md:11`).
///
/// 🔴 **SỬA 2026-09-07 (vòng rà bước 4, mục 5) — đo `total_blocks` THẬT qua
/// [`super::current_tier2_machine_kept`] trước khi ghi**, KHÔNG tin `index` một cách mù.
/// `index` ngoài phạm vi trang HIỆN HÀNH (trang vừa tải lại, số khối đổi từ dưới lượt
/// hiển thị cũ của frontend) ⇒ [`super::url_import_internal_error`] — từ chối ghi một
/// override "ma", thay vì lặng lẽ nới vector tới một chỉ số không khối nào trỏ tới.
///
/// `detail_chapter_index` is the webview's current Chapter cursor. Since
/// `Tier2BlockOverridesState` only carries block structure for the first Chapter, a
/// write from any other Chapter is refused outright
/// (`super::tier2_edit_locked_to_first_chapter`) rather than silently overwriting the
/// first Chapter's overrides.
/// Async: `pending_destination` locks `PendingImportSourceState`, which an async confirm holds during image downloads.
#[tauri::command(async)]
pub fn tier2_block_set_kept(
    app: tauri::AppHandle,
    index: usize,
    kept: bool,
    source_lang: String,
    detail_chapter_index: usize,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    if !super::tier2_edit_allowed(detail_chapter_index) {
        return Err(super::tier2_edit_locked_to_first_chapter());
    }

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(overrides_state) = app.try_state::<Tier2BlockOverridesState>() else {
        return Err(super::url_import_internal_error());
    };
    let destination = pending_destination(&app);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    {
        let guard = items_state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let Some(items) = guard.as_ref() else {
            return Err(super::url_import_internal_error());
        };
        let Some(machine_kept) =
            super::current_tier2_machine_kept(items, &source_lang, &cleanup_rules)
        else {
            return Err(super::url_import_internal_error());
        };
        let mut overrides_guard = overrides_state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        if super::set_block_override(&mut overrides_guard, index, kept, machine_kept.len()).is_err()
        {
            return Err(super::url_import_internal_error());
        }
    }

    let guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_ref() else {
        return Err(super::url_import_internal_error());
    };
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    Ok(super::url_import_batch_wire(
        items,
        &super::ResolvedSourceLang::manual(&source_lang),
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        0,
    ))
}

/// Vỏ IPC — đặt CẢ MỘT DẢI `[start, end]` thành giữ, MỌI khối NGOÀI dải thành loại, một
/// lượt (`[`/`]`, I/O Matrix spec 6.9).
///
/// 🔴 **SỬA 2026-09-07 (vòng rà bước 4, mục 5/6) — `total` frontend gửi lên giờ chỉ là
/// một CHỮ KÝ để đối chiếu, KHÔNG còn là nguồn sự thật.** Vỏ tự đo `machine_kept` THẬT
/// qua [`super::current_tier2_machine_kept`] (đọc byte ĐÃ TẢI, không tin bất kỳ số nào
/// frontend gửi lên); `total != machine_kept.len()` ⇒ trạng thái frontend đang hiện đã
/// CŨ (trang vừa tải lại từ dưới tay) ⇒ [`super::url_import_internal_error`], từ chối
/// dựng một patch trên một tổng số khối không còn đúng với trang hiện hành.
///
/// `detail_chapter_index` — same guard as [`tier2_block_set_kept`]; see its doc comment.
/// Async: `pending_destination` locks `PendingImportSourceState`.
#[tauri::command(async)]
pub fn tier2_block_confirm_range(
    app: tauri::AppHandle,
    start: usize,
    end: usize,
    total: usize,
    source_lang: String,
    detail_chapter_index: usize,
) -> Result<super::UrlImportBatchWire, IpcError> {
    use tauri::Manager as _;

    if !super::tier2_edit_allowed(detail_chapter_index) {
        return Err(super::tier2_edit_locked_to_first_chapter());
    }

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(overrides_state) = app.try_state::<Tier2BlockOverridesState>() else {
        return Err(super::url_import_internal_error());
    };
    let destination = pending_destination(&app);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    {
        let guard = items_state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let Some(items) = guard.as_ref() else {
            return Err(super::url_import_internal_error());
        };
        let Some(machine_kept) =
            super::current_tier2_machine_kept(items, &source_lang, &cleanup_rules)
        else {
            return Err(super::url_import_internal_error());
        };
        if total != machine_kept.len() {
            return Err(super::url_import_internal_error());
        }
        let mut overrides_guard = overrides_state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        *overrides_guard = super::block_overrides_for_range(start, end, &machine_kept);
    }

    let guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_ref() else {
        return Err(super::url_import_internal_error());
    };
    let block_overrides = resolve_tier2_block_overrides(&app);
    let origin_overrides = resolve_chapter_origin_overrides(&app);
    Ok(super::url_import_batch_wire(
        items,
        &super::ResolvedSourceLang::manual(&source_lang),
        &cleanup_rules,
        &block_overrides,
        domain_log_domain_count(&app),
        &origin_overrides,
        0,
    ))
}

#[tauri::command(async)]
pub fn estimate_import_glossary(
    app: tauri::AppHandle,
    source_lang: String,
    encoding: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
) -> Result<super::GlossaryEstimateWire, IpcError> {
    use tauri::Manager as _;

    let Some(pending_state) = app.try_state::<PendingImportSourceState>() else {
        return Err(no_pending_import_source());
    };
    let chosen =
        crate::core::segment::encoding::encoding_for_wire_id(&encoding).ok_or_else(|| {
            IpcError::from(
                crate::core::segment::import::ImportError::UnrecognizedEncoding {
                    wire_id: encoding.clone(),
                },
            )
        })?;
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let (shape, destination) = {
        let guard = pending_state
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let pending = guard.as_ref().ok_or_else(no_pending_import_source)?;
        (pending.shape.clone(), pending.destination_work_id.clone())
    };
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());
    let block_overrides = resolve_tier2_block_overrides(&app);

    let Some(global) = app.try_state::<Store>() else {
        return Err(crate::commands::segment::global_store_missing());
    };
    let config = crate::core::scope::load_global_config(&global).map_err(IpcError::from)?;
    let mut excluded = crate::core::glossary::EstimateExclusions {
        glossary_terms: global.read(crate::core::glossary::entry_source_terms)?,
        pending_terms: std::collections::HashSet::new(),
    };
    if let Some(work_id) = destination.as_deref() {
        let in_open_work = app.try_state::<OpenWorkState>().and_then(|state| {
            let guard = state
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            let open = guard.as_ref().filter(|open| open.meta.work_id == work_id)?;
            Some(open.store.read(|conn| {
                Ok((
                    crate::core::glossary::entry_source_terms(conn)?,
                    crate::core::glossary::import_scan_source_terms(conn)?,
                ))
            }))
        });
        let (work_terms, pending_terms) = match in_open_work {
            Some(terms) => terms?,
            None => {
                let Some(indexer) = app.try_state::<Indexer>() else {
                    return Err(indexer_is_missing());
                };
                let indexed = indexer.find_work(work_id)?;
                let Some(indexed) = indexed else {
                    return Err(super::work_not_indexed(work_id));
                };
                let db = crate::core::store::ReadOnlyDb::open(
                    indexed.atproj_path.join("project.db"),
                    crate::core::store::StoreKind::Project,
                )?;
                let terms = db.read(|conn| {
                    Ok((
                        crate::core::glossary::entry_source_terms(conn)?,
                        crate::core::glossary::import_scan_source_terms(conn)?,
                    ))
                });
                db.close();
                terms?
            }
        };
        excluded.glossary_terms.extend(work_terms);
        excluded.pending_terms = pending_terms;
    }

    let generation_owned: super::ImportEstimateGeneration = app
        .try_state::<super::ImportEstimateGeneration>()
        .as_deref()
        .cloned()
        .unwrap_or_default();
    let generation = generation_owned.next();
    let mut is_cancelled = || !generation_owned.is_current(generation);

    let layers_state = app.try_state::<crate::core::dict::DictLayers>();
    let layers = super::guarded_dict_layers(layers_state.as_deref(), "import_estimate");

    super::estimate_import_glossary(
        super::GlossaryEstimateSource {
            shape,
            encoding: chosen,
            source_lang,
            cleanup_rules,
            chapter_pattern: pattern,
            block_overrides,
        },
        &excluded,
        &config,
        layers,
        &mut is_cancelled,
    )
}

#[tauri::command]
pub fn cancel_import_glossary_estimate(app: tauri::AppHandle) {
    use tauri::Manager as _;

    let Some(generation_state) = app.try_state::<super::ImportEstimateGeneration>() else {
        eprintln!("project[import_estimate_cancel] ImportEstimateGeneration chua duoc quan ly");
        return;
    };
    generation_state.next();
}

/// Cancels an in-flight image-download pass by bumping
/// [`super::ImageDownloadGeneration`], so the running pass (if any) is no longer
/// current. No Chapter or image is deleted here: the download loop
/// (`prepare_chapter_images`) notices the generation change on its next poll and stops,
/// keeping whatever images already downloaded.
#[tauri::command]
pub fn cancel_image_download(app: tauri::AppHandle) {
    use tauri::Manager as _;

    let Some(generation_state) = app.try_state::<super::ImageDownloadGeneration>() else {
        eprintln!(
            "project[image_download_cancel] ImageDownloadGeneration chua duoc quan ly -- loi cau hinh setup()"
        );
        return;
    };
    generation_state.next();
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.10a — con trỏ *Chương đang chọn*: chi tiết LAZY (tầng 2/3) cho Chương thứ k khi
// con trỏ dời (`⌥←`/`⌥→`).
// ─────────────────────────────────────────────────────────────────────────

/// Vỏ IPC — dựng lại tầng 2/3 cho Chương thứ `chapter_index`, với bảng mã ĐÃ CHỌN (không
/// dò lại, không lặp năm ứng viên). Đọc [`super::UrlImportItemsState`] TRỰC TIẾP, KHÔNG
/// [`PendingImportSourceState`] (trạng thái GHI — `None` khi còn mục hỏng, trong khi vẫn
/// có thể có Chương HỢP LỆ để mà xem, đúng tách vị từ XEM/GHI §Always story 6.10a) — dựng
/// hình dạng XEM qua [`super::chapters_shape_for_view`], cùng nguồn mà
/// `url_import_encoding_preview` dùng.
///
/// # Lỗi
/// - [`super::UrlImportItemsState`] chưa được quản lý, chưa mở lượt URL nào, hoặc KHÔNG
///   mục OK nào ⇒ `import.web_internal_error` — con trỏ không có gì để mà dựng lại;
/// - `encoding` không giải ngược được thành một bảng mã đã biết ⇒ cùng lỗi trên;
/// - `chapter_index` ngoài phạm vi Chương thật của lượt chạy MỚI, hoặc bảng mã đã chọn
///   "không ra chữ" cho Chương này ⇒ cùng lỗi trên — frontend coi đây là trạng thái CŨ
///   (mẫu phân tách vừa đổi làm N đổi dưới chân), không phải một lỗi mạng.
/// Async: `pending_destination` locks `PendingImportSourceState`.
#[tauri::command(async)]
pub fn preview_chapter_detail(
    app: tauri::AppHandle,
    chapter_index: usize,
    encoding: String,
    source_lang: String,
    chapter_pattern: Option<super::ChapterPatternWire>,
) -> Result<super::ChapterDetailWire, IpcError> {
    use tauri::Manager as _;

    let Some(items_state) = app.try_state::<super::UrlImportItemsState>() else {
        return Err(super::url_import_internal_error());
    };
    let Some(resolved_encoding) = crate::core::segment::encoding::encoding_for_wire_id(&encoding)
    else {
        return Err(super::url_import_internal_error());
    };
    let pattern = super::resolve_chapter_pattern(chapter_pattern)?;
    let destination = pending_destination(&app);
    let cleanup_rules = resolve_cleanup_rules_for(&app, destination.as_deref());

    let guard = items_state
        .lock()
        .unwrap_or_else(std::sync::PoisonError::into_inner);
    let Some(items) = guard.as_ref() else {
        return Err(super::url_import_internal_error());
    };
    let Some(shape) = super::chapters_shape_for_view(items) else {
        return Err(super::url_import_internal_error());
    };
    let block_overrides = resolve_tier2_block_overrides(&app);
    // Đường URL là đường DUY NHẤT dựng `PipelineShape::Chapters` (§Always spec 6.7) —
    // `extract_main_content = true` luôn đúng ở đây, cùng lý do `start_url_import`.
    match super::chapter_detail_for_index(
        &shape,
        chapter_index,
        resolved_encoding,
        pattern.as_ref(),
        &source_lang,
        &cleanup_rules,
        true,
        &block_overrides,
    ) {
        Some((cleanup, blocks)) => Ok(super::ChapterDetailWire { cleanup, blocks }),
        None => Err(super::url_import_internal_error()),
    }
}

// ─────────────────────────────────────────────────────────────────────────
// Story 6.8 (NFR19) — đọc TOÀN BỘ nhật ký domain của phiên chạy, cho Cài đặt › Quyền
// riêng tư. KHÔNG `(async)` — chỉ đọc một `Mutex<Vec<_>>` trong bộ nhớ, 0 mạng, 0 đĩa.
// ─────────────────────────────────────────────────────────────────────────

/// Vỏ IPC — đọc TOÀN BỘ nhật ký domain THÔ của phiên chạy hiện tại (§Always spec 6.8:
/// "không phân trang, không xem thêm che bớt hàng" — trả nguyên mảng, gộp là việc của
/// tầng trình bày). Thiếu [`webimport::DomainLogState`] (lỗi lắp dây) ⇒ mảng RỖNG, cùng
/// khuôn best-effort của `append_domain_log`/`domain_log_domain_count` — một màn Cài đặt
/// trống vẫn tốt hơn một lỗi chặn cả lớp phủ vì một sự cố ở một tính năng phụ trợ.
#[tauri::command]
pub fn list_domain_log(app: tauri::AppHandle) -> Vec<super::DomainLogEntryWire> {
    use tauri::Manager as _;

    match app.try_state::<webimport::DomainLogState>() {
        Some(state) => webimport::read_domain_log(&state)
            .iter()
            .map(super::DomainLogEntryWire::from)
            .collect(),
        None => {
            eprintln!("webimport[domain_log] DomainLogState chua duoc quan ly - tra ve mang rong");
            Vec::new()
        }
    }
}

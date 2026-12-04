# Handoff: sửa review xoá Tác phẩm

## Phase 1 (Rust) — xong, chưa commit

Đã đổi:
- `src-tauri/src/commands/library.rs::delete_work_in_app`: bỏ khối `forbid_directory` (R1); chỉ còn `clear_closed_work_state` khi lấy được Work đang mở.
- `library.rs::delete_work`, nhánh đóng: `atproj_path` không tồn tại ⇒ dựng lại chỉ mục; `work_id` có mặt ở chỗ mới ⇒ `library.work_not_found`, không xoá gì; không còn ở đâu ⇒ coi như đã xoá (Ok, `forget` mục mồ côi), giữ đúng hàng "Thư mục đã mất trước" của `plan-xoa-tac-pham.md` (R2, Ice chọn 2026-12-04). Webview: `library.work_not_found` nghĩa là thẻ đã dời chỗ, làm mới danh sách là đủ.
- R3: `MessageKey::WorkLibraryDeleteFailed` = `err.work.library_delete_failed` (vi.json, dùng câu cũ của 2ccf05d7). `err.work.delete_failed` trả về đúng câu trước 2ccf05d7 (đường xoá Chương cuối). `remove_closed_work` / `remove_work_folder_and_index` (`commands/chapter.rs`) nhận thêm `folder_error: fn(WorkError) -> IpcError`; chương truyền `IpcError::from`, Library truyền `library_delete_failed`.
- Mã lỗi IPC vẫn là `work.delete_failed` cho CẢ HAI đường, nên webview không phải đổi gì ở rẽ nhánh theo mã. Không có khoá i18n nào khác cần đụng ở `src/`.
- Test: `tests/work_delete_contract.rs` thêm 6 ca (đổi chỗ, mất thư mục, khoá Library, tạo lại cùng tên giữ scope asset, nối Chương trên Work đang mở) và sửa 1 ca hiện có theo khoá mới.

Lưu ý cho Phase 2:
- R4 ca "gốc Library không phân giải được" không làm được trong `cargo test` (`MockRuntime` luôn phân giải `document_dir`; override chỉ có ở feature `wdio`); đã ghi nợ `Chủ: Ice`.
- Không động tới `src/` ngoài `src/i18n/vi.json`.

Đối chứng (gỡ thật, chạy đúng một target, rồi khôi phục + touch):
- R1 đặt lại `forbid_directory`: ca `deleting_an_open_work_leaves_its_assets_in_scope...` đỏ (scope bị cấm với đường dẫn tái dùng).
- R2 gỡ nhánh "tìm thấy ở chỗ mới": ca đổi chỗ đỏ (nhận Ok thay vì `work_not_found`). Ca mất thư mục là ca gốc `a_folder_already_gone_counts_as_deleted`, khôi phục nguyên ý.
- R3 gộp Library về `WorkDeleteFailed`: hai ca khoá Library đỏ; cho đường Chương dùng hàm Library: `a_work_folder_that_cannot_be_deleted...` (chapter_delete_contract) đỏ.
- R4 vô hiệu `guard.contains` (kiểm nối Chương): cả hai ca nối Chương đỏ.

## Phase 2 (Webview) và Phase 3 (tests) — xong

Chưa commit. Không đụng `src-tauri/`.

Đổi:
- Module mới `src/keymapBlocked.ts` xuất `keymapIsBlocked(event)`: danh sách `isBlocked` dời nguyên trạng từ `main.ts` (bỏ các chú thích lịch sử), thêm `libraryWorkDeleteAsk.value !== null`. `main.ts` nhập nó và truyền `isBlocked: keymapIsBlocked`. Module không có mã cấp module, không nhập `main.ts`.
- `LibraryMode.vue`: `@keydown.tab="trapWorkDeleteTab($event)"` trên scrim (xoay vòng giữa các nút chưa vô hiệu của panel); mục "Xoá Tác phẩm…" `:disabled` thêm `libraryRescanBusy`.
- `libraryRescan.ts`: `begin` dừng khi câu hỏi đã mở hoặc `rescanBusy`; `confirm` dừng khi `rescanBusy`; `closed` đọc `openWorkId.value === ask.workId` SAU `await`.
- Hai cổng phải theo: `scripts/check-commands.mjs` thêm `LibraryMode.vue::trapWorkDeleteTab` (`R_FOCUS_TRAP`); `scripts/check-tokens.mjs` nâng `FILE_FLOOR` 209 → 223 (thêm một tệp `src/` đẩy 209 xuống dưới 80% của 262, cổng tự chỉ ra số 223).
- Tests: describe mới cuối `tests/frontend/libraryWorks.test.ts` (6 ca): làm tươi sau xoá, vị từ thật chặn hợp âm, `main.ts` truyền đúng vị từ (quét dòng mã, bỏ dòng chú thích), Tab/Shift+Tab, đua `openWorkId`, `rescanBusy`/ask đã mở.

Đối chứng (gỡ thật, chạy lại `libraryWorks.test.ts`, khôi phục):
- Gỡ cờ W1 khỏi `keymapBlocked.ts`: ca vị từ đỏ.
- Gỡ `@keydown.tab`: ca Tab đỏ.
- `main.ts` đổi thành `isBlocked: () => false`: ca nối dây đỏ.
- `closed` về đọc trước `await`: ca đua `openWorkId` đỏ.
- Gỡ từng vế W3 (ask đã mở · rescanBusy ở begin · rescanBusy ở confirm · `:disabled` menu): đúng ca W3 đỏ mỗi lần.

Chạy: `libraryWorks.test.ts` 80/80, `settingsState` + `palette` 38/38, `npm run build` xanh, `check:i18n` `check:tokens` `check:commands` `check:lint` `check:panel-refs` `check:doc-refs` `check:layout` `check:deps` exit 0.

Còn lại / chú ý:
- `library.work_not_found` (thư mục dời): đường hiện có (không đóng ⇒ `loadWorks()` + hiện lỗi) đủ; không thêm UX.
- Phép kiểm "không đóng khi A xoá mà B mở" chỉ canh danh tính/mode, không spy `leaveVanishedWork` (ES module).
- Chưa chạy toàn bộ vitest, e2e, `check:gates`.

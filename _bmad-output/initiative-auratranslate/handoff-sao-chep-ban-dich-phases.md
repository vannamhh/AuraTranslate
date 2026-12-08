# Hand-off: sao chép bản dịch (FR163), Rust xong, còn Webview

## Invoke (đã có trong `src/config/export.ts`)

```ts
exportCopyText(scope: ExportScope, curlyQuotes: boolean, attribution: boolean)
  : Promise<{ copy: ExportCopyText | null; error: IpcError | null }>
```

Lệnh Rust `export_copy_text`, args camelCase `{ scope, curlyQuotes, attribution }`. `copy === null && error === null` là ngoài Tauri (như `exportText`). Lệnh async, chỉ đọc kho.

- Một bấm: `scope = { kind: 'chapters', chapter_ids: [id] }`, `curlyQuotes = true`, `attribution = false`.
- Màn Xuất: phạm vi, ô ngoặc cong và công tắc ghi nguồn đang chọn.

## Trả về `ExportCopyText`

| Trường | Nghĩa chính xác |
|---|---|
| `text` | chữ thuần, KHÔNG có `\n` cuối; rỗng khi không có gì |
| `chapters` | số Chương của phạm vi (kể cả Chương không có câu nào) |
| `translated` | câu còn sống, thuộc bản dịch (không về hưu, không bị cắt), đã có chữ dịch. Gồm cả câu vai alt/caption |
| `unconfirmed` | trong `translated`, số câu chưa `confirmed` (không cộng câu chưa dịch) |
| `untranslated` | câu thuộc bản dịch mà `target_text` trống |
| `images_without_link` | ảnh không `source_url` trong phạm vi (đếm cả khi chú thích rỗng) |

Ca rỗng: webview dùng `translated === 0` (cờ `empty`), không suy từ lỗi `clipboard.write`. Khi đó `text` có thể vẫn khác rỗng (ảnh có URL), nên đừng ghi clipboard.

## Hình dạng `text`

- Đoạn như thân `.txt` cùng Chương (cùng `emit_items`); Chương không có mục nào bị bỏ.
- Có từ 2 Chương trong phạm vi: mỗi Chương mở bằng dòng tiêu đề (`Chương N` nếu không có title). 1 Chương: không tiêu đề.
- Ghi nguồn (khi `attribution = true`) đứng TRƯỚC tiêu đề từng Chương, như `render_text`; với 1 Chương thì đứng đầu thân bài.
- Ảnh có URL: `[Ảnh: alt] URL` rồi dòng chú thích; ảnh không URL: chỉ chú thích (không tên tệp), không có gì nếu chú thích rỗng. Khác `.txt` Link mode: `.txt` bỏ cả chú thích của ảnh không link.
- `curlyQuotes` chỉ áp cho đoạn (không cho chú thích, như bản xuất).
- Không có số câu, phụ lục, dấu chưa xác nhận (luôn `ExportOptions::default()`).

## Đã kiểm

- `cargo test --test export_copy_text_contract --test export_text_contract --test config_invariants --test ipc_argument_contract`: xanh (5 ca mới; census `commands/export.rs` thành 8/9/9, tổng cây 143/91; thêm hàng `blocking_wire_cases`).
- `vue-tsc --noEmit` và `eslint src/config/export.ts` sạch. `npm run build` chạy trước cargo.
- Chưa chạy: bộ đầy đủ (plan đòi một lượt trước `built` vì đụng `lib.rs`), `check:*`, vitest, e2e.
- Ca chưa có test Rust: đối chứng đỏ (gỡ seam) cho test mới; `target_text` không đổi được kiểm bằng ca ngoặc cong.

## Việc còn lại cho phase Webview

`copyTranslationState.ts` (mới), `copyChapterCommandDeps.ts`, `commands/index.ts`, `main.ts`, `vi.json`, ba nút (`ReadingMode.vue`, `StatusBar.vue`, `ExportOverlay.vue`), `check-commands.mjs`, vitest, e2e. Wrapper `exportCopyText` chưa có chỗ gọi nào (lint không báo).

## Phase Webview (xong, chưa commit)

Tệp: `src/copyTranslationState.ts` (mới), `src/copyChapterCommandDeps.ts` (mới), `commands/index.ts`, `main.ts`, `i18n/vi.json`, `modes/ReadingMode.vue`, `StatusBar.vue`, `ExportOverlay.vue`, `tests/frontend/copyTranslation.test.ts` (mới, 15 ca), thêm 2 ca vào `statusBarWorkspace.test.ts`.

- Lệnh: `export.copy_chapter` (`palette: true`, không phím; Reading dùng `readingCurrentChapter`, Workspace flush TRONG Promise rồi `editorChapterId`, Library no-op) và `export.copy_scope` (nút màn Xuất, không palette). Deps: `copyOpenChapter`, `copyExportScope`.
- Hàm chép: `copyTranslation({ surface: 'bar' | 'export', chapterOrd, request })`; `request` trả `ExportCopyTextResult | 'unsaved'`. Ref thông báo `copyBarNotice` / `copyExportNotice` (`{ text, isError }`, tự tắt `COPY_NOTICE_MS` = 5 s), `clearCopyNotice(surface)`; một lượt chép một lúc (bấm trong lúc đang chép bị bỏ qua).
- Selector: Reading `[data-reading-copy]`; thanh trạng thái `[data-status-copy]`, thông báo `[data-status-copy-notice]` (lỗi thêm lớp `notice-error`, thuộc tính `data-copy-error`); màn Xuất `[data-export-copy]`, thông báo `[data-export-copy-notice]` (lỗi: `role="alert"` + lớp `ex-error`). Nút màn Xuất mất hiệu lực khi counts chưa `loaded` hoặc đang xuất.
- Khoá i18n mới: `command.export.copy_*`, `export.copy.{button,title}`, `copy.*`, `mode.reading.copy_chapter`, `status.copy`. Thêm `copy.outside_app` (ngoài Tauri, `copy === null && error === null`).
- Kiểm K: không cần hàng mới, ba nút dùng lại `ReadingMode.vue::focusOnPointerDown` và `StatusBar.vue::holdFocus`; nút màn Xuất không có `@mousedown` (như Huỷ/Xuất). `check:commands` xanh.
- Lỗi IPC cũng tô `error` (chỉ plan nêu rõ ca "clipboard từ chối"; dễ đổi ở `copyTranslation`).
- Đã chạy: vitest 5 tệp (copyTranslation, readingExportChapter, statusBarWorkspace, exportScope, palette) + 8 tệp command/shortcut/i18n xanh; `check:commands`, `check:i18n`, `check:tokens`, `check:lint`, `vue-tsc` xanh. Chưa chạy: bộ đầy đủ, cargo, e2e, đối chứng đỏ (gỡ seam) cho test "ghi clipboard trước khi flush xong".
- Cho e2e: trong e2e thật, `navigator.clipboard.write` cần cú bấm thật; đọc lại bằng `navigator.clipboard.readText()` hoặc đọc thông báo `[data-status-copy-notice]`.

## Phase Tests that move (xong, chưa commit)

- Thêm `e2e/specs/story-8-19-copy-translation.e2e.mjs`: hai ca (nút `[data-status-copy]` ở Workspace sau khi gõ và flush; nút `[data-reading-copy]` ở Chế độ đọc), bấm bằng `realClick`, đợi `[data-status-copy-notice]`, ở Workspace so `document.activeElement` trước/sau. Spec chấp nhận cả "Đã chép Chương 1" lẫn "Không chép được" (cú bấm WebDriver có thể bị WebKit từ chối clipboard), nên không chứng minh nội dung clipboard.
- Sửa `tests/frontend/exportDocx.test.ts:122`: chân dính màn Xuất nay có 3 nút (Huỷ, Sao chép, Xuất), ca cũ đòi 2. Đây là hồi quy do phase Webview, vitest đủ bộ mới lộ.
- Đã chạy: e2e spec mới xanh (2 ca); `npm run build` + 4 test Rust trong Verification xanh; vitest 5 tệp xanh, không dòng Errors; `check:commands|i18n|tokens|lint` xanh; vitest đủ bộ 296/297 tệp rồi sửa tệp đỏ, chạy lại tệp đó xanh; cargo test đủ bộ xem báo cáo cuối.
- Chưa làm: đối chứng đỏ (gỡ seam) cho ca "ghi clipboard trước khi flush xong".
- Sửa `src-tauri/tests/naming_boundary.rs`: `FRONTEND_FLOOR` 207 → 221 (hai tệp `src/` mới đẩy số thật lên 260, sàn trôi dưới 80%; giá trị theo thông báo của chính test).
- Kết quả bộ đầy đủ: `npx vitest run` xanh sau sửa `exportDocx.test.ts` (296/297 lượt đầu, tệp đỏ chạy lại xanh); `cargo test --no-fail-fast` exit 0 (124 kết quả). Lượt `cargo test` không `--no-fail-fast` dừng ở `naming_boundary`, nên lượt xanh là lượt thứ hai.

# Handoff: dịch một câu ra ba bản

Plan: `plan-dich-mot-cau-ra-ba-ban.md`. Hợp đồng: spine §AD-70. Working notes cho agent pha sau, không chép vào spec.

## Pha 1 (Rust): xong

### Dây (serde, snake_case, `tag = "state"` giữ nguyên)

Channel của `ai_translate_segment` và `ai_translate_resend` đổi từ `Channel<String>` sang `Channel<AiTranslatePieceWire>`:

```json
{ "variant": 1, "text": "Con rong " }
```

`variant` thuộc 1..=3. Mảnh của chỉ số khác, của lần mở thứ hai trở đi của cùng chỉ số, của `CONTEXT` và chữ ngoài khối không bao giờ được gửi. Chữ chảy chỉ để hiển thị.

`AiTranslateOutcomeWire` (dùng chung với lô; không còn `Copy`):

```json
{ "state": "not_configured" }
{ "state": "done", "usage": { ... } | null, "variants": [ { "index": 2, "text": "...", "maybe_truncated": false, "has_han": false } ] }
{ "state": "cancelled", "variants": [ ... ] }
```

- Cờ `maybe_truncated` cấp `Done` đã BỊ BỎ. Chỉ còn cờ từng bản.
- `variants` giữ chỉ số của mô hình (không đánh số lại), xếp theo chỉ số tăng dần, 1..=3 phần tử. Một bản bị bỏ thì còn lại chỉ số cách quãng (vd 1 và 3).
- `Done` của một câu không bao giờ có `variants` rỗng: rỗng là lỗi `ai_translate.result_missing` (Err như hôm nay).
- LÔ (`ai_translate_batch`) vẫn trả `Done { usage: null, variants: [] }` và `Cancelled { variants: [] }`. Webview không được hiểu `variants: []` của lô là "không có kết quả".
- `Cancelled.variants` có thể rỗng (huỷ trước khi có khối nào) hoặc mang cả bản đang chảy (bản đó `maybe_truncated: true`).
- Khi nhận `Done`, webview THAY chữ đã chảy bằng `variants`; bản đã chảy mà vắng trong danh sách thì bị xoá. `Cancelled` thì giữ/đưa sang được như hôm nay, nên cũng thay bằng `variants` của nó.
- Lỗi mạng giữa chừng vẫn là `Err(IpcError)`: không có `variants`.
- "Nhận được N trên 3 bản" là `variants.len()` (N) trên `3`; không có trường riêng.

### Lệnh đổi chữ ký

- `ai_translate_segment(segment_id, prompt_set_name, channel: Channel<AiTranslatePieceWire>)`: JS `invoke` vẫn gửi `segmentId`, `promptSetName`, `channel`.
- `ai_translate_resend(channel: Channel<AiTranslatePieceWire>)`.
- `promote_ai_translation(segment_id, target_text, force, source_hash: Option<String>, sibling_texts: Option<Vec<String>>)`: JS gửi thêm `siblingTexts` (mảng chuỗi hoặc `null`/vắng). Đưa kết quả lô và mọi nơi gọi không có lượt một câu: không gửi (= `None`, chạy như trước).
  - `Some`: chữ cần đưa PHẢI nằm trong danh sách (so từng byte), danh sách 1..=3 phần tử, không phần tử rỗng. Vi phạm ⇒ `IpcError` code `segment.promote_siblings_invalid`, message key `err.segment.promote_siblings_invalid` (đã thêm vào `src/i18n/vi.json`), chưa ghi byte nào.
  - Nên gửi chữ của MỌI bản đang hiện trên thẻ (kể cả bản đang đưa sang), theo thứ tự thẻ.
  - Kết quả (`PromoteAiTranslationOutcome`) không đổi hình dạng. Hỏi ghi đè vẫn là `needs_confirmation: true` + `unsigned_draft`; bỏ qua câu hỏi do Rust quyết, webview không khai cờ nào.
  - `force: true` / nhánh `ai.translate.confirm_promote` giữ nguyên: ghi chữ đã chọn, không quan tâm danh sách.
- Hàm thuần Rust: `promote_inner(open, segment_id, target_text, force, expected_source_hash, sibling_texts: Option<&[String]>)`; `promote_ai_translation` thuần (4 tham số) giữ nguyên, truyền `None`.

### Rust khác đã đổi (webview không thấy)

- `core/ai/batch.rs`: `SINGLE_VARIANTS` (= `core::segment::translation_origin::SIBLING_TEXTS_MAX`, vì AD-13 cấm `commands/segment` phụ thuộc `core::ai`), chỉ dẫn ba bản (tiếng Việt, một dòng có `\n`, miễn trừ `aura-allow-text`), `system_with_variant_format`, `Variant`, `read_variants`. `BLOCK_FORMAT_INSTRUCTION`, `system_with_block_format`, `BlockStream` không đổi.
- `commands/aiprompt.rs`: đường một câu dùng `system_with_variant_format`; `AssembledPromptRecord.source_text` (không lên dây, `AssembledPromptWire` giữ nguyên); `assemble_record_with_tm` trả bản ghi.
- `commands/aitranslate.rs`: `run_translate_call(provider, prepared, source_text, channel, should_cancel)`; `SingleRun::{Cancelled{variants}, Done{usage, variants}}`; `PrepareOutcome::Ready(PreparedTranslateCall, String)` (chuỗi là `source_text` của bản ghi); `AiTranslatePieceWire`, `AiTranslateVariantWire`.
- `core/segment/translation_origin.rs`: `stored_text_is_untouched_sibling(&Transaction, segment_id, &[String])`, `SIBLING_TEXTS_MAX`. Chạy trong cùng `store.write` với lượt ghi, dùng `arbitrate` (không so mốc ở chỗ khác).
- `has_han` của mỗi bản tính từ `source_text` của bản ghi prompt, kể cả gửi lại.

### Việc còn lại cho pha 2 (Webview)

- `src/config/aitranslate.ts`: kiểu `AiTranslateOutcomeWire` mới, hai adapter một câu nhận mảnh `{variant, text}`; `Done`/`Cancelled` mang `variants`. Adapter lô chấp nhận `variants: []`.
- `src/config/segment.ts`: `promoteAiTranslation` thêm tham số `siblingTexts` tuỳ chọn → `siblingTexts` trên dây.
- `src/aiTranslateState.ts` (ba ô chữ), `aiTranslateHandlers.ts`, `commands/index.ts` (ba command `ai.translate.promote_variant_1..3`), `main.ts`, `i18n/vi.json`, `AiTranslationPanel.vue`, `conventionSuggestionMarks.ts`, `AiPromptInspectorOverlay.vue`, `editorPanelState.ts`: theo plan.
- Hợp đồng Rust cho kiểu TS: `tests/ipc_contract.rs` chạy xanh với chữ ký mới; chưa có test TS nào được chạm.
- Chưa chạy `npm run build`, `check:commands`, `check:i18n` (key mới ở `vi.json` đã thêm tay một dòng).

### Chưa làm / rủi ro

- Pha 3 (vitest, e2e, đối chứng đỏ phía webview) chưa làm. Đối chứng đỏ phía Rust của pha này: xem báo cáo của agent pha 1.
- Chưa đo prompt thật trên nhà cung cấp; AC "một dòng usage bằng tổng nhà cung cấp" chỉ được canh ở seam (một `Done.usage` cho cả lượt).

### Điều phối sửa sau pha 1

- `VARIANT_FORMAT_INSTRUCTION` đã thay bằng nguyên văn câu đã đo (29/30 đủ ba bản, 0/30 chữ Hán). Không viết lại câu này nếu chưa đo lại.
- `{{…}}`/webview: `ai.translate.promote` giữ nút `data-ai-translate-promote` hiện có.

## Pha 2 (Webview): xong

Không đụng `src-tauri/`. Không commit.

### Đã làm

- `config/aitranslate.ts`: `AiTranslateVariantWire`, `AiTranslatePieceWire`, `AI_TRANSLATE_VARIANT_COUNT`; `Done`/`Cancelled` mang `variants` (kiểm lúc chạy: chỉ số 1..=3, đủ bốn trường); hai adapter một câu nhận `onPiece({variant,text})` qua `pieceChannel` (khung sai hình dạng bị bỏ kèm log). Adapter lô giữ nguyên và chấp nhận `variants: []`.
- `config/segment.ts` + `panels/editorPanelState.ts`: `promoteAiTranslation(…, sourceHash?, siblingTexts?)` gửi `siblingTexts` (`null` khi vắng); `promoteAiTranslationToEditor` chuyển tiếp tham số thứ năm. Nhánh `confirm_promote` (force) KHÔNG gửi danh sách.
- `aiTranslateState.ts`: `aiTranslateAccumulatedText` và `aiTranslateMaybeTruncated` BỎ. Thay bằng `aiTranslateVariants` (list `{index,text,maybeTruncated,hasHan}`, theo chỉ số tăng) và hàm thuần `aiTranslateVariantTexts`. Mảnh cộng dồn theo chỉ số; `Done`/`Cancelled` thay cả danh sách bằng của Rust; `result_missing` xoá sạch; lỗi mạng giữ chữ đã chảy.
- `aiTranslateHandlers.ts`: handler thứ mười một `promoteAiTranslateVariant(number)`; `promoteAiTranslate` đưa bản đầu tiên còn lại (kết quả lô mới hơn vẫn thắng); cả hai gửi chữ MỌI bản đang hiện làm `siblingTexts`. Bản vắng, state chưa `done`/`cancelled`, hoặc kết quả cũ thì kêu và không làm gì.
- `commands/index.ts`: dep `promoteAiTranslateVariant`, ba command `ai.translate.promote_variant_1..3` (vòng `as const` như `confirm_promote`, không phím, điểm chuột là nút thẻ). `main.ts` không đổi (đã spread `aiTranslateHandlers`).
- `AiTranslationPanel.vue`: ba khối `.ai-variant` viết tay (`data-ai-variant="n"`, nút `data-ai-translate-promote-variant="n"` với `dispatch('ai.translate.promote_variant_n')` literal), cờ `Còn chữ Hán` và cờ cắt ngang theo từng bản, dòng `data-ai-variants-received` ("Nhận được N trên 3 bản", chỉ khi `done` và N<3). Mỗi khối vẫn mang `data-ai-translate-text`; nút `data-ai-translate-promote` ở thanh tác vụ giữ nguyên. `VARIANT_TOTAL = 3` khai cục bộ trong panel (test mock `config/aitranslate` từng phần nên import hằng từ đó làm vỡ).
- `conventionSuggestionMarks.ts`: `conventionSuggestionSingle` nay là `{segmentId, byVariant: Map<index, entry>}`; quét một lượt gọi mỗi bản (song song).
- `aiPromptInspectorState.ts::aiPromptResultFor` + `AiPromptInspectorOverlay.vue`: `singleTexts: [{index,text}]` thay `singleText`; kết quả `text`/`generating` mang `texts`; tab Kết quả hiện từng bản (tiêu đề `data-aip-result-variant-title` chỉ khi từ lượt một câu), mỗi `pre` vẫn `data-aip-result-text`.
- `i18n/vi.json`: `command.ai.translate.promote_variant_1..3`, `panel.ai_translation.variant_title`, `.variants_received`.
- `scripts/check-commands.mjs`: `POINTER_FLOOR` 292 -> 313 (thêm 3 command có điểm chuột đẩy 292 xuống dưới 80% của 368; đúng con số cổng tự đề nghị).

### Test cũ sửa vì kiểu/hành vi bắt buộc (không thêm ca mới)

`aiTranslate`, `aiTranslateBatch`, `aiBatchPanelRows`, `aiChapterRun`, `aiTranslateBatchResetWiring`, `aiTranslateResendCall`, `aiPromptInspectorScreen`, `aiTranslationPanelConventionMarks`, `conventionSuggestionMarks`, `aiTranslateHandlersWiring` (mười một handler), `aiTranslatePromoteConfirmFlow` (đối số thứ năm `undefined`). Trong `aiTranslate.test.ts`, `pendingRun().settle` điền `variants` từ chữ đã chảy khi ca truyền `variants: []`: đây là giả lập Rust, KHÔNG phải ca canh. Ca "maybe_truncated" cũ nay kiểm cờ trên `aiTranslateVariants[0]`.

### Kết quả chạy (cây hiện tại)

`npm run build` 0 lỗi kiểu; `check:commands`, `check:i18n`, `check:tokens` xanh; eslint `src` + `tests/frontend` 0 lỗi; 34 tệp vitest chạm AI/convention/inspector: 708/708, 0 Errors. Chưa chạy e2e, chưa chạy toàn bộ vitest/cargo.

### Việc cho pha 3

- Ca mới cần viết (AD-70 q, s, i, r phía webview): ba thẻ theo thứ tự; Done thay chữ chảy (bản chảy mà vắng trong `variants` bị xoá); `Cancelled` giữ bản đang chảy; mảnh sai hình dạng bị bỏ; `siblingTexts` đi kèm đúng thứ tự thẻ ở cả `promote_variant_n` lẫn `promote`, không đi ở `confirm_promote` và kết quả lô; `Mod+Shift+Enter` đưa bản đầu còn lại, lô mới hơn thắng; dòng "Nhận được N trên 3 bản"; dấu quy ước từng thẻ; tab Kết quả đủ ba bản; ba literal `dispatch('ai.translate.promote_variant_n')` trong panel; `ai.translate.promote` không khai `pointer`.
- e2e (s): dựng panel thật, ba thẻ, đưa thẻ 2, hai thẻ kia còn.
- Đối chứng đỏ phía webview bằng phép GỠ thật (vd bỏ `byVariant` per-thẻ, bỏ thay-bằng-`variants` ở `runTranslateWith`).

### Rủi ro / chưa làm

- Chưa xem panel trên app thật; bố cục `.ai-variant` (cột, nút căn trái) chưa đo bằng mắt hay WKWebView.
- `aiTranslateHandlers.promoteAiTranslateVariant` không chặn khi một lô đang chạy (như `promoteAiTranslate` hôm nay).
- Cờ `has_han` hiện ở thẻ; cờ cắt ngang chỉ thẻ mang nó. Không có test nào canh hai cờ này phía webview ngoài ca cũ.

### Điều phối sau pha 2

- Nhãn nút trên thẻ nay là `command.ai.translate.promote_variant_n` (bốn nút trùng nhãn thì không phân biệt được).
- Đối chứng đỏ Rust đã làm, tám phép gỡ đều đỏ đúng ca: điều kiện mốc, so sau trim, nhánh bỏ qua câu hỏi, kiểm danh sách, trùng chỉ số, gộp bản giống, lần mở thứ hai, nguồn của gửi lại. Pha 3 không làm lại phần Rust.
- Phép gỡ phải tự khôi phục và `touch` tệp; trần thời gian giết tiến trình thì `finally` không chạy, nên so mã băm `git diff` trước và sau.
- e2e chạy ngoài sandbox; `cargo test` ghi đè binary `--features wdio`; Vite đang chạy mà sửa tệp thì `import()` trong spec ra instance khác.

## Pha 3 (test webview, e2e, đối chứng đỏ): xong

Không commit. Một lỗi sản phẩm sửa (mục dưới), còn lại chỉ test.

### Lỗi sản phẩm tìm thấy và sửa (trái plan: Done thay chữ + dấu quy ước từng thẻ)
`aiTranslateState.ts::runTranslateWith` đặt `state = 'done'` TRƯỚC khi thay `variants` bằng danh sách của Rust; watcher đồng bộ của `conventionSuggestionMarks` chạy ngay lúc `state` đổi nên quét chữ chảy cũ (rỗng/chưa cắt khoảng trắng/bản đã bị bỏ) ⇒ dấu quy ước im lặng mất. Sửa: gán `variants` trước `state`. Đối chứng: đảo lại thứ tự ⇒ `aiTranslationPanelConventionMarks` ca "three cards" đỏ.

### Ma trận I/O -> test (webview; phần Rust: pha 1)
- Đủ ba: `aiTranslateVariants.test.ts` "ba mảnh chảy riêng…"; e2e `dich-mot-cau-ra-ba-ban.e2e.mjs` ca 1 (một cuộc gọi, một usage, request không có khoá `n`).
- Thiếu / Lặp / Chỉ số lạ / Hai bản trùng (tới webview là danh sách ngắn): "hai bản", "một bản (cách quãng 3)", "đủ ba thì không có dòng", "Done thay chữ đã chảy".
- Không có khối: "result_missing ⇒ không thẻ nào".
- Còn chữ Hán: "chỉ bản 2 còn chữ Hán". Luồng dừng giữa khối 3: "chỉ thẻ 3 mang cờ cắt ngang".
- Huỷ giữa chừng: "huỷ khi đã có bản 1 và đang chảy bản 2", "huỷ trước khi có khối nào". Lỗi mạng: "lỗi mạng sau bản 1".
- Đổi câu: "con trỏ sang câu khác". Đổi bản chưa sửa: "mỗi nút thẻ đưa đúng bản…", e2e ca 4-5 (Rust thật, không hỏi). Đổi bản đã sửa: `aiTranslatePromoteConfirmFlow` "đổi bản đã sửa" (danh sách đi lượt đầu, force không gửi danh sách) + Rust pha 1.
- Phím cũ: "đưa bản đầu tiên còn lại", "kết quả lô mới hơn vẫn thắng", "lượt một câu mới hơn thì thắng".
- Thêm: `aiTranslateVariantsWire.test.ts` (mảnh sai hình dạng bị bỏ, `variants` sai bị từ chối, `siblingTexts` lên dây/`null`); `conventionSuggestionMarks` + `aiTranslationPanelConventionMarks` (dấu từng thẻ); `aiPromptInspectorScreen` (tab Kết quả đủ bản); (q) literal trong panel + `ai.translate.promote` không khai `pointer` (đọc nguồn, trong aiTranslateVariants.test.ts).

### Đối chứng đỏ bằng phép gỡ thật (tệp tự khôi phục, md5 khớp trước/sau)
1 gỡ thay-bằng-`variants` ở Done: 10+ ca đỏ. 2 đảo thứ tự state/variants: 1 đỏ. 3 gỡ `siblingTexts` ở hai handler: 5 đỏ. 4 quét chỉ bản đầu: 2 đỏ. 5 dấu của thẻ 1 cho mọi thẻ: 1 đỏ. 6 `siblingTexts` bỏ khỏi dây: 2 đỏ. Chưa làm đối chứng cho e2e (không chạy lại e2e với seam gỡ).

### e2e
Chạy được trên máy này ngoài sandbox: `E2E_SHOT_DIR=<dir> npx wdio run e2e/wdio.conf.mjs --spec e2e/specs/dich-mot-cau-ra-ba-ban.e2e.mjs` sau `cargo build --features wdio`: 5/5 xanh (WKWebView). Nhà cung cấp là cổng nghe cục bộ, `ollama` không khoá. Bộ prompt tạo qua IPC rồi chọn bằng `setSelectedPromptSetName` (import() cùng module). Bản "hẹp" mô phỏng bằng ép `width:260px` lên cha của `.ai-surface`, không kéo sash thật. Ảnh: scratchpad `shots/`; nhìn bằng mắt: ba thẻ xếp dọc, chữ xuống dòng, nút nằm trong thẻ, không tràn ngang ở cả hai bề rộng. Lưu ý: panel thấp nên thẻ nằm trong vùng cuộn dưới dải "Chưa cấu hình AI"; đó là bố cục cũ, và dải đó hiện do cấu hình lưu qua IPC sau khi panel mount (giả tượng của bàn đo).

### Kết quả chạy
16 tệp vitest chạm AI/convention/inspector 279/279; `npm run build`, eslint src+tests+e2e, check:commands/i18n/tokens xanh. Chưa chạy toàn bộ vitest/cargo.

### Pha 3, vòng sửa theo điều phối
- Panel: ba thẻ nay nằm trong `.ai-variants` (grid `repeat(auto-fit, minmax(min(100%, 30 đơn vị), 1fr))`), nút `margin-top: auto` nên thẳng hàng; dòng usage/"Nhận được" vẫn full bề rộng bên dưới.
- e2e: `refreshAiConfigReadiness` qua `import('/src/aiConfigState.ts')` nên dải "Chưa cấu hình AI" mất (có assert). 1000 px: cạnh nhau (cùng top, left tăng, không chồng, nút cùng đáy); 260 px: xếp dọc, không tràn. Bề rộng vẫn là ép `width` lên cha `.ai-surface`.
- Ảnh chỉ ghi khi có `E2E_SHOT_DIR` (`ba-ban-1000.png`, `ba-ban-260.png`, cắt nửa phải cửa sổ 10000 px).
- Đối chứng e2e: `promoteAiTranslateVariant` bỏ `siblingTexts` ⇒ ca "switching to card 3" đỏ (4 xanh, 1 đỏ: bản 3 không thay bản 2 trong Editor); khôi phục, hash `git diff` trước/sau khớp.

### Điều phối, lượt cuối

- Spec e2e không được chờ `ai_config_get` (qua `refreshAiConfigReadiness`): lệnh dò Keychain thật, binary vừa dựng lại thì macOS hiện hộp thoại và spec đỏ 3/3 ở `execute/async`. Đã gỡ lời gọi và phép kiểm dải "Chưa cấu hình AI"; xanh 2/2 trên cùng binary.

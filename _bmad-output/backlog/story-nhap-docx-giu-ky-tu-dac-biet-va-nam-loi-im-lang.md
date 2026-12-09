---
id: 6
type: story
title: "Nhập .docx giữ ký tự đặc biệt và năm lỗi im lặng khác được sửa"
parent: none
covers: []
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/deferred-work.md
  - _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md
after: []
refined: true
hitl: false
risk: high
---

# Nhập .docx giữ ký tự đặc biệt và năm lỗi im lặng khác được sửa

## Description

Sáu lỗi trong sổ nợ, đã xác nhận còn trên `master` `c54c44cc` ngày 2026-12-09. Mỗi lỗi cho người dùng thấy sai mà không báo lỗi: chữ mất dấu khi nhập `.docx`, vị trí Chương trỏ vào câu đã về hưu, "chưa có bộ prompt" khi danh sách chưa nạp xong, câu bỏ qua bị đọc là "chưa dịch", ngăn kéo Tra cứu cướp tiêu điểm, và một tệp nguồn mà git coi là nhị phân. Khi story xong, cả sáu đường cho ra kết quả đúng, hoặc báo lỗi thành tiếng.

## Requirements

**Đọc `.docx`**

- **REQ-01 — Ký tự thoát XML:** WHEN app đọc đoạn chữ `.docx` chứa `"`, `&`, `<` hoặc `>`, trình đọc shall trả đúng các ký tự đó.
- **REQ-02 — Nhập lại bản rà soát:** WHEN người dùng nhập lại bản rà soát `.docx` chưa sửa có `"` hoặc `&`, app shall báo 0 câu sửa.
- **REQ-03 — Nhập Tác phẩm:** WHEN người dùng nhập Tác phẩm từ `.docx` chứa bốn ký tự đó, Chương mới shall giữ đúng chúng.

**Vị trí Chương**

- **REQ-04 — Câu về hưu bị từ chối:** IF lệnh lưu vị trí Chương nhận id câu đã về hưu, THEN lệnh shall trả lỗi như với id ngoài Chương.
- **REQ-05 — Vị trí cũ giữ nguyên:** IF REQ-04 từ chối, THEN vị trí Chương đã lưu shall giữ giá trị trước lượt gọi.

**Danh sách bộ prompt chưa nạp**

- **REQ-06 — Rỗng thật:** Panel Đề xuất AI và màn Prompt shall báo "Chưa có bộ prompt nào" chỉ khi nạp xong, có 0 bộ.
- **REQ-07 — Đang nạp:** WHILE danh sách bộ prompt đang nạp, hai nơi ở REQ-06 shall hiện trạng thái đang nạp.
- **REQ-08 — Nạp lỗi:** IF nạp danh sách bộ prompt lỗi, THEN hai nơi ở REQ-06 shall hiện thông báo lỗi nạp.

**Câu bỏ qua**

- **REQ-09 — Tên truy cập:** Ô bản dịch của một câu bỏ qua shall mang tên truy cập nói câu đó bị bỏ qua, dù ô rỗng hay có chữ.
- **REQ-10 — Câu không bỏ qua giữ nguyên:** Ô bản dịch của câu không bỏ qua shall mang đúng tên truy cập nó mang hôm nay.

**Ngăn kéo Tra cứu**

- **REQ-11 — Tiêu điểm theo chế độ mới:** WHEN người dùng đổi chế độ lúc Attribution mở từ ngăn kéo Tra cứu, app shall đặt tiêu điểm vào chế độ mới.
- **REQ-12 — Ngăn kéo không hiện lại:** WHEN lượt đổi chế độ ở REQ-11 xong, app shall không hiện ngăn kéo Tra cứu.

**Tệp nguồn nhị phân**

- **REQ-13 — Không byte NUL:** `src/settingsState.ts` shall không chứa byte NUL nào.
- **REQ-14 — Khoá cài đặt giữ nguyên:** Mọi khoá cài đặt `settingsState.ts` ghép ra shall giữ đúng chuỗi byte như hôm nay.

## Invariants & Boundaries

- Binding invariants: `AD-47` (ghi `target_text` không qua gõ phím), `AD-34` (sàn khả năng tiếp cận).
- Must not change: đường nhập `.docx` cho chữ không có ký tự thoát; số Chương và ranh giới câu sinh ra.
- Must not change: màn Thư viện prompt, nơi đã xử lý đúng trạng thái đang nạp và nạp lỗi.
- Must not change: Esc vẫn đóng ngăn kéo Tra cứu; đổi chế độ vẫn đóng Attribution.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | `w:t` chứa `&quot;Á&amp;B&lt;C&gt;&quot;` | `"Á&B<C>"` | Test Rust trên trình đọc `.docx` |
| REQ-01 | Gỡ thật nhánh xử lý ký tự thoát | Ca trên đỏ, đúng vì thiếu ký tự | Đối chứng đỏ |
| REQ-02 | Xuất bản rà soát có câu `"x" & y`, nhập lại ngay | 0 câu đã sửa; `target_text` không đổi | Test Rust qua lệnh nhập lại |
| REQ-03 | Nhập Tác phẩm `.docx` có bốn ký tự | Chữ Chương khớp từng byte | Test Rust |
| REQ-04, REQ-05 | Lưu vị trí bằng id câu đã về hưu của đúng Chương | Lỗi trùng lỗi id lạ; vị trí cũ còn nguyên | Test Rust |
| REQ-06 | Nạp xong, 0 bộ | "Chưa có bộ prompt nào" | Vitest, cả hai nơi |
| REQ-06, REQ-07 | Danh sách đang nạp | Không có câu rỗng; có trạng thái đang nạp | Vitest, cả hai nơi |
| REQ-06, REQ-08 | Nạp trả lỗi | Thông báo lỗi; không có câu rỗng | Vitest, cả hai nơi |
| REQ-09 | Câu bỏ qua rỗng; câu bỏ qua có chữ | Tên truy cập nói "bỏ qua" ở cả hai | Vitest |
| REQ-10 | Câu chưa dịch, chưa xác nhận, đã xác nhận, TM điền sẵn | Tên truy cập như trước | Vitest |
| REQ-11, REQ-12 | Mở ngăn kéo, mở Attribution từ đó, bấm tab chế độ khác | Ngăn kéo không hiện; tiêu điểm trong chế độ mới | Vitest qua lệnh `mode.*` |
| REQ-13 | Đếm byte `\x00` trong `settingsState.ts` | 0; `git diff` hiện tệp dạng chữ | Lệnh |
| REQ-14 | So khoá ghép ra trước và sau | Trùng từng byte | Vitest |

Verify: Ice nhập một bản rà soát `.docx` hai cột có câu `"Đi đi" & về` mà chưa sửa gì, thấy màn nhập lại báo 0 câu đã sửa, và mở Chương thấy dấu ngoặc kép cùng `&` còn nguyên.

## References

- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: xuất bản dịch đổi ngoặc kép cong (2026-11-13)
- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: retro Epic 11 → correct-course Story 11.8 (2026-09-30)
- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: panel Đề xuất AI gọn (2026-10-26, tách khỏi plan-panel-de-xuat-ai-gon)
- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: rà các plan in-progress (2026-10-07)
- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: Story 11-7 lô B (2026-09-30)
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, AD-34, AD-47

## Notes

- Decision: 2026-12-09 (Ice) — gom sáu lỗi đã xác nhận vào một story; rủi ro high vì lỗi `.docx` ghi chữ thiếu dấu vào `target_text` mà không báo.
- Rủi ro high, kiểm ngoài tiêu chí: Ice nhập lại một bản rà soát `.docx` thật, xuất từ một Tác phẩm có hội thoại trong ngoặc kép, và so chữ một Chương trước và sau.
- Decision: 2026-12-09 (Ice duyệt story) — REQ-07 và REQ-08 dùng lại trạng thái đang nạp và thông báo lỗi mà màn Thư viện prompt đang hiện; không có chữ mới.
- Decision: 2026-12-09 (Ice duyệt story) — chữ của REQ-09 là "đã bỏ qua", một khoá `vi.json` mới cùng giọng với `panel.grid.state_*`.
- Decision: 2026-12-09 (Ice duyệt story) — REQ-12 đóng ngăn kéo Tra cứu cùng lúc với Attribution khi đổi chế độ.
- Open question: một câu bỏ qua mà đã xác nhận, hoặc đang có con trỏ, thì tên truy cập nói gì trước?
- Hai lỗi còn trong sổ nhưng ngoài story: bấm thanh tiêu đề khi Attribution mở (cần đường Esc cấp ứng dụng) và phím `Enter` ở màn nhập song ngữ; cả hai chưa đo.
- Trỏ mã, từ sổ nợ: `core/docx/mod.rs` `read_element_text`; `commands/segment/reading.rs` `save_chapter_position`; `AiTranslationPanel.vue`, `AiPromptInspectorOverlay.vue`; `editorSegments.ts` `resolveSegmentRule`, `GridPanel.vue` `cellLabelOf`; `commands/index.ts` lệnh `mode.*`; `settingsState.ts`.
- Khi xong: đóng sáu mục tương ứng trong `deferred-work.md` bằng `→ ✅ ĐÃ ĐÓNG <ngày> (Story <id>)`.

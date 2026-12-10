---
title: 'Xuống dòng thừa ở cuối câu dịch: Chế độ đọc xuống dòng mà Lưới không có gạch xanh'
type: bugfix
ticket: ''
created: '2026-12-11'
status: built
baseline_revision: 'a4b9e245f6cc99ebb525123b458be75e02e9c6e3'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hai câu liền nhau không có gạch xanh kết đoạn (`is_target_paragraph_end`) trong Lưới, nhưng Chế độ đọc lại xuống dòng giữa chúng. Ice cũng báo: câu có dấu Enter thừa ở cuối, xoá nó rồi xác nhận lại thì màn hình giật trên Windows, macOS không giật.

**Approach:** Ice chọn 1a (2026-12-11): sửa ở hiển thị, dữ liệu giữ nguyên. Chế độ đọc dùng đúng quy tắc của đường xuất (`target_pieces`: chẻ theo `\n`, cắt khoảng trắng, bỏ mảnh rỗng), nên `\n` ở đầu hoặc cuối câu không còn làm xuống dòng. Lỗi 2: Ice chọn 2c, mô tả là hàng co giãn lên xuống và nghi do cuộn. Plan này không sửa lỗi 2 khi chưa tái hiện được.

**Success signal:** câu lưu `A\n` đứng sau câu kế trên cùng một dòng ở Chế độ đọc, giống Lưới.

</frozen-after-approval>

## Implementation Notes

- Đo bằng Playwright (Chromium 1255, WebKit 2388, headless, ô `contenteditable` `white-space: pre-wrap` cùng `beforeinput` đổi `insertParagraph` → `insertLineBreak` như `GridPanel.vue`), hai engine cho kết quả giống hệt: Enter ở cuối ô `A` ⇒ `textContent` = `A\n\n`, cao 50 px (hai dòng, engine thêm một `\n` làm chỗ đứng cho con trỏ). Backspace ⇒ `A\n`, cao 24–26 px: một dòng, `\n` cuối không hiện. Gõ thêm ở cuối ⇒ `A.Y\n`: con trỏ không bao giờ tới được sau `\n` đó.
- Chế độ đọc vẽ `target_text` bằng `.segment-text { white-space: pre-line }` (`src/modes/ReadingMode.vue`): `<span>A\n</span> <span>B</span>` cao 48 px, `A` + `B` không có `\n` cao 24 px. ⇒ Gốc của lỗi 1 là một `\n` cuối câu nằm trong dữ liệu, Lưới không vẽ nó còn Chế độ đọc thì vẽ.
- Đường xuất đã bỏ qua nó: `target_pieces` (`src-tauri/src/core/export/block_paragraphs.rs`) chẻ theo `\n`, cắt khoảng trắng và bỏ mảnh rỗng. Chỉ Chế độ đọc lệch khỏi Lưới và đường xuất.
- AD-46: `\n` trong `target_text` là ranh giới đoạn BÊN TRONG một câu, còn ranh giới GIỮA hai câu do cờ đích chở. Một `\n` ở cuối câu là ranh giới giữa hai câu nằm sai chỗ.
- Sửa ở Rust thay vì Vue: `read_reading_run` (`src-tauri/src/commands/segment/reading.rs`) gửi `target_pieces(..).join("\n")`, nên Chế độ đọc và đường xuất dùng chung một quy tắc ở một chỗ. `target_pieces` mở từ `pub(super)` thành `pub`, re-export qua `core::export`. Dữ liệu `target_text` không đổi.
- Lỗi 2 chưa tái hiện: thêm cả một bàn giả lập 60 hàng có cuộn (xoá dòng thừa rồi chuyển tiêu điểm xuống câu 35), Chromium và WebKit cho cùng chuỗi `scrollTop` và chiều cao. Mục sổ nợ `Chủ: Ice` cần vệt Performance qua cổng 9222 trên máy ảo Windows.
- Cây `target/` còn bản dựng của `tauri` trỏ đường dẫn repo cũ (`addon/AuraTranslate`), build script đỏ; `cargo clean -p tauri` cùng năm plugin tauri là đủ để dựng lại.
- Đối chứng đỏ: đưa dòng `reading.rs` về `s.target_text.clone()` ⇒ ca mới đỏ với `["Mot.\n", "Hai.\n\n", "\nBa.", ...]`.

## Review Triage Log

- Lượt quick: high 1 · false 1. high: `ids` không dùng trong ca mới ⇒ `check:clippy -D warnings` đỏ; đã vá thành `_`, clippy `--all-targets` xanh. false: `ReadingMark.target_text` thô ở `ReadingMarksList.vue` — `.marks-text` không có `pre-line`, `\n` co thành khoảng trắng, không xuống dòng.

## Verification

**Commands:**
- `cd src-tauri && cargo test --test segment_contract reading_` -- expected: 9 passed, ca bàn đo ignored


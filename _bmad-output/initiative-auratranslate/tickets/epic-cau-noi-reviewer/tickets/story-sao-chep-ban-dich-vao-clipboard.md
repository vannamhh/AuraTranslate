---
id: 19
type: story
title: "Sao chép bản dịch vào clipboard"
parent: epic-cau-noi-reviewer
covers: [FR163]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/prd-auratranslate/prd-auratranslate.md
  - _bmad-output/initiative-auratranslate/ux-auratranslate/EXPERIENCE.md
  - _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md
after: [18]
refined: true
hitl: false
risk: medium
---

# Sao chép bản dịch vào clipboard

## Description

Người dịch bấm một lần để chép bản dịch của Chương đang mở ra clipboard dưới dạng chữ thuần, từ Chế độ đọc, Workspace hoặc màn Xuất, rồi dán thẳng sang Google Docs hay website. Màn Xuất chép đúng phạm vi và công tắc ghi nguồn đang chọn.

## Requirements

Nội dung chép:

- **FR163 — Chữ thuần theo đoạn:** WHEN người dùng chép, ứng dụng shall ghi vào clipboard đúng một dạng `text/plain`.
- **FR163 — Đoạn của bản dịch:** Nội dung chép shall đặt mỗi đoạn của bản dịch trên một dòng, theo cấu trúc đoạn của bản dịch (AD-46).
- **FR163 — Cùng cách ghép đoạn:** Nội dung chép shall ghép đoạn giống hệt bản xuất text thuần (FR88) cho cùng Chương.
- **FR163 — Câu bị cắt:** Nội dung chép shall không chứa câu bị cắt (FR133).
- **FR163 — Câu chưa dịch:** Nội dung chép shall bỏ qua câu chưa dịch.
- **FR163 — Không đánh dấu:** Nội dung chép shall không đánh dấu câu chưa xác nhận.
- **FR163 — Không tuỳ chọn FR152:** Nội dung chép shall không có số câu, phụ lục thuật ngữ hay dấu câu chưa xác nhận, dù màn Xuất đang bật chúng.
- **FR163 — Ảnh có URL:** WHERE ảnh có URL gốc, nội dung chép shall có dòng `[Ảnh: <alt-text>] <URL>` ngay trước chú thích ảnh đã dịch.
- **FR163 — Ảnh không URL:** WHERE ảnh không có URL gốc, nội dung chép shall chỉ có chú thích ảnh đã dịch, không có tên tệp ảnh.
- **FR163 — Ngoặc cong một bấm:** WHEN lệnh một bấm chạy, nội dung chép shall đổi ngoặc kép thẳng thành ngoặc cong theo luật của bản xuất để đăng.
- **FR163 — Ngoặc cong màn Xuất:** WHEN chép từ màn Xuất, nội dung chép shall đổi ngoặc kép thẳng thành ngoặc cong chỉ khi ô chọn ngoặc cong đang bật.
- **FR163 — Kho không đổi:** Lệnh chép shall không ghi gì vào bản dịch trong kho.
- **FR163 — Chữ đang gõ:** WHEN người dùng chép trong Workspace, nội dung chép shall chứa chữ đã gõ trong ô bản dịch chưa được flush (AD-35).

Lệnh một bấm (Chế độ đọc, Workspace):

- **FR163 — Chế độ đọc:** Thanh công cụ Chế độ đọc shall có nút *Sao chép Chương* ngay sau nút *Xuất Chương…*.
- **FR163 — Chế độ đọc chưa có Chương:** WHILE Chế độ đọc chưa có Chương nào để đọc, nút *Sao chép Chương* shall bị tắt.
- **FR163 — Workspace:** Thanh trạng thái Workspace shall có nút *Sao chép* ngay sau hai nút chuyển Chương.
- **FR163 — Một lệnh:** Hai nút này shall gọi cùng một lệnh, có trong bảng lệnh `Mod+K`, gán được phím, không có phím mặc định.
- **FR163 — Thân bài:** WHEN lệnh một bấm chạy, nội dung chép shall chỉ gồm thân bài của Chương đang mở.
- **FR163 — Không tiêu đề:** WHEN lệnh một bấm chạy, nội dung chép shall không có dòng tiêu đề Chương.
- **FR163 — Không ghi nguồn:** WHEN lệnh một bấm chạy, nội dung chép shall không có khối ghi nguồn (FR131).
- **FR163 — Không hỏi:** WHEN Chương còn câu chưa xác nhận, lệnh chép shall chép mà không hỏi lại.

Màn Xuất:

- **FR163 — Nút ở chân dính:** Chân dính màn Xuất shall có nút *Sao chép N Chương* giữa *Huỷ* và nút Xuất chính.
- **FR163 — Đúng phạm vi:** WHEN người dùng bấm *Sao chép N Chương*, nội dung chép shall gồm đúng các Chương của phạm vi đang chọn (FR89).
- **FR163 — Tiêu đề khi nhiều Chương:** WHERE phạm vi có từ hai Chương, nội dung chép shall mở đầu mỗi Chương bằng dòng tiêu đề của Chương đó.
- **FR163 — Một Chương:** WHERE phạm vi có một Chương, nội dung chép shall giống lệnh một bấm, trừ khối ghi nguồn.
- **FR163 — Ghi nguồn theo công tắc:** WHILE công tắc ghi nguồn đang bật, nội dung chép shall có khối ghi nguồn của từng Chương như bản xuất text thuần.
- **FR163 — Màn ở lại:** WHEN chép xong, màn Xuất shall vẫn mở.
- **FR163 — Chữ thuần mọi định dạng:** Nội dung chép shall là chữ thuần bất kể định dạng đang chọn trên màn Xuất.

Thông báo và lỗi:

- **FR163 — Đã chép:** WHEN chép xong, ứng dụng shall hiện thông báo *Đã chép* theo bảng chữ của EXPERIENCE.md §Sao chép bản dịch.
- **FR163 — Đuôi số đếm:** Thông báo *Đã chép* shall nêu số câu chưa xác nhận, số câu chưa dịch và số ảnh không có link, chỉ những số khác 0.
- **FR163 — Chỗ thông báo:** Thông báo shall hiện ở thanh trạng thái khi chép từ Chế độ đọc hoặc Workspace, và ở chân dính khi chép từ màn Xuất.
- **FR163 — Không có gì để chép:** IF phạm vi chép không có câu nào đã dịch, THEN ứng dụng shall giữ nguyên clipboard và báo lý do.
- **FR163 — Clipboard từ chối:** IF clipboard từ chối ghi, THEN ứng dụng shall báo lỗi *Không chép được — clipboard từ chối*.
- **FR163 — Không báo nhầm:** IF lệnh chép không ghi được clipboard, THEN ứng dụng shall không hiện thông báo *Đã chép*.

## Invariants & Boundaries

- Binding: AD-35 (flush Editor trước khi đọc), AD-46 (đoạn của bản dịch), AD-21 (Rust không trả chữ hiển thị; mọi chữ thông báo là khoá `vi.json`).
- Must not change: hành vi nút Xuất, bản xem trước và công tắc ghi nguồn của màn Xuất; hình dạng tệp của mọi định dạng xuất; nút *Xuất Chương…* ở Chế độ đọc.
- Không thêm dependency, không thêm permission vào `capabilities/main.json`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| Đoạn | Chương có ba đoạn bản dịch, một câu bị cắt, một câu chưa dịch | Ba dòng; không có câu bị cắt hay câu chưa dịch; giống thân bài của bản xuất `.txt` | Rust test so với bộ dựng text |
| Ảnh | Một ảnh có URL, một ảnh không | Dòng `[Ảnh: …] <URL>` rồi chú thích; ảnh kia chỉ chú thích; đuôi thông báo *1 ảnh không có link* | Rust test + vitest thông báo |
| Một bấm | Màn Xuất đang bật ghi nguồn, đánh số câu, phụ lục; chép từ Chế độ đọc | Không tiêu đề, không ghi nguồn, không số câu, không phụ lục | vitest |
| Màn Xuất nhiều Chương | Phạm vi ba Chương, ghi nguồn bật, định dạng `.docx` | Ba dòng tiêu đề, khối ghi nguồn mỗi Chương, chữ thuần; màn vẫn mở | vitest + Rust test |
| Ngoặc cong | Bản dịch có `"` thẳng; một bấm, và màn Xuất với ô ngoặc cong tắt | Một bấm ra `“ ”`; màn Xuất giữ `"`; `target_text` không đổi | Rust test |
| Chưa xác nhận | Chương có 3 câu chưa xác nhận | Chép không hỏi; thông báo *… · 3 câu chưa xác nhận* | vitest |
| Chữ đang gõ | Gõ một câu trong Workspace, bấm Sao chép trước 2 s | Câu vừa gõ có trong nội dung chép | vitest hoặc e2e |
| Rỗng | Chương không có câu nào đã dịch | Clipboard giữ nội dung cũ; thông báo nói lý do; không có *Đã chép* | vitest |
| Từ chối | `clipboard.write` reject | Thông báo lỗi màu `error`; không có *Đã chép* | vitest |
| Đường chuột | Bấm nút ở Chế độ đọc và thanh trạng thái Workspace bằng chuột thật | Lệnh chạy; tiêu điểm không mất (WebKit) | e2e một spec |

Verify: Mở một Chương đã dịch ở Chế độ đọc, bấm *Sao chép Chương*, dán vào một ô soạn thảo: ra đúng các đoạn của bản dịch, không tiêu đề, và thanh trạng thái ghi *Đã chép Chương N vào clipboard*.

## References

- parent — _bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/epic-cau-noi-reviewer.md, Requirements FR163
- requirement — _bmad-output/initiative-auratranslate/prd-auratranslate/prd-auratranslate.md, FR163 (§6.8 C8 — Xuất)
- design — _bmad-output/initiative-auratranslate/ux-auratranslate/EXPERIENCE.md, §Sao chép bản dịch — FR163; §Màn Xuất — cột cấu hình, cột xem trước, chân dính
- design — _bmad-output/initiative-auratranslate/tickets/epic-san-chuot/ux-san-chuot/EXPERIENCE.md, §Information Architecture (lệnh cho Chương đang mở ở thanh trạng thái)
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, AD-21, AD-35, AD-46
- precedent — _bmad-output/initiative-auratranslate/plan-nut-xuat-chuong-o-che-do-doc.md (nút cạnh, `@mousedown` trao tiêu điểm)

## Notes

- Decision: (2026-12-08) ghi clipboard bằng `navigator.clipboard.write([new ClipboardItem({'text/plain': <Promise>})])`, tạo ngay trong cú bấm, Promise chờ lệnh Rust trả chữ. Đo 2026-12-08, Playwright WebKit (không phải WKWebView): `writeText` sau khi chờ 6 s bị `NotAllowedError`, sau 1,5 s thì được; `ClipboardItem` với Promise được ở cả 50 ms và 6 s. Chromium có cấp quyền: cả hai cách đều được. Phạm vi cả Tác phẩm có thể chờ lâu hơn 1,5 s.
- Decision: (2026-12-08, Ice) bản chép đổi ngoặc kép cong như bản xuất để đăng; ghi vào PRD FR163.
- Decision: (2026-12-08) không dùng plugin clipboard của Tauri: kéo theo dependency mới và một permission mới trong `capabilities/main.json` (bất biến kiến trúc, cần AD).
- Phép dán thật vào Google Docs và WordPress là nợ `Chủ: Epic 8`; WebView2 Windows là nợ `Chủ: B7` (`deferred-work.md` §Deferred from: FR163 Sao chép bản dịch).

---
id: 5
type: story
title: "Một ngôn ngữ chọn và bỏ khung thừa theo Hồ thu"
covers: []
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/DESIGN.md
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/design-direction-ho-thu.md
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/.working/ho-thu-toan-app.html
  - _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md
  - website/assets/screenshots/README.md
after: [4]
refined: true
hitl: true
risk: medium
---

# Một ngôn ngữ chọn và bỏ khung thừa theo Hồ thu

## Description

Sau story 4, app đã mang màu và khung Hồ thu, nhưng điều khiển vẫn giữ dáng cũ. Hiện có ba kiểu "đang chọn", nút nền mực đen, nút khoá viền nét đứt, nhãn đóng khung, Sửa/Xoá dưới bảng và viền tiêu điểm quanh cả bảng. Khi story này xong, mọi màn theo AP-1…AP-6 và §Components của Hồ thu DESIGN.md với các quyết định ở Notes, rồi năm ảnh website được chụp lại từ app đã xong. Ice làm hai bước: nhìn app thật ở hai theme, rồi duyệt năm ảnh mới.

## Requirements

**Đang chọn (AP-1)**

- **REQ-01 — Tab trong panel:** Tab đang mở trong một panel shall mang nền `surface-accent`, chữ `primary`, không gạch chân.
- **REQ-02 — Pill lọc:** Pill lọc đang bật shall mang nền `surface-accent`, chữ `primary`, không viền.
- **REQ-03 — Hàng bảng:** Hàng đang chọn của bảng quản lý shall mang nền `surface-accent` và vạch trái 2px `primary`.
- **REQ-04 — Nhóm phân đoạn:** Ô đang chọn của nhóm phân đoạn shall mang nền `surface`, vòng 1px `outline`, chữ `primary`, trên rãnh `surface-sunken`.
- **REQ-05 — Thẻ Thư viện:** Thẻ Tác phẩm đang chọn shall mang viền ngoài 2px `primary`.
- **REQ-06 — Ô tích và công tắc:** Ô tích, nút radio và công tắc đang bật shall mang nền `primary` và dấu `on-primary`.
- **REQ-07 — Không nền mực:** Không điều khiển nào dưới `src/` shall dùng `on-surface` làm màu nền ở bất kỳ trạng thái nào.

**Nút (AP-2, AP-3)**

- **REQ-08 — Nút Chính:** Nút Chính shall mang nền `primary`, chữ `on-primary`.
- **REQ-09 — Nút Phụ:** Nút Phụ shall không nền, không viền, chữ `on-surface-variant`.
- **REQ-10 — Phụ rê chuột:** WHEN con trỏ rê trên nút Phụ, nút shall đổi nền thành `surface-sunken`.
- **REQ-11 — Gộp Chìm:** Bậc Chìm shall dùng đúng dáng của bậc Phụ.
- **REQ-12 — Bo nút:** Nút, nút icon, ô nhập và nhóm phân đoạn shall bo `control` 8px.
- **REQ-13 — Khoá nút:** IF một nút, nút icon, chip hoặc ô phân đoạn bị khoá, THEN nó shall mang nền `surface-sunken`, không viền, chữ `on-surface-variant`.
- **REQ-14 — Không nét đứt ở nút:** Không nút, nút icon, chip hoặc ô phân đoạn nào shall mang viền nét đứt.
- **REQ-15 — Khoá trên thanh điều hướng:** IF một điều khiển trên thanh điều hướng bị khoá, THEN điều khiển đó shall không hiện.
- **REQ-16 — Tiêu điểm nút không viền:** WHEN nút Chính, Phụ hoặc Chìm nhận tiêu điểm bàn phím, nút shall hiện vòng 2px `primary` cách mép 1px.

**Bảng quản lý và nhãn (AP-4, AP-5, AP-6)** — Glossary, bộ nhớ dịch, Quy ước chữ Việt

- **REQ-17 — Tấm nổi:** Tấm quản lý shall bo `panel` 10px và đổ bóng `panel`.
- **REQ-18 — Chân tấm:** Chân tấm quản lý shall mang nền `surface-sunken`.
- **REQ-19 — Icon trên hàng:** Bảng quản lý shall đặt Sửa và Xoá thành icon 15px trên chính hàng.
- **REQ-20 — Icon chỉ hiện khi cần:** Icon Sửa và Xoá shall chỉ hiện ở hàng đang chọn hoặc hàng đang rê chuột.
- **REQ-21 — Icon có tên:** Mỗi icon Sửa và Xoá shall mang tên truy cập bằng chữ của thao tác.
- **REQ-22 — Thao tác khác ở thanh dưới:** Các thao tác khác của bảng shall nằm ở thanh dưới bảng, dáng nút Phụ.
- **REQ-23 — Tiêu điểm ở hàng:** WHEN bảng quản lý nhận tiêu điểm bàn phím, bảng shall không vẽ viền quanh cả bảng.
- **REQ-24 — Nhãn không khung:** Nhãn trên hàng (như "Tác phẩm này") shall không mang viền.

**Thẻ Tác phẩm**

- **REQ-25 — Trạng thái là chữ màu:** Trạng thái Tác phẩm shall hiện bằng chữ đậm không nền, `primary` khi đang dịch, `confirmed` khi đã xong.
- **REQ-26 — Trạng thái khác:** Trạng thái tạm ngưng và chưa bắt đầu shall hiện bằng chữ `on-surface-variant` không nền.
- **REQ-27 — Thanh tiến độ:** Thanh tiến độ của thẻ shall cao 4px, phần đã làm màu `primary`.
- **REQ-28 — Nút trên bìa:** "Tiếp tục dịch" và ⋯ shall chỉ hiện ở thẻ đang chọn hoặc thẻ đang rê chuột.

**Tài liệu, ảnh và nghiệm thu**

- **REQ-29 — Ghi quyết định:** Hồ thu DESIGN.md §Components shall mang bảy quyết định 2026-12-05 ở Notes, sửa bằng 🔵.
- **REQ-30 — Hệ chung theo:** DESIGN.md chung §Nút và §Trạng thái shall ghi bằng 🔵 bốn bậc nút và dáng Khoá mới.
- **REQ-31 — Ảnh website:** `scripts/capture-website-screenshots.mjs` shall chụp lại năm ảnh của `website/assets/screenshots/` từ app đã xong.
- **REQ-32 — Ngày ảnh:** README của thư mục ảnh shall ghi ngày chụp mới.
- **REQ-33 — Đóng mục nợ:** Mục nợ Hồ thu trong `deferred-work.md` shall được nối dòng `→ ✅ ĐÃ ĐÓNG` nêu Story 5.
- **REQ-34 — Ice nhìn app:** Người dựng shall đưa Ice xem app thật ở theme sáng và theme tối trước khi đặt story `done`.
- **REQ-35 — Ice duyệt ảnh:** Người dựng shall đưa Ice duyệt năm ảnh mới trước khi đặt story `done`.

## Invariants & Boundaries

- Binding invariants: `AD-34` (sàn tiếp cận là cấu trúc; mọi cặp chữ/nền ≥ 4,5, nét điều khiển ≥ 3; không hạ ngưỡng, không thêm miễn trừ), `AD-58` (thanh tiêu đề, vùng kéo cửa sổ, `acceptFirstMouse` tắt).
- Một nguồn: dáng điều khiển chỉ đổi trong `src/tokens/controls.css` (DESIGN.md chung §Điều khiển, "Một nguồn"); component chỉ đặt bố cục.
- Must not change: bảng màu, token, cổng `check:tokens`, khe và bóng panel, vùng giấy ấm, thanh điều hướng (trừ REQ-15), tông bìa. Đó là story 4.
- Must not change: dáng khoá của ô nhập, ô tích và công tắc (vẫn viền đứt); bậc Nguy hiểm; vạch lề trạng thái câu, vạch TM, gợi ý TM.
- Must not change: phím tắt, thứ tự tab bàn phím, hành vi Backspace xoá mục đang chọn, nhấp đúp sửa tại chỗ.
- Must not change: nội dung minh hoạ của ảnh website (`sample-content.json`) và hàng rào dữ liệu của script chụp.
- Hồ thu DESIGN.md §Do's and Don'ts: không đặt `surface-sunken` vào trong vùng `surface-page`; vàng trăng chỉ ở họ TM và logo.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01–REQ-06 | Tab Tra cứu, pill lọc Glossary, hàng Glossary, Trung \| Hán Việt, thẻ Thư viện, radio, công tắc ở trạng thái chọn | Đúng nền, chữ, vạch như REQ | Vitest đọc style tính toán |
| REQ-07 | `git grep` nền `--color-on-surface` dưới `src/` | 0 dòng | Lệnh |
| REQ-08–REQ-11 | Nút Chính, Phụ, Chìm nghỉ và rê chuột | Chính nền `primary`; Phụ và Chìm cùng dáng, rê thì nền `surface-sunken` | Vitest |
| REQ-13, REQ-14 | Nút, nút icon, chip, ô phân đoạn khoá | Nền `surface-sunken`, không viền; 0 nét đứt trong các lớp nút của `controls.css` | Vitest + lệnh |
| REQ-15 | Mở màn Duyệt; mở Nguồn | Các ô đổi bố cục đang khoá không hiện trên thanh | Vitest |
| REQ-16 | Tab tới nút Phụ | Vòng 2px `primary` cách mép 1px | Vitest |
| REQ-19–REQ-21 | Bảng Glossary, rê một hàng, chọn hàng khác | Icon Sửa/Xoá chỉ ở hai hàng đó; có tên truy cập | Vitest |
| REQ-22 | Thanh dưới bảng Glossary | Đẩy lên Toàn cục, Chuyển lên, Chuyển xuống, Xuất/Nhập CSV vẫn có, dáng Phụ | Vitest |
| REQ-23 | Tab vào bảng Glossary | Không viền quanh bảng; hàng đang chọn hiện vạch trái | Vitest |
| REQ-24 | Nhãn "Tác phẩm này" và các nhãn hàng ở bốn màn quản lý | Không viền | Vitest |
| REQ-25–REQ-28 | Thẻ đang dịch, đã xong, tạm ngưng, chưa bắt đầu | Chữ màu không nền; thanh 4px `primary`; nút bìa chỉ khi chọn/rê | Vitest |
| AD-34 | `npm run check:tokens` | Thoát 0 | Cổng |
| REQ-31, REQ-32 | `node scripts/capture-website-screenshots.mjs` | Năm PNG mới; README ghi ngày mới | Lệnh + Ice |
| REQ-33 | `grep` mục nợ Hồ thu | Dòng `→ ✅ ĐÃ ĐÓNG`; `check:debt-owner` xanh | Cổng |

Verify: Ice mở bản dev, đi qua Thư viện, Dịch, Đọc, Quản lý Glossary và bộ nhớ dịch ở hai theme. Mọi chỗ "đang chọn" mang nền lam nhạt, chữ lam hồ, ô phân đoạn đang chọn là ô nổi trên rãnh. Ice không còn thấy nút nền mực đen, nút viền nét đứt, nhãn đóng khung hay viền quanh cả bảng. Rồi Ice duyệt năm ảnh website mới.

## References

- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/DESIGN.md, §Components, §Shapes, §Elevation & Depth, §Do's and Don'ts, §Việc của story thi công
- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/design-direction-ho-thu.md, §Context and audience (chẩn đoán), §Taste dials and anti-patterns
- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/.working/ho-thu-toan-app.html (bản xem trước; hợp đồng thắng chỗ hai bên khác nhau)
- design — _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md, §Nút, §Trạng thái, §Điều khiển
- website — website/assets/screenshots/README.md
- sibling — _bmad-output/backlog/story-app-mac-bang-mau-va-khung-ho-thu.md
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, AD-34, AD-58

## Notes

- Decision: 2026-12-05 (Ice) — tách khỏi story 4; ảnh website chụp ở story này, khi app đã xong hẳn.
- Decision: 2026-12-05 (Ice) — rủi ro medium: đổi dáng điều khiển toàn app, không đụng dữ liệu; cổng tương phản đỡ phần màu, vitest đỡ phần dáng.
- Decision: 2026-12-05 (Ice) — bậc Khoá của nút: nền `surface-sunken`, không viền, chữ `on-surface-variant`; khác Phụ ở chỗ có nền.
- Decision: 2026-12-05 (Ice) — dáng Khoá mới chỉ cho nút, nút icon, chip, ô phân đoạn; ô nhập, ô tích, công tắc giữ viền đứt.
- Decision: 2026-12-05 (Ice) — điều khiển trên thanh điều hướng bị khoá thì ẩn hẳn; Ice chấp nhận thanh đổi bố cục khi mở Duyệt.
- Decision: 2026-12-05 (Ice) — nhóm phân đoạn theo hàng "Nhóm phân đoạn" và bản xem trước (ô nổi trên rãnh), không theo hàng "Đang chọn".
- Decision: 2026-12-05 (Ice) — ô tích, radio, công tắc đang bật đổi từ mực đen sang `primary`.
- Decision: 2026-12-05 (Ice) — gộp Chìm vào Phụ: còn bốn bậc nút (Chính · Phụ · Nguy hiểm · Khoá).
- Decision: 2026-12-05 (Ice) — Đẩy lên Toàn cục, Chuyển lên, Chuyển xuống, Xuất/Nhập CSV ở thanh dưới bảng, dáng Phụ.
- Decision: 2026-12-05 (Sofia, theo tài liệu) — vòng tiêu điểm của nút không viền (REQ-16) theo dáng hiện có của nút Chính; Hồ thu không nói gì về chỗ này.
- Decision: 2026-12-05 (Sofia, theo tài liệu) — chip giữ bo `sm` 2px (Hồ thu §Shapes); pill bo tròn hẳn của bản xem trước không phải hợp đồng.

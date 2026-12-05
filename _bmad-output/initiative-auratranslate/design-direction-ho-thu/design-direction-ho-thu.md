---
title: "Hướng thẩm mỹ Hồ thu cho app Thôi Xao"
template: design-direction
version: 1.0.0
companions: [DESIGN.md]
status: final
created: 2026-12-05
updated: 2026-12-05
sources:
  - _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md
  - _bmad-output/initiative-auratranslate/branding/BRAND.md
  - _bmad-output/initiative-auratranslate/branding/brand-identity-ten-moi.md
  - _bmad-output/initiative-auratranslate/branding/mau-thuong-hieu-trong-app.md
  - src/tokens/tokens.json
  - website/assets/screenshots/workspace.png
  - website/assets/screenshots/glossary.png
  - website/assets/screenshots/translation-memory.png
---

# Hướng thẩm mỹ Hồ thu cho app Thôi Xao

## Table of Contents

- [Context and audience](#context-and-audience) — vì sao làm lại, cho ai, cái gì giữ
- [Comp and inspiration dissection](#comp-and-inspiration-dissection) — lấy gì, bỏ gì từ app hiện tại và mốc tham chiếu
- [Taste dials and anti-patterns](#taste-dials-and-anti-patterns) — các nút vặn đã chốt, danh sách cấm
- [Visual explorations](#visual-explorations) — các phiên bản đã dựng và cái thắng
- [Token foundation](#token-foundation) — tóm tắt `DESIGN.md` của lượt này
- [Open questions](#open-questions)

## Context and audience

- **Sản phẩm:** Thôi Xao, bàn dịch truyện Trung/Anh → Việt chạy ngoại tuyến trên macOS và Windows. Người dùng ngồi nửa buổi với một Chương; màn chính là bàn Dịch (lưới nguyên văn | bản dịch, panel Tra cứu/Đề xuất AI, thanh trạng thái), kế đó Thư viện, Chế độ đọc và các màn quản lý (Glossary, bộ nhớ dịch, Cài đặt).
- **Yêu cầu của Ice (2026-12-05):** xem lại toàn bộ app và áp hệ màu thương hiệu mới để app "hiện đại hơn, đẹp hơn, clean hơn".
- **Kế thừa:** hệ thiết kế hiện tại [DESIGN.md](../ux-auratranslate/DESIGN.md) ("Editorial trầm", bàn viết giấy mực) và bảng màu thương hiệu [BRAND.md §Màu — Hồ thu](../branding/BRAND.md#màu--hồ-thu). Nghiên cứu màu trước đó: [mau-thuong-hieu-trong-app.md](../branding/mau-thuong-hieu-trong-app.md).
- **Ice đã chốt:** đưa vàng trăng vào giao diện app (đổi câu "chỉ dùng cho thương hiệu" của BRAND.md và quyết định BI-5).
- **Chẩn đoán từ ảnh app thật (theme sáng, dữ liệu minh hoạ, chụp 2026-12-04):**
  - ba ngôn ngữ cho trạng thái "đang chọn": tab nền lam hồ, nút bật tắt nền mực đen, nhãn đóng khung;
  - quá nhiều khung viền: hai nút Sửa/Xoá mỗi hàng, nhãn "Tác phẩm này" đóng khung, nút viền nét đứt;
  - bảng có tiêu điểm bị viền lam dày quanh cả bảng;
  - màn quản lý là một tấm lớn viền mảnh, nhiều khoảng trống chết;
  - app chưa hiện dấu thương hiệu ở đâu, vàng trăng chưa có mặt.
- **Giữ:** nền giấy ngà, chữ serif cho văn bản, vạch lề trạng thái câu, nhịp dòng thoáng (giãn dòng 1,66), màu là thông tin.
- **Đầu ra:** `DESIGN.md` của lượt này làm hợp đồng hướng; sau khi Ice duyệt, Sally cập nhật [DESIGN.md](../ux-auratranslate/DESIGN.md) chung, BRAND.md, BI-5, rồi một story thi công.

## Comp and inspiration dissection

Ice chưa đưa app mẫu bên ngoài; mốc so là ảnh app hiện tại và ba hướng tự dựng.

| Nguồn | Lấy | Bỏ | Vì sao |
|---|---|---|---|
| App hiện tại ([workspace.png](../../../website/assets/screenshots/workspace.png)) | chữ serif cho văn bản, vạch lề trạng thái câu, giãn dòng 1,66, cột nguyên văn \| bản dịch | nút bật tắt nền mực đen, nhãn đóng khung, nút nét đứt, viền dày quanh cả bảng | ba ngôn ngữ cho "đang chọn" và quá nhiều khung làm app cũ và rối |
| Hướng Hồ thu (Ice chọn 2026-12-05) | nền ngả lạnh theo giấy/mực thương hiệu, thanh điều hướng lam hồ đêm, panel nổi bằng bóng mềm, bo 10 px, một ngôn ngữ chọn lam hồ, vàng trăng ở gợi ý TM | — | Ice chọn hướng này trong ba |
| Giấy mực tinh gọn, Đêm trăng | không lấy chi tiết nào (Ice xác nhận 2026-12-05) | panel liền bằng đường kẻ; chrome lùi hẳn; vàng trăng soi câu đang sửa | Ice không chọn |

## Taste dials and anti-patterns

Ice đồng ý 2026-12-05:

| Nút vặn | Vị trí |
|---|---|
| Mật độ (1 thưa – 5 đặc) | 3: như app hiện tại, giãn dòng văn bản 1,66 giữ nguyên |
| Bố cục | đối xứng hai panel; lưới văn bản theo trang sách |
| Chuyển động | tĩnh, chỉ quá độ ngắn theo DESIGN.md §Motion |
| Nhiệt độ bề mặt | khung lạnh (sương hồ); giấy ấm ở vùng đọc (lưới Dịch, Chế độ đọc) — Ice chọn 2026-12-05 |
| Viền hay bóng | bóng mềm tách panel và thẻ; đường kẻ mảnh trong hàng; không khung quanh nhãn |
| Bo góc | 10 px cho panel/thẻ, 8 px cho nút và ô |

Cấm:

- **AP-1 — Ba kiểu chọn:** mọi trạng thái "đang chọn" (tab, nút bật tắt, hàng) dùng một ngôn ngữ: nền lam nhạt, chữ lam hồ.
- **AP-2 — Nút mực đen:** không nút nền mực đen; nút chính là lam hồ.
- **AP-3 — Nút nét đứt:** không viền nét đứt cho nút.
- **AP-4 — Nhãn đóng khung:** nhãn như "Tác phẩm này" là chữ phụ hoặc nền nhạt, không viền.
- **AP-5 — Hai nút mỗi hàng:** thao tác hàng (Sửa, Xoá) là icon nhỏ, chỉ hiện ở hàng đang chọn hoặc khi rê chuột.
- **AP-6 — Khung cả bảng:** tiêu điểm hiện ở hàng, không viền dày quanh cả bảng.
- **AP-7 — Trắng tinh, gradient, tím:** không `#ffffff` cho bề mặt, không gradient, không sắc tím/chàm ngoài bảng màu.
- **AP-8 — Màu nhấn thứ hai:** lam hồ là màu nhấn duy nhất; vàng trăng chỉ nói "gợi ý TM".

## Visual explorations

Lượt 1 (2026-12-05): ba hướng trên cùng màn Dịch, cùng nội dung minh hoạ và font thật của app, mỗi hướng có sáng/tối và ba trạng thái (đang dịch, Chương trống, lỗi Đề xuất AI). So sánh: [`.working/directions-1.html`](.working/directions-1.html). Đo bằng WCAG trên giá trị trong từng tệp, không lỗi tràn ngang ở 1440 px (Playwright WebKit).

| Hướng | Tính cách | Chữ thấp nhất (sáng / tối) | Nét thấp nhất (sáng / tối) |
|---|---|---|---|
| [Giấy mực tinh gọn](.working/direction-giay-muc-tinh-gon.html) | giữ giấy ngà, bỏ khung, một ngôn ngữ chọn lam hồ, vàng trăng là TM, panel liền bằng đường kẻ | 4,95 / 5,23 | 3,63 / 4,90 |
| [Hồ thu](.working/direction-ho-thu.html) | nền ngả lạnh theo giấy/mực thương hiệu, thanh điều hướng lam hồ đêm, panel nổi bằng bóng, bo 10 px | 5,02 / 5,61 | 3,68 / 5,12 |
| [Đêm trăng](.working/direction-dem-trang.html) | chrome lùi, cột bản dịch rộng hơn, vàng trăng soi câu đang sửa, TM trung tính, bo 12 px, theme tối lam hồ đêm | 5,20 / 5,61 | 3,66 / 4,50 |

Ice chọn **Hồ thu** (2026-12-05), kèm yêu cầu hiện logo và tên đúng thương hiệu. Thanh điều hướng dùng nguyên tệp [lockup tối](../branding/logos/thoixao-lockup-dark.svg) cao 26 px (BRAND.md §Logo: tối thiểu 24 px), không dựng lại chữ.

Lượt 2 (2026-12-05): Hồ thu trên năm màn (Thư viện, Dịch, Quản lý Glossary, Quản lý bộ nhớ dịch, Chế độ đọc), sáng/tối: [`.working/ho-thu-toan-app.html`](.working/ho-thu-toan-app.html). 34 cặp đo (17 mỗi theme, gồm chữ bìa trên 7 tông bìa) đều ≥ 4,5; thấp nhất 5,02 (`primary` trên `tint`, sáng). Không tràn ngang ở 1440 px. Thẻ đầu minh hoạ tông bìa 7 lam hồ; Sửa/Xoá hiện khi rê hoặc chọn hàng (AP-5).

## Token foundation

Hợp đồng: [DESIGN.md](DESIGN.md) (chỉ ghi phần đổi so với [hệ chung](../ux-auratranslate/DESIGN.md)).

- **Màu:** 46 token mỗi theme (40 + `surface-page`, `cover-7-from`, `cover-7-to`, `surface-nav`, `surface-nav-active`, `on-nav`). Khung lạnh theo giấy/mực thương hiệu; `surface-page` giấy ấm cho vùng đọc; một bộ mực chữ cho cả hai vùng; họ TM sang sắc vàng trăng.
- **Tương phản (đo trên giá trị hợp đồng):** 46/46 cặp của cổng đạt ở cả hai theme, thấp nhất ngoài `word-*` là 4,91 sáng / 4,75 tối; 11 cặp mới 5,70–16,27; `control-rule` ≥ 3,18 trên sáu nền.
- **Chữ:** giữ nguyên Source Serif 4 / Source Sans 3 / Noto Serif CJK TC và mọi token typography.
- **Hình và chiều sâu:** bo 10 px panel, 8 px điều khiển; bóng `panel` mềm; panel cách nhau 14 px ở cả hai theme (thay luật "sáng kẻ, tối khe").
- **Thành phần:** thanh điều hướng lam hồ đêm với lockup chính thức cao 28 px; một ngôn ngữ "đang chọn"; nút chính lam hồ.
- **Việc thi công:** DESIGN.md §Việc của story thi công liệt kê các bảng đóng băng của `check-tokens.mjs` phải đổi cùng lúc.

## Open questions

- ✅ **Giấy vùng đọc:** Ice chọn giấy ấm vùng đọc (2026-12-05), khung lạnh.
- ✅ **Màn Duyệt bản dịch** dùng `surface-page` như lưới Dịch (Ice xác nhận 2026-12-05).
- ✅ **Tông bìa 7** vào vòng chọn theo `work_id` cùng sáu tông kia (Ice xác nhận 2026-12-05).

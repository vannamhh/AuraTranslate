---
id: 4
type: story
title: "App mặc bảng màu và khung Hồ thu"
covers: []
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/DESIGN.md
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/design-direction-ho-thu.md
  - _bmad-output/initiative-auratranslate/design-direction-ho-thu/.working/ho-thu-toan-app.html
  - _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md
  - _bmad-output/initiative-auratranslate/branding/BRAND.md
  - _bmad-output/initiative-auratranslate/branding/logos/thoixao-lockup-dark.svg
after: []
refined: true
hitl: true
risk: medium
---

# App mặc bảng màu và khung Hồ thu

## Description

Ice đã chốt hướng Hồ thu (2026-12-05) và tài liệu thiết kế đã mang nó, nhưng app vẫn chạy bảng 40 màu cũ với luật "sáng kẻ, tối khe". Khi story này xong, app chạy đủ 46 màu mỗi theme của Hồ thu, cổng `check:tokens` canh đúng bảng mới, và sáu token mới đều có chỗ dùng: khung lạnh, vùng đọc giấy ấm, panel nổi bằng khe và bóng, thanh điều hướng lam hồ đêm mang lockup Thôi Xao, tông bìa thứ bảy. Ice tham gia ở một bước: nhìn app thật ở cả hai theme. Phần dọn giao diện AP-1…AP-6 và ảnh website thuộc story 5.

## Requirements

**Token và cổng**

- **REQ-01 — 46 màu:** `tokens.json` shall mang đúng 46 màu mỗi theme, giá trị bằng frontmatter của Hồ thu DESIGN.md.
- **REQ-02 — Bảng đóng băng màu:** Bảng kỳ vọng màu của `check-tokens.mjs` shall mang 46 giá trị mỗi theme, chép độc lập từ Hồ thu DESIGN.md.
- **REQ-03 — Vai nền mới:** `check-tokens.mjs` shall xếp `surface-page`, `surface-nav`, `surface-nav-active` vào vai nền.
- **REQ-04 — Chữ trên nav:** `check-tokens.mjs` shall chỉ đo `on-nav` trên `surface-nav` và `surface-nav-active`.
- **REQ-05 — Chữ trên primary:** `check-tokens.mjs` shall chỉ đo `on-primary` trên `primary`.
- **REQ-06 — Cặp tương phản mới:** Danh sách cặp tương phản shall thêm 7 cặp trên `surface-page`, 2 cặp tông bìa 7 và 2 cặp `on-nav`.
- **REQ-07 — Cổng đạt:** WHEN `npm run check:tokens` chạy, cổng shall đạt mọi cặp chữ/nền từ 4,5:1 ở cả hai theme.
- **REQ-08 — Bo góc:** `tokens.json` và bảng kỳ vọng bo góc shall thêm `control` 8px và `panel` 10px, giữ các khoá cũ.
- **REQ-09 — Khoảng cách:** `tokens.json` và bảng kỳ vọng khoảng cách shall thêm `panel-gap` 14px, `nav-height` 42px, `lockup-height` 28px.
- **REQ-10 — Bóng panel:** `tokens.json` shall khai bóng `panel` ở cả hai theme đúng `shadows` của Hồ thu DESIGN.md.
- **REQ-11 — Tên bóng:** Kiểm F của `check-tokens.mjs` shall ghìm tập tên bóng `popover`, `panel` cho cả hai theme.
- **REQ-12 — Một cơ chế tách panel:** `check-tokens.mjs` shall đòi cả hai theme khai cùng cơ chế khe `panel-gap`, không đường kẻ.
- **REQ-13 — Mã màu cũ:** Không tệp nào dưới `src/` shall chứa mã hex cũ của một token đã đổi giá trị.

**Khung và vùng đọc**

- **REQ-14 — Panel nổi:** Workspace shall tách các panel bằng khe 14px lộ nền `background`, ở cả hai theme.
- **REQ-15 — Hình panel:** Mỗi panel của Workspace shall bo `panel` 10px và đổ bóng `panel`.
- **REQ-16 — Không kẻ giữa panel:** Workspace shall không vẽ đường kẻ giữa hai panel ở theme nào.
- **REQ-17 — Giấy ấm lưới Dịch:** Cột nguyên văn và cột bản dịch của lưới Dịch shall nằm trên nền `surface-page`.
- **REQ-18 — Giấy ấm Chế độ đọc:** Trang của Chế độ đọc shall nằm trên nền `surface-page`.
- **REQ-19 — Giấy ấm màn Duyệt:** Màn Duyệt bản dịch shall nằm trên nền `surface-page`.
- **REQ-20 — Khung lạnh:** Thư viện, panel Tra cứu, panel Đề xuất AI, lớp phủ quản lý, Cài đặt và thanh trạng thái shall giữ nền `surface` hoặc `background`.
- **REQ-21 — Khối lùi trong vùng đọc:** IF một khối lùi nằm trong vùng `surface-page`, THEN khối đó shall tách bằng đường kẻ trên, không bằng nền `surface-sunken`.

**Thanh điều hướng**

- **REQ-22 — Nền nav:** Thanh điều hướng shall mang nền `surface-nav`.
- **REQ-23 — Chữ tab:** Mọi tab của thanh điều hướng shall mang chữ `on-nav` không giảm opacity.
- **REQ-24 — Tab đang mở:** Tab đang mở shall mang nền `surface-nav-active` và chữ đậm 600.
- **REQ-25 — Lockup:** Thanh điều hướng shall hiện nguyên tệp `thoixao-lockup-dark.svg` cao 28px, bên trái các tab.
- **REQ-26 — Lockup trên macOS:** WHEN app chạy trên macOS, lockup shall đứng sau `traffic-light-inset` 91px.

**Tông bìa**

- **REQ-27 — Bảy tông bìa:** Thư viện shall chọn tông bìa theo `work_id` trong vòng bảy tông, gồm tông 7 lam hồ.

**Sổ nợ và nghiệm thu**

- **REQ-28 — Mục nợ Hồ thu:** Mục nợ Hồ thu trong `deferred-work.md` shall được nối dòng `→ 🟡` nêu phần còn lại và `Chủ: Story 5`.
- **REQ-29 — Ice nhìn app thật:** Người dựng shall đưa Ice xem app thật ở theme sáng và theme tối trước khi đặt story `done`.

## Invariants & Boundaries

- Binding invariants: `AD-34` (sàn khả năng tiếp cận là cấu trúc; token chỉ thêm qua bảng đóng băng hoặc sổ `deviations`), `AD-58` (thanh tiêu đề phủ webview, vùng kéo cửa sổ, ba nút cửa sổ macOS).
- Must not change: typography, lưới 7px, thước đọc, `head-height`, `status-height`, motion (Hồ thu DESIGN.md: "mọi thứ không nhắc tới ở đây giữ nguyên").
- Must not change: ba token `word-*` và sáu tông bìa cũ.
- Must not change: vùng kéo cửa sổ, phím tắt và thứ tự tab của thanh điều hướng.
- Must not change: kiểu "đang chọn", nút, nhóm phân đoạn, bảng quản lý, nhãn, thẻ Tác phẩm ngoài tông bìa. Đó là story 5.
- Must not change: ảnh trong `website/assets/screenshots/`. Chụp lại ở story 5.
- Must not change: vàng trăng chỉ ở họ TM và lockup (Hồ thu DESIGN.md §Do's and Don'ts).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01–REQ-12 | `npm run check:tokens` | Thoát 0; 46 màu mỗi theme; mọi cặp chữ ≥ 4,5 | Cổng |
| REQ-02 | Gỡ thật một giá trị mới khỏi bảng đóng băng | Cổng đỏ ở đúng token đó | Đối chứng đỏ |
| REQ-04, REQ-05 | Đọc danh sách cặp bị loại của cổng | `on-nav` chỉ trên hai nền nav; `on-primary` chỉ trên `primary` | Đọc + cổng |
| REQ-12 | Đặt cơ chế theme tối về `rule` | Cổng đỏ ở luật tách panel | Đối chứng đỏ |
| REQ-13 | `git grep` mã hex cũ của các token đã đổi dưới `src/` | 0 dòng | Lệnh |
| REQ-14–REQ-16 | Workspace mở một Chương, hai theme | Khe 14px, bo 10px, bóng; không đường kẻ giữa panel | Vitest đọc style tính toán + Ice |
| REQ-17–REQ-21 | Lưới Dịch, Chế độ đọc, màn Duyệt, Thư viện, Cài đặt | Vùng đọc `surface-page`; khung `surface`/`background` | Vitest hoặc e2e + Ice |
| REQ-22–REQ-26 | Thanh điều hướng, hai theme, macOS | Nền lam hồ đêm; lockup 28px sau 91px; tab đang mở đậm | Vitest + Ice |
| REQ-27 | Bảy `work_id` liên tiếp | Bảy tông khác nhau, có tông 7 | Vitest |
| REQ-28 | `grep` mục nợ Hồ thu | Dòng `→ 🟡` mới, `Chủ: Story 5`; `check:debt-owner` xanh | Cổng |

Verify: Ice mở app bản dev, đi qua Thư viện, Dịch, Đọc và một màn quản lý ở hai theme, thấy thanh điều hướng lam hồ đêm có lockup Thôi Xao, panel nổi trên nền lạnh, và trang văn bản giấy ấm.

## References

- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/DESIGN.md, frontmatter, §Colors, §Layout & Spacing, §Elevation & Depth, §Shapes, §Components (hàng Thanh điều hướng), §Việc của story thi công
- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/design-direction-ho-thu.md, §Open questions (màn Duyệt, tông bìa 7)
- design — _bmad-output/initiative-auratranslate/design-direction-ho-thu/.working/ho-thu-toan-app.html (bản xem trước năm màn; khe ở đây 12px, hợp đồng là 14px)
- design — _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md, §Elevation & Depth, §Shapes
- design — _bmad-output/initiative-auratranslate/branding/BRAND.md, §Logo
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, AD-34, AD-58

## Notes

- Decision: 2026-12-05 (Ice) — thi công Hồ thu chia hai story: story này (token, cổng, chỗ dùng token mới) rồi story 5 (dọn AP-1…AP-6, ảnh website).
- Decision: 2026-12-05 (Ice) — rủi ro medium: đổi giao diện toàn app, không đụng dữ liệu, cổng tương phản đỡ phần lớn.
- Decision: 2026-12-05 (Sofia, theo tài liệu) — DESIGN.md chung, BRAND.md và BI-5 đã mang Hồ thu ở commit 581d7064; story này không sửa tài liệu thiết kế.
- Decision: 2026-12-05 (Ice) — `nav-height` là token mới đứng cạnh `titlebar-height` (DESIGN.md chung khai cả hai, cùng 42px); story không xoá `titlebar-height`.
- Decision: 2026-12-05 (Ice) — bóng `panel` đi qua sổ `deviations` theo tiền lệ `shadows.*.popover`, vì DESIGN.md chung không có bảng bóng.

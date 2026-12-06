---
name: Thôi Xao — Hồ thu
description: Hướng thẩm mỹ Hồ thu cho toàn app — khung lạnh theo giấy/mực thương hiệu, giấy ấm ở vùng đọc, một màu nhấn lam hồ, vàng trăng cho gợi ý TM.
status: final
created: 2026-12-05
updated: 2026-12-05
extends: ../ux-auratranslate/DESIGN.md
colors:
  background: '#eef2f2'
  surface: '#fbfcfb'
  surface-page: '#fbf9f3'
  surface-sunken: '#f2f5f5'
  surface-accent: '#dcebf0'
  surface-tm: '#fbf1d8'
  on-surface: '#1a2730'
  on-surface-variant: '#56656e'
  outline: '#dde4e6'
  outline-faint: '#e9eeef'
  control-rule: '#74838b'
  ornament: '#a3afb5'
  draft: '#b3bcc0'
  primary: '#0f6a86'
  on-primary: '#fbfcfb'
  confirmed: '#4f6b3a'
  tm-rule: '#aa7b02'
  caret-rule: '#0a3140'
  tm-text: '#7b5d04'
  lookup-active: '#a8430c'
  error: '#8f2f22'
  diff-add-bg: '#e7f0e4'
  diff-add-ink: '#3f5b34'
  diff-del-bg: '#f7e6e3'
  diff-del-ink: '#8f2f22'
  word-page: '#ffffff'
  word-ink: '#1a1a1a'
  word-rule: '#767676'
  cover-1-from: '#3d4f52'
  cover-1-to: '#26312f'
  cover-2-from: '#5c4a3a'
  cover-2-to: '#3a2f26'
  cover-3-from: '#4a4658'
  cover-3-to: '#2e2c3a'
  cover-4-from: '#4e5a3c'
  cover-4-to: '#2f3725'
  cover-5-from: '#6b4339'
  cover-5-to: '#3f2823'
  cover-6-from: '#3a4c64'
  cover-6-to: '#232f3f'
  cover-7-from: '#0a3140'
  cover-7-to: '#061f29'
  on-cover: '#fbfaf6'
  surface-nav: '#0a3140'
  surface-nav-active: '#274a57'
  on-nav: '#e9f1f3'
colors-dark:
  background: '#0b1a20'
  surface: '#10232b'
  surface-page: '#22231f'
  surface-sunken: '#0a161b'
  surface-accent: '#163846'
  surface-tm: '#2c2716'
  on-surface: '#e3eaec'
  on-surface-variant: '#93a4ab'
  outline: '#1d3540'
  outline-faint: '#162b34'
  control-rule: '#6a858f'
  ornament: '#4a626c'
  draft: '#3e555e'
  primary: '#62bcd6'
  on-primary: '#0a161b'
  confirmed: '#9cb37a'
  tm-rule: '#a8801f'
  caret-rule: '#c4e2ee'
  tm-text: '#f3c867'
  lookup-active: '#fb923c'
  error: '#e5867a'
  diff-add-bg: '#2b3a2a'
  diff-add-ink: '#a9c99a'
  diff-del-bg: '#3e2824'
  diff-del-ink: '#e5867a'
  word-page: '#ffffff'
  word-ink: '#1a1a1a'
  word-rule: '#767676'
  cover-1-from: '#46595c'
  cover-1-to: '#2f3b3a'
  cover-2-from: '#66533f'
  cover-2-to: '#42362b'
  cover-3-from: '#534e63'
  cover-3-to: '#363343'
  cover-4-from: '#57643f'
  cover-4-to: '#37402b'
  cover-5-from: '#74493e'
  cover-5-to: '#48302a'
  cover-6-from: '#42566f'
  cover-6-to: '#2a3747'
  cover-7-from: '#0f6a86'
  cover-7-to: '#0a4a5e'
  on-cover: '#fbfaf6'
  surface-nav: '#07131a'
  surface-nav-active: '#252f35'
  on-nav: '#e3eaec'
rounded: # 🔵 2026-12-06 (Ice): một bo góc 4px; sm 2px, control 8px, panel 10px bỏ
  none: 0
  DEFAULT: 4px
  window: 9px
  full: 9999px
spacing:
  panel-gap: 14px
  nav-height: 42px
  lockup-height: 24px # 🔵 2026-12-06 (Ice): từ 28px, để chân chữ logo trùng baseline nhãn
shadows:
  light:
    panel: '0 1px 2px rgb(10 49 64 / 0.06), 0 8px 24px rgb(10 49 64 / 0.07)'
  dark:
    panel: '0 1px 2px rgb(0 0 0 / 0.30), 0 8px 24px rgb(0 0 0 / 0.25)'
components:
  nav-bar: { height: '{spacing.nav-height}', background: '{colors.surface-nav}', color: '{colors.on-nav}', active-background: '{colors.surface-nav-active}', mark: 'branding/logos/thoixao-lockup-dark.svg', mark-height: '{spacing.lockup-height}' }
  panel: { background: '{colors.surface}', radius: '{rounded.DEFAULT}', shadow: '{shadows.panel}', gap: '{spacing.panel-gap}' }
  reading-panel: { background: '{colors.surface-page}', radius: '{rounded.DEFAULT}', shadow: '{shadows.panel}' }
  selected: { background: '{colors.surface-accent}', color: '{colors.primary}', rule: '{colors.primary}' }
  button-primary: { background: '{colors.primary}', color: '{colors.on-primary}', radius: '{rounded.DEFAULT}' }
  button-quiet: { background: transparent, color: '{colors.on-surface-variant}', hover-background: '{colors.surface-sunken}', radius: '{rounded.DEFAULT}' }
  segmented: { track: '{colors.surface-sunken}', on-background: '{colors.surface}', on-color: '{colors.primary}', on-ring: '{colors.outline}' }
  tm-suggestion: { background: '{colors.surface-tm}', rule: '{colors.tm-rule}', color: '{colors.tm-text}' }
---

# DESIGN.md — Hồ thu

Hợp đồng hướng của lượt [design-direction-ho-thu.md](design-direction-ho-thu.md). Tài liệu này chỉ ghi **phần thay đổi** so với hệ chung [ux-auratranslate/DESIGN.md](../ux-auratranslate/DESIGN.md); mọi thứ không nhắc tới ở đây (typography, giãn dòng 1,66, lưới 7px, thước đọc, motion, hệ điều khiển) giữ nguyên. Ice chọn Hồ thu và giấy ấm vùng đọc ngày 2026-12-05. Xem trước: [ho-thu-toan-app.html](.working/ho-thu-toan-app.html).

## Brand & Style

Bàn viết bên hồ thu: khung app mát và trong như sương hồ, trang văn bản là giấy ấm. Tính cách theo [BRAND.md §Tính cách](../branding/BRAND.md#tính-cách): kỹ lưỡng, trong, mát; không lạnh, không đục. Nguyên tắc "màu là thông tin, chỉ có một màu nhấn" giữ nguyên: lam hồ là màu nhấn duy nhất; vàng trăng chỉ nói "gợi ý từ bộ nhớ dịch, chưa ai xác nhận".

Hai điểm đổi so với hệ chung:

- **Chiều sâu bằng bóng mềm.** Panel, thẻ và tấm quản lý nổi trên nền bằng `{shadows.panel}`, bo `{rounded.panel}` (🔵 2026-12-06 (Ice): `{rounded.DEFAULT}` 4px); bên trong panel vẫn là đường kẻ mảnh và vạch dọc.
- **Khung thương hiệu.** Thanh điều hướng lam hồ đêm mang lockup Thôi Xao.

## Colors

### Hai nhiệt độ bề mặt

| Vùng | Token nền | Nhiệt độ | Dùng cho |
|---|---|---|---|
| Khung | `background`, `surface`, `surface-sunken` | lạnh, theo giấy/mực thương hiệu | thanh điều hướng, Thư viện, panel Tra cứu/Đề xuất AI, màn quản lý, Cài đặt, thanh trạng thái |
| Vùng đọc | `surface-page` (mới) | ấm, giấy ngà | lưới Dịch (cột nguyên văn và bản dịch), trang Chế độ đọc, màn Duyệt bản dịch |

Mực chữ (`on-surface`, `on-surface-variant`) là **một bộ cho cả hai vùng**, theo mực thương hiệu `#1a2730`; chỉ giấy đổi nhiệt độ. Đường kẻ trong vùng đọc dùng cùng `outline`. Khối lùi trong vùng đọc (thẻ "Điểm dừng của lượt đọc") là đường kẻ trên, không phải nền `surface-sunken` lạnh.

### Bảng token — 46 mỗi theme (40 → 46)

Chỉ liệt kê token đổi hoặc mới; sáu tông bìa cũ, `diff-*`, `word-*` giữ nguyên. Giá trị đầy đủ ở frontmatter.

| Token | Sáng | Tối |
|---|---|---|
| `background` | `#f4f1ea` → `#eef2f2` | `#201e1b` → `#0b1a20` |
| `surface` | `#fbfaf6` → `#fbfcfb` | `#26241f` → `#10232b` |
| `surface-page` | mới `#fbf9f3` | mới `#22231f` |
| `surface-sunken` | `#f0ece1` → `#f2f5f5` | `#1b1a17` → `#0a161b` |
| `surface-accent` | `#e4eef2` → `#dcebf0` | `#22363f` → `#163846` |
| `surface-tm` | `#faf6ee` → `#fbf1d8` | `#302b21` → `#2c2716` |
| `on-surface` | `#2b2723` → `#1a2730` | `#e8e3d8` → `#e3eaec` |
| `on-surface-variant` | `#6b6459` → `#56656e` | `#a29a8c` → `#93a4ab` |
| `outline` | `#e2dccf` → `#dde4e6` | `#3b382f` → `#1d3540` |
| `outline-faint` | `#efeade` → `#e9eeef` | `#302d26` → `#162b34` |
| `control-rule` | `#8a8276` → `#74838b` | `#807868` → `#6a858f` |
| `ornament` | `#a9a196` → `#a3afb5` | `#6a6459` → `#4a626c` |
| `draft` | `#b9b3aa` → `#b3bcc0` | `#575249` → `#3e555e` |
| `primary` | `#0f6a86` | `#62bcd6` |
| `on-primary` | `#fbfaf6` → `#fbfcfb` | `#1b1a17` → `#0a161b` |
| `confirmed` | `#5a6b3f` → `#4f6b3a` | `#9cb37a` |
| `tm-rule` | `#a38347` → `#aa7b02` | `#92763f` → `#a8801f` 🔵 2026-12-05 (Ice): từ `#b8891f`, vì `check:commands` đòi vạch `confirmed`/`tm-rule` cách nhau ≥ 1,5:1 mà `#b8891f` chỉ đạt 1,38; `#a8801f` đạt 1,58, ≥ 3,42 trên sáu nền tối |
| `caret-rule` | `#0b4d62` → `#0a3140` | `#c4e2ee` |
| `tm-text` | `#7a5d25` → `#7b5d04` | `#d3b276` → `#f3c867` |
| `lookup-active` | `#a8430c` | `#fb923c` |
| `error` | `#8f2f22` | `#e5867a` |
| `cover-7-from` | mới `#0a3140` | mới `#0f6a86` |
| `cover-7-to` | mới `#061f29` | mới `#0a4a5e` |
| `on-cover` | `#fbfaf6` | `#fbfaf6` |
| `surface-nav` | mới `#0a3140` (lam hồ đêm) | mới `#07131a` |
| `surface-nav-active` | mới `#274a57` | mới `#252f35` |
| `on-nav` | mới `#e9f1f3` | mới `#e3eaec` |

Ghi chú:

- `surface-page` sáng `#fbf9f3` gần như giữ giấy ngà cũ (`#fbfaf6`); tối `#22231f` là giấy ấm đêm.
- Họ TM theo [mau-thuong-hieu-trong-app.md §A](../branding/mau-thuong-hieu-trong-app.md#a-vàng-trăng-cho-gợi-ý-tm-khuyên-dùng); `surface-tm` sáng chọn `#fbf1d8` (thay `#fdf1d6` của bản nghiên cứu) cho hợp nền lạnh. Tối `tm-text` = vàng trăng, `tm-rule` = vàng trăng đậm. 🔵 2026-12-05 (Ice): `tm-rule` tối nay `#a8801f`, trầm hơn vàng trăng đậm một bậc để tách khỏi vạch `confirmed`.
- `caret-rule` sáng = lam hồ đêm `#0a3140`, cùng giá trị với `surface-nav` nhưng là hai vai riêng (nét / nền). `on-cover` giữ `#fbfaf6`.
- Tông bìa 7 "lam hồ" vào vòng chọn theo `work_id` cùng sáu tông kia. Không dành riêng cho loại Tác phẩm nào.

### Tương phản — đã đo

Đo WCAG 2.x bằng công thức của `check-tokens.mjs` trên giá trị frontmatter (script tạm, chưa chạy cổng thật vì `tokens.json` chưa đổi).

| Phép đo | Sáng | Tối |
|---|---|---|
| 46 cặp của cổng hiện tại | 46/46 ≥ 4,5 | 46/46 ≥ 4,5 |
| Thấp nhất (trừ `word-*` không đổi, 4,54) | 4,91 `confirmed`/`surface-accent` (hiện 4,93) | 4,75 `error`/`surface-accent` (hiện 4,52 ở cặp khác) |
| 7 cặp chữ mới trên `surface-page` | 5,70–14,49 | 6,04–12,98 |
| 2 cặp `on-cover` trên tông bìa 7 | 13,17 / 16,27 | 5,87 / 9,33 |
| `on-nav` trên `surface-nav` / `-active` | 12,02 / 8,32 | 15,44 / 11,22 |
| Lockup trên `surface-nav`: chữ / nhà lam hồ sáng / trăng | 11,83 / 6,34 / 8,69 | 16,16 / 8,67 / 11,88 |
| `control-rule` trên sáu nền (WCAG 1.4.11 ≥ 3) | 3,20–3,81 | 3,18–4,69 |
| `tm-rule` trên sáu nền | 3,10–3,68 | 3,42–5,05 (🔵 2026-12-05, `#a8801f`; trước 3,93–5,80) |
| `primary` làm vạch tiêu điểm | 5,02–5,96 | 5,74–8,47 |

`ornament` (2,0–2,8), `draft` (1,6–2,3) và `outline` (1,0–1,4) dưới 3 như hiện tại: là nét trang trí/trạng thái đi kèm chữ hoặc vị trí, không mang nghĩa một mình.

## Layout & Spacing

- Panel cách nhau và cách mép cửa sổ `{spacing.panel-gap}` 14px (bội của 7). Bản xem trước dùng 12px; hợp đồng là 14px.
- Thanh điều hướng cao `{spacing.nav-height}` 42px, bằng `titlebar-height` hiện tại. Trên macOS lockup đứng sau `traffic-light-inset` 91px.
- Không đổi lưới 7px, thước đọc, `head-height`, `status-height`.

## Elevation & Depth

🔵 Thay §Phân tách panel đảo ngược giữa hai theme: **cả hai theme tách panel bằng khe `panel-gap` cộng bóng `panel`.** Lý do cũ (đường kẻ `outline` ấm vô hình trên nền tối nâu) không còn đứng: Hồ thu không dùng đường kẻ giữa panel ở theme nào; khe 14px để lộ `background` lạnh tách được panel ở cả hai, bóng chỉ thêm độ nổi.

Bóng chỉ cho panel, thẻ, tấm quản lý và lớp nổi (`popover` giữ nguyên). Trong panel không bóng, không lồng thẻ.

## Shapes

🔵 Thay câu "bo góc gần như không có": panel/thẻ/tấm `{rounded.panel}` 10px, nút/ô nhập/nhóm phân đoạn `{rounded.control}` 8px, chip và vạch vẫn `sm` 2px, cửa sổ 9px. Vạch dọc vẫn là hình chủ đạo **bên trong** panel (vạch lề trạng thái câu, vạch TM, vạch hàng đang chọn).

🔵 2026-12-06 (Ice): một bo góc duy nhất `{rounded.DEFAULT}` 4px cho mọi thứ, gồm panel, lớp phủ, popup, thẻ, nút, ô nhập, menu, tab, chip, vạch và các hình viên thuốc; chỉ hình tròn thật (radio, công tắc, thanh cuộn) giữ `full`, ô trong nhóm phân đoạn bo 4 − 2 = 2px để lồng vào rãnh; `sm`, `md`, `control`, `panel` bỏ khỏi `tokens.json`.

## Components

| Thành phần | Quy cách |
|---|---|
| **Thanh điều hướng** | Nền `surface-nav`, chữ `on-nav` (cả tab chưa mở; không làm mờ bằng opacity). Trái: lockup tối [thoixao-lockup-dark.svg](../branding/logos/thoixao-lockup-dark.svg) cao 28px (🔵 2026-12-06 (Ice): 24px, cỡ tối thiểu của BRAND.md, để chân chữ logo trùng baseline nhãn tab/nút mà vẫn giữ khoảng trống 9,0/61,8 phía trên trong thanh 42px; đo trên app: nhãn ở giữa thanh có baseline 24,5, lockup 28px cần baseline ≥ 32), dùng nguyên tệp, không dựng lại chữ; khoảng trống quanh ≥ 9,0/61,8 cạnh dấu ([BRAND.md §Logo](../branding/BRAND.md#logo)). Giữa: tab Thư viện · Dịch · Đọc, tab đang mở nền `surface-nav-active`, chữ đậm 600. Phải: Công cụ |
| **Đang chọn** (AP-1) | 🔵 2026-12-05 (Story 5): một ngôn ngữ cho tab trong panel, chip lọc, nút và nút icon `aria-pressed`/`aria-expanded`, hàng bảng: nền `surface-accent`, chữ `primary`, không nền mực, không gạch chân. Hàng bảng có thêm vạch trái 2px `primary` (viền trái của hàng, không bóng) và mất vạch trạng thái `confirmed`/`draft` của chính nó. Thẻ Thư viện: viền ngoài 2px `primary`, rê chuột không đổi viền. Nhấn tạm thời là nền `surface-sunken`. Ô tích, nút radio, công tắc bật: nền `primary`, dấu tick/chấm/núm `on-primary` |
| **Nút** | 🔵 2026-12-05 (Story 5): bo `{rounded.control}` 8px (🔵 2026-12-06 (Ice): `{rounded.DEFAULT}` 4px). Chính: nền `primary`, chữ `on-primary`; rê chuột và nhấn giữ nền `primary` và hiện vòng trong 1px `on-primary` (outline lùi vào 2px, vì cổng `check:tokens` cấm box-shadow ngoài token). Phụ = Chìm: không nền, không viền, chữ `on-surface-variant`, rê chuột nền `surface-sunken`; `ui-btn--quiet` chỉ còn là bí danh của Phụ. Nguy hiểm giữ viền `error`. Khoá: nền `surface-sunken`, không viền (không còn nét đứt; riêng ô nhập, ô tích, công tắc khoá giữ viền đứt). Tiêu điểm bàn phím: vòng 2px `primary` cách 1px. Không nút nền mực đen. Nút Duyệt, nút đổi bố cục, Công cụ khi khoá trên thanh điều hướng thì ẩn (`display: none`), không vẽ dáng khoá |
| **Nhóm phân đoạn** | 🔵 2026-12-05 (Story 5): rãnh `surface-sunken` đệm 2px, không viền ngoài, không vạch ngăn giữa ô; ô đang chọn nền `surface` + viền 1px `outline`, chữ `primary`. Ô chưa chọn bấm được chữ `on-surface`; ô khoá chữ `on-surface-variant`, không phản hồi rê chuột. Nhóm phân đoạn trên thanh điều hướng giữ dáng của thanh |
| **Bảng quản lý** | 🔵 2026-12-05 (Story 5): tấm `surface` nổi; hàng kẻ `outline`; Sửa/Xoá là hai nút icon 15px (`edit`, `delete`, `aria-label` và `title`, `tabindex="-1"`) chỉ hiện ở hàng đang chọn hoặc rê chuột (ẩn bằng `visibility` để cột không nhảy); Enter vẫn sửa, Backspace/Delete vẫn xoá hai bước, nhấp đúp vẫn sửa. Thao tác khác (Đẩy lên Toàn cục, Chuyển lên/xuống, Tắt/Bật ở Tác phẩm này, Xuất/Nhập, CSV/TMX) nằm ở thanh dưới bảng, dáng Phụ. Tab vào bảng không vẽ viền quanh cả bảng (hàng đang chọn đã mang vạch trái). Nhãn trên hàng là chữ, không viền, không nét đứt. Vỏ lớp phủ chung: bo 10px, bóng `panel`, chân `surface-sunken` |
| **Thẻ Tác phẩm** | Bìa tông 1–7, tên serif; "Tiếp tục dịch" và ⋯ chỉ hiện khi chọn/rê; thanh tiến độ 4px `primary`; 🔵 2026-12-05 (Story 5): trạng thái là chữ đậm không nền (`primary` đang dịch, `confirmed` đã xong, `on-surface-variant` tạm dừng và chưa bắt đầu), không nhãn đóng khung; thẻ đang chọn viền ngoài 2px `primary` |
| **Ô nhập · chip** | 🔵 2026-12-06 (Ice): ô nhập, ô nhiều dòng và ô chọn không viền, bo đủ 8px, nền `surface-sunken` (trên `background` và `surface-sunken` thì nền `surface`), tương phản nền 1,07–1,13:1 vì Ice hạ sàn 3:1 của ô; chip chưa chọn không nền, không viền, chữ `on-surface-variant`, rê chuột nền `surface-sunken`. Ô khoá giữ viền nét đứt |
| **Gợi ý TM** | Nền `surface-tm`, vạch trái 2px `tm-rule`, chữ `tm-text` |
| **Chế độ đọc** | Trang `surface-page`; thanh công cụ và thanh tiến độ `surface`; không nút nền mực đen |

## Do's and Don'ts

Là danh sách cấm AP-1…AP-8 của [design-direction-ho-thu.md §Taste dials](design-direction-ho-thu.md#taste-dials-and-anti-patterns). Thêm:

- **Làm:** lấy logo từ `branding/logos/`, đúng dạng (lockup tối trên nền lam hồ đêm).
- **Không:** đặt `surface-sunken` lạnh vào trong vùng `surface-page`; dùng vàng trăng ngoài họ TM và logo.

## Việc của story thi công

Hợp đồng này đổi những chỗ mà cổng đang đóng băng; story thi công phải đổi cùng lúc, không miễn trừ:

- `src/tokens/tokens.json`: 46 màu mỗi theme, `shadows.panel`, `rounded.control`/`rounded.panel` (🔵 2026-12-06: gộp vào `rounded.DEFAULT` 4px), `panelSeparator` (một cơ chế cho cả hai theme).
- `scripts/check-tokens.mjs`: `EXPECTED_COLORS_LIGHT`/`_DARK`, `EXPECTED_COUNTS.colorsPerTheme` 40 → 46, `EXPECTED_ROLES.surface` thêm `surface-page`, `surface-nav`, `surface-nav-active`; `on-nav` là chữ chỉ đứng trên hai nền nav, `on-primary` chỉ đứng trên `primary` (cặp loại trừ mới trong `EXPECTED_EXCLUDED` theo đúng mệnh đề đó); `EXPECTED_ROUNDED`, tên bóng của Kiểm F, luật "hai theme hai cơ chế" của `panelSeparator`; `contrast.pairs` thêm 7 cặp `surface-page`, 2 cặp tông bìa 7, 2 cặp `on-nav`. Thanh điều hướng mới cần `rounded`/chiều cao trong `EXPECTED_SPACING` (`nav-height`, `lockup-height`, `panel-gap`).
- Tài liệu: DESIGN.md chung (§Colors, §Elevation, §Shapes — sửa bằng 🔵), [BRAND.md §Màu](../branding/BRAND.md#màu--hồ-thu) câu "Vàng trăng chỉ dùng cho thương hiệu", quyết định BI-5.
- Ảnh website (`website/assets/screenshots/`) chụp lại.

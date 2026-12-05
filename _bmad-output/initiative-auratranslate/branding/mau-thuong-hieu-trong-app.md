# Đưa bảng màu Thôi Xao vào app — nghiên cứu, 2026-12-05

Ice chọn đưa vàng trăng vào giao diện app và muốn xem cả bảng màu thương hiệu dùng được tới đâu. Việc này đổi [BI-5](brand-identity-ten-moi.md#color-and-typography-system) và câu "Vàng trăng chỉ dùng cho thương hiệu" ở [BRAND.md §Màu](BRAND.md#màu--hồ-thu), nên cần Ice chọn phương án trước khi Sally sửa DESIGN.md. Xem trước: [`.working/mau-thuong-hieu-trong-app.html`](.working/mau-thuong-hieu-trong-app.html).

## Ràng buộc đang có

- DESIGN.md §Brand & Style: "màu là thông tin, không phải trang trí… chỉ có một màu nhấn". Vàng vào app phải mang một nghĩa có thật.
- DESIGN.md §Colors: nền là giấy ngà, không trắng tinh; chữ mực nâu đen, không đen tuyền.
- Cổng tương phản: mọi token chữ đạt 4,5:1 trên năm nền (`background`, `surface`, `surface-sunken`, `surface-accent`, `surface-tm`), 46 cặp mỗi theme. Nét không bị cổng chặn, nhưng DESIGN.md ghi số đo 3:1 (WCAG 1.4.11) làm bằng chứng.

## Phát hiện

Đo OKLCH (L độ sáng, C độ đậm, H sắc độ):

| Màu | Mã | L | C | H |
|---|---|---|---|---|
| Vàng trăng | `#f3c867` | 0,851 | 0,125 | 85,6 |
| Vàng trăng đậm | `#b8891f` | 0,659 | 0,127 | 82,1 |
| `tm-rule` sáng / tối | `#a38347` / `#92763f` | 0,627 / 0,581 | 0,088 / 0,081 | 81,7 / 82,8 |
| `tm-text` sáng / tối | `#7a5d25` / `#d3b276` | 0,497 / 0,779 | 0,082 / 0,087 | 81,2 / 81,8 |
| `surface` sáng / tối | `#fbfaf6` / `#26241f` | 0,985 / 0,261 | 0,005 / 0,010 | 95,1 / 88,8 |
| Giấy (thương hiệu) | `#fafbfa` | 0,987 | 0,002 | 145,6 |
| Mực (thương hiệu) | `#1a2730` | 0,265 | 0,025 | 239,1 |

1. Họ gợi ý Translation Memory của app đã cùng sắc độ với vàng trăng (lệch 0–4°), chỉ nhạt hơn (C 0,08 so với 0,125). App đã có "vàng", và vàng đó đang nói "gợi ý TM, chưa ai xác nhận".
2. Vì vậy mọi vai vàng mới ngoài TM sẽ trùng sắc với TM: hai nghĩa, một màu. Đó là thứ §Brand & Style cấm.
3. Vàng trăng gốc không dùng được trên nền sáng (1,34–1,52:1 trên năm nền); trên nền tối đạt 7,96–11,0:1. Vàng trăng đậm trên nền sáng chỉ 2,68–3,03:1, chưa đủ cho chữ và hụt 3:1 ở hai nền.
4. Giấy và mực của app ấm (H 67–95, cùng phía vàng trăng); giấy và mực của thương hiệu lạnh (giấy gần trắng tinh, mực ngả lam). Hai bộ nền này khác nhau về chủ ý, không phải lệch.
5. App chưa hiện logo ở đâu.

## Phương án

### A. Vàng trăng cho gợi ý TM (khuyên dùng)

Đẩy ba token TM về sắc và độ đậm của trăng. Không thêm màu nhấn, không thêm nghĩa; vàng xuất hiện đúng nơi nó đã có. Hình ảnh khớp: ánh trăng là ánh sáng phản chiếu, gợi ý TM là bản dịch phản chiếu từ quá khứ.

| Token | Sáng: hiện tại → mới | Tối: hiện tại → mới |
|---|---|---|
| `surface-tm` | `#faf6ee` → `#fdf1d6` | `#302b21` → `#382e17` |
| `tm-text` | `#7a5d25` → `#7b5d04` | `#d3b276` → `#f3c867` (vàng trăng) |
| `tm-rule` | `#a38347` → `#aa7b02` | `#92763f` → `#b8891f` (vàng trăng đậm) |

Đo: 46/46 cặp mỗi theme đạt, cặp thấp nhất không đổi (sáng 4,54 `word-rule`/`word-page`, tối 4,52 `on-surface-variant`/`surface-accent`). `tm-text` trên `surface-tm`: sáng 5,70 → 5,49, tối 6,96 → 8,44. Vạch `tm-rule` trên năm nền: sáng 3,21–3,63 (hiện tại 3,41 trên `surface`), tối 4,22–5,50. Sáng không dùng nguyên vàng trăng đậm cho vạch vì chỉ 2,68 trên `surface-sunken`.

Tầm ảnh hưởng: chỉ giá trị, 56 chỗ dùng (`tm-rule` 19, `tm-text` 25, `surface-tm` 12), không chạm component.

### B. Vàng trăng là màu nhấn thứ hai, cho một vai mới

Ví dụ: cụm đang tra (`lookup-active`, nay cam `#a8430c`/`#fb923c`), chấm đánh dấu, điểm nhấn nhỏ. Giá trị đạt AA ở sắc trăng: chữ sáng `#886602` (4,51), chữ tối `#c09526` trở lên, nét sáng `#ab8204` (3,00). Các giá trị này gần như trùng `tm-text`/`tm-rule` của A và của hiện tại, nên vai mới sẽ đọc như gợi ý TM. Muốn B, TM phải dời sang sắc khác và §Brand & Style phải bỏ câu "một màu nhấn". Không khuyên.

### C. Nền giấy và mực theo thương hiệu

Đổi `background`/`surface`/`on-surface`… sang giấy lạnh `#fafbfa` và mực `#1a2730`, theme tối sang họ lam hồ đêm `#0a3140`. Giấy thương hiệu gần như trắng tinh (C 0,002), trái lý do đọc lâu của §Colors. Phạm vi: 39 token × 2 theme, 46 cặp, sáu tông bìa, bóng. Chưa đo trọn; nếu muốn thì là một nghiên cứu riêng. Không khuyên bây giờ.

### D. Dấu thương hiệu và tông bìa lam hồ

- Dấu tự do (lam hồ + trăng) ở một chỗ cố định của khung app, ví dụ thanh trên Thư viện, và trong mục Giới thiệu. Trăng đi vào app qua logo, đúng [BRAND.md §Hai dạng dấu](BRAND.md#logo).
- Tông bìa 7 "lam hồ": sáng `#0a3140` (chữ bìa 13,17:1), tối `#0f6a86` (5,87:1), cả hai đúng mã thương hiệu. Thêm 1 cặp `on-cover` mỗi theme.

Đi cùng A hoặc đứng riêng.

## Ice cần chọn

1. A, B hay không đưa vàng vào token (chỉ D).
2. Có làm D không; nếu có, dấu đặt ở đâu (thanh trên Thư viện, Giới thiệu, màn trống).
3. C: bỏ, hay mở nghiên cứu riêng.

Sau khi chọn: Sally sửa DESIGN.md §Colors và BRAND.md §Màu, ghi lại BI-5; sau đó một story thi công đổi `tokens.json`, bảng đóng băng của `check-tokens.mjs` và ảnh website.

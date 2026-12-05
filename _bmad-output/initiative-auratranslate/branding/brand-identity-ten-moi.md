---
title: "Nhận diện thương hiệu — tên mới cho AuraTranslate"
template: brand-identity
version: 1.0.0
status: final
created: 2026-12-04
updated: 2026-12-05
companions: [BRAND.md]
decided_by: Ice
sources:
  - _bmad-output/initiative-auratranslate/brainstorm-ten-moi-cho-app/ideas.md
  - _bmad-output/initiative-auratranslate/prd-auratranslate/prd-auratranslate.md
  - _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md
---

# Nhận diện thương hiệu — tên mới cho AuraTranslate

## Table of Contents

- [Brand essence and positioning](#brand-essence-and-positioning) — tên, lời hứa, khẩu hiệu, câu chuyện
- [Comp and aesthetic direction](#comp-and-aesthetic-direction) — các hướng đã thử và lý do loại
- [Logo and mark system](#logo-and-mark-system) — nhà mái loe, trăng liềm, cá âm dương, dựng trên thang φ
- [Color and typography system](#color-and-typography-system) — bảng Hồ thu, áp cho cả app
- [Voice and imagery](#voice-and-imagery) — bốn cặp giọng
- [Brand applications and BMad reuse](#brand-applications-and-bmad-reuse) — chỗ phải đổi khi thi công
- [Open questions](#open-questions)

## Brand essence and positioning

- **BI-1 — Tên:** **Thôi Xao** (推敲), Ice chốt 2026-12-04 từ năm tên rút gọn của [buổi brainstorm](../brainstorm-ten-moi-cho-app/ideas.md). Dạng ASCII là `thoixao`.
- **BI-2 — Lời hứa:** giữ câu định vị của [PRD §1](../prd-auratranslate/prd-auratranslate.md#1-bối-cảnh--tầm-nhìn).
- **BI-9 — Câu chuyện thương hiệu:** giai thoại thôi xao của Giả Đảo và Hàn Dũ, cùng bài *Đề Lý Ngưng u cư*, kể như **giai thoại**, không như sử, vì niên đại không khớp. Ice đưa nội dung 2026-12-04; Sally đối chiếu và sửa chữ Hán sang phồn thể. Toàn văn ở [BRAND.md §Câu chuyện thương hiệu](BRAND.md#câu-chuyện-thương-hiệu).
- **BI-3 — Khẩu hiệu:** *Điểm nhãn — AI vẽ thân rồng, bạn điểm mắt.* [ASSUMPTION: Sally chọn, chưa hỏi Ice.]

## Comp and aesthetic direction

Hướng thẩm mỹ kế thừa "bàn viết, không phải bảng điều khiển" của [DESIGN.md §Brand & Style](../ux-auratranslate/DESIGN.md#brand--style). Sau đây là các hướng Ice đã xem và lý do loại, bản phác nằm ở `.working/`:

- Nét chấm đứng một mình: đơn điệu.
- Mái cong vểnh: nhìn như sừng.
- Cửa vòm: dễ giống bia.
- Cặp cá trên hai cánh: thành biểu tượng thái cực.
- Cá có mắt: dễ đọc thành dấu "?".

## Logo and mark system

- **BI-4 — Dấu:** biến thể **B-b ii** của hướng *Nguyệt hạ môn*: nhà mái loe, trăng liềm, hai cánh cửa khép có khe hở. Nét chấm thành **một con cá âm dương không mắt, R 5,6, xoay 135°**. Toàn bộ dựng từ đường tròn và khối trên thang φ. Ice chốt 2026-12-04.
- **BI-6 — Lockup (a):** baseline của chữ trùng chân nhà, chữ hoa cao bằng cửa (23,6), khe 9,0. Ice chọn 2026-12-04.
- **BI-7 — Hai dạng dấu:** icon có khung cho app, favicon và avatar; dấu tự do cho lockup, tài liệu và website.
- Mười tệp trong [`logos/`](logos/), cùng quy cách dựng hình và luật cấm, nằm ở [BRAND.md §Logo](BRAND.md#logo).

## Color and typography system

- **BI-5 — Bảng Hồ thu, áp cho cả app:** lam hồ `#0f6a86`, lam hồ sáng `#62bcd6`, vàng trăng `#f3c867` (riêng thương hiệu). Ice chốt 2026-12-04, và chọn đổi luôn màu nhấn của app.
  🔵 2026-12-05 (Ice): vàng trăng không còn riêng thương hiệu — nó là màu của gợi ý bộ nhớ dịch trong app. Cả bảng Hồ thu (giấy, mực, lam hồ đêm) áp cho khung app theo [hướng Hồ thu](../design-direction-ho-thu/design-direction-ho-thu.md); vùng đọc giữ giấy ấm.
- [DESIGN.md](../ux-auratranslate/DESIGN.md#colors) đã cập nhật ba token, mỗi token ở cả hai theme: `primary`, `surface-accent`, `caret-rule`.
- Đo với danh sách vai trong `scripts/check-tokens.mjs`: 36 cặp chữ/nền mỗi theme vẫn đạt AA. Cặp thấp nhất không đổi: sáng 4,93, tối 4,52.
- Font không đổi.

## Voice and imagery

Bốn cặp giọng (khẽ / thẳng / nghề / người dịch quyết) và luật hình ảnh nằm ở [BRAND.md §Giọng nói](BRAND.md#giọng-nói-trong-giao-diện) và [§Hình ảnh](BRAND.md#hình-ảnh).

## Brand applications and BMad reuse

- **BI-8 — Chỉ đổi tên hiển thị:** `identifier` `com.auratranslate.desktop` giữ nguyên, vì nó quyết định thư mục dữ liệu và tên dịch vụ keychain.
- **Chỗ phải đổi khi thi công.** Mã chưa đổi; đo ngày 2026-12-04:
  - **Màu:** `src/tokens/tokens.json` (ba token × hai theme); bảng chép trong `scripts/check-tokens.mjs`; chú thích ở `src/panels/GridBlock.vue`; favicon trong `website/index.html`.
  - **Tên:** `productName` và `title` trong `tauri.conf.json`; `src-tauri/icons/` (dựng từ `thoixao-icon.svg`); README; `website/`; repo.
- `modules.core-tools.design_system` vẫn trỏ vào [DESIGN.md sản phẩm](../ux-auratranslate/DESIGN.md); giữ nguyên.

## Open questions

- **Kiểm nhãn hiệu** "Thôi Xao" và 推敲: đã có một app iOS/Mac tiếng Trung tên 推敲. Chủ: Ice.
- **Story thi công đổi màu và đổi tên** (các chỗ ở BI-8): Chủ: Sofia tạo story.
- **Đổi `identifier`** hay giữ: Chủ: Winston (AD mới) nếu Ice muốn đổi.
- **Khẩu hiệu** BI-3: Chủ: Ice duyệt.
- **Người dịch bản thơ** *Sống nhàn ít hàng xóm…* (được ghi là Khương Hữu Dụng): chưa đối chiếu được bản in; không in tên người dịch cho tới khi xác minh. Chủ: Ice.

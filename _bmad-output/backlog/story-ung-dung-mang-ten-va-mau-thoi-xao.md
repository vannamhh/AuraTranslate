---
id: 3
type: story
title: "Ứng dụng mang tên, màu và icon Thôi Xao"
parent: none
covers: []
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/branding/BRAND.md
  - _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md
  - _bmad-output/initiative-auratranslate/branding/logos/thoixao-icon.svg
after: []
refined: true
hitl: true
risk: high
---

# Ứng dụng mang tên, màu và icon Thôi Xao

## Description

Tài liệu thiết kế đã đổi sang thương hiệu Thôi Xao (commit 0ba16d89), nhưng app, bản cài, README và website vẫn dùng tên AuraTranslate và nhóm màu xanh mực cũ. Khi story này xong, người dùng thấy tên Thôi Xao, lam Hồ thu và icon ngôi nhà dưới trăng ở mọi chỗ hiển thị, còn dữ liệu, khoá API và bản cài Windows cũ vẫn nối tiếp như trước. Ice tham gia ở hai bước: xem `Thôi Xao` hiển thị trên macOS và Windows, và nhìn icon cùng tên trong app thật.

## Requirements

**Màu**

- **REQ-01 — Token màu:** `tokens.json` shall mang cho `primary`, `surface-accent` và `caret-rule`, ở cả hai theme, đúng giá trị của DESIGN.md §Bảng token màu.
- **REQ-02 — Bảng đóng băng:** Bảng kỳ vọng đóng băng của `check-tokens.mjs` shall mang đúng sáu giá trị đó, chép độc lập từ DESIGN.md.
- **REQ-03 — Mục lệch cũ:** `tokens.json` shall không còn mục `deviations` cho `colors.dark.surface-accent`, vì giá trị mới của DESIGN.md đã đạt mọi cặp AA.
- **REQ-04 — Cổng tương phản:** WHEN `npm run check:tokens` chạy, cổng shall đạt với mọi cặp chữ/nền ở cả hai theme từ 4,5:1 trở lên.
- **REQ-05 — Không còn mã màu cũ:** Không tệp nào dưới `src/` hay `website/` shall chứa một trong sáu mã `#2f5d63`, `#7fb3ba`, `#e6eeee`, `#2c3a3b`, `#25484d`, `#c7dee1`.

**Tên**

- **REQ-06 — Kiểm hiển thị tên có dấu:** Trước khi chốt `productName`, người dựng shall báo Ice cách `Thôi Xao` hiện ở tên `.app`, `.dmg`, `.msi`, thư mục cài, Dock và menu Start.
- **REQ-07 — productName có dấu:** WHEN REQ-06 không thấy lỗi hiển thị trên macOS và Windows, `tauri.conf.json` shall mang `productName` `Thôi Xao`.
- **REQ-07b — productName không dấu:** IF REQ-06 thấy `Thôi Xao` hiện sai trên macOS hoặc Windows, THEN `tauri.conf.json` shall mang `productName` `Thoi Xao`.
- **REQ-08 — Tiêu đề cửa sổ:** Cửa sổ chính shall mang tiêu đề `Thôi Xao`.
- **REQ-09 — Ghim mã nâng cấp MSI:** `tauri.conf.json` shall ghim `upgradeCode` của WiX bằng UUID mà Tauri sinh từ `AuraTranslate.exe.app.x64` cho bản 1.3.0.
- **REQ-10 — Nâng cấp trên Windows:** WHEN người dùng cài MSI mới lên máy có bản 1.3.0, bộ cài shall để lại đúng một mục trong danh sách ứng dụng.
- **REQ-11 — Chữ trong app:** App shall hiện `Thôi Xao` ở mọi chuỗi `vi.json` và ở hộp thoại không khởi động được, nơi trước đây hiện `AuraTranslate`.
- **REQ-12 — TMX xuất ra:** WHEN TM xuất tệp TMX, phần đầu tệp shall mang `creationtool` và `o-tmf` bằng đúng `productName` của REQ-07 hoặc REQ-07b.
- **REQ-13 — TMX cũ vẫn nhập được:** IF tệp TMX nhập vào mang `creationtool="AuraTranslate"`, THEN TM shall nhập nó giống hệt tệp mang tên mới.

**Icon**

- **REQ-14 — Icon app:** Mọi tệp ảnh trong `src-tauri/icons/` shall được dựng lại từ `thoixao-icon.svg`.
- **REQ-15 — Icon trong bản cài:** Bản cài macOS và Windows shall hiện icon Thôi Xao ở Dock, Finder, thanh tác vụ và trình cài.

**Tài liệu và website**

- **REQ-16 — README:** Repo shall có `README.md` ở gốc, hiện lockup Thôi Xao và trỏ tới `INSTALL.md`.
- **REQ-17 — Tài liệu phát hành:** `NOTICE.txt`, `INSTALL.md` và `.github/release-notes.md` shall gọi ứng dụng là Thôi Xao.
- **REQ-18 — Lệnh checksum:** Các lệnh checksum trong ghi chú phát hành shall nêu đúng tên tệp `.dmg` và `.msi` mà bản dựng sinh ra.
- **REQ-19 — Website:** Website shall gọi ứng dụng là Thôi Xao ở mọi chỗ trước đây gọi AuraTranslate, trừ đường dẫn GitHub.
- **REQ-20 — Favicon và dấu trên website:** Website shall dùng `thoixao-icon.svg` làm favicon và dấu tự do thay chữ `A` ở đầu trang, chân trang.
- **REQ-21 — Ảnh chụp website:** Ảnh chụp trong `website/assets/screenshots/` shall được chụp lại từ app đã mang màu và tên mới.

## Invariants & Boundaries

- Binding invariants: `AD-23` (phạm vi filesystem hai tầng), `AD-34` (sàn khả năng tiếp cận là cấu trúc).
- Must not change: `identifier` `com.auratranslate.desktop`; nó là thư mục dữ liệu app và tên dịch vụ Keychain giữ khoá API.
- Must not change: thư mục Library mặc định `~/Documents/AuraTranslate/`. Đổi nó là một AD mới, Winston soạn.
- Must not change: tên gói và tên binary Cargo `auratranslate`, tức tên tiến trình mà `check:scope:bundled` tìm.
- Must not change: đường dẫn repo GitHub `vannamhh/AuraTranslate` trong kiểm tra cập nhật, `dict-manifest.toml` và liên kết tài liệu. Ice đổi repo sau, ngoài story này.
- Must not change: tám tên miễn trừ của `STORE_EXEMPT` và đuôi `.atproj`.
- Must not change: vai của token màu, số token mỗi theme, mọi token ngoài ba token ở REQ-01.
- Must not change: màu vàng trăng không vào giao diện app (BRAND.md §Màu — Hồ thu).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02, REQ-04 | `npm run check:tokens` | Thoát 0; số cặp đạt AA mỗi theme như DESIGN.md ghi | Cổng |
| REQ-02 | Gỡ thật một giá trị mới khỏi bảng đóng băng | `check:tokens` đỏ ở Kiểm A, đúng token đó | Đối chứng đỏ |
| REQ-03 | Đọc `deviations` của `tokens.json` | Không có mục `colors.dark.surface-accent` | Test hoặc cổng |
| REQ-05 | `git grep` sáu mã cũ trong `src/`, `website/` | 0 dòng | Lệnh |
| REQ-06 | Bản dựng `Thôi Xao` trên macOS và máy thử Windows | Ảnh hoặc bảng tên từng chỗ gửi Ice; dòng `Decision:` ghi dạng giữ lại | Ice |
| REQ-07, REQ-07b, REQ-08 | Đọc `tauri.conf.json` | `productName` khớp kết quả REQ-06; tiêu đề `Thôi Xao` | `config_invariants` |
| REQ-09 | `upgradeCode` ghim, so với UUID v5 của `AuraTranslate.exe.app.x64` | Hai UUID trùng nhau | Test Rust |
| REQ-10 | Máy thử Windows có 1.3.0, cài MSI mới | Một mục trong danh sách ứng dụng; dữ liệu và Tác phẩm còn nguyên | Ice, Windows |
| REQ-11 | `vi.json` và `main.ts` | Không chuỗi hiển thị nào còn `AuraTranslate` | Test vitest |
| REQ-12 | Xuất một TM ra TMX | `creationtool` và `o-tmf` mang tên mới | `tmx_contract` |
| REQ-13 | Nhập TMX mang `creationtool="AuraTranslate"` | Cùng số cặp và cùng xuất xứ như tệp mang tên mới | `tmx_contract` |
| REQ-14, REQ-15 | Mở bản cài macOS; nhìn Dock, Finder, icon 16px | Ngôi nhà và trăng nhận ra được | Ice |
| REQ-16–REQ-20 | Đọc README, tài liệu phát hành, website | Tên mới; favicon và dấu mới; lệnh checksum khớp tên tệp | Đọc + `releaseChecksums` |
| REQ-21 | So ảnh chụp website với app | Ảnh mang lam Hồ thu và tên mới | Ice |

Verify: Ice cài bản dựng mới trên macOS, thấy tên Thôi Xao trên thanh menu và Dock, icon ngôi nhà dưới trăng, viền tiêu điểm lam hồ, và mở lại được các Tác phẩm cũ với khoá API còn nguyên.

## References

- design — _bmad-output/initiative-auratranslate/branding/BRAND.md, §Định vị, §Logo, §Màu — Hồ thu
- design — _bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md, §Colors, §Bảng token màu
- design — _bmad-output/initiative-auratranslate/branding/logos/thoixao-icon.svg
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, AD-23, AD-34
- external — ~/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f/tauri-utils-2.9.3/src/config.rs, `upgrade_code` (mặc định là UUID v5 của `<productName>.exe.app.x64`; đổi `productName` mà không ghim thì Windows coi là ứng dụng khác)

## Notes

- Decision: 2026-12-04 (Ice) — chọn `productName` `Thôi Xao` nếu nó hiển thị không lỗi trên Windows và macOS; lỗi thì dùng `Thoi Xao` (REQ-06, REQ-07, REQ-07b).
- Decision: 2026-12-04 (Ice) — phạm vi tên gồm chữ trong app, tài liệu phát hành, ảnh chụp website và `creationtool` của TMX.
- Decision: 2026-12-04 (Ice) — viết mới `README.md` ở gốc repo, vì repo chưa có.
- Decision: 2026-12-04 (Ice duyệt story) — `identifier`, thư mục Library `~/Documents/AuraTranslate/`, tên binary Cargo và đường dẫn repo GitHub giữ nguyên trong story này; Ice tự đổi repo GitHub sau.
- Decision: 2026-12-04 (Ice) — `AuraTranslate.app` cũ trên macOS do Ice tự xoá; ghi chú phát hành không cần dặn.
- Rủi ro high: sai `upgradeCode` làm mọi máy Windows có hai bản cài, không gỡ được bằng một bản phát hành sau. Kiểm ngoài tiêu chí: cài 1.3.0 rồi MSI mới trên máy thử Windows, đọc danh sách ứng dụng trước khi tag. Chưa làm được thì ghi nợ `Chủ: B7`.
- Path the user listed: `src/panels/GridBlock.vue` (chú thích nêu mã `primary` cũ, REQ-05), `website/index.html` (favicon dạng data URI, REQ-20).

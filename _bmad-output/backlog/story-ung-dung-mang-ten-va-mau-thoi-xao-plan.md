---
title: 'Ứng dụng mang tên, màu và icon Thôi Xao'
type: 'feature'
ticket: '3'
created: '2026-12-04'
status: 'built'
baseline_revision: '5bb375d1cad6e2cd5d903a9da5d6826cb91d3612'
route: 'full'
route_source: 'auto'
risk: 'high'
review: 'quick'
review_source: 'pinned'
lenses_ran: ['quick']
review_loop_iteration: 0
context:
  - '_bmad-output/initiative-auratranslate/branding/BRAND.md'
  - '_bmad-output/initiative-auratranslate/ux-auratranslate/DESIGN.md'
  - '_bmad-output/initiative-auratranslate/branding/logos/thoixao-icon.svg'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01 … REQ-21 (gồm REQ-07b) của `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao.md`

**Problem:** DESIGN.md và BRAND.md đã sang Thôi Xao và lam Hồ thu (0ba16d89), nhưng app, bản cài, icon, tài liệu phát hành và website vẫn là AuraTranslate với xanh mực cũ.

**Approach:** Đổi ba token màu, tên hiển thị, icon, tài liệu và website; ghim `upgradeCode` của bản 1.3.0 để MSI mới nâng cấp tại chỗ. Mọi thứ gắn dữ liệu (identifier, thư mục Library, binary Cargo, repo GitHub) giữ nguyên. Tiêu chí nghiệm thu là bảng Verification của story.

## Boundaries & Constraints

**Always:** AD-23, AD-34. `identifier` `com.auratranslate.desktop`, `~/Documents/AuraTranslate/`, binary/gói Cargo `auratranslate`, đường dẫn `vannamhh/AuraTranslate`, `STORE_EXEMPT`, `.atproj` giữ nguyên. Chỉ ba token `primary`, `surface-accent`, `caret-rule` đổi; vai và số token giữ. Vàng trăng không vào giao diện app. `upgradeCode` = `4623100b-41a7-5b8e-95fa-6db406038c3e` (đo 2026-12-04: `tauri inspect wix-upgrade-code` và `uuid5(NAMESPACE_DNS, "AuraTranslate.exe.app.x64")` cho cùng giá trị). Chữ trong app viết `Thôi Xao` kể cả khi `productName` rơi về `Thoi Xao`. Quyết định (Ice, 2026-12-04): test REQ-09 là vitest dùng `node:crypto`, không thêm phụ thuộc Rust. Quyết định (Ice, 2026-12-04): `release.yml` đổi tên bản cài thành `thoixao_<v>_universal.dmg` và `thoixao_<v>_x64_en-US.msi` trước khi tính checksum và upload; REQ-18 kiểm theo tên phát hành này. Quyết định (Ice, 2026-12-04): script chụp ảnh website viết lại và commit ở `scripts/`. Quyết định (Ice, 2026-12-04): MSI cho REQ-06/REQ-10 lấy từ nhánh tạm có bước `upload-artifact`, chạy CI bấm tay, xoá nhánh sau. Decision (Ice, 2026-12-05): REQ-06 đạt, tên `Thôi Xao` hiển thị đúng trên macOS và Windows, giữ `productName` có dấu. Quyết định (Ice, 2026-12-05): thư mục cài Windows là `C:\Program Files\ThoiXao\`, không dấu, không dấu cách. Quyết định (Ice, 2026-12-05): mọi tên tệp và thư mục (`.app`, `.dmg`, ổ đĩa `.dmg`, `.msi`, thư mục cài, lối tắt và thư mục Start menu) không dấu: `productName` = `ThoiXao`. Tên hiển thị trên macOS (Finder, Dock, menu, Giới thiệu) vẫn `Thôi Xao` qua tên bản địa hoá; Windows: Programs and Features và tiêu đề trình cài `Thôi Xao`, lối tắt `ThoiXao`.

**Never:** Không đổi bảng màu riêng của website (`--teal-primary` …) ngoài favicon và dấu. Không sửa `auratranslate-guide.html`, `guides/`, `scratch/`, ảnh trong `install-guide/`, chuỗi self-check dev (`src/selftest/`), doc comment Rust, user-agent cập nhật. Không đổi `version`. Không tag/phát hành.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-04 | Cổng tương phản | `npm run check:tokens` sau đổi | Exit 0; 36 cặp mỗi theme đạt; thấp nhất sáng 4,93, tối 4,52 (DESIGN.md) | Đỏ ⇒ dừng, không thêm deviation |
| REQ-02 | Đối chứng đỏ | Gỡ thật một giá trị mới khỏi bảng đóng băng | Đỏ ở Kiểm A, đúng token đó | — |
| REQ-09 | Ghim mã nâng cấp | `bundle.windows.wix.upgradeCode` | Trùng UUID v5 tính lại từ `AuraTranslate.exe.app.x64` | Test đỏ khi lệch |
| REQ-12 | Xuất TMX | TM một Tác phẩm | `creationtool`, `o-tmf` = `productName` đọc từ `tauri.conf.json` | — |
| REQ-13 | Nhập TMX cũ | Cùng nội dung, `creationtool="AuraTranslate"` vs tên mới | Cùng số cặp, cùng xuất xứ | — |

</frozen-after-approval>

## Code Map

- `src/tokens/tokens.json:21,30,34,63,72,76` -- sáu giá trị; mục `deviations` `colors.dark.surface-accent` ở :729–735 phải xoá.
- `scripts/check-tokens.mjs:145–201` -- bảng đóng băng hai theme; :2662 câu in tên deviation đã bỏ. Chú thích lịch sử :348, :368 không đụng.
- `src/panels/GridBlock.vue:570` -- chú thích chép mã `primary` cũ (REQ-05); bỏ mã hex khỏi câu.
- `src-tauri/tauri.conf.json:3,16` + `bundle.windows.wix` -- `productName`, `title`, thêm `upgradeCode`.
- `src-tauri/tests/config_invariants.rs:500–507` -- assert `productName`; :3330–3337 lệnh checksum dựng từ `AuraTranslate_{version}_…`.
- `scripts/check-scope-bundled.mjs:110,138` -- đọc `productName` để tìm `${productName}.app`; tự theo, chỉ cần chạy lại.
- `src/i18n/vi.json:4,51,1842,1883,2152` · `src/main.ts:1215` · `index.html:6` -- chuỗi hiển thị.
- `src-tauri/src/core/tm/tmx.rs:186,188` -- tên ghi cứng; nhập không đọc `creationtool` (REQ-13 đã đúng, chỉ thiếu ca canh). `src-tauri/tests/tmx_contract.rs:278` assert tên cũ; helper `tmx_with`, `tu`, `import`, `rows` để viết ca REQ-13.
- `src-tauri/icons/` -- 18 tệp, bản hiện tại tràn viền 1024 (không chừa lưới macOS); không có thư mục `android/`, `ios/`.
- `scripts/release-checksums.mjs:81–110` · `tests/frontend/releaseChecksums.test.ts:9` · `.github/workflows/release.yml:83–195` · `INSTALL.md` (22 chỗ) · `NOTICE.txt:1,6` · `.github/release-notes.md:1`.
- `website/index.html:6,8,19,38,48,191,204,210,226` · `website/app.js:55` · `website/style.css:58` (`.logo-icon` dùng gradient, BRAND cấm) · `website/assets/screenshots/README.md`.
- Máy không có trình dựng SVG (rsvg, magick, inkscape); Playwright có trong cache npx.

## Tasks & Acceptance

**Execution:**
- [x] `src/tokens/tokens.json`, `scripts/check-tokens.mjs`, `src/panels/GridBlock.vue` -- sáu giá trị chép độc lập từ DESIGN.md §Bảng token màu; xoá deviation; sửa câu in :2662 -- REQ-01–05.
- [x] `src-tauri/tauri.conf.json`, `index.html`, `src-tauri/tests/config_invariants.rs` -- `productName` `Thôi Xao`, title `Thôi Xao`, `upgradeCode`; assert `productName`, title -- REQ-07, REQ-08.
- [x] `tests/frontend/wixUpgradeCode.test.ts` mới -- tính UUID v5 (namespace DNS, SHA-1 của `node:crypto`) cho `AuraTranslate.exe.app.x64`, so với `bundle.windows.wix.upgradeCode`; ca phụ kiểm hàm với một vector đã biết -- REQ-09.
- [x] `src/i18n/vi.json`, `src/main.ts`, test vitest mới quét giá trị `vi.json` và chuỗi trong `main.ts` không còn `AuraTranslate` -- REQ-11.
- [x] `src-tauri/src/core/tm/tmx.rs`, `src-tauri/tests/tmx_contract.rs` -- một hằng tên; assert bằng `productName` đọc từ `tauri.conf.json`; ca REQ-13 nhập hai tệp chỉ khác `creationtool` vào hai fixture rỗng, so `rows()` -- REQ-12, REQ-13.
- [x] `src-tauri/icons/*` -- dựng PNG 1024 nền trong suốt từ `thoixao-icon.svg` bằng Playwright, `npx tauri icon`, giữ đúng 18 tệp, xoá thư mục thừa -- REQ-14.
- [x] `website/assets/brand/` -- chép `thoixao-icon.svg`, `thoixao-mark.svg`, `thoixao-mark-dark.svg`, `thoixao-lockup.svg`, `thoixao-lockup-dark.svg`; một nơi cho README và website.
- [x] `README.md` mới -- lockup (`<picture>` sáng/tối), một đoạn giới thiệu, trỏ `INSTALL.md` -- REQ-16.
- [x] `NOTICE.txt`, `.github/release-notes.md`, `INSTALL.md`, `tests/frontend/releaseChecksums.test.ts`, `config_invariants.rs` checksum, `release.yml` (bước đổi tên trước `release-checksums.mjs`, cả artifact `.dmg` lẫn `.msi`) -- tên tệp `thoixao_…` -- REQ-17, REQ-18.
- [x] `website/index.html`, `website/app.js`, `website/style.css`, `website/assets/screenshots/README.md` -- tên, favicon trỏ `assets/brand/thoixao-icon.svg`, dấu `<img>` thay chữ `A` ở đầu trang và chân trang -- REQ-19, REQ-20.
- [x] `scripts/` script chụp ảnh website (đọc `scripts/AGENTS.md` trước): wdio, cổng 4459, `AURATRANSLATE_E2E_DATA_DIR`/`AURATRANSLATE_E2E_LIBRARY_ROOT` tạm, `sample-content.json`, kiểm kho nằm trong thư mục tạm; chụp lại năm ảnh, cập nhật `website/assets/screenshots/README.md` -- REQ-21. Chạy ngoài sandbox.
- [ ] Bản dựng macOS `npm run tauri build -- --bundles app,dmg`; gửi Ice bảng tên từng chỗ (REQ-06) và icon (REQ-14, REQ-15); MSI: đẩy nhánh tạm có `upload-artifact`, chạy CI bấm tay, đưa Ice link artifact; xoá nhánh sau khi Ice tải (hỏi Ice trước khi push). Kết quả REQ-06 ghi `Decision:` trong plan; hỏng ⇒ đổi `productName` sang `Thoi Xao` (một dòng, test đọc conf).
- [x] `deferred-work.md` -- phần Ice chưa kiểm kịp: Windows `Chủ: B7`, macOS `Chủ: Ice`.

**Acceptance Criteria:**
- REQ-05: WHEN `git grep -i -E '#2f5d63|#7fb3ba|#e6eeee|#2c3a3b|#25484d|#c7dee1|%237fb3ba' -- src website` chạy, the system shall in 0 dòng.
- REQ-19: WHEN `git grep AuraTranslate -- website` chạy, the system shall chỉ in dòng chứa `vannamhh/AuraTranslate`.
- REQ-03: The `deviations` of `tokens.json` shall không có `path` `colors.dark.surface-accent`.

## Design Notes

- Tên trong TMX là một hằng ở `tmx.rs`, không đọc `tauri.conf.json` lúc chạy: `core` không biết Tauri (AD-1). Test nối hai bên.
- `upgradeCode` ghim chữ; test tính lại UUID v5 độc lập, nên đổi `productName` lần nữa không làm lệch.
- GitHub đổi tên asset có dấu cách hoặc ký tự ngoài ASCII (tài liệu REST "Upload a release asset"), nên tên `Thôi Xao_1.3.0_universal.dmg` khi tải về không còn khớp `SHA256SUMS.txt`, và `shasum -c --ignore-missing` im lặng không kiểm gì. Vì vậy tên phát hành là `thoixao_…`.
- Icon giữ tràn viền như bản hiện tại; Ice phán ở bước nhìn Dock.

## Verification

**Commands:**
- `npm run check:tokens` -- exit 0, số cặp như I/O REQ-04.
- `cd src-tauri && cargo test --test config_invariants` và `cargo test --test tmx_contract` -- xanh (sau `npm run build`).
- `npx vitest run tests/frontend/releaseChecksums.test.ts` + tệp test REQ-11 + `tests/frontend/wixUpgradeCode.test.ts` -- xanh. Đối chứng đỏ: đổi một ký tự của `upgradeCode` thật thì ca REQ-09 đỏ.
- Hai lệnh `git grep` ở AC.
- `npm run check:scope:bundled` -- xanh (đường `.app` có dấu).

**Manual checks:**
- Ice: REQ-06, REQ-10, REQ-14, REQ-15, REQ-21 và dòng Verify của story.

## Implementation Notes

- `check:tokens` sau đổi: 46 cặp mỗi theme (không phải 36 như I/O REQ-04), thấp nhất sáng 4,542 và tối 4,520; exit 0. Đối chứng đỏ: đổi `primary` tối một ký tự thì Kiểm A đỏ đúng token.
- Hằng tên TMX là `TOOL_NAME` ở `tmx.rs` kèm `aura-allow-text` (check:i18n bắt chuỗi có dấu trong .rs); `tmx_contract` đọc `productName` từ `tauri.conf.json`. Ca REQ-13 so (nguồn, đích, xuất xứ), bỏ `created_at` vì nhập ghi giờ hiện tại.
- `release.yml` đổi tên theo `thoixao_${base#*_}` ở bước publish, trước `release-checksums.mjs`.
- REQ-09 bằng `tests/frontend/wixUpgradeCode.test.ts`; đối chứng đỏ (đổi một ký tự `upgradeCode`) đã chạy.
- Số cặp: cổng kiểm 46 cặp (36 cặp vai của DESIGN.md cộng các cặp `word-*` của trang xem trước Word). Cặp thấp nhất theme sáng 4,542 là `word-rule × word-page`, không chứa token nào vừa đổi; theme tối 4,520 khớp DESIGN.md.
- Đầu trang và chân trang website dùng dấu tự do (`thoixao-mark*.svg`, đổi theo `data-theme`) theo BRAND §Hai dạng dấu; favicon vẫn là icon có khung.
- `bundle_dmg.sh` lỗi trên máy này nên chưa có `.dmg`; `.app` đã dựng mang `CFBundleName` `Thôi Xao`.
- CI bấm tay 47380313186 (88893167): Windows xanh, artifact `thoixao-msi-preview` có; macOS e2e đỏ ba spec nhập song ngữ, nguyên nhân ở 37e3f5dd và d85703b9, không ở story này (sổ nợ, Chủ: Amelia).

## Plan Change Log

- 2026-12-05: Ice muốn mọi tên tệp/thư mục không dấu trên cả macOS. Tauri đặt tên `.app`, `.dmg`, ổ đĩa `.dmg`, lối tắt Windows theo `productName`, nên `productName` thành `ThoiXao`. macOS giữ tên hiển thị bằng `macos/Info.plist` (`LSHasLocalizedDisplayName`) và `en.lproj/InfoPlist.strings`; đo trên bản sao `ThoiXao.app`: Finder trả `Thôi Xao` chỉ khi `CFBundleDisplayName` gốc trùng tên tệp. `core::DISPLAY_NAME` dùng cho TMX và `package_info().name` (hộp Giới thiệu, menu). Template WiX đặt `Product Name` = `Thôi Xao`.
- 2026-12-05: Ice thấy MSI xem trước cài vào `C:\Program Files\Thôi Xao\`, muốn `ThoiXao`. Tauri 2.11.4 đặt `INSTALLDIR` theo `productName` và không có tuỳ chọn riêng, nên thêm `src-tauri/wix/main.wxs` (template của CLI 2.11.4, chỉ đổi dòng `INSTALLDIR`) qua `bundle.windows.wix.template`. `wixUpgradeCode.test.ts` canh dòng đó và ghim bản CLI để lần nâng CLI buộc chép lại template; gỡ từng mối nối làm test đỏ. Cách dùng WiX fragment với `SetDirectory` không chọn vì chưa đo được trên Windows và dễ va với `RegistrySearch` của `INSTALLDIR`.

## Review Triage Log

Lượt 1 (quick): high 0 · medium 1 · low 2 · false 6 · maybe-false 1.

- false — plan: checkbox chưa tick, hai log rỗng, chưa có `Decision:` REQ-06, chưa có nhánh MSI. Không phải lỗi mã; REQ-06/REQ-10 chờ Ice theo plan.
- low → patch — `deferred-work.md` mục `Chủ: Ice` không ghi rằng chưa dựng được `.dmg`. Đã bổ sung câu.
- false — mục `Chủ: B7` "không nhắc REQ-10": mục ghi rõ REQ-10 và `upgradeCode`.
- medium → patch — `release.yml`: bước đổi tên `thoixao_…` không có gì canh. Thêm ca `release_workflow_renames_both_installers_to_thoixao_before_hashing_and_upload`; gỡ dòng `mv` của `.msi` thì ca đỏ.
- false — `${DMG_BASE#*_}` gãy khi tên có `_`: cả `Thôi Xao` lẫn `Thoi Xao` đều không có `_`.
- low → defer — INSTALL.md gọi Thôi Xao nhưng ảnh `install-guide/` còn tên cũ; intent cấm đụng ảnh. Ghi nợ `Chủ: Ice`.
- false — README ảnh ghi ngày 2026-12-04 "khẳng định nghiệm thu": ngày là ngày chụp thật; nghiệm thu là mục nợ riêng.
- low → reject — regex của `brandName.test.ts` có thể dương giả trong khối chú thích; hôm nay không có ca nào, và sửa cần thêm bộ phân tích chuỗi.
- false — đổi sang `Thoi Xao` cần sửa cả `TOOL_NAME`: `tmx_contract` đỏ ngay, không lệch im lặng; tên ca REQ-13 nói đúng thứ ca kiểm.
- maybe-false (nếu đúng: medium) → defer — MSI cùng phiên bản 1.3.0 có nâng cấp tại chỗ không: đã là mục nợ `Chủ: B7` (REQ-10); cài thật trên máy thử Windows sẽ phân xử.

---
type: ad-brief
title: "Hồ sơ bàn giao cho Winston — một `AD` mới về **đổi định danh AuraTranslate → ThoiXao**"
status: open
created: 2026-12-07
skill: bmad-agent-architect
---
# Hồ sơ bàn giao cho Winston — đổi định danh AuraTranslate → ThoiXao

**Người bàn giao:** BMad Agent (phiên phát hành 1.4.0) · **Người nhận:** Winston, rồi Sofia (story), rồi `bmad-build`.

## 1. Vì sao

Ice đổi tên repo GitHub thành `vannamhh/ThoiXao` sau khi phát hành `v1.4.0`, rồi chọn đổi luôn mọi tên cũ trong mã, kể cả định danh dữ liệu (lớp A, B, C; không đổi thư mục quy hoạch `_bmad-output/initiative-auratranslate/`). Phát hành một lần khi xong (Ice chọn chờ, không ra 1.4.1 riêng).

Đã xong, commit `053607c8`: kiểm tra cập nhật hỏi `/repositories/1321111283/releases` (đường theo tên trả 301 mà client đặt `redirect::Policy::none()`), mọi liên kết GitHub trỏ `vannamhh/ThoiXao`. Bản 0.1.0–1.4.0 đã cài không bao giờ thấy bản mới nữa; tổng 34 lượt tải bản cài (đo 2026-12-07).

Thư mục dữ liệu `$APPDATA` (spine §AD về asset scope, dòng ~335) và keychain (dòng ~383) là bất biến của spine ⇒ một `AD` mới. Số tiếp theo: quét spine (đến AD-72) và mọi `ad-brief-*` chưa viết.

## 2. Kiểm kê: tên nào dính dữ liệu

| Tên hiện tại | Chỗ | Đổi thẳng thì |
|---|---|---|
| `com.auratranslate.desktop` | `tauri.conf.json:5` `identifier` | thư mục `$APPDATA` mới rỗng ⇒ mất `global.db`, thư viện, Glossary, cài đặt; macOS coi là app khác (CFBundleIdentifier); dữ liệu WebView (localStorage) theo identifier cũng mất — chưa đo |
| `com.auratranslate.desktop` | `core/aiconfig/keychain.rs:38` `KEYCHAIN_SERVICE` (+ hai test) | không thấy API key cũ; macOS có thể hỏi quyền đọc mục của app cũ — chưa đo |
| `"AuraTranslate"` | `commands/project/mod.rs:42` `DOCUMENTS_SUBFOLDER` (+ `e2e/wdio.conf.mjs:293`, `library-root-redirect.e2e.mjs:29`) | thư viện mặc định `~/Documents/AuraTranslate` trống |
| `'auratranslate-shortcuts'` | `src/config/shortcutsState.ts:503` `FILE_FORMAT`, kiểm ở `:530` | tệp phím tắt xuất từ bản cũ bị báo sai định dạng |
| `package.name = "auratranslate"` | `src-tauri/Cargo.toml:2`, `Cargo.lock:245` | tên binary/tiến trình đổi: `wdio.conf.mjs:450`, `ci.yml:663`, `check-scope*.mjs`; `creationtool` của TMX (`core/tm/tmx.rs:188`) có thể theo `CARGO_PKG_NAME` — kiểm; exe trong MSI đổi tên (upgradeCode đã ghim nên vẫn nâng cấp, cần lượt Windows thật ⇒ B7) |
| văn bản "AuraTranslate" | `tools/dict-build/assets/licenses/*.txt` | `include_str!` vào `.db` ⇒ sha đổi ⇒ phải đăng `dict-v6`; đồng thời là `license/` trong bản cài |

Không dính dữ liệu, đổi cơ học trong cùng story: `auratranslate_lib` (1280 chỗ, 117 tệp), `AURATRANSLATE_E2E_*` / `AURATRANSLATE_CAPTURE_*`, tiền tố thư mục tạm `auratranslate-*-` trong test, `.auratranslate-nfr-bench-phase`, `package.json` `name`/`description`, user-agent `core/update/mod.rs`, `auratranslate-shortcuts.json` (tên gợi ý khi xuất), `auratranslate-guide.html` + `generate_complete_guide.py` + `scratch/`, `guides/`, tiêu đề `AGENTS.md` (⚠️ `naming_boundary.rs` đọc tệp này), `website/app.js` khoá localStorage `auratranslate-theme` (trang web, mất lựa chọn theme là chấp nhận được — Ice quyết).

Giữ nguyên (sự thật lịch sử): comment kể "productName từng là AuraTranslate", chuỗi `AuraTranslate.exe.app.x64` làm đầu vào UUID upgradeCode, ảnh `install-guide/*auratranslate*` chụp bản 0.1.0, nội dung `_bmad-output/`.

## 3. Quyết định mở cho Ice ký

1. Di trú `$APPDATA`: chép hay dời thư mục cũ sang identifier mới ở lần mở đầu; xử lý khi cả hai cùng tồn tại; có giữ đường lui không.
2. Keychain: đọc mục service cũ rồi ghi sang service mới và xoá cũ, hay giữ service cũ mãi (định danh nội bộ, người dùng không thấy).
3. `~/Documents/AuraTranslate`: dời thư mục, hay giữ đường cũ cho người đã có thư viện và chỉ đổi mặc định cho cài mới.
4. `FILE_FORMAT` phím tắt: nhận cả hai chuỗi khi nhập, ghi chuỗi mới khi xuất.
5. Giấy phép trong `.db`: sửa chữ + đăng `dict-v6`, hay để nguyên đến lần dựng từ điển sau.
🔵 2026-12-07 Ice ký năm câu trên:
1. **Chép** thư mục `$APPDATA` cũ sang identifier mới, không dời.
2. **Đổi** service keychain: chuyển mục khoá sang service mới.
3. **Đổi tên** thư mục `~/Documents/AuraTranslate`.
4. **Không cần** nhận chuỗi cũ: chưa có tệp phím tắt nào được xuất, đổi thẳng `FILE_FORMAT`.
5. **Giữ** văn bản giấy phép trong `.db`, không đăng `dict-v6`.

6. Đo trước khi chốt: dữ liệu WebView theo identifier trên macOS/Windows; hộp thoại quyền keychain khi bundle id đổi; một bản 1.4.0 đã cài nâng lên bản mới trên cả hai hệ (Windows ⇒ `Chủ: B7`).

> **Lược 2026-11-29 (Ice chốt).** 600 mục đã kết thúc (448 ✅ đóng + 152 KHÔNG LÀM) và các section rỗng được rút khỏi sổ để chỉ giữ lại các mục cần theo dõi (mở + 🟡 nửa).
> Toàn bộ bản gốc trước khi dọn được sao lưu tại [`deferred-work-backup-2026-11-29.md`](./deferred-work-backup-2026-11-29.md).

## Deferred from: code review of 1-1-mui-tham-do-font-do-dung-luong-that-va-ra-giay-phep (2026-08-03)

- **`.memlog.md` của architecture còn `scope: 112 FR, 16 NFR`** — spine ghi 131 FR / 19 NFR, PRD hiện có 132 FR. Tệp memlog đã bị chạm trong lượt này (bump `updated`) nhưng dòng `scope` lỗi thời vẫn để nguyên. Có sẵn từ trước, không do Story 1.1 gây ra. **(Chủ: Winston — architect.)**
- **Chưa đo trên Apple Silicon / universal binary / Windows ARM64** — máy đo là Intel x86_64. Chênh lệch font gần như chắc chắn không đổi theo kiến trúc nhưng baseline thì có, và universal binary nhân đôi baseline. Báo cáo đã nêu ở §Việc chưa làm được nhưng không story nào nhận việc. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
  → 🟡 2026-10-12 (Story 10.2) — bản phát hành macOS nay là `.dmg` universal (`--target universal-apple-darwin`); cỡ thật nằm ở step summary lượt `release.yml` đầu; Windows ARM64 vẫn chưa đo. **Chủ: B7.**
- **Đường nạp font chưa từng chạy trên Windows** — cấu hình CSP + `assetProtocol` scope + `FontFace` API mới chỉ kiểm chứng trên macOS. ~~CI của Story 1.3 chỉ `cargo test` và build, không xác minh font nạp được lúc chạy~~ *(mệnh đề này đã SAI kể từ `ci.yml` có `check:scope:bundled` — chiều dương đi qua `font-src`)*. Thuộc Story 1.3 / 1.4.
  → ⚠️ **ĐÓNG MỘT NỬA 2026-08-03 (Story 1.4, Task 4).** Story 1.4 đưa **đường nạp thật của sản phẩm** (`src/tokens/fonts.ts`, bốn `FontFace` qua `resolveResource` + `convertFileSrc`) vào cùng pipeline. **Còn mở, và ghi thẳng thay vì đánh dấu đạt:**
  - *Nhìn thấy chữ hiện đúng nét trên Windows* vẫn cần một lượt runner có ảnh chụp. Bốn nét của `Source Sans 3` mới chỉ được dựng trên **Blink/macOS** (Chrome headless 2×).
  - **WKWebView chưa đo.** Đối chứng *thiếu* descriptor `{ weight: '200 900' }` **vẫn ra nét đúng trên Blink** — Blink đọc `fvar` và nội suy trục dù `@font-face` không khai dải nét. Nên bẫy "khoá ở `wght = 200`" mà `ARCHITECTURE-SPINE.md` cảnh báo **chưa tái lập được trên engine nào**, và mức độ nghiêm trọng thật của nó vẫn là ẩn số. Descriptor vẫn bắt buộc (đặc tả dựa vào nó), chỉ là *lý do* bắt buộc yếu hơn tài liệu đang khẳng định.
  - **`-webkit-font-smoothing: antialiased` trong `reset.css` là LÝ LẼ, chưa phải PHÉP ĐO** — chưa có ảnh chụp cạnh nhau của cùng một chuỗi trên hai nền tảng để chứng minh nó thu hẹp khoảng cách độ đậm nét thay vì nới rộng.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Story 1.4 đã đưa đường nạp font thật vào pipeline (src/tokens/fonts.ts qua resolveResource/convertFileSrc), nhưng chưa có bằng chứng nào mới về ảnh chụp WKWebView hay Windows trong repo; còn thiếu: WKWebView và Windows vẫn chưa có lượt đo bằng ảnh chụp; bẫy khoá wght=200 vẫn chưa tái lập được trên engine nào. **Chủ: Epic 10.**

## Deferred from: code review of 1-2-scaffold-du-an-va-khoa-pham-vi-filesystem-pham-vi-mang (2026-08-03)

- **`panic = "abort"` + `strip = true` + không crash reporter → crash release là hộp đen, và giết đường checkpoint của AD-12** — `src-tauri/Cargo.toml:56-61`. Profile được cố ý đóng băng để giữ số đo NFR6 của Story 1.1 so sánh được. Nhưng `core::store` có một writer nối tiếp (AD-11) và tự quyết checkpoint (AD-12); một `panic!` trong luồng writer với `panic = "abort"` chấm dứt tiến trình ngay — không unwind, không `Drop`, không cơ hội flush WAL. Trên Windows release `windows_subsystem = "windows"` khiến `.expect()` ở `lib.rs:36` cũng không in ra đâu. Thuộc Story 1.7 + lượt đo lại NFR6.
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-04 (Story 1.7).** Ice chốt: **không đụng `[profile.release]`** — cùng tệp này *(mục [D4])* ghi quyết định không sửa `Cargo.toml`, và sửa profile làm số `.dmg`/`.msi` khác đi, nên nếu làm thì phải làm **trước** khi chốt baseline NFR6, tức thuộc **Story 1.9 / 10.9**, không phải story tầng dữ liệu.
  **Story 1.7 đã đóng phần đóng được bằng THIẾT KẾ, không bằng cấu hình:**
  - **Luồng writer không panic.** Lỗi là **giá trị** đi ngược qua kênh phản hồi (`core/store/writer.rs`). Không `unwrap()`/`expect()` nào trong `core::store`; mutex khoá qua `unwrap_or_else(|e| e.into_inner())`; `let _ = reply_tx.send(…)` là cố ý *(chỗ gọi bỏ đi thì im lặng, không giết luồng)*. `catch_unwind` **vô dụng** ở đây và không được dùng — không có unwind để bắt.
  - **`Store::write` không bao giờ treo.** Writer chết hoặc kênh đứt ⇒ `StoreError::WriterGone` trong thời gian hữu hạn *(nghiệm thu: `store_contract.rs::write_after_close_fails_instead_of_hanging`, có `recv_timeout` nên một bản treo ra test ĐỎ chứ không ra một CI đứng)*.
  - **`wal_checkpoint(TRUNCATE)` lúc thoát** qua `RunEvent::Exit` của `lib.rs`, có **trần thời gian** *(`Tuning::close_truncate_budget`)* để không làm `check:scope` / `check:scope:bundled` đỏ.
  **VẪN CÒN HỞ, ghi thẳng thay vì đánh dấu đạt:**
  - **Thoát cứng thì KHÔNG có lần flush cuối.** `panic = "abort"` ở bất kỳ đâu trong tiến trình *(kể cả ngoài `core::store`)*, `SIGKILL`, mất điện — cả ba không đi qua `RunEvent::Exit`, nên `.db-wal` ở lại nguyên cỡ. ⚠️ Dữ liệu **không mất** *(đó chính là điều WAL bảo đảm — lần mở sau SQLite chép lại từ WAL)*; thứ mất là lượt dọn dẹp, và hệ quả là một `.db-wal` lớn tồn tại giữa hai phiên. AC5 giữ nó có trần khi ứng dụng đang chạy; không cơ chế nào cắt nó khi ứng dụng chết đột ngột.
  - **Crash release vẫn là hộp đen** — `strip = true`, không crash reporter, `windows_subsystem = "windows"`. Story 1.7 không chạm tới vế này.
  **Giao lại: Story 1.9 / 10.9** *(quyết định `[profile.release]` + lượt đo lại NFR6)*. Không phải story tầng dữ liệu nào nữa.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: core/store/writer.rs không còn unwrap/expect, lỗi đi qua giá trị và StoreError::WriterGone (store_contract.rs::write_after_close_fails_instead_of_hanging) — đúng như Story 1.7 đã đóng; còn thiếu: [profile.release] Cargo.toml:204-209 vẫn panic=abort + strip=true, không crash reporter; quyết định đo lại NFR6 giao cho Story 1.9/10.9 chưa chạm tới. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — `Cargo.toml:219-220` vẫn `panic = "abort"` + `strip = true`; `src-tauri/src` không có `std::panic::set_hook` nào. **Chủ: Story 10.9.**
  → 🟡 2026-10-21 (Story 10.9) — 10.9 §Never cấm đổi `[profile.release]` (`Cargo.toml:219-220` vẫn `panic = "abort"` + `strip = true`), nên hai vế còn hở (thoát cứng không flush WAL, crash release là hộp đen) không thuộc nghiệm thu NFR; có mở story crash reporter hay đổi profile là quyết định sản phẩm. **Chủ: Ice.**
- ~~**NFR16 ("không chuỗi tiếng Việt trong `.vue`") không có cơ chế cưỡng chế nào**~~ — `src/App.vue:5` chỉ có một comment, trong khi thứ khó vi phạm hơn hẳn (lỡ cài `tauri-plugin-fs`) thì có cả script + mã thoát. Quy tắc này vi phạm chỉ cần gõ một nhãn button; đến Story 1.14 sẽ có hàng chục chuỗi lọt vào trước khi ai nhớ ra. Thuộc Story 1.5 (NFR16, AD-21).
  → 🟡 **ĐÓNG MỘT PHẦN 2026-08-04 (Story 1.5; phạm vi thu hẹp lại sau lượt code review cùng ngày — Ice chốt).** Cơ chế: `scripts/check-i18n.mjs` — năm phép kiểm, mã thoát là phán quyết — gắn thành **một** bước `npm run check:i18n` trong job `check` đã có của `ci.yml`, kề `check:tokens` và **trước** `npm run build`. Kiểm A quét **có trạng thái** trên `src-tauri/**/*.rs` và `src/**/*.vue`; comment tiếng Việt **không** phải vi phạm, chuỗi và text node thì có. Miễn trừ **có tên, có lý do, in ra số tệp mỗi lượt chạy**: `src-tauri/tests/**` và `src/selftest/**`. Nghiệm thu đỏ-rồi-xanh: 16 ca lúc dựng, cộng **23 ca của lượt code review** (13 ca hỏng + 10 đối chứng âm — lifetime `&'a str`, `'\''`, phép chia `a / b`, `{{ a < b }}`, attribute chứa `>`, thẻ tự đóng, `url(//host)` …).
  ⚠️ **Giới hạn 1 — phạm vi TỆP.** Quét `.rs` và `.vue`, **đúng phát biểu AC2 và Story 10.9, không hơn**. Tệp `.ts` (`src/tokens/fonts.ts`, `src/selftest/scopeCheck.ts`, `src/i18n/resolve.ts`) mang chuỗi tiếng Việt ở vị trí mã và **không** bị cổng nào canh. Hôm nay tất cả là chẩn đoán/log chứ không phải chuỗi hiển thị, nhưng mệnh đề đó do **người đọc** giữ, không do máy giữ. Hệ quả cụ thể: "dời một chuỗi từ `.vue` sang một tệp `.ts`" là một cách hợp lệ về mặt cổng để cho xanh mà không đổi gì về bản chất — đừng dùng. Thuộc **Story 1.14 / 10.9**.
  ⚠️ **Giới hạn 2 — cổng đo DẤU, không đo CHUỖI HIỂN THỊ** *(phát hiện ở lượt code review 2026-08-04)*. Kiểm A nhận dạng 134 ký tự có dấu tiếng Việt. `<button>Xem</button>`, `<button>Dong</button>`, `<button>Save</button>` **đều xanh** — chúng là nhãn giao diện thật, chỉ tình cờ không có dấu. AC2 phát biểu nguyên văn *"grep chuỗi tiếng Việt"* nên cài đặt đúng phát biểu, nhưng NFR16 rộng hơn: *"chuỗi hiển thị sống ở `vi.json` và chỉ ở đó"*. **Ice chốt: giữ nguyên cổng, không mở rộng phạm vi trong Story 1.5** — một phép kiểm cấu trúc (`text node phải là {{ t('…') }}`) là phạm vi mới và sẽ báo thừa trên `App.vue` hiện tại. Mở lại ở **Story 1.14**, khi bốn panel thật có nhãn thật để định nghĩa "đúng" nghĩa là gì.
  → ✅ **ĐÓNG 2026-08-06 (Story 1.14, Task 13 · §Quyết định #6).** `scripts/check-i18n.mjs` **Kiểm A2**: mọi **text node** của template `.vue` phải, sau khi gỡ hết khối `{{ … }}`, không còn chữ cái/chữ số — và mọi khối đã gỡ phải mở đầu bằng `t(` hoặc `tError(`. Dùng lại chính máy trạng thái template của Kiểm A (không dựng bản chép thứ hai). `<button>Dong</button>`, `<span>Save</span>`, `<i>3 muc</i>`, `{{ label }}` — cả bốn **nay ĐỎ**. Miễn trừ **có tên** `<!-- aura-allow-text: <lý do> -->`, tìm được cả khi comment đứng trước THẺ và khi nó trải nhiều dòng; mọi miễn trừ **in ra mỗi lượt chạy** (hôm nay: **2** — `announcedConfigError` và `report.text` ở `App.vue`, cả hai có lý do viết tại chỗ). Nghiệm thu đỏ-rồi-xanh **14 ca** (7 đỏ + 7 đối chứng âm, gồm hai ca miễn trừ và một ca miễn trừ ĐẶT SAI CHỖ vẫn phải đỏ).
  → 🟡 2026-10-21 (Story 10.9) — Ice (Q4) giữ AC2 theo nghĩa đen, chỉ `.rs`/`.vue`: vế tệp `.ts` của Giới hạn 1 (`src/tokens/fonts.ts`, `src/selftest/scopeCheck.ts`, `src/i18n/resolve.ts`) không có cổng nào canh và 10.9 không thêm. **Chủ: Ice.**

## Deferred from: code review of 1-5-tai-nguyen-chuoi-giao-dien-va-hinh-dang-loi-qua-ipc (2026-08-04)

- **`process.exit()` ngay sau `console.log` có thể cắt cụt chẩn đoán trên pipe Windows** — `scripts/check-i18n.mjs:873,876`. Mã thoát — tức phán quyết — vẫn nguyên; thứ mất là các dòng `file:dòng:cột` làm cổng dùng được, đúng trên nền tảng mà cổng được viết bằng Node để có mặt. Hoãn tới lượt runner thật của Story 1.3; xác nhận trong cùng lượt đó. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**

## Deferred from: code review of 1-3-ci-toi-thieu-hai-nen-tang-moi-lan-push (2026-08-03)

- **[D3] `on: push` (mọi nhánh) + `on: pull_request` ⇒ ma trận chạy HAI lần cho mỗi commit trên nhánh có PR** — `ci.yml:26-27`. `concurrency.group: ci-${{ github.ref }}` (`:34`) không gộp được: push là `refs/heads/x`, PR là `refs/pull/N/merge` — hai group khác nhau nên `cancel-in-progress` không huỷ chéo. Repo **private**, macOS hệ số **×10**. **Ice chốt giữ cả hai trigger** (Task 2 yêu cầu tường minh cả hai): AC7 nghiệm thu bằng **số thật**, nên để lượt CI đầu đo đúng giá của việc nhân đôi rồi mới quyết — đúng §Ngân sách CI *"ghi số và dừng, không tự cắt"*. Ba đường xử nếu số không chịu nổi: bỏ qua loạt `pull_request` khi PR đến từ cùng repo · khoá `concurrency.group` theo `head_ref || ref` để hai loạt huỷ chéo được · giảm tần suất job nặng. *(Kèm theo và chưa giải: `cancel-in-progress: true` xoá luôn bảng số đo AC6 của lượt bị huỷ, trong khi AC6 đòi ghi số ở MỖI lần chạy.)* **(Chủ: một story hạ tầng CI kế tiếp.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: ci.yml:23,46-47 vẫn khai cả push: và pull_request: không lọc; concurrency.group ci.yml:76 vẫn chỉ github.ref, không gộp refs/heads/x với refs/pull/N/merge. **Chủ: Story 1.3.**
  → 2026-10-07 (Story 1.3 lên done) — chuyển sang story kế tiếp sửa `ci.yml` và chuỗi cung ứng của bản build. **Chủ: Story 10.1.**
  → 🟡 2026-10-12 (Story 10.1) — `ci.yml` nay `push: branches: ['**']` nên tag không còn chạy CI (đo hôm nay: hai lượt trên tag `dict-v2`, `dict-raw-v1`), và `concurrency.group` là `ci-${{ github.head_ref || github.ref_name }}` nên push nhánh và PR của cùng nhánh huỷ chéo được; repo chưa từng có PR nên phần chạy đôi hôm nay tốn 0. Còn mở: `cancel-in-progress: true` vẫn xoá bảng số đo của lượt bị huỷ. **Chủ: Ice.**
- **`timeout-minutes: 60` nhiều khả năng không đủ cho nhánh Windows ở lượt cache lạnh** — `ci.yml:59`. Nhánh Windows phải làm tuần tự: `npm ci` → `cargo tree` (giải toàn cây) → `npm run build` (vue-tsc ×2 + vite) → `cargo test` (biên dịch **profile dev** toàn cây gồm `aws-lc-sys`, `libsqlite3-sys`, `zstd-sys` từ nguồn C) → `tauri build --debug` → **ba** lượt `tauri build --bundles msi` **profile release** với `lto = true` + `codegen-units = 1`, mỗi lượt chạy lại `beforeBuildCommand`, và hai trong ba lượt tải ~127 MB WebView2 lúc build. Vượt 60 phút ⇒ job bị giết ⇒ mất cả số AC6 lẫn số AC7, và cái đỏ đó **trông giống hệt** một lỗi thật. Con số 60 là phỏng đoán, không phải đo — §Ngân sách CI nói **ghi số rồi để Ice quyết**, nên lượt chạy thật đầu tiên phân xử. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
  → 2026-10-07 (Story 1.3) — số đo, chưa phải phán quyết: job `windows-2025` cache lạnh 29m31s (run 31568723620, *"No cache found"*), cache nóng 28m08s (run 37446210896), tức còn khoảng 30 phút trước trần 60. WiX v3.14 tự tải trong lượt, không lỗi. **Chủ: B7 — bảng nghiệm thu Windows, chủ Ice.**
- **Không có clippy · rustfmt · ESLint · Prettier · test runner frontend · quét CVE** — `ci.yml:88-130` chạy `cargo test` nhưng không `cargo clippy -- -D warnings`, không `cargo fmt --check`; không có `.eslintrc*`, `.prettierrc*`, `vitest.config.*`, `rustfmt.toml`, `clippy.toml`, `dependabot.yml`. Nặng hơn: `scripts/*.mjs` — **chính tầng cưỡng chế** — không được type-check (`tsconfig.json` chỉ include `src/**` + `env.d.ts`) và không có một test nào. Kèm theo: mọi crate ghim `=` vĩnh viễn **cộng** lệnh cấm tường minh `cargo-deny`/`cargo-audit` (`ci.yml:95-97`) ⇒ không có đường nào để biết một CVE xuất hiện trong cây. **(Chủ: một story hạ tầng CI kế tiếp — lưu ý ESLint đã có qua `check:lint`, chưa kiểm phần còn lại.)**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: ci.yml có check:lint (ESLint, dòng ~232) và npm test — bộ chạy test frontend vitest (dòng ~278) đã vào CI; tsconfig.json chỉ include src/**, tests/frontend/**, không có scripts/*.mjs; còn thiếu: Vẫn không có cargo clippy -D warnings, không cargo fmt --check, không dependabot.yml, không cargo-deny/cargo-audit; scripts/*.mjs vẫn ngoài mọi phép kiểm tĩnh. **Chủ: Story 1.3.**
  → 2026-10-07 (Story 1.3 lên done) — chuyển sang story kế tiếp sửa `ci.yml` và chuỗi cung ứng của bản build. **Chủ: Story 10.1.**
  → 🟡 2026-10-12 (Story 10.1) — đã có: cổng `check:clippy` (`--all-targets -D warnings`, hai crate; trước khi sửa đo 159 + 3 cảnh báo, 28 lint thiết kế mang `#[expect(…, reason)]`) và `check:fmt` (hai crate, sau một commit `style` 4.325 hunk / 194 tệp) ở đủ ba danh sách; `tsconfig.node.json` gồm toàn bộ `scripts/**/*.mjs` (328 lỗi kiểu ở chế độ strict, đã sửa, không `@ts-expect-error`). Câu cấm `cargo-deny`/`cargo-audit` giữ nguyên; không thêm `dependabot.yml` vì crate ghim `=` sẽ sinh PR nhiễu. Còn thiếu: Dependabot alerts của repo đang tắt (API `vulnerability-alerts` trả 404), Ice bật trong Settings. **Chủ: Ice.**
- **Nhánh nền tảng chỉ có `win32` / không-`win32`; và không bước build nào khớp một OS thứ ba** — `check-scope-bundled.mjs:60-62,80-82`: trên Linux `IS_WIN === false` ⇒ build với `--bundles app` (target chỉ hợp lệ cho macOS/iOS) và `binPath` trỏ vào `bundle/macos/…app/Contents/MacOS/`; cùng nhánh ẩn đó ở `scopeCheck.ts:93-95`. Song song: `ci.yml:138` và `:204` gác bằng `if: runner.os == 'macOS'` / `== 'Windows'` không có nhánh mặc định ⇒ thêm `ubuntu-*` vào matrix cho một job **xanh mà không dựng ứng dụng và không ghi phép đo AC6 nào**. Khối *"CHỖ MÓC CHO EPIC SAU"* mời gọi đúng việc mở rộng matrix này. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- **`vite.config.ts` không nối `build.target`/`minify`/`sourcemap` với `TAURI_ENV_*`** — `vite.config.ts:9-19`. Hệ quả cụ thể: (a) esbuild dùng target `modules` mặc định, có thể phát cú pháp mà WebView2/WKWebView ở nền tảng tối thiểu chưa hỗ trợ, và không phép kiểm nào trong lượt này phát hiện được; (b) bản `tauri build --debug` mà `check-scope-bundled.mjs` chẩn đoán bằng `String(err)` được build **không sourcemap**, nên mọi lỗi frontend trong CI là stack đã minify. Comment `:5-8` liệt kê *"bốn thiết lập Tauri bắt buộc"* nhưng bỏ đúng nhóm này. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- **Gộp `stdout` + `stderr` vào cùng một chuỗi `log` có thể phá anchor `^VERDICT: …$`** — `check-scope-bundled.mjs:112-123` và `check-scope.mjs:52-60` nối hai `capture()` vào cùng biến `log` không phân tách theo dòng. Một chunk stderr (log WebView2, warning của Tauri) tới xen giữa lúc dòng `VERDICT: PASS` đang được ghi ⇒ regex không khớp ⇒ rơi vào nhánh *"Self-check chưa chạy tới nơi"* và exit 1 trong khi self-check đã PASS. Không tái lập được, sẽ bị đọc thành flaky rồi bị bỏ qua. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**

## Deferred from: 1-4-bo-token-mau-va-chu-hai-theme-co-kiem-tuong-phan-tu-dong (2026-08-03)

- ✅ **ICE ĐÃ PHÊ CHUẨN cả ba 2026-08-03** (lượt rà soát mã của story). ⚠️ **Còn mở: `DESIGN.md` chưa được sửa cho khớp.** Tới lúc đó, sổ `deviations` trong `src/tokens/tokens.json` là chỗ giữ sự thật, và `check-tokens.mjs` cưỡng chế rằng không có chỗ lệch nào khác **cộng thêm** rằng mỗi mục phải có `question` và `reason` không rỗng. Việc chỉnh `DESIGN.md` là **một lượt riêng của Ice** — giữ tiền lệ quyết định #3 ở Story 1.3, dev không tự sửa tài liệu quy hoạch. Ai làm lượt đó nhớ gỡ ba mục `deviations` trong cùng một commit, nếu không Kiểm A sẽ đỏ vì "deviation khai nhưng không khớp chỗ lệch nào".
- 🔴 **BA giá trị trong bảng token đang lệch khỏi `DESIGN.md`.**
  - `colors.dark.surface-accent` `#2c3a3b` → **`#283637`** *(§Câu hỏi cho Ice #1, đi theo mặc định của story là phương án A)*. Cặp `on-surface-variant` × `surface-accent` ở theme tối là **4,245:1 — trượt AA**; sau khi đổi là **4,505**. `error` trên cùng nền từ 4,519 lên 4,795.
  - `typography.lookup-gloss.lineHeight` `1.6` → **`1.66`** — **PHÁT HIỆN MỚI của lượt cài đặt**, chưa có trong §Câu hỏi cho Ice của story.
  - `typography.lookup-example.lineHeight` `1.6` → **`1.66`** — cùng lý do.
  - *Vì sao hai mục sau là phát hiện mới:* story bắt được `DESIGN.md` tự mâu thuẫn ở `read-title`/`lookup-headword` (họ `read` mà ở 1.3) và giải bằng cờ `wraps`. Nhưng `lookup-gloss` ("Nghĩa") và `lookup-example` ("Ví dụ và trích dẫn") ở **1.6** thì cờ `wraps` **không** giải được — chúng thật sự chạy thành đoạn, nên sàn 1.66 áp cho chúng. Đường thay thế duy nhất là khai `wraps: false`, tức nói dối cổng để cho xanh — đúng thứ AD-34 tồn tại để chặn. Chi phí thị giác: 0,87px và 0,75px mỗi dòng. **(Chủ: Sally — bmad-ux.)**
- ⚠️ **BA MỆNH ĐỀ THỊ GIÁC của Task 4/5 đang đứng bằng VĂN XUÔI, không bằng bằng chứng tái lập được** *(Ice chấp nhận 2026-08-03 với điều kiện ghi ra đây)*. Trang thăm dò, bốn ảnh chụp và bộ đọc `fvar` sống ngoài repo có chủ ý (tiền lệ §Ranh giới phạm vi của mũi thăm dò Story 1.1: tài nguyên dùng một lần không vào cây nguồn). Hệ quả là không lượt rà soát nào sau này tái lập lại được ba mệnh đề sau từ cây nguồn:
  - *"Bốn nét `Source Sans 3` (200/400/600/700) phân biệt rõ trên chuỗi dày dấu tiếng Việt"* — dựng trên **Blink/macOS**, chưa đo trên WKWebView, chưa đo trên Windows.
  - *"`ui-label` (700) là nét THẬT, không phải nét đậm tổng hợp"* — cùng giới hạn engine.
  - *"Dưới `font-synthesis: none`, chữ Hán đứng thẳng trong khi phần Latin vẫn nghiêng thật"* — cùng giới hạn engine, và lời giải này **chưa có người tiêu thụ** (xem mục ngay dưới).
  - Số đo `fvar`/`name` thì **đọc lại được từ chính tệp font** nên đứng vững hơn hẳn ba mệnh đề trên; chúng đã được chép vào `src/tokens/README.md`.
  - **Nhặt lại ở đâu:** lượt đo NFR của **Story 1.9** và nghiệm thu cuối của **Story 10.9**, nơi đã có sẵn một lượt runner hai nền tảng để bấu vào. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**

## Deferred from: 1-6-commandregistry-ba-che-do-va-tieu-diem-ban-phim (2026-08-04)

- 🔴 **Nghiệm thu DOM chạy trên Blink (Chrome), KHÔNG phải WKWebView, và KHÔNG qua `tauri dev`.** Lý do đo được, không phải quên: cổng `1420` mà `vite.config.ts` ghim (`strictPort: true`) đang bị **một dự án khác của Ice** (`gdrive_suite_manager`) chiếm lúc đo, và `devUrl` trong `tauri.conf.json` trỏ cứng vào đó — mà §Ranh giới phạm vi của story không cấm đụng `tauri.conf.json`. Lượt đo chạy qua `npx vite --port 1431` rồi lái bằng Chrome. **Chưa đo:** `⌘1 ⌘2 ⌘3` đi qua **WKWebView** thật; `⌘1..3` đi qua **tầng OS** *(Chrome nuốt `⌘2` để chuyển tab — sự kiện được dựng trên `window` thay thế, tức tầng ứng dụng đã đo, tầng phân phối phím của OS thì chưa)*. Đừng viết "tương đương" bằng suy luận. **Nhặt lại:** một lượt `npm run tauri dev` khi cổng 1420 rảnh, hoặc lượt runner của Story 1.9 / 10.9. **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md` (khớp yếu: đo trên WKWebView thật thuộc lượt nghiệm thu NFR cuối). **Chủ: Story 10.9.**
  → 🟡 2026-10-20 (Story 10.9) — `⌘1`/`⌘2` có assert ở `e2e/specs/story-5-5-progress.e2e.mjs`, `⌘3` ở `story-5-13-reading-marks.e2e.mjs`, đều qua WebDriver trong WKWebView thật; vế tầng OS chưa có chứng cứ. **Chủ: Story 10.9.**
  → 🟡 2026-10-21 (Story 10.9) — vế tầng OS (`⌘1..⌘3` qua phân phối phím của hệ điều hành) chỉ người bấm trên `.app` thật làm được, gộp vào mục `Chủ: Epic 10` "vòng một Chương không chạm chuột" ở cuối sổ. **Chủ: Epic 10.**
- 🔴 **Ca Windows CHƯA ĐO** — không có máy Windows. Kiểm D của `npm run check:commands` chứng minh **tầng phân giải hợp âm** đúng ở cả hai nhánh `Mod → ⌘ | Ctrl` (nền tảng là một tham số tiêm vào, nên phép kiểm chạy được trên một nền tảng), nhưng nó **không** chứng minh `Ctrl+1` tới được webview trên Windows. Đúng tiền lệ bàn giao phép đo của Story 1.1 → 1.3. Thuộc **Story 1.3 / 10.9**, nơi đã có sẵn một lượt runner hai nền tảng để bấu vào. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**

## Deferred from: code review of 1-6-commandregistry-ba-che-do-va-tieu-diem-ban-phim (2026-08-04)

- ⚠️ **Chốt chống rơi `body` bắn-và-quên: `rAF` không chạy khi cửa sổ ẩn, và blur cho cáo buộc sai** — `src/commands/focus.ts:103-113`. Đây là **chuông báo tự động duy nhất** cho AC4, và nó có hai lỗ không canh gác: (1) `requestAnimationFrame` không chạy khi cửa sổ bị ẩn/thu nhỏ, nên chốt bị **bỏ qua đúng trên đường khởi động nền** — chỗ nó cần kêu nhất; (2) nếu người dùng bấm ra ngoài hoặc cửa sổ mất focus trong khoảng giữa `enter()` và callback, `document.activeElement` đọc ra `body` và chốt in một **cáo buộc sai** nêu đích danh một owner đã focus hoàn toàn đúng. Không có đường huỷ. Hoãn vì đây là chuông báo chứ không phải cơ chế — cả hai lỗ làm chuông kém tin, không làm focus hỏng. **Nhặt lại cùng lượt** dựng nghiệm thu DOM tự động *(cùng mục với "Nghiệm thu DOM chạy trên Blink" ở trên)*. **(Chủ: story kế tiếp chạm `src/commands/focus.ts`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src/commands/focus.ts:156-163 armBodyGuard() vẫn chỉ requestAnimationFrame + so document.activeElement === body, không canh cửa sổ ẩn (document.hidden) và không có cách huỷ khi blur xảy ra giữa enter() và callback. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: src/commands/focus.ts armBodyGuard vẫn không đọc document.hidden và không có đường huỷ; chủ Story 1.22 gán ở dòng trên đã done. **Chủ: Amelia.**

## Deferred from: 1-7-tang-ghi-du-lieu-mot-writer-noi-tiep-va-luoc-do-co-phien-ban (2026-08-04)

- 🔴 **SÁU con số `Tuning` là TẠM và CHƯA CÁI NÀO ĐƯỢC ĐO — chủ sở hữu là Story 2.4. **(Chủ: Story 2.4.)** `src-tauri/src/core/store/mod.rs`, `impl Default for Tuning`. Chúng không đo được ở story này vì phép đo cần **Editor thật**: `wal_threshold_bytes` (AD-12) và nhịp flush (AD-35) **đánh đổi lẫn nhau** — phải đạt NFR18 *(mất ≤ 5 s)* mà không phạm NFR2 *(không frame nào vượt 50 ms)*. `ARCHITECTURE-SPINE.md#Deferred` và `epics.md:454` đã xếp cả cặp vào **Giai đoạn 2**.

  | Tham số | Giá trị tạm | Lý lẽ *(lý lẽ, không phải phép đo)* |
  |---|---|---|
  | `pool_size` | 4 | Đủ để quan sát được đọc chồng nhau; nhỏ để TRUNCATE không phải chờ nhiều reader |
  | `busy_timeout` | 5 000 ms | Dài hơn một lượt checkpoint bình thường, ngắn hơn ngưỡng người dùng cho là treo |
  | `checkpoint_tick` | 1 s | Độ phân giải của cả hai điều kiện kích hoạt |
  | `idle_before_passive` | 5 s | **Cố ý dài hơn** nhịp flush 2 s của AD-35, để checkpoint không đánh nhau với đường gõ |
  | `wal_threshold_bytes` | 4 MiB | Bằng đúng ngưỡng autocheckpoint mặc định của SQLite *(1000 trang × 4096 B)* mà AC3 vừa tắt — lấy lại đúng số nó bỏ lại, tức không đổi hành vi theo một hướng chưa ai đo |
  | `close_truncate_budget` | 2 s | Trần để `close()` không làm `check:scope` / `check:scope:bundled` đỏ |

  **Đừng đọc chúng như đã hiệu chỉnh**, và đừng để một story sau tưởng chúng đã qua một lượt đo. Doc-comment của `Tuning` và của module đều khai là tạm. **Story 2.4** đo lại cả sáu trên Editor thật.
  → 🔵 2026-10-20 (rà nợ) — một trên sáu số đã đo: lưới sáu điểm NFR18 của Story 2.4 (2026-08-18, 120 mẫu hợp lệ, Ice ký 2026-08-19) thay `wal_threshold_bytes` từ 512 KiB tới 16 MiB; NFR18 trượt ở mọi điểm, đỉnh `.db-wal` ~754 KB nên ngưỡng từ 1 MiB trở lên không bắn, tức không có đánh đổi WAL–NFR18. Năm số còn lại và ba hằng nhịp flush chưa đo; doc-comment "Tạm" ở `core/store/mod.rs` vẫn đúng. **Chủ: Story 2.4.**

## Deferred from: code review of 1-7-tang-ghi-du-lieu-mot-writer-noi-tiep-va-luoc-do-co-phien-ban (2026-08-04)

- 🔴 **`Checkpointer::shutdown()` có thể để luồng nền treo lửng sau khi `close()` đã trả về** — `src-tauri/src/core/store/checkpoint.rs:228`. Đây là đánh đổi CÓ CHỦ Ý và đã ghi rõ trong doc-comment (hết ngân sách ⇒ ghi chẩn đoán rồi thoát, không join, không treo tiến trình). Rủi ro còn lại: luồng nền có thể vẫn đang chạy TRUNCATE (có thể bị chặn tới `busy_timeout` ~5s) sau khi `shutdown()`/`close()` đã trả về ở phía gọi. ~~Hôm nay vô hại vì chỗ gọi DUY NHẤT là `close_global_store()` ở `RunEvent::Exit` (`lib.rs:128`), ngay sau đó tiến trình thoát. Chỉ trở thành rủi ro thật nếu một story sau này thêm luồng "khởi động lại kho mà không thoát tiến trình". Ghi lại cho story đó.~~
  → 🔴 **ĐỔI TRẠNG THÁI 2026-08-06 (Story 1.15): TỪ "VÔ HẠI" SANG "RỦI RO THẬT".** Story 1.15 là chính story đã được cảnh báo trước: `commands::project::replace_open_work` (`lib.rs`) thay `Option<OpenWork>` trong state mỗi khi một Tác phẩm mới được tạo trong CÙNG một phiên — `Store` cũ bị `Drop` (gọi `close()`, tức `Checkpointer::shutdown()`) **giữa chừng tiến trình**, **không** thoát tiến trình. Đây đúng là "luồng khởi động lại kho mà không thoát tiến trình" mà mục này chờ. Rủi ro cụ thể: tạo hai Tác phẩm liên tiếp nhanh trong cùng phiên có thể để lại một luồng checkpoint của Tác phẩm THỨ NHẤT còn chạy TRUNCATE (tới ~5s `busy_timeout`) trong khi Tác phẩm thứ hai đã bắt đầu ghi — hai luồng checkpoint của hai kho KHÁC NHAU nên không tranh chấp dữ liệu, nhưng CPU/I/O chồng lấn chưa được đo. Chưa có test nào ép được ca này (cần dựng đúng nhịp thời gian giữa hai `create_work` liên tiếp). Giao lại cho story đo hiệu năng multi-Work (chưa có chủ) hoặc Story 2.4 (đo `Tuning`). **(Chủ: một story kế tiếp chạm `core/store`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: checkpoint.rs:228-257 Checkpointer::shutdown() vẫn chỉ chờ trong self.budget rồi bỏ qua (không join) nếu hết hạn; không tìm thấy test nào ép hai lần create_work liên tiếp để tạo kịch bản này. **Chủ: Story 2.4.**
  → 🔵 2026-10-20 (rà nợ) — vẫn đúng: `Checkpointer::shutdown()` (`core/store/checkpoint.rs`) bỏ luồng sau ngân sách, không join; đường giữa tiến trình là `replace_open_work` → `swap_locked` → `drop(old)` (`commands/project/mod.rs`), gọi từ sáu lệnh ở `commands/project/wire.rs`. Vẫn chưa có ca ép hai lượt thay kho liên tiếp; Ice giữ cho Story 2.4. **Chủ: Story 2.4.**

## Deferred from: 1-8-phan-giai-cau-hinh-hai-tang (2026-08-04)

- ~~⚠️ **Tầng Tác phẩm chưa từng chạy trên dữ liệu thật.**~~ Nhánh `Some(..)` của cả ba hàm phân giải **có test đầy đủ** *(`scope_contract.rs` cấp dữ liệu tầng Work bằng tay)*, nhưng đường sản phẩm hôm nay **luôn** truyền `None`: `.atproj` và `project.db` là **Story 1.15**, `StoreKind::Project` chưa có `StoreSpec` nào. `ScopeResolver::global_only()` là hàm dựng duy nhất tồn tại và `WorkScope` là một struct rỗng đánh dấu chỗ. **Story 1.15** cắm tầng thật vào; không ba chữ ký không phải đổi.
  → ✅ **ĐÓNG MỘT PHẦN 2026-08-06 (Story 1.15).** `WorkScope` nay mang `work_id` thật; `ScopeResolver::with_work(WorkScope)` là hàm dựng thứ hai, không ba chữ ký `apply_override`/`apply_merge`/`resolve_global_only` không đổi. Đường sản phẩm (`commands::project::create_work`) dựng một `ScopeResolver::with_work(...)` thật mỗi khi một Tác phẩm được tạo — `has_work_tier()` không còn luôn `false` trên đường sản phẩm.
  → ⚠️ **Vẫn còn hở, ghi ra thay vì đóng trọn:** chưa có method phân giải nào (`apply_override`/`apply_merge`/`resolve_global_only`) thật sự được GỌI với dữ liệu tầng Work — Story 1.15 không có bảng nào ở tầng Work để tra (Glossary/TM/Prompt là các epic sau). Resolver tồn tại và phản ánh đúng trạng thái *"đang mở"*, nhưng "phân giải hai tầng trên dữ liệu Work thật" vẫn chờ **Epic 3+**.
- ⚠️ **`src/config/` là một thư mục frontend NGOÀI cây nguồn đã khai.** `ARCHITECTURE-SPINE.md#Structural Seed` chỉ liệt kê `modes/ panels/ layout/ commands/ tokens/ i18n/`. Lý do chấp nhận, ghi ra để lượt review phân xử chứ không tự coi là đã duyệt: nó **không phải một khái niệm miền mới** mà là **adapter IPC phía webview** *(một `invoke`, một `try/catch`, không quy tắc nào)*; đặt nó vào `src/commands/` sẽ kéo `@tauri-apps/api` vào một thư mục mà ba phép kiểm hành vi nạp bằng **Node thuần** (§Bẫy 6), đặt vào `src/modes/` thì sai khái niệm. *(Mặc định của story, Ice ký 2026-08-04.)* **(Chủ: Winston — architect.)**
- ⚠️ **Đường hiển thị lỗi kho chưa chạy trong webview thật** — xem mục đã cập nhật ở §*Deferred from: code review of 1-7* (*"Lỗi mở kho hôm nay chỉ ra `stderr`"*). Nghiệm thu cần một `$APPDATA` chỉ-đọc; **Story 1.15 vẫn KHÔNG đóng được mục này** — môi trường triển khai của nó không có công cụ GUI automation, xem ghi chú 2026-08-06 ở mục gốc. **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 1-9-dung-du-lieu-tu-dien-lop-nen (2026-08-04)

- 🔴 **Lưới thay thế cho `bundle.resources`/`dict/*.db` — chủ sở hữu: Story 10.1.** **(Chủ: Story 10.1.)** Task 10 của story này gỡ `$RESOURCE/dict/**` khỏi `assetProtocol.scope` (Ice chốt 2026-08-04, đóng `deferred-work.md §*Deferred from: code review of 1-2-scaffold-du-an-va-khoa-pham-vi-filesystem-pham-vi-mang (2026-08-03)*`+`:57`) vì webview không bao giờ đọc tệp từ điển — `rusqlite` mở tệp bằng đường dẫn hệ thống, không qua asset protocol. Hệ quả: từ hôm nay đến Story 10.1, **không còn dòng nào trong `tauri.conf.json` nhắc tới `dict`**, tức lưới cũ *"ship một bản không có byte từ điển nào thì phải lộ ra ở đâu đó"* mất chỗ bấu — `config_invariants.rs` không còn gì để kiểm về việc `dict-core.db` có được đóng gói hay không. **Story 10.1 phải làm hai việc cùng lúc, không phải một:** (1) thêm `dict/*.db` vào `bundle.resources` của `tauri.conf.json`; (2) thêm một test khẳng định nó **có mặt** trong cấu hình đóng gói — nếu chỉ làm (1) mà không làm (2), lỗ hổng lưới lặp lại y hệt mục đã đóng ở đây.
  → 🔄 **Cập nhật sau Story 1.10 (2026-08-05): phạm vi giờ là BA tệp, không phải một.** `dict-core.db` + `dict-thieu-chuu.db` + `dict-vietphrase.db` — cả ba phải vào `bundle.resources`, và test khẳng định "có mặt" (2) phải khẳng định cả ba, không chỉ base. **Đánh dấu KHÔNG đóng** — vẫn là việc của Story 10.1.
  → 🟡 2026-10-12 (Story 10.1) — phạm vi nay BỐN tệp (thêm `dict-tran-van-chanh.db`). Từ điển vào bản cài qua lớp phủ `src-tauri/tauri.release.conf.json` (`"resources/dict/*.db": "dict/"`), chỉ `release.yml` truyền, vì glob rỗng làm `tauri-build` lỗi `GlobPathNotFound` mà job `check` không có `.db`. `config_invariants.rs` khẳng định lớp phủ có đúng bốn tên lấy từ `dict-manifest.toml`, cấu hình gốc không nhắc `dict`, và mọi `tauri build` trong `release.yml` truyền lớp phủ; `scripts/inspect-release.mjs` đỏ khi bản cài thiếu một tệp hay sai sha. Đối chứng: làm rỗng lớp phủ ⇒ ca canh nó đỏ. Bản `.app` debug dựng tại máy với lớp phủ có đúng bốn tệp. Còn thiếu: lượt `release.yml` đầu tiên chứng bốn tệp trong `.dmg` và `.msi` thật (nửa Windows chưa từng chạy). **Chủ: Story 10.1.**
- ⚠️ **`ARCHITECTURE-SPINE.md` (AD-23, dòng ~316) còn liệt kê `$RESOURCE/dict/**` bằng chữ — ĐANG LỆCH khỏi `tauri.conf.json` kể từ Task 10 của story này.** Dev không sửa tài liệu quy hoạch (tiền lệ quyết định #3 của Ice ở Story 1.3); sửa AD-23 là việc riêng của Ice. Ai đọc AD-23 trước khi đọc cấu hình thật sẽ hiểu sai rằng `dict` vẫn còn trong scope. **(Chủ: Winston — architect.)**

## Deferred from: correct-course — đường tiếng Anh (2026-08-05)

- 🔵 **PHÁT HIỆN MỚI của lượt AD-44 (2026-08-05) — đo thật, không suy luận: `FR40` trên đường TỪ ĐIỂN không cần stemming, và chữ HOA mới là lỗ thật.**
  - **Stemming mua được ~0 recall.** Thứ phủ FR40 là một **tính chất của corpus**: Wiktionary đã có sẵn mọi dạng biến thể làm **đầu mục riêng** — mẫu **16/16** có mặt, **gồm cả bất quy tắc** `went` · `gone` · `children` · `happiest`, thứ stemming về nguyên tắc **không bao giờ** làm được. Quy mô: **7.656** đầu mục `-ing` · **8.855** `-ed` · **19.616** `-s` · **228** `-est` trên **119.039**. *(Dữ kiện phụ, yếu hơn: ba dạng stem Porter kinh điển tra vào `dict-core.db` cho **0** hàng — `dictionari` · `studi` · `happi`; `run` cho 1. ⚠️ **Số hàng là đo thật, nhưng ba CHUỖI stem đó chưa chạy qua stemmer mà sản phẩm sẽ dùng** — ghi rõ trong AD-44 ③.)*
  - 🔴 **Lỗ chữ HOA, chưa tài liệu nào ghi:** `headword='running'` ⇒ **1** hàng nhưng `headword='Running'` ⇒ **0**. Bôi đen một từ ở **đầu câu** là thao tác thường ngày và nó trả rỗng không báo gì — đúng lớp lỗi FR39/AD-26 tồn tại để chặn. **1.635** đầu mục en mang chữ hoa có nghĩa (`API` · `Wikipedia` · `English`) và **184** nhóm chỉ khác nhau ở chữ hoa ⇒ hạ chữ thường phải là **THÊM** khoá, không phải **THAY**.
  - ⇒ **Hệ quả cho Story 1.11b:** `Matcher` của 1.12 **không còn là điều kiện chặn** — 1.11b không gọi nó. **Story 1.12 vẫn dựng Matcher đầy đủ** cho Glossary (FR51) và TM (FR61), nơi thuật ngữ do **người dùng tự viết** nên corpus không mang tính chất trên và stemming thật sự đáng tiền *(ranh giới này đã ghi vào Rule của AD-17)*.
  - 🟡 **`epics.md` ĐANG LỆCH khỏi AD-44 ở hai chỗ — chủ sở hữu: John (PM), Winston không sửa `epics.md`.** **(Chủ: John — PM.)** *(a)* Mục Story 1.11b `:1478` ghi *"biến thể hình thái **dùng `Matcher` của AD-17**, không cài riêng một bản thứ hai"* — AD-44 ③ nay nói đường **từ điển** không gọi Matcher, và ghi số đo làm lý do. Câu đó nên đổi thành *"tập khoá `{nguyên văn, hạ chữ thường}`"* cộng một AC cho lỗ chữ HOA *(`Running` ⇒ 0 hàng)*. *(b)* Cùng mục còn ghi 🔴 *"CHẶN: cần một AD mới… chủ sở hữu Winston"* — **nay đã giao**, dòng chặn nên gỡ. **Hệ quả thứ tự:** lý do đảo `1.12` lên trước `1.11b` *(Ice chốt 2026-08-05, vì 1.11b cần Matcher)* nay **không còn**; thứ tự trong `sprint-status.yaml` và `epics.md` chưa ai đổi, nên `bmad-create-story` sẽ tự chọn `1-11b` — và **đó nay là lựa chọn đúng**.
  - 🟡 **Việc tầng PRD, không tự sửa:** `prd.md` FR40 phát biểu yêu cầu **bằng cơ chế** *(*"nhận diện biến thể hình thái"* + ghi chú stemming/lemmatization)*. Trên đường **từ điển**, cơ chế thật là *"corpus có sẵn mọi dạng biến thể"*, và nó phủ **rộng hơn** stemming. Chủ sở hữu: **John (PM)** — cân nhắc tách FR40 thành *(a)* tra cứu từ điển và *(b)* khớp Glossary/TM, vì hai vế nay có hai cơ chế và hai giới hạn khác nhau. `AD-26` tên đầy đủ là *"Ba nhánh truy vấn **tiếng Trung**"* và cả ba nhánh đều là cơ chế cho chữ Hán: tra chính xác đầu mục *(dùng được cho EN)* · chuỗi con 1–2 ký tự qua `char_idx` *(**vô dụng** với tiếng Anh)* · chuỗi con 3+ ký tự qua FTS5 `trigram` *(chạy được nhưng không phải hình dạng đúng)*. Tiếng Anh cần **exact + stemming** *(FR40, `Matcher` của AD-17)*, không phải truy vấn chuỗi con ký tự. Cần một AD nêu rõ chiến lược truy vấn theo ngôn ngữ, và nêu rõ **ranh giới**: chỗ nào là "mã riêng cho từng ngôn ngữ" **được phép** *(chiến lược truy vấn)* và chỗ nào **cấm** *(cổng `DictionarySource`, AD-10)*.
  🔄 **CẬP NHẬT 2026-08-05 sau Story 1.10b — con số nay là ĐO ĐƯỢC trên `dict-core.db` thật, không còn là mũi thăm dò:** nguồn `viwiktionary-en` đóng góp đúng **9** cặp `char_idx` trên **119.039** đầu mục = **0,0076%**. `char_idx` tổng của tệp là **1.341.179**, tức lớp tiếng Anh chiếm **0,00067%** của chỉ mục đó. ⇒ **`AD-26` nhánh 2 KHÔNG áp được cho tiếng Anh** — đây là dữ kiện, không phải suy đoán. *(SQL tái lập: `SELECT COUNT(*) FROM char_idx c JOIN dict_entry e ON e.id=c.entry_id JOIN dict_source s ON s.id=e.source_id WHERE s.code='viwiktionary-en';`)*
- 🟡 **Kiểm Panel Lookup có hình dạng hiển thị cho mục từ TIẾNG ANH chưa — chủ sở hữu: Sally (`bmad-ux`).** `EXPERIENCE.md` và `DESIGN.md` dựng quanh mục từ tiếng Trung *(tab Hán Việt, âm đọc, bộ thủ)*. Mục tiếng Anh có hình dạng khác: từ loại + nghĩa tiếng Việt + ví dụ, không có Hán Việt, không có tab chữ Hán. Nếu Panel Lookup chưa có biến thể cho hình dạng đó, Story 1.11b sẽ phải tự chế — và tự chế ở tầng story là đúng cách một bất nhất giao diện ra đời.
  → ⚠️ **KHÔNG ĐÓNG — Ice chốt 2026-08-06 (Story 1.17): TẠM dùng mặc định của story, không phải chữ ký UX.** `LookupRecord.vue` dùng **cùng một cấu trúc khối** cho mục tiếng Anh và tiếng Trung — chỉ khác token đầu mục (`lookup-headword` họ `read`, không chữ Hán 34px của mockup). Đây là một lựa chọn **tự chế ở tầng story**, đúng thứ mục này cảnh báo là "cách một bất nhất giao diện ra đời" — chủ sở hữu **vẫn là Sally**, mục này **vẫn mở**.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: LookupRecord.vue dùng một cấu trúc khối chung cho mục Anh và Trung (token lookup-headword họ read); Ice chốt 2026-08-06 (Story 1.17) đây là mặc định tạm, không phải chữ ký UX, chủ sở hữu là Sally. **Chủ: Sally.**

## Deferred from: code review of 1-11b-duong-tra-cuu-tieng-anh (2026-08-05)

- **Ngưỡng độ dài nhánh (`chars().count()`) đếm code point Unicode, không đếm cụm ký tự hiển thị (grapheme cluster)** (`src-tauri/src/core/dict/mod.rs:242`) — văn bản chuẩn hoá NFD (vd. clipboard macOS với dấu tổ hợp) có thể đẩy một truy vấn qua lằn ranh nhánh (`CharIdx`/`FtsTrigram` ở đường zh, `NoBranchQueryTooShort`/`FtsTrigram` ở đường en) sai lệch so với số ký tự người dùng cảm nhận đã gõ. Phép đo kế thừa nguyên xi từ ngưỡng zh của Story 1.11; story 1.11b áp dụng cùng cách đo cho ngưỡng en mới chứ không tạo ra vấn đề. Sửa đòi một quyết định chuẩn hoá Unicode chung cho cả hai đường — thuộc tầng kiến trúc, không phải một lượt vá cục bộ. **(Chủ: một story kế tiếp chạm `core/dict`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src-tauri/src/core/dict/mod.rs dòng 40, 303-315: pick_branch vẫn đo ngưỡng nhánh bằng query.chars().count(), đếm code point Unicode, không phải grapheme cluster; chưa có chuẩn hoá NFC/NFD. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.3.**
  → 🟡 chuyển chủ 2026-09-26 (Story 11.3) — một họ NFC/NFD + cụm ký tự hiển thị (grapheme cluster), cùng gốc với L568/`core/matching` (đã ở Story 7.6) và L7753/dict+Library FTS bên dưới — không vá cục bộ ở đây, tránh ba hành vi chuẩn hoá Unicode độc lập cho cùng một dự án (đúng điều Consistency Conventions của AGENTS.md muốn tránh). Chủ: Winston — một AD chọn dạng chính tắc (NFC, theo khung ở L7753) và chỗ chuẩn hoá (lập chỉ mục / truy vấn / cả hai), phối hợp với Story 7.6.

## Deferred from: 1-12-matcher-dung-chung (2026-08-05)

- 🔵 **Sơ đồ mermaid của AD-13 còn cạnh `dict --> matching` — LỆCH khỏi thân Rule của AD-17. Chủ sở hữu: Winston (architect).** **(Chủ: Winston — architect.)** `ARCHITECTURE-SPINE.md:189` vẽ một cạnh phụ thuộc từ `dict` sang `matching`. Sơ đồ đó vẽ **trước** lượt sửa Rule của AD-17 ngày 2026-08-05, và nay mâu thuẫn với chính **thân Rule** ở `:236`: *"AD này nói mọi nơi cần khớp ngôn ngữ dùng chung MỘT cài đặt — nó KHÔNG nói mọi đường đều phải gọi Matcher. Đường tra cứu **từ điển** tiếng Anh không gọi."* **Không chặn Story 1.12** *(dev theo thân Rule, và Story 1.11b đã giao xong đường tra cứu tiếng Anh mà không gọi Matcher một lần nào)*, nhưng nó sẽ làm lệch **mọi lượt đọc kiến trúc sau** — sơ đồ là thứ người ta đọc trước, thân Rule là thứ người ta đọc sau. Mệnh đề đúng nay được cưỡng chế bằng cổng `tests/matching_boundary.rs::the_dictionary_lookup_path_never_calls_the_matcher`, kèm thông báo assert nêu đích danh AD-17 `:236` và AD-44 ③.
- 🔵 **AD-44 ③: bảng phỏng đoán Porter NAY CÓ SỐ ĐO THẬT — chủ sở hữu: Winston (architect), dev không sửa `ARCHITECTURE-SPINE.md`.** **(Chủ: Winston — architect.)** `:616` ghi ⚠️ *"ba chuỗi stem đó lấy từ hành vi kinh điển của Porter chứ **chưa chạy qua stemmer mà sản phẩm sẽ dùng** […] ai muốn mở lại câu hỏi stemming thì việc đầu tiên là **chạy stemmer thật và thay bảng này bằng số đo**"*. Story 1.12 là lượt đầu tiên có stemmer thật trong cây mã, và đã chạy `tantivy_stemmers::algorithms::english_porter_2` trên đúng bốn chuỗi AD-44 nêu:

  | Đầu vào | AD-44 ③ phỏng đoán | **Đo thật** | Trùng? |
  |---|---|---|---|
  | `dictionary` | `dictionari` | `dictionari` | ✅ |
  | `study` | `studi` | `studi` | ✅ |
  | `happy` | `happi` | `happi` | ✅ |
  | `run` | *(1 hàng, không nêu chuỗi)* | `run` | ✅ |

  ⇒ **Phỏng đoán của AD-44 ③ ĐÚNG 3/3 chuỗi nó nêu.** Kết luận của ③ *(stemming không nằm trên đường nóng tra từ điển)* **không** bị lật bởi số đo — nó **được củng cố**: ba chuỗi stem đó đúng là thứ sẽ được tra, và chúng đúng là cho **0** hàng trên `dict-core.db`. Món nợ đo đạc ở `:616` nay **đóng được**; ⚠️ nội dung sửa là của Winston.
- 🟡 **`find_terms` là O(số thuật ngữ × độ dài văn bản) — không chỉ mục ngược, không cache. Chủ sở hữu: Story 3.4 / 7.5.** Story 1.12 cố ý không dựng cả hai *(§Ranh giới phạm vi: chúng thuộc 7.5/7.6 và phụ thuộc dữ liệu thật)*. Với một Glossary vài trăm thuật ngữ trên một segment vài trăm ký tự thì hình dạng hiện tại thừa đủ; với một Glossary vài nghìn thuật ngữ trên **cả chương**, nó cần đo lại trước khi đặt lên đường gõ *(NFR2 = 50 ms mỗi frame)*. **Chưa đo** — chưa có người tiêu thụ nào để đo trên đó, và một con số đo trên đầu vào tự bịa là một con số không dùng được.
  → 🟡 **ĐO 2026-08-21 (Story 3.4) — con số THẬT, và nó KHÔNG nằm dưới trần NFR2 ở quy mô
  Chương lớn nhất có thật. Cửa ASK-FIRST của story này (§Boundaries) kích hoạt — quyết định
  chỉ mục ngược/cache thuộc về Ice, KHÔNG tự chọn ở đây.**

  Đo `marks_for_source_text` (gồm cả hai lượt `load_tier` + `apply_override` + `find_terms` +
  phân xử chồng nhau + quy đổi điểm mã — toàn bộ đường mà một lượt khớp thật đi qua, không chỉ
  riêng `find_terms`), `cargo test --release` *(`[profile.release]` không đổi một dòng)*,
  `rustc 1.97.1`, macOS/darwin 24.6.0, Intel i9-9980HK, 6 lượt/điểm đo, mỗi lượt một tiến
  trình `Jieba` đã hâm sẵn (`warm_jieba_for_source_lang` gọi trước vòng đo, đúng đường sản
  phẩm). Glossary **5.000 thuật ngữ tiếng Trung** *(dựng từ tổ hợp 3 ký tự trên một bảng 28
  ký tự — CỐ Ý đặc để mô phỏng ca XẤU HƠN mức thường: nhiều thuật ngữ chia sẻ tiền tố/hậu tố
  nên số lượt khớp chồng nhau cần phân xử cao hơn một Glossary tên riêng thật; số dưới đây là
  một **cận trên**, không phải một con số "điển hình")*:

  | Cỡ Chương (ký tự) | Trung vị (ms) | Thấp nhất | Cao nhất |
  |---:|---:|---:|---:|
  | 3.000 | 23,6 | 22,9 | 25,5 |
  | 10.000 | 55,5 | 49,9 | 57,0 |
  | 20.000 | 93,9 | 90,1 | 104,7 |
  | **48.640** *(Chương lớn nhất có thật — `commands/segment.rs:1111`, 9.850 câu)* | **214,0** | 194,1 | 248,5 |

  ⇒ **Vượt trần NFR2 (50 ms) ngay từ 10.000 ký tự** (55,5 ms), và **~4,3×** trần đó ở quy mô
  Chương lớn nhất có thật (214,0 ms so với 50 ms). Đây là số đo trên một đầu vào DỰNG, không
  phải một Glossary/Chương người dùng thật — nhưng nó không còn là *"chưa có người tiêu thụ
  nào để đo trên đó"* nữa: Story 3.4 **là** người tiêu thụ đó, và con số nói *có* vấn đề ở quy
  mô lớn, không nói *không có gì cần lo*.

  🔴 **Ice ký hai điều TRƯỚC khi bất kỳ ai thêm chỉ mục ngược/cache:** ① đây đúng là điều kiện
  ASK-FIRST mà chính spec Story 3.4 đã đặt tên trước *("Nếu phép đo `find_terms` trên một
  Glossary vài nghìn mục cho thấy cần chỉ mục ngược hoặc cache — đo trước, chốt sau")* — Story
  3.4 dừng lại ở việc ĐO, không tự chọn kiến trúc; ② số đo phụ thuộc **thời điểm gọi**: nếu nửa
  giao diện (3.4b, còn hoãn) chỉ gọi hàm này khi Chương đang mở (không phải mỗi khung hình gõ),
  214 ms một lần trên một thao tác đã chấp nhận độ trễ có thể chấp nhận được — NẾU nó gọi lại
  trên MỖI PHÍM GÕ (khớp lại theo thời gian thực khi biên tập) thì 214 ms là một hồi quy NFR2
  thật. **Câu hỏi cần Ice trả lời trước Story 3.4b:** tần suất gọi lại của nửa giao diện là gì
  — mở Chương một lần, hay mỗi lượt gõ? Câu trả lời đó quyết định cache có cần hay không nhiều
  hơn chính con số ms ở trên.

  → 🔴 **ICE KÝ 2026-08-21 tại cửa ASK-FIRST của Story 3.4: DỪNG Ở ĐO, không thêm chỉ mục
  ngược và không thêm cache trong story này.** Lý do là điều kiện, không phải khẩu vị: thiết kế
  một cache phụ thuộc **tần suất gọi lại**, mà tần suất đó do Story 3.4b định — dựng cache hôm
  nay là dựng một cơ chế vô hiệu hoá cho một chỗ gọi **chưa tồn tại**, đúng cái bẫy mà `:243`
  đã ghi thành chữ cho chính `ScopeResolver` *("một cơ chế như vậy sẽ sai theo đúng cách mà
  không test nào bắt")*. Ba hàm liên quan đều **thuần**, nên thêm cache về sau là một lượt sửa
  cục bộ chứ không phải một lượt mổ.
  ⚠️ **Mục này ở lại MỞ và nó là điều kiện khởi hành của Story 3.4b** — 3.4b không được vào
  đường nóng mà chưa trả lời câu hỏi tần suất ngay trên. **(Chủ: Story 3.4b.)**
  → 🔵 **CÂU HỎI KHỞI HÀNH ĐÃ CÓ TRẢ LỜI 2026-08-21 (Ice ký, qua `correct-course`): MỘT lượt
  mỗi lần mở Chương, cộng một lượt làm mới khi Glossary đổi hoặc khi segment gộp/tách. KHÔNG
  một lượt nào trên đường gõ.** ⇒ 214 ms **không** rơi vào khung hình gõ ⇒ NFR2 **không** bị
  phá ⇒ **không** chỉ mục ngược, **không** cache. Vế **CÒN NỢ, và nó không phải vế trên**: cặp
  số **mở Chương** — đường đó nay chở CẢ lượt hâm `Jieba` (~243 ms) LẪN lượt khớp (214 ms ở
  Chương lớn nhất có thật), và chưa ai đo tổng. Điều kiện khởi hành của 3.4b **đóng**; món nợ
  **ĐO ở lại MỞ**, nay là một AC của `epics.md` §Story 3.4b. **(Chủ: Story 3.4b.)**
  → 🟡 **ĐO 2026-08-21 (Story 3.4b) — cặp số LẠNH/ẤM đo được ở TẦNG RUST (`warm_jieba_for_source_lang`
  + `marks_for_source_text`, cùng Glossary 5.000 mục · Chương 48.640 ký tự của bảng gốc),
  KHÔNG PHẢI một lượt "mở Chương" đo trên webview thật.** `cargo test --release`, `rustc
  1.97.1`, cùng máy/CPU với bảng gốc (Intel i9-9980HK, macOS/darwin 24.6.0), 4 tiến trình
  RIÊNG (mỗi tiến trình là một `Jieba` "trinh", đúng nghĩa LẠNH của một lượt khởi động app):

  | Tiến trình | Hâm Jieba (ms) | Khớp LẦN ĐẦU (ms) | **LẠNH tổng (ms)** | Khớp LẦN HAI, Jieba đã ấm (ms) |
  |---:|---:|---:|---:|---:|
  | 1 | 204,2 | 231,9 | **436,1** | 198,0 |
  | 2 | 195,8 | 186,1 | **381,9** | 180,3 |
  | 3 | 206,7 | 215,3 | **422,0** | 168,6 |
  | 4 | 174,5 | 176,9 | **351,4** | 217,8 |

  ⇒ **LẠNH (lượt mở Chương đầu tiên của một phiên): 351–436 ms, trung vị ~402 ms.** **ẤM (mọi
  lượt mở Chương sau đó trong CÙNG phiên, kể cả Chương khác — `Jieba` chỉ hâm một lần):
  169–218 ms, trung vị ~189 ms** — số này khớp cùng bậc với 214 ms đã đo ở `:424` (cùng hàm,
  cùng cỡ input), chênh lệch nằm trong nhiễu đo tay.

  ⚠️ **Vế CHƯA đo, ghi ra thay vì để tưởng đã đủ:** bốn số trên là chi phí THUẦN RUST
  (`ScopeResolver::apply_override` + `find_terms` + hâm `Jieba`), KHÔNG gồm: (a) `read_open_chapter`
  + `read_open_chapter_segments` (hai lệnh IPC ĐANG có, chạy TRƯỚC lượt khớp trên cùng đường
  mở Chương); (b) chi phí serialize `Vec<GlossaryMarkWire>` qua IPC bridge của Tauri; (c) lượt
  `glossaryMarksBySegment` (TS, thuần, đo được bằng `vitest` nhưng CHƯA đo trên 9.850 segment
  thật); (d) thời gian Vue render lại DOM sau khi `glossaryMarks.value` đổi. Bốn vế đó CỘNG
  DỒN vào đúng "cặp số mở Chương" mà người dùng CẢM NHẬN được — số 402/189 ms ở trên là một
  **sàn dưới** của con số đó, không phải chính con số đó.
  ⇒ **Đủ để đóng câu hỏi kiến trúc** (không lượt khớp Glossary nào rơi vào khung hình gõ, cả
  hai đầu LẠNH/ẤM đều dưới 500 ms — một thao tác CHẠY MỘT LẦN mỗi lần mở Chương, không phải
  đường nóng NFR1/NFR2). **CHƯA đủ để đóng câu hỏi trải nghiệm** ("mở Chương có cảm thấy chậm
  không") — vế đó cần một phiên nghiệm thu tay trên bản dựng đóng gói, ghi lại ở mục MỚI dưới
  đây (`## Deferred from: 3-4b-…`). **(Chủ: Story 3.4b — vế trải nghiệm, tiếp tục mở.)**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Câu hỏi kiến trúc đã đóng (Ice ký 2026-08-21, không cache); đo Rust thuần LẠNH 351-436ms / ẤM 169-218ms đã có, đúng theo hướng dẫn của chính mục nó; còn thiếu: Phiên nghiệm thu tay trên bản dựng đóng gói macOS chưa chạy; deferred-work.md:5156-5178 vẫn ghi mở, chứ Story 3.4b đã done nhưng không ai làm. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ: vế kiến trúc đã đóng từ 2026-08-21, vế còn lại là một phiên nghiệm thu tay trên bản dựng đóng gói macOS ("mở Chương có cảm thấy chậm không") — việc chỉ Ice làm được. **Chủ: Epic 11.**

## Deferred from: code review of 1-12-matcher-dung-chung (2026-08-05)

- **Văn bản chuẩn hoá NFD (dấu tổ hợp, vd. một số nguồn clipboard macOS) tokenize/stem khác với văn bản NFC cùng nội dung ở đường `En` của `core/matching/`** (`char::is_alphanumeric` trong `tokenize` và `to_lowercase` trong `normalize` đều không chuẩn hoá NFC/NFD trước khi xử lý) — cùng lớp vấn đề chuẩn hoá Unicode đã ghi nhận cho một module khác ở mục *§Deferred from: code review of 1-11b-duong-tra-cuu-tieng-anh* phía trên (`core/dict/mod.rs:242`, kế thừa từ Story 1.11). Sửa đòi một quyết định chuẩn hoá Unicode chung cho toàn dự án — thuộc tầng kiến trúc, không phải một lượt vá cục bộ ở module này. **(Chủ: một story kế tiếp chạm `core/matching`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src-tauri/src/core/matching/mod.rs: tokenize (dòng 252) dùng char::is_alphanumeric và normalize (dòng 333-338) dùng str::to_lowercase, cả hai vẫn không chuẩn hoá NFC/NFD trước khi xử lý. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 7.6.**
  → 🔵 Chủ chuyển 2026-10-03 (Story 7-6, Ice chọn B: không chuẩn hoá trong story này): hàng `café` NFD/NFC của `tests/tm_contract.rs::glossary_and_tm_catch_exactly_the_same_variants_in_both_directions` ghi rằng cả Glossary lẫn TM đều không bắt; khi AD chuẩn hoá hạ cánh, hai người tiêu thụ đổi cùng lúc (cạnh các mục NFC/NFD dưới `§Deferred from: code review of 1-11b-duong-tra-cuu-tieng-anh (2026-08-05)` và `§Deferred from: 5-9-tim-kiem-full-text-xuyen-library — vòng review (2026-08-29)`). **Chủ: Winston.**

## Deferred from: 1-14-khung-bon-panel (2026-08-06)

- 🔴 **BỐN NGƯỠNG MÀN HÌNH HẸP của UX-DR15 KHÔNG đóng ở đây — chủ sở hữu là Story 4.12. **(Chủ: Story 4.12.)** `epics.md:1617` cấm tường minh: *"ngưỡng kích thước cụ thể đóng ở Story 4.12, không đóng ở đây"* và *"không được cài cơ chế ẩn theo cách khiến Story 4.12 phải mổ lại bố cục"*. Story này giao **CƠ CHẾ**: `SACRIFICE_ORDER` · `NEVER_SACRIFICED` · `nextToSacrifice()` · `nextToRestore()` ở `src/layout/workspaceLayout.ts` — **hàm thuần**, không đọc `window.innerWidth`, không một `matchMedia` nào trong toàn `src/**`. `scripts/check-layout.mjs` Kiểm A cưỡng chế ba mệnh đề của AC7 trên **cả 16 tập con** của bốn panel. ⇒ 4.12 **chỉ phải nối ngưỡng vào**.
  ⚠️ Vế *"Tra cứu rút về THANH TRẠNG THÁI, không bao giờ mất hẳn"* **chưa cài** — `panel.lookup` hôm nay chỉ **nhường**. Đừng đọc `SACRIFICE_ORDER` thành *"Tra cứu được phép biến mất"*. Cũng thuộc **Story 4.12**; ngăn kéo cũng vậy.
  ⚠️ **Sự thật đã có mà 4.12 sẽ đụng:** `tauri.conf.json:19-20` khai `minWidth: 960` · `minHeight: 600`, nên ngưỡng *"< 860 rộng ⇒ báo không hỗ trợ"* của UX-DR15 **không đến được bằng cách kéo cửa sổ** trên cấu hình hôm nay. Story này không sửa `tauri.conf.json` *(`deferred-work.md` [D4], Ice chốt lần thứ tư)* — ghi ra để 4.12 quyết **một lần**.
  → 2026-10-06 (Story 4.12 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.
  → 2026-10-13 (correct-course `change-hoan-thien-giao-dien-theo-mockup`, đề xuất 7) — vế "Tra cứu rút về thanh trạng thái" ở tầng rất hẹp là dòng A20, do Story 12.7 dựng. **Chủ: Epic 12.**
- 🔴 **Vế THỊ GIÁC của story CHƯA đo trên WKWebView, và ca Windows chưa đo.** Bảng 35 ca của §Debug Log References chạy trên **Blink/Chromium (Playwright headless), macOS 24.6 arm64**. Lượt `npm run tauri dev` **có chạy** và nghiệm thu **AC4** *(vòng lưu → đóng → mở lại → khôi phục, trong WKWebView thật với IPC thật)* — nhưng nó **không** nghiệm thu bố cục, khe 2px, kéo–thả hay vòng xoay focus, vì không có đường lái cửa sổ native. **Đừng viết "tương đương" bằng suy luận.** Bàn giao **Story 1.3 / 10.9**, nơi đã có lượt runner hai nền tảng để bấu vào. *(Tiến bộ so với Story 1.6: cổng 1420 lần này **rảnh**, nên `tauri dev` chạy được — giới hạn còn lại là lái GUI, không phải hạ tầng.)* **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- ⚠️ **Preset do NGƯỜI DÙNG đặt tên chưa có đường vào — Story 1.21.** `ScopeKind::LayoutPreset` *(`GlobalOnly`)* và `BootstrapConfig.layout_presets` đã có từ Story 1.8 và story này **không** ghi vào chúng: hai preset trên là hằng số ở frontend. 🔴 Và **KHÔNG dựng thanh chuyển phạm vi Toàn cục/Tác phẩm cho preset** — `kinds.rs:36` gọi tên đích danh cái bẫy đó.
  → 🔴 **ĐỔI CHỦ 2026-08-11 — Story 1.21 TRẢ LẠI món nợ này, và Ice ký.** Lý do đo được: `epics.md:1579-1581` giao FR17/FR18 cho **Story 1.14**, còn `epics.md:1883` giao Story 1.21 **đúng FR22**; một màn quản lý preset đặt tên có **0 AC** ở cả hai chỗ. Dựng một bề mặt cho `ScopeKind::LayoutPreset` trong story phím tắt là thêm một năng lực không AC nào yêu cầu — đúng thứ §KHÔNG-LÀM của mọi story lớn trong dự án này từ chối.
  ✅ Vế *"không dựng thanh chuyển phạm vi"* thì Story 1.21 **có** tuân, và tuân cho chính bề mặt của nó: mockup `settings.html:243-248` vẽ hai nút `Toàn cục`/`Tác phẩm` cho **phím tắt**, và story thay chúng bằng đúng một câu (`shortcuts.scope_note`, nguyên văn `settings.html:246`). Tiền lệ đã có; story sau của preset chép nó.
  **Chủ mới: chưa gán — nêu ở retrospective Epic 1.** **(Chủ: một story quản lý preset đặt tên tiếp theo.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: _bmad-output/implementation-artifacts/1-21-phim-tat-cau-hinh-lai-duoc.md dòng 188, 679: Story 1.21 (in-progress) xác nhận TRẢ LẠI món nợ preset đặt tên, ghi "Chưa gán — nêu ở retrospective Epic 1"; epic-1-retro-2026-08-11.md không có dòng nào nhắc preset/LayoutPreset. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.7.**
  → 2026-09-29 (Story 11-7 lô A) — chuyển chủ: cần một FR/AC cho preset đặt tên trước khi dựng; khung Cài đặt nay chỉ hiện mục có thân, nên mục `layout` sẽ vào đó khi có story. **Chủ: John.**

## Deferred from: 1-15-tac-pham-tren-dia-va-duong-vao-van-ban-toi-thieu (2026-08-06)

- ⚠️ **Sáu số `Tuning` của Story 2.4 nay càng khó đo hơn: một phiên có thể chạy HAI kho cùng lúc** (`global.db` + `project.db` của Tác phẩm đang mở) — mỗi kho tự mang luồng checkpoint + pool 4 kết nối riêng. Chưa có phép đo nào về tranh chấp CPU/I/O giữa hai luồng checkpoint chạy song song trên cùng một tiến trình. **Story 2.4** đo lại cả sáu số trên Editor thật, nay nên đo trong ĐÚNG kịch bản hai kho, không phải một kho đơn lẻ. **(Chủ: Story 2.4.)**
  → 🔵 2026-10-20 (rà nợ) — lưới sáu điểm chạy trên một kho (`project.db`); AC10 của Story 2.4 (hai kho, checkpoint chồng pha) chưa đo, chưa có ca hay bàn đo nào cho hai luồng checkpoint song song. **Chủ: Story 2.4.**
- ⚠️ **`ports::ProjectStore` được khai (AD-2, Task 3) nhưng CHƯA CÓ CÀI ĐẶT nào** — cùng hoàn cảnh `TranslationProvider` (Epic 4). `commands::project` gọi thẳng `Option<&Store>`/`&Path` (khuôn `commands::config`), không qua cổng này. Cắm một `impl ProjectStore` thật là việc của epic đầu tiên cần trừu tượng hoá trên "một Tác phẩm đã mở" (ứng viên: Epic 2 Editor, Epic 3 Glossary). **(Chủ: Epic 4.)**
- ⚠️ **Đường "Dán văn bản" và ba điểm vào của Quyết định #1 (ô nhập đường dẫn, vùng kéo-thả) KHÔNG có mockup nào trong 29 tệp quy hoạch.** Giao diện `LibraryMode.vue` của story này được suy ra từ `.field`/`.dlg` của `mockups/library-and-import.html` + §Voice and Tone, không sao chép một thiết kế đã duyệt. Cùng khoảng trống mà story đã nêu cho Sally ở §Câu hỏi cho Ice — chưa có lượt thiết kế thị giác chính thức cho ba điểm vào này. **(Chủ: story kế tiếp dựng "Dán văn bản"/kéo-thả.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Thư mục mockups/ vẫn đúng 29 tệp .html, không tệp nào riêng cho luồng dán văn bản/kéo-thả của LibraryMode.vue; chỉ có library-and-import.html chung chung. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — không phải lỗi hành vi, là khoảng trống ký duyệt UX: `LibraryMode.vue` chưa có mockup riêng cho ô "Dán văn bản"/kéo-thả, chỉ suy ra từ `library-and-import.html` + §Voice and Tone. Không sửa mã ở 11.6. **Chủ: Sally.**

## Deferred from: code review of 1-15-tac-pham-tren-dia-va-duong-vao-van-ban-toi-thieu (2026-08-06)

- ⚠️ **Trần nhập 100 MB là một con số TẠM, chưa ai đo** — `core::segment::import::MAX_IMPORT_BYTES`, Ice chốt 2026-08-06 ở lượt code review. Nó tồn tại để một tệp bệnh hoạn không giết tiến trình (`fs::read` trọn tệp + `String` + bind SQLite ≈ 3 bản trong bộ nhớ, trên **luồng invoke đồng bộ**, và `panic = "abort"` biến cạn bộ nhớ thành giết cả tiến trình). **Chưa ai đo đỉnh RSS thật** cho một tệp 100 MB đi hết chuỗi, và nó **không** phải một phép đo về *"bao nhiêu thì Editor còn dùng được"*. Còn hai lỗ nữa ghi ra thay vì giấu: ① một **cửa sổ đua** giữa `metadata()` và `read()` *(tệp phình ra ở giữa)* — đóng nó đòi đọc theo khối có trần, mà nhập theo khối là Epic 6; ② lượt nhập vẫn **chặn luồng invoke**, không có tiến độ nào ngoài cờ `busy`. **Chủ: Story 2.4** *(đo `Tuning`)* cho con số, **Epic 6** cho đường đọc theo khối.
  → 🟡 2026-10-20 (Story 2.4) — vế con số đã đo: Story 6.18 chạy `story_6_18_debt_probes.rs::peak_rss_of_the_whole_seven_step_import_chain_on_a_max_import_bytes_chapter` ở `bench-release` trên tệp 104 853 588 B, đỉnh RSS ~979 MB (~9,8×); việc vá nếu cần thuộc mục đo đó, nay của Story 10.9. Lệnh nhập nay là `#[tauri::command(async)]` (`commands/project/wire.rs`), chạy trên một worker tokio, nhưng vẫn `fs::read` trọn tệp (`core/segment/import.rs`) nên cửa sổ đua `metadata()`/`read()` còn. Còn lại: đọc theo khối có trần. **Chủ: Epic 6.**
- 🔴 **NGHIỆM THU TRÊN WINDOWS CHƯA TỪNG CHẠY — mở mới 2026-08-06, sau khi lượt nghiệm thu tay macOS đóng hai món nợ ở trên.** Cả năm bảng nghiệm thu của Story 1.15 *(trùng tên không xoá dữ liệu · form không biến mất · kéo-thả điền vào ô · ba ca biên `.docx`/không đuôi/BOM · AC10(a) đường hiển thị lỗi kho)* chạy **chỉ trên macOS/WKWebView**. CI dựng **cả `macos-26` lẫn `windows-2025`** và **NFR14 là một mệnh đề hai nền tảng**, nên **đừng đọc hai mục đã đóng ở trên thành "đã xong mọi nền tảng"**. Bốn đường sau là **Windows-only theo bản chất** ⇒ **không** phép kiểm nào chạy trên macOS có thể làm chúng đỏ, kể cả khi chúng hỏng:
  1. **Tên thiết bị dành riêng** — `CON.txt`/`NUL.md`/`COM1` chỉ bị NTFS từ chối; trên macOS chúng là tên thư mục hợp lệ. `sanitize_name` thêm hậu tố `_` và có test đơn vị (`a_folder_name_survives_both_platforms_rules`), nhưng chưa ai xác nhận một thư mục `CON_.atproj` **thật sự tạo được** trên NTFS.
  2. **`remove_dir_all` với một tệp đang mở** — đúng bài học NFR14 mà `close_open_work`/`Store::close` tồn tại để chống. Trên macOS xoá một tệp đang mở là **hợp lệ**, nên đường này **không thể** đỏ ở đó.
  3. **Trần độ dài đường dẫn** — `MAX_FOLDER_NAME_BYTES = 180` nhắm `NAME_MAX` 255 byte của APFS/ext4, nhưng Windows còn có trần **`MAX_PATH` 260 ký tự cho CẢ đường dẫn**, mà `C:\Users\<tên>\Documents\AuraTranslate\` đã ăn một phần đáng kể. Con số 180 chưa được đo với ràng buộc đó.
  4. **Kéo-thả trên Windows** — `WindowEvent::DragDrop` đi qua **WebView2/Win32**, một cài đặt runtime khác hẳn WKWebView/AppKit; và ba event `DRAG_ENTER_EVENT`/`DRAG_LEAVE_EVENT`/`DRAG_DROP_EVENT` là **đường mã mới** sinh ra ở lượt code review 2026-08-06, chưa chạy trên nền tảng nào ngoài macOS.

  **Chủ: lượt QA trước khi phát hành**, hoặc story đầu tiên có một máy Windows thật trong tay. Đừng đóng mục này bằng một lượt chạy CI xanh — CI chạy `cargo test`, không dựng cửa sổ và không kéo-thả.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không tìm thấy bằng chứng bốn đường Windows-only (CON_.atproj, remove_dir_all tệp đang mở, MAX_PATH 260, WindowEvent::DragDrop) từng được nghiệm thu tay trên Windows thật; CI vẫn chỉ chạy cargo test, không dựng cửa sổ. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 — kiểm tra chỉ chạy được trên Windows, theo luật "Windows-only checks go to B7". **Chủ: B7.**

## Deferred from: 1-10c-am-han-viet-dung-nguon-va-dung-nhan (2026-08-06)

- 📝 **Lệch giữa story này và `prd.md §8.2` — ghi ra, KHÔNG sửa file quy hoạch (đúng ranh giới story đã khai).** `prd.md:922` liệt Trần Văn Chánh với trạng thái *"Còn bản quyền · Đã loại"*. Story 1.10c (§Năm quyết định #1, Ice chốt 2026-08-06) đảo quyết định đó: TVC ĐƯỢC dựng, làm lớp gỡ rời thứ ba, với rủi ro pháp lý ghi thẳng vào `attribution` thay vì tránh né bằng cách loại bỏ. `docs/dics/README.md §_khong-dung` cũng còn ghi TVC ở nhóm "đừng dùng" — lý do gốc (`Pleco`/`.xlsx` TRỘN hai từ điển không tách được nguồn) vẫn ĐÚNG cho HAI tệp đó, nhưng KHÔNG áp cho tệp `.tab` chuyên biệt mà story này thực sự dùng (`catusf/tudien` → `dict/Tu-dien-ThienChuu-TranVanChanh.tab`, tự nó là một nguồn ghi công được, kiểm chứng qua `Tu-dien-ThienChuu-TranVanChanh.toml` cạnh nó). **Ai sở hữu đồng bộ lại `prd.md`/`docs/dics/README.md`:** lượt quy hoạch kế tiếp chạm §8.2, hoặc Story 10.4 (màn hình Attribution) khi nó cần bảng nguồn khớp thực tế. **(Chủ: John — PM.)**

## Deferred from: code review of 1-10c-am-han-viet-dung-nguon-va-dung-nhan (2026-08-06)

- So sánh âm đọc xuyên nguồn (`nom_guard`) và các parser mới dùng so khớp chuỗi thô, không chuẩn hoá Unicode (NFC/NFD) — rủi ro lý thuyết, chưa có bằng chứng xảy ra trên dữ liệu thật hôm nay; cân nhắc cùng lượt Story 1.16 chuẩn hoá đường đọc âm đọc. [`tools/dict-build/src/nom_guard.rs:108`] **(Chủ: Story 1.16.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không có crate unicode-normalization trong tools/dict-build/Cargo.toml; nom_guard.rs vẫn so sánh chuỗi thô, không NFC/NFD ở bất kỳ điểm so sánh âm đọc nào. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.3.**
  → 🟡 chuyển chủ 2026-09-26 (Story 11.3) — cùng họ NFC/NFD với L437/L7753. `unicode-normalization` KHÔNG có trong `tools/dict-build/Cargo.toml`/`Cargo.lock` hôm nay — thêm nó là một PHỤ THUỘC MỚI, đòi đọc LICENSE từ mã nguồn tải về + ghi vào bảng Stack của spine TRƯỚC khi thêm (NFR15), việc đó chưa làm và không thuộc phạm vi story này. Chủ: Winston — chờ AD chung (xem L437); mở lại khi một ca so sánh âm đọc xuyên nguồn thật bất đồng CHỈ vì NFC/NFD.

## Deferred from: 1-16-panel-source-va-tab-han-viet (2026-08-06)

- 🔴 **Vế thị giác hai nền tảng thật (WKWebView macOS · WebView2 Windows) CHƯA đo được** — dải tab, bề mặt song song (`position: absolute` cho `.hv-reading`, xem Debug Log References của story), và `font-synthesis` chữ Hán nghiêng giả chỉ được xác nhận đúng CƠ CHẾ qua Playwright/**headless Chromium** — một engine THỨ BA, không phải một trong hai engine mục tiêu. Dự án `không có runner đo được vế đó` — món nợ cũ (`deferred-work.md §*Deferred from: 1-12-matcher-dung-chung (2026-08-05)*`, Story 1.6/1.14), story này KHÔNG đóng nó, chỉ kế thừa. Nghiệm thu mắt trên máy thật là bước còn thiếu trước khi đóng dấu "đã kiểm hai nền tảng". **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- ⚠️ **AC9 (đổi preset ⇒ không gọi lại IPC) đúng CẤU TRÚC MÃ, chưa đo bằng webview đang chạy.** `ensureChapterLoaded`/`ensureHanVietLoaded` (`src/panels/sourcePanelState.ts`) dùng cờ module-level nên về logic KHÔNG THỂ gọi lại `read_open_chapter`/`read_han_viet` ở lượt mount thứ hai — nhưng phiên dev-story không có một instance `tauri dev` rảnh để tạo Tác phẩm, bấm `Mod+Alt+1`↔`Mod+Alt+2`, và đọc DevTools Network thật. Nghiệm thu tay còn nợ. **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- ⚠️ **Trần render kiểu song song (50.000 ký tự Hán) đo trên headless Chromium, không phải WKWebView/WebView2, và không đi qua bộ máy reactivity của Vue** (DOM dựng thẳng `document.createElement`, rẻ hơn Vue một chút vì bỏ VDOM diff). Bảng số ở Completion Notes của story là **cận dưới hợp lý**, không phải con số cuối cùng đã đóng dấu trên hai nền tảng thật — nếu đo lại cho ra số khác đáng kể, hằng `PARALLEL_VIEW_RENDER_CEILING` (`sourcePanelState.ts`) là chỗ sửa. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**

## Deferred from: 1-17-panel-lookup-ban-ghi-co-cau-truc (2026-08-06)

- 🔴 **Vòng IPC Tauri THẬT (serialize Rust → cầu JS → deserialize → Vue reactivity → paint) CHƯA được đo** — cùng hạng món nợ *"vế thị giác hai nền tảng thật"* mà Story 1.6/1.14/1.16 đã để lại, story này **KHÔNG đóng, chỉ kế thừa**. Số đo NFR1 của story dựa trên: (a) backend Rust trên dữ liệu thật (`--release`, đáng tin — p95 6,535 ms), (b) webview render qua Playwright/**headless Chromium** với `invoke` **giả lập trả lời tức thời** (không đo độ trễ round-trip IPC thật). Kết luận NFR1 ĐẠT có cơ sở mạnh (tổng ước tính < 40 ms, cách trần 100 ms một biên độ lớn) nhưng **KHÔNG phải một phép đo đầu-cuối 100% trên WKWebView/WebView2 qua `tauri dev`/bản đóng gói thật**. Xem §Debug Log References của story để có bảng đầy đủ + giới hạn phép đo ghi thẳng. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- ⚠️ **`.parallel-note` (Panel Source, Story 1.16) đổi cỡ chữ 11,5px → 12px** khi chuyển từ `ui-sm` sang `ui-md-wrap` (Quyết định #7). Đây là một thay đổi THỊ GIÁC trên một bề mặt đã ship từ Story 1.16, không chỉ thêm token cho chuỗi mới — Ice đã chốt chấp nhận đổi cỡ để đóng dứt điểm `deferred-work.md §*Deferred from: 1-4-bo-token-mau-va-chu-hai-theme-co-kiem-tuong-phan-tu-dong (2026-08-03)*` thay vì rải thêm một token `ui-sm-wrap`. **Chưa nghiệm thu bằng mắt trên máy thật** (chỉ Playwright headless) rằng 0,5px đổi cỡ không làm vỡ bố cục dải tab của `SourcePanel.vue` ở màn hình hẹp — nhặt lại nếu Story 4.12 (bố cục màn hình hẹp) phát hiện vấn đề. **(Chủ: story kế tiếp dựng panel chạm `.parallel-note`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: tokens.json dòng 564 vẫn ghi .parallel-note đổi 11,5 sang 12px là quyết định chấp nhận, chưa có ghi chú nghiệm thu bằng mắt trên máy thật ở tài liệu Story 4.12. **Chủ: Story 4.12.**
  → 2026-10-06 (Story 4.12 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.
- 📝 **Mục từ TIẾNG ANH của Panel Lookup dùng hình dạng TẠM** — nhắc lại mục `:317` (chủ sở hữu Sally, `bmad-ux`): `LookupRecord.vue` dùng **cùng cấu trúc khối** cho tiếng Anh và tiếng Trung (chỉ khác token đầu mục), một lựa chọn tự chế ở tầng story mà mục `:317` tự cảnh báo là "đúng cách một bất nhất giao diện ra đời". **KHÔNG ĐÓNG** — chữ ký UX chính thức vẫn thiếu. **(Chủ: Sally — bmad-ux, xem mục `:317`.)**

## Deferred from: 1-18-auto-lookup (2026-08-07)

- 🔴 **`Selection.modify()` đi XUYÊN QUA `user-select: none` trên WKWebView — và story này đã vá chỗ dùng, không vá được nguyên nhân.** Đo 2026-08-07, vùng chọn cả đoạn ở kiểu song song: `Selection.toString()` cho `他打開了那扇門，走進了黑暗之中。` trên Chromium *(đúng)* nhưng `他tha打đả開khai了liễu…` trên WKWebView — tức **rò âm Hán Việt vào truy vấn**. `user-select: none` chi phối vùng chọn do **chuột kéo** (số đo Playwright của Story 1.16 vẫn đúng); nó **không ràng buộc** `Selection.modify()`, mà `modify()` chính là đường bàn phím AC11 vừa dựng. ⇒ `SourceHanViet.vue::resolveParallel` nay đọc thẳng node `.hv-char` thay vì tin `toString()` — đúng trên cả hai engine. ⚠️ **Cái không đóng:** mọi bề mặt TƯƠNG LAI dùng `user-select: none` để loại chữ khỏi vùng chọn *(Story 3.4 — đánh dấu thuật ngữ Glossary; Epic 2 — Editor)* thừa hưởng nguyên cái bẫy này, và không cổng nào canh. Cân nhắc một vị từ dùng chung ở `selectionContract.ts` khi bề mặt thứ hai xuất hiện. **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
- ⚠️ **Vế thị giác của story không nghiệm thu trên hai nền tảng thật** — cùng hạng món nợ mà 1.6/1.14/1.16/1.17 để lại, **kế thừa không đóng**: hiệu ứng 90 ms, vạch tiến trình 250 ms, `prefers-reduced-motion`, và điểm dừng `Tab` mới đều mới chỉ chạy qua `vue-tsc` + cổng tĩnh + hai bộ đo engine rời, không qua mắt người trên `tauri dev` (macOS) lẫn một máy Windows. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- 📝 **Phép kiểm AC12 chạy bằng `Selection.modify()`, không bằng một cú KÉO CHUỘT thật.** `modify()` là thuật toán chọn của chính trình duyệt nên nó là bản mô phỏng gần nhất mà một trang tĩnh dựng được, nhưng nó không **là** một lượt kéo. Story 1.16 đo vế chuột bằng Playwright; story này không thêm phụ thuộc nào (NFR15) nên không chạy lại được vế đó. Hai vế cộng lại phủ đủ ý định của AC12, và khoảng trống ghi ở đây thay vì để người sau tự phát hiện. **(Chủ: một story hạ tầng kiểm thử kế tiếp.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không tìm thấy spec Story cho `1-22` (bộ chạy e2e trong webview thật) nhưng epics.md:2042 xác nhận story này đang xây hạ tầng driver Actions API thật, và sprint-status.yaml liệt `1-22-...: in-progress`. **Chủ: Story 1.22.**
  → 🔵 2026-09-23 (rà sổ nợ AI-2) — dòng trên sai khi nói sprint-status ghi `1-22: in-progress`: sprint-status.yaml ghi `done`. Vẫn đúng: e2e/specs không có ca kéo chuột nào (grep pointerMove/dragAndDrop = 0); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: 1-19-bat-tat-nguon-tu-dien-va-ghi-cong (2026-08-10)

- 🔴 **Vế DOM của Story 1.19 chưa có bộ chạy test — nghiệm thu bằng BÀN ĐO CHẠY TAY.** Không
  bộ chạy test frontend (NFR15, Ice chốt ở 1.5, giữ qua mười story), nên bốn mệnh đề dưới đây
  **chưa có lưới tự động**: ① dải chip vẽ lại tức thì khi tắt/bật *(AC2)*; ② chip tắt phân biệt
  được bằng mắt mà **không** dùng `opacity` *(UX-DR6 — cài bằng màu + `line-through`, cổng
  `check:tokens` Kiểm D chỉ canh `opacity`, không canh việc nó **có** phân biệt được)*;
  ③ `Escape` đóng lớp phủ và **trả tiêu điểm về chỗ cũ** *(UX-DR17)*; ④ dải chip + bảng
  Attribution duyệt hết được bằng `Tab`. Vế KHAI BÁO thì có cổng: `check:commands` Kiểm A
  *(mọi `@click` là một `dispatch`)* và `SELECTION_SURFACE_FLOOR = 6`.
  **Chủ: chưa gán — nợ chung với món "không bộ chạy test frontend" của 1.16/1.17/1.18/1.18b.** **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không có bộ test tự động nào cho bốn mệnh đề DOM của Story 1.19 (vẽ lại dải chip, phân biệt chip tắt không dùng opacity, Escape trả tiêu điểm, Tab duyệt hết); action item B10 (sprint-status.yaml) vẫn `status: open`. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.3.**
  → 🟡 2026-09-26 (Story 11.3) — ③ đã đóng từ trước bởi `e2e/specs/attribution-focus.e2e.mjs` (Ice ký 2026-08-12, AC nới rộng). ①② đóng bằng `tests/frontend/lookupSourceChipToggle.test.ts`. ④ KHÔNG đóng được, và đo được TẠI SAO: dựng một e2e thật (`Tab` từ chip đầu, lặp tới 12 lần, log từng bước) và đo trực tiếp trên WKWebView thật — `browser.keys(['Tab'])` KHÔNG di chuyển tiêu điểm giữa các `<button>` trong driver này; tiêu điểm đứng yên nguyên trên chip đầu tiên (`cc-cedict`) suốt 12 lượt Tab liên tiếp. Điều này BÁC BỎ giả định của Task 0 ("Tab không phải primitive hỏng, chỉ kích hoạt bàn phím mới hỏng") — đo thật cho kết quả ngược. Theo đúng điều khoản của spec ("nếu driver không di chuyển tiêu điểm bằng Tab, ④ đi tới Chủ: Epic 11"), bàn đo bị gỡ khỏi `e2e/specs/` (một ca luôn đỏ không phải một lưới). Chủ: Epic 11 — chỉ người mới xác nhận được Tab thật trên máy (có bật Full Keyboard Access hay không quyết định hành vi này trên WebKit).
- 🔴 **`AttributionOverlay.vue` chưa đo trên WKWebView.** Lớp phủ dùng `position: fixed` +
  `inset` + một `z-index` có miễn trừ có tên, và nó nằm **trên** lưới `dockview` — mà dockview
  tự dựng ngữ cảnh xếp lớp riêng cho mỗi nhóm panel. Đo mới chạy trên Chromium.
  **Chủ: chưa gán — nợ chung với món "hai nền tảng" (NFR14) của 1.6/1.14/1.16/1.17/1.18/1.18b.** **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`. **Chủ: Story 10.4.**
  → 2026-10-12 (Story 10.4) — lớp phủ đã mở rộng (văn bản giấy phép cuộn được, sao chép); còn lại là rà tay trên WKWebView thật: cuộn văn bản, clipboard thật, Tab. **Chủ: Epic 10.**

## Deferred from: code review of 1-19-bat-tat-nguon-tu-dien-va-ghi-cong (2026-08-10)

- 🔴 **Vế DOM của chính lượt code review 2026-08-10 chưa chạy trên app thật.** Lượt vá thêm
  **mã DOM mới** mà không một phép thử tự động nào chạm tới, nên nó **mở rộng** đúng lỗ hổng
  mà món nợ *"vế DOM của Story 1.19 chưa có bộ chạy test"* ở §1-19 đã khai, chứ không nằm
  trong phạm vi cũ. Ba thứ cần rà tay trên **cả hai** nền *(và WKWebView là nền đáng ngờ
  nhất, đúng như món nợ `AttributionOverlay.vue` đã ghi)*:
  ① **Bẫy tiêu điểm** (`AttributionOverlay.vue::trapTab`) — Tab và Shift+Tab vòng đúng bên
     trong hộp thoại, không thoát ra nền; `Escape` vẫn đóng được ở **mọi** vị trí tiêu điểm.
  ② **Cửa nuốt hợp âm** (`main.ts` → `KeymapGate`) — mọi hợp âm toàn cục **im** khi lớp phủ
     mở, và `Escape` **vẫn** đi lọt *(nó thoát sớm chứ không `preventDefault`, nhưng điều đó
     mới chỉ đúng trên giấy)*.
  ③ **Đường lui `[data-attribution-open]`** — chưa từng chạy: nó chỉ kích hoạt khi node giữ
     tiêu điểm lúc mở đã rời DOM, mà D4 vừa bịt gần hết nguyên nhân gây ra ca đó.
  ⚠️ Và hai câu `vi.json` mới (`attribution.load_failed` · `panel.source.han_viet_all_sources_off`)
  chưa ai nhìn thấy hiện ra: câu đầu cần ép `list_dict_sources` trượt, câu sau cần tắt hết
  nguồn `zh` rồi mở tab Hán Việt. **(Chủ: Ice — quyết định hình dạng nghiệm thu tay B10/F8, `epic-2-retro-2026-08-18.md:381`; mục này chờ B10.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`. **Chủ: Story 10.4.**
  → 2026-10-12 (Story 10.4) — thêm mã DOM mới (nút mở/đóng văn bản, `onEscape` cục bộ); vế rà tay trên WKWebView vẫn chưa chạy, và Escape trả tiêu điểm chỉ chạy dưới happy-dom. **Chủ: Epic 10.**

## Story 1.20 — lịch sử tra cứu và mục đã ghim (2026-08-10)

- 🔴 **Cạnh phụ thuộc MỚI chưa có trong Capability Map: Panel Lookup (C3) → `core/store/`.**
  `ARCHITECTURE-SPINE.md:823` liệt kê C3 là `core/dict/`, `ports/DictionarySource`,
  `resources/dict/` — **không** có `core/store/`. Mục ghim sống ở `global.db` (Ice ký lại
  2026-08-11 — bản đầu chốt `project.db`), nên `commands/pinned.rs` là một cạnh C3 → tầng
  ghi dữ liệu mà bản đồ chưa mang. Lượt đổi phạm vi **không** làm cạnh này biến mất, chỉ đổi
  kho ở đầu kia. Cùng loại với cách AD-36 phải thêm cạnh `glossary/ → dict/` (`:435`).
  **Chủ: lượt cập nhật kiến trúc kế tiếp.**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: ARCHITECTURE-SPINE.md:1105 hàng Capability Map của C3 vẫn chỉ liệt `core/dict/`, `ports/DictionarySource`, `resources/dict/` — không có `core/store/`, dù AD-13's mermaid diagram đã có cạnh `dict --> store`. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.7.**
  → 2026-09-29 (Story 11-7 lô A) — chuyển chủ: sửa một ô hàng C3 của Capability Map trong `ARCHITECTURE-SPINE.md` (thêm `core/store/`, ghi mục pinned nằm ở `global.db`); cạnh `dict --> store` đã có trong sơ đồ AD-13. Nếu Winston coi là đổi bất biến thì lấy số AD kế tiếp. **Chủ: Winston.**
- ⚠️ **Trần lịch sử 200 hàng là một con số CHƯA ĐO** (`lookupHistoryState.ts::HISTORY_CEILING`).
  AC7 (dedupe) chặn *"hàng trăm dòng giống nhau"*, nó **không** chặn hàng trăm dòng KHÁC nhau
  — một Chương dài có thừa từ khác nhau để tra. 200 là một phỏng đoán có tên, cắt ở ĐUÔI (cũ
  nhất). Nếu người dùng thật chạm trần, con số phải đến từ một lượt đo. ~~**Chủ: chưa gán.**~~ **(Chủ: story kế tiếp đo trần lịch sử tra cứu.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src/panels/lookupHistoryState.ts:105 `const HISTORY_CEILING = 200` không đổi, vẫn chưa gắn với một phép đo hành vi người dùng thật. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.3.**
  → 🟡 chuyển chủ 2026-09-26 (Story 11.3) — `HISTORY_CEILING = 200` (`lookupHistoryState.ts`) vẫn chưa có phép đo hành vi thật (app hoàn toàn offline, không telemetry) — chỉ NGƯỜI mới đo được bằng cách dùng thật một Chương dài. Chủ: Epic 11 — lượt dùng thật của Ice trước khi Epic 11 đóng phán quyết 200 hàng có ngắn hay không; `check:debt-owner` giữ mục này mở tới lúc đó.
- ⚠️ **Ba lệch mockup của story này, ghi lại thay vì sửa tài liệu quy hoạch** (Quyết định #3
  của Story 1.3): ① `Concordance` bị loại khỏi dải tab (FR64/Story 7.7, đo được **0** lần
  trong `src/`); ② thanh lọc ba chip bị loại (*"Cả Tác phẩm"* mâu thuẫn AC4); ③ `⌘⌫` bị bác
  cho `lookup.clear_history`. Thêm hai lệch nhỏ phát hiện lúc cài đặt: ④ **cột âm đọc** của
  hàng ghim/lịch sử **không có** — âm Hán Việt là một lượt tra RIÊNG (`read_han_viet`) và
  `pinned_entry` không lưu nó; dựng nó ở đây là một vòng IPC thứ hai cho mỗi hàng;
  ⑤ `pinned_empty_note` viết lại thành một câu đủ (mockup ghi `⌘D khi đang xem một mục từ`,
  mà một hợp âm viết cứng theo nền tảng là đúng thứ Kiểm D/NFR14 tồn tại để chặn). **(Chủ: Winston — architect.)**
- 🔴 **Bàn đo chạy tay của Story 1.20 CHƯA CHẠY** — 18 hàng ở §Testing của story, gồm mọi đối
  chứng âm cho AC3/AC4/AC7/AC9/AC12 và hai hàng NFR14 (`Mod+D` trên cả macOS lẫn Windows).
  Vế DOM không có bộ chạy test frontend (§KHÔNG-LÀM ⑥, nợ `:836-846` nối dài). **Chủ: Ice**,
  và story không được đánh dấu `done` trước lượt đó.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- 🔴 **`.lookup-head` CẮT NỘI DUNG khi thanh nhịp xuống dòng thứ hai — đo được, không suy
  đoán.** Ice nghi ngờ từ ảnh chụp 2026-08-10; đo bằng CDP trên app thật xác nhận.

  Số đo (`.lookup-head`, 6 nguồn, thanh nhịp 2 dòng):
  ```
  offsetHeight  76   (border-box — đúng --lookup-head-height, KHÔNG vỡ)
  clientHeight  75   (content 63 + padding-bottom 12)
  scrollHeight  89   ⇒ nội dung vượt hộp NỘI DUNG 14px
  ```
  Phân rã: đầu mục `24px × 1.3` = **31,19** + `.lookup-spine` `margin-top` **7** +
  thanh nhịp **39,25** *(dòng 1 mang `.lookup-spine-count` `ui-sm` 11,5×1,5 = 17,25 · khe
  `gap` 8 · dòng 2 chỉ có chip `ui-label` 10×1,4 = 14)* = **77,44px** nội dung, trong khi
  `overflow: hidden` cắt ở **mép padding = 75px**.
  ⇒ **~2,4px cuối của dòng nhịp thứ hai bị cắt, và toàn bộ 12px khoảng thở trước nét ngăn
  bị nuốt** — dòng nhịp thứ hai dính sát viền dưới. Ở 3 dòng nhịp thì mất hẳn một dòng.

  ⚠️ **KHÔNG phải do Story 1.20.** Dải tab của story này là một hàng RIÊNG, `flex: none`,
  **ngoài** `.lookup-head` (AC10 đo được: `offsetHeight` = 76 ở **cả hai** tab). Thủ phạm là
  chính thanh nhịp — Story 1.17 dựng nó, Story 1.19 làm nó dài ra bằng cách thêm nguồn.
  Ngưỡng vỡ là **số dòng nhịp ≥ 2**, tức phụ thuộc số nguồn đang bật **và** bề rộng panel.
  Với 4 tệp `.db` thật hôm nay và panel ~593px, Ice đang ở đúng ngưỡng đó.

  🔴 **Cố ý KHÔNG vá ở story này.** `--lookup-head-height: 76px` là hằng mà bốn story đã
  phải tránh (1.17 thanh nhịp · 1.18 vạch tiến trình · 1.19 dải chip · 1.20 dải tab), và
  AC10 nói thẳng *"nếu không vừa bố cục thì **nói ra và đo** — đừng nới hằng trong im
  lặng"*. Nới nó ở cuối một story không sở hữu nó là đúng cách một bất biến chết.
  **Ba đường vá, đo trước khi chọn:** ① cho `.lookup-spine` `flex-wrap: nowrap` +
  `overflow-x: auto` *(một dòng, cuộn ngang — cùng thuốc mà dải chip nguồn đã dùng ở 1.19)*;
  ② nâng `--lookup-head-height` theo một phép đo ở số nguồn **tối đa**, không ở số nguồn
  hôm nay; ③ chuyển thanh nhịp ra một hàng riêng như dải chip. ~~**Chủ: chưa gán.**~~ **(Chủ: story kế tiếp chạm `LookupPanel.vue` (thanh nhịp).)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src/panels/LookupPanel.vue:975 vẫn `--lookup-head-height: 76px` và `.lookup-spine { flex-wrap: wrap }` (dòng ~1007) không đổi — hằng cố ý chưa được nới hay thay cơ chế. **Chủ: Story 1.20.**
  → 🟡 2026-10-20 (Story 1.20) — đã làm: `.lookup-spine-count` một dòng (`nowrap` + `ellipsis`, `min-width: 0`), bỏ `flex-wrap: wrap` ở `.lookup-spine`, `--lookup-head-height` không nới; ca e2e mới (thu `.lookup-head` còn 120px, assert `scrollHeight <= clientHeight`) trong `story-12-8-lookup-sources-popup.e2e.mjs`. CHƯA đo: chạy e2e ngoài sandbox (build ok) thì CẢ HAI ca của spec bị SKIP vì app e2e có 0 nguồn từ điển (`tauri.conf.json` không bundle `dict`), nên vá chưa có bằng chứng đo. Còn lại: đo `.lookup-head` ở panel hẹp với nhiều nguồn trong app thật. **Chủ: Epic 1.**

## Deferred from: 1-21-phim-tat-cau-hinh-lai-duoc (2026-08-11)

- 🔴 **MƯỜI HAI trên hai mươi hàng bàn đo CHƯA CHẠY — vế DOM và vế hai nền tảng của story
  chưa có một bằng chứng runtime nào.** Tám hàng đã đo **bằng máy** trên đường sản phẩm thật
  *(một bộ đo nạp chính `src/commands/index.ts` bằng Node thuần, 24 phép đo, tất cả đạt)*:
  hàng **2** (AC1) · **3** (AC5) · **4**/**5** (AC2 + AC12, có đối chứng `registry.unbound()`
  vẫn nói cũ) · **7** (AC3) · **8** (AC9, có đối chứng âm) · **13** (AC8, hai chiều) ·
  **20** (Bẫy 9). Mười hai hàng còn lại **cần một cửa sổ Tauri thật**, và ghi rõ vì sao:
  **1**/**19** (thị giác — bảng đầy đủ, không thanh phạm vi) · **6** (đóng rồi mở lại
  **tiến trình**) · **9**/**18** (cửa nuốt hợp âm — đòi một listener `window` sống) ·
  **10** (AC11 — câu `shortcuts.key_unknown` hiện ra) · **11** (Bẫy 4 — `Escape` hai nghĩa) ·
  **12** (Bẫy 5 — `⌫` gán được) · **14** (AC13 — sửa tay `global.db` rồi mở app) ·
  **15**/**16** (AC6 — vòng đầy đủ không chạm chuột, trên **cả** macOS lẫn Windows, NFR14) ·
  **17** (UX-DR17 — tiêu điểm quay đúng về nút đã mở). Cộng **ảnh chụp màn hình thật** cho
  mỗi AC thị giác. **Chủ: Ice** *(hàng 16 đòi một máy Windows — cùng hạng món nợ mà
  1.6/1.14/1.16/1.17/1.18/1.19/1.20 để lại và chưa story nào đóng được)*.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: correct-course — rà soát tài liệu vs mã nguồn (2026-08-11)

- ⚠️ **Ba món nợ tài liệu cũ, xác nhận VẪN MỞ trong lượt này** *(không phải phát hiện mới —
  ghi lại để chúng không trôi thêm một epic)*: AD-23 còn liệt kê `$RESOURCE/dict/**` trong
  khi `tauri.conf.json` chỉ khai `$RESOURCE/fonts/**` *(Chủ: Ice.)* · sơ đồ mermaid của
  AD-13 còn cạnh `dict --> matching`, lệch khỏi thân Rule của AD-17 *(Chủ: Winston.)* ·
  bảng phỏng đoán Porter ở AD-44 ③ nay đã có số đo thật từ Story 1.12 mà chưa thay vào
  *(Chủ: Winston.)*.

### Ngoài phạm vi lượt này, ghi thẳng

Lượt rà soát này đối chiếu **tài liệu quy hoạch với hình dạng mã** — bảng Stack, bất biến
kiến trúc, cây nguồn, danh sách cổng, bao phủ story. Nó **KHÔNG** đối chiếu từng AC của 25
story với hành vi thật của mã; phép đó cần chạy lại 28 hàng bàn đo thị giác và một máy
Windows, tức đúng hai món nợ **A4** và **A5** đang chờ chủ. Không lượt đọc tài liệu nào thay
được hai món đó, và lượt này không giả vờ thay.

## Deferred from: Story 1.22 — C2, chuột thật thay `element.click()` (2026-08-11)

- ⚠️ **`AttributionOverlay.vue` (Story 1.19, đang `done`) đã VÁ THEO CÙNG NGUYÊN NHÂN, nhưng
  mệnh đề của nó CHƯA ĐO ĐƯỢC.** Tệp đó mang khuôn giống hệt (`:57-70`) — chính doc-comment
  của `ShortcutsOverlay` ghi *"khuôn và lý lẽ chép từ `AttributionOverlay.vue`, cả hai vế"* —
  nên nút mở của nó nhận cùng bản vá.
  🔴 Ghi ra thay vì để nó trông như đã nghiệm thu: đây là một bản vá **theo nguyên nhân đã đo
  ở chỗ khác**, không theo một phép đo của chính nó. Spec đã dựng
  (`e2e/specs/attribution-focus.e2e.mjs`) nhưng **`skip` có lý do in ra màn hình**.
  **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: attribution-focus.e2e.mjs:101 `this.skip()` khi `list_dict_sources` trả 0, và job nightly không dựng dữ liệu từ điển, nên AC11 của Story 1.19 vẫn chưa đo trong CI; hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: A4 — cỡ chữ vỏ giao diện, và một đính chính về độ ổn định của bộ e2e (2026-08-12)

- 🔴 **ĐÍNH CHÍNH — bộ e2e CHẬP CHỜN, và bản ghi C3 hôm qua nói "ổn định" trên cỡ mẫu quá nhỏ.**
  Lượt chốt C3 chạy **hai** lượt xanh rồi kết luận ổn định. **Tám** lượt tính tới hôm nay:
  **6 xanh · 2 đỏ**.

  - **Lần đỏ ① — `shortcuts-capture-mouse`: đã chẩn đoán và VÁ.** `cell` lấy **trước**
    `resetRowToDefault()`, mà lượt reset dựng lại hàng ⇒ **tham chiếu chết** ⇒ ca đỏ bằng
    `"element wasn't found"`. Một lỗi **hạ tầng của bàn đo đội lốt hồi quy sản phẩm** — đúng
    lớp lỗi đắt nhất ở một bàn đo. Vá: lấy lại handle **sau** lượt reset.
    ⚠️ Nó chập chờn vì phụ thuộc Vue có thật sự tái tạo node ở lượt đó hay không, nên **bốn
    lượt đầu đi qua sạch**.
  - **Lần đỏ ② — `attribution-focus`: CHƯA chẩn đoán.** Nguyên văn lỗi không kịp bắt *(lượt
    chạy lại đã xanh)*. Nó xanh khi chạy một mình và xanh ở mọi lượt cả-bộ khác. **Còn mở.**

  ⚠️ **Hai lượt xanh sau bản vá KHÔNG chứng minh bộ đã hết chập chờn** — đó đúng là cỡ mẫu đã
  lừa một lần. Luật cho lượt sau, đã ghi vào `wdio.conf.mjs`: gặp một lượt đỏ không tái lập
  được thì **bắt nguyên văn TRƯỚC**, đừng chạy lại cho tới khi xanh rồi đi tiếp. **Chủ: Dev.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Nguyên văn lỗi của lần đỏ attribution-focus đã bắt được 2026-08-15 (deferred-work.md:2590-2613): fixture openWorkspaceWithWork hết giờ chờ dải chip nguồn render, không phải hồi quy tiêu điểm. Bản ghi đó đã tự chuyển chủ sang Story 1.22; còn thiếu: Nguyên nhân gốc (giả thuyết dictSources cần thêm một lượt IPC) vẫn chưa được loại trừ hay xác nhận; Chủ: Dev ở dòng 1477 đã lỗi thời so với bản cập nhật 2026-08-15. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn thiếu ở dòng trên vẫn đúng (nguyên nhân gốc lượt đỏ `attribution-focus` chưa loại trừ); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: hai quyết định của Ice về CI và Windows (2026-08-12)

- 📌 **Trọn phần Windows dời về CUỐI dự án — Ice chốt 2026-08-12, và Ice sẽ tự dựng máy để chạy.**

  Món nợ **A5** vì thế đổi hình dạng: từ *"chờ một điều kiện chưa biết"* thành **một món có
  lịch và có chủ**. Những gì sẽ chờ tới lượt đó, gom lại một chỗ để lượt sau không phải đi
  tìm:
  - **Story 1.3** — AC6 (ba số `.msi` + hai dòng NFR6) · AC7 (thời gian tường, phút tính phí,
    cache lạnh/nóng) · Task 11 hàng 4 (`#[cfg(windows)] compile_error!` làm **chỉ** job Windows
    đỏ) · AC3/Task 4 (rào biên dịch C và WiX v3) · chiều âm của AC8 trên `windows-2025`;
  - ~~**Story 1.7 AC5** — trần WAL nới theo nền tảng, hiệu chuẩn trên **n = 1** điểm đo
    Windows~~ → ✅ **ĐÓNG 2026-09-13**, KHÔNG phải bằng máy vật lý mà bằng bảy lượt CI
    `windows-2025` đêm (2026-09-03 → 2026-09-13), **đỏ** cả bảy nhưng in ra một con số đồng
    nhất tuyệt đối (984.712 B mọi lượt) — n = 7, không còn n = 1. Mệnh đề 2 được tách làm hai
    vế (2a dung sai 0 · 2b trừ nền lược đồ) thay vì nới trần lần nữa; xem mục đóng đầy đủ ở
    khối *"AC5 của Story 1.7"* phía trên, kèm vùng mù của 2b còn treo.
    🔴 Hình dạng MỚI chưa chạy trên `windows-2025` lần nào — bảy lượt trên là mã cũ.
    Phần KHÁC của A5 (Story 1.3 AC6/AC7, WiX, e2e WebView2 — các dòng dưới) **vẫn mở**;
  - **AD-45 và hai móc chuyển hướng** (`$APPDATA`, thư mục gốc Library) — cả ba là mệnh đề
    **hai nền tảng** mới đo được một nửa; đường Windows đi Known Folder API, khác hẳn macOS;
  - **Bốn spec e2e** — chưa từng chạy trên WebView2 một lần nào;
  - **Nợ Windows-only** của 1.6 · 1.14 · 1.15 · 1.16 · 1.17 · 1.18 · 1.19 · 1.20 · 1.21.

  ⚠️ **Hệ quả phải nói thẳng:** mọi thứ Epic 2 → Epic 9 thêm vào sẽ chạy **chỉ trên macOS**
  cho tới lượt đó. Khoảng mù không đứng yên — nó **dày lên theo từng epic**, và lượt Windows
  cuối cùng sẽ phải trả một lần cho tất cả. Đó là cái giá của lựa chọn này, và Ice chọn nó
  với thông tin đó trước mắt. **Chủ: Ice** · mở ở **cuối dự án**.

## Deferred from: 2-1-tach-segment-cap-cau-va-co-ket-doan (2026-08-12)

- 🔴 **AC8 vế MỘT chưa dựng, và đó không phải lệch spec.** AC8 đòi *"tái tách chủ động kèm
  cảnh báo về dữ liệu sẽ về hưu"*. Story 2.1 giao **nửa cưỡng chế được ngay** — đường tự động
  tách lại **không tồn tại**, và `segment_boundary.rs::the_splitter_has_exactly_two_product_call_sites`
  khẳng định điều đó bằng một phép đếm chỗ gọi *(hai, cả hai đều có tên)*. Nửa còn lại — nút
  tái tách kèm cảnh báo — cần ngữ nghĩa **về hưu** của AD-5 *(segment cũ thành tombstone,
  lịch sử vẫn tra được, segment mới bắt đầu với lịch sử rỗng)*, mà hôm nay **chưa có
  `SegmentVersion`** để mà giữ lại. Cột `retired_at` đã có sẵn trong `SEGMENT_DDL` để 2.8
  không phải mở một bước di trú thứ hai chỉ để thêm một cột. **Chủ: Story 2.8.**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không tìm thấy lệnh tái tách/resegment Chương nào trong src-tauri/src hay src/; commands/segment.rs:29-31 (chưa đổi) vẫn ghi về nút tái tách kèm cảnh báo thuộc Story 2.8 nhưng chưa dựng; Story 2.8 (done) chỉ xây split_segment/merge_segments thủ công từng segment, không phải tái tách cả Chương. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.5.**
  → 2026-09-28 (Story 11.5) — chuyển chủ: khối chặn nêu trong mục (chưa có `SegmentVersion` để giữ lịch sử khi về hưu) đã hết đúng từ Story 2.6/2.7 (`SegmentVersionRow`/`read_segment_history`, FR101, giữ hàng cũ làm tombstone tra được). AC8 vế MỘT (tái tách chủ động kèm cảnh báo) vẫn CHƯA dựng, nhưng dựng nó là năng lực người dùng mới — ngoài phạm vi trả nợ của Epic 11 (§Never của spec). **Chủ: Ice** — quyết định có xếp lịch một story mới hay không.
- ⚠️ **Tỷ lệ ranh giới sai của giả định A4 đo được `0,47%` — nhưng trên một mẫu văn xuôi
  MỎNG.** Đo 2026-08-12 trên 21 Chương thật của Epic 1 (`127.940` ký tự ⇒ `10.477` segment),
  rà tay **211** ranh giới: **1 sai**. Con số đẹp, và nó **đọc quá tốt so với thứ nó chứng
  minh được** — vì bộ dữ liệu Epic 1 gần như không có văn xuôi thật:
  - `17.zh` (72.862 ký tự, **94%** tổng số segment) là một **bảng dữ liệu TSV** Hán Việt, một
    dòng một mục. Mọi ranh giới của nó là một xuống dòng — nó không kiểm một luật tách câu nào.
  - `01.en` (48.640 ký tự) là một tài liệu **Markdown** tiếng Việt khai `source_lang = "en"`.
  - Mẫu văn xuôi tiếng Trung **thật** lớn nhất là `12.zh`: **351 ký tự**, 7 segment.
  ⇒ A4 (*"tách câu tự động đúng ở tỷ lệ chấp nhận được"*) **chưa được kiểm trên một chương
  tiểu thuyết tiếng Trung thật**, và đó chính là ca sản phẩm chính. **Chủ: Ice** — một lượt
  nhập một chương truyện thật rồi rà tay, trước khi Epic 2 đi xa hơn. AD-4 đóng băng ranh
  giới **vĩnh viễn**, nên phép đo này rẻ nhất khi làm sớm.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 2-2-panel-editor-lien-mach (2026-08-12)

- ⚠️ **Bàn đo của story này là một tệp DÙNG MỘT LẦN, và nó CHÉP chứ không mount.**
  `_bmad-output/implementation-artifacts/2-2-ban-do-editor.html` chép CSS và cấu trúc DOM của
  `src/panels/EditorPanel.vue` cộng bản chép JS của `editorSegments.ts`/`editorGutter.ts` —
  component thật cần cầu IPC của Tauri. ⇒ một lượt sửa template/CSS sau này có thể làm bàn đo và
  sản phẩm **lệch nhau mà không cổng nào đỏ**. Cộng hai giới hạn nữa: **ba font nhúng của UX-DR4
  vắng mặt** *(bàn đo rơi về `serif` hệ thống, nên số chiều cao vạch là số của **cơ chế**, không
  phải của **sản phẩm**)*, và **`⏐` là pseudo-element nên nó không hiện trong một bàn đo chép DOM**.
  Cùng lớp nợ `deferred-work.md §*Deferred from: 1-16-panel-source-va-tab-han-viet (2026-08-06)*`. **Chủ: treo cho tới khi có quyết định về một bộ chạy test
  frontend (NFR15).**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: NFR15 đã có quyết định: vitest + @vue/test-utils + happy-dom đã được thiết lập (package.json), và tests/frontend/editorTypingZone.test.ts mount THẬT GridPanel.vue (kế thừa EditorPanel.vue sau Story 2.5b) qua mount(), không còn là bản đo chép DOM một lần dùng; còn thiếu: happy-dom vẫn thiếu document.fonts và ResizeObserver không bắn thật (tests/frontend/support/setup.ts:22-52, cùng một giới hạn với mục nợ 4c937d6b4f), nên hình học UX-DR4 và pseudo-element vẫn chưa đo được ở tầng vitest. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn thiếu ở dòng trên vẫn đúng (happy-dom không đo được hình học UX-DR4 và pseudo-element); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**
- 🔴 **WKWebView THẬT (trong cửa sổ Tauri) vẫn CHƯA ĐO — bàn đo chạy WebKit của Playwright.**
  Đây là lượt đầu tiên của dự án có bằng chứng **WebKit** cho một bề mặt DOM *(mọi story trước đo
  trên Blink — `deferred-work.md §*Deferred from: 1-6-commandregistry-ba-che-do-va-tieu-diem-ban-phim (2026-08-04)*`)*, và nó trả lời được câu hỏi nóng nhất: hình học
  `getClientRects()` với chữ dày dấu tiếng Việt **khớp giữa hai engine** *(46,25 px Blink vs
  46,00 px WebKit; 64,50 vs 64,00 — lệch dưới một pixel)*, và `innerText` **không** rò ký tự `⏐`
  trên **cả hai** *(tức Quyết định #3 — pseudo-element thay vì `<span>` thật — đã đóng vết sẹo
  `WORD_JOINER` của Story 1.18b trên đúng engine đã sinh ra nó)*.
  ⚠️ Nhưng WebKit-của-Playwright **không phải** WKWebView-của-Tauri: khác phiên bản, khác lượt
  nhúng font, khác tầng phân phối sự kiện của OS. Đừng viết *"tương đương"*.
  **Nhặt lại:** một lượt `npm run tauri dev`, hoặc một spec e2e WebdriverIO khi bộ đó hết chập chờn.
  **Chủ: nợ chung "hai nền tảng" của 1.6/1.14/1.16/1.17/1.18/1.18b — nay thêm 2.2.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Story 1.22 đã dựng bộ e2e chạy THẬT trong webview sản phẩm (WKWebView/WebView2) qua @wdio/tauri-service (e2e/wdio.conf.mjs:17), đúng đường 'nhặt lại' mà mục nợ đề ra; còn thiếu: Grep getClientRects/innerText/WORD_JOINER trong e2e/specs/ không thấy spec nào lặp lại phép so hình học Blink-vs-WebKit cho chữ Hán Việt; phép đo trên WKWebView thật của sản phẩm vẫn chưa có. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn thiếu ở dòng trên vẫn đúng (chưa spec e2e nào so hình học chữ Hán Việt trên WKWebView thật); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: 2-3-hop-dong-flush-va-trang-thai-da-luu (2026-08-12)

- ✅ **ĐÓNG MỘT NỬA — `isTypingZone`, chiều thật sự chạm tới** *(mục `:180-182` ở trên)*. Vùng gõ
  Editor được nhận **đúng**, và nó có lưới: Kiểm D của `check-commands.mjs` nay lái nhánh
  `isContentEditable === true` bằng `{ tagName: 'SPAN', isContentEditable: true }` — nhánh đó có
  trong mã từ Story 1.6 mà **chưa phép kiểm nào đi qua**, vì tới hết 2.2 kho không có một
  `contenteditable` nào. Nghiệm thu **đỏ-rồi-xanh**: gỡ nhánh `isContentEditable` ⇒ ca đỏ với
  *"nhận `true`, phải là `false`"*; trả lại ⇒ xanh. Cộng một đối chứng âm *(một `<span>` KHÔNG gõ
  được thì hợp âm trần VẪN khớp)*, không có nó thì một `isTypingZone` luôn trả `true` vẫn đi qua.
  🔵 **Và một lo ngại đã bị LOẠI bằng phép đo, không bằng một bản vá:** `isContentEditable` đọc ra
  `true` cho **cả** `"true"` lẫn `"plaintext-only"` trên **cả hai** engine ⇒ `isTypingZone` không
  cần sửa một dòng. Một lượt đo trung gian từng đọc ra `false` trên WebKit và đó là số của một
  **cây DOM đã tháo** *(`page.setContent` không thực thi lại `<script>` nội tuyến)* — nếu tin nó,
  story đã đi vá một khuyết tật không tồn tại.
- ⚠️ **CHIỀU CÒN LẠI của `isTypingZone` KHÔNG đóng, và lý do là một phép đo chứ không một lượt
  hoãn.** Hai chiều còn hở — **mù shadow DOM** *(`composedPath()[0]` không bao giờ được hỏi)* và
  **chặn nhầm input phi văn bản** *(`checkbox`/`radio`/`button`/`range`, input `disabled`/`readonly`)*
  — vẫn **không có chỗ gọi nào đi qua**: kho hôm nay có **0** shadow DOM và **0** input phi văn
  bản *(ô phím của `ShortcutsOverlay.vue:159` là một `<button>` có chủ ý)*. Viết mã cho một nhánh
  không chỗ gọi nào đi qua là đúng thứ danh mục `MessageKey` của `core::i18n` đã cấm bằng chữ, và
  đúng thứ Story 1.7 §Completion Notes #3 từ chối. **Chủ: story nào dựng điều khiển form thật
  HOẶC một custom element** — ứng viên gần nhất là Epic 3 *(bảng glossary)* và Story 4.2 *(cấu
  hình nhà cung cấp AI, có ô nhập thật)*.

### 🔴 MÓN MỚI — và món thứ nhất là một KHUYẾT TẬT SẢN PHẨM đã đo, chưa vá

### 🔵 ĐÍNH CHÍNH 2026-08-13 — CHẨN ĐOÁN "AD-34 GIÀNH TIÊU ĐIỂM" LÀ **SAI**

Ice ký đường ① *(cho `section.mode`/`section.panel` thôi giành tiêu điểm)* ngày 2026-08-13. **Bản vá đó KHÔNG được thi hành, vì phép đo tiếp theo cho thấy nó chữa một nguyên nhân không tồn tại** — và ghi lại ở đây thay vì im lặng bỏ qua một lượt ký.

**Không ai giành tiêu điểm cả.** Đo thẳng vào từng ứng viên:
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: isTypingZone (keys.ts:434-438) vẫn coi mọi tagName INPUT là vùng gõ, không phân biệt type. Epic 3 (GlossaryQuickAdd.vue:174, đã done) và Story 4.4 (PromptLibraryOverlay.vue:530, đang review) đã thêm input radio/checkbox thật. **Chủ: Story 4.4.**
  → 2026-10-06 (Story 4.4 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.

## Deferred from: code review of 2-3-hop-dong-flush-va-trang-thai-da-luu (2026-08-13)

- **Chưa đo caret có NHÌN THẤY trên một câu rỗng sau khi bỏ `min-width`.**
  Khối CSS *"KHÔNG ép câu rỗng chiếm chỗ"* cộng `.sent[contenteditable='true']{outline:none}` để
  lại một `<span>` rộng **0 px** không viền. e2e và bàn đo đều chỉ khẳng định chữ **hạ cánh được**
  (`execCommand('insertText')` trả `true`), không khẳng định caret **hiện ra** trước khi gõ. ⚠️ Đây
  là cùng vùng với ca đỏ đã công bố *(lượt gõ ĐẦU TIÊN vào một câu chưa dịch)*, và nó là ca
  **thường nhất** của tính năng — mọi Chương mới mở ra đều toàn câu rỗng. Đo nó cùng lượt với ca
  đỏ đó, đừng đo riêng. **Chủ: cùng chủ với ca đỏ** *(chờ phán quyết Ice)*.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: e2e/specs/grid-empty-cell.e2e.mjs:181-190 chỉ khẳng định execCommand('insertText') trả true (chữ hạ cánh được, inputType === 'insertText'), không có assert nào về getClientRects/outline cho caret trên câu rỗng TRƯỚC khi gõ. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.5.**
  → 🟡 2026-09-28 (Story 11.5, sửa Quyết định 16) — assert `getClientRects()` cho caret trên câu rỗng đo được `caretRectHeight === null` 3/3 lượt WKWebView cục bộ, khớp CẢ hai cách đọc ("caret không hiện" và "API không đo caret của một Range rỗng-cụm"), nên không phân biệt được. Ice sửa quyết định 2026-09-28 (xem Spec Change Log): gỡ assert đó, giữ nguyên các assert vùng chọn cũ trong `grid-empty-cell.e2e.mjs`. **Chủ: Epic 11** — Ice tự nhìn caret trên một ô rỗng ở lượt nghiệm thu tay trước khi Epic 11 đóng.

## Bàn đo Story 2.4 chỉ gõ được ASCII — NFR2/NFR18 chưa chạm tiếng Việt có dấu và chưa chạm IME

- Văn bản có **dấu tiếng Việt** trên đường gõ — mọi số của 2.4 đọc ra từ văn bản **ASCII**. **(Chủ: Story 2.4.)**
  → 🔵 2026-10-20 (rà nợ) — vẫn đúng: Ice ký 2026-08-19 "đường gõ giữ ASCII, phần tiếng Việt ghi nợ" vì `osascript keystroke` làm hỏng chữ có dấu (plan Story 2.4); chưa lượt đo nào gõ chữ có dấu. **Chủ: Story 2.4.**
- Đường **IME**, và cùng với nó là ca *"xoá lùi qua đầu câu"* — ca mà chính tệp này xếp là **ca
  thủng cao nhất theo dự đoán**, và là lý do `type-driver.sh` cố ý đòi tiếng Việt có dấu ngay từ đầu.

**Ba đường mở lại, mỗi đường một cái giá đã cân:**

| Đường | Được | Mất |
| --- | --- | --- |
| Bộ gõ tiếng Việt tầng OS *(VietTelex…)* | phím thật **và** dấu thật | thêm một phần mềm bên thứ ba vào chính máy đo — một biến chưa đo |
| `pbcopy` + `⌘V` | nội dung thật | đo `paste`, không đo gõ ⇒ đổi **nghĩa** con số NFR2 |
| Bộ bơm phím phát Unicode ở tầng CoreGraphics *(`CGEventKeyboardSetUnicodeString`)* | phím thật **và** Unicode thật | phải viết, và phải tự nghiệm thu là nó thật sự đi qua `beforeinput` |

🔵 Đường thứ ba là đường sạch nhất về mặt phương pháp và **chưa ai thử**.

**Chủ: Ice** · mở khi cần một bảng NFR2 nói được về tiếng Việt.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — mệnh đề NFR2, mà Story 10.9 phủ NFR1/3/4/5/19, không phủ NFR2; Ice chuyển sang mũi đo NFR2+NFR18 của Story 2.4. **Chủ: Story 2.4.**

## Deferred from: Sprint Change Proposal 2026-08-13 (FR21 thu hẹp)

- 📝 **Vế bằng MẮT của lượt sửa này chưa chạy — CHỦ: Ice.** Ba mệnh đề phải xác nhận trên
  `tauri dev` THẬT *(mọi bằng chứng ở trên là vitest trên happy-dom + cổng tĩnh, không phải
  WKWebView)*: ① bôi đen tiếng Việt trong Editor ⇒ Panel Lookup **giữ nguyên** nội dung;
  ② `Mod+Alt+L` trong Editor ⇒ **không** lượt tra nào *(Ice chốt 2026-08-13 bỏ luôn cả đường
  thủ công)*; ③ bôi đen ở Panel Source ⇒ tra bình thường, **không hồi quy**.
  ⚠️ Cùng món nợ hai nền tảng mà 1.6/1.14/1.16/1.17/1.18/2.2/2.3 đã để lại — chưa đo trên
  Windows.
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-13.** Ice chạy tay và báo **pass** cả ba mệnh đề ① ② ③ trên
  `tauri dev` thật. **Nửa còn HỞ: Windows/WebView2 — chưa chạy một lần nào.** Không làm tròn
  lên ✅: `EXPERIENCE.md`/`deferred-work.md §*Deferred from: 1-6-commandregistry-ba-che-do-va-tieu-diem-ban-phim (2026-08-04)*` đã ghi tên đúng lỗi *"nghiệm thu trên một
  engine rồi viết «tương đương»"*, và lượt sửa này chạm **vùng chọn trong `contenteditable`**
  — đúng một trong hai chỗ có tiền sử lệch engine mà Story 2.3 §9 gọi đích danh. Nửa Windows
  nhập vào lượt rà hai nền tảng cuối dự án *(Ice chốt 2026-08-12: trọn phần Windows dời về
  cuối)*, **không mở một món nợ mới**.

## Deferred from: 2-5-xac-nhan-segment-va-may-trang-thai (2026-08-14)

- 🔴 **`browser.keys()` ĐÁNH RƠI `Meta` đúng ở phím `Enter`, và CHỈ ở đó — giới hạn của BỘ ĐO.**
  Đo 2026-08-14 trong chính cửa sổ e2e, listener `keydown` pha capture trên `window`, một lượt chạy:

  | Lượt gọi | `code` nhận được | `event.metaKey` |
  |---|---|---|
  | `browser.keys(['Meta', '1'])` | `Digit1` | **`true`** |
  | `browser.keys(['Meta', '2'])` | `Digit2` | **`true`** |
  | `browser.keys(['Meta', 'Enter'])` | `Enter` | 🔴 **`false`** |

  ⇒ Hợp âm `Mod+Enter` **không bao giờ khớp** qua `browser.keys`: `sameMods` thấy một `Enter` trần.
  Hai hợp âm đối chứng đi qua **cùng đường mã, cùng cửa sổ, cùng lượt chạy** và mang đủ phím bổ
  trợ, nên đây là **bộ đo**, không phải sản phẩm — mệnh đề đó được phân xử bằng đối chứng, không
  bằng suy luận.
  ⚠️ Hệ quả: `e2e/specs/editor-confirm-segment.e2e.mjs` phát một `KeyboardEvent` **tổng hợp**. Nó
  đo trọn chuỗi *keymap → registry → command → IPC → `project.db`* trong WKWebView thật, nhưng
  **không** đo được rằng một phím **vật lý** `⌘↵` sinh ra đúng sự kiện đó — cùng hạng với vế *"một
  phím vật lý sinh ra `beforeinput`"* mà spec của Story 2.3 đã ghi.
  **Chủ: Story 1.22** *(nó sở hữu bộ chạy e2e và ba giới hạn chưa đóng của nó)*.
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: `editor-confirm-segment.e2e.mjs` vẫn phát `KeyboardEvent` tổng hợp, phím vật lý `⌘↵` chưa đo; hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: code review of 2-5-xac-nhan-segment-va-may-trang-thai (2026-08-14)

- ⚠️ **AC1 KHÔNG đạt ở câu cuối mỗi Chương — và nó không có lời giải trong phạm vi 2.5.** AC1 đòi
  *"trạng thái chuyển sang đã xác nhận **và vạch lề chuyển `confirmed`**"*. Lời giải đã ký (Quyết
  định #1, đường (a)) là **dời con trỏ sang câu kế tiếp**, vì `resolveSegmentRule` cho `primary`
  thắng `confirmed` và thứ tự đó là một quyết định 🔴 không được đảo. Ở **câu cuối Chương không có
  câu kế** ⇒ `confirmCurrentSegment` không dời được ⇒ vạch **ở lại `primary`** cho tới khi người
  dùng tự đi chỗ khác. `segment.status` trong CSDL thì **đúng**; chỉ vế thị giác của AC1 hụt.
  ⚠️ Không phải ca hiếm: nó xảy ra **đúng một lần mỗi Chương**, ở đúng câu cuối.
  ⚠️ Khuyết tật đã được ghi bằng chữ tại `src/panels/editorPanelState.ts:503-504` từ lượt dựng,
  nhưng **chưa vào sổ này** — tức nó là một mệnh đề không có chủ, đúng thứ sổ này tồn tại để chặn.
  **Chủ: Story 2.10** *(điều hướng segment — nó **dùng lại** đường dời con trỏ tối thiểu của 2.5
  chứ không dựng đường thứ hai, nên nó là chỗ duy nhất trả lời được câu "đi đâu khi hết Chương")*.

  → 🟡 **ĐÓNG MỘT NỬA 2026-08-18 (Story 2.10, Quyết định #6 đường (c) — Ice ký).**

  **Cách đóng:** `confirmCurrentSegmentUnguarded` nay ghi cờ `kyTrungCauCuoi` ở đúng nhánh biết
  sự thật (`following === undefined`), và cửa có khoá của `confirmCurrentSegment` biến nó thành
  `editorNavNotice = 'confirmed-last'` ⇒ thanh trạng thái nói *"Đã xác nhận câu cuối Chương. Con
  trỏ ở nguyên vì không còn câu nào phía dưới."*. ⇒ Người dùng **biết** chuyện gì vừa xảy ra.

  🔴 **PHẦN CÒN HỞ, và nó là đúng phần AC1 đòi:** vạch lề **vẫn `primary`**, không `confirmed`.
  Đóng bằng **thông tin**, không bằng **màu**. Hai đường đóng trọn đều bị loại, mỗi đường một lý
  do đã ghi:
  - **Đảo thứ tự `primary`/`confirmed` trong `resolveSegmentRule`** — 🔴 quyết định có chữ ký, không đảo.
  - **`⌘Enter` ở câu cuối nhả caret (`setEditorCaret(null)`)** — lo ngại *"bỏ rơi bộ đệm gõ"* mà
    story nêu đã bị **BÁC bằng phép đo** *(bước ① của `confirmCurrentSegmentUnguarded` đã
    `flushEditorBeforeDiscreteWrite()` trước lượt IPC, nên tập chờ sạch theo cấu tạo tại điểm
    gọi)*. Nhưng một rủi ro **khác** lộ ra khi đọc `onSelectionChange` (`GridPanel.vue:875-882`):
    đường đó dựng trạng thái `caretSegmentId === null` **trong khi DOM focus vẫn trong ô** — hai
    nguồn sự thật nói ngược nhau, **không cổng nào canh** — và `onSelectionChange` đặt lại id ở
    lượt dịch caret kế tiếp, nên hiệu lực thị giác chỉ **tạm**. Nó mua một vế thị giác tạm thời
    bằng một trạng thái lệch thường trực.

  ⚠️ Ca *"ký câu cuối ⇒ thanh nói ra"* ở `tests/frontend/editorNavNotice.test.ts` **cố ý KHÔNG
  kiểm vạch lề** — vạch vẫn `primary`, và một ca khẳng định ngược lại sẽ là một lời hứa sai nằm
  trong chính bộ test.

  **Chủ của phần còn hở: chưa có — nó cần một AD.** Vế thị giác chỉ đóng trọn được bằng cách đổi
  ngữ nghĩa của `resolveSegmentRule` *(một bất biến có chữ ký)* hoặc bằng một khái niệm caret thứ
  hai *("caret logic" tách khỏi "DOM focus")*. Cả hai là **quyết định kiến trúc**, và luật kho
  viết bằng chữ: *"đổi một bất biến kiến trúc là một `AD` MỚI, không phải một dòng mã"*.
  ⇒ **Chủ: Ice phân định → Winston soạn AD.** Story 2.10 dừng đúng ở đây thay vì tự chọn.

  🔵 **HỒ SƠ BÀN GIAO ĐÃ SOẠN 2026-08-17** (lượt code review ba tầng của 2.10, Ice ký đường 1):
  `planning-artifacts/ad-brief-2026-08-17-vach-le-cau-cuoi-chuong.md` — đúng khuôn hai tiền lệ
  (`ad-brief-2026-08-16-xuat-xu-ban-dich.md` · `ad-brief-2026-08-17-mo-hinh-hoan-tac.md`). Bốn
  đường trình kèm cái giá, không kèm khuyến nghị.
  🔴 **Và hồ sơ đó mang một phép đo MỚI làm khoảng hở rộng hơn mục này mô tả:** cột nhãn trạng
  thái (`GridPanel.vue:244-251`) khoá theo **cùng** `SegmentRuleValue`, nên ở câu cuối Chương nó
  đọc ra **"đang sửa"**, không *"đã xác nhận"*. Cột ấy **là** kênh khả năng tiếp cận *(vạch mang
  `aria-hidden="true"`, `:1368`, và doc-comment `:240-242` khai cột ⑤ là lý do vạch được phép
  ẩn)*. ⇒ Vế còn hở **không** chỉ là *"bằng màu"* như dòng trên viết — nó chạm **AD-34 §2** và
  **NFR17**. Mệnh đề *"đóng bằng thông tin, không bằng màu"* vì thế đúng một nửa: thanh trạng thái
  nói được, nhưng **hàng** thì không, và trình đọc màn hình chỉ có hàng.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: đòi AD mới cho trạng thái `confirmed` của vạch câu cuối. **Chủ: Winston.**

## Lượt Correct Course 2026-08-14 — bề mặt nhập lật sang lưới hai cột

- ⚠️ **Ngưỡng bố cục màn hình hẹp nay phải hiệu chỉnh cho HAI bố cục, không phải một.**

  UX-DR15 giữ **nguyên bốn con số** và **nguyên thứ tự hy sinh** — cả hai không đổi một chữ.
  Cái đổi là **số biến thể phải đo**: Ⓑ-1 *(lưới trên, hai panel dưới)* và Ⓑ-2 *(lưới trái toàn
  chiều cao)* co giãn khác nhau, nên một bộ số đúng cho một bố cục **không suy ra được** cho
  bố cục kia.

  **Chủ: Story 4.12** *(chủ cũ, chỉ mở rộng phạm vi)*.
  → 2026-10-06 (Story 4.12 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.
- 🔴 **BỘ E2E KHÔNG TỰ KIỂM DANH TÍNH PHIÊN — một lượt chạy có thể đo NHẦM ỨNG DỤNG.**
  *(Tìm ra 2026-08-14, Story 2.5b Task 1.2, vòng chẩn đoán 3.)*

  Máy chủ WebDriver nhúng **bám cổng cố định 4445** (`e2e/wdio.conf.mjs`). Trên máy Ice cổng
  đó đang bị một tiến trình khác giữ — `gdrive-su`, PID 19811, đo bằng
  `lsof -nP -iTCP:4445 -sTCP:LISTEN`. ⇒ Phiên nối vào **webview của ứng dụng đó**, và **mọi
  phép đo vẫn chạy, vẫn trả về số**.

  Đo được: lượt chạy đầu của bàn đo 2.5b tiêm DOM thành công, đọc hình học thành công, rồi trả
  `document.activeElement = BUTTON.sidebar-folder-tree__chevron` — một lớp CSS mà `grep` toàn
  kho cho **0 kết quả**. Nếu bàn đo không tình cờ in `activeElement` ra thì lượt đó đã đẻ ra một
  bảng số trông hoàn toàn hợp lệ **về một ứng dụng khác**.

  ⚠️ Đây đúng hạng với hình dạng hỏng mà `onComplete` của `wdio.conf.mjs` đã dựng hàng rào
  (*"mọi ca vẫn xanh, vì một kho thật cũng là một kho mở được"*) — chỉ khác chỗ hỏng.

  **Đường ra đã đo:** cả hai phía đọc `TAURI_WEBDRIVER_PORT` — `getEmbeddedPort` của
  `@wdio/tauri-service` và crate `tauri-plugin-wdio-webdriver-1.3.0/src/lib.rs:24`. Chạy với
  `TAURI_WEBDRIVER_PORT=4467` cho phiên đúng (`location.href = http://localhost:1420/`,
  `#app` có mặt). ⇒ **Không** cần giết tiến trình của người dùng.

  **Còn hở:** bộ e2e thường trực vẫn **không** có phép kiểm nào. Bản vá đúng hình dạng là một
  `before` hook khẳng định `location.href` + sự có mặt của `#app` **trước** ca đầu tiên, cộng
  một lượt chọn cổng trống thay vì hằng số. 2.5b **không** nhận việc này: nó nằm ngoài phạm vi
  story và chạm vào hạ tầng của cả bộ.

  **Chủ: Story 1.22** *(bộ chạy e2e trong webview thật — cùng chủ với ba giới hạn đã ghi ở
  `wdio.conf.mjs`)*.
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: hook `before` ở e2e/wdio.conf.mjs:856 chỉ nối cầu `invoke`, không khẳng định `location.href`/`#app`; cổng vẫn rơi về hằng 4445 khi không có `TAURI_WEBDRIVER_PORT`; hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**
- ⚠️ **Command id nằm CỨNG trong spec e2e, và không cổng nào canh mối nối đó.**
  *(Tìm ra 2026-08-15, Story 2.5b.)*

  `shortcuts-capture-mouse.e2e.mjs` ghi `TARGET_COMMAND = 'layout.toggle_source'`. Story 2.5b
  đổi `PANEL_SUFFIXES` *(bốn → ba)* nên command đó **thôi tồn tại**, và lượt đổi tên đi qua
  sạch **chín cổng, `npm run build`, và cả vitest** — `check:commands` đọc `src/**`, không đọc
  `e2e/**`. Nó chỉ lộ ra ở lượt chạy e2e **bằng tay**, dưới dạng một timeout 10 giây nói *"phần
  tử không hiện"*: một câu đúng về triệu chứng và **câm về nguyên nhân**.

  ⇒ Đã sửa tại chỗ. Còn hở: **cơ chế**. Một cổng đối chiếu id trong `e2e/**` với bộ đăng ký
  thật sẽ đóng nó, và nó rẻ — `check:commands` đã nạp bộ đăng ký sẵn.

  **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: không script `scripts/check-*.mjs` nào đọc `e2e/specs`; spec vẫn ghi cứng `TARGET_COMMAND` (shortcuts-capture-mouse.e2e.mjs:45). **Chủ: Amelia.**
- 🔴 **TASK 8 ĐÃ ĐO — SỐ GIAO CHO STORY 2.4. MỘT ĐƯỜNG VƯỢT TRẦN NFR2 15 LẦN.**
  *(2026-08-15, WKWebView 605.1.15, macOS 15.6, bản dựng thật.)*

  | Phép đo | 2.000 câu | **9.850 câu** *(mốc cũ)* |
  |---|---|---|
  | node DOM trong lưới | 10.005 | **49.256** *(5 node/câu — đúng năm cột)* |
  | một lượt `selectionchange` + 2 frame | 12 / 34 / 34 ms | **24 / 33 / 33 ms** |
  | một lượt **DỜI CON TRỎ** | 226 / 173 / 195 / 189 / 161 ms | 🔴 **770 / 706 / 767 ms** |

  ⇒ **Đường dời con trỏ vượt trần 50 ms/frame của NFR2 khoảng 15 lần** ở 9.850 câu, và ~4 lần
  ở 2.000 câu. Đây là đường **thường nhất** của tính năng: mỗi lần người dùng bấm sang câu khác.

  ⚠️ **Mốc cũ mất hiệu lực THEO CẤU TRÚC, không bị đóng** — `:2113-2129` đo *"dựng 9.850
  `<span>`"* (300,1 ms Blink · 1.308,0 ms WebKit). Lưới không dựng `<span>` nào; nó dựng
  **49.256 node** trong năm cột `subgrid`. Hai con số **không so được với nhau**, và ghi chúng
  cạnh nhau như một lượt "cải thiện" là nói dối.

  ⚠️ `:2198-2207` *(`:data-caret` dựng lại **toàn** danh sách mỗi `selectionchange`)* thì
  **vẫn còn hiệu lực về cơ chế**: lưới vẫn tính lại `ruleById` trên **toàn** danh sách mỗi lượt
  dời con trỏ, cộng một lượt Vue vá lớp trên `N × 2` ô. Hình dạng đổi, điểm nghẽn thì không.

  🔴 **KHÔNG tối ưu mù** *(Quyết định #7, Ice ký)*: số này được **báo**, không được vá vội. Ba
  đường đã thấy — ảo hoá hàng *(spine Giai đoạn 3)* · tính `rule` tại chỗ thay vì một `Map`
  toàn danh sách · tách lớp `editing` khỏi lượt tính lại — chưa đường nào được **đo**.

  ⚠️ Một khuyết tật của **bàn đo** đã bắt và ghi ra: lượt đo đầu ở 9.850 hàng cho **26.927 ms**
  cho một lượt `selectionchange`, rồi 33 ms ở hai lượt kế. Con số đó **không** phải chi phí
  thao tác — nó là **lượt bố cục lần đầu** của 49.256 node còn đang chạy, vì `waitForExist` trả
  về ngay khi ô ĐẦU TIÊN có mặt. Bản sửa chờ nhịp frame rẻ trước khi bấm đồng hồ.

  **Chủ: Story 2.4** *(sở hữu bộ đo NFR2/NFR18 — 2.5b **giao số**, không tự chấm, B9)*.
  → 🔵 2026-10-20 (rà nợ) — vẫn đúng ở `bf3f47f`: lưới chưa ảo hoá (mọi `v-for` của `GridPanel.vue` chạy trên toàn `editorSegments`), `ruleById`/`ruleClassById` tính lại trên toàn danh sách mỗi lượt dời con trỏ; 2.5c, 2.5d, 2.11 không đo lại, nên 706–770 ms vẫn là số mới nhất. Lượt rà này không đo lại, không vá. **Chủ: Story 2.4.**
  → 🔵 2026-10-22 — Ice tách đường dời con trỏ khỏi Task 6/AC13 của Story 2.4 thành bug 2.14 (`epic-bien-tap-theo-segment/tickets/bug-doi-con-tro-cham-o-chuong-lon.md`); 2.4 vẫn đo gõ kèm auto-save. **Chủ: Story 2.14.**
  → 🟡 2026-10-22 (Story 2.14) — đã thử `v-memo` ở bốn `v-for` và tách vế con trỏ khỏi `ruleById`, rồi bỏ theo quyết định của Ice cùng ngày vì không có lợi ích đo được: ở 9.850 câu (WKWebView 605.1.15, bản debug nạp Vite, n=3–4) bấm chuột 663/634/645 ms (trước 688/661/733), `Mod+Alt+ArrowDown` 669/627/711 ms (trước 677/735/777/709). Thử tách phần trong cùng phiên: `setPosition` vào ô bản dịch `contenteditable` ~600 ms, vào ô nguyên văn 27–34 ms, đổi class thuần 33 ms, phần JS đồng bộ 0–14 ms, nên chi phí nghi nằm ở WebKit khi vùng chọn vào một trong 9.850 vùng sửa được, không ở Vue; chưa có phép gỡ đối chứng. Bàn đo: `_bmad-output/implementation-artifacts/2-14-ban-do/`. **Chủ: Story 2.14.**
- Một phím gõ ở Chương 9.850 câu tốn 661–762 ms tới hết hai frame (`InputEvent` tổng hợp, WKWebView, bản debug nạp Vite, trước khi sửa) và 611–795 ms sau `v-memo`; vượt trần 50 ms của NFR2 cùng cơ chế vùng sửa được. Story 2.14 chỉ đo, không đụng đường gõ.
  Bàn đo: `_bmad-output/implementation-artifacts/2-14-ban-do/do-doi-con-tro.e2e.mjs`. **Chủ: Story 2.4.**
  → 2026-10-23 — đường gõ sang bug 2.15, cùng mục "App tụt lại ~15 giây…". **Chủ: Story 2.15.**
  → 🟡 2026-10-23 (Story 2.15) — bản sửa chỉ đổi cách tính của slot lưới, chưa đóng: bản release thật, gõ 300 phím ở 10 phím/giây rồi `Mod+Enter`, 9.850 câu vẫn tụt 157–163 giây ở phím cuối và `Mod+Enter` (trước sửa 188–193 giây), mỗi phím ~0,5 giây; 122 câu đạt từ trước sửa (≤ 55 ms). Số trong `_bmad-output/implementation-artifacts/2-15-ban-do/`. Ranh giới của vé cấm đổi cấu trúc lưới nên vé dừng `blocked`, nguồn chi phí còn lại chưa tách. **Chủ: Ice.**
  → 🟡 2026-10-24 (Story 2.16) — lưới chia khối 200 hàng (`8260a92`) chữa phần xếp hàng: release, 9.850 câu, 300 phím ở 10 phím/giây, không còn phím chờ, phím cuối 56–77 ms, `Mod+Enter` 68–97 ms. Còn hở mệnh đề một phím ≤ 50 ms tới hết hai frame của NFR2: độ trễ từng phím p50 20–38 ms, p95 43–75 ms. Số ở `_bmad-output/implementation-artifacts/2-16-ban-do/HANDOFF.md` §Nghiệm thu lần ba. **Chủ: Story 2.4.**
- 🔵 **NGUYÊN VĂN của lượt đỏ chập chờn `attribution-focus` — ĐÃ BẮT ĐƯỢC 2026-08-15.**

  `wdio.conf.mjs:68-78` ghi món này từ 2026-08-12 và nói thẳng nó còn hở: *"Lần đỏ ②:
  `attribution-focus` — **CHƯA chẩn đoán**, nguyên văn lỗi không kịp bắt."* Lượt nghiệm thu
  cuối của Story 2.5b bắt được nó:

  > Vào `workspace` rồi mà không thấy `[data-attribution-open]` sau 30 giây.

  ⇒ Lượt đỏ nằm ở **fixture**, không ở một khẳng định nào về sản phẩm: `openWorkspaceWithWork`
  hết giờ chờ dải chip nguồn của Panel Lookup render. Nó **không** phải một hồi quy tiêu điểm,
  và **không** phải ca `Escape` mà spec được dựng để canh.

  **Cỡ mẫu của ngày 2026-08-15** *(Story 2.5b, cùng máy, cùng nhị phân)*: **bốn** lượt chạy cả
  bộ — spec này **3 xanh · 1 đỏ**; chạy một mình ngay sau lượt đỏ: **xanh**.

  ⚠️ **Vẫn CHƯA có nguyên nhân**, chỉ có triệu chứng. Ứng viên chưa loại trừ: dải chip chỉ
  render khi `dictSources.length > 0`, tức sau **một lượt IPC nữa** sau khi đổi chế độ — một
  máy đang bận *(lượt chạy cả bộ vừa dựng xong một Chương 9.850 câu ở spec trước)* có thể vượt
  trần 30 giây. Đó là một giả thuyết **có thể đo**: nới trần rồi đếm lại.

  ⚠️ Đừng đọc mục này thành *"đã đóng"*. Thứ đóng được hôm nay là **vế nguyên văn**, đúng thứ
  bản ghi cũ nói là còn thiếu.

  **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: giả thuyết `dictSources` cần thêm một lượt IPC chưa đo; hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: 2-5c-cat-bo-cau-khoi-ban-dich (2026-08-15) — ghi LÚC KÝ, không lúc nghiệm thu

- **Và đặc tả không mô tả CƠ CHẾ.** `prd.md:458` · `epics.md:130,2343` · `EXPERIENCE.md:132` đều
  chỉ mô tả **kết quả** *("phạm vi do người dùng chọn từng lần")*. Không tài liệu nào của dự án
  nói Shift+click, kéo chọn, hay Shift+mũi tên. ⇒ Dựng nó trong story này là **tự thiết kế một
  tương tác chưa ai đặc tả**, không phải thi hành một đặc tả đã có.

⚠️ **Bẫy đọc, ghi ra vì hai khái niệm trùng tên:** `selectionContract.ts` phục vụ **chọn văn bản
trong một cột** cho Auto-Lookup. Nó **không phải** cơ chế chọn nhiều **hàng**. Ai đóng món này
đừng cắm vào đó — ngoài chuyện sai khái niệm, `check-commands.mjs:1876-2113` Kiểm F đếm **tĩnh**
số lời gọi `useSelectionSurface(...)` literal *(sàn 6, bảng theo tệp `GridPanel.vue: 2`)*, nên một
lượt cắm nhầm vừa sai ngữ nghĩa vừa làm cổng đỏ.

**Chủ: một story sau của Epic 2 có động tới lưới** — ứng viên tự nhiên là **2.8** *(gộp và tách
segment tường minh)*, vì nó là story đầu tiên trong epic **buộc** phải có một khái niệm "nhiều
segment cùng lúc" ở tầng UI. 🔴 Ai nhận: **đừng** sửa `epics.md` cho khớp mã đã viết
(`project-context.md:456-458`) — AC1 vẫn đúng, chỉ là đường đi chưa tới.

→ 🟡 **2.8 ĐÃ XÉT VÀ TỪ CHỐI — món này VẪN HỞ, chủ chuyển đi.** Quyết định #1, Ice ký đường
**(a)** ngày 2026-08-17: gộp đúng **hai** câu *(câu có caret + câu liền trên)*, không dựng
chọn nhiều hàng. Lý do y hệt lý do 2.5c đã ghi và nó **vẫn đứng**: không tài liệu nào của dự
án mô tả **cơ chế** chọn. ⇒ Ứng viên *"2.8"* ở trên **hết đúng**; chủ mới: một story sau của
Epic 2, hoặc một story UX dựng cơ chế chọn nhiều hàng trước.
⚠️ **Đọc kèm:** AC7 vế *"nhiều mảnh"* — khoảng hở song sinh của AC6 — thì 2.8 **đã đóng** ở
lượt code review 2026-08-17 bằng cơ chế **tích luỹ điểm cắt**, một tương tác Ice ký tại chỗ.
Hai khoảng hở cùng hình dạng, hai số phận khác nhau, và cái khác nhau là: tách chỉ cần nhiều
**điểm trong một câu**, còn gộp cần nhiều **câu** — chỉ vế sau mới đụng khái niệm chọn hàng.

### 🟡 AC5 vế "ẩn hoàn toàn ở đầu ra" — hai bề mặt tiêu thụ CHƯA TỒN TẠI

**Số đo 2026-08-15 (mở tệp ra đọc, không suy từ tên):**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Story 2.8 đã từ chối chọn nhiều hàng cho GỘP (Ice ký 2026-08-17). Story 4.9 dựng vùng chọn nhiều-segment (anchor/focus) nhưng CHỈ cho dịch hàng loạt AI; doc-comment tệp đó tự nói không đụng caret hay editor.merge_segments; còn thiếu: Chưa có cơ chế chọn nhiều hàng nào phục vụ GỘP segment; vùng chọn của Story 4.9 tách biệt có chủ ý khỏi caret và khỏi lệnh gộp. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.5.**
  → 2026-09-28 (Story 11.5, Quyết định 7 của Ice, option B) — chuyển chủ: không tài liệu nào của dự án (`prd.md`/`epics.md`/`EXPERIENCE.md`) mô tả cơ chế chọn một dải câu, và Story 11.5 không dựng mã chọn lựa mới (§Never của spec). **Chủ: Sally** — đặc tả cơ chế chọn (Shift+click/kéo/Shift+mũi tên) cho cả AC1 (dải câu, mục này) lẫn AC6 (nhóm gộp, mục `deferred-work.md` §Story 2.8 "AC6 vế gộp một NHÓM"); một story sau dựng dựa trên đặc tả đó.
- `src/modes/ReadingMode.vue` — template chỉ có một `<p>` chở `t('mode.reading.status')`.
  Doc-comment tự ghi *"KHUNG RỖNG có chủ ý… toàn bộ thuộc Epic 5"*; `modeState.ts:30` xác nhận
  *"cả ba chế độ đều rỗng"*.

**Ice ký Quyết định #2 đường (b):** story này dựng **hàm thuần lọc ở Rust** + test hợp đồng khẳng
định câu đã cắt bỏ không xuất hiện. Đó là **cái chốt**, không phải bề mặt.

⇒ Vế còn hở là **hai lượt CẮM VÀO chốt đó**: **(Chủ: Epic 5.)**
- Bản xuất → **Epic 8** *(Story 8.3 · 8.4 · 8.6)*
  → 🟡 2026-10-07 (Story 8-3) — 8.3 là bề mặt xuất đầu tiên gọi chốt: `export_docx_two_column` đi qua `segments_in_translation`, và `export_docx_contract.rs` đỏ khi bỏ phép lọc (3 ca). Còn 8.4 · 8.6. Chủ: Epic 8.

### 🔴 CÒN HỞ, và đây là món lớn hơn cả hai mục trên: nghĩa vụ FR133 chỉ phát biểu MỘT CHIỀU

**Phát hiện, đã grep để chắc (2026-08-15):** nghĩa vụ *"ẩn hoàn toàn câu đã cắt bỏ"* chỉ được phát
biểu **từ FR133 áp xuống**. Các FR xuất bản *(FR87 · FR88 · FR89 · FR121 · FR130 · FR131)* và các
Story của Epic 5 / Epic 8 **không AC nào tham chiếu ngược lại FR133**.

🔴 **Vì sao đây là một lớp lỗi chứ không một chỗ thiếu chữ:** một nghĩa vụ chỉ có chiều đi xuống
thì **không có ai canh ở phía tiêu thụ**. Người viết Story 8.3 đọc AC của chính nó, thấy đủ, và
xuất ra một tệp `.docx` có nguyên câu người dùng đã quyết định bỏ. Không cổng nào đỏ, không test
nào đỏ — đúng tiêu chí của §Critical Don't-Miss Rules: *"vi phạm được mà không cổng nào đỏ"*.

⚠️ Và loại suy trong chính đặc tả **dẫn sai đường ở đúng vế này**: `epics.md` và
`EXPERIENCE.md:126` viết *"đúng khuôn `translate="no"` của XLIFF"*. Trong XLIFF 2.0,
`translate="no"` **khoá** một unit và **GIỮ NGUYÊN nội dung trong bản xuất** — nó là *"đừng dịch
cái này"*, không phải *"bỏ cái này đi"*. Loại suy đúng ở vế *"trục độc lập"*, **sai** ở vế hành vi
đầu ra. Người đọc `EXPERIENCE.md:126` rồi đi viết phần xuất bản sẽ làm **ngược** AC5.

**Chủ: Ice** — quyết định: có thêm một AC tham chiếu FR133 vào Story 5.11–5.13 và 8.3 · 8.4 · 8.6
không. Đây là một quyết định về **quy hoạch**, không phải một dòng mã, nên nó không tự đóng được ở
tầng dev.
→ 🟡 2026-10-08 (Story 8-4) — 8.4 mang FR133 thành tiêu chí 6 (Ice đã quyết ở Notes của vé): `paragraphs_by_flag` dời cờ kết đoạn của câu bị lược về câu còn lại liền trước ở cả hai cột; đối chứng: bỏ phép dời ⇒ ca FR133 cột trái đỏ. Còn 5.11–5.13 · 8.6. Chủ: Ice.

### 🔴 MÓN MỚI — `ornament` làm màu chữ: đặc tả nói một đằng, cổng cưỡng chế một nẻo

**Phát hiện giữa Task 4 của Story 2.5c, và nó không phải chỗ dev đọc sót.** `DESIGN.md:148`
khai `grid-row-omitted: { color: **ornament**, decoration: line-through }`. Vế **màu** của
dòng đó **không thi hành được**: `tokens.json` `contrast.neverTextTokens` ghi cho `ornament`
câu *"KHÔNG một ngoại lệ nào — token này không bao giờ là màu chữ"*, và
`check-tokens.mjs:1300-1334` cưỡng chế nó với một bảng miễn trừ **cố ý rỗng** *(chính Ice dọn
nó rỗng ở lượt ra mã 2.5b, gỡ một miễn trừ chết cho ký tự `⏐`)*.

**Đo 2026-08-15 trên nền `surface`, sàn AA = 4,5:**

| Token | Sáng | Tối | |
|---|---|---|---|
| `ornament` | **2,44** | **2,64** | trượt |
| `on-surface-variant` | **5,60** | **5,56** | đạt |

🔴 **Phép tự kiểm đã CHẠY, không phải một lời khẳng định:** đặt
`.cell.omitted { color: var(--color-ornament) }` ⇒ `check:tokens` **ĐỎ** với
`FAIL src/panels/GridPanel.vue:1321 — `ornament` dùng làm màu chữ`. Trả lại ⇒ **XANH**. Cổng
này bít thật, không chỉ khai trên giấy.

⇒ **Quyết định #6, Ice ký 2026-08-15: đường (a)** — `on-surface-variant` + `line-through`.
`DESIGN.md:148` đã **sửa tại chỗ** cho khớp.

**⚠️ Và lượt này lộ ra một món CŨ, cùng lớp, chưa ai đóng:** `DESIGN.md:145` và `:146` vẫn
khai `color: ornament` cho `grid-num-col` và `grid-state-col`, trong khi
① mã đã dùng `on-surface-variant` cho cả hai từ Story 2.5b *(`GridPanel.vue`, Quyết định
#9(a) — cùng lý do nguyên văn: **"đây là chữ thật, không phải nét"**)*, và
② **chính `DESIGN.md:213` tự mâu thuẫn với chúng**: *"`ornament` và `tm-rule` là màu của nét,
không bao giờ là màu của chữ. Mọi chữ, kể cả nhãn 10px, tối thiểu phải là
`on-surface-variant`"*.
⇒ Hai dòng đó **đã sửa cùng lượt** — chúng là đúng cái *"nửa là MỘT DÒNG CHUỖI thì rơi"* mà
lượt ra mã 2.5b đã gọi tên thành một **khuôn lặp lại ba lần**. 🔴 Đây là lần **thứ tư**.

→ 🔵 **TUÂN THỦ XÁC NHẬN 2026-09-05 (Story 6.5) — không phải một lần đóng, chỉ ghi lại phép
tự kiểm đã chạy.** `ImportPreviewOverlay.vue` (tầng 3 mới, hiện thứ sắp xoá bằng
`.ip-cleanup-struck`) dùng `text-decoration: line-through` kèm `text-decoration-color:
var(--color-ornament)` cho phần văn bản bị luật làm sạch đánh dấu — ĐÚNG khuôn
`DESIGN.md:213` ("`ornament`... không bao giờ là màu của chữ"), KHÔNG đặt `color:
var(--color-ornament)` ở đâu trong file. `npm run check:tokens` xanh sau lượt này, và tự thử
đặt `color: var(--color-ornament)` vào `.ip-cleanup-struck` để xem cổng có bắt được không —
cổng ĐỎ đúng như `check-tokens.mjs` hứa, rồi trả lại. Luật không đổi, chỉ thêm một chỗ nữa đã
tuân thủ nó.

**Chủ: Ice** — món còn lại **không** phải một dòng chữ nữa mà là một câu hỏi về quy trình:
`DESIGN.md` §components hôm nay **không có cổng nào canh**, nên nó trôi khỏi mã mỗi story và
mỗi lần đều được phát hiện bằng mắt của một lượt sau. Ba ứng viên, chưa đường nào được đo:
một cổng đối chiếu §components với CSS · gộp §components vào `tokens.json` để cổng sẵn có
nhìn thấy · hoặc chấp nhận nó là tài liệu-người-đọc và **gỡ** các giá trị màu khỏi đó.

### 🟡 Task 7.4 — độ trễ dời con trỏ: KHÔNG đo lại ở story này, và lý do là một phép đo

Story 2.5c thêm **một `:class` boolean** (`omitted: s.is_omitted`) vào **bốn** trong năm
`v-for` của lưới. Nó **không** đổi cấu trúc DOM: không node mới, không phần tử bọc, số node
mỗi hàng vẫn là **5**.

⚠️ Nhưng nó **không phải zero**: mỗi lượt Vue vá lớp nay tính thêm bốn biểu thức boolean trên
mỗi hàng. Ở 9.850 câu đó là 39.400 phép đọc thuộc tính mỗi lượt dời con trỏ — trên một đường
2.5b đã đo **706–770 ms**, tức **vượt trần 50 ms/frame của NFR2 khoảng 15 lần** *(mốc
`:3164-3194`)*.

🔴 **Không tự chấm "không ảnh hưởng đáng kể"** — đó là một suy luận, và luật đo của dự án cấm
đánh dấu đạt bằng suy luận. Số này **giao lại**, không tự đóng.
**Chủ: Story 2.4** *(sở hữu bộ đo NFR2/NFR18)* — khi bộ đo chạy lại, chạy trên cây **sau**
2.5c và so với 706–770 ms, chứ đừng so với một mốc trước lưới.

### 🟡 AC3 — vế "hàng vẫn thẳng hàng trong subgrid" chưa có phép đo của riêng nó

Task 4.5 đòi kiểm bằng mắt rằng hàng đã cắt bỏ vẫn **thẳng hàng** với các hàng khác và khoảng
thở `is_paragraph_end` không vỡ. Lượt cài đặt **không** đụng chiều cao: nó thêm `color` +
`text-decoration`, hai thuộc tính không tham gia bố cục.

⚠️ Vẫn ghi ra vì `happy-dom` **không phải WebKit** — mọi mệnh đề hình học thuộc bàn đo hoặc
e2e, và **không đường nghiệm thu nào của story này khẳng định nó**. Một `line-through` trên
một ô có `SourceHanViet` bên trong *(cột nguyên văn, chế độ song song)* là chỗ chưa ai nhìn:
gạch ngang **kế thừa** xuống mọi con, nên phần Hán Việt cũng bị gạch — đúng hay không thì
chưa có ai phán.
**Chủ: Ice** *(một lượt nhìn bằng mắt)* — hoặc một story sau có động tới cột Hán Việt.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: code review of 2-6-lich-su-phien-ban-segment-va-khoi-phuc (2026-08-16)

- ⚠️ **`restore_segment_version` KHÔNG hỏi lại khi văn bản hiện tại là chuỗi RỖNG**, và vế miễn
  trừ đó (`!current_text.is_empty()`, `segment.rs`) nay đã có lý do viết ra tại chỗ nhưng
  **chưa có một ca hợp đồng nào** dựng tình huống. Hôm nay vô hại — ô rỗng không có chữ nào của
  người dùng để mất, và bỏ vế này đi thì mọi câu **chưa dịch** đều bị hỏi một câu vô nghĩa ở
  lượt khôi phục đầu tiên *(mà một hộp thoại hỏi thừa là thứ làm người dùng bấm "đồng ý" theo
  phản xạ, tức làm chốt THẬT mất tác dụng)*. 🔴 Nhưng mệnh đề *"rỗng = không có gì để mất"* hết
  đúng vào ngày **"rỗng" mang một nghĩa RIÊNG** khác *"chưa dịch"* — ví dụ một lượt xoá sạch có
  chủ ý ở Review Mode, hay một segment về hưu do gộp/tách. **Chủ: Story 2.8** *(gộp/tách segment
  — chỗ gần nhất mà "rỗng" có thể tách nghĩa)*.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: commands/segment.rs:810-820 (comment chưa đổi) vẫn cảnh báo rỗng = chưa dịch là miễn trừ có chủ ý, chưa có ca hợp đồng nào dùng tình huống rỗng-mang-nghĩa-khác; `split_at` của Story 2.8 coi mảnh rỗng = chưa dịch, không tạo nghĩa mới. **Chủ: Epic 8.**

## Story 2.8 — gộp và tách segment tường minh (2026-08-17)

- 🟡 **AC6 vế *"gộp một NHÓM"* đóng một nửa** — chữ ký #1(a) của Ice (2026-08-17) chốt gộp
  **đúng hai**: câu đang có caret và câu liền trên. Tầng thuần đã sẵn sàng cho `n` bất kỳ
  (`core::segment::regroup::merge` nhận một lát cắt, `paragraph::merged` cũng vậy), nên phần
  còn thiếu là **bề mặt chọn nhiều hàng** — thứ không tồn tại trong kho
  (`editorPanelState.ts:57` là một `Ref<number | null>`) và **không tài liệu nào của dự án mô
  tả cơ chế chọn**: không Shift+click, không kéo chọn, không Shift+mũi tên ở PRD, epics,
  `EXPERIENCE.md` hay `DESIGN.md`.
  ⚠️ Đây là **lượt lặp lại thứ hai** của đúng một câu hỏi — Quyết định #1 của Story 2.5c hỏi y
  hệt cho *"một dải câu"* của FR133 và Ice cũng ký *"một câu"*, ghi nợ với chủ là *"ứng viên tự
  nhiên là 2.8"* (`:3397-3424`). Nay 2.8 đã đi qua và **không** mở nó ⇒ món nợ **đổi chủ**, chứ
  không đóng. **Chủ: một story sau của Epic 2 dựng cơ chế chọn nhiều hàng** — và story đó phải
  đóng **cả hai** món cùng lượt.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: segmentSelectionState.ts (Story 4.9, review) đã dựng cơ chế chọn nhiều hàng thật (anchor+focus) nhưng chỉ nối vào dịch theo lô AI; mergeSegments (editorPanelState.ts:2653) vẫn nhận một id, gộp đúng hai câu như Story 2.8 chốt; còn thiếu: Cơ chế chọn nhiều hàng đã có sẵn nhưng chưa nối vào gộp segment; AC6 vế 'gộp một NHÓM' vẫn chưa đóng. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.5.**
  → 2026-09-28 (Story 11.5, Quyết định 7 của Ice, option B) — chuyển chủ, cùng lượt với mục AC1 "một dải câu" (`deferred-work.md` §Story 2.5c/2.8 "AC1 mechanism gap"): không tài liệu nào đặc tả cơ chế chọn nhiều hàng để gộp một NHÓM; Story 11.5 không dựng mã chọn lựa mới (§Never của spec). **Chủ: Sally** — đặc tả cơ chế chọn cho cả AC1 lẫn AC6 (mục này); một story sau dựng dựa trên đặc tả đó.
- 🔴 **`⌘/` có thể là một phím tắt CHẾT trên bàn phím thật, và bộ đo không phân biệt được.**
  Đo 2026-08-17 trong cửa sổ Tauri thật: `browser.keys(['Meta', '/'])` giao một `keydown` mang
  **`code: "/"`**, không `"Slash"` ⇒ hợp âm `Mod+Slash` **không khớp**, `defaultPrevented:
  false`, **0** command chạy. Đối chứng cùng lượt: `⌘M` giao `code: "KeyM"` ⇒ khớp.
  ⚠️ **Ice thử tay 2026-08-17 và báo *"đã thử ⌘/ nhưng không có gì xảy ra"*.** Số đó **không
  tách được hai khả năng**, và phải ghi ra đúng mức: lượt thử ấy diễn ra khi mã còn mang khuyết
  tật `caretPositionFromPoint` (xem mục dưới), nên *"không có gì xảy ra"* cũng là triệu chứng
  đúng của **thiếu điểm cắt**, không riêng của một hợp âm chết.
  🔴 Hai đường đóng, và **không** đường nào là "nới hằng cho hết đỏ": ① một lượt gõ `⌘/` bằng
  tay **sau bản vá này**, trên một câu đã bấm vào cột nguyên văn; ② nếu vẫn câm thì `keys.ts`
  phải chấp cả hai `code` — và đó là một lượt nới **danh mục đóng**, tức một quyết định.
  **Chủ: Ice.**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- 🟡 **Luật `is_omitted` khi gộp (chữ ký #5(a)) chưa có chỗ đứng trong spine.** Ice phán định
  2026-08-17 rằng *"bất kỳ mảnh nào đã cắt ⇒ segment mới đã cắt"* nằm **trong biên độ AD-5** và
  **không** cần một `AD` mới ⇒ cửa chặn Task 0.4 không kích hoạt. Nhưng hôm nay nguồn **duy
  nhất** phát biểu luật ấy là một ca test
  (`merging_carries_the_omitted_flag_from_any_piece_not_from_all_of_them`) cộng một doc-comment.
  ⚠️ Và nó **ngược chiều** AD-47 ④ ở ca bất đồng — 47 ④ chọn chiều bi quan cho một **nhãn**, luật
  này chọn chiều an toàn cho một **quyết định của người dùng**. Hai cột cùng một ca mà khác
  chiều là đúng thứ một story sau sẽ đọc nhầm. **Chủ: Ice** *(một dòng trong AD-5, hoặc một mục
  của AD kế tiếp chạm segment)*.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: ghi luật `is_omitted` khi gộp vào spine là việc của spine, không của story. **Chủ: Winston.**
- 🔴 **Bộ e2e KHÔNG giao được một cú bấm chuột tới cột nguyên văn** — đo 2026-08-17, ba cách
  nhắm *(toạ độ tuyệt đối · `origin` + lệch · `origin` trần)*, và **cùng lệnh đó trên ô
  `[data-col="tgt"]` thì ăn**. ⇒ Spec `segment-merge-split.e2e.mjs` phải bắn một `MouseEvent`
  **tổng hợp** lên ô, với toạ độ lấy từ hộp dòng thật.
  ⚠️ **Vế KHÔNG được phủ, và phải nói ra:** *"một cú bấm CHUỘT THẬT vào cột nguyên văn có tới
  được `onSourceCellMouseUp` không"*. **Chủ: Ice** *(một lượt bấm tay)*, hoặc **story hạ tầng
  e2e** nếu nó tìm ra cách lái con trỏ tới một vùng không soạn thảo được.
  🔵 Gộp vào cùng chủ với hai món đã có: `devServerIsUp()` tin một Vite hấp hối (`:3345-3354`)
  và `FLUSH_WAIT_MS` thua một máy đang biên dịch (`:3902-3906`).
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`. **Chủ: Story 11.2.**
  → 2026-09-26 (Story 11.2, Pha 4) — `realClick` đo được KHÔNG còn đúng như mục này khai: nó CÓ giao `mouseup` tới `document`. Cái chặn thật là hai lớp khác: ⓐ nguồn hai dòng khiến toạ độ gốc phần tử của WebDriver rơi vào khe giữa hai dòng; ⓑ `mouseup` tổng hợp của driver mang `metaKey:false`/`isTrusted:false` dù một input-source phím riêng đang giữ mã W3C của Meta ⇒ `onSourceCellMouseUp`'s `hasPrimaryModifier` không bao giờ qua — ⓑ một mình đã đủ chặn, bất kể toạ độ. `segment-merge-split.e2e.mjs` giữ nguyên `MouseEvent` tổng hợp. **Chủ: Epic 11** (lượt dùng thật, đúng như Quyết định 11 đã hẹn).

## Deferred from: code review of story-2.8 (2026-08-17)

- 🔴 **Luật `is_omitted` khi gộp (chữ ký #5(a)) VẪN chưa có chỗ đứng trong spine.** Món này đã
  ghi ở lượt dev; nhắc lại ở đây vì lượt rà xác nhận nó là mệnh đề **duy nhất** của story mà
  nguồn phát biểu là một ca test, không một `AD`. Ice phán định 2026-08-17 rằng nó nằm trong
  biên độ AD-5 và Task 0.4 không kích hoạt. ⚠️ Và lượt rà thêm một số cho hồ sơ: `is_omitted`
  *(bất kỳ ⇒ cắt)* và `translation_origin` *(bất đồng ⇒ `other`)* là **hai trường cạnh nhau
  trong cùng một struct giải "bất đồng" NGƯỢC CHIỀU nhau**. Cả hai đều đúng theo chữ ký; cái
  thiếu là một chỗ viết ra **vì sao** hai chiều khác nhau, ở nơi story sau sẽ đọc. **Chủ: Ice**
  *(một `AD` mới, hoặc một dòng trong AD-5)*.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: cùng luật `is_omitted` với mục §Story 2.8 ở trên. **Chủ: Winston.**
- ⚠️ **Ca e2e đa-mảnh mang y nguyên HAI giới hạn của bàn đo, không thêm và không bớt.**
  `segment-merge-split.e2e.mjs` ca *"tách BA mảnh"* dùng một `MouseEvent` tổng hợp *(bộ đo
  không giao được cú bấm tới cột nguyên văn qua **ba** cách nhắm)* và một `KeyboardEvent` mang
  `code: 'Slash'` *(`browser.keys(['Meta','/'])` giao `code: "/"`)*. ⇒ Hai vế **chưa được phủ**
  vẫn là hai vế cũ: *"chuột thật có tới `onSourceCellMouseUp` không"* và *"WKWebView thật báo
  `code` gì cho phím gạch chéo"*. **Chủ: Ice** *(một lượt bấm và gõ tay)* — không phải một món
  mới, nhưng ca mới **không** thu hẹp nó.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- 🔵 **Quan sát MỚI cho món nợ *"bộ e2e chập chờn"* (2026-08-17, lượt code review 2.8).**
  `editor-typing-flush.e2e.mjs:184` đỏ trong bộ **trọn bộ** *(nhận `""` thay vì chữ vừa gõ)*
  và xanh **2/2** khi chạy riêng — khuôn đã biết. Cái **mới**: trước ca đỏ có **hơn 20** dòng
  `WARN tauri-service:window: Failed to get window states: Error: Tauri core.invoke not
  available after 5s timeout`. ⇒ Cầu IPC của **bàn đo** không lên trong suốt spec đó, một ứng
  viên chưa từng nêu trong hai món nợ cũ *(`devServerIsUp` tin một Vite hấp hối · `FLUSH_WAIT_MS`
  thua một máy đang biên dịch)* và cũng khác biểu hiện của lượt ② lượt dev
  *(`Couldn't find element for "pointerMove"`)*. 🔴 **Ba biểu hiện, một khuôn *"xanh riêng, đỏ
  trong bộ"*** — chưa ai đặt tên nguyên nhân, và luật sau Story 1.22 cấm chấm "đã chẩn đoán"
  khi mới có triệu chứng. **Chủ: story hạ tầng e2e** *(cùng chủ với hai món trên)*.
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-18 (Story 2.12).** ~~Hai trong bốn nguyên nhân đã nêu tên trong món này
  còn là giả thuyết~~ — nay **hai** đã có bản vá đo được: `devServerIsUp` tin một Vite hấp hối
  *(AC1)* và fixture không dọn state panel *(AC2)*. Cộng hai nguyên nhân nữa của F3: khuôn
  `waitForExist` *(AC3)* và biên `FLUSH_WAIT_MS` *(AC4)*.
  🔴 **PHẦN CÒN HỞ, và nó đúng là phần mục này nói tới:** *"vì sao `core.invoke` của **bàn đo** không
  lên trong suốt một spec"* — hơn 20 dòng `Failed to get window states … timeout 5s` — **vẫn chưa ai
  đặt tên nguyên nhân**. Bốn bản vá trên **không** chạm giả thuyết đó, và luật sau Story 1.22 vẫn
  cấm chấm *"đã chẩn đoán"* khi mới có triệu chứng.
  ⚠️ Vế nghiệm thu *(một lượt trọn bộ tái lập được)* chưa chạy — xem món `AC7 · Task 8.4` ở cuối tệp.
  **Chủ: giữ nguyên — story hạ tầng e2e kế tiếp.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: _bmad-output/implementation-artifacts/epic-5-retro-2026-09-03.md:296-310 xác nhận cùng cảnh báo 'Tauri core.invoke not available after 5s' còn xuất hiện ở Epic 5 (nhiều tuần sau), nguyên nhân vẫn chưa ai đặt tên; còn thiếu: Nguyên nhân thật vì sao core.invoke của bàn đo không lên vẫn chưa được đặt tên; vế nghiệm thu trọn bộ tái lập được vẫn chưa chạy. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn hở vẫn đúng (vì sao `core.invoke` của bàn đo không lên chưa đặt tên); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: 2-9-gop-bang-backspace-dau-o (2026-08-17)

- 🔴 **`AC5` (`⌘Z`) chưa có mô hình, và chọn một mô hình là `AD-48`.** Ice ký 2026-08-17 chữ
  ký ① *(giao 5/6 AC, ghi nợ AC5)* — nên story này đóng AC1·AC2·AC3·AC4·AC6 và **không viết một
  dòng mã nào** của AC5. Đo lại từ nguồn cùng ngày: `grep -rniE "undo|redo|UndoManager"` trên
  `src/` + `src-tauri/src/` cho **0 cơ chế** *(8 dòng trúng đều là chữ `dock`/`undock` của
  dockview cộng một chú thích)*; `grep -rn "KeyZ" src/commands/` cho **0**; bảng Phím của
  `EXPERIENCE.md:261-268` **không có hàng `⌘Z`** *(chữ "hoàn tác bằng `⌘Z`" chỉ có trong VĂN
  XUÔI của UX-DR32 — một **lời hứa**, không một mô hình)*; `grep -c "^### AD-"` = **47**.
  🔴 Hai đường cài đặt đều **hỏng vĩnh viễn dữ liệu người dùng theo hai kiểu khác nhau**, và
  cả hai biên dịch sạch qua mười một cổng: **(A)** gỡ `retired_at` + xoá hàng mới ⇒ `segment.id`
  cũ **sống lại**, đụng thẳng AD-3 *("bất biến, không tái dùng sau khi về hưu")* và đòi một
  **năng lực ghi chưa từng tồn tại** *(đo: `retired_at` đọc ở sáu chỗ, ĐẶT ở đúng một —
  `write_regroup`; `core/i18n/mod.rs:215` ghi bằng chữ "chỉ đặt được bằng SQL")*; **(B)** một
  lượt tách mới ⇒ tuân thủ AD-5 hoàn hảo **và chính vì thế** mất dữ liệu: một `⌘Z` biến **một**
  chỗ đánh dấu FR119 thành **hai** chỗ mang ghi chú *"câu này đã đổi"*, cho một thao tác người
  dùng vừa **huỷ bỏ**.
  ⇒ Hồ sơ bàn giao đã soạn: `planning-artifacts/ad-brief-2026-08-17-mo-hinh-hoan-tac.md`.
  **Chủ: Ice** *(phán định phạm vi)* → **Winston** *(soạn `AD-48`)*.
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-18 (SCP 2026-08-18b).** ✅ **Vế "Ice phán định" ĐÃ ĐÓNG:** Ice ký một
  đường **THỨ BA** mà hồ sơ chưa nêu — **(C) rút `⌘Z` cho gộp/tách**, AC5 rút khỏi `epics.md`. Cả
  (A) lẫn (B) bị loại; chi tiết và bốn phép đo ở §11 của hồ sơ.
  ⇒ **Không còn cần:** ngoại lệ AD-3 · đường `DELETE` đầu tiên trên nội dung người dùng · năng lực
  `retired_at → NULL` · bảng nhật ký · bước di trú 12. AD-3, AD-5, AD-31 **không đổi một chữ**.
  🔴 **CÒN HỞ — vế Winston:** `AD-48` **vẫn phải được soạn**, nhưng nay chỉ khai một mệnh đề *(Epic 2
  không có mô hình hoàn tác, và đây là lý do)*. Cần thế vì Epic 3+ còn thêm thao tác rời rạc; không
  viết ra thì câu hỏi quay lại mỗi epic. **Chủ: Winston.** 🔴 Dev **không** tự soạn `AD`.
- ⚠️ **Ba ca e2e của story này ĐỤNG TRẦN `mochaOpts.timeout` 120 s, và trần đó nay còn rất ít
  biên.** Đo 2026-08-17: mỗi lệnh WebDriver của bộ đo trả giá **~5 giây** — service in
  `Tauri core.invoke not available after 5s timeout` ở **mỗi** lệnh — nên chi phí một ca tỉ lệ
  **số lệnh**, không tỉ lệ việc nó làm. Ba ca rời chạy 1m40 · 1m48 · 1m40; ca thứ ba **trượt
  bằng timeout** khi đứng cuối chuỗi, và **xanh 1/1 khi chạy riêng**.
  🔴 **Ban vá KHÔNG phải nới trần** *(vá triệu chứng, `project-context.md` cấm bằng chữ)* — hai
  đối chứng âm được gộp vào **một** `it()` dùng chung một lượt dựng Tác phẩm, còn 2m28 cho cả
  spec. Nhưng đó là một lượt mua biên, không một lượt sửa nguyên nhân: story sau thêm **một**
  ca vào spec này sẽ đụng trần lần nữa.
  ⇒ Nguyên nhân thật *(vì sao `core.invoke` của **bàn đo** không lên)* trùng với quan sát mới
  ghi ở món *"bộ e2e chập chờn"* ngay trên. **Chủ: story hạ tầng e2e.**
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-18 (Story 2.12).** Story này **giảm** áp lực lên trần chứ không dời nó:
  chín lượt `window.location.reload()` trong sáu tệp spec đã còn **một** *(lượt ở
  `segment-navigation:172` cố ý ở lại — nó đồng bộ webview sau một lượt ghi **ngoài luồng**, không
  vá một rò rỉ state)*, và mỗi lượt `reload()` gỡ đi là một lượt dựng lại trang không phải trả nữa.
  🔴 **CÒN HỞ:** trần `mochaOpts.timeout` **vẫn là 120 s** và **không được nới** — đúng luật *"vá
  triệu chứng bị cấm"*. Nguyên nhân thật *(vì sao `core.invoke` của bàn đo không lên)* trùng với món
  ngay trên và **vẫn chưa ai đặt tên**. ⚠️ Và cạm bẫy 6 của hồ sơ story cảnh báo đúng chiều ngược
  lại: một fixture **nặng thêm** có thể đẩy ca thứ tư qua trần. Fixture nay gọi thêm
  `resetPanelState()` — một lượt `browser.execute` với năm `import()` — nên chi phí đó **phải được
  đo** ở lượt chạy trọn bộ đầu tiên. **Chủ: giữ nguyên.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: e2e/wdio.conf.mjs:599 mochaOpts.timeout vẫn đúng 120_000 (không nới, đúng luật cấm vá triệu chứng); epic-5-retro-2026-09-03.md xác nhận nguyên nhân gốc (core.invoke không lên) vẫn chưa đặt tên; còn thiếu: Trần 120s vẫn còn ít biên và nguyên nhân thật vẫn treo; một fixture nặng thêm vẫn có thể đẩy một ca qua trần bất cứ lúc nào. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn hở vẫn đúng (trần `mochaOpts.timeout` 120 s, nguyên nhân `core.invoke` chưa đặt tên); hạ tầng e2e chưa story nào nhận sau khi Story 1.22 done. **Chủ: Murat.**

## Deferred from: 2-10-dieu-huong-segment (2026-08-18)

- 🔴 **AC8 nửa sau dựa vào HÀNH VI ENGINE, không vào một dòng mã đọc được** — và đó là một
  quyết định có chữ ký, không một chỗ bỏ sót. Story 2.10 giao Task 4 *"cuộn tới hàng — CHƯA CÓ"*;
  ba phép đo bác tiền đề đó *(xem `GridPanel.vue` §"AC8 NỬA SAU")*: `target.focus()` đã tự cuộn
  hàng vào vùng nhìn, **không** đụng một tổ tiên nào, và nó **khéo hơn** một công thức tự cài —
  **căn giữa** khi hàng ở xa *(`scrollTop` 1569)*, **nearest** khi nó chỉ vừa ló khỏi mép *(dịch
  đúng 38 px = một chiều cao hàng)*. Một công thức ép nearest ở mọi ca dán hàng đích vào sát mép
  dưới sau lượt nhảy xa, tức **xấu hơn**. ⇒ Ice ký **gỡ** `cuonToiHang` 2026-08-18; không mã cuộn
  nào ở `GridPanel.vue`.
  ⚠️ **Cái giá:** không chuẩn nào bảo đảm hành vi ấy và **không cổng nào canh nó**. Một bản WebKit
  sau đổi cách cuộn khi nhận tiêu điểm ⇒ AC8 hỏng **im lặng**, và cả mười một cổng vẫn xanh.
  Lưới duy nhất là ca Ⓒ + Ⓔ của `e2e/specs/segment-navigation.e2e.mjs` — **chạy tay**.
  ⚠️ Cùng lớp: `happy-dom` **không bố cục**, nên vitest không bao giờ thay được lưới đó.
  **Chủ: bộ e2e trong CI** *(hôm nay e2e không chạy trên runner nào — action item A5 của retro
  Epic 1 đã ghi vế Windows của cùng khoảng trống này)*.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Commit fffd9c2 (2026-08-20) thêm job e2e nightly trên macOS chạy tự động, gồm cả segment-navigation.e2e.mjs ca Ⓒ+Ⓔ (AC8) — lưới không còn 'chạy tay' như mục ghi lúc viết (2026-08-18); còn thiếu: Vẫn không cổng tĩnh nào canh scroll-behavior của engine; nửa Windows/WebView2 chưa chạy e2e lần nào (AGENTS.md gốc), và bộ e2e từng đỏ bảy đêm liên tiếp sau đó. **Chủ: Story 1.22.**
  → 2026-09-23 (rà sổ nợ AI-2) — phần còn thiếu ở dòng trên là nửa Windows/WebView2; B7 nhận mọi nợ Windows của Epic 1 và Epic 2. **Chủ: B7.**

## Deferred from: 2-11-chuyen-chuong-trong-workspace (2026-08-18)

- 🔴 **KHÔNG ĐƯỜNG SẢN PHẨM NÀO SINH RA CHƯƠNG THỨ HAI, nên AC1/AC2 xanh mà chưa ai bấm được.** Đo từ nguồn 2026-08-18: `grep -rn "INSERT INTO chapter" src-tauri/src` = **1** kết quả (`commands/project.rs:138`), và hàng đó chèn `ord = 1` **viết cứng**, một lượt, không vòng lặp; `grep -rn "list_chapters\|read_chapters" src src-tauri/src` = **0**. Trên **mọi** `.atproj` tồn tại hôm nay *(21 Tác phẩm thật, mỗi cái đúng 1 Chương — mục `:559-560`)* không có Chương thứ hai để mở. ⇒ Cơ chế của Story 2.11 **đã dựng trọn** và nghiệm thu bằng **hợp đồng dữ liệu** *(8 ca trong `project_contract.rs` chèn Chương thứ hai bằng SQL trực tiếp — chữ ký #1(a) của Ice)*, nhưng **không đường e2e nào** với tới được một lượt chuyển thành công. 🔴 **Đây là một món nợ, KHÔNG một ca đã xanh** — đừng đọc *"409/0/5 cargo xanh"* thành *"người dùng chuyển Chương được"*. **Chủ: Epic 6** *(FR14 — nhập hàng loạt + mẫu phân tách ⇒ nhiều Chương, `epics.md:662`)*; **Epic 5** cũng mở nhánh này ở FR15 *(gộp/tách/sắp lại Chương, `:663`)*. Khuôn ghi nợ này đã có chữ ký hai lần: #8(a) của Story 2.6 và AC3 của Story 2.7.
- ⚠️ **NFR2 KHÔNG được story này chấm.** Một lượt đổi con trỏ trên 9.850 câu đo được **706–770 ms** *(trần 50 ms)*, và Story 2.11 thêm một đường **nạp lại toàn bộ lưới** vào cùng bề mặt đó. Story này **không đo và không vá** — nó không chạm một dòng nào của đường render. **Chủ vẫn là Story 2.4** **(Chủ: Story 2.4.)**, đúng như §Ranh giới phạm vi của story ghi.
  → 🔵 2026-10-20 (rà nợ) — cùng trạng thái với mục "TASK 8 ĐÃ ĐO — SỐ GIAO CHO STORY 2.4": chưa đo lại, chưa vá. **Chủ: Story 2.4.**
- ⚠️ **Bộ e2e KHÔNG cho một lượt xanh trọn bộ, và chế độ LÔ là nơi cái đỏ tập trung — dữ kiện MỚI cho món nợ bàn đo của Story 2.5b.** Đo 2026-08-18, trọn bộ 11 spec: **8 passed / 3 failed** (18m51s). Ba ca đỏ đã chạy đối chứng trên **cả hai** cây *(cây story và baseline `5d94ba1`)*: `editor-typing-flush` xanh ở lượt chạy lại; `attribution-focus` **4/4 xanh khi chạy một mình** trên **cả hai** cây *(tức nó chỉ đỏ trong lô)*; `segment-navigation` đỏ trong lô **trên cả baseline** *(before-hook hết 60 s chờ 40 hàng)*, và chạy một mình cho **9/10 xanh** trên cây story so với **5/5 xanh** trên baseline. 🔴 **1/10 so với 0/5 không phân biệt được hai cây** — nó không chứng minh có hồi quy, và **cũng không chứng minh không có**. ⇒ Món nợ không phải một ca đỏ cụ thể mà là **bàn đo không cho một phán quyết đọc được**: một bộ mà chế độ lô đỏ trên baseline thì mọi lượt story sau phải trả cùng cái giá phân xử này bằng tay *(lượt này tốn ~25 phút chạy đối chứng)*. **Chủ: một story hạ tầng e2e** *(cùng chủ với món `devServerIsUp()` đã ghi ở lượt rà 2.5b — không mở một mục thứ hai cho cùng một bàn đo)*.
  ⚠️ **Và giới hạn của chính lượt phân xử, ghi ra thay vì để người sau tưởng đã phủ:** e2e **không chạm một dòng nào** của Story 2.11 — không spec nào gọi `open_adjacent_chapter`, vì không đường sản phẩm nào sinh Chương thứ hai. Ba ca đỏ ở trên nói về **hồi quy**, không về **tính năng mới**.
  → 🟡 **ĐÓNG MỘT NỬA 2026-08-18 (Story 2.12).** Bốn nguyên nhân đã có bản vá *(AC1-AC4)*, và ba ca
  đỏ của lượt thứ chín có ứng viên trực tiếp trong số đó: `segment-navigation` đỏ vì before-hook hết
  60 s chờ 40 hàng ⇒ đúng khuôn `waitForExist`/đếm hàng mà AC3 đóng; `editor-typing-flush` xanh ở
  lượt chạy lại ⇒ đúng khuôn biên `FLUSH_WAIT_MS` mà AC4 đóng.
  🔴 **NHƯNG PHẦN NẶNG NHẤT CÒN NGUYÊN, và nó là chính mệnh đề của mục này:** *"bàn đo không cho một
  phán quyết đọc được"*. Lượt chạy trọn bộ nghiệm thu **CHƯA CHẠY** — xem món `AC7 · Task 8.4` ngay
  dưới. Và `attribution-focus` *(lần đỏ ② của `wdio.conf.mjs`, xanh 4/4 khi chạy một mình trên **cả
  hai** cây)* **vẫn chưa được chẩn đoán**: không bản vá nào ở trên nêu tên nguyên nhân của nó.
  ⚠️ ⇒ **Không được đọc bốn bản vá này thành "bộ đo đã nói thật".** Chúng gỡ bốn nguồn nhiễu đã đặt
  tên được; mệnh đề *"kết quả tái lập được"* là một phép **ĐO**, và phép đo đó chưa chạy.
  **Chủ: giữ nguyên.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Nightly e2e (macos-26) xanh 6 lượt liên tiếp 2026-09-16→2026-09-22 (vd 35148735115…35782683524); attribution-focus nay skip trên CI do thiếu dữ liệu từ điển (deferred-work.md:4984, cập nhật 2026-09-23); còn thiếu: Lượt đối chứng lô-so-đơn của 2.11 chưa được lặp lại chính thức; nguyên nhân chập chờn gốc của attribution-focus (lần đỏ ②) chưa bao giờ được chẩn đoán, chỉ đang bị né bằng skip. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.2.**
  🔵 SỬA 2026-09-26 (Story 11.2) — cùng chuỗi 6-xanh-liên-tiếp ở dòng rà 09-23 ngay trên đã đứt (đỏ 09-23/09-24, xem mục L4371); và `attribution-focus` (lần đỏ ②) NAY ĐÃ được chẩn đoán (Pha 4b, Story 11.2): nguyên nhân là `WorkspaceDock.vue::applyMerge` kích hoạt tab AI thay Lookup ở tier `short`, vá bằng `e2e/support/layoutTier.mjs::ensureFullLayoutTier()` trong bộ đo, không phải sản phẩm.
  → 🟡 2026-09-26 (Story 11.2) — Bốn nguyên nhân cũ (AC1-AC4) và cả hai spec chập chờn (`editor-typing-flush`, `attribution-focus`) nay có bản vá kèm nguyên nhân nêu tên; còn thiếu đúng như mục này tự đòi: một lượt xanh trọn bộ TÁI LẬP ĐƯỢC trên runner GitHub thật — 5 lượt `workflow_dispatch` của Quyết định 3 trên commit cuối chưa chạy. **Chủ: Story 11.2.**
  → 2026-09-27 (Story 11.4, dọn nợ treo phát hiện trong lúc chạy `check:debt-owner`) — chuyển chủ: Story 11.2 nay `done` trong `sprint-status.yaml` nhưng mục này vẫn mở đúng vế nó tự đòi (5 lượt `workflow_dispatch` của Quyết định 3 trên commit cuối chưa chạy) — một phép đo CI thật, không phải một dòng mã của Story 11.4. **Chủ: Epic 11.**

## 🔵 2026-08-18 — Sprint Change Proposal 2026-08-18c: nửa NFR2 của Story 2.4 đã có AC SỐNG trở lại

- `epics.md:477` — bảng giai đoạn, *"Panel Editor + AI Translation (BYOK/local) + Glossary…"* **(Chủ: John — PM.)**
- `epics.md:1833` — một AC của story khác: *"bôi đen một cụm từ ở Panel AI Translation hoặc **Panel Editor**"*

⚠️ Ghi ra thay vì tự sửa: `epics.md` là lượt riêng của Ice, và action item **B4** của retro Epic 2
đã đóng vế Epic 3 + Epic 6 nhưng **sót Epic 2**. Hai chỗ này thuộc đúng lượt rà đó.
**Chủ: Winston** *(action item **B5** — rà tồn dư tài liệu quy hoạch sau correct-course)*.

## Deferred from: 2-12-ha-tang-e2e-va-cong-con-thieu (2026-08-18)

- 🔴 **`n = 1` KHÔNG chứng minh bộ e2e hết chập chờn — nó chứng minh bộ XANH ĐƯỢC. Hai mệnh đề
  khác nhau, và chỉ mệnh đề thứ nhất đã được mua.**
  Giới hạn này được **nêu ra trước khi Ice ký** và Ice **giữ nguyên** — ghi ở đây thay vì để nó tan
  vào một dấu ✅. Lý do nó đáng một mục riêng: `n=1` đúng bằng thứ retro Epic 2 đã **đính chính** —
  lượt chốt C3 kết luận *"ổn định"* trên `n=2` và sai; `wdio.conf.mjs:70-80` còn giữ bản ghi ấy.
  ⚠️ Và bằng chứng còn nóng: **cùng cây, cùng máy**, lượt 10 và 11 cho **6 đỏ**, lượt 12 cho **0 đỏ**.
  Khác biệt giữa chúng là một bản vá thật — nhưng nó cho thấy khoảng dao động của bàn đo này rộng
  đến đâu khi một biến đổi.
  🔵 Ba ứng viên gây chập chờn **đã có tên và đã vá** *(AC1-AC4)*, nên cỡ mẫu cần để tin đã nhỏ đi
  thật — đó là lý do `n=1` không vô lý. Nhưng `attribution-focus` *(lần đỏ ② của `wdio.conf.mjs`)*
  **chưa bao giờ được chẩn đoán**: nó xanh ở lượt 12, và không bản vá nào nêu tên nguyên nhân của nó.
  **Chủ: story hạ tầng e2e kế tiếp** *(hoặc một lượt `n≥3` khi có máy rảnh — rẻ hơn nhiều so với
  phân xử bằng tay một ca đỏ trong lô, như lượt 2.11 đã tốn ~25 phút)*.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: 6 lượt schedule liên tiếp (2026-09-16→2026-09-22) cho job e2e (macos-26) xanh trên các cây nguồn khác nhau — bằng chứng ổn định mạnh hơn n=1 ban đầu, dù không phải phép đo n≥3 trên CÙNG một cây như mục yêu cầu; còn thiếu: attribution-focus (lần đỏ ②) vẫn chưa được chẩn đoán — CI hiện skip spec đó nên nó không còn cơ hội gây chập chờn để đo lại. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.2.**
  🔵 SỬA 2026-09-26 (Story 11.2) — cùng chuỗi 6-xanh-liên-tiếp đã đứt (xem L4371); `attribution-focus` (lần đỏ ②) nay có chẩn đoán và bản vá (xem L4492).
  → 🟡 2026-09-26 (Story 11.2) — `n=1` (hay `n=6` nightly) vẫn không phải bằng chứng tất định; phép đo đọc được duy nhất là 5 lượt `workflow_dispatch` xanh trên CÙNG một commit (Quyết định 3), chưa chạy. **Chủ: Story 11.2.**
  → 2026-09-27 (Story 11.4, dọn nợ treo phát hiện trong lúc chạy `check:debt-owner`) — chuyển chủ, cùng lý do và cùng phép đo còn thiếu với mục ngay trên (5 lượt `workflow_dispatch` của Quyết định 3, chưa chạy trên CÙNG một commit). **Chủ: Epic 11.**
- 🔴 **`AC7` của Story 2.12 là một mệnh đề MỘT NỀN TẢNG — Ice ký đường (c) của quyết định #1.**
  Mọi phép đo, mọi bản vá và mọi lượt nghiệm thu của story này chạy trên **macOS/WKWebView**. Không
  một byte bằng chứng nào cho Windows/WebView2 — cộng dồn với bản ghi của retro Epic 2 *(B7: Epic 2
  khép lại với **0** bằng chứng Windows cho 145 ca Rust mới + 249 vitest + 11 spec e2e)* và action
  item **A5** của retro Epic 1 *(đã lỡ mốc **lần thứ hai**)*.
  ⚠️ Ice chọn (c) thay vì (a) đúng vì một dòng: (a) im lặng, (c) **nói ra** rằng khoảng mù dày thêm
  một epic nữa. Cùng chi phí, trung thực hơn.
  🔴 Cụ thể **chưa đo trên Blink** ở riêng story này: `import()` động qua Vite dev có trả về **cùng
  một module record** trong WebView2 không *(tiền đề của `support/panelReset.mjs` và
  `support/flushWait.mjs`, đo được là đúng trên WKWebView)*. Đây là ngữ nghĩa ES module chuẩn nên
  rủi ro thấp — **và luật của kho vẫn cấm chấm đạt bằng suy luận đó**.
  **Chủ: Story 1.22** *(hạ tầng e2e hai nền tảng — gộp cùng hai vế Blink đã ghi ở trên, một lượt
  chạy trả lời cả ba)*.
  → 2026-09-23 (rà sổ nợ AI-2) — vẫn đúng: chưa lượt e2e nào chạy trên WebView2; B7 nhận mọi nợ Windows của Epic 1 và Epic 2. **Chủ: B7.**

## Deferred from: lượt push + kiểm tra CI (2026-08-19)

- ⚠️ **Số đo đã có, và nó KHÔNG kết luận được:** `after_first` bằng nhau **từng byte** trên hai
  máy *(94.792 B)*, nên phần mở kho là **tất định**. Khác biệt nằm trọn ở đợt hai — máy Ice lớn
  thêm **0 B**, `macos-26` lớn thêm **115.360 B**. Điều đó **tương thích với cả hai** giả thuyết:
  ⒜ `walRestartLog` không rơi nhịp trên runner *(biến động máy — đúng hiện tượng chú thích
  2026-08-11 đã ghi cho Windows)*; ⒝ 208 dòng di trú mới dịch nhịp `nBackfill == mxFrame`.
  ⇒ **Hai điểm đo trên hai máy khác nhau không tách được hai giả thuyết ấy.** Đường tách duy
  nhất là **cùng một máy, hai cây nguồn**: dựng lại `schema.rs` ở trạng thái `64cf7cb` rồi đo lại
  trên **cùng** runner. **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- 🔵 **ĐIỂM ĐO THỨ BA, 2026-08-21 — LẦN ĐẦU TRÊN `windows-2025`, và nó nghiêng về giả thuyết ⒜.**
  Run 32438371572 (`9583263`): `check (windows-2025)` ĐỎ ở đúng ca này —
  `WAL 906.432 B sau đợt một -> 1.738.672 B sau đợt hai · tổng đã ghi 1.310.720 B · trần
  983.040 B · 132,7% lượng ghi`. Stats: `passive_runs: 40 · passive_busy: 1 ·
  threshold_triggered: 40 · frames_checkpointed: 8.709 · errors: 0`.
  ⇒ Cơ chế CHẠY (40 lượt kích hoạt theo ngưỡng, 8.709 khung đã checkpoint), nhưng **một**
  lượt PASSIVE bị chặn `busy` — đúng hình dạng "biến động runner" của giả thuyết ⒜, và
  `store[global] wal_checkpoint(PASSIVE) blocked: busy=1 log=-1 checkpointed=-1` in ra ngay
  trên dòng panic là bằng chứng trực tiếp cho vế đó, thứ mà hai điểm đo cũ không có.
  ⚠️ **KHÔNG đọc thành "đã kết luận ⒜".** Một lượt `busy` giải thích được lượt đỏ NÀY; nó
  không nói gì về việc 208 dòng di trú có dịch nhịp WAL hay không (giả thuyết ⒝). Đường tách
  vẫn nguyên: cùng một máy, hai cây nguồn.
  🔴 **Và nó bác được MỘT thứ:** lượt đỏ này KHÔNG do commit mang nó. `fffd9c2` xanh trên
  `windows-2025` lúc 2026-08-20T16:42; `9583263` đỏ lúc 2026-08-21T02:08; `git diff --name-only
  fffd9c2..9583263` = **ba tệp, không tệp `.rs` nào** (`e2e/support/workspace.mjs` ·
  `e2e/specs/attribution-focus.e2e.mjs` · chính tệp này). Cùng mã Rust, hai kết quả — đó là
  định nghĩa của chập chờn, không phải của hồi quy. **(Chủ: B7 — cùng chủ với mục cha ngay
  trên, vì đây là một điểm đo CỦA chính câu hỏi đó, không một câu hỏi mới.)**
- 🔵 **ĐIỂM ĐO THỨ TƯ, 2026-09-11 — một ca THỨ HAI của `store_contract` đỏ trên `windows-2025`, cùng
  chữ ký `busy`.** Run 34558233051 (`a81e3de`): ngoài ca WAL,
  `an_idle_pause_triggers_one_passive_checkpoint` (`store_contract.rs:564`) đỏ với "một lượt
  PASSIVE bị chặn (`busy != 0`)", chẩn đoán `store[global] wal_checkpoint(PASSIVE) blocked: busy=1
  log=-1 checkpointed=-1`. Run 34553274876 (`b364309`) ngay trước chỉ đỏ ca WAL (16 xanh / 1 đỏ);
  `git diff --stat b364309 a81e3de` = hai tệp, không tệp nào của tầng Store (`extractor.rs` chỉ đổi
  chú thích · `tests/webimport_contract.rs`). Cùng mã Store, hai kết quả ⇒ chập chờn, cùng hình
  dạng giả thuyết ⒜.
  ⚠️ **Hệ quả phụ, đo trong cùng log:** `ci.yml` chạy `cargo test --locked` KHÔNG `--no-fail-fast`,
  nên cargo dừng ở binary đỏ đầu tiên. Trên `windows-2025`, `store_contract` là binary thứ 48 và
  là binary cuối cùng chạy; ba binary đứng sau theo thứ tự chữ cái (`webimport_boundary` ·
  `webimport_contract` · `webimport_probe`) KHÔNG chạy. Suy từ cùng cơ chế: mọi lượt Windows đỏ ở
  ca WAL (từ run 33833753206, 2026-09-04) đều dừng cùng chỗ, nên các mệnh đề AD-41/loopback của
  Epic 6 chưa có một điểm đo Windows. **(Chủ: B7 — cùng chủ với mục cha, cùng cơ chế PASSIVE bị
  chặn.)**
  → 🔵 2026-09-24 — ĐIỂM ĐO THỨ NĂM: run 35943564794 (`5fdd919`) đỏ ca WAL trên `windows-2025` ở CẢ HAI lượt (lượt chạy lại `--failed`), số GIỐNG HỆT từng byte: 836.392 B → 1.668.632 B (+832.240 B, mệnh đề 2a). Run 35871524813 (`ef63eb3`) ngay trước XANH ca này, cùng image `windows-2025-vs2026` 20260907.229.1; `git diff ef63eb3 5fdd919 -- src-tauri` chỉ đổi chú thích và chuỗi thông báo. Hai lượt đỏ trùng byte không khớp hình dạng "nhịp rơi ngẫu nhiên" của ⒜ — chưa kết luận. **Chủ: B7.**

## Deferred from: 2-4-mui-tham-do-do-nfr18-va-nfr2-dong-thoi (2026-08-19) — lượt gỡ cổng Epic 3

- 🔴 **NFR18 TRƯỢT 120/120 mẫu, và con số đó CHƯA có bản vá.** Lưới sáu điểm chạy 2026-08-18
  19:45–22:22 *(121 lượt bắn · 120 `VALID` · 1 `RIG_FAIL`)*: cửa sổ mất dữ liệu tốt nhất của
  **toàn phiên** là **7,747 s** so với trần **5 s**, trung vị 13,4–16,6 s — vượt khoảng **ba lần**.
  Mọi điểm bị gắn cờ **BẤT ỔN** theo cả hai vế dung sai AC2.
  ⚠️ Và điều tìm ra quan trọng hơn con số: **lưới PHẲNG vì `wal_threshold_bytes` là một biến TRƠ** —
  đỉnh `.db-wal` không bao giờ vượt ~740 KB, nên từ 1 MiB trở lên ngưỡng chưa từng kích hoạt
  *(ở 16 MiB mới chạm 1/22)*, và `busy = 0` ở cả sáu điểm. ⇒ Cặp đánh đổi
  `wal_threshold_bytes` ⟷ NFR18 mà `ARCHITECTURE-SPINE.md:990` treo lên **không tồn tại trong tải
  này**; NFR18 hỏng ở **đường flush**. **Chủ: Ice** — hàng SPINE `:990` chưa được đóng, và dòng đóng
  nó bắt buộc phải khai sự thu hẹp đó kèm số (AC3).
  → 2026-09-24 (phiếu quyết #107) — Ice chọn: Winston đóng hàng đánh đổi wal_threshold_bytes ⟷ NFR18 trong spine kèm số đo (cặp đó không tồn tại ở tải này), rồi nối → Chủ: Story 10.9 cho đường flush; NFR18 được chấp nhận trượt tới lượt nghiệm thu cuối. **Chủ: Winston.**
  → 🟡 2026-10-24 (plan-nfr18-duong-flush) — đo lại kill v2 ở 4 MiB trên bản release HEAD 99f3fc1, 122 câu, n=20 hợp lệ mỗi nhịp, loadavg 3–14 (máy KHÔNG rảnh): 40 phím/giây `window_s` 6,98–19,40 s, trung vị 12,24 s, 20/20 mẫu > 5 s; 10 phím/giây 0,34–7,83 s, trung vị 3,14 s, 7/20 mẫu > 5 s. NFR18 vẫn trượt sau chia khối 2-16; chưa tách phím chờ khỏi tới→commit, chưa có bản sửa. Số và nghi can: `_bmad-output/implementation-artifacts/nfr18-flush-ban-do/HANDOFF.md`. **Chủ: Story 2.4.**
  → 🟡 2026-10-24 (plan-nfr18-duong-flush, `blocked`) — đường flush bị loại: `save_segment_targets` ≤ 1,1 ms, chờ khoá ≤ 0,1 ms; A/B chặn cơn flush (9–216 → 6–12 lượt mỗi mẫu) không rút `window_s` (trung vị 6,8 → 8,7 s, 5/6 mẫu mỗi bản > 5 s, 40 phím/giây, n=6, loadavg 4,7–12,8). Độ trễ là phím xếp hàng ở webview; Ice chọn giảm chi phí mỗi `input` của lưới (lớp 2-15) làm việc mới. Chưa giải thích: 7/20 mẫu > 5 s ở 10 phím/giây. Số: `nfr18-flush-ban-do/HANDOFF.md`. **Chủ: Story 2.4.**
  → 🟡 2026-10-25 (plan-giam-chi-phi-moi-phim-go-luoi, `blocked`) — `contain: layout style` trên `.cell-tgt` (hướng A), release mới, 122 câu, n=20 hợp lệ mỗi nhịp, loadavg 2,6–14,6: 40 phím/giây 4,57–20,73 s, 19/20 mẫu > 5 s; 10 phím/giây 1,67–5,99 s, 4/20 mẫu > 5 s (từ 7/20). Giảm chưa đủ; còn hở 10 phím/giây và 40 phím/giây. Số: `nfr18-flush-ban-do/HANDOFF.md` §Kết quả hướng A. **Chủ: Ice.**
  → 🟡 2026-10-25 (plan-giam-chi-phi-moi-phim-go-luoi) — Ice nới NFR18 từ 5 lên 10 giây trong PRD và dừng tối ưu chi phí mỗi phím. Đo thật ở 10 phím/giây trên release `2357baf`, 122 câu, n=40: mất tối đa 5,49 s, đạt ngưỡng mới. 40 phím/giây (gấp khoảng năm lần người gõ nhanh) còn xếp hàng phím, `window_s` 4,57–20,73 s, chỉ ghi làm số chịu tải. Trần 5 giây của AD-35 giữ nguyên. Phần còn hở: hàng §Deferred WAL của spine. **Chủ: Winston.**
- 🔴 **Phiên NFR2 thật (30 phút × n=3) CHƯA CHẠY — Ice chốt 2026-08-19 KHÔNG chặn Epic 3 vì nó.**
  Bàn đo nay chạy trọn vòng và lặp lại được **5/5 phiên**, nên thứ còn thiếu là **thời gian máy**,
  không phải một khuyết tật chưa biết. Số smoke *(30 s, `n=1`, thang `m` 122 segment)*: **9 %** frame
  vượt trần 50 ms ở hai phiên *(max 101–113 ms)* và **39 %** ở hai phiên khác *(max 313–321 ms)*.
  ⚠️ Hai cụm tách bạch trên cùng tham số **không** giải thích được bằng nhiễu đo — nó đòi một biến
  chưa kiểm soát, nghi can đầu là tải nền. **Chủ: Ice** — mở lại khi có một máy rảnh ~2 giờ 20 phút
  và màn hình mở khoá.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 3-1-mo-hinh-glossary-hai-tang-va-vong-doi-ba-trang-thai (vòng rà soát #2, 2026-08-19)

- 🔴 **`GlossaryEntry.translation` là trường `pub`, nên mệnh đề *"`is_confirmed()` là vị từ
  DUY NHẤT định nghĩa đã chốt"* (AD-36) không có gì cưỡng chế.** `entry.rs` viết mệnh đề đó
  ở doc-comment đầu module, nhưng struct phơi trường ra công khai và
  `glossary_boundary.rs::GLOSSARY_ONLY_SURFACE` không canh nó — một module Epic 4 gõ
  `entry.translation.is_some()` biên dịch sạch và qua cả mười ba cổng. Tức luật quay về
  **kỷ luật**, đúng thứ mà chính story này từ chối ở mọi chỗ khác. Hai đường sửa, cả hai
  đổi bề mặt công khai nên cần chữ ký: ① `translation` thành riêng tư + một accessor;
  ② thêm `".translation"` vào `GLOSSARY_ONLY_SURFACE`. **Chủ: story đầu tiên gọi
  `entries_eligible_for_injection` từ ngoài `core/glossary/**`** (ứng viên: Epic 4).
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: entry.rs:215 GlossaryEntry.translation vẫn pub; glossary_boundary.rs GLOSSARY_ONLY_SURFACE (:142-143) chỉ liệt tên hàm, không có '.translation'. core/ai/rag.rs (Epic 4) đọc translation qua InjectedGlossaryTerm hợp lệ, chưa vi phạm trực tiếp, nhưng cấu trúc vẫn không cưỡng chế được. **Chủ: Epic 4.**
- ⚠️ **`Vec<GlossaryEntry>` trả ra đánh rơi nhãn tầng, và `id` chỉ duy nhất TRONG một
  `Store`.** `entries_eligible_for_injection` gọi `resolved_entry.value().clone()` rồi bỏ
  `Resolved::tier()`. Hệ quả: một mục Global `id = 1` và một mục Tác phẩm `id = 1` cùng nằm
  trong kết quả, không trường nào phân biệt được — chỗ gọi nào khoá theo `id` sẽ đụng nhau,
  và không ai đọc được một thuật ngữ đến từ tầng nào (thứ `mockups/glossary-manage.html:169`
  đã vẽ). **Chủ: Epic 4** — đọc mục này trước khi thiết kế hình dạng dữ liệu vào `RagInjector`.
  → 🟡 **ĐÓNG MỘT PHẦN 2026-09-17 (Story 4.6), SỬA TẠI CHỖ 2026-09-18 (rà soát) — mục vẫn MỞ
  cho `entries_eligible_for_injection` chính nó.** `RagInjector` không gọi hàm này (Decision 5
  của spec 4.6 chuyển cửa sang `confirmed_terms_for_injection`, một hàm MỚI). Bản đầu của lượt
  đóng này viết *"hai kiểu mới của cửa đó mang `tier` tường minh"* — ĐÚNG ở cửa
  (`core::glossary::store::{GlossaryInjectionTerm, SuppressedByPendingOverlap}`) nhưng SAI ở
  chỗ nó ngụ ý đã đúng luôn cho tầng `RagInjector` đọc: bản đầu của ledger
  (`core::ai::rag::{InjectedGlossaryTerm, SuppressedGlossaryTerm}`) chỉ mang
  `source_term`/`translation`, ĐÁNH RƠI đúng `tier` (và `start`/`end`) mà cửa đã tính — rà
  soát 2026-09-18 bắt được. Sửa CÙNG NGÀY: cả bốn kiểu (hai ở cửa, hai ở ledger) nay đều mang
  `start`/`end`/`tier`, và phép so trùng lặp khoá theo `source_term` (không theo `id`) — đúng
  thứ mục này đòi, ở ĐÚNG tầng Story 4.7 đọc (ledger), không chỉ ở cửa.
  `entries_eligible_for_injection` vẫn giữ nguyên khiếm khuyết ban đầu (đánh rơi tầng, `id`
  không duy nhất) — nó chỉ không còn đường sản phẩm nào gọi tới nữa; xem mục mới cuối
  `## Deferred from: 4-6-…` cho phần đó.
- ⚠️ **`GLOSSARY_ONLY_SURFACE` khớp định danh TRẦN (`insert_entry` · `confirm_translation`
  · `load_tier`) như chuỗi con, trên toàn `src-tauri/src/**`.** Chính doc-comment của
  `core/glossary/store.rs` dự báo TM/Prompt/Cấu hình AI sẽ lấy đúng khuôn module này —
  nghĩa là một `core/tm/store.rs::load_tier` là chuyện gần như chắc chắn xảy ra, và ngày nó
  ra đời cổng Glossary sẽ ĐỎ cho một tệp không hề chạm Glossary. Sửa bằng cách khớp đường
  dẫn có định tính (`glossary::load_tier`) thay vì tên trần. **Chủ: epic đầu tiên dựng module
  miền hai tầng thứ hai** (ứng viên: Epic 7, TM).
  → 🔵 **CẬP NHẬT 2026-08-20 (Story 3.2):** đổi tên hàm chạm đúng mục này, đúng như Code Map
  của story đã dự đoán. `insert_entry` đổi tên `insert_manual_entry` (mất tham số
  `term_origin`); `GLOSSARY_ONLY_SURFACE` nay là `insert_manual_entry` ·
  `confirm_translation` · `load_tier` — ba chuỗi con khác, cùng lỗ hổng. Mệnh đề CHÍNH (so
  chuỗi con trên toàn `src-tauri/src/**`, không so đường dẫn có định tính) KHÔNG đổi — mục
  này vẫn MỞ, vẫn cùng chủ.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: glossary_boundary.rs:149-151 line_calls_a_glossary_only_surface_function vẫn dùng code.contains(needle) — khớp chuỗi con trần trên toàn src-tauri/src/**, không so đường dẫn có định tính; Epic 7 (TM) vẫn backlog nên module miền hai tầng thứ hai chưa xuất hiện. **Chủ: Epic 7.**
- ⚠️ **`entries_eligible_for_injection` quét trọn hai bảng và nhân bản mọi hàng, HAI lần,
  mỗi lượt gọi.** `load_tier` dựng một `BTreeMap` chứa bản sao của từng hàng; rồi vòng lọc
  `clone()` thêm lần nữa kể cả với mục sắp bị loại. Với 412 mục toàn cục (con số
  `resolve.rs` lấy làm ví dụ) và một lượt gọi cho MỖI câu được dịch, đây là đường nóng của
  Epic 4. Chưa đo, nên chưa gọi nó là vấn đề — nhưng phải đo trước khi `RagInjector` chạy
  thật. **Chủ: Epic 4** — đo trước, rồi quyết cache theo phiên hay đổi chữ ký.
  → 🟡 **ĐO ĐƯỢC 2026-09-17 (Story 4.6), SỬA TẠI CHỖ 2026-09-18 (rà soát) — quần thể đo hẹp
  hơn câu đã viết, quyết định cache VẪN MỞ.**
  `core::ai::rag::gather_glossary_context` (đường TRỌN GÓI mỗi câu, gọi
  `confirmed_terms_for_injection` — hàm KHÁC `entries_eligible_for_injection` nhưng cùng hình
  dạng chi phí: `load_tier` + một lượt `clone()` cho mỗi mục resolved) đo trên **500** mục
  **tầng Global** gieo sẵn cộng một thuật ngữ khớp thật trong câu, `work: None` (KHÔNG mở Tác
  phẩm nào — `resolve_and_match` chỉ gọi `load_tier(global)`, KHÔNG gọi `work.map(load_tier)`
  vì `work` là `None`; bản đầu của mục này viết "nạp lại TOÀN BỘ hai tầng" — SAI, chỉ MỘT
  tầng được nạp trên quần thể đã đo), **200** lượt gọi, bản DEBUG, hai lượt đo liên tiếp trên
  cây yên tĩnh, con số NGUYÊN VĂN probe in ra (không quy đổi dấu thập phân — tệp này dùng `.`
  làm dấu phân cách nghìn ở chỗ khác, nên `6,633ms` đọc nhầm được thành *"6633 ms"*):
  **`per_call=6.531582ms`** rồi **`per_call=6.682072ms`**
  (`perf_probe_gather_glossary_context_whole_per_sentence_path_on_a_matching_sentence`,
  `tests/ai_rag_contract.rs`). Đây là con số DEBUG — bản RELEASE (`opt-level = "s"`,
  `lto`) sẽ thấp hơn nhưng KHÔNG đo ở đây (`AGENTS.md`: một con số phải nói build nào đo
  ra nó). Với một Tác phẩm dịch hàng trăm câu, việc `load_tier` nạp lại (ít nhất) một tầng ở
  MỖI câu là chi phí thật, không suy đoán nữa; chi phí của nhánh HAI tầng (`work: Some(..)`)
  chưa được đo — narrower hơn câu bản đầu đã viết. **Chủ: Story 4.8 (phần còn lại)** (chỗ gọi
  sản phẩm ĐẦU TIÊN của `gather_glossary_context`, và chỗ đầu tiên biết tần suất gọi thật của
  một phiên dịch) — quyết cache theo phiên (nạp tầng MỘT LẦN, dùng lại cho mọi câu của cùng
  một Tác phẩm đang mở) hay đổi chữ ký để nhận dữ liệu đã nạp sẵn từ chỗ gọi; đo thêm nhánh
  hai tầng (Work đang mở) trước khi quyết, vì con số ở đây chưa nói gì về nhánh đó.
  → 🔵 **CHUYỂN CHỦ 2026-09-21 (Story 4.8, Decision 3 — "phần còn lại" ở trên KHÔNG được làm
    trong story này).** Đo được: Story 4.8 gọi `gather_glossary_context` thật lần đầu tiên
    (`commands/aitranslate.rs`, qua 4.7's producer), nhưng vẫn CHỈ dịch MỘT câu mỗi lượt —
    chưa một chỗ gọi sản phẩm nào lặp `gather_glossary_context` nhiều lần liên tiếp trên CÙNG
    một Tác phẩm đang mở, nên câu hỏi cache-theo-phiên vẫn đứng nguyên CHƯA CÓ DỮ KIỆN MỚI.
    **Chủ mới: Story 4.9** ("Dịch theo lô và huỷ giữa chừng") — lượt dịch THEO LÔ đầu tiên mới
    thật sự lặp chỗ gọi này trên nhiều câu của cùng một Tác phẩm, đúng điều kiện cần để đo cả
    nhánh MỘT tầng (đã có số ở đây) lẫn nhánh HAI tầng (Work đang mở, chưa đo) rồi mới quyết
    cache theo phiên hay đổi chữ ký.
  → 🔵 **SỬA 2026-09-21 (Story 4.9, Phase 4b) — bản đầu đo NHẦM HÀM, bác bởi điều phối viên,
    đo lại đúng hàm và ĐỔI KẾT LUẬN.** `grep -rnE "entries_eligible_for_injection\s*\("
    src-tauri/src/` trả đúng MỘT dòng — chính doc-comment định nghĩa nó
    (`core/glossary/store.rs:753`) — không một đường sản phẩm nào gọi hàm đó. Đường THẬT của
    mỗi câu trong một lô là `core::ai::rag::gather_glossary_context` (`core/ai/rag.rs:214`),
    và nó gọi [`confirmed_terms_for_injection`] (`core/glossary/store.rs:1559`), KHÔNG
    `entries_eligible_for_injection`. Root `AGENTS.md`: *"a number measured on ... a
    dependency nothing calls yet is not a number about the product"* — con số
    `two_tier_per_call=3.09372ms` của bản đầu đúng NGUYÊN VĂN câu đó, và bị THAY bằng số dưới
    đây, không giữ lại làm tham chiếu.

    **Đo lại `confirmed_terms_for_injection` CHÍNH NÓ**, build RELEASE (`cargo test --release
    --test ai_rag_contract -- --ignored --nocapture perf_probe_confirmed`, `[profile.release]`
    đóng băng: `opt-level = "s"`, `lto`, `codegen-units = 1`), một Tác phẩm ĐANG MỞ thật
    (`open_project`). Khác `entries_eligible_for_injection` (chỉ nhận `resolver`/`global`/
    `work`), hàm THẬT nhận thêm `text`/`lang` — chi phí KHÔNG chỉ phụ thuộc cỡ hai bảng, còn
    phụ thuộc ĐỘ DÀI CÂU (`find_terms`, AD-17, `core/matching/mod.rs:470`, quét O(số thuật ngữ
    × độ dài văn bản × độ dài từng thuật ngữ) — 🔵 **SỬA 2026-09-22, vòng rà Story 4.9:** bản
    đầu viết O(số thuật ngữ × số token câu), thiếu nhân tử thứ ba; vòng lặp per-term còn so
    khớp trọn thân thuật ngữ ở mỗi vị trí (`start + term.len()` ngay trong thân vòng), nên độ
    dài thuật ngữ là một nhân tử thật. Kết luận cache-hay-cap KHÔNG đổi: phép đo ở dưới là số
    đo thật, không phải số suy từ công thức này). Quần thể đo CẢ HAI trục: bảng 500 mục Global + 500 mục Tác phẩm (không
    trùng `source_term`, nhánh hai tầng không mất hàng vào `shadowed()`) cộng đúng một thuật
    ngữ khớp thật (`dragon` → `rong`, gieo ở tầng Global); câu NGẮN (32 ký tự, "A dragon
    roared in the distance.") vs câu DÀI (291 ký tự). 200 lượt gọi mỗi tổ hợp, đối chứng ĐÚNG
    một mục được tiêm ở mỗi tổ hợp — KHÔNG đối chứng thời gian (root `AGENTS.md`: một ngưỡng
    thời gian đo MÁY, không đo MÃ; repo này đã dính bẫy đó nhiều lần). Con số NGUYÊN VĂN probe
    in ra, cả ba `build=release`:
    **`label=one_tier_short calls=200 sentence_len=32 per_call=1.730391ms`**
    **`label=two_tier_short calls=200 sentence_len=32 per_call=3.818571ms`**
    **`label=two_tier_long calls=200 sentence_len=291 per_call=4.844849ms`**.
    Hai tầng > một tầng ở CÙNG câu (3.82ms so 1.73ms — hai lượt `load_tier` cộng
    `apply_override` gấp đôi quần thể bảng); câu dài > câu ngắn ở CÙNG hai tầng (4.84ms so
    3.82ms, +27% dù câu dài gấp ~9× số ký tự) — chi phí BẢNG vẫn chiếm phần lớn, nhưng độ dài
    câu là một biến THẬT, đo được, không bỏ qua được.

    **Ngưỡng spec 4.9 Phase 4 đòi kiểm, tính LẠI trên số đúng:** dùng nhánh XẤU NHẤT đo được
    (hai tầng, câu dài, `4.844849ms`/lượt) × 184 câu (ví dụ Quyết định 1 dùng để minh hoạ
    *"không trần"*, KHÔNG phải một trần thật) = **`4.844849ms × 184 ≈ 891ms`** — dưới một
    giây, nhưng chỉ còn **~11% dư** so với ngưỡng, không còn biên an toàn rộng như con số SAI
    trước đó (569ms, ~43% dư). Điểm cắt thật: **N ≈ 206 câu** (`1000ms / 4.844849ms`, nhánh
    câu dài) tới **N ≈ 262 câu** (`1000ms / 3.818571ms`, nhánh câu ngắn) — tuỳ độ dài câu
    trung bình của lô, thấp hơn hẳn con số N≈323 mà phép đo SAI (hàm nhẹ hơn, không mất chi
    phí `find_terms`) đã tính.

    **⇒ Kết luận ĐỔI CHIỀU so với bản đầu.** Bản đầu (đo nhầm hàm) đóng mục này bằng "đóng
    bằng số đo, không cache". Số ĐÚNG cho thấy chính điều kiện spec 4.9 Phase 4 đặt ra
    (*"nếu ... vượt quá một giây ... thì cache lại tập hợp lệ cho lượt chạy"*) THẬT SỰ xảy ra
    — không phải cho MỌI lô, nhưng cho bất kỳ lô nào N tới gần hoặc vượt ~206–262 câu, một cỡ
    lô mà Quyết định 1 KHÔNG hề cấm ("không trần cho N"). Mục này vì vậy **KHÔNG đóng** —
    trạng thái đúng là NỬA ĐÓNG bằng số đo THẬT: việc còn lại là một quyết định kiến trúc mà
    chính mục ledger gốc đã nêu tên ("quyết cache theo phiên hay đổi chữ ký") và cần Ice chốt,
    không phải một agent tự chọn một trong hai — root `AGENTS.md`: *"Hai lựa chọn hợp lệ ⇒
    trình cả hai kèm số đo cho Ice chốt; không bao giờ tự chọn một rồi đi tiếp."* Hai lựa
    chọn, cả hai đã có số đo ở trên: (1) cache tập thuật ngữ đã phân giải (`payload`/`terms`
    của `resolve_and_match`) MỘT LẦN cho cả lô, chạy lại CHỈ `find_terms` cho từng câu — bỏ
    N-1 lượt `load_tier`+`apply_override` thừa; (2) đổi chữ ký `gather_glossary_context`/
    `confirmed_terms_for_injection` để nhận danh sách đã nạp sẵn từ chỗ gọi (`prepare_batch_
    call`), đúng câu chữ ledger gốc đã để ngỏ. **Chủ: Story 4.9** nếu Ice muốn đóng ngay bằng
    cache trong cùng story; **chủ: Story 4.11/4.12** nếu Ice chọn đặt một trần N thay vì cache
    (một quyết định khác, ngược Decision 1 hôm nay, cũng cần Ice ký riêng).
  → 2026-10-06 (Story 4.11 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.

## Deferred from: 3-2-bang-cho-ung-vien-tach-han-khoi-glossary (thực thi 2026-08-20)

- source_spec: `_bmad-output/implementation-artifacts/3-2-bang-cho-ung-vien-tach-han-khoi-glossary.md`
  summary: Khoá `UNIQUE (source_term)` của `glossary_candidate` chặn TRÙNG CHUỖI — hẹp hơn
    luật "cùng một cặp nguồn→đích" mà `epics.md` §Story 8.14 đòi cho đề xuất thu hoạch từ bản
    review (FR54/FR95, Epic 8). Hệ quả: nếu một `source_term` đã bị BỎ (`resolution =
    'rejected'`) với một đề xuất dịch A, và sau đó bản review phát hiện cùng chuỗi nguồn nên
    dịch thành B (một cặp KHÁC A), `UNIQUE (source_term)` vẫn chặn đứng — không phân biệt
    được "cùng chuỗi, đề xuất khác" với "cùng chuỗi, đề xuất y hệt đã bị bỏ".
  evidence: Bảng `glossary_candidate` của Story 3.2 không có cột "bản dịch đề xuất" (cố ý —
    xem §Never: đó là Story 3.7/Epic 8), nên khoá duy nhất hôm nay CHỈ CÓ THỂ dựa trên
    `source_term`. Việc phân biệt theo cặp X→Y đòi một cột mới cộng một chỉ mục UNIQUE mới —
    quyết định thuộc về story dựng chính cột đó.
    **(Chủ: Story 8.14 — hoặc epic sở hữu FR54/FR95, tuỳ số hiệu story cuối cùng khớp
    `epics.md` §Story 8.14.)**
  → ✅ ĐÃ ĐÓNG 2026-10-09 (Story 8-14): migration v32 thay `UNIQUE (source_term)` bằng hai chỉ mục một phần, `(source_term)` cho `import_scan` và `(source_term, proposed_translation)` cho `review_harvest`; `review_harvest_contract` có ca cặp (S, Y) đã bỏ không sinh lại.

## Deferred from: 3-3-them-nhanh-thuat-ngu-tu-bat-ky-panel-nao (2026-08-20)

- source_spec: `_bmad-output/implementation-artifacts/3-3-them-nhanh-thuat-ngu-tu-bat-ky-panel-nao.md`
  summary: `impl From<ScopeError> for IpcError` đứng RIÊNG vẫn không tồn tại. Cầu nối duy
    nhất từ `ScopeError` qua biên IPC hôm nay đi qua `core::glossary::GlossaryError::Scope`
    (`impl From<GlossaryError> for IpcError`, `core/glossary/store.rs`), một cầu nối GIÁN
    TIẾP và CHỈ dành riêng cho module Glossary.
  evidence: `core/scope/mod.rs` doc-comment của `ScopeError` đã sửa tại chỗ (🔵 2026-08-20)
    để không còn khẳng định sai "không bao giờ vượt ranh giới IPC" — nhưng module tiếp theo
    cần một cầu nối tương tự (TM, Prompt, Cấu hình AI ở Epic 4/7) sẽ phải TỰ dựng một
    `GlossaryError`-style wrapper của riêng nó thay vì tái dùng, vì `ScopeError` cố ý không
    `Copy`/không mang `impl From` chung — mỗi module domain hai tầng tự quyết cách nó lộ một
    `ScopeError` ra ngoài (nếu có).
    **(Chủ: Epic 7 — TM, module hai tầng kế tiếp dùng `ScopeResolver`; hoặc bất kỳ module
    nào tới trước và cần một `impl From<ScopeError> for IpcError` đứng riêng thật sự.)**
- source_spec: `_bmad-output/implementation-artifacts/3-3-them-nhanh-thuat-ngu-tu-bat-ky-panel-nao.md`
  summary: `attribution-focus.e2e.mjs` **`skip` trên CI** — nó là spec DUY NHẤT của bộ cần dữ
    liệu từ điển (`[data-attribution-open]` chỉ render khi `dictSources.length > 0`), và
    runner không có `src-tauri/target/debug/dict/*.db`. AC11 của Story 1.19 vì vậy KHÔNG
    được bảng nightly phủ; nó chỉ được đo ở lượt chạy tay trên máy có từ điển.
  evidence: Đo 2026-08-20 (run 32393425715). Thư mục từ điển trên máy Ice: **356 MB**, bốn
    tệp `.db` do `tools/dict-build` sinh ra từ dữ liệu tải về; AC cuối của Story 1.3 cấm CI
    tải dữ liệu từ điển, nên không có đường nào dựng chúng trên runner hôm nay. Lượt `skip`
    hỏi `list_dict_sources` qua IPC chứ KHÔNG hỏi cái nút — hỏi cái nút sẽ nuốt luôn một hồi
    quy thật (ngày nút biến mất trên máy CÓ từ điển, ca này im lặng `skip` thay vì đỏ), và
    đó đúng là loại cổng không bao giờ đỏ mà kho này cấm. Có nguồn mà vắng nút vẫn ĐỎ.
    🔴 Đường đóng thật là dựng được một `.db` TÍ HON trong CI từ một mẫu đã commit, không
    tải gì — chưa đo `tools/dict-build` có đường không-tải hay không. **(Chủ: Story 3.9 —
    cùng chủ với hai mục nợ e2e ở trên, cùng một bảng nightly trả lời cả ba.)**
    🔵 **CHUYỂN CHỦ 2026-08-24 (Ice chốt, lượt Story 3.9) — chủ nay là Ice.** Công thức
    "story kế tiếp dựng một bề mặt Glossary sẽ gánh" đã TRƯỢT một lượt đo được: Story 3.9
    dựng xong màn hình quản lý Glossary và thêm **0** spec e2e. Điều kiện chặn của cả ba mục
    nằm ngoài tầm mọi story epic-3 — bộ e2e chưa từng chạy trên một runner thật, và nửa
    Windows thì chưa lần nào — nên lượt gắn chủ tiếp theo phải là một quyết định XẾP LỊCH,
    không phải một lượt thừa kế sang story kế tiếp. Mệnh đề chủ cũ ở trên KHÔNG bị xoá: nó
    là bằng chứng cho chính lý do đổi này.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: attribution-focus.e2e.mjs:56-101 vẫn skip khi list_dict_sources trả 0 nguồn; grep dict/.db trong .github/workflows/ci.yml không thấy bước nào dùng .db mẫu, chỉ có check:dict/check:dict-manifest không tải dữ liệu. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.2.**
  → 🟡 2026-09-26 (Story 11.2, Pha 3) — `ci.yml` job `e2e` nay dựng một `.db` fixture từ `tools/dict-build/tests/fixtures/raw/**` (không tải gì, AD-25 giữ nguyên) ngay trước `test:e2e`; đo local: exit 0, bốn tệp `.db` (~37s nguội). `attribution-focus.e2e.mjs`'s doc-comment khai CI không có dict đã sửa. Còn thiếu: chưa chạy được trên runner GitHub thật — 5 lượt `workflow_dispatch` của Quyết định 3 là phép đo đó. **Chủ: Story 11.2.**
  → 2026-09-27 (Story 11.4, dọn nợ treo phát hiện trong lúc chạy `check:debt-owner`) — chuyển chủ, cùng lý do và cùng phép đo còn thiếu với hai mục e2e ở trên (5 lượt `workflow_dispatch` của Quyết định 3, chưa chạy trên runner GitHub thật). **Chủ: Epic 11.**

## Deferred from: lượt rà soát Story 3.4 (2026-08-21)

- source_spec: `_bmad-output/implementation-artifacts/3-4-khop-thuat-ngu-theo-ngon-ngu-qua-matcher-dung-chung.md`
  summary: **Chi phí 179–329 ms của lượt khởi tạo `Jieba` được DỜI CHỖ, không bị xoá — và
    độ trễ nó cộng vào đường MỞ CHƯƠNG chưa ai đo.** Story 3.4 đóng vế NFR2 (không rơi vào
    đường gõ) bằng `warm_jieba_for_source_lang` ở `commands/chapter.rs`, nhưng lượt hâm đó
    chạy ĐỒNG BỘ trong `read_open_chapter`/`open_adjacent_chapter`.
  evidence: Rà soát 2026-08-21 (lớp blind-hunter). Số 179–329 ms ở `deferred-work.md §*Deferred from: 1-11-ba-nhanh-truy-van-tieng-trung (2026-08-05)*` đo
    chi phí khởi tạo, không đo độ trễ mở Chương trước/sau. Spec Story 3.4 lập luận rằng mở
    Chương *"là một thao tác đã chấp nhận độ trễ vài trăm ms"* — mệnh đề đó **hợp lý nhưng
    chưa được đo**, và luật kho cấm đánh dấu đạt bằng suy luận. Vế cần đo là một cặp số trên
    CÙNG một Chương tiếng Trung: mở Chương trước lượt sửa này so với sau. ⚠️ Đường chuyển
    Chương (`open_adjacent_chapter`) đáng ngờ hơn `read_open_chapter`: nó là thao tác người
    dùng lặp lại nhiều lần trong một phiên, và lượt hâm chỉ tốn ở lần ĐẦU nên một phép đo
    chạy nhiều lượt liên tiếp sẽ **giấu mất** chi phí thật nếu không tách lượt lạnh ra.
    **(Chủ: Story 3.4b — cùng phiên đo NFR2 mà nửa giao diện phải chạy trước khi vào đường
    nóng; đo hai vế trong một lượt thay vì dựng bàn đo hai lần.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: sprint-status.yaml action item epic-3-retro-item-43-ai-9 (dòng 691-699) vẫn status: open, owner Ice: "Tổng chi phí mở Chương sau Epic 3 chưa ai cộng lại", các số 214ms/351-436ms/169-218ms đều đo TRƯỚC khi Story 3.7 thêm suggest_han_viet_batch vào cùng đường. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. Khớp yếu: story nhận tự quyết đóng hay chuyển chủ khi soạn spec. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — vị trí hiện tại `chapter.rs:151,270,472`, chưa đổi. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo độ trễ mở Chương tiếng Trung trước/sau lượt hâm `Jieba`; mục chưa có số. **Chủ: Ice.**
  → 🟡 2026-12-06 (`plan-tiep-tuc-dich-lan-dau-cham.md`) — đo trên webview thật (wdio, bản DEBUG, Tác phẩm tiếng Trung 88 hàng, `e2e/measure/continue-translation-cold.e2e.mjs`, đường "Tiếp tục dịch" → `read_open_chapter`): trước khi sửa, lượt đầu của tiến trình chờ 2 420–2 610 ms, trong đó `read_open_chapter` 2 109 ms vì dựng `Jieba`; lượt hai 182–198 ms. Sau khi hâm `Jieba` trên luồng nền lúc khởi động và biên dịch bản dev ở `opt-level = 3` (hai thay đổi đo chung, không tách): lượt đầu 289–405 ms, `read_open_chapter` 2–9 ms, đo sau khi app đã mount và quét lại xong. Còn hở: số trên bản release/đóng gói, và `open_adjacent_chapter` lạnh. **Chủ: Ice.**

## Deferred from: 3-4b-danh-dau-thuat-ngu-o-cot-nguyen-van-cua-luoi (2026-08-21)

- ⚠️ **Cặp số "mở Chương" CẢM NHẬN ĐƯỢC (LẠNH/ẤM) chưa đo trên webview thật — chỉ có sàn dưới
  ở tầng Rust.** `deferred-work.md §*Deferred from: 1-12-matcher-dung-chung (2026-08-05)*` (mục cũ, `:492-500`) đo được LẠNH ~402 ms / ẤM
  ~189 ms cho riêng chi phí `warm_jieba_for_source_lang` + `marks_for_source_text`, nhưng
  KHÔNG gồm hai lệnh IPC đọc Chương/segment ĐÃ CÓ từ trước, chi phí serialize qua Tauri bridge,
  lượt `glossaryMarksBySegment` trên segment thật, hay lượt Vue render lại DOM. Bốn vế đó cần
  một Chương thật (48.640 ký tự, 9.850 câu) mở trong một cửa sổ Tauri THẬT, đo bằng
  `performance.now()` từ lúc gọi lệnh tới lúc dấu cuối cùng lên màn hình. ⚠️ **Không phải vì
  môi trường KHÔNG dựng được cửa sổ** — `npm run check:scope` đã CHẠY THẬT và ĐẠT trong lượt
  này (dựng một cửa sổ Tauri, tự đóng khi xong) — mà vì con số "cảm nhận được" đòi một
  `.atproj` mang Glossary 5.000 mục + Chương 48.640 ký tự thật (chưa có bộ dựng fixture đó), và
  đường gần nhất tới dữ liệu cỡ đó (`npm run test:e2e`) sửa `global.db` THẬT của người chạy máy
  — một cái giá không nên trả ngoài một phiên Ice chủ động yêu cầu.
  **(Chủ: Ice — cần một phiên đo tay trên bản dựng đóng gói/`npm run tauri dev`, cổng `check:scope`
  đã có sẵn khuôn "dựng cửa sổ Tauri thật" để tham khảo.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- ⚠️ **Khoảng cách `StatusBar` ↔ thuật ngữ — Ice GIỮ `StatusBar` 2026-08-21, nhưng chưa đo lại
  trên sản phẩm THẬT.** `epic-3-context.md` §UX & Interaction Patterns chốt `StatusBar` là *"nơi
  DUY NHẤT chở bản dịch đã chốt khi rê chuột/tiêu điểm"* — Story 3.4b thi hành đúng chữ đó
  (nhánh `v-else-if` thứ năm, `hoveredGlossaryTerm`). Nhưng khoảng cách VẬT LÝ giữa một dấu ở
  cột nguyên văn (có thể ở BẤT KỲ đâu trong lưới cuộn được, hàng thứ 9.850) và thanh trạng thái
  (cố định đáy màn hình, 34px) là một cái giá **chưa ai đo bằng mắt trên webview thật**: người
  dùng phải rời mắt khỏi con trỏ chuột để đọc một dòng chữ cách xa hàng trăm pixel, và với một
  Chương dài, dấu đang rê có thể nằm NGOÀI vùng nhìn thấy của thanh trạng thái trong cùng một
  khung hình mắt.
  ⚠️ Đây KHÔNG phải một khuyết tật đã bắt được — nó là một RỦI RO TRẢI NGHIỆM ghi ra có chủ,
  đúng luật *"đo trước khi tin"*: quyết định "giữ `StatusBar`" (thay vì một lớp nổi cạnh con
  trỏ, thứ UX-DR16 cấm, hoặc một `title`/tooltip trình duyệt) đến từ VĂN BẢN quy hoạch đã có
  trước Story 3.4b, không từ một lượt đo mới của chính story này. `3-4b-ban-do-danh-dau.html`
  (bàn đo của story) chỉ đo được TƯƠNG PHẢN và HÌNH HỌC của dấu (`happy-dom` không phải
  WebKit) — nó KHÔNG đo được cảm giác *"đọc được StatusBar trong khi mắt đang ở giữa lưới"*,
  thứ chỉ đo được bằng người dùng thật trên bản dựng thật.
  **(Chủ: Ice — cần một phiên dùng thật trên webview đóng gói để quyết định giữ nguyên hay mở
  một cơ chế thứ hai; không phải quyết định lúc đang cài.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- ⚠️ **Chuỗi `⌘⌥S` → `Shift+←/→` → bản dịch thuật ngữ hiện trên `StatusBar`, đường CHỮ TRẦN —
  chưa đo trên webview thật (P8, rà ba lớp 2026-08-21).** `selection.focus_source` là lệnh CÓ
  SẴN từ Story 1.16/1.18, không phải một cơ chế mới của 3.4b; cái CHƯA đo là việc nó ghép nối
  ĐÚNG với `GridPanel.vue::onSourceSelectionChange()` (mới, Story 3.4b) trên đường KHÔNG có
  `tabindex`. Lý lẽ kiến trúc đứng (`Selection.modify()` bắn `selectionchange` nguyên sinh,
  không cần phần tử tự focus được — cùng mệnh đề AC11 đã ký), nhưng `happy-dom` (vitest) không
  phải WKWebView/Chromium thật, và `glossaryHoverSelection.test.ts` chỉ lái đường Hán Việt
  (nơi có `tabindex`) qua `Selection.addRange` dựng tay + phát `selectionchange` thủ công —
  KHÔNG lái qua chính `selection.focus_source`/`Selection.modify()` thật.
  **(Chủ: Story 3.4b, tiếp tục — cần một phiên nghiệm thu tay: mở một Chương tiếng Trung ở tab
  "Nguyên văn" (chữ trần), bấm `⌘⌥S`, giữ `Shift` bấm `→` qua một thuật ngữ đã chốt, xác nhận
  `StatusBar` hiện bản dịch. Trên bản dựng đóng gói macOS, đúng khuôn mọi mục nghiệm thu tay
  khác của story này.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: epic-3-retro-2026-08-26.md dòng 490-513 ghi thẳng "không một luồng Glossary nào được bấm bằng tay" và liệt "Bấm tay trên cửa sổ thật" vào mục CHƯA CHẠY, sau cả Story 3.4b. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ: đây là một phiên nghiệm thu tay trên bản dựng đóng gói macOS (chuỗi `⌘⌥S` → `Shift+←/→` → bản dịch thuật ngữ hiện trên `StatusBar`), không phải một dòng mã Story 11.4 có thể sửa. **Chủ: Epic 11.**
- ⚠️ **Chuột kéo thật vẫn chưa nghiệm thu được trong WKWebView cho ĐÚNG bề mặt này** —
  `deferred-work.md` §*Deferred from: 3-1-mo-hinh-glossary-hai-tang-va-vong-doi-ba-trang-thai
  (rà soát 2026-08-19)* *(section đã lược 2026-09-19 — cách phục hồi ghi ở đầu sổ)* đã ghi
  Story 3.4b là *"story đầu tiên mà một vùng chọn SAI sẽ hiện
  thành đánh dấu sai TRÊN MÀN HÌNH"*. Story 3.4b đóng được vế DỮ LIỆU (28 ca vitest trên
  component thật, `hanVietCutAnchors.test.ts` + `glossaryMarksMap.test.ts`) nhưng KHÔNG chạy
  được một lượt chuột kéo thật trên WKWebView trong phiên làm việc này — quyết định PHẠM VI
  (dựng một Chương/Glossary/Tác phẩm thật để lái chuột qua `npm run test:e2e` sửa `global.db`
  thật của người chạy máy, và bản thân bộ e2e không có spec nào cho bề mặt Glossary hôm nay —
  viết mới ngoài phạm vi một lượt nghiệm thu), KHÔNG phải vì môi trường thiếu cửa sổ hệ điều
  hành (`npm run check:scope` đã dựng một cửa sổ Tauri thật và ĐẠT trong lượt này). Mục `:5781`
  ở lại MỞ, không đóng bởi story này.
  **(Chủ: Story 3.4b, tiếp tục — cần một phiên nghiệm thu tay trên bản dựng đóng gói macOS.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Cùng epic-3-retro-2026-08-26.md dòng 490-513 xác nhận chưa có lượt chuột kéo thật trên WKWebView nào chạy, và bộ e2e 0/13 spec chạm bề mặt đánh dấu. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ, cùng lý do với L5641 ngay trên: chuột kéo thật trong WKWebView chỉ nghiệm thu được bằng một phiên bấm tay trên bản dựng đóng gói macOS. **Chủ: Epic 11.**

## Deferred from: vòng rà ba lớp của Story 3.4b (2026-08-21)

- source_spec: `_bmad-output/implementation-artifacts/3-4b-danh-dau-thuat-ngu-o-cot-nguyen-van-cua-luoi.md`
  summary: **Chưa ai tách bạch *"mở Chương ĐỨNG HÌNH"* với *"mở Chương CHẬM"* — lượt hâm `Jieba`
    chạy ĐỒNG BỘ, nên câu hỏi nó có khoá luồng giao diện của webview hay không vẫn chưa có số.**
  evidence: Rà 2026-08-21 (lớp blind-hunter). Cặp số đã đo (LẠNH 351–436 ms · ẤM 169–218 ms,
    trung vị ~402/~189) là chi phí THUẦN RUST, đo bằng một tệp bench tạm — nó trả lời *"tốn bao
    lâu"*, KHÔNG trả lời *"trong lúc đó khung hình có đứng không"*. Hai thứ đó khác nhau về hậu
    quả người dùng: 400 ms chậm là khó chịu, 400 ms đứng hình là một ứng dụng trông như đã treo.
    ⚠️ Mục này KHÔNG trùng món nợ "cặp số mở Chương trên webview thật" — cái đó hỏi ĐỘ TRỄ, cái
    này hỏi KHOÁ LUỒNG; một phép đo có thể trả lời cả hai nhưng phải cố ý đo cả hai.
    **(Chủ: Story 3.4b, cùng phiên nghiệm thu tay trên bản dựng đóng gói — đo chung một lượt.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Cặp số LẠNH/ẤM (351-436ms/169-218ms) vẫn là bản Rust thuần đo bằng bench tạm (retro dòng 453, 592) — chưa có phép đo frame thật trên webview để trả lời "có đứng hình không"; retro cũng ghi "Bấm tay trên cửa sổ thật" chưa chạy. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. Khớp yếu: story nhận tự quyết đóng hay chuyển chủ khi soạn spec. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — vị trí hiện tại `chapter.rs:151,270,472`, chưa đổi. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo khung hình trong lúc mở Chương; câu hỏi đứng hình hay chậm chưa có số. **Chủ: Ice.**
  → 🔵 2026-12-06 (`plan-tiep-tuc-dich-lan-dau-cham.md`) — tiền đề đổi: lượt hâm `Jieba` nay chạy trên luồng nền lúc khởi động, nên `read_open_chapter` chỉ còn chờ nó khi Chương mở trước lúc luồng ấy xong. Độ dài cửa sổ đó trong app chưa đo, và câu hỏi đứng hình hay chậm vẫn chưa có số. **Chủ: Ice.**
- source_plan: `_bmad-output/initiative-auratranslate/plan-tiep-tuc-dich-lan-dau-cham.md`
  summary: Hâm `Jieba` lúc khởi động làm MỌI phiên giữ thường trú từ điển `Jieba` (đo đỉnh ~60 MB ở crate tạm) và thêm 0,2–0,3 s CPU nền, kể cả khi không có Tác phẩm tiếng Trung; NFR5 (< 300 MB) và NFR4 vốn đã vượt (Story 10.9). Danh sách crate `[profile.dev.package.*]` chép tay từ đồ thị `jieba-rs 0.10.3`, không cổng nào canh khi đổi phiên bản.
  evidence: chưa đo chênh bộ nhớ thường trú và thời gian khởi động trước/sau bằng bàn đo `6-18-ban-do`. **Chủ: Ice.**
- source_spec: `_bmad-output/implementation-artifacts/3-4b-danh-dau-thuat-ngu-o-cot-nguyen-van-cua-luoi.md`
  summary: **Bề mặt ĐÁNH DẤU thuật ngữ chưa có một spec e2e nào — lượt chạy e2e 2026-08-21 chứng
    minh KHÔNG HỒI QUY, không chứng minh tính năng mới hoạt động trên WKWebView.**
  evidence: Chạy 2026-08-21 theo yêu cầu tường minh của Ice: **12/12 spec xanh, 8 phút 29 giây,
    `webkit 605.1.15 macos`**. Nhưng `grep 'glossary-confirmed|glossary-pending|glossaryMarks'
    trên `e2e/specs/` = **rỗng** ⇒ **0/12** spec chạm bề mặt story này dựng. Ba mệnh đề chỉ
    engine thật trả lời được vẫn chưa ai hỏi: ① dấu có vẽ đúng trên `.hv-unit`/`.hv-word` trong
    WKWebView sau khi `buildSegments` cắt mịn hơn không; ② `selectionchange` do
    `Selection.modify()` thật (đường AC11) có phát đúng tín hiệu hover không — `happy-dom`
    **không tự bắn** sự kiện đó nên `glossaryHoverSelection.test.ts` phải tự `dispatchEvent`,
    tức chặng "engine có bắn không" là một giả định; ③ `<rt>` có thật sự không thừa kế gạch
    chân trên WebKit không (bàn đo đo bằng Chromium headless).
    ⚠️ Đây là cùng HÌNH DẠNG với cái bẫy *"CI xanh không có nghĩa e2e đã chạy"* (Story 3.4), chỉ
    đổi tầng: *"e2e xanh"* không có nghĩa **bề mặt MỚI** đã được nghiệm thu. Ghi ra để lượt sau
    không đọc "12/12 xanh" thành "3.4b đã qua webview thật".
    **(Chủ: Story 3.4b, cùng phiên nghiệm thu tay trên bản dựng đóng gói — gộp với món nợ cặp số
    mở Chương và món nợ "đứng hình vs chậm"; ba mệnh đề cùng cần một bản dựng thật, đo một lượt.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Commit de5f3fd ("bộ e2e xanh 12/12 trên WKWebView thật — và phép đếm phơi ra rằng 0/12 spec chạm bề mặt story này dựng") và retro dòng 508 ("0/13 spec chạm bề mặt đánh dấu") xác nhận vẫn chưa có spec e2e nào cho bề mặt đánh dấu thuật ngữ. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.2.**
  → 2026-09-26 (Story 11.2, Quyết định 11) — không viết spec e2e riêng cho bề mặt đánh dấu Glossary trong story này. **Chủ: Epic 11** (lượt dùng thật trên bản đóng gói, đúng như mục này tự đòi).

## Deferred from: 3-5-quet-ung-vien-khi-nhap-tai-lieu (2026-08-22)

- source_spec: `_bmad-output/implementation-artifacts/3-5-quet-ung-vien-khi-nhap-tai-lieu.md`
  summary: **"Một loạt Chương" (nhập nhiều Chương cho một Tác phẩm) KHÔNG có đường sản phẩm —
    lượt quét khi nhập của story này vì thế chỉ CHẠY ĐÚNG cho Chương DUY NHẤT mà `create_work`
    dựng, không cho một Chương thứ hai/ba/… sau này.**
  evidence: `commands/project.rs:181` (nay đã dịch dòng theo lượt sửa của story) là câu `INSERT
    INTO chapter` DUY NHẤT trong toàn kho sản phẩm, và nó chạy đúng MỘT lần bên trong
    `create_work`. `commands/chapter.rs:107-108` đã tự khai từ trước: *"không đường sản phẩm nào
    sinh Chương thứ hai; món nợ có chủ: Epic 6"*. `spawn_import_scan` (story này) bám đúng cùng
    đường: nó spawn TỪ `wire::create_work_from_text`/`wire::create_work_from_file`, tức đúng
    lượt tạo Tác phẩm CÓ MỘT Chương — không có một chỗ gọi tương đương nào cho "thêm Chương vào
    một Tác phẩm đã có" để nối lượt quét vào, vì hành động đó chưa tồn tại.
    **(Chủ: Epic 6 — đường nhập "một loạt Chương". Khi đường đó dựng xong, nó phải tự gọi
    `spawn_import_scan` *(hoặc hàm kế thừa)* cho MỖI Chương mới, không chỉ Chương đầu.)**
- source_spec: `_bmad-output/implementation-artifacts/3-5-quet-ung-vien-khi-nhap-tai-lieu.md`
  summary: **AC "đo thời gian tường + số ứng viên trên một Chương tiếng Trung THẬT" chưa đóng
    trọn — số đã đo là chi phí THUẦN (không dictionary thật), trên một văn bản TỔNG HỢP, không
    phải Chương thật của Ice.**
  evidence: Môi trường cài đặt (agent CLI) không mang tệp `.db` từ điển nào (`*.db` trong
    `.gitignore`, AD-25) và không có quyền truy cập kho `.atproj` thật của Ice. Số đã đo bằng
    một tệp bench TẠM (dựng · chạy · XOÁ ngay trong lượt này, cùng tiền lệ
    `zzz_scratch_bench_marks.rs` của Story 3.4/3.4b), trên một văn bản tổng hợp ~48.650 ký tự /
    8.848 câu (mô phỏng đúng QUY MÔ của Chương lớn nhất có thật — `commands/segment.rs:1111` —
    nhưng KHÔNG phải chính văn bản đó):
    - `scan_candidates` (n-gram + dedup lồng): **452 ms**.
    - `insert_import_scan_candidates` (ghi lô): **19 ms**.
    - Tổng: **~471 ms** — dưới trần 5.000 ms của §Ask First một khoảng an toàn lớn, NHƯNG con
      số này chạy `is_known` trên `DictLayers::empty()` — **0 chi phí tra từ điển thật**. Chi
      phí `is_known` trên dữ liệu thật CHƯA đo được ở đây: nó gọi `lookup_grouped` với
      `LookupMode::Exact` (nhánh `ExactBtree`, được chọn vì nó rẻ nhất trong bốn nhánh — Code
      Map của story), nhưng con số p95 duy nhất đã có trong kho (**7.324 ms**) đo nhánh
      `CharIdx` cho một truy vấn MỘT KÝ TỰ, không đo `ExactBtree` cho một chuỗi 2-4 ký tự — hai
      chi phí không thể suy ra lẫn nhau.
    - Ứng viên qua lọc: **969** — VƯỢT trần 500 của §Ask First ("Nếu ngưỡng 5 cho ra … trên 500
      ứng viên trên Chương mẫu: trình số, đừng tự chỉnh ngưỡng mặc định"). Con số này KHÔNG
      đáng tin để kết luận ngưỡng 5 sai: văn bản tổng hợp là "súp ký tự" không mang cấu trúc
      TỪ của ngôn ngữ thật (một lượt thử đầu, chỉ 30 ký tự lấp đầy, cho ra 1.490 — cao hơn
      NỮA), nên tỉ lệ trùng lặp n-gram của nó cao hơn văn bản thật một cách GIẢ TẠO. Ngưỡng mặc
      định KHÔNG bị tự đổi (đúng luật *"đừng tự chỉnh"*).
    ⇒ Ba con số trên đủ để khẳng định KHÔNG có vấn đề hiệu năng thấy được ở quy mô này, nhưng
    KHÔNG đủ để đóng trọn hai mệnh đề của §Ask First (trần 5s có tính is_known thật; trần 500
    ứng viên). **Story dừng đúng ở việc ĐO những gì đo được trong môi trường này và NÓI RA giới
    hạn** — không suy luận, không tự chỉnh ngưỡng, đúng luật trung tâm của kho.
    **(Chủ: Ice — cần chạy tay trên một máy có `.db` từ điển thật VÀ một Chương tiếng Trung
    thật, đọc số `scan_candidates`/`insert_import_scan_candidates`/số ứng viên qua Rust log
    hoặc một lượt đo tương tự tệp bench đã xoá, rồi ghi thẳng vào story theo đúng luật "đo,
    không suy luận".)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- source_spec: `_bmad-output/implementation-artifacts/3-5-quet-ung-vien-khi-nhap-tai-lieu.md`
  summary: **AC "quét trong lúc gõ ⇒ không frame nào vượt 50 ms (NFR2)" đóng được bằng LẬP LUẬN
    KIẾN TRÚC, không bằng một phép đo khung hình thật — §Boundaries của chính story cấm đúng
    kiểu đóng này ("không đóng được bằng 'nó ở thread khác'").**
  evidence: `spawn_import_scan` chạy trên một `std::thread` riêng (tiền lệ DUY NHẤT khác trong
    mã sản phẩm là `lib.rs:774`), và pha CPU nặng nhất (`scan_candidates` + mọi lượt gọi
    `is_known`) chạy KHÔNG giữ khoá `OpenWorkState` — hai khối khoá ngắn bao quanh nó (đọc
    segment, ghi lô) là điều kiện để `read_open_chapter` không bị chặn. Đây là một LẬP LUẬN dựa
    trên đọc mã, không một con số `requestAnimationFrame` thật đo trên một webview đang gõ
    trong khi lượt quét chạy — môi trường cài đặt này không dựng được cửa sổ Tauri thật.
    **(Chủ: Ice — nghiệm thu tay: mở một Chương tiếng Trung lớn, gõ liên tục trong 5 giây đầu
    ngay sau khi import xong Tác phẩm chứa nó, quan sát DevTools Performance có frame nào vượt
    50 ms không.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: vòng rà ba lớp của Story 3.5 (2026-08-22)

- source_spec: `_bmad-output/implementation-artifacts/3-5-quet-ung-vien-khi-nhap-tai-lieu.md`
  summary: **Không có móc dùng chung ở mức "vừa chèn một Chương" — lượt quét gắn thẳng vào hai
    vỏ `create_work_from_*`, nên đường nhập hàng loạt của Epic 6 sẽ thêm Chương mà KHÔNG quét.**
  evidence: Rà 2026-08-21/22 (lớp blind-hunter). `spawn_import_scan` được gọi từ đúng hai chỗ,
    cả hai là vỏ tạo Tác phẩm. Toàn kho có một `INSERT INTO chapter` (`commands/project.rs`),
    nhưng Epic 6 sẽ thêm đường thứ hai, và không cổng nào canh mệnh đề "mỗi Chương mới sinh ra
    một lượt quét". Lỗi sẽ không đỏ ở đâu cả — nó lộ ra thành *"nhập 2000 chương mà bảng chờ
    chỉ có ứng viên của chương 1"*. Ghi ra ĐÂY vì lượt này là lượt duy nhất còn nhớ lý do.
    **(Chủ: Epic 6 — story dựng nhập hàng loạt; gộp với món nợ "một loạt Chương" đã ghi ở
    mục `## Deferred from: 3-5-…` phía trên, cùng một lượt sửa.)**

## Deferred from: 3-6-trang-thai-cho-chot-va-dai-moc-chot-lan-dau-gap (2026-08-22)

- source_spec: `_bmad-output/implementation-artifacts/3-6-trang-thai-cho-chot-va-dai-moc-chot-lan-dau-gap.md`
  summary: **Hoàn tác một lượt chốt (`⌘Z` trong mockup) — story KHÔNG dựng, mô hình hoàn tác
    của cả ứng dụng còn là một quyết định kiến trúc CHƯA CHỐT.**
  evidence: §Never: *"Không hoàn tác (⌘Z trong mockup) — mô hình hoàn tác là
    `ad-brief-2026-08-17-mo-hinh-hoan-tac.md`, không phải một dòng ở đây."* Một mục Glossary
    vừa chốt xuống `translation IS NOT NULL`, và trigger `glossary_entry_lifecycle_is_one_way`
    (`schema.rs`) cấm chiều lùi về `NULL` — hoàn tác một lượt chốt (nếu có) sẽ phải đi qua một
    con đường KHÁC "lùi state machine", vì chính state machine đó cấm lùi có chủ ý (AD-36).
    **(Chủ: Ice — quyết định mô hình hoàn tác toàn ứng dụng qua `ad-brief-2026-08-17-mo-hinh-
    hoan-tac.md`. Bất kỳ đường hoàn tác nào cho lượt chốt Glossary phải tương thích với luật
    một-chiều của AD-36, không phải một `UPDATE … SET translation = NULL` trần.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: đối chiếu với AD-49 (mô hình hoàn tác) xem mục đã được trả lời chưa. **Chủ: Winston.**
  → 🟡 2026-10-13 (AD-54) — đã trả lời: gỡ chốt là lệnh nghịch đảo lớp (i) của AD-49, AD-36 một chiều trừ đúng lệnh đó, không phải một `UPDATE … SET translation = NULL` trần. Còn lại: dựng lệnh và nút, Story 12.20 (dòng B18). **Chủ: Epic 12.**

## Deferred from: 3-7-de-xuat-ban-dich-bang-am-han-viet (2026-08-24)

- source_spec: `_bmad-output/implementation-artifacts/3-7-de-xuat-ban-dich-bang-am-han-viet.md`
  summary: **Nghiệm thu bằng mắt trên bản dựng thật CÓ dữ liệu từ điển (dải chốt hiện đúng
    chữ đề xuất, tắt một nguồn ⇒ chữ đổi, gỡ hết `.db` ⇒ dòng thông báo hiện; tương phản AA cả
    hai theme) — CHƯA LÀM.**
  evidence: `resources/dict/` rỗng trong cây git (AD-25); môi trường cài đặt (agent CLI) không
    dựng được cửa sổ Tauri thật với `.db` thật để nghiệm thu bằng mắt. Vế CẤU TRÚC đã đóng:
    `cargo test` xanh trên `glossary_han_viet_suggestion_contract.rs` (8 ca, fixture `.db`
    THẬT — tắt/bật nguồn đo được đúng số) và `vitest` xanh trên
    `glossaryConfirmStripSuggestion.test.ts` (5 ca, mount `GlossaryConfirmStrip.vue` thật);
    `check:tokens` Kiểm C xanh cho `.gcs-suggestion-label` (không token màu MỚI nào ngoài bộ
    đã kiểm). Đo bằng mắt trên bản dựng thật là việc của Ice.
    **(Chủ: Ice — nghiệm thu tay trên bản dựng thật, đúng khuôn mục tương ứng của Story 3.6.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- source_spec: `_bmad-output/implementation-artifacts/3-7-de-xuat-ban-dich-bang-am-han-viet.md`
  summary: **NFR2 (lượt tính đề xuất trên đường `marks_for_source_text` không vượt 50 ms ở
    một Chương thật) — CHƯA ĐO bằng số thật.**
  evidence: §Ask First của story đòi dừng và trình số nếu vượt trần — môi trường này không có
    một Chương thật + dữ liệu từ điển thật để đo. Vế KIẾN TRÚC: `suggest_han_viet_batch` gọi
    `lookup_han_viet` ĐÚNG MỘT LẦN cho cả lô ký tự đã dedupe của TOÀN BỘ thuật ngữ chờ chốt
    trong Chương (không N lượt cho N thuật ngữ, không N lượt cho N ký tự) — cùng kiến trúc mà
    `lookup_han_viet`/`read_han_viet` (Story 1.16) đã đo trần cho một Chương 3.000 ký tự. Đo
    số thật trên phần cứng của Ice là việc còn lại.
    **(Chủ: Ice — đo trên bản dựng thật, cùng khuôn NFR2 của Story 3.6.)**
    → 🔵 2026-08-24 (Story 3.7, vòng rà bảng I/O) — mục này nay chở thêm **một vế thứ hai, cùng
    họ**: hàng I/O *"Dấu ĐÃ CHỐT"* khai *"**0** lượt tra Hán Việt cho dấu đó"*, và vế **0 lượt
    tra** ấy **không phép kiểm nào quan sát** — không ca nào đếm số lượt gọi `lookup_han_viet`.
    Nó đứng bằng đúng một dòng `.filter(|entry| !entry.is_confirmed())` khi dựng `pending_terms`
    (`core/glossary/store.rs`). Đo lại 2026-08-24 cho thấy nhánh `if is_confirmed` trong thân
    `map` là **phòng thủ DƯ**: vô hiệu riêng nó ⇒ **0 ca đỏ**; phải gỡ CẢ HAI vệ mới có ca đỏ.
    ⇒ Ai gỡ dòng `.filter(...)` trong một lượt refactor sẽ không làm cổng nào đỏ, chỉ làm mọi
    Chương trả thêm một lượt tra vô ích cho MỌI thuật ngữ đã chốt. Cùng chủ, vì cách đóng rẻ
    nhất là gộp vào chính phép đo NFR2 ở trên (số lượt tra đọc được cùng lúc với số mili-giây).
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 3-8-duyet-hang-loat-mot-phim (2026-08-24)

- source_spec: `_bmad-output/implementation-artifacts/3-9-quan-ly-glossary.md`
  summary: **Hàng trong lưới quản lý không bấm chuột để chọn được** — con trỏ chỉ dời bằng mũi
    tên hoặc hai nút Chuyển lên/Chuyển xuống, mỗi lần một hàng.
  evidence: Vòng rà ba lớp 2026-08-24. `<li class="gm-row">` không mang `@click`. Trên một
    Glossary vài trăm mục, nhảy tới mục quan tâm tốn từng ấy lượt bấm mũi tên.
    🔴 **Mục nợ của Story 3.8 (chip và hàng ứng viên không bấm chuột được) vì thế CHƯA ĐÓNG.**
    Lý do ghi ở đó là *"story kế tiếp dựng một bề mặt danh sách có thao tác chuột đầy đủ"* —
    Story 3.9 đã dựng bề mặt ấy, và nó mang **cùng** khoảng trống. Đừng đọc mục kia là đã đóng.
    **(Chủ: Ice — cùng lượt với hai mục trên, vì cả ba là hình dạng tương tác của cùng một
    bề mặt và tách ra thì lại được ba lượt vá rời rạc.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: cùng ràng buộc `dispatch()` không tham số của AD-34 với hai mục danh sách tầng 4. **Chủ: Winston.**

## Deferred from: 3-10b-noi-hop-thoai-chon-tep-vao-xuat-nhap-glossary (2026-08-25)

- source_spec: `_bmad-output/implementation-artifacts/3-10b-noi-hop-thoai-chon-tep-vao-xuat-nhap-glossary.md`
  summary: 🔴 **Hộp thoại THẬT chưa mở lần nào** — `blocking_save_file`/`blocking_pick_file` được
    kết luận là an toàn trên luồng `#[tauri::command]` bằng SUY LUẬN, không bằng một phép đo.
  evidence: Doc-comment của crate (`tauri-plugin-dialog-2.7.2/src/lib.rs:662-663`) viết nguyên văn
    *"This is a blocking operation, and should \*NOT\* be used when running on the main thread."*
    Hai dấu hiệu đỡ cho lựa chọn hiện tại: chính plugin gọi `blocking_pick_file` trong lệnh `open`
    của nó (`src/commands.rs:158,173,190,205`), và Tauri chạy command đồng bộ ngoài luồng UI. Cả
    hai là DẤU HIỆU, không phải phép đo trên cây này.
    ⚠️ `cargo test` **không dựng cửa sổ**, nên 669 ca xanh không nói một chữ nào về vế này; và một
    lượt khoá vòng lặp sự kiện lộ ra dưới dạng *"bấm Xuất CSV thì app đứng"*, không dưới dạng một
    ca đỏ. Đây là một mục §Ask First của spec, được ghi nợ thay vì đánh dấu đạt.
    **(Chủ: lượt QA tay kế tiếp — `npm run tauri dev`, bấm Xuất rồi Nhập trên cửa sổ thật.)**
    → 🟡 ĐÓNG MỘT NỬA 2026-08-25 (cùng ngày, muộn hơn) — **PHÉP ĐO ĐÃ CHẠY, VÀ NÓ ĐỎ.** Ice mở hộp
    thoại trên cửa sổ thật: ứng dụng TREO, macOS báo *"Open and Save Panel Service (auratranslate)
    (Not Responding)"*. Nguyên nhân đo được: Tauri chạy `#[tauri::command]` **đồng bộ** trên **luồng
    chính**, nên `blocking_pick_file()` chặn đúng vòng lặp sự kiện mà hộp thoại đang chờ — nguyên văn
    thứ doc-comment của crate cảnh báo. 🔴 **Chỗ suy luận sai, ghi ra vì nó là bài học:** bản đầu thấy
    *"chính plugin cũng gọi `blocking_pick_file`"* rồi kết luận an toàn, mà bỏ sót rằng lệnh của plugin
    là **`async fn`** (`tauri-plugin-dialog-2.7.2/src/commands.rs:121`) nên nó KHÔNG chạy trên luồng
    chính. Bằng chứng đúng, kết luận sai — hai dấu hiệu không thay được một phép đo.
    **Đã vá:** `#[tauri::command(async)]` trên cả hai vỏ ⇒ `sync_threadpool`
    (`tauri-macros-2.6.3/src/command/wrapper.rs:264`), không đổi một dòng thân hàm. Cổng canh
    `config_invariants.rs::the_dialog_wires_run_off_the_main_thread` (🔵 2026-08-25 — ca này nay
    tên `the_blocking_wires_run_off_the_main_thread`: vòng rà Epic 3 tìm ra ba vỏ CHẶN nữa cùng lớp
    lỗi, danh sách mở từ hai lên năm. Tên cũ KHÔNG còn tồn tại trong kho) (đối chứng gỡ chỗ nối: gỡ bảy ký
    tự `(async)` ⇒ ĐỎ, khôi phục ⇒ xanh) — vì thiếu nó đi qua trọn mười một cổng và chỉ lộ ra khi một
    người thật bấm nút.
    **PHẦN CÒN HỞ:** bản vá **chưa được Ice mở lại trên cửa sổ thật** để xác nhận hết treo, và nửa
    **Windows** vẫn chưa chạy lần nào.
    → 🟡 CÒN MỘT VẾ 2026-08-25 (muộn nhất) — **VẾ macOS ĐÓNG BẰNG PHÉP ĐO.** Ice mở lại trên cửa sổ
    thật sau bản vá `#[tauri::command(async)]`: **không còn treo, hoạt động tốt**. Mệnh đề *"lệnh đồng
    bộ chạy trên luồng chính"* nay có cả hai chiều đo được — chiều ĐỎ (bản trước treo) và chiều XANH
    (bản vá chạy) — nên nó không còn là một lập luận.
    ⚠️ **KHÔNG làm tròn lên:** lượt đo này chứng minh hộp thoại MỞ và CHẠY trên macOS. Nó **không**
    nói gì về nhánh HUỶ (món nợ riêng ngay dưới, vẫn mở) và **không** nói gì về **Windows**, nơi hộp
    thoại đi qua `rfd` trên Win32 thay vì AppKit và luật luồng chính của Tauri áp cho một vòng lặp sự
    kiện khác hẳn. **(Chủ vế còn lại: B7 — bảng nghiệm thu Windows, chủ Ice.)**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Vế macOS đã đóng bằng phép đo, còn nguyên trong lượt này — không có phát hiện mới nào lật lại nó; còn thiếu: Vế Windows (B7, bảng nghiệm thu Windows) và nhánh Huỷ hộp thoại vẫn chưa có phép đo nào mới. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ, không đụng mã: vế macOS đã đóng bằng phép đo (2026-08-25), không đổi. Vế nhánh Huỷ hộp thoại là L6247 — đã đóng ở mục riêng của nó, không lặp ở đây. Vế còn lại DUY NHẤT là bảng nghiệm thu Windows, một việc chỉ người mới làm được trên nền đó. **Chủ: B7.**
- source_spec: `_bmad-output/implementation-artifacts/3-10b-noi-hop-thoai-chon-tep-vao-xuat-nhap-glossary.md`
  summary: **AC *"mọi thao tác làm được bằng bàn phím"* chưa có phép kiểm tự động** — nó đúng theo
    NGỮ NGHĨA của các phần tử đã dùng, không theo một lượt đo.
  evidence: Overlay mới dùng `radiogroup`/`<input type="radio">` và `<button>`, tức bàn phím chạy
    được theo ngữ nghĩa HTML sẵn có, và đó chính là lý do hình dạng ấy được chọn thay vì chip
    `@click` (§Design Notes). Nhưng `happy-dom` **không phải WebKit** — mọi mệnh đề về tiêu điểm
    thật và thứ tự Tab thuộc bàn đo/e2e (`tests/AGENTS.md`). Kho chưa có ca e2e nào chạm bề mặt này.
    ⚠️ Cùng món nợ cũ với `deferred-work.md` §*"vế thị giác hai nền tảng"* — story này KHÔNG đóng
    nó, chỉ kế thừa.
    **(Chủ: lượt QA tay kế tiếp, hoặc story đầu tiên mở rộng bộ e2e sang Glossary.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: e2e/specs/ chỉ có glossary-quick-add.e2e.mjs, story-3-5-review.e2e.mjs, story-5-13-reading-marks.e2e.mjs chạm Glossary — không tệp nào lái bàn phím qua overlay chọn tệp Xuất/Nhập. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.2.**
  → 2026-09-26 (Story 11.2, Quyết định 7) — không làm spike bàn phím cho overlay chọn tệp Xuất/Nhập Glossary. **Chủ: Epic 11** (lượt dùng thật).
- source_spec: `_bmad-output/implementation-artifacts/3-10b-noi-hop-thoai-chon-tep-vao-xuat-nhap-glossary.md`
  summary: **Nửa Windows của hộp thoại chưa chạy lần nào** — hộp thoại đi qua một cài đặt hệ điều
    hành khác hẳn (`rfd` trên Win32 so với AppKit), và bộ e2e chỉ chạy macOS ở nhịp đêm.
  evidence: `.githooks/pre-push` chạy trên macOS của Ice; CI chạy hai nền tảng mỗi lượt push nhưng
    chỉ `cargo test`, mà `cargo test` không dựng cửa sổ. Bộ e2e (`schedule` + `workflow_dispatch`,
    **chỉ macOS**) chưa từng chạy nửa Windows — món nợ đã có sẵn, story này thêm một bề mặt mới
    vào đúng vùng chưa được canh đó.
    **(Chủ: B7 — bảng nghiệm thu Windows, chủ Ice, `epic-2-retro-2026-08-18.md:378`.)**
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-3-review-cum-b-csv-tsv-va-ghi-tep.md`
  summary: **Mục ① (vô hiệu hoá công thức CSV/TSV) chưa được nghiệm thu bằng mắt trên một bảng
    tính THẬT** — chỉ có bằng chứng tự động (`parse` đọc lại đúng byte gốc).
  evidence: §Verification của spec đòi "mở tệp xuất bằng Numbers/Excel/LibreOffice" và tự nhận vế
    này KHÔNG nghiệm thu được bằng `cargo test`. Môi trường thi hành lượt vá này không có GUI, nên
    không mở được một bảng tính thật để xác nhận ô `=1+1` hiển thị làm VĂN BẢN thay vì chạy công
    thức. Cơ chế (tiền tố `'` — khuyến nghị chuẩn OWASP CSV Injection) và vòng tròn xuất→nhập đã
    được đo tự động; phần còn lại là một xác nhận thị giác trên phần mềm thật.
    **(Chủ: lượt QA tay kế tiếp có quyền truy cập Numbers/Excel/LibreOffice — mở tệp xuất mang một
    ô `=1+1` và xác nhận ô đó KHÔNG chạy công thức.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Không tìm thấy log nghiệm thu tay nào cho ô công thức CSV trong sprint-status.yaml hay ghi chú kèm ngày sau 2026-08-25. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ: cơ chế (tiền tố `'`, OWASP CSV Injection) và vòng tròn xuất→nhập đã đo tự động từ trước; phần còn lại là một xác nhận bằng MẮT trên một bảng tính thật (Numbers/Excel/LibreOffice), việc chỉ một người làm được. **Chủ: Epic 11.**
- source_spec: none
  summary: **Cụm C — sáu phát hiện về đồng thời ở lượt nhập hai nhịp** (`core/glossary/store.rs`),
    nặng nhất là một lượt MẤT CẬP NHẬT im lặng mà người dùng đã tường minh chọn.
  evidence: Tách khỏi lượt vá 2026-08-25 theo lựa chọn [S]; nguồn `/bmad-review epic 3`.
    Vị trí: `store.rs:1551-1576` (`RowPlanKind::Conflict` + `TakeTheirs` chạy
    `UPDATE … SET translation = ?1 WHERE id = ?2` — KHÔNG một phép so lạc quan nào với
    `existing_translation` đã cho người dùng xem ở nhịp preview; thời gian suy nghĩ giữa hai nhịp
    đủ cho một lượt ghi khác — sửa tay, một lượt nhập khác, `promote_to_global` — chen vào, và
    người dùng chọn "lấy bản của tệp" sau khi đối chiếu *của tôi* ↔ *của tệp* đè lên một giá trị
    THỨ BA chưa ai cho họ thấy, không lỗi, không rollback) · `:1548-1550` (hàng phân loại
    `Identical` hoặc trỏ bằng `existing_id` ở nhịp một có thể đã đổi ở nhịp hai; `UPDATE` không
    đối chiếu lại `source_term` ⇒ rowid tái dùng trỏ nhầm DANH TÍNH hàng) · `:1501-1587`
    (`ImportDecisionUnknownTerm` chỉ được canh ở lớp `wire`, lớp lõi không có lớp đỡ ⇒ một quyết
    định trỏ `source_term` không tồn tại bị bỏ im lặng khi ai đó gọi thẳng hàm thuần) ·
    `:715-719 · 787-791 · 922-926 · 1299-1303` (bốn hàm công khai đọc `load_tier(global)` rồi
    `load_tier(work)` qua HAI kết nối SQLite, không snapshot chung; chỉ hàm anh em
    `resolved_source_terms` ở `:302-328` khai nhận rủi ro này ⇒ một thuật ngữ đang giữa chừng
    `promote_to_global` có thể biến mất khỏi CẢ HAI tầng trong một lượt đọc) ·
    `core/store/writer.rs:48-63` + `store/mod.rs:654-663` (`WriteTicket` không `#[must_use]` ⇒ thả
    ticket mà không `.wait()` thì kết quả commit/rollback và mọi `StoreError` biến mất, không một
    cảnh báo biên dịch).
    **(Chủ: lượt vá kế tiếp, SAU cụm B.)**
  → 🟡 **ĐÓNG MỘT PHẦN 2026-08-25**, theo
    `spec-epic-3-review-cum-c-dong-thoi-duong-commit-nhap.md`. **C1 · C3 · C5 đã vá**; **C2
    đóng bằng `→ KHÔNG LÀM`**; **C4 (bốn hàm đọc hai tầng qua hai kết nối) TÁCH RIÊNG** thành
    mục nợ có chủ của chính nó (xem `Cụm C4` ngay dưới) — nó đòi một `AD` mới, không phải một
    bản vá tại chỗ. Đọc mục này xong thì đọc CẢ hai mục con, đừng dừng ở câu "đã vá".
    - **C1 (mất cập nhật im lặng ở `TakeTheirs`) — ĐÃ VÁ.** `import_into_tier` nay chạy
      `UPDATE glossary_entry SET translation = ?1 WHERE id = ?2 AND translation IS ?3`, với
      `?3` là `existing_translation` mà `classify()` chụp ở nhịp preview — một phép so LẠC
      QUAN, NULL-an-toàn (`IS`, không `=`). Biến thể lỗi mới `GlossaryError::ImportStaleConflict`
      đi trọn bộ bốn mắt (biến thể · `impl From<…> for IpcError` · khoá `message_keys!` ·
      câu `vi.json`). `changed == 0` nay tách hai nghĩa: hàng biến mất (④, hành vi GIỮ NGUYÊN)
      và giá trị đã đổi (①/③b, lỗi mới). Đối chứng gỡ chỗ nối (bỏ vế `AND translation IS ?3`,
      quay về `UPDATE … WHERE id = ?2` trần): **2 ca đỏ đúng** —
      `take_theirs_is_refused_when_the_translation_changed_under_the_users_feet_between_preview_and_confirm`
      và
      `take_theirs_is_refused_when_a_pending_row_was_confirmed_by_someone_else_between_preview_and_confirm`
      (`glossary_exchange_contract.rs`); khôi phục ⇒ xanh.
    - **C2 (rowid tái dùng trỏ nhầm danh tính hàng) — `→ KHÔNG LÀM 2026-08-25`, ba phép đo bác
      cơ chế mà C2 nêu tên.** Xem §Design Notes của spec Cụm C: (1) `glossary_entry` khai
      `id INTEGER PRIMARY KEY AUTOINCREMENT` (`schema.rs:302`) — AD-3 cấm phát lại một `id` đã
      về hưu, và cơ chế `AUTOINCREMENT` (khác `INTEGER PRIMARY KEY` trần) chặn đúng việc tái
      dùng rowid lớn nhất vừa xoá ở tầng lược đồ; (2) `grep "SET source_term"` trên toàn kho =
      **0 khớp** — ba câu `UPDATE glossary_entry` hiện có, trỏ bằng TÊN HÀM vì số dòng
      rot ngay trong commit này (`confirm_translation` · `update_manual_term` · nhánh
      `TakeTheirs` của `import_into_tier`), chỉ chạm `translation`/`note`/`category`, nên cặp `(id, source_term)` bất biến suốt vòng đời
      một hàng; (3) bước di trú duy nhất (`schema.rs:548-551`) chép `id` NGUYÊN VẸN và nâng
      `sqlite_sequence` theo, không đánh số lại. ⇒ `WHERE id` đủ để trỏ đúng danh tính, và ca
      "hàng biến mất" đã có `row_missing_error` bắt. ⚠️ Ba phép đo này đọc TRẠNG THÁI HÔM NAY —
      story đầu tiên thêm một đường ĐỔI TÊN thuật ngữ (sửa `source_term` của một hàng còn sống)
      làm chúng hết đúng ngay lập tức. **(Chủ: story đầu tiên chạm `UPDATE … SET source_term` —
      đo lại ba mệnh đề trên TRƯỚC khi tin `WHERE id` vẫn đủ.)**
    - **C3 (`ImportDecisionUnknownTerm` chỉ canh ở lớp `wire`) — ĐÃ VÁ.** Luật dời từ
      `commands/glossary.rs:863-873` xuống `import_into_tier` (`core/glossary/store.rs`), kiểm
      TRƯỚC khi mở giao dịch, cùng hình dạng `work.ok_or(...)` đã có sẵn trong hàm. Không giữ
      hai bản: chỗ gọi ở `commands/glossary.rs::glossary_confirm_import` không còn tự kiểm, chỉ
      để lỗi đi xuyên qua. Đối chứng gỡ chỗ nối (xoá khối kiểm khỏi `import_into_tier`, không
      thêm gì thay thế): **4 ca đỏ đúng** — hai ca MỚI gọi thẳng lõi
      (`import_into_tier_rejects_a_decision_pointing_at_a_term_absent_from_the_batch_entirely`,
      `import_into_tier_rejects_a_decision_pointing_at_a_new_row_instead_of_a_conflict`,
      `glossary_exchange_contract.rs`) VÀ hai ca CŨ đi qua lớp `commands`
      (`confirming_with_a_decision_pointing_at_an_unknown_term_fails_and_keeps_the_batch`,
      `confirming_with_a_decision_pointing_at_a_new_row_instead_of_a_conflict_is_rejected`,
      `glossary_import_dialog_contract.rs`) — bằng chứng luật chỉ còn sống ở MỘT chỗ. Khôi phục
      ⇒ cả bốn xanh.
    - **C5 (`WriteTicket` thiếu `#[must_use]`) — ĐÃ VÁ, và §Ask First của nó đã được Ice
      chốt 2026-08-25: NÂNG `unused_must_use` lên `deny`.** `#[must_use]` đặt trên KIỂU
      `WriteTicket<T>` (`core/store/writer.rs`) và trên `ImportScanWriteTicket`
      (`core/glossary/candidate_store.rs`) — không trên hàm sinh ra chúng (`Result` đã tự
      `#[must_use]`). `src-tauri/Cargo.toml` thêm `[lints.rust] unused_must_use = "deny"` —
      ĐÚNG một lint, không nâng `-D warnings` toàn bộ và không thêm lint nào khác, theo phạm
      vi Ice ký. Phép đo cho phép nâng: `RUSTFLAGS="-D warnings" cargo check --locked` → exit
      0, **0 cảnh báo** trong toàn crate 2026-08-25 (đo lại, không suy) — nâng không làm gãy
      build nào đang xanh. Kể từ bản vá này, §I/O Matrix ca ⑧ là một CỔNG COMPILE THẬT: bất
      kỳ chỗ nào trong crate thả một vé bằng một câu lệnh trần đều làm
      `cargo build`/`check`/`test` ĐỎ ngay lập tức (đo bằng một hàm dò tạm
      `self.write_ticket(|_| Ok(())).unwrap();` viết trần: có `#[must_use]` + `[lints.rust]`
      ⇒ `error: unused `WriteTicket` that must be used` — biên dịch THẤT BẠI, không còn chỉ là
      một cảnh báo; gỡ MỘT trong hai vế (`#[must_use]` hoặc `[lints.rust]`) ⇒ trở lại cảnh báo
      hoặc sạch hoàn toàn, không còn lỗi. Hàm dò chỉ tồn tại trong lượt đối chứng, không nằm
      lại trong cây nguồn).
      Một doctest `compile_fail` tại doc-comment của `WriteTicket` (`core/store/writer.rs`)
      dựng lại đúng ca ⑧ TRÊN MỘT KIỂU CÙNG HÌNH DẠNG và ghi rõ vì sao: `WriteTicket` cùng mọi
      hàm sinh ra nó là `pub(crate)` CÓ CHỦ ("không mở sender, connection hay transaction ra
      ngoài `core/store/**`"), còn một doctest luôn biên dịch như MỘT CRATE NGOÀI — đo bằng BA
      thực nghiệm độc lập 2026-08-25: gọi thẳng tên ⇒ `E0425`; nhập qua đường dẫn đủ ⇒ `E0603
      module is private`; một hàm bọc `#[cfg(doctest)]` cũng KHÔNG lọt vào rlib mà doctest
      liên kết (`cfg(doctest)` chỉ áp cho đoạn doctest, không áp cho crate thư viện nó liên
      kết tới) ⇒ vẫn `E0603`. ⇒ **Không doctest nào gọi được `WriteTicket` thật** — mở tầm
      nhìn ra `pub` để một doctest gọi được là ĐỔI một bất biến kiến trúc, việc của một `AD`
      mới do Ice ký, không phải một dòng mã tự quyết. Doctest hiện có vì vậy chứng minh ĐÚNG
      cơ chế Rust (`#[must_use]` + `deny` chặn câu lệnh trần, không chặn `let` rồi rơi khỏi
      phạm vi — khối `ignore` thứ hai minh hoạ đúng giới hạn đó), không phải một ca ràng buộc
      trực tiếp với kiểu thật; ràng buộc với kiểu THẬT nằm ở phép đo hàm-dò-tạm trên đĩa thật
      (đoạn trên), không phải ở doctest.
      Đối chứng gỡ chỗ nối chạy thật, khôi phục sau mỗi lượt: gỡ `#[must_use]` khỏi
      `SameShapeAsWriteTicket` trong khối doctest ⇒ ca `compile_fail` **ĐỎ** ("Test compiled
      successfully, but it's marked `compile_fail`"); khôi phục rồi gỡ dòng
      `#![deny(unused_must_use)]` khỏi cùng khối ⇒ **ĐỎ** cùng lý do; khôi phục ⇒ xanh.
      ⚠️ **Giới hạn CÒN NGUYÊN sau khi nâng, không đổi:** lint chỉ nổ khi giá trị bị thả NGAY
      TẠI một câu lệnh; `let ticket = store.write_ticket(job)?;` rồi để `ticket` rơi khỏi phạm
      vi ở cuối hàm KHÔNG bị bắt — không lint nào trong Rust hôm nay bắt được ca đó.
      🔵 **SỬA 2026-08-25 (muộn hơn cùng ngày) — hai mệnh đề ở trên hết đúng, và lý do đáng
      nhớ hơn bản vá.** Bản trên khai ca ⑧ đã thành *"một CỔNG COMPILE THẬT"* và khai ràng buộc
      với kiểu THẬT *"nằm ở phép đo hàm-dò-tạm"*. Đo lại trên cây nguồn thật, mỗi lượt khôi
      phục ngay: gỡ dòng `unused_must_use = "deny"` khỏi `Cargo.toml` ⇒ `cargo test --locked`
      **703 xanh, 0 đỏ**; gỡ `#[must_use]` khỏi `WriteTicket<T>` ⇒ cũng **703 xanh, 0 đỏ**,
      exit 0. ⇒ **Cả hai vế của bản vá có thể biến mất mà không một dòng đỏ nào** — `deny`
      không có chỗ nào để nổ vì hôm nay 0 chỗ trong kho thả một vé, còn doctest thì canh kiểu
      THẾ THÂN. Một hàm dò KHÔNG COMMIT không canh được gì sau khi nó biến mất; nó là một phép
      đo, không phải một cổng. ⇒ C5 khi ấy **không đạt** luật 🔴 *"gỡ bản vá ra thì ca đó ĐỎ"*.
      🔴 Đây đúng lớp `khoi-phuc-trung-thanh-khong-phai-dung`: đối chứng KẾT QUẢ với ĐIỀU NÓ
      KHAI. **Đã đóng nốt** (Ice chốt cùng ngày, BỔ SUNG chứ không thay lint):
      `tests/config_invariants.rs::the_write_tickets_are_must_use_and_the_lint_that_gives_it_teeth_is_denied`
      — MỘT ca, BA vế (hai `#[must_use]` + dòng `deny`, và phép so BỎ dòng chú thích vì khối
      chú thích ngay trên `[lints.rust]` có nhắc lại chính chuỗi đó). Ba đối chứng gỡ chỗ nối
      đều **ĐỎ**, khôi phục ⇒ xanh. ⚠️ Cổng này đọc VĂN BẢN NGUỒN: nó canh thuộc tính và dòng
      lint CÓ MẶT, nó không chứng minh một vé bị thả sẽ đỏ — vế đó do trình biên dịch giữ và
      chỉ nổ khi có một chỗ thả thật.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: grep 'SET source_term' trên core/glossary/store.rs vẫn 0 khớp — điều kiện mở lại C2 (một đường ĐỔI TÊN thuật ngữ) chưa xảy ra, C1/C3/C5 vẫn đứng vững; spine chưa có AD mới nào sau AD-48 cho C4; còn thiếu: C4 (bốn hàm đọc hai tầng qua hai kết nối SQLite không snapshot chung) vẫn cần một AD mới, chưa được xếp lịch. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — năm nhánh của mục này xử lý riêng, không một dòng mã mới: C1 (`TakeTheirs` optimistic update `WHERE translation IS ?3`), C3 (`ImportDecisionUnknownTerm` ở lớp lõi) và C5 (`unused_must_use = "deny"` + `config_invariants.rs`) đã tự đóng từ lượt vá 2026-08-25, xác nhận lại không cần sửa gì thêm. C2 (một `UPDATE … SET source_term`) KHÔNG LÀM — điều kiện mở lại (đường đổi tên thuật ngữ) chưa xảy ra, cùng quyết định với L6087. C4 (bốn hàm đọc hai tầng qua hai kết nối SQLite không snapshot chung) là bản sao của L7052 — không vá ở Story 11.4 (§Never của spec), chuyển hẳn về đó. **Chủ: Winston.**
- source_spec: none
  summary: **Cụm F — 🔵 SỬA 2026-08-26: đúng mười bốn mục rải rác, không mười bảy** (danh sách
    ngay dưới đây chỉ đếm được 14 vị trí; ba trong 14 đó lại bị chính một lượt đọc lại bằng phép
    đo BÁC — xem `spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md` §Intent. Tám trong mười một
    mục còn lại ĐÃ VÁ, xem →) (`expect` dưới `panic = "abort"`, khoá giữ qua hai
    `SELECT`, px thô ngoài lưới 4px, thiếu `aria-activedescendant`), **cộng ba món e2e/NFR2 rộng
    hơn một story**.
  evidence: Tách khỏi lượt vá 2026-08-25 theo lựa chọn [S]; nguồn `/bmad-review epic 3`.
    Vị trí: `scan.rs:315-319` và `commands/glossary.rs:763-771` (hai `expect(...)` dựa trên bất
    biến KHÔNG được cưỡng chế; `panic = "abort"` toàn dự án ⇒ một lượt refactor sau này giết cả
    tiến trình giữa chừng nhập) · `scan.rs:118-147` + `mod.rs:266-268` (vỏ bọc `scan_candidates`
    kiểu `bool` vẫn `pub` và vẫn re-export, trong khi chính doc-comment của module nói
    `DictionaryProbe` ba trạng thái sinh ra vì kiểu `bool` *"biến layer lỗi thành không có trong
    từ điển"*) · `commands/glossary.rs:1030,1069` (`unwrap_or(&DictLayers::empty())` — đúng khuôn
    mà doc-comment của `commands/project.rs:213-235` gọi là lỗi: gộp "quản lý nhưng rỗng, AD-25,
    bình thường" với "chưa từng quản lý, lỗi `setup()`") · `commands/project.rs:177-209` (hai lượt
    `SELECT source_term` ĐẦY ĐỦ chạy TRONG KHI giữ `work_state.lock()`, ngược thiết kế
    hai-khoá-ngắn mà chính doc-comment của hàm đặt ra) · `core/glossary/surnames.rs:58`
    (`TRADITIONAL_SURNAME_ALIASES` chỉ có **蕭**; 陳 張 劉 楊 黃 không được nới ngưỡng ⇒ luật nới
    theo họ im lặng không áp cho phần lớn văn bản phồn thể) · `candidate_store.rs:51-70` và
    `:202-228` (`insert_candidate` không loại thuật ngữ đã có trong `glossary_entry`, và không
    kiểm lại tầng Global lúc chèn) · `GlossarySettingsOverlay.vue:235,251,266,280` (px thô — `11px`
    không phải bội của lưới 4px — thay vì `calc(var(--space-unit) * N)`; `check-tokens.mjs` chỉ gác
    màu và cỡ chữ nên cổng KHÔNG thấy) · `GlossaryManageOverlay.vue:326-347` (`role="listbox"`
    không có `aria-activedescendant` và các `li` không có `id`; chú thích cạnh đó KHAI là đã đóng
    lỗ hổng *"screen reader biết hàng nào đang chọn"* của Story 3.8 — thiếu
    `aria-activedescendant` thì phần lớn screen reader KHÔNG đọc con trỏ đang chạy, tức lại đúng
    lớp `khoi-phuc-trung-thanh-khong-phai-dung`: đối chứng KẾT QUẢ với ĐIỀU NÓ KHAI).
    ⚠️ **Ba món cuối KHÔNG thuộc cụm này về quy mô** — chúng là hạ tầng, rộng hơn một story vá:
    `GridPanel.vue` đường vẽ dấu (`grep` mọi `e2e/specs/*.mjs` cho
    `glossary-confirmed|glossary-pending|glossaryMarks|glossary-marker` = **RỖNG**, trong khi chính
    commit story 3.4b ghi hai lượt lùi đã lọt và bắt được bằng MẮT chứ không bằng cổng nào) · sáu
    component Glossary chỉ **hai** (QuickAdd, SettingsOverlay) có e2e chạm, còn
    `GlossaryQueueOverlay` (`trapTab`) và `GlossaryConfirmStrip` — hai thứ nặng tương tác nhất —
    không ca nào · NFR2: không một số đo nào cho chi phí VẼ của dấu/dải/overlay mới (thứ duy nhất
    có số thật là bản vá hâm JIEBA của 3.4 — đó là chi phí KHỚP, không phải chi phí VẼ).
    **(Chủ: 🔵 lượt vá cụm F (`spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md`) đã đóng TÁM
    trong mười một mục rải rác — xem →. Chủ: story đầu tiên mở rộng bộ e2e sang Glossary — cho
    ba món e2e/NFR2, cùng chủ với món nợ e2e sẵn có, KHÔNG đụng trong lượt cụm F.)**
  → 🟡 **ĐÓNG MỘT PHẦN 2026-08-26 (spec `spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md`).**
    Của mười bốn vị trí đếm được (không mười bảy — sửa tại chỗ ở trên), **tám** đứng vững và
    đã vá.
    🔵 **ĐƠN VỊ ĐẾM — SỬA 2026-08-26 (vòng rà 1).** Văn bản dưới đây liệt **tám bản vá** (①–⑦,
    ⑤ đứng chung với ⑥ trong đánh số) nhưng chúng phủ **mười một vị trí**, không tám — `8 + 3
    (bị bác) = 11`, không `14`, vì HAI mục gộp nhiều vị trí vào MỘT bản vá: ④ gộp **hai** chỗ
    gọi (`glossary_marks_for_chapter` · `glossary_pending_candidates`), và ⑥ gộp **bốn** khai
    báo px (`gap` · `padding` của `.gs-input` · `padding-left` của `.gs-alert` · `padding` của
    `.gs-save`). Đếm theo VỊ TRÍ (không theo BẢN VÁ): ①=1 + ②=1 + ③=1 + ④=2 + ⑤=1 + ⑥=4 + ⑦=1 =
    **11**, cộng ba vị trí bị bác (a/b/c dưới đây) = **14**, đúng con số mà §Intent của spec đã
    sửa tại chỗ bằng 🔵. Đơn vị ĐẾM trong đoạn liệt kê `①`–`⑦` ngay dưới là BẢN VÁ (tám), không
    phải VỊ TRÍ (mười một) — hai con số khác nhau, cả hai đều đúng, đừng lẫn.
    ① hai điểm panic của `glossary_open_import_preview` (`issues[0]` trần + `.expect(...)`)
    tách thành hàm thuần `first_issue_or_unknown` (`commands/glossary.rs`), rỗng ⇒
    `MessageKey::Unknown`, không panic · ② `expect` của `scan.rs::zh_nested_padding` — bị BÁC
    một phần (xem dưới) nhưng VẪN vá bằng cách viết lại duyệt `freq.iter()`, bỏ hẳn
    `.get(...).expect(...)` · ③ `pub fn scan_candidates` (vỏ `bool`, `scan.rs` + re-export
    `mod.rs`) xoá hẳn — 0 chỗ gọi sản phẩm, adapter `bool → DictionaryProbe` chuyển xuống CỤC BỘ
    ở từng bàn test (`glossary_scan_contract.rs` + `commands/project.rs::tests`); cổng cấu trúc
    mới `glossary_boundary.rs::zero_scan_functions_under_core_glossary_accept_a_bool_dictionary_callback`
    canh nó không sống lại · ④ hai chỗ `unwrap_or(&empty_layers)` ở `commands/glossary.rs`
    (`glossary_marks_for_chapter` · `glossary_pending_candidates`) đổi sang `guarded_dict_layers`
    DÙNG CHUNG với `commands/project.rs` (mở phạm vi `pub(crate)`, thêm tham số `surface` cho
    chẩn đoán đúng bề mặt gọi) · ⑤ năm cặp alias phồn thể `陳/陈 張/张 劉/刘 楊/杨 黃/黄` thêm vào
    `TRADITIONAL_SURNAME_ALIASES` (đo xác nhận, 5/134 cặp) · ⑥ bốn khai báo px thô của
    `GlossarySettingsOverlay.vue` đổi `calc(var(--space-unit) * N)`, giữ NGUYÊN pixel (kể cả
    `11px` — khuôn "nét dẫn" ~~6 chỗ/5 tệp~~ 🔵 **7 chỗ/5 tệp** (SỬA 2026-08-26, vòng rà 2 P5
    — xem ngay dưới), Ice chốt KHÔNG làm tròn 12px 🔵 **SỬA 2026-09-27 (Story 11.4) — hết đúng: `a9464f4` (Story 11.1 lô C) đã đồng bộ CẢ BẢY chỗ về `12px`; xem mục nợ ở cuối mục này.** 🔵 **SỬA 2026-09-27 (rà soát Story 11.4) — hết đúng: Ice ký lại 12px ngày 2026-09-26 (`spec-11-4-glossary-debt.md`, Quyết định 11); nay có cả chữ ký lẫn hệ quả, không phải chỉ hệ quả.**).
    ⚠️ **THÊM 2026-08-26 (vòng rà 1) — khuôn "nét dẫn" còn một `11px` THỨ HAI, chưa được đếm
    vào bảy chỗ vì nó không đứng cạnh `border-left`.** `panels/LookupRecord.vue:311`
    `.lookup-citation` mang `margin: 4px 0 0 11px;` NGAY TRÊN `padding-left: 11px;` (`:312`,
    chỗ ĐÃ đếm) — hai khai báo `11px` liền kề trong CÙNG một rule.
    🔵 **SỬA 2026-08-26 (vòng rà 2, P5) — con số "6 chỗ / 5 tệp" mà đoạn trên (và §Never)
    từng khai là ĐÚNG thì SAI: đo lại tìm ra chỗ THỨ BẢY, `panels/LookupPanel.vue:1154
    .lookup-row` (`padding: 2px 0 2px 11px; border-left: 2px solid transparent;`).** Nó viết
    `padding` DẠNG RÚT GỌN bốn giá trị, nên mọi lượt `grep 'padding-left: 11px'` trước đó
    (cụm F ⑥ LẪN vòng rà 1) đều lọt qua nó — SITE thật là cặp `border-left: 2px` + lề `11px`,
    dù viết `padding-left: 11px` hay shorthand `padding: … 11px`, không phải chuỗi
    `padding-left: 11px` riêng lẻ. Danh sách đúng, bảy chỗ: `GlossarySettingsOverlay.vue:266`
    (nay `calc`) · `ShortcutsOverlay.vue:432` · `ShortcutsOverlay.vue:446` ·
    `AttributionOverlay.vue:333` · `panels/LookupPanel.vue:1059` · `panels/
    LookupPanel.vue:1154` · `panels/LookupRecord.vue:312`. Quyết định `* 2.75` của Ice
    KHÔNG đổi — phép đo mới chỉ củng cố nó (11px vẫn là hằng số dùng chung).
    Một lượt chuyển token SAU này trên `LookupRecord.vue` rất dễ sửa `padding-left` mà bỏ
    quên `margin` — hai khai báo cùng giá trị, cùng rule, một cái có tên trong sổ này, cái
    kia thì không. Không sửa `LookupRecord.vue`/`LookupPanel.vue`/`ShortcutsOverlay.vue`/
    `AttributionOverlay.vue` trong lượt cụm F (§Never: bốn tệp ngoài
    `GlossarySettingsOverlay.vue` "không được chạm một dòng") — ghi ra để lượt vá tương lai
    không bỏ sót chỗ nào trong bảy. · ⑦
    `GlossaryManageOverlay.vue` — `id` ổn định trên mỗi `<li>` + `aria-activedescendant` trên
    `<ul>` trỏ hàng ở `manageCursor`, vắng mặt khi rỗng; chú thích cạnh đó SỬA lại cho khớp thứ
    nó thật sự đóng.
    **Ba mục còn lại của 14 bị BÁC bằng phép đo, mỗi mục để lại dư địa CÓ CHỦ** (§Design Notes
    của spec cụm F, không đóng bằng suy luận):
    (a) *"hai `expect` dựa trên bất biến KHÔNG được cưỡng chế"* — chỉ MỘT đúng
    (`commands/glossary.rs:770`, đã vá ở ①); `scan.rs:319` SAI tiền đề — `freq: &HashMap` là
    mượn bất biến trọn hàm, borrow-checker cưỡng chế nó, 0 đường nổ hôm nay. Dư địa thật: một
    lượt refactor sau đưa `freq` thành `&mut` MỚI mở đường đó — đã vá phòng ngừa ở ② dù tiền đề
    gốc sai, không nợ gì thêm.
    (b) *"`project.rs:177-209` hai `SELECT` ngược thiết kế hai-khoá-ngắn"* — SAI vị trí VÀ sai
    kết luận: chỗ thật là `filter_and_enqueue_current_import_scan` (`:435-467`) gọi
    `store.rs:302-328 resolved_source_terms`, và doc-comment của chính hàm khai đúng thẳng nó
    *"xác nhận work_id, lọc hai tầng và enqueue"* — mã làm ĐÚNG điều nó khai. Dư địa thật: hai
    lượt `SELECT source_term` không `WHERE`/`LIMIT` chạy trong lúc giữ khoá là một câu hỏi CHI
    PHÍ chưa ai đo, không phải một vi phạm kiến trúc. **(Chủ: một lượt đo chi phí quét trên một
    Chương lớn, chưa xếp lịch.)**
    (c) *"`insert_candidate` không loại thuật ngữ đã có, không kiểm lại tầng Global"* — hàm đó
    có 0 chỗ gọi sản phẩm, bị `GLOSSARY_ONLY_SURFACE` khoá, và `glossary_contract.rs:1709-1764`
    đã ghim hành vi này CÓ CHỦ Ý; đường sản phẩm thật (`resolved_source_terms` +
    `filter_import_scan_candidates_by_scope`) ĐÃ lọc cả hai tầng trước khi enqueue. Dư địa thật:
    `store.rs:299-301` tự khai `WHERE NOT EXISTS` trong câu `INSERT` chỉ canh tầng Work, nên còn
    một cửa sổ đua HẸP giữa ảnh chụp và một lượt ghi cho một thuật ngữ vừa được đẩy lên Global.
    Đóng nó cần snapshot chéo hai kho ⇒ nợ **C4 / một `AD` mới**, không phải một lượt vá.
    **(Chủ: một `AD` mới khi C4 được xếp lịch — không phải lượt vá cụm F.)**
    Đối chứng gỡ-chỗ-nối cho cả tám mục đã vá: xem §Completion Notes của
    `spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md` — mỗi bản vá kèm tên ca + số ca đỏ thật
    khi gỡ. Ba món e2e/NFR2 (dòng trên) GIỮ NGUYÊN mở, không đụng trong lượt này (§Never của
    spec cụm F) — cùng chủ với món nợ e2e sẵn có.
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: 8/11 vị trí cụm F đã vá đúng như spec ghi (①-⑦); ba vị trí bị bác (a/b/c) vẫn đứng nguyên với dư địa có chủ; còn thiếu: C4 cần AD mới (spine vẫn dừng ở AD-48); ba món e2e/NFR2 (GridPanel vẽ dấu, GlossaryQueueOverlay/ConfirmStrip, chi phí vẽ NFR2) vẫn chưa có ca nào. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — năm nhánh còn mở của mục này xử lý riêng: ⑥ tự đóng — `a9464f4` (Story 11.1 lô C, cổng lưới 4px `check-tokens.mjs` Kiểm K) đã đồng bộ CẢ BẢY chỗ "nét dẫn" về `12px`; 🔵 sửa tại chỗ ngay trên (câu "Ice chốt KHÔNG làm tròn 12px" đã hết đúng — bẫy trôi tự đóng vì hệ quả, 0 `11px` còn lại trong `src/*.vue`). 🔵 **SỬA 2026-09-27 (rà soát Story 11.4) — hết đúng: câu trên nói "không có chữ ký Ice mới" đã sai — Ice ký lại 12px ngày 2026-09-26 (`spec-11-4-glossary-debt.md`, Quyết định 11); bẫy trôi đóng vì CẢ chữ ký lẫn hệ quả.** (a) KHÔNG LÀM — `scan.rs:319`'s `freq: &HashMap` vẫn được borrow-checker cưỡng chế trọn hàm, chưa có đường nổ; mở lại khi `freq` đổi thành `&mut`. (b) KHÔNG LÀM — chi phí hai lượt `SELECT source_term` giữ khoá `work_state` vẫn chưa đo; **Chủ: Ice**, chưa xếp lịch. (c) là bản sao của L7052/C4 (bốn hàm đọc hai tầng không snapshot chung) — không vá ở Story 11.4, chuyển hẳn về đó, **Chủ: Winston**. Ba món e2e/NFR2 (đường vẽ dấu `GridPanel.vue`, e2e cho `GlossaryQueueOverlay`/`GlossaryConfirmStrip`, chi phí VẼ NFR2) là hạ tầng rộng hơn một story — chuyển cùng L5641/L5657/L6894/L7136. **Chủ: Epic 11.**
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md`
  summary: **`focusInitialTarget()` (`src/GlossaryManageOverlay.vue`) kiểm `list.value !== null`
    trước khi `.focus()`, nhưng KHÔNG phép kiểm hồi quy XÁC ĐỊNH nào canh nhánh đó — ca ⑤d
    nương vào một khoảng hở giữa hai lượt flush của Vue mà mock IPC gần-như-tức-thời của
    vitest tình cờ tái hiện được, không phải một cơ chế được TẠO RA có chủ đích.**
  evidence: Tự bắt bằng `console.log` tại chỗ ở vòng rà 1 (2026-08-26): khi trạng thái JS
    (`manageStatus`/`manageFilteredRows`) đã phản ánh "đã tải xong" nhưng DOM (template ref
    `list`) CHƯA kịp patch, `list.value?.focus()` là một no-op im lặng — bản đầu của hàm
    `return` luôn ở đó, bỏ qua nhánh dự phòng `panel.value?.focus()`, để tiêu điểm rơi ra
    `document.body`. Sửa bằng cách thêm điều kiện `list.value !== null` vào nhánh rẽ. Ca
    ⑤d (`tests/frontend/glossaryManage.test.ts`) đi qua ĐÚNG đường sản phẩm này và xanh sau
    khi sửa — nhưng nó xanh vì mock `listMock`/`lookupMock` resolve gần như tức thời, TÌNH CỜ
    tái hiện đúng khoảng hở flush đã bắt lỗi; nó không CHỦ ĐỘNG ép khoảng hở đó xảy ra (ví dụ
    qua một `Promise` treo tay để buộc trạng thái JS đi trước DOM một nhịp CÓ KIỂM SOÁT). Gỡ
    điều kiện `list.value !== null` khỏi `focusInitialTarget()` mà chạy lại `npx vitest run
    tests/frontend/glossaryManage` hôm nay: chưa đo được nó có đỏ chắc chắn hay không (phụ
    thuộc đúng khoảng hở may rủi kể trên) — đây chính là lý do mục nợ này tồn tại thay vì một
    khẳng định "đã canh".
  **(Chủ: cùng chủ với món e2e Glossary — story đầu tiên mở rộng bộ e2e sang Glossary; hoặc
  một lượt dựng cơ chế kiểm soát thứ tự flush/DOM-patch có chủ đích cho riêng ca này.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: tests/frontend/glossaryManage.test.ts vẫn dựa vào mock IPC gần-tức-thời tình cờ tái hiện khoảng hở flush; không thấy cơ chế Promise treo tay có chủ đích nào được thêm. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ, cùng chủ với mục e2e/NFR2 của L6690: một ca WebKit/WebView2 thật là thứ duy nhất khẳng định được `document.activeElement` sau khi Quản lý Glossary mở — `happy-dom` không tái hiện được khoảng hở flush/DOM-patch có chủ đích. **Chủ: Epic 11.**
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-3-review-cum-a-khuon-bo-sot.md`
  summary: **Ba vỏ mới `(async)` CHƯA được đo trên một cửa sổ thật** — AC của chính story đòi, và
    story này không đóng được nó.
  evidence: §Verification của spec viết: *"Given một Tác phẩm thật mở trên cửa sổ thật
    (`npm run tauri dev`), when nhập một tệp CSV lớn rồi mở bảng chờ ứng viên, then cửa sổ không
    đứng"*, kèm câu *"`cargo test` không dựng được cửa sổ nên không nói gì về vế này"*. Thứ ĐÃ chạy
    là `config_invariants.rs::the_blocking_wires_run_off_the_main_thread` — một phép kiểm **văn bản
    nguồn**: nó khẳng định thuộc tính CÓ MẶT, nó không chạy một phép đo luồng nào.
    ⚠️ **Đối chiếu với tiền lệ ngay cạnh:** vế hộp thoại của Story 3.10b có **cả hai chiều đo được**
    trên cửa sổ thật — chiều ĐỎ (macOS báo *"Not Responding"*) và chiều XANH (bản vá chạy). Ba vỏ
    này mới chỉ có một lập luận cộng một cổng văn bản, tức đúng hạng bằng chứng mà chính story 3.10b
    đã ghi là **không đủ** (*"Hai dấu hiệu gián tiếp không thay được một phép đo"*).
    🔴 Đừng đọc `cargo test` 680 ca xanh thành *"đã hết đứng"*. Chưa một người thật nào bấm nút.
    **(Chủ: Ice — một lượt QA tay, cùng lượt với hai món QA tay còn mở của Story 3.10b.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- source_spec: none
  summary: **C4 — bốn hàm công khai của `core/glossary/store.rs` đọc hai tầng qua HAI kết nối
    SQLite mà không một snapshot chung nào**, nên một thuật ngữ đang giữa chừng `promote_to_global`
    có thể biến mất khỏi CẢ HAI tầng trong một lượt đọc.
  evidence: Tách khỏi lượt vá cụm C ngày 2026-08-25 theo lựa chọn [S] của Ice; nguồn gốc là mục
    thứ tư của cụm C (`deferred-work.md`, mục `Cụm C`), tự nó tách khỏi `/bmad-review epic 3`.
    Vị trí, trỏ bằng TÊN vì số dòng rot ngay trong chính commit ghi nó ra (bắt ở vòng rà
    2026-08-25: bốn số dòng bản đầu đã lệch 38-61 dòng vì lượt vá cụm C chèn thêm mã phía
    trên): `entries_eligible_for_injection` · `resolve_term_for_quick_add` · `list_all_entries`
    · `marks_for_source_text` — cả bốn gọi `load_tier(global)`
    rồi `load_tier(work)` thành hai lượt `Store::read` riêng.
    ⚠️ **Vì sao KHÔNG đi cùng lượt vá cụm C:** đóng nó thật sự là **lật một bất biến đã ký**, không
    phải một bản vá tại chỗ. `resolved_source_terms` (`:299-301`) khai thành lời một quyết định có
    chủ — *"Hai database không có snapshot nguyên tử và hàm này cố ý không `ATTACH`/dựng giao dịch
    chéo"* — nên một snapshot chung đòi `ATTACH` hoặc một giao dịch chéo hai kho, tức một `AD` mới
    trong spine chứ không phải một dòng mã (§Policy của `AGENTS.md`). Còn hình dạng rẻ hơn — chép
    câu khai nhận rủi ro xuống bốn chỗ — đúng là thứ `sua-kieu-thay-vi-nhet-canh-bao` cấm: nó làm
    lỗ hổng hết kêu mà không đóng lỗ hổng.
    🔴 Ba mục còn lại của cụm C (C1 mất cập nhật ở `TakeTheirs`, C2 danh tính rowid, C3
    `ImportDecisionUnknownTerm` ở lớp lõi) và C5 (`WriteTicket` thiếu `#[must_use]`) ĐÃ đi vào lượt
    vá 2026-08-25 — xem `spec-epic-3-review-cum-c-dong-thoi-duong-commit-nhap.md`. Mục này là phần
    CÒN LẠI, đừng đọc lượt vá đó thành "cụm C đã đóng".
    **(Chủ: lượt sửa hạ tầng đồng thời kế tiếp của `commands/glossary.rs` — cùng chủ với mục thu
    hẹp phạm vi `MutexGuard` của mười lăm vỏ; và nếu chọn hình dạng snapshot chung thì dừng ở cửa
    chặn AD và soạn hồ sơ bàn giao cho Winston, đừng tự soạn AD.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: Spine (ARCHITECTURE-SPINE.md) không có AD nào mới sau AD-48; core/glossary/store.rs::entries_eligible_for_injection/resolve_term_for_quick_add/list_all_entries/marks_for_source_text vẫn gọi load_tier hai lượt riêng. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ, không vá ở đây theo đúng §Never của spec: đóng nó thật sự là lật một bất biến đã ký (`resolved_source_terms` cố ý không `ATTACH`/giao dịch chéo hai kho) — cần một `AD` mới của Winston (ATTACH/giao dịch chéo, hay chấp nhận formal race), không phải một dòng mã. Cùng nhánh với L6462 C4 (bản sao). **Chủ: Winston.**
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-3-review-cum-f-muc-rai-rac-bon-tang.md`
  summary: 🔴 **Ca ⑤d chứng minh `.focus()` ĐƯỢC GỌI trên `<ul class="gm-list">`, KHÔNG chứng minh
    `<ul>` thật sự focus ĐƯỢC** — gỡ hẳn `tabindex="-1"` khỏi nó thì cả 37 ca vẫn XANH.
  evidence: **ĐÃ ĐO 2026-08-26 (vòng rà 1, không suy):** xoá đúng dòng `tabindex="-1"` khỏi thẻ
    `<ul>` trong `src/GlossaryManageOverlay.vue`, để nguyên mọi thứ khác ⇒ `npx vitest run
    tests/frontend/glossaryManage` cho **37/37 xanh**, ca ⑤d KHÔNG đỏ. Khôi phục ⇒ vẫn xanh.
    Nguyên nhân: `happy-dom` cho `.focus()` thành công trên MỌI phần tử bất kể `tabindex`, còn
    engine thật thì `.focus()` trên một phần tử không focus được là một **no-op**.
    ⚠️ Hệ quả đúng là lớp *"xanh giả"* trung tâm của dự án: nếu `tabindex="-1"` bị một lượt sửa sau
    gỡ đi, `<ul>` không nhận tiêu điểm trong WebKit/WebView2 ⇒ `aria-activedescendant` quay lại
    nằm trên một phần tử không giữ tiêu điểm ⇒ trình đọc màn hình lại không đọc được con trỏ, đúng
    khuyết tật mà cụm F ⑦ vừa vá — mà bộ vitest vẫn xanh trọn và không cổng nào đỏ.
    🔴 Đây là phép GỠ-CHỖ-NỐI số (6) mà §Verification của spec cụm F đòi; nó **không chạy được ở
    tầng vitest**, nên mục này được ghi nợ thay vì chấm đạt (`AGENTS.md`: *"không đánh dấu đạt bằng
    suy luận"*). Vế `aria-activedescendant` bị gỡ thì ⑤a/⑤b vẫn đỏ đúng — chỉ vế **focus được**
    là chưa ai canh.
    **(Chủ: story đầu tiên mở rộng bộ e2e sang Glossary — cùng chủ với ba món e2e/NFR2 của cụm F;
    một ca WebKit thật khẳng định `document.activeElement` là `<ul>` sau khi bảng Quản lý mở.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src/GlossaryManageOverlay.vue dòng 459 vẫn mang tabindex="-1" trên <ul class="gm-list">; e2e/specs/ vẫn không có tệp nào chạm GlossaryManageOverlay để xác nhận .focus() thật hoạt động trên WebKit/WebView2. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.4.**
  → 2026-09-27 (Story 11.4) — chuyển chủ, cùng chủ với mục e2e/NFR2 của L6690/L6894: gỡ `tabindex="-1"` khỏi `<ul class="gm-list">` không làm ca nào đỏ trên `happy-dom` (đo được 2026-08-26) — chỉ một ca WebKit/WebView2 thật mới canh được vế "focus ĐƯỢC", không chỉ "được GỌI". **Chủ: Epic 11.**

## Deferred from: 4-1-module-ai-co-lap-va-test-cuong-che-ranh-gioi (2026-08-26)

- source_spec: `_bmad-output/implementation-artifacts/4-1-module-ai-co-lap-va-test-cuong-che-ranh-gioi.md`
  summary: **Điểm mù có tên — một `pub use ai::Foo;` thêm vào `core/mod.rs` cho module khác
    viết `crate::core::Foo` mà không đánh vần `ai` một lần nào, và cổng ranh giới sẽ xanh trên
    một AD-13 đã bị phá.**
  evidence: `ai_boundary.rs::core_mod_rs_declares_the_ai_module_bare_with_no_reexport` khoá lại
    hình dạng AN TOÀN hôm nay (`core/mod.rs` khai `pub mod ai;` trần, 0 `pub use ai::`) nhưng tự
    ghi rõ giới hạn ngay trong doc-comment: ca đó chỉ kiểm DÒNG trong `core/mod.rs`, nó không
    chứng minh không ai re-export ở một tệp khác rồi vòng qua. Hai token bare
    (`crate::core::ai`, `super::ai`) cũng không bắt được một đường vòng qua alias re-export
    (gọi `crate::core::SomeType` sau khi `SomeType` đã được `pub use ai::SomeType` ở
    `core/mod.rs`) — đường đó không đánh vần `ai` ở vị trí mã của CHỖ GỌI, nên phép quét
    không thấy nó.
    **(Chủ: Story 4.2 — quyết định có cần một cổng quét "0 `pub use` nào re-export từ `ai::`
    ở bất kỳ đâu trong `src-tauri/src/**`" hay không, một khi `ai/` bắt đầu có kiểu/hàm thật
    để người ta muốn re-export.)**
  → 🟡 **Quyết định 2026-09-16 (Story 4.2): CHƯA CẦN — điều kiện kích hoạt vẫn chưa xảy ra,
    chủ giữ nguyên cho story kế tiếp thật sự chạm nó.** `core/ai/mod.rs` vẫn 0 dòng mã (xem
    mục đóng ở trên) — Story 4.2 không thêm kiểu/hàm nào vào `ai/` để mà có thứ đáng
    re-export, nên tiền đề *"một khi `ai/` bắt đầu có kiểu/hàm thật"* chưa tới. Dựng cổng bây
    giờ là dựng một cơ chế canh một bề mặt chưa tồn tại — đúng lớp mà Story 1.7 §Completion
    Notes #3 cấm. **Chủ chuyển sang câu chuyện chung của Epic 4 — story ĐẦU TIÊN thêm `pub`
    kiểu/hàm vào `core/ai/mod.rs`/`core/ai/**`** (đo tại thời điểm đó xem có `pub use` nào
    re-export hay không trước khi quyết định dựng cổng).
  → 2026-10-06 (Story 4.2 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.
- source_spec: `_bmad-output/implementation-artifacts/4-1-module-ai-co-lap-va-test-cuong-che-ranh-gioi.md`
  summary: **Hai rủi ro mở của Story 4.1 chưa có lực cưỡng chế** — `walk()` chưa từng chạy trên
    một hệ tệp Windows THẬT, và vế thị giác của lượt di trú `.status` sang `ui-md-wrap` chưa ai nhìn.
  evidence: §Completion Notes của story ghi cả hai, nhưng `check-debt-owner` chỉ canh những mục
    có mặt TRONG sổ này — một rủi ro chỉ nằm ở §Completion Notes thì không có gì buộc ai mở lại.
    Vế Windows: ca `the_core_ai_exemption_still_matches_when_the_path_arrives_windows_shaped`
    nghiệm thu phép CHUẨN HOÁ `\` → `/` (và đỏ được — lượt gieo 6), nhưng `walk()` trên hệ tệp
    Windows thật thì chỉ job `windows-2025` của CI chạm tới. Vế thị giác: `.status` đổi giãn dòng
    1,5 → 1,66 ảnh hưởng BA câu trạng thái (AI Translation · Lookup · Grid) và kho không có
    đường nghiệm thu thị giác tự động nào.
    **(Chủ: vế Windows — lượt đọc CI đầu tiên sau khi Ice push, cùng chủ với B7 bảng nghiệm thu
    Windows; vế thị giác — lượt `npm run tauri dev` kế tiếp của Ice.)**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: CI mới nhất (2026-09-23, run 35856147391) xanh cả hai nền tảng, nhưng không có phép đo riêng nào cho walk() trên hệ tệp Windows thật hay vế thị giác .status ngoài suy luận từ CI xanh chung; còn thiếu: Vế thị giác .status (giãn dòng 1,5 → 1,66, ba câu trạng thái) vẫn chưa ai nhìn bằng npm run tauri dev. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.7.**
  → 2026-09-30 (Story 11-7 lô B) — tách đôi, chưa chạm mã: vế Windows `walk()` thành mục riêng ở cuối sổ, **Chủ: B7**; vế thị giác `.status` (đổi giãn dòng sang `ui-md-wrap` đã nằm ở `PanelFrame.vue`) cần một lượt nhìn tay trên bản dựng thật, **Chủ: Epic 11**.

## Deferred from: 5-3-quet-lai-thu-muc (2026-08-27)

- source_spec: `_bmad-output/implementation-artifacts/5-4-bon-trang-thai-vong-doi.md`
  summary: **Mỗi lượt ghi trạng thái vòng đời (đổi trạng thái một Chương, hoặc ghi đè/bỏ ghi
    đè Tác phẩm) kéo theo một lượt `reindex_library` — quét TOÀN BỘ thư mục gốc Library, đọc
    lại `meta.json` của MỌI `.atproj`, kể cả những Tác phẩm không liên quan gì tới lượt ghi
    vừa xảy ra.** Trên một thư viện nhỏ chi phí này không đáng kể; trên một thư viện lớn (khi
    Story 6.18 có đường tạo ra), một cú bấm "Đặt Chương này là Đã xong" sẽ kéo theo cùng chi
    phí I/O với một lượt "Quét lại" thủ công toàn bộ — một bất cân xứng giữa mức độ thao tác
    (một Chương) và chi phí nó gây ra (toàn thư viện).
  evidence: đo 2026-08-27 — `commands::lifecycle::wire::{set_chapter_status,
    set_work_status_override}` gọi `commands::project::wire::reindex_library(app, root)` sau
    MỖI lượt ghi thành công; hàm đó gọi `Indexer::rebuild(root, global)`, và
    `Indexer::rebuild` luôn quét lại `root` bằng `scan_atproj_dirs` — không có đường "chỉ cập
    nhật đúng một hàng `library_work`" (§Always của story 5.2: "một đường ghi duy nhất", cố ý
    không tách một đường ghi tăng dần cho một Tác phẩm — xem doc-comment của
    `Indexer::rebuild`). Đây là phép đánh đổi CÓ CHỦ của Story 5.2, và Story 5.4 chỉ THÊM một
    chỗ gọi vào đúng cơ chế đã có, không phải một quyết định mới của story này.
    **(Chủ: Story 5.6 — lưới Tác phẩm, lọc và sắp xếp — cùng món nợ "đường ĐỌC thuần thay cho
    lượt quét lúc mở Library" ở mục ngay trên: cả hai đòi cùng một quyết định kiến trúc — có
    tách một đường ghi TĂNG DẦN cho `library_work` hay không, và đó là một quyết định kiến
    trúc [AD] mới, không phải một lượt tối ưu tiện tay theo `AGENTS.md::Known pitfalls`.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: reindex_library (src-tauri/src/commands/project/wire.rs:419-438) vẫn gọi indexer.rebuild(root,...) quét TOÀN BỘ thư mục gốc sau mỗi lượt ghi vòng đời; không AD mới nào tách đường ghi tăng dần cho library_work. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — cần một AD mới (tách một đường ghi tăng dần cho `library_work` khỏi bất biến "một đường ghi dẫn xuất duy nhất" của AD-8), không phải việc của 11.6. **Chủ: Winston.**
- source_spec: `_bmad-output/implementation-artifacts/5-4-bon-trang-thai-vong-doi.md`
  summary: **Hai spec e2e đỏ MỘT LẦN rồi không tái tạo được — `editor-confirm-segment` (2 ca)
    và `shortcuts-focus` (1 ca).** Chưa có chẩn đoán, và **không được đọc thành "đã sửa"**.
  evidence: Lượt chạy TRỌN BỘ đầu tiên của kho (Ice chạy 2026-08-28 02:25) đỏ 9 ca ở bốn spec.
    Ba trong bốn đã chẩn đoán và sửa xong, mỗi cái nghiệm thu dưới ĐÚNG điều kiện làm nó đỏ:
    `story-5-3-rescan` (khẳng định con số tuyệt đối trên thư mục gốc dùng chung),
    `shortcuts-capture-mouse` (hồi quy THẬT — Story 5.3 chiếm mất `Mod+Alt+K`),
    `story-5-4-lifecycle` (một khuyết tật sản phẩm cộng hai lỗi bàn đo).
    Hai spec trong bảng này thì KHÁC: cả hai **xanh khi chạy một mình**, xanh ở cặp
    `segment-navigation` → `shortcuts-focus` dựng riêng để tái tạo, và xanh ở lượt chạy trọn
    bộ sau khi sửa (15/15 spec files, 19m44, 2026-08-28). Tức tôi có **bốn lượt xanh và một
    lượt đỏ**, không có bước tái tạo nào — nên chúng là **chập chờn**, và một lượt xanh không
    chứng minh nguyên nhân đã mất.
    ⚠️ Giả thuyết ĐÃ BỊ BÁC bằng đo, ghi ra để người sau không đi lại: *"rò rỉ chế độ qua
    `global.db`"* KHÔNG khớp — `shortcuts-focus` nhận tiêu điểm ở `div|cell cell-tgt editing`,
    một ô lưới đang gõ, mà ô đó chỉ tồn tại khi có Chương đang mở; mỗi spec là một tiến trình
    mới và `OpenWorkState` khởi tạo `None`, nên không đường nào giải thích được ô đó bằng
    trạng thái kế thừa. Dấu vết thật của ca `editor-confirm-segment` là `status` đọc ra
    `draft` thay vì `confirmed` — hình dạng của một lượt ghi CHƯA kịp xuống đĩa, tức nghi vấn
    nghiêng về **thời điểm**, không về logic.
    ⇒ Bước kế tiếp đúng là **thu bằng chứng**, không phải sửa: chạy nhịp đêm vài lượt rồi đếm
    tỷ lệ đỏ; khi đỏ, đọc `.sc-alert`/`status` tại chỗ thay vì đọc lại thông điệp assert.
    Đừng vá bằng `continue-on-error` hay một vòng chạy lại — cả hai biến job thành thứ không
    bao giờ đỏ (`e2e/AGENTS.md`).
    **(Chủ: Ice — cùng chủ với mục "nhịp đêm đỏ hai trên bốn đêm đầu, chết ở CẦU IPC" đã ghi
    từ 2026-08-24: cả hai là câu hỏi về ĐỘ TIN CẬY của bộ e2e, không về một story cụ thể, và
    quyết định "chịu chập chờn tới bao giờ" là quyết định của Ice.)**

## Deferred from: 5-7-danh-sach-chuong-va-mo-chuong-vao-workspace (2026-08-29)

- 🔴 **Bộ e2e KHÔNG kích hoạt được một `<button>` bằng BÀN PHÍM, nên vế *"làm được bằng bàn
  phím"* của mọi AC dạng NFR17 hiện **không có đường nghiệm thu THẬT** — kể cả những vế mà
  spec cũ đã khai là đã đo.**
  evidence: Đo 2026-08-29 trong **một** lượt chạy `story-5-7-open-chapter.e2e.mjs`, cùng phần
    tử, cùng phiên: `element.focus()` qua `browser.execute` rồi `browser.keys(['Enter'])` cho
    `window.__logs` **RỖNG** — không một dòng nào từ handler, tức `@click` chưa từng chạy —
    trong khi `realClick()` ngay sau đó trên **cùng nút** đổi chế độ sang Workspace và nạp
    lưới `2` hàng. Nguyên nhân: WebDriver gửi phím tới phần tử mà **nó** coi là đang có tiêu
    điểm, và một lượt `focus()` không đi qua driver không cập nhật trạng thái ấy.
    ⚠️ **Hệ quả rộng hơn story này:** `story-5-6-library-grid.e2e.mjs` dựng vế AC7 của Story
    5.6 trên đúng idiom đó (`focusViaJs` + `browser.keys`), và spec ấy **ĐỎ** — đo bằng cách
    `git stash` toàn bộ lượt sửa của Story 5.7 rồi chạy riêng nó ở `6b2cb24`: vẫn đỏ, cùng
    thông điệp `type-ahead 'e' không chọn được lựa chọn`. Tức đây **không** là hồi quy của
    5.7, và nó **không** được đọc thành "5.6 đã đo xong bằng bàn phím".
    ⇒ Thứ AC đòi (`Tab` tới nút rồi `Enter`) là hành vi **gốc của HTML/WebKit** trên một
    `<button>` mang `@click` — không một dòng mã sản phẩm nào. Nhưng *"không có mã để hỏng"*
    **không phải** một phép đo, và ghi nó thành đạt là đúng lỗi mà `AGENTS.md` cấm
    (*"Không đánh dấu đạt bằng suy luận"*).
    ⇒ Đường ra cần thử theo thứ tự, **đo từng cái**: ① `browser.action('key')` của WebDriver
    BiDi thay cho `browser.keys` sau một lượt `realClick` để lấy tiêu điểm hệ điều hành thật;
    ② `browser.execute` phát một `KeyboardEvent` **tin cậy được** — không làm được, `isTrusted`
    là thứ JS không dựng ra; ③ chấp nhận rằng bộ e2e chỉ phủ đường CHUỘT và chuyển vế bàn phím
    sang một bàn đo chạy tay có tiêu điểm hệ điều hành thật.
    **(Chủ: Ice — cùng chủ với hai mục "nhịp đêm đỏ, chết ở CẦU IPC" và "hai spec chập chờn":
    cả ba là câu hỏi về ĐỘ TIN CẬY và PHẠM VI của bộ e2e, không về một story cụ thể.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.2.**
  → 2026-09-26 (Story 11.2, Quyết định 7) — không làm spike WebDriver BiDi cho kích hoạt bàn phím. **Chủ: Epic 11** (lượt dùng thật).
- ⚠️ **`story-3-5-review.e2e.mjs` đỏ MỘT LẦN ở lượt chạy trọn bộ rồi xanh khi chạy riêng —
  CHẬP CHỜN, và KHÔNG được đọc thành "đã sửa".**
  evidence: Ca `config persisted 6 rồi 5 điều khiển hai Work mới; command trả trước event`
    đỏ với `Expected: 0 / Received: 1` ở lượt chạy trọn bộ 2026-08-29 (16 xanh / 2 đỏ), trong
    khi **cùng ca đó xanh** ở lượt chạy trọn bộ ngay trước (cùng ngày, cùng cây, trước lượt vá
    Story 5.7) **và** xanh khi chạy riêng spec đó trên cây đã vá.
    Hai phép đo bác giả thuyết "hồi quy của Story 5.7": ① `git diff 6b2cb24 --
    src-tauri/src/commands/project.rs` lọc theo `spawn_import_scan|create_work_from|
    keep_committed|GlossaryImportScan|reindex_library` cho **0 dòng** — đường quét khi nhập
    không bị lượt sửa này chạm; ② lượt chạy riêng xanh.
    ⚠️ Mệnh đề mà ca này khẳng định là một **cuộc đua theo thời gian**, không một bất biến:
    *"lệnh IPC trả về TRƯỚC khi sự kiện quét nền tới"*. Nó đúng khi máy rảnh và sai khi máy
    bận — và lượt đỏ rơi đúng vào một lượt chạy ngay sau nhiều lượt `cargo test`/`wdio` nối
    tiếp trên cùng máy. ⇒ Nghi vấn nghiêng về **tải máy**, nhưng **một lượt xanh không chứng
    minh nguyên nhân đã mất**: chưa có bước tái tạo nào.
    ⇒ Bước kế tiếp đúng là **thu bằng chứng** (đếm tỷ lệ đỏ qua vài nhịp đêm), không phải nới
    ngưỡng hay thêm một lượt chạy lại — cả hai biến ca thành thứ không bao giờ đỏ.
    **(Chủ: Ice — cùng chủ và cùng hạng với hai mục chập chờn đã ghi từ 2026-08-28
    (`editor-confirm-segment`, `shortcuts-focus`) và mục "nhịp đêm đỏ, chết ở CẦU IPC".)**

## Deferred from: 5-8-to-chuc-lai-chuong-sau-khi-nhap (2026-08-29)

- ⚠️ **Bộ e2e KHÔNG đo đường bàn phím của `editor.split_chapter` (`Mod+Shift+Slash`) — lượt
  tách trong `story-5-8-reorganise-chapters.e2e.mjs` đi qua cầu IPC trần.**
  evidence: Cùng gốc và cùng phép đo với mục *"Bộ e2e KHÔNG kích hoạt được một `<button>` bằng
    BÀN PHÍM"* ghi ở §"Deferred from: 5-7…" (đo 2026-08-29): WebDriver gửi phím tới phần tử mà
    **nó** coi là đang có tiêu điểm, và `document.hasFocus()` là `false` suốt phiên. Spec 5.8
    vì thế gọi `split_chapter_at_segment` qua `window.__TAURI_INTERNALS__` — nó đo **hợp đồng
    IPC và hệ quả trên đĩa**, không đo hợp âm. Vị từ *"caret rỗng ⇒ 0 lượt invoke"* có lưới ở
    `tests/frontend/libraryChapters.test.ts`; thứ **không** có lưới ở đâu cả là *"gõ
    `Mod+Shift+Slash` trong Editor thì lệnh bắn"*.
    ⇒ Đây KHÔNG phải một mục thứ hai cần điều tra riêng — nó là cùng một khuyết tật bàn đo,
    ghi ra ở đây để lượt đọc sau không tưởng nhánh tách đã được phủ bằng bàn phím.
    **(Chủ: Ice — cùng chủ với mục gốc ở §"Deferred from: 5-7…".)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.2.**
  → 2026-09-26 (Story 11.2, Quyết định 7) — cùng gốc và cùng chủ với L7502. **Chủ: Epic 11** (lượt dùng thật).

## Deferred from: 5-9-tim-kiem-full-text-xuyen-library — vòng review (2026-08-29)

- ⚠️ **Không có bước chuẩn hoá Unicode (NFC/NFD) trước khi lập chỉ mục hay trước khi tra.**
  evidence: `harvest_work_text` và `Indexer::search` đều đưa chuỗi thô vào FTS5. Với một chỉ mục
    **phân biệt dấu** (AD-27) đó là một cửa rỗng im lặng thật: macOS thường sinh tiếng Việt ở
    dạng NFD (`a` + U+0301) còn Windows/web thường NFC (U+00E1), nên hai chuỗi TRÔNG GIỐNG HỆT
    nhau không khớp nhau và không lỗi nào được ném. Nó còn lệch cả vị từ `short_query`:
    `trimmed.chars().count()` đếm **điểm mã**, nên một từ hai chữ cái dạng NFD đếm ra 4 và lượt
    tìm đi nhầm nhánh.
    ⚠️ **Đây là một lớp có sẵn của kho, không phải do story này sinh ra** — `sense_fts`
    (`remove_diacritics 0`, Epic 1) mang đúng tính chất đó từ trước, và chưa ai đo tỉ lệ NFD
    thật trong dữ liệu người dùng. ⇒ Phải ĐO trước khi sửa: một lượt chuẩn hoá đặt sai chỗ
    (chỉ ở truy vấn mà không ở lúc lập chỉ mục, hoặc ngược lại) làm hỏng đúng thứ nó định sửa.
    **(Chủ: Ice — quyết định áp cho CẢ đường từ điển lẫn đường Library, tức rộng hơn một story.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.3.**
  → 🟡 chuyển chủ 2026-09-26 (Story 11.3) — sibling thứ ba của họ NFC/NFD (L437 ở `core/dict`, L568 ở `core/matching` đã thuộc Story 7.6). Chưa đo được mức độ phổ biến NFD thật trên dữ liệu người dùng (nghi ngờ: nội dung dán từ macOS) — cần đo TRƯỚC khi chọn giữa phương án A (chuẩn hoá cả lập-chỉ-mục lẫn truy vấn) và B (chỉ truy vấn, rẻ hơn nhưng không sửa ca dữ liệu LƯU đã là NFD). Chủ: Winston — một AD dự án cho dạng chính tắc + nơi chuẩn hoá, phối hợp cùng L437/L789/L568.
- ⚠️ **Trần ứng viên của nhánh `trigram` sắp theo `(work_id, chapter_ord, segment_ord)`, không
  theo khả năng khớp — trên một thư viện lớn, ứng viên dương-tính-giả dồn ở các `work_id` đầu
  bảng chữ cái có thể ăn hết trần trước khi hàng của Tác phẩm sau được đọc.**
  evidence: `search_source_text` lấy tới `search_candidate_ceiling(limit)` hàng rồi mới xác minh
    chuỗi con ở Rust. `ORDER BY` là thứ tự KHO, không phải thứ tự liên quan. Đây là biến thể
    XUYÊN TÁC PHẨM của đúng "Bẫy 11" mà `core/dict/query.rs` đã ghi cho đường từ điển. Hôm nay
    **chưa đo được**: không đường nào tạo một thư viện đủ lớn để dựng nhiều hơn `ceiling` ứng
    viên thật (cùng lý do NFR3 chưa nghiệm thu đủ điều kiện).
    ⇒ Đo ở Story 6.18 cùng lượt với p95; nếu có thật thì `truncated` (đã có trên dây từ lượt rà
    này) là chỗ báo ra, không phải một con số 0 im lặng.
    **(Chủ: Story 6.18 — cùng phép đo, cùng điều kiện tiền đề.)**
    → 🔵 **CẬP NHẬT 2026-09-14 (Story 6.18, task 6) — ĐÃ ĐO, khuyết tật XÁC NHẬN THẬT bằng ứng
    viên THẬT (không cần dương tính giả).** Ca mới
    `library_index_contract.rs::true_matches_piling_up_at_an_early_work_id_starve_a_later_work_ids_real_match_before_it_is_ever_read`
    dựng 2.600 hàng khớp THẬT ở một `work_id` sắp TRƯỚC (vượt trần `search_candidate_ceiling(51)
    = 2.550`) cộng một hàng khớp THẬT ở `work_id` sắp SAU, `limit=50` (giá trị sản phẩm thật —
    không một con số nhỏ tiện tay), rồi gọi `Indexer::search` thật: **0** hit nào của work_id sắp
    SAU lọt vào trang đầu, dù nó khớp 100% — hàng đó CHƯA BAO GIỜ được SQL `LIMIT <ceiling>` đọc
    tới, không phải bị `verify_substring` loại. `report.truncated == true` — tín hiệu DUY NHẤT
    người gọi có hôm nay (không có đường tìm theo TỪNG Tác phẩm, đó là món nợ kiến trúc riêng của
    Epic 5). Dương tính giả (nếu có trong dữ liệu thật) chỉ làm trần bị ăn NHANH HƠN — ca này là
    biên dưới trung thực của cùng lỗi, không phải toàn bộ mức độ tệ nhất có thể. **Verdict: khuyết
    tật CÓ THẬT, đo được, không phải suy đoán — sửa (tìm theo work_id, hoặc sắp ứng viên theo khả
    năng khớp thay vì thứ tự kho) là một quyết định kiến trúc mới, Chủ: Ice.**
  → 🔵 **SỬA 2026-09-15** — Story 6.18 **gộp vào Story 10.9** (`correct-course`, `sprint-change-proposal-2026-09-15.md`). **Chủ: Story 10.9.** Mục này CHƯA đóng: dòng đóng theo luật `AGENTS.md` §Debt (`→ ✅` / `→ 🟡` / `→ KHÔNG LÀM`) vẫn chưa có.
  → 🔵 2026-10-20 — đổi hình dạng truy vấn trigram là quyết định kiến trúc, cần ad-brief soạn trước. **Chủ: Winston.**
- ⚠️ **Mỗi thao tác vòng đời/tổ chức Chương nay MỞ `project.db` của MỌI Tác phẩm trong thư
  viện, không chỉ Tác phẩm vừa sửa.**
  evidence: `reindex_after_lifecycle_write` (`commands/lifecycle.rs:225`) và
    `wire::reindex_library` (`commands/project.rs:1933`) gọi `Indexer::rebuild` TOÀN BỘ, và từ
    story này `rebuild` không còn chỉ đọc `meta.json` — nó mở-đọc-đóng một `project.db` cho mỗi
    Tác phẩm. Đo 2026-08-29 (rustc 1.97.1, macOS): thu hoạch **50.000 segment** trong MỘT
    `.atproj` mất **2.180,9 ms**; hình dạng thật (hàng trăm `.atproj`) chưa đo.
    ⚠️ **Vế "sau MỖI lượt sửa segment" thì KHÔNG đúng** — đo lại trước khi tin: `grep -n
    "reindex" src-tauri/src/commands/segment.rs` cho **0** kết quả, nên một lượt flush AD-35
    hay một lượt xác nhận câu KHÔNG kích hoạt `rebuild`. Các chỗ kích hoạt là thao tác RỜI RẠC
    và thưa (đổi trạng thái Chương, bốn thao tác tổ chức Chương của Story 5.8, tạo Tác phẩm,
    khởi động, quét lại tay).
    ⇒ Đường tối ưu hiển nhiên — chỉ thu hoạch lại Tác phẩm có `updated_at` mới — **bị chặn**
    bởi món nợ `updated_at` (chủ Story 5.6), xem mục ngay trên trong cụm trước.
    **(Chủ: Story 6.18 — phép đo trên thư viện thật là điều kiện để biết có phải sửa hay không.)**
    → 🔵 **CẬP NHẬT 2026-09-14 (Story 6.18, task 6) — ĐÃ ĐO trên 50 `.atproj` THẬT (thư viện
    50×100×10 của task 3/4, không một fixture).** Ca mới
    `library_index_contract.rs::rebuild_cost_across_fifty_real_atproj_files_not_just_the_one_atproj_of_the_2026_08_29_measurement`,
    profile `bench-release`: `Indexer::rebuild` toàn bộ 50 `.atproj` (50.000 segment tổng, chia
    1.000 segment/Tác phẩm) mất **1,285 s**, ≈**25,71 ms/`.atproj`**. Đối chứng: mốc 2026-08-29 đo
    MỘT `.atproj` 50.000 segment mất **2.180,9 ms** — tức 50 lượt mở-đọc-đóng `project.db` RIÊNG
    BIỆT (50 × 25,71 ms = 1.285 ms) hôm nay **RẺ HƠN** một lượt harvest 50.000 segment gộp trong
    MỘT `.atproj`. **Verdict: ở quy mô 50 Tác phẩm, chi phí mở/đóng nhiều `project.db` KHÔNG phải
    một vấn đề — không đáng sửa hôm nay.** Câu hỏi "hàng trăm `.atproj`" của mục gốc vẫn còn mở
    (50 chưa phải "hàng trăm"), nhưng xu hướng đo được (chi phí gần TUYẾN TÍNH theo số Tác phẩm,
    không có dấu hiệu chi phí cận biên tăng khi số lượng `.atproj` tăng từ 1 lên 50) không gợi ý
    một khuyết tật đang chờ ở quy mô lớn hơn. Không mở một story sửa mới — giữ nguyên đường hiện
    tại.
  → 🔵 **SỬA 2026-09-15** — Story 6.18 **gộp vào Story 10.9** (`correct-course`, `sprint-change-proposal-2026-09-15.md`). **Chủ: Story 10.9.** Mục này CHƯA đóng: dòng đóng theo luật `AGENTS.md` §Debt (`→ ✅` / `→ 🟡` / `→ KHÔNG LÀM`) vẫn chưa có.
  → 🟡 2026-10-20 (Story 10.9) — vế 50 `.atproj` đã đo (25,71 ms/`.atproj`, gần tuyến tính, `bench-release` 2026-09-14); vế "hàng trăm `.atproj`" chưa đo, đo cùng thư viện 5 000 Chương của nghiệm thu NFR cuối. `lifecycle.rs:317` và `project/wire.rs:472` vẫn gọi `Indexer::rebuild` toàn bộ. **Chủ: Story 10.9.**
  → 🟡 2026-10-21 (Story 10.9) — thư viện của bộ đo 10.9 vẫn là 50 Tác phẩm, nên vế "hàng trăm `.atproj`" chưa đo. **Chủ: Ice.**

## Deferred from: 5-14-do-nfr3-nfr4-nfr5-va-ghi-lai-trang-thai-ba-nguong-tam (2026-09-02)

- 🔴 **NFR5 vượt trần 300 MB khoảng ba lần, và nó vượt NGAY Ở PHA NHÀN RỖI — không phải chỉ khi
  mở Chương.**
  evidence: đo 2026-09-02 tại `a5947e4`, release, 180 mẫu idle hợp lệ (mỗi mẫu = PID app cộng
    WebKit mới sinh; mẫu chỉ có PID app bị từ chối bằng một hàng rào tự kiểm đỏ). phys_footprint
    lớn nhất **894.570.496 byte · 894,570 MB · 853,129 MiB** ở pha Reading fixture full. Con số
    đáng lo hơn nằm ở fixture **frontier**: pha `library`, **chưa mở một Chương nào**, đã
    **305,476 MB** — tức trần bị vượt trước cả thao tác đầu tiên của người dùng. Đối chứng cùng
    lượt: `back_library_keepalive` của fixture full giữ RSS **1.112,900 MB**, nên `<KeepAlive>`
    KHÔNG trả lại bộ nhớ của dãy đọc khi rời Chế độ đọc.
    **(Chủ: Ice — phán định trước Epic 6. Ba đường tách được: nới A8 theo số thật · ảo hoá dãy đọc
    (`ReadingMode.vue:463-527` đang `v-for` phẳng, một nút DOM mỗi segment) · hoặc thả dãy khi
    `<KeepAlive>` deactivate. Số sơ bộ trên fixture tổng hợp, KHÔNG được dùng để sửa ngưỡng —
    Story 6.18 mới đóng Q4.)**
  → 2026-09-24 (phiếu quyết #108) — Ice chọn thả dãy đọc khi KeepAlive deactivate; trần NFR5 quyết ở Story 10.9 trên số đo thật, không nới A8 bây giờ. **Chủ: Story 11.6.**
  → 🟡 cơ chế giải phóng đã vá và có guard — `onDeactivated` gọi `resetReading({ preserveAnchor: true })`, xoá `readingRun`/`readingHasLoaded`, giữ neo vị trí; guard: `tests/frontend/readingState.test.ts`. Số đo NFR5 thật (RSS lúc rảnh/`<KeepAlive>`, bản đóng gói + dân số như lượt đo 2026-09-02) chưa đo lại — chỉ người mới đo được trong ứng dụng thật. **Chủ: Epic 11.**
- 🔴 **NFR4 vượt trần 3 giây, nhưng biên độ giữa các phiên LỚN HƠN khoảng cách còn lại tới trần —
  một phán quyết trên 3 phiên là mỏng.**
  evidence: 9 lần khởi động, 2026-09-02, `a5947e4`, release. cold median **2.581,373 ms** (dưới
    trần) nhưng max **4.364,883 ms** (vượt); warm median 2.054,714 ms, max 4.083,545 ms. Ba phiên
    cho cold lần lượt 4.364,883 · 2.581,373 · 1.889,224 ms — **chênh 2,3 lần**. `environment.txt`
    ghi load average tụt 11,20 → 8,70 trong chính lượt chạy, nên nghi vấn đầu là điều kiện máy chứ
    không phải mã. Cùng hình dạng đã có tên: một lượt đo mang theo cả tải máy, không riêng mã.
    **(Chủ: Story 6.18 — đo lại với máy rảnh và cỡ mẫu đủ để median có nghĩa; đây là điều kiện để
    A7 hiệu chỉnh được, không phải một con số để chốt hôm nay.)**
  → 🔵 **SỬA 2026-09-15** — Story 6.18 **gộp vào Story 10.9** (`correct-course`, `sprint-change-proposal-2026-09-15.md`). **Chủ: Story 10.9.** Mục này CHƯA đóng: dòng đóng theo luật `AGENTS.md` §Debt (`→ ✅` / `→ 🟡` / `→ KHÔNG LÀM`) vẫn chưa có.
  → 🔵 2026-10-20 (rà nợ 10.9) — chưa đổi; thuộc nghiệm thu NFR cuối. **Chủ: Story 10.9.**
  → 🟡 2026-10-21 (Story 10.9) — đo lại 10 phiên trên thư viện thật, `release`, macOS: lạnh trung vị 3.151,7 ms, max 5.770,6 ms; ấm trung vị 3.331,7 ms — VƯỢT; Ice ký (`6-18-ban-do/REPORT.md`). Máy vẫn không nhàn (tải 8,7 → 9,75, một trình duyệt chạy nền); các phiên yên nhất 3.005–3.051 ms chỉ trên ngưỡng 0,2–1,7%. Còn hở: lượt đo trên máy nhàn thật và quyết có tối ưu khởi động không. **Chủ: Ice.**

## Deferred from: retro Epic 5 — lượt sửa AI-2/AI-3 (2026-09-03)

- ⚠️ **AI-5 — 10 spec e2e đỏ 7 đêm liên tiếp, nguyên nhân chưa phân xử.**
  evidence: tách khỏi lượt sửa AI-2/AI-3 vì phạm vi của nó chưa đóng được: bước đầu bắt buộc là
    chạy **trọn 24 spec một lượt** trên máy Ice (~13 phút) để tách "lượt đầy đủ so với lượt lẻ"
    khỏi "runner so với máy Ice" — một spec chạy lẻ đã XANH (F4), nên đó là một lượt điều tra,
    không phải một bản vá. Gộp nó vào cùng spec sẽ kéo dài G1 và làm diff của G1 không đọc được
    một mình.
    **(Chủ: `epic-5-retro-item-54-…` trong `sprint-status.yaml` — owner Dev, status open.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: sprint-status.yaml action item epic-5-retro-item-54 vẫn status in-progress, owner Dev; deferred-work.md không có ghi chú đóng nào cho AI-5. **Chủ: Epic 5.**
- ⚠️ **AI-6 — bàn đo 5.14 chưa khai giới hạn "0 lớp từ điển".**
  evidence: tách vì nó chạm `5-14-ban-do/REPORT.md` + `environment.txt`, không chạm một dòng mã
    sản phẩm nào; không phụ thuộc và không bị phụ thuộc bởi G1.
    **(Chủ: `epic-5-retro-item-55-…` trong `sprint-status.yaml` — owner Dev, status open.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: 5-14-ban-do/REPORT.md và environment.txt không chứa cụm 0 lớp từ điển; action item epic-5-retro-item-55 vẫn status in-progress, owner Dev. **Chủ: Epic 5.**
- ⚠️ **AI-7 — 5 commit Epic 5 không quy nạp được về story nào bằng máy.**
  evidence: tách vì nó là một bảng ánh xạ trong `epic-5-context.md` cộng một dòng quy ước kho;
    độc lập hoàn toàn với đường mã của G1.
    **(Chủ: `epic-5-retro-item-56-…` trong `sprint-status.yaml` — owner Dev, status open.)**
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: epic-5-context.md không chứa bảng ánh xạ 5 commit (95b54e3, 6b2cb24, af47030, a27e58f/ff90e2a); action item epic-5-retro-item-56 vẫn status in-progress, owner Dev. **Chủ: Epic 5.**

## Deferred from: vòng rà spec AI-2/AI-3 (2026-09-03)

- ⚠️ **Hai vùng `role="status"` liền kề trong `LibraryMode.vue` cùng đổi trên một lượt trả kết
  quả tìm kiếm, và chưa ai đo trình đọc màn hình đọc chúng theo thứ tự nào.**
  source_spec: `spec-epic-5-retro-ai-2-ai-3-san-phien-ban-va-be-mat-bo-qua.md`
  evidence: khối trạng thái tám nhánh (`data-library-search-status`) và dòng độ phủ mới
    (`data-library-search-coverage-gap`, `LibraryMode.vue:561`) đều là live region và đều cập
    nhật trong cùng một lượt `runLibrarySearch`. Hai live region cùng bắn có thể chồng tiếng hoặc
    đảo thứ tự. ⚠️ Chưa đo — đây là một mệnh đề về hành vi trong engine THẬT cộng một trình đọc
    màn hình thật, nên nó **không** thuộc vitest (`happy-dom` không phải WebKit) và cũng không
    thuộc một cổng tĩnh; nó thuộc bàn đo chạy tay hoặc e2e.
    **(Chủ: Ice — quyết xem có gộp hai đoạn vào MỘT live region không, và phép đo nào nghiệm thu
    được vế ấy. NFR17 là chỗ luật này sống.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 6-1-mui-tham-do-ba-lua-chon-thu-vien (2026-09-03)

- 🟡 **FR126 (dò bảng mã GBK/Big5) ghim được crate nhưng KHÔNG đo được — `fixtures/encoding/`
  có 0 mẫu thật, và Story 6.1 bị cấm tường minh tự sinh chúng.**
  evidence: `chardetng` 1.0.0 + `encoding_rs` 0.8.35 đã ghim vào `Cargo.toml` (rà NFR15 xong,
    xem `ARCHITECTURE-SPINE.md` §Stack + §Deferred). Bàn đo
    `chardetng_records_the_true_and_guessed_label_of_every_encoding_fixture_or_fails_loudly_on_zero_samples`
    (`src-tauri/tests/webimport_probe.rs`) quét `_bmad-output/implementation-artifacts/6-1-ban-do/
    fixtures/encoding/*.txt`: **0 tệp**. Spec §Never cấm tự sinh fixture bằng cách mã hoá ngược từ
    UTF-8 qua `encoding_rs` rồi bảo `chardetng` đọc lại — đó là một vòng tròn, không chở BOM lẫn
    lộn/tệp trộn mã/dòng meta ASCII đầu tệp mà dữ liệu THẬT mới có. Bàn đo tự phân biệt đúng "chưa
    đo" với "đã đo, tỉ lệ 0%": thoát mã **101** (khác 0) khi thư mục rỗng, không lặng lẽ ghi một
    TSV trống rồi trôi qua như đã đạt.
    **(Chủ: Ice — cấp `.txt` GBK/Big5 thật vào `6-1-ban-do/fixtures/encoding/`, quy ước tên
    `<mô-tả>__<NHÃN>.txt` ghi ở `README.md` của thư mục đó, rồi chạy lại đúng bàn đo trên. Câu hỏi
    CRATE đã đóng — chỉ còn thiếu SỐ ĐO; không ai được suy phán quyết FR126 từ hàng Stack đã ghim.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 6-2-pipeline-nhap-mot-chuoi-thu-tu-co-dinh-dung-chung-moi-nguon (2026-09-04)

- ⚠️ **"Một `.docx` bỏ qua bước giải mã bảng mã" (AD-39 spine `:500`) nghiệm thu ở story này
  BẰNG HÌNH DẠNG, không bằng một `.docx` thật.** `segment_contract.rs::an_already_text_shape_skips_the_transcode_half_of_the_decode_step`
  chứng minh `Step::DecodeEncoding` bỏ qua vế transcode cho `ChapterInput::AlreadyText` — đúng
  hình dạng mà một `.docx` sẽ đến dưới dạng, theo bảng hình dạng AD-39 (spine `:486-491`). Nhưng
  chưa thư viện nào ĐỌC `.docx` thật tồn tại trong kho (`docx-rs` đã ghim cho GHI, Story 5.x; thư
  viện ĐỌC vẫn Deferred — xem `Deferred from: 6-1-mui-tham-do-ba-lua-chon-thu-vien`), nên mệnh đề
  chỉ đúng cho một hình dạng dựng tay, không cho một tệp `.docx` sản phẩm thật đi qua. **Chủ:
  Story 6.12** cho ca `.docx` thật.
  → 🟡 (2026-09-04, Story 6.3). Nhánh "nguồn tự khai" của `Confidence::SelfDeclared`
  (`core/segment/encoding.rs`) đã dựng ĐÚNG cho `ChapterInput::AlreadyText` (khớp hình dạng
  `.docx` SẼ đến dưới, theo bảng hình dạng AD-39) và nghiệm thu được bằng test
  (`segment_contract.rs::preview_of_pasted_text_is_self_declared_with_no_bytes_to_sniff`),
  nhưng vẫn CHƯA có một tệp `.docx` thật đi qua — mệnh đề gốc không đổi. **Chủ: Story 6.12.**
  → 🟡 **ĐÓNG MỘT NỬA 2026-09-09 (Story 6.12).** Vế "một tệp `.docx` đi TRỌN đường sản phẩm"
  ĐÃ ĐÓNG: `core::docx::read_docx` (mới, tự đọc OOXML bằng `zip`+`quick-xml`, Quyết định Ice
  2026-09-09 — không gọi `docx_rs::read_docx`, 140 điểm panic trong `docx-rs/src/reader/`)
  đi qua `import_file` → `PipelineShape::Blob(ChapterInput::AlreadyText)` → `run_pipeline` →
  `create_work`, nghiệm thu bằng `docx_contract.rs::docx_files_enter_the_pipeline_as_already_text_not_raw_bytes`
  VÀ một ca đi trọn tới đĩa (`a_docx_with_an_embedded_image_writes_a_real_file_and_a_null_source_url_asset_row`).
  Vế "do WORD THẬT sinh ra" VẪN HỞ — fixture của `docx_contract.rs` tự sinh bằng `docx-rs`
  (bộ GHI), chứng minh luật đọc CỦA TA đúng với OOXML CỦA TA tự tạo, không chứng minh Word
  thật (đặc biệt VML `<w:pict>` của Word cũ, namespace lạ) sinh ra cùng hình dạng —
  `docx_probe.rs` (bàn đo `#[ignore]`, `_bmad-output/implementation-artifacts/6-12-ban-do/`)
  báo **0 mẫu — chưa đo** đúng khuôn FR126 (`6-1-ban-do/REPORT.md:12`), không một dấu tích.
  **Chủ: Ice** — thả tệp `.docx` Word thật vào `src-tauri/tests/fixtures/docx/` (gitignore)
  rồi chạy lại bàn đo.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- ⚠️ **Tỉ lệ dò đúng của `chardetng` trên GBK/Big5 THẬT — CHƯA có số đo (0 mẫu).** Bàn đo
  `src-tauri/tests/webimport_probe.rs:260` (`chardetng_records_the_true_and_guessed_label_of_every_encoding_fixture_or_fails_loudly_on_zero_samples`)
  vẫn `#[ignore]` và giữ nguyên nhánh đỏ 0-mẫu (§Never spec 6.3: KHÔNG tự sinh fixture
  GBK/Big5 bằng cách mã hoá rồi bảo chính bộ dò đọc lại — đó là một vòng tròn, không phải một
  phép đo). `core/segment/encoding.rs` đã dựng và nghiệm thu ĐẦY ĐỦ luật CỦA TA (ba trạng
  thái tin cậy, thứ tự BOM-trước-đoán, loại UTF-16 khỏi biểu quyết) bằng byte GBK/Big5 DỰNG
  TAY (`encoding_rs::GBK.encode(...)`) — điều đó kiểm được ĐƯỜNG DÂY và LUẬT, không kiểm được
  **`chardetng` đoán đúng bao nhiêu phần trăm trên dữ liệu thật**. Cần Ice cấp fixture GBK/Big5
  thật (tệp `.txt`/`.md` thật, không phải văn bản UTF-8 mã hoá lại) vào
  `src-tauri/tests/fixtures/encoding/` (thư mục CHƯA tồn tại) trước khi bàn đo chạy được.
  **Chủ: Ice.**
  → 🔵 **SỬA 2026-09-15** — đường dẫn ở trên SAI. Bàn đo đọc `_bmad-output/implementation-artifacts/6-1-ban-do/fixtures/encoding/` (`webimport_probe.rs:67-72`, `:262`), không phải `src-tauri/tests/fixtures/encoding/`; chép tệp vào đường cũ thì bàn đo vẫn báo 0 mẫu. Thư mục `fixtures/` bị `.gitignore` của `6-1-ban-do/` loại trừ, nên mẫu chỉ sống trên máy chạy đo. Mục này TRÙNG phép đo với mục ở `:9193` — đóng một thì đóng cả hai. **Chủ: Ice** giữ nguyên.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- ⚠️ **Nhánh "nguồn tự khai" bảng mã qua `charset` của HTTP (`Content-Type` header/`<meta
  charset>`) CHƯA có đường nhập nào để nghiệm thu.** `core::segment::encoding::Confidence::SelfDeclared`
  hôm nay chỉ có hai nguồn: BOM (`sniff_bom`) và `ChapterInput::AlreadyText`. Một phản hồi
  HTTP tự khai `charset` qua header là một nguồn THỨ BA đáng lẽ cũng phải rơi vào
  `SelfDeclared` (nguồn đã nói cho ta biết, không cần đoán) — nhưng `Fetcher` (Story 6.7)
  chưa tồn tại nên không có byte HTTP nào để mà thử. **Chủ: Story 6.7.**
  → 🔵 **SỬA 2026-09-06 (Story 6.7) — `Fetcher` nay TỒN TẠI THẬT, mệnh đề gốc "chưa tồn tại"
  đã HẾT ĐÚNG — nhưng vẫn CHƯA đóng.** `core::webimport::fetcher::fetch` đọc header
  `content-type` (`FetchedPage::content_type`) NHƯNG chỉ dùng nó cho một quyết định NHỊ PHÂN
  ("có phải HTML không", `looks_like_html`) — `charset` bên trong `Content-Type` (ví dụ
  `text/html; charset=GB2312`) KHÔNG được đọc, và Ice chốt 2026-09-06 rằng URL import dùng
  MỘT bảng mã cho cả danh sách, dò từ `chapters.first()` bằng CHÍNH bộ dò `chardetng` sẵn có
  (`core::segment::encoding::detect`) — không một đường `SelfDeclared` nào mới được mở. Nợ
  gốc vẫn đúng nguyên văn, chỉ đổi TIỀN ĐỀ ("Fetcher chưa tồn tại" → "Fetcher tồn tại nhưng
  cố ý không đọc `charset`", quyết định kiến trúc §Design Notes spec 6.7 "Vì sao một bảng mã
  cho cả danh sách"). **Chủ MỚI: chưa có** — không story nào trong `epics.md`/`sprint-status.yaml`
  hôm nay giao nhiệm vụ "đọc `charset` HTTP làm nguồn `SelfDeclared` thứ ba"; đây là một khả
  năng kỹ thuật đã có đủ dữ liệu để làm (byte HTTP giờ có thật) nhưng chưa ai xin làm. Cần
  Ice cấp một story hoặc gộp vào phạm vi Story 6.8 (allowlist domain, cũng chạm `Fetcher`).
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: src-tauri/src/core/webimport/fetcher.rs:451 vẫn cắt bỏ tham số charset khỏi Content-Type trước khi so khớp is_html; Story 6.8 (allowlist domain, đã done) không thêm đường đọc charset nào. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — năng lực mới hiển thị người dùng (một nguồn `SelfDeclared` thứ ba từ `charset` HTTP); Story 6.7/6.8 đã `done` và không nhận phạm vi này. Cần Ice quyết có đáng một story hay gộp vào phạm vi khác. **Chủ: Ice.**

## Deferred from: 6-4-chuan-hoa-xuong-dong-va-khoang-trang — vá vòng rà 1 (2026-09-05)

- ⚠️ **Ghi chú peak-RSS 100 MB (`deferred-work.md`, mục Story 1.15 cũ — "chưa ai đo đỉnh RSS
  thật cho một tệp 100 MB đi hết chuỗi") chưa tính lượt QUÉT MỚI mà bước 4 thêm vào.** Bước 4
  (Story 6.4) thêm ít nhất hai lượt `.replace()` toàn buffer (xem mục ngay trên) cộng một
  lượt dựng lại `Vec<&str>`/`Vec<String>` cho từng dòng/đoạn trong `normalize()` — mỗi lượt
  là một bản sao/cấu trúc dữ liệu tạm thời cỡ cùng độ lớn với Chương đang xử lý. Con số đỉnh
  RSS cũ (nếu có) không phản ánh chi phí này. **Chủ: Story 6.18** — cùng lượt đo lại
  NFR3/NFR4/NFR5, đo luôn đỉnh RSS thật của TOÀN chuỗi bảy bước (không riêng bước 4) trên thư
  viện 5.000 Chương, không suy từ số cũ của Story 1.15.
  → 🔵 **CẬP NHẬT 2026-09-14 (Story 6.18, task 6) — ĐÃ ĐO trên MỘT Chương thật ở trần
  `MAX_IMPORT_BYTES`, profile `dev` (debug, lượt đo đầu).** Ca mới
  `story_6_18_debt_probes.rs::peak_rss_of_the_whole_seven_step_import_chain_on_a_max_import_bytes_chapter`
  (`#[ignore]`, chạy tay): tệp nguồn thật **104.853.588 byte** (~100 MB) trên đĩa →
  `create_work_from_file` (đọc tệp → bảy bước pipeline → ghi SQLite thật) → **990.233 segment**,
  **33,0 s**, đỉnh RSS tiến trình **~1.007,2 MB** (mẫu `ps -o rss=` mỗi 20 ms, ⇒ **~10,07×** kích
  thước nguồn) — số debug, ⚠️ KHÔNG PHẢI con số cuối cùng, §Always đòi `--profile bench-release`.
  → 🔵 **SỬA LẠI 2026-09-14 (audit P3) — đo lại đúng profile.** Lệnh
  `cargo test --profile bench-release --locked --manifest-path src-tauri/Cargo.toml --test
  story_6_18_debt_probes -- --ignored --nocapture peak_rss`, máy MacBookPro16,1/macOS
  15.7.9/16 lõi, commit `7863afbd7ea9a23c3db77b8cf0f1959172eb880e`, 2026-09-14, rustc 1.98.1, load
  average lúc chạy ~4,9: cùng tệp nguồn **104.853.588 byte**, **990.233 segment** (khớp debug),
  **9,153 s** (≈**3,6×** nhanh hơn debug), đỉnh RSS tiến trình **1.002.620 KB (~979,1 MB)** — ⇒
  **~9,79×** kích thước nguồn. **Verdict GIỮ NGUYÊN bậc độ lớn so với debug** (~9,79× release so
  với ~10,07× debug — cùng bậc ~10×, đỉnh RSS TUYỆT ĐỐI hầu như không đổi dù thời gian chạy giảm
  ~3,6×, đúng như dự đoán: cấu trúc dữ liệu peak (~990 nghìn segment cùng sống trong bộ nhớ một
  lúc) không co lại dưới tối ưu hoá tốc độ). Đỉnh RSS ~10× kích thước nguồn ở trần 100 MB (tức
  ~1 GB tại chính giới hạn) là một con số ĐÁNG CHÚ Ý cho A6/A7/A8 (ngân sách bộ nhớ), NAY ĐÃ đo
  trên `bench-release`, không còn cần một lượt đo lại profile nữa. Không tự sửa ở đây; owner của
  một fix (nếu Ice chốt cần): MỚI, CHƯA ĐẶT TÊN ở đây (Decision 4: Ice đặt tên sau khi thấy verdict
  re-đo).
  → 🔵 **SỬA 2026-09-15** — Story 6.18 **gộp vào Story 10.9** (`correct-course`, `sprint-change-proposal-2026-09-15.md`). **Chủ: Story 10.9.** Mục này CHƯA đóng: dòng đóng theo luật `AGENTS.md` §Debt (`→ ✅` / `→ 🟡` / `→ KHÔNG LÀM`) vẫn chưa có.
  → 🟡 2026-10-20 (Story 10.9) — vế con số đã đo: đỉnh RSS ~979 MB (~9,8× nguồn 104 853 588 B, `bench-release` 2026-09-14); có vá hay không là kết luận A8/NFR5 của nghiệm thu NFR cuối. Số 979 MB đo TRƯỚC khi `normalize` gác `contains('\r')` (bỏ hai bản sao toàn buffer với văn bản không có `\r`), chưa đo lại sau bản vá. **Chủ: Story 10.9.**
  → 🟡 2026-10-21 (Story 10.9) — NFR5 đã có kết luận: `phys_footprint` nhàn lớn nhất 700.018.688 byte, Library nhàn 422,8 MB — VƯỢT trần 300 MB (`6-18-ban-do/REPORT.md`). Đỉnh RSS của chuỗi nhập 100 MB chưa đo lại sau bản vá `normalize`; có vá hay không là quyết định sản phẩm. **Chủ: Ice.**

## Deferred from: 6-6-tach-chuong-theo-mau-phan-tach (2026-09-05)

- ⚠️ **Danh sách tầng 4 khai `role="listbox"`/`role="option"` nhưng KHÔNG chọn được bằng
  chuột.** Story 6.10a gắn `role`/`aria-selected`/`aria-activedescendant` lên danh sách tách
  Chương, nhưng con trỏ chỉ dời được bằng `⌥←`/`⌥→` — không handler `@click` nào trên hàng.
  Khuôn ARIA listbox ngầm định mục chọn được bằng trỏ chuột, nên đây là một lời khai vai trò
  mà bề mặt không thực hiện. Bất tiện rõ nhất khi kết hợp "sắp theo độ dài": người dùng nhìn
  thấy ngay Chương ngắn bất thường nhưng vẫn phải bấm mũi tên nhiều lần mới tới được nó.
  ⚠️ Không phải một hồi quy — trước story này không có con trỏ nào để mà chọn. **Chủ: Story
  6.10** — story đó dựng bộ lọc "cần xem" trên CÙNG tầng 4 và sẽ chạm chính danh sách này;
  thêm một đường chọn bằng chuột ở đây trước khi biết bộ lọc sắp xếp lại hàng ra sao là dựng
  một bề mặt sắp bị sửa.
  ⚠️ **VẪN MỞ 2026-09-08 (Story 6.10) — đo ra một xung đột kiến trúc, không phải một chỗ chưa
  làm.** `check-commands.mjs` Kiểm A (AD-34 §1): "mọi `@click`/`v-on:click` trong `src/**/*.vue`
  là ĐÚNG MỘT lời gọi `dispatch('<id trần, không tham số>')`" — cưỡng chế TOÀN CÂY, không có
  lối miễn trừ theo tệp. `dispatch(id: CommandId): void` không nhận tham số (`src/commands/index.ts`).
  Chọn MỘT hàng cụ thể trong `chapterEntriesRendered` (đã sắp/lọc, `ord` không còn trùng chỉ số
  mảng) đòi truyền `ord` — không có đường `@click` nào diễn đạt được lời gọi có tham số đó mà
  không phá Kiểm A. Đã cân nhắc và LOẠI: ① `@mousedown`/`@dblclick` né được phép quét (Kiểm A
  chỉ canh `@click`) nhưng chỉ né được CHỮ, không né được Ý của AD-34 ("handler chuột chỉ được
  đi qua dispatch registry") — một đường lách chữ không phải một lượt đóng nợ; ② một command
  MỚI cho MỖI `ord` là vô hạn command, không khả thi. **Chủ: Ice** — cần MỘT trong hai: nới
  Kiểm A cho một hình dạng `@click` tham số hoá CÓ TÊN (một quyết định kiến trúc, không phải
  một dòng dev tự nới cổng), hoặc một cơ chế "cell click" khác AD-34 chưa lường trước. Cho tới
  lúc đó, chọn Chương vẫn CHỈ đi qua bàn phím (`⌥←`/`⌥→`).
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: ràng buộc `dispatch()` không tham số của AD-34. **Chủ: Winston.**
- ⚠️ **Mỗi lượt dời con trỏ sao chép byte của N Chương HAI LẦN, ngoài chi phí `run_pipeline`
  O(N) đã ghi.** `chapters_shape_for_view` clone `raw` của mọi mục OK mỗi lượt gọi, rồi
  `chapter_detail_for_index` `shape.clone()` thêm một lần nữa trước khi đưa vào
  `cleanup_and_chapters_preview_for`. Mục nợ O(N) cạnh đây chỉ nói tới chi phí chạy lại
  pipeline, không nói tới phép nhân đôi việc sao chép này. ⚠️ **Chưa ai đo bằng số** — với 50
  link mỗi mục vài trăm KB thì đây là hàng chục MB mỗi lần bấm `⌥→`, nhưng đó là số học chứ
  chưa phải một phép đo, và bàn đo 2000 Chương hiện có dùng Chương tổng hợp ~70 byte nên nó
  KHÔNG chạm tới được chuyện này. **Chủ: Story 6.10** — cùng chủ với mục "chưa có phép đo hiệu
  năng nào trên đường xem trước URL"; đo một lượt cho cả hai thay vì hai lượt rời.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: commands/project/mod.rs:4850-4852 chapters_shape_for_view vẫn it.raw.clone() mỗi mục; mod.rs:3719 chapter_detail_for_index gọi thêm shape.clone() một lần nữa trước khi đưa vào cleanup_and_chapters_preview_for. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — thuộc phạm vi đo NFR cuối cùng của Story 10.9 (nghiệm thu ngưỡng phi chức năng thật): cần Chương cỡ thật để đo phí sao chép kép, fixture 2000-Chương hiện có chỉ ~70 byte/Chương nên không chạm được. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — Ice chọn không vá ở lượt này; vị trí hiện tại `mod.rs:2460`. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo đường xem trước URL; phí sao chép kép chưa có số. **Chủ: Ice.**

## Deferred from: spec-6-6-tach-chuong-theo-mau-phan-tach — vòng rà đối kháng 3 (2026-09-06)

- ⚠️ **Không có TRẦN nào cho số Chương một mẫu sinh ra, ở bất kỳ tầng nào.** Đo 2026-09-06:
  `grep` tìm hằng số giới hạn trong `core/segment/pipeline.rs`, `core/segment/chapterpattern.rs`
  và `commands/project.rs` cho **0 kết quả**. Một mẫu rộng (một ký tự thường gặp, hoặc một
  regex khớp gần như mọi vị trí) sinh N Chương tỉ lệ với độ dài tài liệu, và **toàn bộ** N hàng
  `ChapterSplitPreviewEntryWire` đi qua IPC ở **mỗi** lượt `@change` của ô mẫu — trên đường năm
  ứng viên FR126 thì nhân thêm năm lần. Số đo hiện có dừng ở 2.000 Chương (~242-286 ms cho năm
  ứng viên); chưa ai đo hình dạng bệnh lý. ⚠️ Đặt một trần là một con số phải ĐO, không phải
  một hằng số chọn bừa — Ice đã cấm hằng số phù thuỷ 2026-09-05, nên lượt đóng mục này phải mang
  theo một phép đo thật trên nguồn bệnh lý, hoặc một cơ chế không cần hằng số (ví dụ cắt danh
  sách gửi lên dây mà vẫn khai số tổng đúng). **Chủ: Story 6.10** — story đầu tiên đưa màn xem
  trước lên quy mô hàng chục/hàng nghìn Chương, tức story đầu tiên mà con số này thôi là giả thuyết.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: grep hằng số MAX/limit/cap liên quan số Chương trong core/segment/pipeline.rs, core/segment/chapterpattern.rs và commands/project/mod.rs cho 0 kết quả — vẫn không có trần nào. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — cùng phạm vi đo NFR với mục "sao chép kép mỗi lượt dời con trỏ": cần đo trên một nguồn bệnh lý thật (mẫu khớp gần mọi vị trí) trước khi chọn một trần số Chương, đúng luật "không hằng số phù thuỷ" của Ice. **Chủ: Story 10.9.**
  → 🔵 2026-10-20 (rà nợ 10.9) — chưa đổi; thuộc nghiệm thu NFR cuối. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo màn xem trước tách Chương trên nguồn bệnh lý; trần số Chương chưa có số để đặt. **Chủ: Ice.**

## Deferred from: 6-8-allowlist-mang-hai-tang-va-nhat-ky-domain (2026-09-07)

- ⚠️ **AC "không tải lại ảnh đã có" (AD-41 spine `:536`) KHÔNG dựng được ở story này.** Story
  6.8 dựng allowlist hai tầng + nhật ký domain, nhưng **0** bảng ảnh, **0** cột `source_url`
  tồn tại trong lược đồ 19 — không có gì để mà so sánh "đã có" với. Bản thân việc TẢI ảnh
  (`ResourceKind::Image`) cũng **0** chỗ gọi sản phẩm hôm nay (§Never spec 6.8) — chỉ
  `Allowlist::decide`/`fetcher.rs` phủ được bằng test. **Chủ: Story 6.11** — story sở hữu
  `ASSET`/`source_url`, tức nơi "ảnh này đã có chưa" lần đầu có một cột để hỏi.
  ✅ **ĐÃ ĐÓNG 2026-09-08 (Story 6.11).** Bảng `asset` (bước 20 `PROJECT_MIGRATIONS`) mang cột
  `source_url`; `prepare_chapter_images` (`commands/project.rs`) cache MỘT lần theo URL tuyệt
  đối TRONG CHÍNH lượt nhập — hai chỗ dùng cùng ảnh (hai Chương khác nhau tham chiếu cùng
  `source_url`) chỉ tải **một** lần, dùng lại **một** tệp cho cả hai hàng `asset` (đối chứng:
  `asset_contract.rs::the_same_image_url_across_two_chapters_is_fetched_exactly_once_and_shares_one_file`).
  ⚠️ **Phạm vi đóng chỉ trong MỘT lượt `create_work`** — "cùng Tác phẩm" ở đây luôn đúng vì
  `project.db` vừa tạo còn trống; so `source_url` với các hàng `asset` đã có từ TRƯỚC (ví dụ
  một lượt nhập thêm Chương vào một Tác phẩm đang mở) chưa có đường sản phẩm nào (Epic 6 hôm
  nay chỉ tạo Tác phẩm mới từ URL, không "nhập thêm Chương" — nợ đó ở chỗ khác nếu/khi story
  đó ra đời).
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Vế trong-một-lượt-create_work đã đóng thật (asset_contract.rs, cột source_url). commands/project/mod.rs:1415 cache dedup vẫn là HashMap cục bộ MỘT lời gọi, không truy vấn hàng asset cũ trong DB; còn thiếu: So source_url với các hàng asset đã có TỪ TRƯỚC (vd thêm Chương vào Tác phẩm đang mở) chưa có đường sản phẩm nào; spec-6-7b dựng đúng kịch bản này nhưng không nói tới dedup ảnh. **Chủ: 6.7b.**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: Story 6.7b có spec riêng (spec-6-7b-them-chuong-vao-tac-pham-co-san.md), status review; commands/project/mod.rs:1415 cache dedup vẫn là HashMap cục bộ một lời gọi, chưa truy vấn hàng asset cũ trong DB; còn thiếu: So source_url với hàng asset đã có TỪ TRƯỚC khi thêm Chương vào Tác phẩm đang mở vẫn chưa có đường sản phẩm. **Chủ: Story 6.7b.**
  → 2026-10-05 (retro Epic 7) — 6-7b đã done, vế cache khử trùng ảnh xuyên lượt gọi (truy vấn bảng `asset` thay HashMap cục bộ) chưa có chủ sống. Chủ: Epic 8.
  → 2026-10-07 (incept Epic 8, Ice duyệt) — khử trùng ảnh là đường nhập, ngoài ranh giới Epic 8. Chủ: Epic 6.
- ⚠️ **Hàng tầng `AI` trong bảng nhật ký domain (mockup `web-import.html:439-443`) không
  dựng.** `core/ai/mod.rs` hôm nay **10 dòng, 0 dòng mã** — điểm ra mạng thứ NHẤT của AD-15
  (`TranslationProvider`) chưa tồn tại, nên chưa có gì để mà ghi vào CÙNG nhật ký này. Mockup
  vẽ hàng đó là vẽ TRƯỚC (§Never spec 6.8). Domain log của Story 6.8 chỉ ghi lời gọi qua
  `Fetcher` (điểm ra mạng thứ BA) — khi Epic 4 dựng `TranslationProvider` thật, câu hỏi "nó
  có ghi vào CÙNG nhật ký này hay một nhật ký riêng" là một quyết định CHƯA CÓ AI CHỌN (không
  chỉ một chỗ thiếu mã — bảng thiết kế `DomainLogEntry`/`ResourceKind` hôm nay không có chỗ
  cho một điểm ra mạng không đi qua `Allowlist` hai tầng, vì AI không có khái niệm "tầng 1/
  tầng 2" nào cả). **Chủ: Epic 4.**

## Deferred from: 6-10-bo-loc-can-xem (2026-09-08)

- ⚠️ **Danh sách tầng 4 (tách Chương) vẫn KHÔNG chọn được bằng chuột — nợ 6.10a CHƯA đóng được
  vì một xung đột kiến trúc, không phải vì chưa làm tới.** Xem chi tiết đầy đủ tại chỗ mục nợ
  gốc (`deferred-work.md`, mục *"Danh sách tầng 4 khai `role='listbox'`/`role='option'` nhưng
  KHÔNG chọn được bằng chuột"*, Story 6.10a) — tóm tắt: `check-commands.mjs` Kiểm A (AD-34 §1)
  cấm MỌI `@click` không phải `dispatch('<id trần>')` trên TOÀN `src/**/*.vue`, và `dispatch()`
  không nhận tham số — chọn một hàng cụ thể (`ord`) không diễn đạt được qua nó. Story 6.10 ĐÃ
  dựng đủ dữ liệu (`needs_review`/`ord` trên mỗi hàng) và một hàm state hoàn chỉnh
  (`selectImportPreviewChapter`, xoá lại vì không có đường `@click` hợp lệ để gọi nó) — phần
  còn thiếu là một quyết định kiến trúc của Ice, không phải một dòng dev. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: ràng buộc `dispatch()` không tham số của AD-34. **Chủ: Winston.**

## Deferred from: spec-6-10-bo-loc-can-xem — vòng rà đối kháng bước 4 (2026-09-08)

- ⚠️ **Bật bộ lọc ép hiện TRỌN danh sách, không ảo hoá — chưa ai đo ở quy mô nghìn Chương.**
  `chaptersShowAll` trả `true` ngay khi bộ lọc bật, không xét số hàng CÒN LẠI sau lọc. Đây là
  một đánh đổi CÓ CHỦ Ý của story (§Design Notes spec 6.10: bỏ co gọn để ca `aria-activedescendant`
  trỏ vào hàng đã bị lọc khỏi DOM không tồn tại được), và nó lặp đúng hình dạng mà cờ
  sắp-theo-độ-dài đã có từ Story 6.6 — tức KHÔNG phải một hồi quy. Nhưng ở một lượt nhập nghìn
  Chương mà phần lớn bị gắn cờ, danh sách có thể phình ra hàng nghìn `<li>`.
  ⚠️ Chưa có phép đo nào, và trần số Chương một mẫu phân tách sinh ra cũng đang là một món nợ mở
  riêng. **Chủ: Story 6.18** — cùng lý do mục trên: nó là câu hỏi về quy mô thật, phải đo trên
  thư viện thật chứ không trên fixture tổng hợp.
  → 🔵 **CẬP NHẬT 2026-09-14 (Story 6.18, task 6) — ĐÃ ĐO nửa "không ảo hoá", nửa "release app
  thật" VẪN MỞ.** Ca mới `tests/frontend/importPreviewChapters.test.ts` (describe "chaptersShowAll
  ở quy mô 1.000 Chương"): 1.000 Chương đều `needs_review`, lọc bật ⇒ `chaptersShowAll = true` ⇒
  DOM giữ ĐỦ **1.000** hàng `<li>` (xác nhận: không ảo hoá, đúng như thiết kế CÓ CHỦ của spec
  6.10), 0 `⋯`. Thời gian mount+`$nextTick` (`happy-dom`) = **390,3 ms**. ⚠️ **Đây KHÔNG phải số đo
  "release app thật" mà Code Map đòi** — `happy-dom` là một mô phỏng DOM trong Node, không phải
  WKWebView (chính `vitest.config.ts` ghi rõ giới hạn này) — 390,3 ms là bằng chứng phía JS/Vue
  (dựng cây ảo + patch DOM), không đo layout/paint/reflow của engine thật. **Verdict: nửa "row
  count không ảo hoá ở quy mô nghìn Chương" ĐÃ XÁC NHẬN THẬT** (1.000 `<li>` thật trên DOM, đúng
  mối lo mục gốc nêu); **nửa "render time trên WKWebView thật" vẫn cần Story 6.18 task 7** (release
  app) hoặc một bàn đo e2e riêng. 390,3 ms phía happy-dom là tín hiệu SƠ BỘ đáng lo (không phải số
  cuối cùng) cho một cơ chế ảo hoá/giới hạn số hàng — fix, nếu Ice chốt cần, là việc của một story
  MỚI.
  → 🔵 **SỬA 2026-09-15** — Story 6.18 **gộp vào Story 10.9** (`correct-course`, `sprint-change-proposal-2026-09-15.md`). **Chủ: Story 10.9.** Mục này CHƯA đóng: dòng đóng theo luật `AGENTS.md` §Debt (`→ ✅` / `→ 🟡` / `→ KHÔNG LÀM`) vẫn chưa có.
  → 🔵 2026-10-20 (rà nợ 10.9) — vị trí hiện tại `ImportPreviewOverlay.vue:375-381`, chưa đổi. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo màn xem trước nhập; nửa "render trên WKWebView thật" chưa có số. **Chủ: Ice.**

## Deferred from: 6-11-anh-tai-ve-atproj-neo-vi-tri-va-url-goc (2026-09-08)

- ⚠️ **`image/svg+xml` bị loại VĨNH VIỄN — một quyết định kiến trúc (§Never spec 6.11, AD-16),
  không một chỗ tạm bợ chờ vá.** Ghi lại rõ để người sau không đọc nhầm đây là một việc "còn
  thiếu": SVG là đánh dấu (có thể mang `<script>`), nhận nó làm "ảnh" mở lại đúng bề mặt mà
  AD-16 tồn tại để bịt (nội dung ngoài không bao giờ render thành HTML/markup). Muốn hiển thị
  ảnh SVG một cách an toàn đòi một bước SANITIZE (bóc `<script>`/`on*=`/`javascript:` khỏi
  XML) mà kho này chưa có, và đó là một quyết định kiến trúc MỚI (một `AD` mới), không phải
  một dòng mã nới `RASTER_IMAGE_MIMES`. **Chủ: Ice** — chỉ mở lại nếu có yêu cầu thật (trang
  nguồn dùng SVG làm ảnh minh hoạ chính, không phải icon/logo trang trí).
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: mở lại SVG đòi AD mới thay AD-16. **Chủ: Winston.**
- ⚠️ **Hàng ma trận *"ghi tệp trượt giữa chừng ⇒ lượt nhập trượt sạch, thư mục `.atproj` bị
  dọn"* CHỈ được nghiệm thu trên Unix.** `asset_contract.rs::a_disk_write_failure_mid_asset_write_fails_the_whole_import_and_removes_the_atproj_folder`
  mang `#[cfg(unix)]`, và lý do tại chỗ (`asset_contract.rs:452-454`) là một ràng buộc THẬT của
  hệ điều hành chứ không phải một lối tắt: thuộc tính *chỉ đọc* của Windows trên một **thư mục**
  không chặn việc tạo tệp mới bên trong, nên kỹ thuật gây lỗi này không dịch sang đó được.
  ⇒ Trên Windows, mệnh đề *"thư mục bị dọn"* và đường `MessageKey::AssetWriteFailed` hôm nay
  **chưa chạy lần nào** — `cargo test` ở nửa Windows của CI biên dịch ca này ra khỏi cây. Đây
  đúng lớp mà action item **A5 của retro Epic 1** đã gọi tên (*"nửa Windows không có đường
  nghiệm thu tại chỗ"*), thu hẹp vào một đường **huỷ trọn lượt nhập** — tức chỗ mà một khác
  biệt hành vi để lại một thư mục `.atproj` nửa vời trên đĩa người dùng. **Chủ: Ice** — cần
  chọn một trong hai, cả hai đều là quyết định về hạ tầng đo chứ không phải một dòng dev:
  ① tìm một cơ chế gây lỗi ghi tất định trên Windows (ACL `DENY` qua `icacls`, hoặc một đường
  dẫn vượt `MAX_PATH`) và bỏ `#[cfg(unix)]`; ② giữ nguyên và ghi vào `AGENTS.md` rằng đường
  huỷ này chỉ tin được ở nửa Unix, để người sau không đọc một lượt CI Windows xanh thành
  *"đã được canh"*.
  🔴 **CẬP NHẬT 2026-09-09 (vòng rà đối kháng 2, mục P0) — cùng lớp, một ca THỨ HAI, và một
  P0 đã đóng.** `asset_contract.rs::a_later_image_write_failure_does_not_erase_the_domain_log_entry_of_an_earlier_successful_image`
  (B1, khoá "nhật ký domain sống sót qua một lượt ghi tệp trượt") dùng ĐÚNG cùng kỹ thuật
  `std::os::unix::fs::PermissionsExt`/`from_mode` nhưng bản đầu QUÊN `#[cfg(unix)]` — không
  chỉ "chưa chạy trên Windows" như ca kia, mà LÀM TOÀN BỘ BINARY `asset_contract` KHÔNG BIÊN
  DỊCH ĐƯỢC trên `windows-2025` (lỗi biên dịch, không phải lỗi test), tức **0/16 ca của cả tệp**
  từng chạy ở nửa Windows của CI cho tới khi được vá (đã vá: `#[cfg(unix)]` thêm vào
  `asset_contract.rs`, cùng ngày). Ca này giờ **cũng chỉ nghiệm thu trên Unix**, đúng lý do hệt
  ca kia (quyền thư mục kiểu Unix) — cùng hai lựa chọn ①/② ở trên áp dụng cho CẢ HAI ca, không
  chỉ ca đầu.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.6.**
  → 2026-09-29 (rà sổ nợ, Story 11.6) — kiểm Windows-only theo AGENTS.md ("Windows-only checks go to B7"); không có cơ chế Windows xác định để dựng lượt ghi-lỗi-giữa-chừng hôm nay. Chủ: B7.

## Deferred from: spec-6-11-anh-tai-ve-atproj-neo-vi-tri-va-url-goc — vòng rà đối kháng bước 4 (2026-09-08)

- source_spec: `spec-6-11-anh-tai-ve-atproj-neo-vi-tri-va-url-goc.md`
  summary: Không kiểm được biên dịch cho target Windows trên máy Ice — hai lượt thử đều trượt vì
  hạ tầng, nên nửa Windows hôm nay CHỈ nghiệm thu được bằng cách đọc CI.
  evidence: Đo 2026-09-09. `rustup target list --installed` liệt `x86_64-pc-windows-msvc`, và
  sysroot có thật (`~/.rustup/toolchains/stable-x86_64-apple-darwin/lib/rustlib/x86_64-pc-windows-msvc/lib`,
  45 tệp, có `libcore-cf5ef8f9edb2b6bd.rlib`). Nhưng `rustup run stable cargo check --locked
  --tests --target x86_64-pc-windows-msvc` trượt với `error[E0463]: can't find crate for core`
  ở `windows-link`/`cfg-if`/`memchr` — target std lệch bản so với toolchain. 🔴 Đây là LỖI HẠ
  TẦNG, không phải một phép kiểm đỏ; không được đọc nó thành "mã hỏng trên Windows".
  ⚠️ Hệ quả đo được ngay trong story này: ca `a_later_image_write_failure_...` thiếu `#[cfg(unix)]`
  làm TOÀN BỘ binary `asset_contract` không biên dịch được trên `windows-2025` — tức 0/16 ca hợp
  đồng mới KHÔNG chạy ở nửa Windows — và **không một lượt nào** trong 11 cổng · 950 ca vitest ·
  1.3xx ca cargo của phiên này thấy được nó. Chỉ vòng rà đối kháng bắt được, bằng cách đọc mã.
  **Chủ: Ice** — đây là action item **A5 của retro Epic 1** ("nửa Windows không có đường nghiệm
  thu tại chỗ") có thêm một phép đo cụ thể: sửa cài đặt target để `cargo check --target
  x86_64-pc-windows-msvc` chạy được, hoặc ghi vào `AGENTS.md` rằng lượt đọc CI là BẮT BUỘC chứ
  không phải một lời khuyên.

## Deferred from: 6-13-alt-text-va-caption-la-hai-segment-mang-truong-vai (2026-09-09)

- source_spec: `spec-6-14-hien-thi-anh-dung-vi-tri.md`
  summary: Đối chứng đỏ ② của spec 6.14 — *"gỡ lượt cấp scope động ⇒ `<img>` phải trượt với
  `asset protocol not configured to allow the path`"* — **CHƯA CHẠY**.
  evidence: "§Verification spec 6.14 ghi đúng rằng đây là một mệnh đề FRAMEWORK CƯỠNG CHẾ,
  không nghiệm thu được bằng vitest (`happy-dom` không có asset protocol) cũng không bằng
  `cargo test` (hàng rào sống ở webview, không ở Rust). Nó đòi dựng ứng dụng thật rồi quan sát
  — phiên này không chạy được bản dựng có giao diện. Cái ĐÃ đo được thay thế: cả hai cổng ghim
  scope TĨNH (`config_invariants.rs::asset_protocol_scope_has_exactly_the_one_readonly_resource_area`
  và `::asset_protocol_scope_never_contains_appdata`) xanh với **0 dòng sửa** trong tệp đó, và
  lời gọi `app.asset_protocol_scope().allow_directory(&new_work.dir, true)` nằm ở
  `replace_open_work` — nút thắt chung của cả bốn đường mở Tác phẩm (đọc mã xác nhận: 4/4 chỗ
  gọi). Nhưng 'lời gọi có mặt' KHÔNG chứng minh 'hàng rào mở đúng đường' — đó chính là loại
  suy luận mà đối chứng ② sinh ra để chặn."
  chủ: Ice — cùng lớp với mọi vế e2e/bàn đo khác của kho; cần một lượt chạy ứng dụng thật trên
  cả macOS và Windows (NFR14) để đóng, và bộ e2e không chạy trong cổng `pre-push`.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: vế Windows chỉ đo được ở bảng nghiệm thu Windows. **Chủ: B7.**
- source_spec: `spec-6-14-hien-thi-anh-dung-vi-tri.md`
  summary: Lỗi *"gộp/tách làm ảnh biến mất khỏi lưới"* không có ca test nào ghim, nên nó có thể
  tự khỏi hoặc tự tệ đi mà không ai biết.
  evidence: "Vòng rà đề nghị ghim hành vi hiện tại bằng một ca test. KHÔNG làm, có chủ ý: ghim
  một hành vi ĐANG SAI là khoá nó lại — lượt sửa đúng sau này sẽ phải xoá chính ca đó, và một ca
  test nói 'ảnh biến mất là đúng' là một mệnh đề sai nằm trong kho. Bản thân lỗi đã ghi nợ có chủ
  ở mục riêng cùng ngày; mục này chỉ ghi rằng phần 'ghim bằng test' đã được cân nhắc và từ chối."
  chủ: Ice — cùng chủ với mục gốc; ca test sẽ ra đời cùng lượt sửa, không trước.
- source_spec: `spec-6-16-nhap-tai-lieu-song-ngu-hai-cot.md`
  summary: "Bilingual import (FR115) does not read `.docx` tables — Story 6.16 ships
  `.csv`/`.tsv` only."
  evidence: "Same split as the entry above (2026-09-11, 4 160 tokens vs 1 600). The `.docx`
  reader flattens every table cell into an independent paragraph block and drops row boundaries
  (`src-tauri/src/core/docx/mod.rs:182-196`; rows live only in the private
  `TableContent`/`RowContent`/`CellContent`, `:334-340`), so the reader must expose rows before
  the bilingual pipeline shape of 6.16 can take `.docx`. `docx_boundary.rs:134` (zero panic
  points, zero network tokens) applies to that change. Story 6.16 AC1 (`epics.md:5243`) still
  names `.docx`."
  **Chủ: Ice** — decide which story carries it (correct-course, or a follow-up story after 6.16).
  → 2026-09-24 (phiếu quyết #23) — Ice giữ .docx cho nhập song ngữ; một story theo sau 6.16 (thêm qua correct-course lượt này) cho bộ đọc .docx lộ hàng rồi nối vào hình dạng song ngữ. **Chủ: Story 6.16c.**

## Deferred from: spec-6-18-do-lai-nfr3-nfr4-nfr5-tren-thu-vien-5-000-chuong-that (2026-09-14)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-18-do-lai-nfr3-nfr4-nfr5-tren-thu-vien-5-000-chuong-that.md`
  summary: NFR3/NFR4/NFR5 (A6/A7/A8) get re-measured on this spec's 5,000-Chapter library, but
    macOS only (Ice's own Decision, 2026-09-14) — Windows never gets its own number here, and no
    place this spec writes a verdict may imply one. This knowingly narrows the epic AC "trên cả
    macOS lẫn Windows" for as long as it stands.
  evidence: The spec's own frozen §Decisions: "macOS only; Windows becomes owned debt. Q4 closes
    on the macOS verdicts. Every place a verdict is written says 'macOS', and one
    `deferred-work.md` entry carries the Windows re-measurement, owner Ice, pointing at the
    end-of-project Windows acceptance (2026-08-12 decision, retro item B7)." This is that entry.
    Task 6 of the same spec measured all eleven "Chủ: Story 6.18" debt probes and the NFR3
    trigram-ceiling probe on macOS only (MacBookPro16,1, macOS 15.7.9, 16 logical CPUs — the same
    machine Story 5.14 measured on; corrected 2026-09-14 P3 audit — an earlier draft wrongly called
    this "a sandboxed container"); none of those numbers, and none of A6/A7/A8's eventual macOS
    verdicts, may be read as saying anything about
    Windows — `[profile.release]` is frozen the same on both platforms, but WebView2 vs WKWebView
    memory behaviour (NFR5), disk/filesystem cost (NFR4 cold start), and SQLite build flags can
    all differ in ways this spec never measured.
  **Chủ: Ice — bảng nghiệm thu Windows cuối dự án, B7 (`epic-2-retro-2026-08-18.md:378`), cùng
    Chủ với mọi mục Windows-chưa-đo khác trong tệp này.** Không một story nào tự nhận việc đo lại
    Windows trước khi bảng nghiệm thu đó mở.
  → 🔵 **SỬA 2026-09-15** — Story 6.18 gộp vào **Story 10.9** (`correct-course`). Việc thu hẹp về macOS là quyết định của *spec* 6.18, khi phần Windows còn đợi bảng nghiệm thu cuối dự án; tới Story 10.9 bảng ấy đã mở, nên spec 10.9 quyết lại. **Chủ: Ice** giữ nguyên cho tới lúc đó.

## Deferred from: spec-ai-4-sau-lenh-nhap-roi-luong-giao-dien (2026-09-15)

- source_spec: `_bmad-output/implementation-artifacts/spec-ai-4-sau-lenh-nhap-roi-luong-giao-dien.md`
  summary: Tám vỏ đồng bộ nữa đã bị lượt điều tra AI-4 ĐÁNH DẤU là ứng viên nhưng nằm ngoài
    phạm vi sáu vỏ được chọn — và **không một tài liệu nào của AI-4 nêu tên tám vỏ đó**.
  evidence: D2 (revised) của spec, frozen: *"scope is six commands, chosen against a full
    census of all 59 plain wires … The other 8 flagged wires become owned debt."* Con số tám
    đến từ chính câu đó. Đã tìm: cả `spec-ai-4-…md` lẫn sidecar
    `ai-4-loopback-1-history-2026-09-15.md` (gồm bảng triage 25 hàng) đều KHÔNG liệt kê tám
    tên; bảng census duy nhất còn lại là census theo TỆP (53 plain / 26 async sau lượt sửa),
    không theo vỏ. ⇒ Người nhận món nợ này phải CHẠY LẠI lượt sàng trên 53 vỏ đồng bộ còn
    lại, không suy từ tệp nào. Spec AI-4 cấm mở rộng: *"This spec says nothing about the
    safety of the other 53"* — nên không một con số nào ở đây được đọc thành một phán quyết
    an toàn cho bất kỳ vỏ nào.
  **Chủ: Dev** — ở story tiếp theo chạm bề mặt IPC của `commands/**`, chạy lại lượt sàng và
    ghi tên tám vỏ vào chính mục này trước khi quyết lật hay không.
  → 2026-09-23 (rà sổ nợ) — vẫn đúng: deferred-work.md:9923-9932 vẫn chưa liệt kê tám vỏ; không tìm thấy bảng tên tám vỏ ở bất kỳ tài liệu spec-ai-* nào khác trong kho. **Chủ: Ice.**
  → 2026-09-24 (xếp nợ) — giao theo `sprint-change-proposal-2026-09-24-epic-11-tra-no-nen.md`. **Chủ: Story 11.7.**
  → 🟡 2026-09-30 (Story 11-7 lô B) — sàng lại toàn bộ vỏ phẳng theo tiêu chí D4 của AI-4 (cấu trúc, chưa bấm giờ; census cũ ghi 69 phẳng, lượt đếm lại 70, sau lật census là 61 phẳng / 41 async). Danh sách tám vỏ gốc không khôi phục được, nên không thể nói tám vỏ đó là những vỏ nào. Đã lật sang `(async)`, mỗi vỏ một dòng `blocking_wire_cases()`: `ai_config_get`, `ai_config_save_key`, `ai_config_delete_key` (keychain hệ điều hành); `ai_prompt_assemble` (đọc trọn Chương + khớp Glossary từng segment); `open_work` (`Store::open`, sao lưu di trú, reader pool); `tier2_block_set_kept`, `tier2_block_confirm_range`, `preview_chapter_detail` (khoá `PendingImportSourceState`, cùng mutex với Quyết định 13 của 11.6); `glossary_cancel_import` (khoá `PendingImportState` mà `glossary_confirm_import` giữ suốt lượt ghi). Không lật, đã ghi lý do: các vỏ khoá `OpenWorkState` (lật không chữa nợ phạm vi khoá); `library_list_works`/`library_list_orphans` (đọc chỉ mục dựng sẵn, NFR4 thuộc Story 10.9); `cleanup_*` (5), `config` (3), `dict` (3), `pinned` (3), `promptset` phẳng (7), `glossary` phẳng (7 vỏ một hàng), `read_work_lifecycle`, `list_domain_log`, `set_chapter_origin_override`, `ai_prompt_read_record`, các vỏ `*_cancel*` và hai vỏ ở `lib.rs` — mỗi vỏ một hàng, một `Mutex` hoặc một nguyên tử. Còn hở: 15 vỏ phẳng của `segment.rs` và 4 của `chapter.rs` nằm trên đường xả trình soạn thảo (AD-35), `(async)` bỏ thứ tự trên luồng chính nên cần một phép đo trước khi lật. **Chủ: Amelia.**
- source_spec: `_bmad-output/implementation-artifacts/spec-ai-4-sau-lenh-nhap-roi-luong-giao-dien.md`
  summary: Bốn trong sáu vỏ vừa lật `(async)` chưa có ca nào canh chồng lấn — và lý do hoãn ghi ở
    vòng rà 2 ("kho chưa dựng được `MockRuntime`") là SAI.
  evidence: Vòng rà 2 hoãn cả họ chồng lấn với lý do "cần một harness invoke đồng thời, mà kho
    hôm nay không dựng được (không có `MockRuntime`)". Chính diff này bác lý do đó: ca mới
    `bilingual_import_contract.rs::two_concurrent_bilingual_confirms_…` lái HÀM THUẦN qua
    `std::thread::scope`, hai luồng thật, **không cần runtime tauri nào** — đúng khuôn ca văn xuôi
    có sẵn ở `segment_contract.rs:9012`. Rào chắn thật vì thế không phải năng lực kỹ thuật mà là
    phạm vi: bốn vỏ còn lại (`preview_import_encoding_from_file`, `confirm_import_with_encoding`,
    `preview_bilingual_import_from_file`, và cặp `create_work_*`) cần bốn ca cùng hình dạng, mỗi
    ca một bất biến riêng — `preview_*` chạm `stash_pending_import_source` không khoá nào trải từ
    đọc tới stash (`project.rs:5979-6001`), `create_work_*` chạm `reindex_library`. Đó là bề mặt
    test MỚI, không phải một bản vá nhỏ, nên nó ở đây chứ không trong diff này. ⚠️ Đừng chép lại
    lý do "không có `MockRuntime`": nó đã bị chính kho bác.
  **Chủ: Ice**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`. **Chủ: Story 11.6.**
  → 🟡 2/4 vỏ có ca `thread::scope` mới: `create_work_from_text`/`create_work_from_file` — `concurrent_create_work_from_text_and_create_work_from_file_into_the_same_root_both_land_in_the_index` (`tests/project_contract.rs`), nhưng đối chứng gỡ thật `rebuild_lock` KHÔNG đỏ được (20/20 lượt xanh — cửa sổ đua quá hẹp trên máy này, không có hook tiêm độ trễ giữa pha quét-đĩa và pha ghi của `rebuild`, ghi lại thật chứ không suy diễn đạt). Cặp `preview_import_encoding_from_file`/`preview_bilingual_import_from_file` không có bản thuần để gọi trực tiếp từ test; đóng bằng lý luận (Mutex ghi-đè nguyên tử, "ghi sau thắng" là hành vi đã được chấp nhận ở nơi khác, không có bất biến "chỉ một người thắng" cần canh) — không có test. **Chủ: Ice.**
- source_spec: `_bmad-output/implementation-artifacts/spec-ai-7-mot-ham-cat-khop-trim-cua-javascript.md`
  summary: Ba nơi cắt CÙNG hình dạng `trimmed_or_none` cho cột `title` (không phải
    `ChapterOrigin`) vẫn dùng `str::trim()` trần, chưa lật sang luật cắt khớp JS `.trim()`.
  evidence: D2 chốt phạm vi spec AI-7 là RIÊNG bốn cột `ChapterOrigin`
    (`origin_author` · `origin_site_name` · `origin_url` · `origin_published_at`), không phải
    "mọi thân hàm trim-hoặc-`None`" — census đếm được SÁU bản chép giống hệt trong toàn kho,
    ba cái đã gộp về `chapter_origin_trim_or_none` ở lượt này, ba cái CÒN LẠI ghi cột `title`:
    `commands/chapter.rs:542` (`rename_chapter`), `core/segment/pipeline.rs:1429`,
    `core/segment/pipeline.rs:1508`. Ba nơi này có JS đối chiếu RIÊNG của chúng (không phải
    `importPreviewCurrentChapterOrigin`), và CHƯA có phép đo nào xác nhận liệu chỗ lệch
    `U+FEFF`/`U+0085` có tồn tại ở đường `title` hay không — spec AI-7 §Boundaries cấm đụng
    ba nơi này khi chưa đo.
  **Chủ: Ice** — trước khi gộp, đo lại y hệt cách D1 đã đo cho `ChapterOrigin` (đối chiếu tập
    ký tự hai máy JS với `str::trim()` của Rust cho ĐÚNG đường JS mà `title` đối chiếu), vì
    không có gì đảm bảo cùng một hình dạng thân hàm thì cùng một luật cắt là đúng.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.6.**
  → 2026-09-28 (Story 11.6) — §Boundaries của spec AI-7 khoá ba nơi cắt cột `title` (`commands/chapter.rs::rename_chapter`, hai chỗ `core/segment/pipeline.rs`) sau khi chạy lại phép so ký tự JS-so-Rust của D1 riêng cho không gian nhập của `title`; phép đo đó chưa chạy trong lượt đọc-only này. **Chủ: Ice.**
- source_spec: `_bmad-output/implementation-artifacts/spec-ai-7-mot-ham-cat-khop-trim-cua-javascript.md`
  summary: D1 (luật cắt bốn cột `ChapterOrigin` nay khớp Y HỆT tập của JS `.trim()`) mở một hệ
    quả CHỦ Ý, chưa đóng: một ô xuất xứ CHỈ mang `U+0085` (NEL) không còn bị cắt thành `NULL`
    nữa — nó ghi VERBATIM xuống đĩa, và render thành một hộp trống KHÔNG nhãn, đúng triệu
    chứng Story 6.15 AC4 nhưng qua một ký tự khác với BOM.
  evidence: Đo 2026-09-15 (spec AI-7 §Design Notes) trên mọi mã `0x0..=0x10FFFF`: cả V8 lẫn
    JavaScriptCore đồng thuận `U+0085` KHÔNG nằm trong tập `.trim()` cắt — cả hai nửa (Rust
    sau bản vá, và JS vốn đã vậy) vì thế đồng thuận GIỮ nó làm nội dung. `chapter_origin_contract.rs::an_override_cleared_to_whitespace_only_values_matches_the_io_matrix`
    và `clearing_a_field_to_whitespace_only_values_from_the_chapter_list_matches_the_io_matrix`
    ghim hành vi này (hàng "chi NEL") để một lượt "đồng bộ lại với `str::trim()`" trong tương
    lai bị bắt ĐỎ ngay. Cái CHƯA đo là TẦN SUẤT: có bao nhiêu trang thật ngoài đời để lại một
    `U+0085` cô lập trong `<meta>`/JSON-LD khiến người dùng thấy hộp trống không nhãn này.
  **Chủ: Ice** — **Phương pháp đo (chưa chạy):** kho không có một corpus trang thật nào để quét
    ngoại tuyến — mọi test ở đây (`chapter_origin_contract.rs`, `webimport_contract.rs`) dùng
    byte HTML GÕ TAY (`ChapterInput::RawBytes`/`UrlImportItem::raw`), 0 mạng thật, và AD-41
    chặn mọi truy cập mạng ngoài đúng luồng nhập URL thật của người dùng — không có đường nào
    tải hàng loạt trang thật để đếm offline mà không phá chính ranh giới đó. Cách đo DUY NHẤT
    khả dụng hôm nay là đếm TRỰC TIẾP trong một lượt nhập URL THẬT: thêm một bộ đếm tạm (hoặc
    một dòng `tracing` có cấu trúc) ngay tại `extract_origin`/`chapter_origin_trim_or_none`,
    ghi lại mỗi lần giá trị TRƯỚC khi cắt bằng ĐÚNG một `U+0085` (không kèm ký tự nào khác) và
    SAU khi cắt vẫn còn nguyên — rồi chạy một phiên nhập URL thật (một mẻ link thật, không
    phải fixture) và đọc số lần khớp trên tổng số Chương nhập được. Nếu con số đó (một tỉ lệ
    trên một mẻ nhập thật, không phải một số tuyệt đối trên một mẫu tự chọn) đáng kể, việc cần
    làm không phải "cắt thêm `U+0085`" (quay lại đúng chỗ lệch BOM mà spec này vừa đóng theo
    chiều ngược) mà là cho `ChapterOrigin.vue` một nhãn placeholder RIÊNG cho "trường có ký tự
    ẩn, không phải trống" — một thay đổi UX, không phải một thay đổi luật cắt.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 6-7b-them-chuong-vao-tac-pham-co-san (2026-09-16)

- ⚠️ **Một lỗi giao dịch SQL giữa chừng trên đường APPEND (sau khi ảnh đã tải và ghi xuống
  `assets/`) để lại tệp ảnh mồ côi trên đĩa — cùng lớp rủi ro đã ghi cho `create_work`
  (`spec-6-11-anh-tai-ve-atproj-neo-vi-tri-va-url-goc.md`, mục "Tệp ảnh mồ côi ở lại trong
  `assets/` vĩnh viễn", Chủ chuyển: Ice), nhưng KHÔNG thể đóng cùng cách.**
  `append_chapters_to_work` tải và ghi ảnh xuống `assets/` TRƯỚC giao dịch SQL (cùng thứ tự
  `create_work` dùng); nếu giao dịch sau đó lỗi (một `CHECK` bị lọc trước giao dịch, hoặc đĩa
  đầy giữa chừng), giao dịch rollback toàn bộ nhưng KHÔNG hàng `asset` nào tồn tại để trỏ tới
  tệp đã ghi. Khác `create_work`, hàm này bị §Never spec 6.7b cấm tường minh gọi
  `remove_folder`/xoá bất cứ gì trên lỗi (đúng: Tác phẩm là của người dùng, không phải một thư
  mục vừa tạo) — nên đường "dọn tệp vừa ghi khi giao dịch lỗi" mà `create_work` có thể chọn
  KHÔNG áp dụng được ở đây, ngay cả khi được quyết định làm. **Chủ: Ice** — cùng người đã nhận
  mục tổng quát ở spec 6.11; cần một quyết định phạm vi CHUNG cho cả hai đường (một lượt quét
  đối chiếu `assets/` với bảng `asset` trên toàn `.atproj`, chạy khi nào) trước khi một dev tự
  chọn — xem mục 6.11 để không mở hai hướng giải quyết khác nhau cho cùng một lớp lỗi.
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lựa chọn kỹ thuật, Task 0 của story trình phương án kèm số đo cho Ice. **Chủ: Story 11.6.**
  → 🟡 ĐÓNG MỘT PHẦN 2026-09-29 (Story 11.6) — Quyết định 11 (Ice, 2026-09-28, phương án A, cùng quyết với L9909): lượt quét lúc mở Tác phẩm (`replace_open_work`) xoá tệp mồ côi cho CẢ hai đường, kể cả APPEND. Đường hẹp riêng của APPEND (ghi ảnh xong nhưng SQL chưa commit trong khi một lượt mở/APPEND khác cùng Tác phẩm đó chạy `replace_open_work`) đo được ở vòng rà Tests và vá bằng Quyết định 20 (Ice, 2026-09-29): `AppendInProgressState` giữ `work_id` đang APPEND, `replace_open_work` bỏ quét cho Tác phẩm đó (`should_skip_orphan_sweep`). Guard đơn vị: `commands/project/tests.rs::append_in_progress_tests` (3 ca, đối chứng gỡ thật). Dây thật với HAI lệnh đồng thời qua `tauri::AppHandle` CHƯA đo — gộp vào mục nghiệm thu tay cuối tệp này. Chủ: Epic 11.

## Deferred from: 6-16b-bo-loc-can-xem-cho-ban-xem-truoc-song-ngu (2026-09-16)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-16b-bo-loc-can-xem-cho-ban-xem-truoc-song-ngu.md`
  summary: Danh sách Chương song ngữ KHÔNG co gọn (đơn ngữ co >6 mục thành ba-đầu/`⋯`/ba-cuối), và
    khối tách Chương nay đi kèm CẢ NĂM ứng viên bảng mã — chi phí ở quy mô nghìn Chương chưa đo.
  evidence: `bilingualChapterEntriesRendered` render mọi Chương; `ImportPreviewOverlay.vue`
    có `chapterEntriesRendered` co gọn. Chưa đo trên tệp song ngữ nhiều Chương thật. Liên đới:
    món nợ "bật bộ lọc ép hiện TRỌN danh sách, không ảo hoá" của đường đơn ngữ vẫn mở, và ca
    1.000 Chương trong `importPreviewChapters.test.ts` tự khai là bằng chứng trên `happy-dom`,
    KHÔNG phải phán quyết trên WKWebView thật. Nên đo cả hai màn một lượt. **Chủ: Ice**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 4-2-cau-hinh-nha-cung-cap-ai (2026-09-16)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-cau-hinh-nha-cung-cap-ai.md`
  summary: **AC "kiểm tra kết nối" không dựng — cần một lượt gọi mạng thật ra khỏi
    `core/ai/`, và AD-13 cấm mọi file ngoài `core/ai/**` gõ tên module đó (không miễn trừ cho
    `lib.rs`/`commands/`).**
  evidence: Story 4.2 chỉ dựng `core/aiconfig/` (đọc/ghi hai tầng, validate hình dạng giá
    trị) — không `TranslationProvider` nào được khai (AD-2 khoá số cổng ở ba, `ai/` là
    "chưa khai, Epic 4" cho tới lúc có chỗ gọi thật đầu tiên), không `reqwest`/`keyring` nào
    trong `core/ai/` (đo 2026-09-16: `core/ai/mod.rs` vẫn 10 dòng, 0 dòng mã). Một AC "bấm
    nút, gọi thật tới endpoint, báo kết nối được hay không" đòi CHÍNH lượt gọi đó sống ở
    `core/ai/` — nới gate một story sau khi Story 4.1 vừa dựng nó là đúng thứ AD-13 tồn tại
    để chặn.
    **(Chủ: Story 4.8 — "Dịch một segment với kết quả chảy dần", chỗ gọi provider THẬT ĐẦU
    TIÊN của toàn Epic 4 theo `epic-4-context.md` §Cross-Story Dependencies. Story đó khai
    `TranslationProvider` (AD-2) và đường gọi mạng thật vào `core/ai/`; "kiểm tra kết nối" là
    một biến thể rẻ của đúng lượt gọi đó, không phải một cơ chế thứ hai.)**
  → 🔵 **CHUYỂN CHỦ 2026-09-21 (Story 4.8, Decision 4 — Ice chốt).** Rào cản KỸ THUẬT mục nợ
    này nêu đã GỠ: `TranslationProvider` (AD-2) đã khai, `core/ai/client.rs` đã gọi mạng thật.
    Nhưng Story 4.8 KHÔNG dựng nút "kiểm tra kết nối" — Decision 4 (đóng băng) ghi rõ lý do:
    nút đó sống ở màn hình CÀI ĐẶT, không ở Workspace, và tự nó review/test/merge được ĐỘC LẬP
    — nhận vào Story 4.8 sẽ phá luật một-story-một-mục-tiêu của chính dự án. `epics.md` KHÔNG
    bị sửa (một năng lực chưa dựng không phải một lệch spec). **Chủ mới:** một story CHƯA CÓ
    SỐ cho nút "Kiểm tra kết nối" trên màn Cài đặt — không một story đã đánh số nào trong sprint
    hiện tại (4.9 lô, 4.10 lỗi, 4.11 token, 4.12 bố cục hẹp) tự nhiên ôm nó. Cần Ice xếp lịch.
  → 2026-10-06 (Story 4.8 đã done) — Chủ: Ice — mục tự ghi chủ mới là một story chưa có số và cần Ice xếp lịch.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-api-key-trong-keychain.md`
  summary: **`keychain::configured()` ĐỌC bí mật (`get_password`) chỉ để trả một `bool`, nên
    ở bản dev mỗi lần biên dịch lại có thể bật hộp xin quyền của macOS mỗi lượt mở màn Cài
    đặt.**
  evidence: Đo 2026-09-17 trong lúc dựng story: tạo một entry thật rồi đọc lại bằng một nhị
    phân vừa biên dịch ⇒ macOS bật `SecurityAgent` và lượt chạy TREO (treo, không đỏ — nên
    không cổng nào báo). Nguyên nhân là ACL của Keychain Services gắn theo chữ ký mã, còn
    `AGENTS.md:32` đã đo rằng chuỗi công cụ này sinh nhị phân *"not signed at all"*, nên mỗi
    lần dựng lại là một danh tính mới. Trong test đã khử bằng mock store cài một lần cho cả
    nhị phân; trong bản PHÁT HÀNH chữ ký ổn định nên không có vấn đề. Chỗ còn hở đúng là
    `npm run tauri dev`. `keyring::v1::Entry` không phơi phép kiểm "có tồn tại không" nào
    rẻ hơn `get_password`, nên sửa được thì phải đi qua `keyring-core` ở đường sản phẩm —
    tức đụng AD-29, không phải một dòng mã.
    **(Chủ: Ice — quyết có đáng đụng AD-29 cho một phiền toái chỉ có ở bản dev hay không.
    Đo trước khi quyết: mở màn Cài đặt hai lần sau một lần `cargo build` để xem hộp xin
    quyền có thật sự bật ở đường `tauri dev` hay chỉ ở nhị phân test.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-api-key-trong-keychain.md`
  summary: **Mockup vẽ hàng "Khoá API" mang dấu tầng *"Kế thừa Toàn cục"*, còn bản dựng là
    Global-only — hàng khoá là hàng DUY NHẤT trên màn hình đó không có dấu tầng.**
  evidence: `ux-designs/ux-AuraTranslate-2026-08-02/mockups/settings.html:184-193` vẽ hàng
    khoá với `class="f inh"` và nhãn `kế thừa`, y như năm hàng kia. Ice chốt Global-only
    ngày 2026-09-17 (xem §Intent của spec 4.3): FR68 chỉ gọi tên nhà cung cấp/mô hình/tham số
    sinh là hai tầng, và một khoá theo từng Tác phẩm sinh ra một mục keychain cho mỗi Tác
    phẩm, khoá trên một danh tính Tác phẩm ổn định, cộng một câu hỏi không ai trả lời được:
    xoá Tác phẩm thì mục keychain đi đâu, khi không chỗ nào trong ứng dụng liệt kê được
    keychain. Ghi ra để lượt đọc mockup sau KHÔNG đọc chỗ lệch này thành một sơ suất.
    **(Chủ: Sally (UX) — sửa mockup cho khớp quyết định, hoặc trình lý do giữ nguyên dấu
    tầng. Không chặn story nào.)**
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-api-key-trong-keychain.md`
  summary: **Hai trong bốn chỗ của phép kiểm "khoá không rơi xuống tệp" chưa có ca tự động:
    thư mục `.atproj` và đầu ra tiến trình.**
  evidence: Ca `saving_a_key_leaves_no_trace_on_disk_in_global_db_or_project_db` đọc byte thô
    của `global.db` và `project.db` sau một lượt lưu thật — hai chỗ đó đã đóng. Hai chỗ còn
    lại KHÔNG chạy qua sản phẩm, vì làm thế là ghi một credential thật vào keychain của máy
    dev và gặp hộp xin quyền mà story này đo được là gây TREO (treo, không đỏ). Thứ đứng thay
    hôm nay là lập luận cấu trúc, không phải một lượt chạy: `keychain::set` là chỗ ghi DUY
    NHẤT của giá trị và nó chỉ gọi `Entry::set_password`, nên không đường ghi tệp nào nhận
    được giá trị; `expose_secret` có 0 chỗ gọi ngoài `core/aiconfig/keychain.rs`; mọi lỗi
    keychain bị `map_err(|_| KeychainUnavailable)` ném bỏ nguồn trước khi có gì in ra được.
    Lập luận cấu trúc KHÔNG phải một lượt đo — ghi ra để không ai đọc §Verification thành
    "đã kiểm đủ bốn chỗ".
    **(Chủ: Story 4.8 — story đầu tiên chạy đường khoá thật đầu-cuối. Lúc đó có sẵn một lượt
    gọi provider thật để bám vào, nên phép grep bốn chỗ rẻ hơn hẳn so với dựng riêng bây giờ.)**
  → 🔵 **CHUYỂN CHỦ 2026-09-21 (Story 4.8) — "có sẵn một lượt gọi provider thật" nay đúng,
    nhưng chưa ai bám vào nó cho HAI chỗ còn thiếu.** Story 4.8 dựng đường gọi provider thật
    (`commands/aitranslate.rs`), nhưng không thêm ca tự động nào cho thư mục `.atproj` hay đầu
    ra tiến trình — lập luận cấu trúc trong mục nợ này (`keychain::set` là chỗ ghi DUY NHẤT,
    chỉ gọi `Entry::set_password`) vẫn là thứ đứng thay hôm nay, không phải một lượt đo mới.
    Rào cản gốc (hộp xin quyền OS gây TREO khi ghi một credential thật trên máy dev) không đổi
    chỉ vì có thêm một chỗ gọi provider. **Chủ mới: Ice** — quyết có đáng đầu tư một harness né
    hộp xin quyền (ví dụ biến môi trường CI đã cấp quyền sẵn) cho hai chỗ còn lại, hay giữ lập
    luận cấu trúc vĩnh viễn; không story sản phẩm nào tự nhiên sở hữu quyết định đó.
  → 2026-10-06 (Story 4.8 đã done) — Chủ: Ice — mục tự ghi "Chủ mới: Ice" nhưng chưa ở dạng `Chủ:` mà cổng đọc được.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-api-key-trong-keychain.md`
  summary: **Gõ lại một ô trong màn Cài đặt AI không xoá thông báo lỗi của lượt lưu trước —
    đúng cho CẢ SÁU hàng, không riêng hàng khoá.**
  evidence: `src/aiConfigState.ts:134` (`setAiConfigDraft`, năm trường văn bản thường, có từ
    Story 4.2) và `:144` (`setAiConfigKeyDraft`, hàng khoá, Story 4.3) đều chỉ ghi giá trị
    nháp và không đụng tới ref lỗi; `SettingsOverlay.vue` giữ nhánh `v-else-if` lỗi nên thông
    báo cũ vẫn hiện bên cạnh một giá trị nháp nay đã hợp lệ mà chưa gửi. Lượt rà chỉ nêu hàng
    khoá; đo ra thì nó là hành vi có sẵn của cả sáu hàng. ⚠️ Cách sửa SAI mà người sau dễ
    chọn: vá riêng hàng khoá cho "sạch mục nợ" — làm thế là để sáu hàng cùng màn hình chạy hai
    hành vi khác nhau, đúng thứ khó chịu hơn chính khuyết tật.
    **(Chủ: Sally (UX) — quyết một luật chung cho cả sáu hàng: gõ lại thì xoá lỗi, hay giữ lỗi
    cho tới lượt gửi kế tiếp. Sửa mã đi sau quyết định đó, một lượt cho cả sáu.)**
- source_spec: `_bmad-output/implementation-artifacts/spec-4-4-bo-prompt-theo-the-loai.md`
  summary: **Mọi lượt ghi bộ prompt — KỂ CẢ tầng Tác phẩm — đòi `global.db` đang được quản.
    Đây là một quyết định đã chốt và đã có test canh, không phải một khuyết tật.**
  evidence: `core::promptset::store` nhận `(global: &Store, work: Option<&Store>, tier, …)`,
    nên một lượt ghi tầng Work vẫn đi qua tham số `global`. Phase 3 ghim bằng
    `prompt_set_contract.rs::every_prompt_set_write_including_a_work_tier_one_requires_
    global_db_to_be_managed`, đúng để nó là một mệnh đề chứ không phải một tai nạn. Trên sản
    phẩm điều này luôn đúng: `global.db` mở lúc khởi động, trước khi một `.atproj` nào mở
    được. ⚠️ Story nào muốn ghi tầng Work khi `global.db` KHÔNG mở được sẽ phải đổi chữ ký,
    không phải nới test.
    **(Chủ: Story 4.8 — story đầu tiên gọi bộ prompt trên đường nóng (dịch một segment); nếu
    có ca nào cần ghi mà không có tầng Global thì nó gặp trước.)**
  → 🔵 **CHUYỂN CHỦ 2026-09-21 (Story 4.8) — đường nóng chỉ ĐỌC, không kích hoạt mục nợ này.**
    `commands/aitranslate.rs` gọi 4.7's `assemble_and_record_prompt` (qua `core::promptset`'s
    đường ĐỌC hai tầng), không một lượt GHI bộ prompt nào nằm trên đường dịch một segment —
    "nếu có ca nào cần ghi mà không có tầng Global thì nó gặp trước" dự đoán sai điều kiện
    kích hoạt: đường nóng của Story 4.8 không ghi gì cả, nên nó không gặp. Lập luận gốc (mọi
    lượt ghi tầng Work vẫn đòi `global.db` được quản, và trên sản phẩm điều đó luôn đúng vì
    `global.db` mở trước mọi `.atproj`) vẫn đứng, chưa có phản ví dụ. **Chủ mới:** chưa có
    story nào trong sprint hiện tại ghi bộ prompt tầng Work độc lập với vòng đời `global.db` —
    giữ nguyên cho tới khi một story như vậy xuất hiện; cho tới lúc đó đây là một quyết định đã
    chốt có test canh (`prompt_set_contract.rs`), không phải một khoảng hở đang chờ.
  → 2026-10-06 (Story 4.8 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.

## Deferred from: 4-6-smart-rag-injector-la-mot-ham-thuan (2026-09-17)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-smart-rag-injector-ham-thuan.md`
  summary: **Phép tái cấu trúc dùng chung làm đường LƯỚI clone mọi mục đã phân giải ở mỗi lần
    mở Chương, và không ai đo con số đó.**
  evidence: `resolve_and_match` (`core/glossary/store.rs`) trả `Vec<(GlossaryTier,
    GlossaryEntry)>`; trước story này `marks_for_source_text` MƯỢN (`&GlossaryEntry`) chứ không
    nhân bản. Story 4.6 dựng bàn đo cho đường tiêm prompt (`perf_probe_gather_glossary_context…`,
    500 hàng, ~6,5 ms/lượt bản debug) nhưng KHÔNG có bàn đo nào cho đường mở Chương, nên khoản
    hồi quy này là THẬT về cơ chế và CHƯA CÓ SỐ — đúng thứ `AGENTS.md` cấm gọi tên bằng suy luận.
    Bản vá đúng là để `resolve_and_match` trả tham chiếu kèm bản đồ sở hữu, hoặc chỉ clone những
    mục THẮNG trọng tài; cả hai là phép tái cấu trúc vòng đời, không phải một sửa trực tiếp.
    **(Chủ: Story 10.9 — story đo NFR trên thư viện thật, nơi đã có bàn đo cho đường mở Chương;
    đo TRƯỚC rồi quyết, đừng vá mù.)**
  → 🔵 2026-10-20 (rà nợ 10.9) — vị trí hiện tại `glossary/store.rs:1585-1612`, chưa đổi. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo đường mở Chương; khoản clone Glossary chưa có số. **Chủ: Ice.**
- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-smart-rag-injector-ham-thuan.md`
  summary: **"Đúng MỘT truy vấn Glossary mỗi câu" mới được canh bằng phép đếm CHUỖI trong mã
    nguồn — một vòng lặp quanh chỗ gọi duy nhất vẫn đọc ra một lần.**
  evidence: `ai_boundary.rs::the_glossary_injection_door_is_called_at_most_once_under_core_ai`
    đếm số lần định danh đi kèm `(` trong văn bản tệp đã nối, nay khẳng định `== 1` (nửa
    "không lời gọi nào" đã đóng ở lượt rà soát 2). Nhưng `for` bọc quanh chỗ gọi đó, hay một hàm
    phụ gọi nó một lần cho MỖI thuật ngữ, đều giữ phép đếm ở 1 trong khi số truy vấn thật nhân
    lên N lần — đúng ngân sách mà `deferred-work.md §*Deferred from: 3-1-mo-hinh-glossary-hai-tang-va-vong-doi-ba-trang-thai (vòng rà soát #2, 2026-08-19)*` đòi kiểm soát. Đóng đúng cách cần một
    bộ đếm truy vấn ở tầng `Store`, thứ `Store` hôm nay không phơi ra.
    **(Chủ: Story 4.8 — chỗ gọi sản phẩm ĐẦU TIÊN, và chỗ đầu tiên tần suất gọi thật đo được.)**
  → 🔵 **CHUYỂN CHỦ 2026-09-21 (Story 4.8) — "chỗ gọi sản phẩm đầu tiên" nay đúng, nhưng
    `Store` vẫn không phơi bộ đếm truy vấn.** Story 4.8 là chỗ gọi provider thật đầu tiên,
    nhưng bàn đo tần suất gọi thật của MỘT PHIÊN DỊCH (nhiều câu liên tiếp) đòi cùng điều kiện
    mục `:4540` ngay ở trên đã re-own — dịch theo lô trên nhiều câu của cùng một Tác phẩm — mà
    Story 4.8 chỉ dịch MỘT câu mỗi lượt. Đóng đúng cách vẫn cần một bộ đếm truy vấn ở tầng
    `Store`, việc `Store` hôm nay không làm. **Chủ mới: Story 10.9** — cùng story đo NFR trên
    thư viện thật mà mục liền kề (dòng ngay trên, "Phép tái cấu trúc dùng chung...") đã được
    giao; đo TRƯỚC rồi quyết có cần phơi bộ đếm ở tầng `Store` hay không, đừng vá mù.
  → 2026-10-06 (Story 4.8 đã done) — Chủ: Story 10.9 — mục tự ghi "Chủ mới: Story 10.9" nhưng chưa ở dạng `Chủ:` mà cổng đọc được.
  → 🔵 2026-10-20 (rà nợ 10.9) — vị trí hiện tại `ai_boundary.rs:1458`, chưa đổi. **Chủ: Story 10.9.**
  → 2026-10-21 (Story 10.9) — Bộ đo NFR3/4/5 của 10.9 (`6-18-ban-do/REPORT.md`, 2026-10-21) chỉ đo tìm kiếm Library, khởi động và bộ nhớ nhàn, không đo số truy vấn Glossary của một phiên dịch; `Store` vẫn không phơi bộ đếm. **Chủ: Ice.**

## Deferred from: bmad-build review — spec 4-7 (2026-09-18)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-8-dich-mot-segment-voi-ket-qua-chay-dan.md`
  summary: **`pop_piece` quyết định gỡ `'\r'` khỏi bản sao `pieces` dựa trên đuôi của `out`, không
    dựa trên đuôi của chính mảnh đó — CHƯA chứng minh được là có với tới được hay không.**
  evidence: Hai lượt truy vết độc lập (Phase 4a bằng tay, edge-case-hunter bằng path tracing) đều
    không tìm ra một cấu trúc nào `expand_prompt_body` sinh ra chạm tới nhánh đó; không lượt nào
    chứng minh nó BẤT KHẢ. Nếu có thật thì `pieces` lệch `prompt` theo byte và mệnh đề nền của
    Story 4.7 gãy — mức `medium`, chưa kiểm chứng. Thứ sẽ phân xử: liệt kê đầy đủ những gì
    `expand_prompt_body` có thể đặt tại một ranh giới mảnh, hoặc một property test trên thân CRLF.
    **(Chủ: story nào chạm lại `core/ai/rag.rs`.)**
  → 🟡 2026-09-23 (rà sổ nợ) — đã có: pop_piece (src-tauri/src/core/ai/rag.rs:352-367) vẫn gỡ ký tự \r dựa theo đuôi của out, không theo đuôi của chính mảnh; không tìm thấy proptest nào trong ai_rag_contract.rs; còn thiếu: Chưa chứng minh nhánh đó bất khả hay liệt kê đầy đủ những gì expand_prompt_body có thể đặt ở một ranh giới mảnh. **Chủ: Story 4.8.**
  → 2026-10-06 (Story 4.8 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.

## Deferred from: Story 4.9 — Dịch theo lô và huỷ giữa chừng (vòng rà 2026-09-22)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-9-dich-theo-lo-va-huy-giua-chung.md`
  summary: Danh sách hàng của lô ở Panel AI Translation không cắt cửa sổ và chưa được đo ở đúng cỡ N mà Quyết định 1 cố ý không đặt trần. **(Chủ: Story 4.12 — bố cục màn hình hẹp, nơi đã có lịch đo trên máy thật.)**
  evidence: `<li v-for="row in aiTranslateBatchRows">` không windowing, và mảng nền bị thay mới ở mỗi sự kiện token/done/skipped, tức mỗi token gây một lượt so khớp lại trọn danh sách. Bất đối xứng đo được với chính build này: chi phí phía Rust đã được đo lại ở N≈184-262 câu (mục ngay trên), phía webview thì chưa có một con số nào ở cùng cỡ. Cần một phép đo ở N thật trên máy Ice trước khi quyết có phải virtualise hay không — NFR2 là 50 ms mỗi frame.
  → 2026-10-06 (Story 4.12 đã done) — Chủ: Epic 4 — Epic 4 chưa đóng nên giữ chủ ở epic cho tới khi có story nhận.

## Deferred from: Story 4.10 — Lỗi mạng và lỗi API (2026-09-22)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-11-so-token-va-uoc-tinh-chi-phi.md`
  summary: **The two manual checks Story 4.11 requires before it closes were never performed — no
    real cloud key and no local Ollama/LM Studio endpoint existed in any session that built it.**
  evidence: §Verification of spec 4.11 lists both by name: compare the on-screen token count against
    the provider's own dashboard for the same call, and confirm `stream_options: {include_usage:
    true}` does not break an OpenAI-compatible local server that rejects unknown request fields.
    §Design Notes calls the second one a named residual risk in its own words — *"a broken translate
    path is a worse regression than a missing figure"* — because the field now ships on EVERY
    request, unconditionally (`core/ai/client.rs`, `StreamOptions` is a fixed part of the body, not
    an `Option`). No automated test can settle either: the first needs an authoritative number from
    outside this machine, the second needs a server that behaves differently from the fake provider
    every test uses. **(Chủ: Ice — cần một lượt chạy tay trên endpoint thật; cho tới lúc đó phần
    "đúng số" của FR76 mới chỉ được chứng minh trên nhà cung cấp GIẢ.)**
  → 2026-09-24 (xếp nợ đứng tên Ice) — giao theo `sprint-change-proposal-2026-09-24b-no-dung-ten-ice.md`: lượt dùng thật cuối Epic 4 (AI-7, Ice chọn). **Chủ: Epic 4.**

## Deferred from: 11-1-lo-c-webview-gates (2026-09-25)

- 📝 **Lượt dùng thật cho các thay đổi thị giác của lot C.** Kiểm K mới của `check-tokens.mjs` làm tròn 53 khai báo `padding`/`margin`/`gap` (10 tệp `.vue`) về lưới 4px và đồng bộ bảy điểm "nét dẫn" về `12px` — lệch hiển thị 1–3px; Kiểm I mới vá 12 tham chiếu `var()` chết (`--face-read`→`--family-read`, bộ ba `read-body`→`read-sm`, nền `.hist-aimed`→`--color-surface-accent`) trong năm tệp overlay; bảy giá trị `calc(var(--space-unit) * 1.5|0.5)` ở sáu tệp làm tròn lên `×2`/`×1` (Quyết định 7). `check:tokens` xanh chứng minh đúng token/đúng lưới, không chứng minh mắt người thấy ổn ở cả mười tệp. **Chủ: Epic 11** (lượt dùng thật trước khi Epic 11 đóng, theo AGENTS.md §This machine).

## Deferred from: fix-hanviet-parallel-row-overflow (2026-09-25)

- source_spec: `_bmad-output/implementation-artifacts/spec-fix-hanviet-parallel-row-overflow.md`
  summary: **Lượt dùng thật trên app đóng gói, cho fix tràn/đè hàng của Hán Việt kiểu song song.** `.hv-surface` đã gỡ `flex: 1; min-height: 0; overflow: auto` (`SourceHanViet.vue`), và `e2e/specs/hanviet-parallel-row-height.e2e.mjs` xanh 4/4 hai lượt liên tiếp trên WKWebView thật (đo dưới cột bị ép hẹp bằng CSS chỉ-dành-cho-bàn-đo, vì bề rộng cửa sổ thật không cố định giữa các lượt chạy — không ép, bug không tái lập đáng tin). Vế còn lại đúng AC2 của spec là một lượt Ice tự mở một Chương tiếng Trung dài, chuyển tab Hán Việt sang kiểu song song, và xác nhận bằng mắt: không ô nào hiện thanh cuộn riêng, không dòng âm đọc nào đè lên hàng kế.
  evidence: đối chứng đỏ/xanh chạy hai lượt: khôi phục `.hv-surface{overflow:auto}` ⇒ 4/4 ca đỏ đúng lý do (chiều cao/đè hàng ×3, `overflow-y !== 'visible'` ×1); khôi phục bản vá ⇒ 4/4 ca xanh, lặp lại lần hai để loại trừ may rủi (bug tự thân là một lượt CHUYỂN kiểu xem, không chỉ một bề rộng cửa sổ — ép CSS phải khai TRƯỚC lượt chuyển, không phải sau). **Chủ: Ice.**

## Deferred from: code review of spec-11-3-lookup-and-dictionary-debt (2026-09-26)

- **`lookupHistoryState.ts::targetsOf` chụp `gloss: null` cho một đầu mục thuộc lớp có trong `LookupResponse.senses_failed`** — ghim lúc đó ghi `null` vĩnh viễn vào `pinned_entry.gloss` (`commands/pinned.rs`, ảnh chụp lúc ghim), không phân biệt được với một đầu mục thật sự không có gloss. Có từ trước Story 11.3 (`unwrap_or_default()` cũng cho `[]`); 11.3 mới làm cho tín hiệu phân biệt tồn tại. Chủ: Ice — chọn giữa chặn ghim, ghim không ảnh chụp, hay chụp lại sau.

## Deferred from: code review of spec-11-4-glossary-debt (2026-09-27)

- **`candidate_chapter_span_counts` đọc và quét Matcher toàn bộ `segment.source_text` của Tác phẩm mỗi lần mở bảng chờ Glossary** (`core/glossary/candidate_store.rs`, gọi từ `glossary_pending_candidates`) — chưa đo trên Tác phẩm thật lớn nhất; nếu chậm, mở bảng chờ chậm theo số Chương. Chưa kiểm chứng (maybe-false, medium nếu đúng): đo thời gian lệnh trên Tác phẩm thật lớn nhất, bản release. Chủ: Epic 11.

## Deferred from: code review of spec-11-5-editor-segment-and-write-layer-debt (2026-09-28)

- **`open_work` quét toàn bảng `segment` mỗi lần mở để từ chối `translation_origin` lạ** (`commands/project/mod.rs::reject_unknown_translation_origin`) — chưa đo chi phí trên Tác phẩm thật lớn nhất. Chưa kiểm chứng (maybe-false, medium nếu đúng): đo thời gian `open_work` bản release trên Tác phẩm lớn nhất. Chủ: Epic 11.
- **E2e L140 không phân biệt được ba dòng `enterFocus('panel.grid')`** (`e2e/specs/library-mode-switch-focus.e2e.mjs`) — gỡ cả ba mà ba ca vẫn xanh, vì watcher đặt caret (Story 5.7) đã đưa tiêu điểm vào lưới với mọi Chương có segment. Hành vi đã đo; bản vá thì chưa có guard. Cần một fixture Chương rỗng hoặc id trùng giữa hai Tác phẩm, thứ `openWorkspaceWithWork()` chưa dựng được. Chủ: Murat.

## Deferred from: code review of spec-11-6-lo-b-url-import-images-and-append (2026-09-29)

- **Nghiệm thu tay trước khi Epic 11 đóng — gộp ba mục AppHandle-chưa-đo của story 11.6 lô B.** `asset://` thu hồi phạm vi khi đổi Tác phẩm (mục "Phạm vi asset protocol cấp lúc chạy chỉ nở" phía trên), quét tệp ảnh mồ côi lúc mở (mục "Tệp ảnh mồ côi ở lại trong `assets/`" và mục APPEND tương ứng phía trên), khoá đua APPEND/`replace_open_work` (Quyết định 20, Ice 2026-09-29) — cả ba có logic thuần đã kiểm đơn vị nhưng KHÔNG phép kiểm Rust nào đi qua một `tauri::AppHandle` thật (không `tauri::test`/`MockRuntime` trong crate). Kiểm tay: mở A rồi B, `asset://` của A thất bại rồi thành công lại khi mở lại A; một tệp mồ côi trong `assets/` mất sau khi mở; một lượt APPEND-đồng-thời vào cùng Tác phẩm vẫn giữ đủ ảnh. Chủ: Epic 11.
  → 🟡 2026-09-30 (Story 11.8) — thu hẹp còn hai phép kiểm tay: (1) một lượt APPEND đồng thời vào CÙNG Tác phẩm đang mở, trong khi mở lại chính nó, vẫn giữ đủ ảnh (dây `AppendInProgressGuard` đã có ca sự-hiện-diện: `project_wire.rs::an_append_into_the_open_work_registers_the_append_guard_while_its_images_are_written`; chưa đo hai lệnh chạy đồng thời thật); (2) trên bản dựng thật, `save_segment_targets` không đứng ở `state.lock()` trong lúc `glossary_pending_candidates` quét một Tác phẩm lớn (ca MockRuntime `glossary_wire.rs::the_pending_candidates_shell_releases_the_open_work_lock_while_it_scans` chỉ có một người chờ). Hai vế kia đã đóng: quét mồ côi lúc mở (`project_wire.rs`, xem mục "Tệp ảnh mồ côi ở lại") và thu hồi asset:// (quyết định 15, không còn thu hồi nữa). Chủ: Epic 11.
- **Xác nhận thật trên Windows: một đường dẫn `assets_dir` không-UTF-8 thật (không mô phỏng) trả đúng `MessageKey::SegmentAssetsDirNotUtf8`.** Rust fix + guard `#[cfg(unix)]` đã đóng ở Story 11.6 lô B (mục "`assets_dir` serialized via `to_string_lossy()`" phía trên); nửa Windows chưa ai dựng được một đường dẫn thật không-UTF-8 để đo. Chủ: B7.
- **Nghiệm thu tay trước khi Epic 11 đóng — kích cỡ nhóm dock sau một vòng hẹp rồi rộng (Story 11-7 lô A).** Ca D2 chỉ kiểm sổ sách với một `group.api` giả; happy-dom không đo được hình học và dockview có thể kẹp hay chia lại tỉ lệ khi `setSize` gặp nhóm anh em thay đổi. Kiểm tay trên bản dựng thật (macOS WKWebView): kéo một thanh chia ra tỉ lệ khác mặc định, thu hẹp rồi nới rộng cửa sổ, đọc `workspace_layout` trước và sau — phải giữ nguyên, kể cả sau thao tác người dùng kế tiếp; thử thêm ẩn/hiện panel không theo thứ tự LIFO. Chủ: Epic 11.
- **Nghiệm thu tay trước khi Epic 11 đóng — khung Cài đặt gom (Story 11-7 lô A).** Trên bản dựng thật: `⌘,` mở Cài đặt từ mọi bề mặt và đóng xong trả tiêu điểm về nút Cài đặt ở thanh tiêu đề; `glossary.settings.open` và `shortcuts.open` mở Cài đặt đúng mục; bảng phím tắt vẫn đọc được ở bề rộng 920px của khung (lớp phủ cũ rộng 1100px). Chủ: Epic 11.
- **Hạn mức 5000 ms mặc định của vitest làm ca đầu của các tệp nhập nặng hết giờ khi máy đang tải** (Story 11-7 lô A, lượt đầy đủ đầu tiên: `dialogAccessibleName`, `settingsFrame`, `glossaryMarksRefresh` 3.4b hết giờ lúc nạp nguội cùng lúc cargo chạy; ba tệp chạy riêng xanh hai lần, lượt đầy đủ thứ hai xanh). Không phải lỗi mã, chưa chỉnh. Nếu gặp lại ở CI, đo thời gian nhập nguội từng tệp rồi quyết định giữa nâng `testTimeout` và tách nạp. Chủ: Murat.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-a-shared-ui-foundation.md`
  summary: Bảy bề mặt `role="dialog"` còn lại chưa có tên khả truy cập (`SegmentHistoryOverlay`, `GlossaryManageOverlay`, `GlossaryQueueOverlay`, `AttributionOverlay`, `LookupDrawer`, `BilingualImportPreviewOverlay`, `ImportPreviewOverlay`; hai chỗ ở `ReadingMode.vue` chưa kiểm). Có từ trước Story 11.7; quyết #93 chỉ nêu ba lớp phủ.
  evidence: lượt review lô A 2026-09-29 (lớp Verification Gap) grep `role="dialog"` trong `src/` không kèm `aria-labelledby`; `dialogAccessibleName.test.ts` chỉ phủ năm bề mặt của lô A. Chủ: Sally.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-a-shared-ui-foundation.md`
  summary: Đổi một hợp âm MẶC ĐỊNH có thể làm cả bộ phím người dùng đã lưu không được áp: override trên đĩa giữ hợp âm vừa thành mặc định của lệnh khác (lô A: `Mod+Comma` sang `settings.open`) làm `createKeymap` ném và `installCommands` rơi về bộ mặc định (không xoá, có câu báo ở Cài đặt → Phím tắt). Chính sách rơi-cả-bộ có từ Story 1.20/1.21.
  evidence: đọc `commands/index.ts::installCommands` và `keys.ts::createKeymap`; `global.db` thật của Ice 2026-09-29 có 0 dòng phím tắt nên hôm nay không ai gặp. Cần chọn chính sách (giữ override, hay bỏ riêng dòng va chạm) trước lần đổi mặc định kế tiếp. Chủ: Ice.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-a-shared-ui-foundation.md`
  summary: Kích cỡ nhóm dock nhớ bằng pixel tuyệt đối lúc ẩn; nếu cửa sổ đổi cỡ trong lúc panel ẩn/gộp, `reapplySize` áp một cỡ cũ (chưa kiểm — dockview có thể kẹp lại).
  evidence: `WorkspaceDock.vue::groupSizeOf`/`reapplySize`; D2/D3 dùng cỡ giả và cửa sổ cố định nên không đo được. Kiểm cùng lượt tay của mục "kích cỡ nhóm dock sau một vòng hẹp rồi rộng": thu hẹp, nới ra một cỡ rộng KHÁC cỡ ban đầu, xem nhóm có tràn/đói không. Chủ: Epic 11.

## Deferred from: Story 11-7 lô B (2026-09-30)

- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-b-ai-module.md`
  summary: Nhánh `Err(BatchCallError::Panicked) => Err(batch_panicked_error())` của `wire::ai_translate_batch` và nhánh `JoinError` của lượt đơn chưa có ca nào chạy qua: chỉ hàm dựng lỗi được canh.
  evidence: khuôn `ai_translate_wire.rs` không tiêm được panic vào tác vụ chặn (nhà cung cấp cố định là `OpenAiChatClient`); gỡ hai lời gọi này thì bộ test vẫn xanh. Cần một điểm tiêm panic cho ca đơn lẫn ca lô. Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-b-ai-module.md`
  summary: Nghiệm thu tay trước khi Epic 11 đóng — bộ chọn tầng AI và xuất nhiều bộ prompt trên bản dựng thật (Story 11-7 lô B).
  evidence: chọn Toàn cục khi Work đang mở rồi lưu một trường, Work giữ nguyên; hộp thoại thư mục thật cho `prompt_set_export_many` với thư mục đã có `Tiên hiệp.prompt.md`; khối xuất nhiều bộ là danh sách ô chọn dưới các nhóm, không phải hai thẻ như `prompt-library.html`, Ice xem có chấp nhận không. Chủ: Epic 11.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-b-ai-module.md`
  summary: Bảng luật dùng chung `ai-config-validity.json` chưa có dòng nào cho ký tự trắng biên (U+FEFF là khoảng trắng của JS, U+0085 của Rust) nên hai bên có thể còn lệch ở `endpoint` và `trim`.
  evidence: đọc `str::trim` của Rust và `trim()` của JS ở mục luật hợp lệ đã đóng; chưa chạy phép đo nào cho hai ký tự này. Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-module-ai-co-lap-va-test-cuong-che-ranh-gioi.md`
  summary: Vế Windows của hai rủi ro mở Story 4.1 — `walk()` của `ai_boundary.rs` chưa từng chạy trên hệ tệp Windows thật, chỉ job `windows-2025` của CI chạm tới.
  evidence: tách khỏi mục "Hai rủi ro mở của Story 4.1" ở Story 11-7 lô B; không có mã cần đổi, cần đọc lượt CI Windows và ghi vào bảng nghiệm thu Windows. Chủ: B7.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-7-lo-b-ai-module.md`
  summary: `src/settingsState.ts` dòng ~93 ghép khoá bằng ba byte NUL THẬT trong template literal (không phải `\u0000`), nên git coi tệp là nhị phân: `git grep`/`git diff` im lặng bỏ qua nó (diff lô A chỉ ghi "Bin 19084 -> 14097").
  evidence: lượt review lô B tưởng `loadAiConfigSection` không có chỗ gọi vì `git grep` không thấy lời gọi ở `settingsState.ts:211`; `python3` đếm được 3 byte `\x00`. Sửa: thay bằng `\u0000`. Chủ: Amelia.

## Deferred from: retro Epic 11 → correct-course Story 11.8 (2026-09-30)

- source_spec: `_bmad-output/implementation-artifacts/epic-11-retro-2026-09-30.md`
  summary: F-R-3 — Khoá `OpenWorkState` bị giữ qua việc dài (append vào Tác phẩm đang mở tải ảnh; `glossary_pending_candidates` quét toàn Tác phẩm) trong khi wire segment đồng bộ; auto-save `save_segment_targets` có thể đứng ở `state.lock()`. Độ dài treo chưa đo — đo trước khi sửa.
  evidence: `commands/project/wire.rs:895-925`; `commands/glossary.rs:1147-1170`. Chủ: Story 11.8.
  → 🟡 2026-09-30 (Story 11.8) — Ice chọn sửa (quyết định 16): đo trước ở release, K=500 thuật ngữ, C=300 Chương x 4.000 ký tự, 20 lượt, không lớp từ điển, giữ khoá p95 ≈ 1,3 s (≥ 100 ms nên dừng, số đưa Ice). Nửa `glossary_pending_candidates` ĐÃ SỬA: `read_pending_snapshot` là phần duy nhất giữ `OpenWorkState`, `build_pending_candidates` (tra Hán Việt + đếm span) chạy sau khi nhả khoá; đo lại cùng công thức: hàm cũ giữ khoá p95 966 ms, vỏ mới người chờ p95 6 ms (mức chuẩn < 100 ms). Guard: `glossary_wire.rs::the_pending_candidates_shell_releases_the_open_work_lock_while_it_scans`; đối chứng: giữ guard qua `build_pending_candidates` ⇒ đỏ (chờ 2,36 s trên lượt quét 2,38 s). Còn hở: APPEND vào Tác phẩm đang mở giữ `OpenWorkState` qua tải ảnh (cấu trúc, chỉ ghi nhận); phần không mạng ở M=200 Chương x 4.000 ký tự đo p95 402 ms, chưa sửa. Chủ: Ice — quyết có tách nó hay chấp nhận; kiểm đồng thời thật với `save_segment_targets` nằm trong mục nghiệm thu tay Chủ: Epic 11.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-8-lo-a-rust-boundary-and-guards.md`
  summary: Phiếu #52 (Ice ký 2026-09-24: `asset://` chỉ một Tác phẩm mỗi lúc, thu hồi khi đổi) chưa được thi hành. `forbid_directory` của Tauri 2.11.5 không có phép ngược, nên thu hồi làm A → B → A mất ảnh của A tới khi khởi động lại. Quyết định 15b của 11.8 lô A tạm để phạm vi nở theo phiên.
  evidence: `commands/project/mod.rs` `replace_open_work` (không còn `forbid_directory`); tauri-2.11.5 `scope/fs.rs` (không có hàm gỡ cấm); `SECURITY-NOTES.md` §`assetProtocol.scope`. Hướng: URI scheme riêng gắn `OpenWorkState` cho ảnh Tác phẩm (đụng CSP, `tauri.conf.json`, hàm dựng URL ở webview), có thể cần AD mới. Chủ: Winston.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-8-lo-a-rust-boundary-and-guards.md`
  summary: `save_chapter_position` kiểm cặp `segment.id`/`chapter_id` không lọc `retired_at IS NULL`, nên một id câu đã về hưu vẫn được ghi vào `chapter_position` — cùng lớp lỗi F-R-6 mà 11.8 lô A vừa vá ở `unconfirm_edited_segments` và `save_segment_targets`.
  evidence: `src-tauri/src/commands/segment.rs:1642` (`SELECT COUNT(*) FROM segment WHERE id = ?1 AND chapter_id = ?2`); review lô A (V1). Nhẹ: `read_open_chapter_segments` có đường lùi khi vị trí trỏ vào câu về hưu. Có trước lô A. Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/spec-11-8-lo-b-webview-e2e-ci.md`
  summary: Không test nào chạy vị từ `isBlocked` thật của `main.ts` (`boot()`), nên gỡ `settingsOverlayIsOpen.value ||` (hay bất kỳ lớp phủ `aria-modal` nào) khỏi nó thì `Esc` trong Settings xoá tập điểm cắt mà suite vẫn xanh; từ quyết định 12 của 11.8 lô B, `isBlocked` là chỗ duy nhất chặn.
  evidence: `src/main.ts` ~:955-985 (lambda nội tuyến); `git grep -n isBlocked tests/frontend` chỉ ra comment; review lô B (G1). Hướng: tách vị từ ra hàm xuất được rồi bắn `keydown` thật (bẫy thứ tự khởi động, `src/AGENTS.md`). Có trước lô B. Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-4-khop-tuyet-doi-100.md`
  summary: The TM pre-fill on Chapter load writes `segment.target_text` without `Indexer::rebuild`, so Library search on target text misses pre-filled text until the next rebuild; flush, confirm and `promote_ai_translation` have the same gap.
  evidence: `src-tauri/AGENTS.md` says a new write path into `segment` must run `Indexer::rebuild`; `commands/segment.rs` has no `Indexer` use at all, while `core/library/indexer.rs` indexes `target_text`. Rule and existing writers disagree, so it is a design call. Chủ: Winston.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-5-khop-mo.md`
  summary: The four diff tokens' dark values (`#2b3a2a`/`#a9c99a`, `#3e2824`/`#e5867a`) were picked by the implementing agent, not signed; `DESIGN.md`'s colour table still lists 17 tokens per theme.
  evidence: Spec Decision Q4 says Sally signs the dark values; `src/tokens/tokens.json` and `scripts/check-tokens.mjs` now pin 21. Chủ: Sally.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-5-khop-mo.md`
  summary: In the real app, unverified: focus returning to the target cell after Esc in the fuzzy strip, the Zh row layout and diff colours, and `Mod+Alt+E` on Windows.
  evidence: happy-dom cannot show focus or layout; no e2e covers the strip. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-6-thuat-toan-khop-theo-ngon-ngu.md`
  summary: The ASCII-only En tokenizer of `core/matching` turns NFC `café` into `caf`, so a Glossary term `café` also hits a bare `caf` or `cafè`. NFD `café` becomes `cafe`, and its Glossary mark stops before U+0301, cutting a grapheme cluster.
  evidence: Glossary and TM agree, so parity holds (`tests/tm_contract.rs::glossary_and_tm_catch_exactly_the_same_variants_in_both_directions`, rows `café`/`cafe` and NFD/`cafe`). The behaviour predates Story 7.6 and belongs with the NFC/NFD family AD (§Deferred from: code review of 1-11b-duong-tra-cuu-tieng-anh). Chủ: Winston.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: `tm.concordance` defaults to `F3` and `Mod+Alt+N` (Ice, 2026-10-03). On macOS bare `F3` is Mission Control unless Fn is held or "standard function keys" is on, so it may never reach the webview; unverified on a real Mac.
  evidence: `src/commands/keys.ts` skips bare chords in typing zones (Editor cell ⇒ only `Mod+Alt+N`); macOS keyboard default for F3. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: The Concordance source-span highlight is drawn only in the plain source cell, not in the Hán Việt view (`SourceHanViet.vue` has its own pieces), and Esc does not clear it (chapter switch and segment replacement do).
  evidence: `GridPanel.vue` `concordance-source` class and `tmConcordanceCommandDeps.ts` watches; `tests/frontend/tmConcordanceHighlight.test.ts` covers the plain cell only. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: In the real app, unverified: F3 on a source-grid selection, the Concordance tab in the narrow-layout drawer, hit-row layout, the source highlight colour (`--color-surface-accent`) and and the not-found pointer.
  evidence: happy-dom cannot show focus or layout; no e2e covers the tab (spec Manual checks). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: `tm_concordance` reads every pair of both tiers per search and filters in Rust (no SQL prefilter, no index); only the Rust shape was measured against the spec's 100k-row figures, not the shipped command end to end in a release build.
  evidence: NFC and case-insensitive match is not expressible in SQLite; `core/tm/mod.rs::load_concordance_candidates`. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: `Mod+Alt+N` (`tm.concordance`) unverified on Windows, where Ctrl+Alt is AltGr on many layouts.
  evidence: no Windows real-app pass; CI runs no keyboard e2e. Chủ: B7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-7-concordance.md`
  summary: Unverified (review finding, maybe-false, medium if true): the `tm_concordance` wire holds `OpenWorkState` while reading every pair of both tiers, like `tm_fuzzy_matches`, and the dictionary not-found probe now runs it on every miss, so a flush or confirm may wait for that read.
  evidence: `commands/segment.rs::wire::tm_concordance` calls `prepare_tm_concordance` under the guard; settle by timing a confirm issued during a probe at 100k rows per tier in a release build. Chủ: Epic 7.
  → 🟡 2026-10-06 (Epic 7 retro R-4) — ĐÃ ĐO, không bằng cách bấm xác nhận mà bằng một luồng quan sát `try_lock` (khoảng cách thăm dò lớn nhất của luồng ấy: 14,5 ms): giữ khoá lâu nhất mỗi lượt của `tm_concordance` p50/p95/max = 163,4/170,8/183,5 ms (toàn bộ là `prepare_tm_concordance` đọc hai tầng; cả lượt gọi, kể cả chấm điểm sau khi nhả khoá: 733/779/794 ms). ≥ 100 ms ⇒ giữ mở, không sửa ở lượt này, số mang tới Ice. Điều kiện: bản release `--features nfr-bench`, macOS 15.8.1, Intel i9-9980HK 16 luồng, 64 GB, commit `bc4b41d` + cây bẩn của R-4 (`working_diff_sha256` trong `environment.txt`), 100.000 cặp `tm_unit` mỗi tầng, Chương 300 segment, 20 lượt, tải máy 7,9 trước và 10,2 sau (máy còn việc khác chạy), đo 2026-10-06. Bằng chứng: `_bmad-output/implementation-artifacts/e7-r4-ban-do/` (`raw-result.json`, `environment.txt`; `summarize.mjs` dựng lại bảng). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-8-nhieu-ban-dich-cho-cung-mot-cau-nguon.md`
  summary: In the real app, unverified: the exact-source list layout in the strip slot (8em date column, long lists with no cap), the "Đang dùng" mark, digits 4–9, and Mod+Alt+E focus and Esc with the exact list showing.
  evidence: happy-dom cannot show layout or focus; `tests/frontend/tmFuzzyStrip.test.ts` covers state and dispatch only. Chủ: Epic 7.
  → 🟡 2026-11-13: nhãn "Đang dùng" đã gỡ (Ice chọn B, `plan-tm-bo-de-xuat-dang-dung.md`), bản dịch đang dùng nay bị bỏ khỏi danh sách nên vế đó hết đối tượng. Còn hở: bố cục danh sách, phím số 4–9, tiêu điểm Mod+Alt+E và Esc. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-9-quan-ly-translation-memory.md`
  summary: In the real app, unverified: the TM management overlay opened from the command palette (no default chord), its layout with long sources and the health strip, Tab order to the filter fields and the push and bulk-delete buttons, focus return after Esc, and list latency at 100k pairs per tier. 🔵 2026-10-05: the overlay opens from the title-bar button (`src/App.vue` `data-tm-manage-open`, `tm.manage.open` with no default chord), not a command palette; the repo has none.
  evidence: happy-dom cannot show layout or focus; `tests/frontend/tmManage.test.ts` covers state and dispatch only; `tm_list_pairs` latency was measured only by a probe before the code existed (spec Design Notes). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-9-quan-ly-translation-memory.md`
  summary: `main.ts::boot()` wiring is untested for every overlay: removing `...tmManageCommandDeps()` or the `tmManageOverlayIsOpen` line in `isBlocked` leaves the suite green (same for the Glossary, Settings and other overlay entries).
  evidence: tests install deps factories directly and attach the keymap without `isBlocked`; no test reads the predicate. Settle with a boot harness or a source-scanning case. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-9-quan-ly-translation-memory.md`
  summary: Overlay sub-commands (`tm.manage.*`, and the Glossary manage/queue ones alike) are listed as bindable in Settings, but a binding never fires: `main.ts::isBlocked` swallows chords while the overlay is open and the handlers do nothing while it is closed.
  evidence: `shortcutsState.ts:139` lists the whole registry; `tmManageState.ts` handlers return while closed. Decide: hide overlay-only commands from Settings, or let them through the block. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-9-quan-ly-translation-memory.md`
  summary: `tm_list_pairs` releasing `OpenWorkState` before filtering, grouping and sorting has no guard; moving `score_tm_list` inside the lock keeps every case green.
  evidence: no test observes lock hold time; `tm_concordance` has the same gap. Settle with a probe that takes the lock from another thread during a listing at 100k pairs per tier. Chủ: Epic 7.
  → 🟡 2026-10-06 (Epic 7 retro R-4) — probe đã có (luồng quan sát `try_lock` trong `mod nfr_bench` của `lib.rs`): giữ khoá lâu nhất mỗi lượt của `tm_list_pairs` p50/p95/max = 156,9/172,4/174,1 ms (cả lượt gọi: 604/653/702 ms; `total_pairs` 200.000). ≥ 100 ms ⇒ giữ mở, mang số tới Ice. Phần "không ca nào canh thời gian giữ khoá" (đưa `score_tm_list` vào trong khoá vẫn xanh) vẫn chưa có guard. Điều kiện: bản release `--features nfr-bench`, macOS 15.8.1, Intel i9-9980HK 16 luồng, 64 GB, commit `bc4b41d` + cây bẩn của R-4 (`working_diff_sha256` trong `environment.txt`), 100.000 cặp `tm_unit` mỗi tầng, Chương 300 segment, 20 lượt, tải máy 7,9 trước và 10,2 sau (máy còn việc khác chạy), đo 2026-10-06. Bằng chứng: `_bmad-output/implementation-artifacts/e7-r4-ban-do/` (`raw-result.json`, `environment.txt`; `summarize.mjs` dựng lại bảng). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-10-xuat-va-nhap-tmx.md`
  summary: In the real app, unverified: the Rust save and pick dialogs for TMX, the exchange block and import preview layout, focus return to "Nhập TMX", and an exported file opened in OmegaT or another CAT tool (epic AC "đọc được các cặp").
  evidence: happy-dom cannot show dialogs, layout or focus; `tmx_contract.rs` checks the file with an independent quick-xml walk only. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-10-xuat-va-nhap-tmx.md`
  summary: The `tmImportOverlayIsOpen` line added to `main.ts::isBlocked` is unguarded: removing it leaves the suite green and global chords fire behind the modal import preview.
  evidence: same class as the 7.9 item on `main.ts::boot()` wiring; no test reads the predicate. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-11-smart-rag-uu-tien-cap-cua-chinh-nguoi-dung.md`
  summary: In the real app, unverified: Xem prompt listing mixed own and others' TM pairs with tier, percent and the reference tag; the two-count summary after a single and a batch translate; whether the model actually treats the reference-labelled pairs as reference style.
  evidence: happy-dom covers the rendering and the refresh watcher with mocked IPC only; no test sends a real prompt to a model. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-7-11-smart-rag-uu-tien-cap-cua-chinh-nguoi-dung.md`
  summary: The `OpenWorkState` hold of a batch prepare with `{{tm_similar_segments}}` is unmeasured; Q4's ≈ 0.5 s per sentence at 100,000 pairs per tier is borrowed from the 7.5 strip scan, and that TM is read once per batch is not observable by any test.
  evidence: `prepare_batch_call` scores every sentence under the lock (Q4 A); settle with a release run of a 100-sentence batch at 100k pairs per tier, timed, plus a read counter if one is wanted. Chủ: Epic 7.
  → 🟡 2026-10-06 (Epic 7 retro R-4) — ĐÃ ĐO một lô 100 câu, 20 lượt: giữ khoá lâu nhất mỗi lượt của `ai_translate_batch` p50/p95/max = 81,9/220,4/254,0 giây (≈ 0,8 s mỗi câu ở p50; con số 0,5 s mỗi câu của Q4 là mượn từ dải 7.5 và thấp hơn số đo). Khoá nhả trước lượt gọi mạng (endpoint `127.0.0.1:1` lỗi ngay sau đó, `provider_unreachable` 20/20). Lượt dao động mạnh (p50 82 s, max 254 s) theo tải máy, khoảng cách thăm dò lớn nhất 1,76 s, không lượt nào chạy trên máy rảnh nên chưa có số sạch (Ice nhận số này 2026-10-06); ở một lượt đo trước trên cùng bản dựng với luồng quan sát ngủ 0,5 ms (độ phân giải thô, bỏ) khoảng 106–185 s. Quần thể không có cặp nào gần giống câu nào (`similar_segments` = 0), nên phần ghép khối TM vào prompt chưa được đo; bộ đếm lần đọc TM không thêm. ≥ 100 ms ⇒ giữ mở, mang số tới Ice. Điều kiện: bản release `--features nfr-bench`, macOS 15.8.1, Intel i9-9980HK 16 luồng, 64 GB, commit `bc4b41d` + cây bẩn của R-4 (`working_diff_sha256` trong `environment.txt`), 100.000 cặp `tm_unit` mỗi tầng, Chương 300 segment, 20 lượt, tải máy 7,9 trước và 10,2 sau (máy còn việc khác chạy), đo 2026-10-06. Bằng chứng: `_bmad-output/implementation-artifacts/e7-r4-ban-do/` (`raw-result.json`, `environment.txt`; `summarize.mjs` dựng lại bảng). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-e7-r2-nap-chuong-khong-hong-vi-tm.md`
  summary: A `tm_unit` row with an unknown origin still fails Fuzzy, Concordance, RAG, TM management and TMX export; only the Chapter-load pre-fill now degrades.
  evidence: shared row mapping `core/tm/mod.rs:188-194` and `:426-428` raises `UnknownOrigin`, surfaced by `tm_lookup_failed` (retryable, but retrying never succeeds). Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/spec-e7-r3-thu-hep-khoa-openworkstate-tm.md`
  summary: The dialog commands `tm_export_tier`/`tm_open_import_preview` are not driven by any test; only their post-dialog helpers `wire::export_tier_to`/`wire::open_import_preview_from` are, so a lock put back into a command body would go unseen.
  evidence: the dialog cannot run in MockRuntime; settle in the real app (export and import a large Global TMX while typing in an open Work) or by injecting the picked path. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-e7-r3-thu-hep-khoa-openworkstate-tm.md`
  summary: Two races are untested: the confirm shell's Global→Work fall-through between `tm_pending_import_tier` and the lock, and a Work plan that survives a close because `clear_pending_tmx_import_for_work` hit a busy lock; the `work_id` check is the only backstop.
  evidence: neither can be forced without a test hook in `commands/tm.rs::wire`; the pure halves are covered in `tmx_contract.rs`. Chủ: Amelia.
- source_spec: `_bmad-output/implementation-artifacts/epic-7-retro-2026-10-05.md`
  summary: In the real app, unverified: the 7.4 Chapter-load pre-fill (a `tm-rule` bar on the pre-filled Segment, it stays unconfirmed, no `SegmentVersion` is created, and the translation origin is kept when the user confirms without editing).
  evidence: no automated test can see the pre-filled Segment as a person does; Ice runs one real-use pass before Epic 7 closes. Pointer: `commands/segment.rs::fill_exact_tm_matches`. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-7-retro-r-4-measure-openworkstate-hold.md`
  summary: Single-sentence AI translate and Xem prompt (`ai_prompt_assemble`) re-read the whole TM of both tiers on every click while they hold `OpenWorkState`, with no cache across calls (the batch has `TmRowsCache`).
  evidence: `prepare_translate_call` in `commands/aitranslate.rs` and `ai_prompt_assemble` in `commands/aiprompt.rs` assemble under the guard. Chủ: Epic 7.
  → 🟡 2026-10-06 (Epic 7 retro R-4) — giữ khoá lâu nhất mỗi lượt p50/p95/max: `ai_translate_segment` 616,4/688,9/698,5 ms (khoá nhả trước lượt gọi mạng); `ai_prompt_assemble` 3,40/4,45/4,65 s, nhưng số này là của tải máy: lượt 1–7 giữ 588–663 ms với khoảng thăm dò ≤ 6,7 ms (khớp `ai_translate_segment`, cùng bước lắp), từ lượt 8 khoảng thăm dò nhảy lên 38–88 ms cùng lúc thời gian giữ lên 1,08–4,65 s, tức luồng quan sát bị đói CPU; lô 7-11 chạy sau đó chịu cùng tải. ≥ 100 ms ⇒ giữ mở, mang số tới Ice. Quần thể không có cặp gần giống nên khối TM trong prompt rỗng. Điều kiện: bản release `--features nfr-bench`, macOS 15.8.1, Intel i9-9980HK 16 luồng, 64 GB, commit `bc4b41d` + cây bẩn của R-4 (`working_diff_sha256` trong `environment.txt`), 100.000 cặp `tm_unit` mỗi tầng, Chương 300 segment, 20 lượt, tải máy 7,9 trước và 10,2 sau (máy còn việc khác chạy), đo 2026-10-06. Bằng chứng: `_bmad-output/implementation-artifacts/e7-r4-ban-do/` (`raw-result.json`, `environment.txt`; `summarize.mjs` dựng lại bảng). Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-7-retro-r-4-measure-openworkstate-hold.md`
  summary: The OS keychain read (`keychain::read()`) happens inside `prepare_translate_call` and `prepare_batch_call` while `OpenWorkState` is held, so a slow or prompting keychain stalls a flush or confirm; it is not timed and has no number.
  evidence: Ice chose not to time it (Q2=A, 2026-10-05): under `nfr-bench` `keychain::read()` returns a dummy key, so the R-4 numbers exclude it. Fix shape if wanted: read the key before taking the guard. Chủ: Epic 7.
- source_spec: `_bmad-output/implementation-artifacts/spec-epic-7-retro-r-5-tm-honest-scope-and-tmx-ownership.md`
  summary: Real-app check of R-5 not yet run: import a TMX holding a `self` pair with "Tệp này là bản dịch của tôi" off, then filter TM management by `other` (the pair is there); tick it on a second file (lands `self`); filter tier = Work on a pair also in Global and open edit/delete (the hidden-copies note shows 1).
  evidence: only a person can see the overlay text and checkbox in the packaged app; Rust and vitest guards cover the logic. Chủ: Epic 7.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-pham-vi-xuat-plan.md`
  summary: Real-app check of 8-2 not yet run: open Xuất from the title bar, pick a scope, press "Chọn thư mục…" (the OS folder dialog must open without "Not Responding" and cancelling must keep the old folder), Tab through every control, and look at the Word-like block next to a real `.docx` in Word.
  evidence: only a person can see the OS dialog and the Word look in the packaged app; Rust and vitest guards cover counts, warning and contrast arithmetic. Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-xuat-docx-bang-hai-cot-theo-segment-plan.md`
  summary: Real-app check of 8-3 not yet run: export a Work with an omitted segment, an untranslated segment and a multi-paragraph target, then open the `.docx` in Microsoft Word and in LibreOffice (table not broken, one row per segment, empty right cell kept, paragraph gaps visible) and let a reviewer edit one right cell.
  evidence: only a person can open the file in Word or LibreOffice; `core::docx` reads it back to the same rows and paragraph counts, which says nothing about how either program renders it. Chủ: Epic 8.

## Deferred from: rà các plan in-progress (2026-10-07)

- 🔴 **`store_contract::the_wal_stops_growing_once_it_crosses_the_threshold` vẫn đỏ trên CI: 7/17 lượt CI đỏ từ 2026-09-16 tới 2026-10-06 là ca này.** Lượt push `9d5e27c` (run 37489737293) đỏ cả `macos-26` lẫn `windows-2025`; lượt lịch đêm cùng commit (37539268051) xanh. Mệnh đề *có trần* xanh, mệnh đề *chững lại* đỏ: Windows **+832.240 B, cùng một con số ở ba lượt** (37489737293 · 36934046809 · 35943564794) nên có thể không phải biến động nhịp; macOS +4.120 B và +20.600 B. Bốn lượt đỏ còn lại: 35658307292 · 35534874121 · 35390781942 · 35148735115; thêm 36059125872 đỏ ở ca cùng họ `an_idle_pause_triggers_one_passive_checkpoint`.
  Vì sao đáng giữ: mục *"hồi quy của tầng Store, hay biến động runner?"* ở trên đóng bằng cảnh báo pre-push, không đo nguyên nhân; một cổng đỏ khoảng mỗi tuần một lần dạy người đọc bỏ qua màu đỏ, và lượt đỏ thật của tầng Store sẽ lẫn vào.
  Chủ: Ice — chọn đo nguyên nhân (`walRestartLog` theo nhịp runner, con số Windows lặp lại) hay đổi hình dạng mệnh đề; không nới dung sai theo phản xạ (thông điệp assert của ca đã dặn).
  → 🔵 2026-10-12: thêm run 38206358728 trên `44653f1`, lượt thử 1 Windows đỏ đúng mẫu này với +78.280 B (khác con số +832.240 B lặp lại trước đây), mệnh đề *có trần* xanh; chạy lại riêng job Windows (lượt thử 2) xanh.
  → 🔵 2026-10-22: ba lượt push nữa đỏ đúng mẫu, mệnh đề *có trần* xanh ở cả ba: run 39637282641 (`a304dc9`) +247.200 B; run 39710746986 (`b9e97f1`) lượt thử 1 +832.240 B, lượt thử 2 qua `cargo test` nhưng job bị huỷ ở trần 60 phút; run 39723473604 (`fde834e`) lượt thử 1 +832.240 B (đợt hai `settled=false`). Ca này nay là thứ duy nhất chặn lượt CI xanh mà `release.yml` đòi trước khi phát hành `v0.1.0`.
  → 🟡 2026-10-22: Ice chọn đo nguyên nhân rồi sửa nhịp ca test. Nguyên nhân: luồng checkpoint chờ bằng `Condvar::wait_timeout_while(3 ms)`, Windows làm tròn lên nhịp hệ thống ~15,6 ms, dài hơn `thread::sleep(10 ms)` giữa hai lượt ghi, nên điều kiện "checkpoint chép xong trước lượt ghi kế" đảo. Số đo (macOS, máy Ice): bỏ giãn nhịp thì đỉnh sau đợt một = 836.392 B, trùng từng byte đỉnh đợt một của lượt Windows đỏ trên `b9e97f1`. Sửa: `write_blobs_paced_by_checkpoint` chờ một lượt PASSIVE trọn vẹn sau mỗi lượt ghi quá ngưỡng, dung sai giữ 0; đối chứng gỡ vế (b) của `checkpoint.rs` đỏ ở lượt ghi 0 sau 5 s. Còn thiếu: lượt `windows-2025` xanh trên mã mới.
  Chủ: Ice.
- source_spec: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-no-khop-tm-tu-retro-epic-7-plan.md`
  summary: Refuse characters XML 1.0 cannot represent (below 0x20 except tab, LF, CR; U+FFFE, U+FFFF) when a pair enters a TM tier, so no stored pair is one the TMX export must leave out.
  evidence: Story 8.17 leaves such pairs out of the export and counts them (Ice, option A); this is the option D that was split off. Entry paths: segment confirm, `push_copies_to_global`, TMX import.
  Chủ: Ice.
- source_spec: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/epic-cau-noi-reviewer.md`
  summary: `e2e/specs/hanviet-segmenter-webkit.e2e.mjs` case ② is red on Ice's Mac: both syllables of the fixture word read `·` (no Hán Việt reading), so the U+2060 clause is never reached; cases ① and ③ are green.
  evidence: same red on `adb934f` (twice) and on `9d5e27c` (pre-Epic 8, fresh worktree) with WebKit 605.1.15, macOS 15.8.1, 2026-10-08; CI nightly `37539268051` at `9d5e27c` green. Ruled out: Epic 8 commits (none touch the Hán Việt path), user config (wdio gives a temp `$APPDATA`), dictionary files (sha256 equal `dict-manifest.toml`). Cause not found; not an Epic 8 regression.
  Chủ: Ice.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-xuat-docx-mot-khoi-theo-oan-cho-ang-bai-plan.md`
  summary: Dán thật tệp `.docx` một khối của 8.4 sang trình soạn thảo website (WordPress/Blogger...) chưa được ai làm: bảng một hàng không viền, ô nhiều đoạn, ảnh theo link hoặc theo đường dẫn; kiểm đoạn không dính, không còn viền, ảnh hiện.
  evidence: maybe-false — tests chỉ đọc lại XML của tệp, không có trình soạn thảo thật nào tham gia; cần Ice dán một tệp xuất từ Tác phẩm có ảnh vào ít nhất một trình soạn thảo và xem kết quả.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-xuat-md-va-text-thuan-plan.md`
  summary: Chưa ai mở tệp `.md` của 8.6 trong trình xem Markdown thật: ảnh theo link, ảnh theo file (đích `<Tác phẩm-anh/…>` có khoảng trắng), dòng chú thích nghiêng, chữ đã escape.
  evidence: maybe-false — repo không có bộ phân tích CommonMark nào; test chỉ so chuỗi viết tay. Cần Ice xuất một Tác phẩm có ảnh ra `.md` ở cả hai chế độ và mở bằng ít nhất một trình xem.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-xuat-md-va-text-thuan-plan.md`
  summary: Xuất `.md`/`.txt` (và `.docx` một khối của 8.4) khi mọi Chương trong phạm vi chưa có câu dịch nào và không có ảnh vẫn ghi một tệp rỗng và báo thành công.
  evidence: màn hình chỉ cảnh báo số câu chưa dịch trước khi xuất; `render_text` trả `""` và `export_text` vẫn ghi tệp. Cần quyết: chặn bằng lỗi có tên, hay giữ tệp rỗng kèm cảnh báo hiện có.
  Chủ: Ice.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-khoi-ghi-nguon-plan.md`
  summary: Chưa ai mở bản xuất có khối ghi nguồn của 8.7 trong Word hoặc LibreOffice để xem khối hiện thành bốn dòng trước tiêu đề Chương, cũng chưa ai bôi cột phải của `.docx` một khối rồi dán sang trình soạn thảo web để xem khối có lẫn vào phần dán không.
  evidence: test chỉ đọc lại XML bằng `core::docx::read_docx`; cách một chương trình thật hiển thị ngắt dòng `TextWrapping` và vùng bôi thì chỉ người làm mới thấy.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-nhap-lai-file-reviewer-a-sua-plan.md`
  summary: Chưa ai nhập một tệp Word thật đã sửa trong Word (hai cột, có ảnh, có ô sửa) qua nút "Nhập bản reviewer" ở thanh tiêu đề; test chỉ dựng tệp bằng hàm xuất của 8-3/8-5/8-6 và đọc lại bằng `core::docx`.
  evidence: Word ghi lại XML khác bản xuất (run tách, thuộc tính `w:rsid`, ô gộp); chỉ lượt dùng thật mới cho biết bộ khớp còn nhận ra Chương.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-nhap-lai-file-reviewer-a-sua-plan.md`
  summary: Thông báo "Chương đã đổi sau lúc nhập" khi `read_review_copy` trả `Stale` chưa có chỗ hiển thị; Review Mode (8-11) phải bắt `ReviewCopyError::Stale`, không đọc nó như danh sách rỗng.
  evidence: 8-9 chỉ dựng hàm đọc có lỗi kiểu và màn xem trước; chưa có giao diện nào đọc bản reviewer.
  Chủ: Epic 8.
  → 🟡 2026-10-09 (Story 8-11) — lời báo `Stale` đã có: Review Mode báo "Chương đã đổi sau lúc nhập" và mời nhập lại, không vào bố cục. Vế "bản reviewer của Chương bị gộp đã bị bỏ" (AD-52 ⑤) không đọc ra được từ lược đồ; cần bổ sung AD-52 và một migration. Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-segment-alignment-may-khop-nguoi-sua-plan.md`
  summary: Lớp phủ nối tay của 8-10 xếp segment chưa khớp tách khỏi hàng reviewer chưa khớp, không đặt cạnh nhau theo khoảng giữa hai neo như mockup `review-mode.html`; chưa biết cách xếp này có làm việc nối tay khó trên Chương thật không (medium nếu có, chưa xác minh).
  evidence: chưa ai dùng lớp phủ trong ứng dụng thật với một bản reviewer thật; test chỉ kiểm con trỏ và lệnh. Một lượt dùng thật trên Chương có nhiều mục chưa khớp sẽ trả lời; 8-11 nhúng lại nội dung này nên sửa ở đó cũng được.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-segment-alignment-may-khop-nguoi-sua-plan.md`
  summary: Chưa ai chạy alignment 8-10 trong ứng dụng thật: nhập một bản reviewer đã sửa, mở lớp phủ nối tay từ màn "đã nhập" và từ nút thanh tiêu đề, rồi nối, bỏ qua và tách chỉ bằng bàn phím (↑↓, Space, ↵, S, U, Esc) đến khi Chương báo đã xử lý xong.
  evidence: test frontend gọi lệnh qua bộ đăng ký trong jsdom; focus thật, bẫy Tab và độ trễ trên Chương lớn (danh sách nhóm không ảo hoá) chỉ thấy trong ứng dụng.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-review-mode-bo-cuc-hai-cua-so-side-by-side-plan.md`
  summary: Chưa ai mở Review Mode trong ứng dụng thật (WKWebView): focus vào panel trái lúc mở và về panel cũ lúc đóng, dock Workspace giữ nguyên cuộn và kích thước sau khi đóng.
  evidence: vitest chạy dockview dưới happy-dom, không tính layout và không có focus thật; `visibility: hidden` của dock Workspace chỉ đo được bằng mắt.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-diff-boi-mau-an-van-ban-goc-plan.md`
  summary: Chưa ai xem Review Mode có tô diff trong ứng dụng thật (WKWebView): chữ tô `diff-*` đọc được ở hai theme, cuộn theo cặp khớp trên Chương dài, Alt+↓/Alt+↑ đưa khác biệt vào tầm nhìn.
  evidence: vitest dưới happy-dom không tính layout; tương phản nền 1,12–1,29:1 nên gạch chân/gạch ngang chỉ đánh giá được bằng mắt.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-chap-nhan-tung-thay-oi-plan.md`
  summary: Chưa ai chấp nhận hay bỏ qua thay đổi của reviewer trong ứng dụng thật (WKWebView): focus sau khi bấm nút, khối hỏi lại khi đè bản nháp, và segment hiện "chưa xác nhận" trong Editor sau khi đóng Review Mode.
  evidence: vitest chạy dưới happy-dom và chỉ kiểm lời gọi `replaceEditorSegment` qua mock; Alt+Enter/Alt+Backspace trên bàn phím macOS thật chưa thử.
  Chủ: Epic 8.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-duong-nhap/tickets/story-nhap-song-ngu-tu-bang-docx-plan.md`
  summary: Chưa ai nhập song ngữ một `.docx` thật có hai bảng trong ứng dụng thật (WKWebView): bộ chọn bảng hiện "Chưa chọn bảng", nút xác nhận khoá, chọn bảng thì xem trước đổi sang hàng của bảng đó, bộ chọn bảng mã bị ẩn.
  evidence: test Rust dựng `.docx` bằng `docx-rs`, chưa thử tệp Word thật; vitest chạy lớp phủ dưới happy-dom với lệnh Tauri giả.
  Chủ: Epic 6.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-tracer-quet-chinh-ta-va-ngu-phap-mot-segment-gach-chan-ngay-plan.md`
  summary: Chưa ai chạy ⌘P quét một segment có lỗi cố ý với AI thật trong ứng dụng thật: gạch chân hiện dưới đúng cụm, dải trạng thái (đang quét, Huỷ, số phát hiện, token, chi phí, mời cấu hình), gõ sửa thì gạch chân mất.
  evidence: e2e chỉ dựng Range và vẽ bằng hàm thật trên ô thật; không chạy lệnh vì `__TAURI_INTERNALS__.invoke` bị đóng băng và quét thật cần ghi khoá API vào keychain của Ice; đường lệnh và watcher chỉ có vitest.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-ad-53-luot-ghi-khi-chap-nhan-e-xuat-cua-proofreader-va-chu-k-plan.md`
  summary: Chữ ký ghi nhớ của AD-53 mục 7 chứa loại do model gán, nên một cụm bị gọi chính tả rồi ngữ pháp ở hai lượt quét thì đổi khoá và báo lại (FR84); chữ ký loại 9.2 chỉ mang văn bản đích, không mang cụm nguồn.
  evidence: AD-53 mục 1 ⚠️; reviews/review-ad-53-recheck-2026-10-10.md mục 5; không có dữ liệu dùng thật để đo tần suất.
  Chủ: Story 9.8.
  → 🟡 2026-10-12: một lượt quét không làm xảy ra đổi loại; công cụ đo báo động giả chỉ cho cận dưới (`crossKindPairs`). Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-quet-mot-chuong-hoac-vung-chon-chi-khi-uoc-goi-plan.md`
  summary: Dải proofreader chưa hiện ước tính chi phí trước khi bấm quét Chương hoặc vùng chọn (mockup có, AC của 9.3 không có; dịch theo lô cũng chưa có).
  evidence: `proofreader.html:300-302`; bộ chọn ba ô chỉ hiện số câu.
  Chủ: Sally.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-quet-mot-chuong-hoac-vung-chon-chi-khi-uoc-goi-plan.md`
  summary: Gộp vào mục ⌘P với AI thật ở trên: chưa ai quét cả Chương hoặc vùng chọn với AI thật trong ứng dụng thật (bộ chọn, tiêu điểm trả về, gạch chân qua nhiều ô, huỷ giữa lô, tổng token/chi phí, chất lượng lô 20 câu).
  evidence: 9.3 chỉ có test Rust với provider giả và vitest; không có e2e vì e2e không giả provider; màu và bố cục bộ chọn chưa thấy trong cửa sổ thật.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-xu-ly-tung-phat-hien-dai-goi-y-chap-nhan-bo-qua-phat-hien-ke-plan.md`
  summary: Chưa ai chấp nhận, hoàn lại và duyệt F8 trên Chương thật trong ứng dụng thật (dải ở khe StatusBar, văn bản đổi đúng khoảng, gạch chân dời đúng, hoàn lại LIFO, xuất xứ sau chấp nhận).
  evidence: 9-4 chỉ có test Rust với cơ sở dữ liệu thật, vitest và e2e underline; e2e không giả provider nên không có phát hiện thật để bấm; F8 không chạy trong ô gõ vì `keys.ts` bỏ phím trần.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-gach-chan-luon-song-hoan-chinh-cho-ca-hai-loai-plan.md`
  summary: Chưa ai gõ phím thật, Telex và autocorrect trong ô có gạch chân span rồi ⌘Z/⇧⌘Z trong ứng dụng thật: undo có ra đúng văn bản, gạch chân có vẽ lại sau mũi tên và sau dán bị chặn, IME không mất chữ.
  evidence: e2e chỉ giả `keydown`/`CompositionEvent` (sự kiện không tin cậy) và `execCommand('undo')`; `browser.keys` không gõ được vào ô.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-gach-chan-luon-song-hoan-chinh-cho-ca-hai-loai-plan.md`
  summary: Cờ `composing` của `GridPanel.vue` chỉ xoá ở `compositionend`; ô bị dựng lại hay mất focus giữa composition mà không có `compositionend` thì mọi lượt vẽ gạch chân proofreader sau đó bị bỏ im lặng.
  evidence: chưa kiểm (maybe-false, medium nếu đúng); cần Telex thật, đổi segment hoặc Chương giữa lúc đang gõ dấu rồi quét lại.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-gach-chan-luon-song-hoan-chinh-cho-ca-hai-loai-plan.md`
  summary: Vẽ lại gạch chân sau `keydown` bằng `setTimeout(0)` dựa vào `beforeinput`/`input` của phím thật chạy cùng task; nếu không, span bọc lại trước khi chữ vào và ⌘Z làm hỏng văn bản như review 1 của 9.5.
  evidence: chưa kiểm (maybe-false, medium nếu đúng); e2e chỉ có `keydown` giả + `execCommand`, cần gõ phím thật rồi ⌘Z trên ô có gạch chân.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-bo-qua-co-ghi-nho-plan.md`
  summary: Chưa ai thử trong ứng dụng thật trên một Chương: "Không phải lỗi", quét lại (phát hiện không hiện, dải ghi số bị lọc), gộp hai câu rồi quét lại, mở "Chỗ đã bỏ qua", bỏ một mục, "Xoá toàn bộ" (lần bấm đầu không xoá), và hàng `proof_scan` sau mỗi lượt quét xong.
  evidence: e2e không giả được provider AI; vitest giả `invoke`, cargo test không qua webview. Id Tác phẩm cho `scan_record` đến từ `openWorkIdentity.ts` (đặt ở hai điểm tạo/mở Tác phẩm), chưa thử trên đường tạo từ nhập ghép Chương.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-ai-proofreader/tickets/story-o-ty-le-bao-ong-gia-plan.md`
  summary: Chưa có số đo tỷ lệ báo động giả thật (FR81): Ice quét một Chương, xử lý hết, chạy `scripts/measure-proofread-false-alarm.mjs`, ghi khối vào `measurements-bao-dong-gia.md`.
  evidence: công cụ và test đã dựng; số chỉ có từ lượt dùng thật, agent không tạo được.
  Chủ: Epic 9.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-khung-app-thanh-tieu-e-ba-tab-va-cong-cu-plan.md`
  summary: Chưa ai thử trong ứng dụng thật trên macOS: mở `Công cụ ▾` bằng bàn phím (Enter, mũi tên, Enter, Escape) rồi đóng lớp phủ và xem tiêu điểm về `Công cụ ▾`; thử `⌘N` từ Workspace và Chế độ đọc; xem trạng thái "Chương N · đã quét M câu" sau một lượt quét thật.
  evidence: e2e không tự kích hoạt nút bằng phím trên WKWebView; không giả được provider AI để quét một Chương.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-library-dai-tren-luoi-bon-cot-form-nhap-trang-thai-rong-plan.md`
  summary: Thẻ Tác phẩm ghi "sửa … trước" từ `updated_at` của chỉ mục Library, chỉ tươi tới lượt ghi `meta.json` gần nhất (tạo Tác phẩm, đổi trạng thái Chương, quét lại); sửa câu thuần không làm mới nó.
  evidence: `core/library/meta.rs` 285–293 (`rebuild_from_store`); đóng cần một AD mới cho chỗ ghi `meta.json` thứ ba (ví dụ khi đóng Tác phẩm). Mục ✅ 2026-09-23 về MAX(updated_at) không đóng vế này.
  Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-library-dai-tren-luoi-bon-cot-form-nhap-trang-thai-rong-plan.md`
  summary: Chưa ai nhìn Library mới trong app thật trên macOS: dải trên, lưới bốn/ba/hai cột khi kéo cửa sổ, bìa vuông ở bốn cột, nền lớp phủ nhập, và `⌘N` rồi Escape trả tiêu điểm về nút `Nhập tài liệu`.
  evidence: e2e chỉ đo số cột và tiêu điểm qua driver (ô tìm phải focus bằng JS); không phép đo nào thấy hình dạng.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-library-bao-cao-sau-quet-tim-lai-mo-coi-mo-thu-muc-tac-pham-plan.md`
  summary: Chưa ai thử trên bản đóng gói macOS: `Mở thư mục` mở Finder đúng thư mục `.atproj` (qua `tauri-plugin-opener`), và `Tìm lại…` qua hộp thoại chọn thư mục thật đưa một mục mồ côi về lưới.
  evidence: test chỉ chạy bộ mở giả và đường dẫn chọn sẵn; hộp thoại gốc và Finder nằm ngoài tầm driver e2e.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-library-bao-cao-sau-quet-tim-lai-mo-coi-mo-thu-muc-tac-pham-plan.md`
  summary: Chưa ai thử trên Windows: `Mở thư mục` mở Explorer đúng thư mục `.atproj` (đường dẫn có dấu tiếng Việt), và `Tìm lại…` qua hộp thoại thật.
  evidence: CI Windows chỉ chạy test với bộ mở giả; không có lượt dùng thật trên Windows.
  Chủ: B7.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-danh-sach-chuong-nhom-trang-thai-chon-nhieu-thanh-hanh-ong-plan.md`
  summary: Không có tay kéo ⠿ để đổi thứ tự Chương; thứ tự chỉ đổi bằng Dời lên / Dời xuống khi chọn đúng một Chương.
  evidence: mockup chapter-list.html có tay kéo; Ice giữ nút Dời lên/xuống cho 12-4 (Decisions, 2026-10-14). Kéo thả cần thêm lệnh Rust đặt `ord` theo vị trí đích.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-danh-sach-chuong-nhom-trang-thai-chon-nhieu-thanh-hanh-ong-plan.md`
  summary: Đổi tên hàng loạt Chương (chọn nhiều rồi đặt tên theo mẫu) chưa làm; `Đổi tên…` chỉ bật khi chọn đúng một Chương.
  evidence: Decisions của 12-4; `rename_chapter` nhận một id, chưa có lệnh ghi nhiều tên trong một giao dịch.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-danh-sach-chuong-nhom-trang-thai-chon-nhieu-thanh-hanh-ong-plan.md`
  summary: Ô trạng thái Tác phẩm chưa có "ngày đặt ghi đè": chỉ hiện giá trị đang dùng và giá trị suy ra, không hiện đặt từ khi nào.
  evidence: `WorkMeta` không lưu thời điểm đặt ghi đè; thêm cần cột meta mới và migration, ngoài phạm vi 12-4 (không migration).
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-danh-sach-chuong-nhom-trang-thai-chon-nhieu-thanh-hanh-ong-plan.md`
  summary: Gộp Chương không hoàn tác được bằng ⌘Z; màn gộp cố ý không hứa điều đó.
  evidence: gộp xoá hàng Chương bị gộp và dồn `chapter_id`/`ord` trong một giao dịch (AD-32), không giữ bản ghi để đảo; app chưa có ngăn xếp hoàn tác cho thao tác Chương.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-danh-sach-chuong-nhom-trang-thai-chon-nhieu-thanh-hanh-ong-plan.md`
  summary: Chưa ai gộp, tách, đổi trạng thái trên một Tác phẩm 2.000 Chương ở bản đóng gói; chưa nhìn trang Tác phẩm bằng mắt (tiêu điểm danh sách sau nhấn chuột, viền hàng hiện tại, hộp tách mở Chương đích vào Editor).
  evidence: e2e chạy fixture 5 Chương trên bản debug; Shift/Mod+nhấn trong e2e là `mousedown` phát trong trang, không phải phím giữ thật.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-workspace-luoi-hai-cot-va-thanh-trang-thai-plan.md`
  summary: Câu bỏ qua (`is_omitted`) được trình đọc màn hình đọc là "chưa dịch" (hoặc "chưa xác nhận" nếu có chữ): `resolveSegmentRule` không có nhánh bỏ qua, và từ 12-7 tên truy cập ô bản dịch là kênh duy nhất nói trạng thái.
  evidence: `src/panels/editorSegments.ts::resolveSegmentRule` và `GridPanel.vue::cellLabelOf`; cột ⑤ cũ in cùng chữ sai, nên lỗi có từ trước 12-7. Sửa cần khoá `state_omitted` và một nhánh trước `none`.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-workspace-luoi-hai-cot-va-thanh-trang-thai-plan.md`
  summary: Chưa ai nhìn vạch lề liền · đứt · chấm · dày 3px trên bản đóng gói macOS, sáng và tối, để xác nhận phân biệt được không cần màu; thanh trạng thái 34px chưa được nhìn ở cả ba tầng bố cục.
  evidence: e2e 12-7 chỉ đọc `getComputedStyle` trên bản debug; WCAG 1.4.1 cần mắt người.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-dai-goi-y-moc-thanh-track-hang-duoi-cau-ang-sua-plan.md`
  summary: Chưa đo (maybe-false, nếu đúng là medium): Esc hoặc nhận khớp trong dải TM khi tiêu điểm đang ở dải có thể để con trỏ về `null` qua `GridPanel.vue::onStripFocusOut` nếu tiêu điểm không trả về ô bản dịch.
  evidence: WKWebView, vào dải bằng `Mod+Alt+E`, nhấn Esc rồi nhận một khớp; đọc `editorCaretSegmentId` và `document.activeElement` sau mỗi lần.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-dai-goi-y-moc-thanh-track-hang-duoi-cau-ang-sua-plan.md`
  summary: Chưa ai nhìn dải gợi ý mọc ở hàng cuối khung nhìn trên bản đóng gói macOS, sáng và tối, và chưa ai nghe VoiceOver đọc dải qua `aria-details` của ô câu neo (dải đứng sau cả bốn cột trong DOM).
  evidence: e2e 12-9 chỉ đo hình học và `scrollTop` trên bản debug; thứ tự đọc thật cần người nghe.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-panel-tra-cuu-popup-nguon-au-khoi-gon-am-oc-chip-lich-su-plan.md`
  summary: Popup `Nguồn N/M ▾` chỉ hiện `display_name`, chưa có vế "tên ngắn · tên đầy đủ" của EXPERIENCE.md §Bộ chọn nguồn từ điển.
  evidence: `dict_source` không có cột tên ngắn; `display_name` lúc ngắn (`CVDICT`) lúc dài (`Wiktionary tiếng Anh (mục tiếng Trung)`). Cần cột mới qua `tools/dict-build` hoặc bảng tên ngắn trong webview.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-panel-tra-cuu-popup-nguon-au-khoi-gon-am-oc-chip-lich-su-plan.md`
  summary: Chưa ai dùng popup `Nguồn N/M ▾` bằng phím thật (`↑↓`, `Space` trên dòng, `Esc`) trên bản đóng gói macOS, chưa ai nghe VoiceOver đọc bật/tắt của `menuitemcheckbox`, và chưa ai nhìn khối nguồn, âm đọc, chip lịch sử ở sáng và tối.
  evidence: vitest giả `Space` bằng `click`; e2e 12-8 chỉ đo hình học popup và `Esc` trên bản debug, không chạy lượt tra thật.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-tim-kiem-library-pham-vi-bo-loc-mo-o-che-o-oc-plan.md`
  summary: `library.open_search_hit_reading` (nút `Mở ở Chế độ đọc` trên hàng kết quả tìm Library) chưa có phím mặc định; Ice quyết định chưa gán, `Mod+Enter` thuộc `editor.confirm_segment`. Chọn một chord còn trống rồi thêm vào gợi ý phím của khối kết quả.
  evidence: `src/commands/index.ts` khối `library.*`, `keys: undefined`; hàng hit chỉ có nút; gợi ý phím cố ý không ghi `⌘↵`.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-tim-kiem-library-pham-vi-bo-loc-mo-o-che-o-oc-plan.md`
  summary: Kết quả tìm Library nay thay lưới Tác phẩm, nhưng không có nút hay phím đóng tìm kiếm; muốn về lưới phải xoá ô tìm rồi Enter. Mockup có `Esc đóng tìm kiếm`, mà `Escape` toàn cục thuộc `editor.clear_source_cuts`, và chia `Escape` là quyết định của Ice (`src/commands/index.ts` khối `Escape`).
  evidence: `LibraryMode.vue` `searchActive` chỉ về `false` khi `executeLibrarySearch` chạy với truy vấn rỗng.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-man-xem-truoc-nhap-hai-cot-plan.md`
  summary: Lượt dùng thật trên bản đóng gói macOS: nhập một tệp `.docx` song ngữ thật còn hàng lệch bằng "Nhập luôn, nối sau", tìm lại câu "chưa nối" từ danh sách Chương, xác nhận một câu thì dấu mất; nhìn bốn màn hai cột (cột trái 300 px, ô dán đánh số dòng cao 260 px) ở sáng và tối.
  evidence: e2e 12-6 chạy trên bản debug với tệp `.csv` tổng hợp; CSS hai cột chưa ai nhìn bằng mắt trên WKWebView; ước lượng chỉ đo trên 2.000 Chương tổng hợp.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-noi-dung-ba-dai-tm-chot-glossary-proofreader-plan.md`
  summary: Chi phí ước tính trước khi quét (c:114) chưa có ở bộ chọn phạm vi của dải Proofreader; dải chỉ hiện số câu theo phạm vi.
  evidence: Quyết định 4 của plan; `ProofreadScopeOverlay.vue` và dải dùng chung `proofreadScopeCounts`, chưa có ước lượng token hay tiền.
  Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-noi-dung-ba-dai-tm-chot-glossary-proofreader-plan.md`
  summary: Lượt dùng thật trên bản đóng gói: mở Chỗ đã bỏ qua từ link trong dải Proofreader sau một lượt quét thật, nhìn số lần chặn tăng sau lượt quét kế, và phím số trên dải chốt Glossary với bàn phím số.
  evidence: e2e không giả được lượt quét Proofreader (`e2e/specs/proofread-underline.e2e.mjs`); vitest giả `event.code`.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-panel-ai-va-hang-lo-plan.md`
  summary: Lượt dùng thật trên bản đóng gói macOS: một lô nhà cung cấp thật có lỗi thật giữa chừng, "Bỏ lô" giữa chừng, "Đưa cả lô" khi có bản nháp chưa ký, và trạng thái chưa cấu hình khi xoá endpoint trong Cài đặt.
  evidence: e2e không giả được provider AI; vitest giả `aiConfigGet`, `runAiTranslateBatchCall` và `promoteAiTranslation` ở biên IPC (`tests/frontend/aiBatchPanelRows.test.ts`).
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-xem-prompt-man-ay-u-tach-tang-va-gui-lai-plan.md`
  summary: Lượt dùng thật trên bản đóng gói macOS với nhà cung cấp thật: dịch một câu, mở Xem prompt, đối chiếu số token thật với số nhà cung cấp báo, Chép rồi dán, Gửi lại và xem panel Đề xuất AI, chắc `target_text` không đổi.
  evidence: e2e không giả được provider AI; vitest giả `runAiTranslateResendCall` ở biên IPC (`tests/frontend/aiPromptInspectorScreen.test.ts`).
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-xem-prompt-man-ay-u-tach-tang-va-gui-lai-plan.md`
  summary: Màn Xem prompt chưa hiện hai loại "đã cân nhắc nhưng không chèn" của mockup prompt-inspector: thuật ngữ bị tầng khác ghi đè, và cặp TM dưới ngưỡng.
  evidence: `confirmed_terms_for_injection` và `select_tm_pairs` không giữ lại hai loại này; cần quyết lưu gì trong ledger (Never của plan).
  Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-xem-prompt-man-ay-u-tach-tang-va-gui-lai-plan.md`
  summary: Khối "Thân bộ prompt" không tách được thành "Prompt hệ thống" và "Prompt theo thể loại" như mockup, vì bộ prompt chỉ có một thân; prompt có Glossary/TM xen giữa hiện nhiều khối "Thân bộ prompt" liền nhau theo thứ tự.
  evidence: `PromptPieceKind` chỉ có `authored`; tách cần đổi hình dạng bộ prompt (`core/promptset`).
  Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-tm-va-thu-vien-prompt-bang-chi-dung-cap-cua-toi-nhan-ban-plan.md`
  summary: Mockup prompt-library vẽ hàng biến thứ tư `{{chapter_context}}`; Thư viện prompt chỉ có ba biến đã chuẩn y nên không dựng hàng này.
  evidence: `PromptVariable::ALL` có ba biến; thêm biến là đổi từ vựng đã chuẩn y (Epic 4), không phải việc của giao diện.
  Chủ: Winston.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-tm-va-thu-vien-prompt-bang-chi-dung-cap-cua-toi-nhan-ban-plan.md`
  summary: Lượt dùng thật trong app: bật công tắc "chỉ dùng cặp của tôi" trên Tác phẩm có cặp người khác, mở Chương, đối chiếu dải TM, dải chốt Glossary, Xem prompt; xuất riêng rồi mở TMX xem `x-aura-origin`; gõ dở thân prompt rồi Nhân bản và đối chiếu lớp tô biến với ô gõ bằng mắt.
  evidence: webview e2e đứng ở `tauri://localhost` nên hai spec `story-12-14-*` chưa chạy xanh; tô biến cần khớp điểm ảnh trong WKWebView mà happy-dom không đo được.
  Chủ: Epic 12.
  → 🔵 2026-10-20: hai spec `story-12-14-*` nay xanh trên máy Ice (fixture `tm-only-mine` thiếu `confirm_segment`, bộ chọn `button*=` sai, xem `plan-e2e-nightly-39331390830-nam-spec-do.md`); lượt dùng thật vẫn mở, nightly kế tiếp là phép đo trên runner. Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-tm-va-thu-vien-prompt-bang-chi-dung-cap-cua-toi-nhan-ban-plan.md`
  summary: Quản lý TM gọi `refreshExportCounts` sau mỗi lần sửa / xoá / đẩy / nhập, tức bốn lượt đọc trọn tầng (`tm_export_counts` hai tầng × `all` / `mine`); chưa đo trên TM lớn.
  evidence: chưa kiểm (review 12.14 xếp maybe-false, nếu đúng là medium); muốn chốt thì đo thời gian `tm_export_counts` và thời gian giữ khoá `OpenWorkState` ở 200.000 cặp, cùng quần thể `nfr_bench`.
  Chủ: Epic 12.
  → Chủ: Story 12.22.
  → 🟡 2026-10-19 (Story 12.22): đo ở `--profile bench-release`, máy Ice không tải, 200.000 cặp MỖI tầng (nửa `self`), 7 lượt (`tests/story_22_measure_export_tm.rs`): `tm_export_counts` tầng Tác phẩm p50 2.315 ms · max 3.170 ms, Global p50 2.561 ms · max 2.838 ms, cũng là thời gian giữ `OpenWorkState`. Còn: đếm bằng `COUNT` SQL thay vì đọc trọn tầng (`commands/tm.rs:644`) trước khi epic đóng (Ice chọn).
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-glossary-bang-cho-quan-ly-man-duyet-thu-hoach-plan.md`
  summary: Lượt dùng thật trong app: vạch lề Quản lý Glossary nét đứt (chờ chốt) và nét liền (đã chốt Tác phẩm) phân biệt được ở giao diện sáng và tối; vạch hàng bảng chờ đứt / liền; phím trong menu Công cụ ▾ tới mục Duyệt thu hoạch thuật ngữ; Space trên bảng chờ không bật radio ẩn của hàng; Enter lưu từ ô sửa tại chỗ (`form="gm-edit-form"`).
  evidence: happy-dom không tính CSS có phạm vi nên `border-left-style` chỉ được canh qua tên lớp; bàn phím kích hoạt `<button>` không lái được bằng e2e.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-glossary-bang-cho-quan-ly-man-duyet-thu-hoach-plan.md`
  summary: `e2e/specs/story-12-13-glossary-harvest.e2e.mjs` và mục thứ tám của `titlebar-tools.e2e.mjs` chưa chạy cục bộ; spec không dựng bản reviewer nên màn thu hoạch chỉ được mở ở trạng thái rỗng (ba ứng viên nhận hai nằm ở `review_harvest_contract.rs` và `glossaryHarvest.test.ts`).
  evidence: webview e2e đứng ở `tauri://localhost`; cần đọc lượt nightly macOS đầu tiên sau khi gộp.
  Chủ: Epic 12.
  → 🔵 2026-10-20: nightly `39331390830` đỏ ca bảng của spec này (Glossary rỗng không dựng bảng); nay fixture thêm một thuật ngữ, 3/3 ca xanh trên máy Ice, `titlebar-tools.e2e.mjs` xanh ở cùng nightly (xem `plan-e2e-nightly-39331390830-nam-spec-do.md`); chờ nightly kế tiếp xanh để đóng. Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-proofreader-va-che-o-oc-ti-le-phat-hien-go-dau-xuat-xu-chuon-plan.md`
  summary: Lượt dùng thật trong app: tỉ lệ quyết định trên dải Proofreader và Chỗ đã bỏ qua sau quét, nhận, Bỏ qua, Hoàn lại và mở lại Tác phẩm; Chế độ đọc gỡ từng dấu, "Bỏ hết đánh dấu" hai bước với Esc, "Sửa lần lượt" sang Workspace với nút "Chỗ kế tiếp (n/m)", dòng xuất xứ Chương; bố cục thanh công cụ, mốc cuối, lớp phủ dấu so mockup. `e2e/specs/story-12-15-proofread-ratio-reading-marks.e2e.mjs` đã viết, chưa chạy (đi qua lệnh IPC thật, không qua quét mô hình).
  evidence: happy-dom không tính hình học và CSS có phạm vi; webview e2e đứng ở `tauri://localhost` nên chưa có spec nào chạy được.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-review-mode-nhap-ban-reviewer-noi-tay-plan.md`
  summary: Lượt dùng thật: nhập một `.docx` reviewer có đoạn gộp ở hai Chương → Nối tay đi lần lượt "Chương i/n" → màn thu hoạch có cặp nối tay; nhãn "Đoạn N · …", chú thích chân và link Nối tay của Review Mode; nút Nhập bản reviewer trên thẻ Tác phẩm. `e2e/specs/story-12-16-reviewer-import-hand-join.e2e.mjs` chỉ mở Nối tay rỗng từ `Công cụ ▾`, chưa chạy.
  evidence: hộp chọn tệp reviewer là hộp thoại gốc do Rust mở (AD-48), WebDriver không lái được; webview e2e đứng ở `tauri://localhost`. Chuỗi chỉ được canh bằng `reviewerImport.test.ts` và `review_harvest_contract.rs`.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-xuat-tuy-chon-noi-dung-khoi-ghi-nguon-xem-truoc-plan.md`
  summary: Lượt dùng thật: xuất `.docx` hai cột với cả ba tuỳ chọn rồi mở bằng Word (và LibreOffice nếu có): số câu `[n]`, đoạn phụ lục thuật ngữ và dòng "— câu chưa xác nhận —" đọc được; lưu lại trong Word rồi nhập làm bản reviewer vẫn bị từ chối `export.annotated_copy_not_reimportable` (thuộc tính `aura.export_annotated` còn trong `docProps/custom.xml`). Nếu Word làm mất thuộc tính thì rơi vào ca sót đã chấp nhận ở Design Notes. Windows: `B7`. Nhìn bằng mắt vạch `ex-warning` (token `tm-rule`) trên màn Xuất.
  evidence: chỉ đo vòng tròn bằng `docx-rs` -> `core::docx::read_docx` (`export_content_options_contract.rs`), máy không có Word hay `soffice`; `e2e/specs/story-12-17-export-content-options.e2e.mjs` chưa chạy vì webview đứng ở `tauri://localhost`, hộp chọn thư mục là hộp thoại gốc nên nút Xuất không bấm được trong e2e.
  Chủ: Epic 12.
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-hoan-thien-giao-dien-theo-mockup/tickets/story-cai-at-bo-cuc-phim-tat-thu-ket-noi-khung-cap-nhat-plan.md`
  summary: Lượt dùng thật trên bản đóng gói macOS: bấm Thử kết nối với khoá sai (phải ra "khoá bị từ chối") rồi khoá đúng trên một nhà cung cấp thật và một Ollama thật; Xuất rồi Nhập bộ phím qua hộp thoại gốc; `⌘T` và `⌘⇧R` trong app; lưu rồi áp một preset bố cục người dùng trên dock thật; bấm chuột vào ô tìm phím rồi gõ được ngay (click WebDriver không làm ô nhận tiêu điểm nên e2e gọi `.focus()`).
  evidence: e2e không giả được provider hay hộp thoại gốc (`e2e/specs/story-12-18-settings.e2e.mjs` chạy xanh 4/4 cho khung, tra ngược và `⌘T`); Rust chỉ đo qua máy chủ HTTP giả cục bộ (`connection_check_contract.rs`), vitest giả biên IPC.
  Chủ: Epic 12.
- 🟡 **Lớp phủ lịch sử phiên bản hai ngăn chưa có lượt dùng thật** (Story 12-19).
  summary: Trong app thật mở `⌘H` trên một câu có ≥ 3 phiên bản: hai ngăn 270px | 1fr vừa khung, đúng một nhãn "đang dùng", bốn nhãn xuất xứ hiện đúng, "So với bản đang dùng" bật/tắt diff, ↑↓ đổi hàng nhắm, khôi phục xong lịch sử đọc lại.
  evidence: vitest dựng DOM trong happy-dom, e2e `story-12-19-segment-history-origin.e2e.mjs` không đo hình học; không máy nào thấy bố cục thật.
  Chủ: Epic 12.
- 🟡 **Hoàn tác chốt bản dịch Glossary chưa có lượt dùng thật trên bản đóng gói** (Story 12-20).
  summary: Chốt một thuật ngữ ở dải, thấy thông báo "đã chốt" ngay dưới câu, gán một phím cho lệnh gỡ chốt ở màn Phím tắt rồi thấy thông báo in đúng phím đó, bấm gỡ chốt và thấy dấu thuật ngữ trở lại nét đứt, dải không mọc lại trên chính thuật ngữ đó trong Chương.
  evidence: e2e `story-12-20-glossary-unconfirm.e2e.mjs` chạy thật xanh cho chốt → gỡ chốt bằng chuột nhưng không gán phím và không đo nét đứt; vitest không có bố cục (thông báo từng vô hình trong app vì không có track, chỉ e2e lộ ra).
  Chủ: Epic 12.
- 🟡 **Màn Attribution đầy đủ chưa có lượt dùng thật trên bản đóng gói** (Story 12-21).
  summary: Mở Attribution từ panel Tra cứu và từ ngăn kéo Tra cứu ở cửa sổ hẹp: màn phủ kín vùng dưới thanh tiêu đề (cả hai dải chân và thanh trạng thái), ba tab còn bấm được, công tắc bố cục và `Công cụ ▾` vô hiệu; bật một lỗi cấu hình để `p.config-error` hiện và thấy màn không che tab; đóng bằng Esc khi mở từ ngăn kéo thì tiêu điểm về nút mở trong ngăn kéo (`nextTick` lần hai, happy-dom không thấy `display: none`).
  evidence: e2e `attribution-focus.e2e.mjs` chỉ đo `elementFromPoint` trên ba tab ở cửa sổ rộng; vitest dựng `App.vue` với dải giả, không có hình học.
  Chủ: Epic 12.
- **Mở Attribution từ ngăn kéo Tra cứu rồi bấm tab chế độ thì ngăn kéo hiện lại trên chế độ mới và kéo tiêu điểm vào nó** (Story 12-21, triage hàng 24).
  summary: `mode.*` chỉ đóng Attribution; `lookupDrawerIsOpen` sống qua lượt đổi chế độ, `.ld-scrim` ở gốc hiện lại khi `v-show` lật và `nextTick` trả tiêu điểm về nút mở trong ngăn kéo. Esc đóng được ngăn kéo; gọi `closeLookupDrawer` từ `mode.*` thì focus-return của ngăn kéo tranh với chế độ mới.
  Chủ: Epic 12.
- **Bấm vùng không nhận tiêu điểm của thanh tiêu đề khi Attribution mở làm tiêu điểm rơi về `body`, Esc và Tab không còn tới `.attr-screen`** (Story 12-21, triage hàng 29).
  summary: Đã có từ trước với lề scrim cũ ngoài `.attr-panel`; thanh tiêu đề còn sống nên vùng rộng hơn. Sửa cần một đường Esc cấp ứng dụng đi qua `isBlocked` (`src/main.ts`).
  Chủ: Epic 12.

## Deferred from: Story 10.6 (2026-10-21)

- **`INSTALL.md` chưa có ảnh cho nhánh macOS 14 trở xuống (chuột phải → Mở)** (Story 10.6).
  Ảnh chỉ chụp trên macOS 15.8.2; chưa có máy macOS cũ. Một lượt cài trên macOS ≤14 thêm ảnh vào `install-guide/` và bỏ câu "chưa có ảnh". **Chủ: Epic 10.**
- **Hộp thoại Gatekeeper trên Apple Silicon chưa đo** (Story 10.6). Bundle "not signed at all"; máy Ice là Intel nên chỉ lát x86_64 được mở. Trên arm64 có thể hiện "is damaged" thay vì "Not Opened", và khi đó hướng dẫn sai.
  Mở `.dmg` tải bằng trình duyệt trên một máy Apple Silicon, so với `install-guide/macos-02…04`. **Chủ: Epic 10.**
- **Ảnh Edge "Keep" (`windows-01-edge-giu-tep.png`) chưa có, và SmartScreen mới đo với `Zone.Identifier` gắn tay** (Story 10.6, Ice chọn ghi nợ).
  Ở bản phát hành `v*` đầu tiên: tải `.msi` thẳng từ Releases bằng Edge, chụp bước Keep, xác nhận SmartScreen/UAC như `windows-02/03/07`, thêm ảnh vào `INSTALL.md` Bước 1. **Chủ: Epic 10.**

## Deferred from: Story 10.7 (2026-10-21)

- **Cài đặt → Cập nhật chưa được thử trên app thật, và e2e `story-12-18-settings` chưa chạy lại với nội dung mới** (Story 10.7). Test chỉ chạy với server giả và IPC giả, nên chưa ai thấy một request thật tới `api.github.com` từ bản dựng.
  Trên app thật: dòng phiên bản hiện `0.1.0`; bấm kiểm tra ra "chưa có bản phát hành ứng dụng" (hôm nay chỉ có tag `dict-*`); tắt công tắc thì nút không bấm được; ở bản `v*` đầu tiên, nút mở đúng trang tag. Chạy `npm run test:e2e` ngoài sandbox. **Chủ: Epic 10.**
  → 🟡 2026-10-22: Ice thử trên bản cài `v0.1.0`: dòng phiên bản `0.1.0`; công tắc tắt thì nút kiểm tra mờ; bật lại, bấm kiểm tra ra "Đang dùng bản mới nhất 0.1.0." (request thật, release `v0.1.0` đã có). e2e `story-12-18-settings` xanh ở nightly `39676620290` (`a304dc9`). Còn hở: nút "Mở trang bản phát hành" chỉ hiện khi có bản mới hơn, chưa thử được trước bản `v*` thứ hai. **Chủ: Epic 10.**

## Deferred from: Story 10.8 (2026-10-21)

- **Attribution chưa được mở trên `.app` dựng sau khi gỡ một lớp** (Story 10.8, AC3 chỉ phủ gián tiếp bằng ca dữ liệu thật). Dựng `.app` ba lớp theo `DATA-REMOVAL.md`, mở Attribution, xác nhận ghi công `tran-van-chanh` không còn.
  Kế hoạch: `tickets/epic-phat-hanh-va-tin-cay/tickets/story-chinh-sach-go-bo-du-lieu-plan.md`. **Chủ: Epic 10.**

## Deferred from: Story 10.9 (2026-10-21)

- **Vòng dịch một Chương không chạm chuột (NFR17) chưa được thử trên `.app` macOS thật, kể cả tầng OS của `⌘1..⌘3`** (Story 10.9). Có assert từng phím qua WebDriver trong WKWebView, chưa có người đi hết vòng bằng bàn phím.
  Cách làm: mở `.app` release, đi nhập → mở Chương → dịch/sửa → xác nhận → sang Chương kế mà không chạm chuột; ghi chỗ kẹt. **Chủ: Epic 10.**
- **Tương phản hai theme chưa được Ice duyệt bằng mắt trong WKWebView** (Story 10.9, Q5). `check:tokens` Kiểm C đo 35 cặp chữ ở sàn 4,5/3,0 trên cả hai theme (xanh 2026-10-21); không có kiểm 3:1 cho thành phần không phải chữ (WCAG 1.4.11): `outline` chưa đo, `ornament`/`draft`/`tm-rule` khoảng 2,4–2,6.
  Duyệt sáng và tối, kể cả Chế độ đọc và diff (`ReviewSpans.vue` có gạch dưới và gạch ngang nên không chỉ dựa vào màu). **Chủ: Epic 10.**
- **Nửa Windows của NFR14 và NFR17 chưa có bằng chứng** (Story 10.9). NFR3/4/5 chỉ đo trên macOS (quyết định 6.18); vòng không chạm chuột và phím tắt trên Windows chưa ai chạy.
  Gộp vào bảng nghiệm thu Windows B7. **Chủ: B7.**
- source_plan: `tickets/epic-phat-hanh-va-tin-cay/tickets/story-nghiem-thu-cuoi-cac-nguong-phi-chuc-nang-plan.md`
  summary: Job `publish` của `release.yml` chưa từng chạy với `--sizes`, nên mục `### Dung lượng (NFR6)` trong ghi chú phát hành mới chỉ được dựng cục bộ từ artifact của run `39580744916`.
  evidence: Lượt `workflow_dispatch` bỏ qua `publish`, và 10.9 §Never cấm push tag `v*`. Bố cục `size-reports/nfr6-sizes-<OS>/sizes.json` khớp README của `download-artifact` ở SHA đang ghim (`pattern` không kèm `merge-multiple` thì mỗi artifact một thư mục), nhưng chưa có lượt chạy thật nào. Lượt tag đầu tiên sẽ xác nhận; nếu sai, bước `create the release` đỏ và không có bản phát hành nào được tạo. **Chủ: Ice.**
- **Hình vạch lề mới chưa ai nhìn trong ứng dụng thật** (Story 2.14). Mọi vạch nay dày 3 px, `confirmed` thành nét đôi trong cột rộng 3 px; e2e chỉ đọc computed style, không xem nét đôi, đứt, chấm có còn phân biệt được bằng mắt ở dpr 1 và 2, sáng và tối.
  Nhìn một Chương có đủ bốn trạng thái trong lượt dùng thật trước khi Epic 2 đóng. **Chủ: Epic 2.**
- **Lưới chia khối 200 hàng chưa ai dùng thật ở Chương lớn** (Story 2.16). Ở 9.850 câu: gõ, `Mod+Enter`, kéo chọn trong cột nguyên văn qua ranh giới khối (chỉ cột nguyên văn được tô), `Mod+Shift+↓` qua ranh giới, tra cứu từ khối xa. e2e và bàn release đã đo; mắt người chưa nhìn.
  Hai đường chưa kiểm: kéo thả đoạn chữ đã chọn và mục Copy của menu hệ điều hành vẫn dùng Range gốc nên có thể mang chữ bản dịch. 🔵 2026-10-24 — đường thứ ba (vùng chọn bám vào phần tử trong ô nguồn không phát lượt tra) không phải hồi quy: `surfaceFor` loại anchor không phải nút chữ từ trước khi chia khối (`fd13e19`). **Chủ: Epic 2.**

## Deferred from: code review of story-luoi-doi-chieu-chia-khoi-200-hang-plan (2026-10-24)

- **Ba dải trong lưới remount khi neo dải sang khối khác** (Story 2.16). `TmFuzzyStrip`, `GlossaryConfirmStrip`, `ProofreaderStrip` nằm trong `#strip-track` của khối chứa neo (`v-if`), nên đổi khối là gỡ rồi gắn lại; trạng thái cục bộ hay tiêu điểm trong dải có thể mất. Chưa kiểm; một ca e2e đặt tiêu điểm trong dải rồi dời neo qua ranh giới sẽ trả lời. **Chủ: Epic 2.**
- source_plan: `_bmad-output/initiative-auratranslate/plan-the-loai-chon-tu-danh-sach.md`
  summary: Đổi Thể loại cho Tác phẩm có sẵn — lệnh Rust ghi `work.genre` rồi dựng lại `meta.json` rồi reindex (khuôn `set_work_status_override`), ô chọn ở trang Tác phẩm, gọi lại hàm tự chọn bộ prompt sau khi đổi.
  evidence: Tách khỏi plan danh sách thể loại vì plan ba phần dài 2.886 token (tiktoken). Không có nó, 47/47 Tác phẩm của Ice giữ thể loại rỗng mãi và không bao giờ được tự chọn bộ prompt; Ice chọn làm ngay sau plan này. **Chủ: Ice.**
- **Bẫy Tab của `GlossaryManageOverlay` có thể kẹt ở nút mở menu** (chưa đo). `focusableWithin` ở đó đếm cả radio nằm trong `<details>` đóng của hai SelectMenu; `focus()` lên chúng không có tác dụng trong WebKit, nên Tab từ nút mở menu có thể đứng yên. `LibraryImportOverlay.vue` đã lọc đúng chỗ này; một ca e2e bấm Tab qua menu ở Quản lý Glossary sẽ trả lời. **Chủ: Ice.**
- source_plan: `_bmad-output/initiative-auratranslate/plan-tu-nhan-ngon-ngu-nguon.md`
  summary: Tự nhận ngôn ngữ nguồn cho đường nhập song ngữ — đoán trên các ô cột nguồn sau khi đọc hàng (`preview_bilingual_import`, `bilingual.rs:222`; `derive_row` tách theo `source_lang`).
  evidence: Đếm chữ Hán trên toàn tệp song ngữ bị cột dịch tiếng Việt làm loãng nên đoán sai; Ice chọn để sau, đường song ngữ tạm đòi chọn tay khi chip là Tự nhận. **Chủ: Ice.**

## Deferred from: UX Library — tên trên bìa (2026-10-25)

- **Ảnh bìa FR3 chưa có đường đặt.** PRD FR3 ghi "ảnh bìa *(tuỳ chọn)*" nhưng chưa story nào cho người dùng chọn ảnh; Story 5.6 không thêm cột và để Ice quyết (`src-tauri/src/core/store/schema.rs:2550`), chưa từng vào sổ này. Library tạm in tên Tác phẩm lên bìa màu (`ux-auratranslate/DESIGN.md` §Tông bìa Tác phẩm). Làm thì ảnh phải nằm trong thư mục Tác phẩm để vẫn mang đi được. **Chủ: Ice.**

## Deferred from: thanh tiêu đề macOS phủ lên webview (2026-10-25, story 12-25)

- **Chưa có ai nhìn thanh tiêu đề macOS trong app thật.** Vitest và `config_invariants` chỉ canh cấu hình, thuộc tính kéo và thứ tự listener; không canh được vị trí ba nút, kéo, bấm đúp, menu đóng khi bấm header, hay góc trên trái của 17 lớp phủ sau khi scrim đệm `--space-titlebar-height`. Ice chụp app thật cạnh `mockups/web-import.html`, chốt `trafficLightPosition` (`tauri.conf.json`, đang `{x:16,y:13}`) và `--space-traffic-light-inset` (đang 88px). **Chủ: Epic 12.**
  → 🔵 2026-10-29 (Story 13-3): thanh tiêu đề nay 42px; `trafficLightPosition` đo lại thành `{x:17,y:19}` (vòng nút 12px cách đỉnh và đáy thanh 15px, cách nội dung ở lề 91px 21px). Phần nhìn ba nút trên app thật nằm ở mục `Chủ: Epic 13`; kéo, bấm đúp, menu và góc lớp phủ vẫn ở đây. **Chủ: Epic 12.**
- **Windows chưa được xác nhận không đổi.** Story 12-25 chỉ bật vùng kéo, lề và đệm scrim sau `detectIsMac()` / `data-platform="mac"`, nhưng `drag.js` của Tauri chạy cả trên Windows và quyền `core:window` mới áp cho mọi nền tảng; không có test trên Windows. Kiểm: header không kéo được, không có lề, lớp phủ không đệm, menu đóng như cũ. Gộp vào bảng nghiệm thu Windows. **Chủ: B7.**

## Deferred from: preset nhà cung cấp AI (2026-10-25, plan-preset-cau-hinh-ai)

- **Chưa ai bấm Thử kết nối và dịch một câu trên từng preset có mạng.** Test chỉ canh giá trị ba cột được ghi; không canh endpoint, mã mô hình (OpenRouter để trống, Mistral UNVERIFIED), `stream_options`, Claude 5 từ chối nhiệt độ dưới 1, model suy luận OpenAI từ chối `max_tokens`, `/v1/models` Anthropic có cần `anthropic-version`. Ice chạy sáu preset có mạng với khoá thật. Con trỏ: `plan-preset-cau-hinh-ai.md` §Design Notes. **Chủ: Epic 12.**
  → 🔵 2026-10-26 (plan-chip-nhiet-do-va-token): mỗi preset nay còn ghi nhiệt độ và số token (`default` = lượt gọi không gửi trường; Mistral/Ollama/LM Studio 0.2; Anthropic 8192), nên lượt Ice kiểm có mạng cũng phải xem: Claude 5 không còn 400 vì nhiệt độ, Anthropic chạy được khi thiếu `max_tokens` (UNVERIFIED), model suy luận OpenAI nhận thân request không có hai trường. **Chủ: Epic 12.**
  → 🔵 2026-10-27 (story 4-13, lượt rà tài liệu): tài liệu xAI nói mô hình suy luận không hỗ trợ `stream_options` và `max_tokens` trong khi app luôn gửi `stream_options`, nên lượt dịch qua xAI có thể đỏ; tài liệu OpenAI về `max_tokens` không đọc được (403); `/models` của lớp tương thích Anthropic không có trong tài liệu; Mistral không còn nêu `mistral-large-latest`; LM Studio không nói gì về `stream_options`. Preset Gemini nay là `gemini-3.8-flash`. **Chủ: Epic 12.**

## Deferred from: panel Đề xuất AI gọn (2026-10-26, tách khỏi plan-panel-de-xuat-ai-gon)

- source_plan: `plan-panel-de-xuat-ai-gon.md`
  summary: Dòng đầu panel Đề xuất AI và màn Prompt báo "Chưa có bộ prompt nào" cả khi `loadPromptSets()` chưa về hoặc nạp lỗi (`promptSets.length === 0`, không đọc `promptSetLoading`/`promptSetLoadError`).
  evidence: Có từ trước plan này (panel cũ cùng điều kiện); một lượt nạp lỗi bảo Ice đi tạo bộ mới thay vì báo lỗi — đúng lớp "im lặng rỗng" của AGENTS.md. **Chủ: Ice.**

## Deferred from: Story 12-26 Workspace tách được khối và nút (2026-10-26)

- **Chưa ai nhìn hệ nút ba bậc trong app thật.** Vitest và cổng không thấy CSS: tab dock "mở" xuống thân panel (nét đáy chuyển từ khung thanh tab xuống từng tab), viền đứt của nút khoá, vòng tiêu điểm trong nút phân đoạn, `:has()` trong WKWebView, hàng nút AI không xê dịch khi Dịch đổi sang Huỷ. Ice chụp app thật 1490×935 dpr=2 sáng và tối cạnh `ux-auratranslate/mockups/workspace-tinh-chinh.html`, ghi khớp hoặc lý do cho mục 1–6, và chạy `npm run test:e2e -- --spec e2e/specs/titlebar-tools.e2e.mjs` khi không mở `tauri dev`. Con trỏ: plan story 12-26 §Implementation Notes. **Chủ: Epic 12.**
- **Chưa ai thử ẩn thanh tab và kéo thả bằng pointer trong app thật.** Vitest chỉ thấy cờ `header.hidden` và `draggable`; không thấy phiên kéo con trỏ của dockview dưới WKWebView/WebView2, vùng thả, hay lớp kéo nó vẽ. Ice: mở app, ba panel không thanh tab; bật "Sắp xếp panel"; kéo Đề xuất AI vào nhóm Tra cứu rồi ra lại; lưu một bố cục tự đặt tên; tắt chế độ; khởi động lại. Windows ở B7. Con trỏ: `plan-an-tieu-de-panel.md` §Implementation Notes. **Chủ: Epic 12.**
- **Chưa ai nhìn tên Tác phẩm trên thanh tiêu đề trong app thật.** Vitest chỉ thấy giá trị `titlebarWorkName` và thứ tự trong `App.vue`, không thấy CSS. Ice: mở một Work ở Library, sang Workspace và Chế độ đọc thấy tên sau ba tab chế độ; thu hẹp cửa sổ ⇒ tên cắt ba chấm, không đè dòng trạng thái hay nút Bố cục/Công cụ; rê chuột thấy đủ tên; kéo cửa sổ qua vùng tên trên macOS. Windows ở B7. Con trỏ: `plan-ten-tac-pham-tren-thanh-tieu-de.md`. **Chủ: Epic 12.**

## Deferred from: lỗi nhà cung cấp AI nói đúng nguyên nhân (2026-10-27, story 4-13)

- **Chưa ai thấy câu 402 kèm lời của Google và Kiểm tra kết nối với `gemini-3.8-flash` trong app thật.** Test chạy máy chủ giả và Vitest; không thấy lời thật của Google, định dạng mảng thật, hay id `models/` thật. Ice: dịch một câu bằng khoá Gemini khi tài khoản hết tiền nạp trước, thấy câu 402 và dòng "Lời nhà cung cấp"; rồi bấm Kiểm tra kết nối với `gemini-3.8-flash`, thấy đã kết nối. Con trỏ: `story-loi-nha-cung-cap-ai-noi-dung-nguyen-nhan.md` §Notes. **Chủ: Epic 4.**

## Deferred from: dịch lô gom câu liền nhau thành lượt gọi (2026-10-27, story 4-15)

- **Chưa đo ba việc của AD-60 ngoài khoá Gemini flash-lite.** (1) Đo lại với `gemini-3.8-flash`; (2) đo Ollama và LM Studio xem có gửi `finish_reason` không; (3) Ice dùng thật một lượt dịch cả Chương từ 300 câu trở lên bằng khoá thật, đếm câu *thiếu kết quả AI* và đối chiếu tổng tiền với bảng điều khiển nhà cung cấp. Test chạy máy chủ SSE giả khung viết tay. Con trỏ: `story-dich-lo-gom-cau-thanh-luot.md` tiêu chí 13, AD-60 mục 14. **Chủ: Epic 4.**

## Deferred from: đặt trạng thái Chương ngay trong Workspace (2026-10-28, story 5-18)

- **Chưa ai thấy Chương tự sang Đang dịch, migration 42 và nút Đã xong trong app thật.** Test Rust, Vitest và e2e 5-5 không bấm nút Workspace (giữ lời gọi IPC có chủ ý). Ice: mở một Tác phẩm cũ có Chương đã dịch mà ghi Chưa bắt đầu ⇒ thấy Đang dịch; gõ câu đầu ở một Chương mới, về Library thấy Đang dịch không cần Quét lại; xác nhận câu cuối, bấm gợi ý "Đánh dấu Chương Đã xong?", về Library thấy tiến độ tăng. Con trỏ: `story-at-trang-thai-chuong-ngay-trong-workspace-plan.md` §Verification. **Chủ: Epic 5.**

## Deferred from: trạng thái nút rõ ràng và đồng nhất (2026-10-28, ngoài story — Ice yêu cầu ở màn Cài đặt AI)

- **64 họ class nút tự vẽ chưa theo năm bậc nút của DESIGN.md §Nút.** Đếm 65 họ trong 53 tệp `.vue` (đếm bằng `class="…"` đầu tiên của `<button>`); chỉ `.ui-btn` theo bậc, và mục AI của Cài đặt đã chuyển xong. Ice muốn cả app đồng nhất và theo ngữ cảnh, nút có chữ Xoá dùng `.ui-btn--danger`. Còn lại: Sofia cắt story, Sally duyệt ánh xạ bậc cho từng màn và quyết có thêm trạng thái hover hay không. Con trỏ: `src/tokens/controls.css`, DESIGN.md §Nút (dòng Nguy hiểm). **Chủ: Sally.**

## Deferred from: hệ điều khiển lớp chung, menu dùng chung và Quản lý Glossary (2026-10-28, ticket 27 của Epic 12)

- **Chưa ai thấy vòng focus `forced-colors` trên Windows.** Khối `@media (forced-colors: active)` cuối `src/tokens/controls.css` đặt `outline: 2px solid Highlight`; Vitest không có chế độ tương phản cao. Kiểm: bật Tương phản cao, Tab qua nút, ô nhập, chip, checkbox, switch, mục menu Công cụ ⇒ mỗi cái có vòng. **Chủ: B7.**
- **Chưa ai so ảnh app thật với `he-dieu-khien.html`.** Lớp phủ Quản lý Glossary và menu Công cụ, sáng và tối; màu checkbox thật (token hay màu nhấn macOS); font `<button>` trước và sau `font: inherit` ở `reset.css`; thanh lọc Glossary lẫn 28px (ô tìm) với 24px (`ui-seg`, chip). **Chủ: Epic 12.**

## Deferred from: hệ điều khiển các lớp phủ Glossary và TM còn lại (2026-10-28, ticket 28 của Epic 12)

- **Chưa ai thấy sáu bề mặt Glossary/TM chuyển sang `ui-*` trong app thật.** `GlossaryQueueOverlay`, `GlossaryHarvestOverlay`, `GlossaryImportOverlay`, `GlossaryQuickAdd`, `TmManageOverlay`, `TmImportOverlay`, sáng và tối, cạnh `he-dieu-khien.html`; Tab qua `TmManageOverlay` và `GlossaryQuickAdd` xem dấu focus. Hai điểm cần mắt: `ui-kbd` (viền `outline`, chữ `on-surface-variant`) trong nút Chính Queue "Chấp nhận" trên nền `on-surface`; chip "nguồn khác" của TM mất viền `tm-rule` (quyết định 4). e2e `glossary-quick-add.e2e.mjs` chưa chạy sau thay đổi (cổng 1420 bận); đọc lượt e2e nightly kế tiếp. Con trỏ: `story-he-ieu-khien-cac-lop-phu-glossary-va-tm-con-lai-plan.md`. **Chủ: Epic 12.**

## Deferred from: hệ điều khiển các lớp phủ Prompt, AI, Soát và Lịch sử (2026-10-28, ticket 29 của Epic 12)

- **Chưa ai thấy bảy bề mặt chuyển sang `ui-*` trong app thật.** `PromptLibraryOverlay`, `PromptImportOverlay`, `PromptTemplatePicker`, `AiPromptInspectorOverlay`, `ProofreadMemoryOverlay`, `ProofreadScopeOverlay`, `SegmentHistoryOverlay`, sáng và tối, cạnh `he-dieu-khien.html`; Tab qua Inspector và Thư viện prompt xem tab con đổi nét đáy sang `primary`. Cần mắt: gương ô soạn prompt khớp chữ khi gõ và cuộn; ba lớp hàng/thẻ giữ dáng mockup màn (`pl-row`, `pfmem-row`, `pfscope-cell`, quyết định 3) cần Ice xác nhận. e2e `story-12-14-prompt-library` chưa chạy (cổng 1420 bận); đọc lượt nightly. Con trỏ: `story-he-ieu-khien-cac-lop-phu-prompt-ai-soat-va-lich-su-plan.md`. **Chủ: Epic 12.**

## Deferred from: hệ điều khiển các lớp phủ Nhập và Xuất (2026-10-28, ticket 30 của Epic 12)

- **Chưa ai thấy chín lớp phủ Nhập/Xuất và hai component con chuyển sang `ui-*` trong app thật.** `ImportPreviewOverlay`, `BilingualImportPreviewOverlay`, `LibraryImportOverlay`, `ReviewerImportOverlay`, `ExportOverlay`, `AlignmentOverlay`, `ChapterMergeOverlay`, `ChapterSplitOverlay`, `AttributionOverlay`, `ChapterOrigin`, `SourceLangChips` (cả trong Library), sáng và tối, cạnh `he-dieu-khien.html`. Cần mắt: thẻ ứng viên mã hoá giữ dáng mockup màn (quyết định 4); ô `md` cạnh ô chọn (quyết định 1). e2e `story-12-6-import-preview` chưa chạy (cổng 1420 bận); đọc lượt nightly. Con trỏ: `story-he-ieu-khien-cac-lop-phu-nhap-va-xuat-plan.md`. **Chủ: Epic 12.**

## Deferred from: hệ điều khiển Cài đặt (2026-10-28, ticket 31 của Epic 12)

- Cần ảnh app thật mười mục Cài đặt, sáng và tối, cạnh `he-dieu-khien.html` và `settings.html`. Cần mắt: ô phím chờ hợp âm chỉ đổi màu chữ (quyết định 8); vạch ngăn thanh phạm vi Toàn cục/Tác phẩm là rule bố cục giữa hai `<form>` (quyết định 4); mockup `settings.html` tô Chính ba nút Thử kết nối, Xuất bộ phím tắt, Kiểm tra ngay mà app không (quyết định 2). Hai `ui-seg` (thanh phạm vi, Thoáng/Cân/Đặc) cao 24px vì `.ui-seg__item` không có bậc `lg` và `controls.css` ngoài phạm vi, không 32px như phần thân còn lại; nút `ui-btn` có `aria-pressed` (Song ngữ, kiểm tra cập nhật, Hiện mức dùng) không có dáng đang-bấm trong `controls.css`, Song ngữ mất sắc `primary` cũ, trạng thái chỉ đọc từ chữ nhãn. e2e `shortcuts-capture-mouse` đã xanh trên máy Ice 2026-10-28. Con trỏ: `story-he-ieu-khien-cai-at-plan.md`. **Chủ: Epic 12.**

## Deferred from: hệ điều khiển Library và Chế độ đọc (2026-10-28, ticket 32 của Epic 12)

- Cần mắt: ảnh app thật Library (lưới, trang Tác phẩm, kết quả tìm, Nhập URL) và Chế độ đọc, sáng và tối, cạnh `he-dieu-khien.html`, `library-luoi-rong.html`. Điểm nghi: `ui-seg` 24px giữa thanh trên `md`; mục Trạng thái đang chọn chỉ tô `surface-accent`; cột số dòng nằm ngoài ô dán URL có khớp dòng; nút `aria-pressed` của thanh Chế độ đọc không có dáng bấm. Con trỏ: `story-he-ieu-khien-library-va-che-o-oc-plan.md`. **Chủ: Epic 12.**

## Deferred from: tìm kiếm Library suy chế độ dấu từ cách gõ (2026-10-28, ticket 20 của Epic 5)

- Cần mắt trong app thật: gõ `chi`, `chỉ`, `分久必合`, `zzqq`; đọc dòng trạng thái và ghi chú (hit "chi" đứng trước "chỉ"; truy vấn có dấu không hiện ghi chú; không còn nút "Chính xác dấu | Không dấu"). Windows chưa có lượt e2e nào.
  Chủ: Epic 5. Trỏ: `story-tim-kiem-library-suy-che-o-dau-tu-cach-go-plan.md`, AD-61.
- NFR3 chưa đo ca truy vấn không dấu có ít hit đúng chữ (chưa chạm trần) mà nhiều biến thể dấu: lượt `_nd` vẫn chạy, nên tốn như ca `quick brown fox` trước khi bỏ `_nd` (p95 625–878 ms). Thư viện 6.18 không có dữ liệu dạng này. Số đo: `6-18-ban-do/nfr3-ad61-raw.tsv` (probe A/B).
  Chủ: Epic 5. Trỏ: `story-tim-kiem-library-suy-che-o-dau-tu-cach-go-plan.md`, AD-61 Rule 7.

## Deferred from: nút trên bìa thẻ Library theo mockup (2026-10-28, ngoài cây vé)

- Màu và chiều cao của "Tiếp tục dịch"/"⋯" mới đo trên hai thẻ dựng tay, mang thuộc tính scoped của `LibraryMode`, ở cổng 1420, chưa đo trên thẻ do app render. Cần mắt trong app thật, cả theme sáng và tối: thẻ đang chọn, thẻ rê chuột, focus bàn phím (vòng `on-cover`), mở menu `⋯`.
  Chủ: Epic 12. Trỏ: `plan-nut-tren-bia-library-theo-mockup.md`.

## Deferred from: tra cứu double-click ở Chế độ đọc (2026-10-29, ngoài cây vé)

- Popup tra cứu mới được kiểm bằng vitest và e2e (driver phát `dblclick` trên vùng chọn dựng tay, sự kiện có `isTrusted: false`). Cần mắt người trong app thật: WebKit tách từ chữ Hán thế nào khi double-click thật, bóng `--shadow-popover` ở cả theme sáng và tối, popup lật lên trên ở cuối trang, và dòng Concordance ở bố cục Workspace hẹp (mở ngăn kéo Lookup).
  Chủ: Ice. Trỏ: `plan-tra-cuu-double-click-che-do-doc.md`.

## Deferred from: thứ tự nguồn và đánh số nghĩa (2026-10-29, ngoài cây vé)

- Thứ tự nguồn và số nghĩa mới được kiểm bằng `cargo test` và vitest (happy-dom không dàn trang, không có keymap thật). Cần mắt người trong app thật: `Alt+Shift+↑/↓` có chạy khi focus ở một hàng menu Nguồn không, menu có đóng khi bấm ↑↓ không, thứ tự còn giữ sau khi mở lại app không, và số `::marker` ba chữ số (en-wiktionary, khoảng 138 nghĩa) có tràn ra ngoài cột không.
  Chủ: Ice. Trỏ: `plan-thu-tu-nguon-va-danh-so-nghia.md`.

## Deferred from: Ice ký Story 12.32 khi chưa có lượt CI (2026-10-29)

- Story 12.32 lên `done` khi chưa có lượt CI nào chạy trên nó: `master` đi trước `origin` 134 commit chưa push, lượt CI cuối chạy trên `97bcb587`. Nửa Windows và lượt UTC chỉ chạy ở CI.
  Cần: sau lần push kế tiếp, đọc lượt CI và lượt e2e đêm; đỏ thì ghi vì sao.
  Chủ: Epic 12. Trỏ: commit `8d4c4081`.

## Deferred from: hệ điều khiển phần Workspace còn sót (2026-10-29, ticket 33 của Epic 12)

- Chưa ai nhìn Workspace thật sau khi ba dải gợi ý, tab Tra cứu, ngăn kéo, thanh trạng thái và thanh tiêu đề chuyển sang `ui-*` (sáng và tối), cạnh `he-dieu-khien.html` và `workspace-tinh-chinh.html`; dải gợi ý đổi từ nền `background` sang `surface-sunken`; thanh bố cục `.layout-switch` không viền. Chưa chuyển: bốn liên kết trong câu còn gạch chân `outline` 1,31:1 (`lookup-char`, `lookup-concordance-pointer`, `rl-char`, `rl-concordance`) và ba `mode-tab` ở `App.vue`. e2e `story-12-10`, `story-12-20`, `titlebar-tools` chưa chạy (cổng 1420 bận); đọc lượt nightly.
  Chủ: Epic 12. Trỏ: `story-he-ieu-khien-phan-workspace-con-sot-va-danh-sach-canh-u-plan.md`.
- Ca canh `shapeOffences` của `controls-adoption.test.ts` chỉ tra lớp control ĐẦU TIÊN trong mỗi selector (`classes.find`, có từ trước ticket 33): một selector như `.<khoá SHAPE_EXCEPTIONS> .<lớp control khác> { border: … }` được miễn trọn, lớp sau không bị kiểm dáng. Đo 2026-10-29 trên 67 `.vue`: 0 selector bị che, nên đây là chỗ mù tiềm ẩn, chưa có hại.
  Cần: duyệt mọi lớp control trong selector, chỉ miễn đúng lớp có khoá.
  Chủ: Epic 12. Trỏ: review lần hai của `story-he-ieu-khien-phan-workspace-con-sot-va-danh-sach-canh-u-plan.md`.

## Deferred from: trang Tác phẩm theo mockup, khung phải và nút Dịch · Đọc (2026-10-29, ticket 34 của Epic 12)

- Chưa ai đặt ảnh app thật cạnh `trang-tac-pham.html` cùng khổ để ghi từng khung 1–5 (đầu trang, hai ô Dịch · Đọc, khung phải 320px, số đếm, đầu nhóm dính) là khớp hay vì sao lệch; chưa nhìn dưới 1.100px (khung trượt, `Esc` hai bước, ẩn cột "sửa lúc" rồi cột số câu). e2e `story-12-34`, `story-12-4`, `story-5-8`, `story-5-7`, `story-5-4` chưa chạy (cổng 1420 bận), nên đối chứng thật của AC (gỡ `dispatch('library.open_chapter_reading')` khỏi nút hàng ⇒ spec đỏ, trả lại ⇒ `cmp` trùng byte) cũng chưa làm.
  Chủ: Epic 12. Trỏ: `story-trang-tac-pham-theo-mockup-khung-phai-va-nut-dich-oc-moi-chu-plan.md`.
- Mockup có "Đổi tên hàng loạt" cho nhiều Chương nhưng chưa có lệnh nào làm việc đó, nên trang không dựng; thẻ hàng loạt chỉ có Gộp, Đổi trạng thái, Xuất.
  Cần: Ice quyết có làm lệnh đổi tên hàng loạt không.
  Chủ: Ice. Trỏ: `story-trang-tac-pham-theo-mockup-khung-phai-va-nut-dich-oc-moi-chu-plan.md`.
- Sau lượt nhìn app 2026-10-29, Ice đổi trang Tác phẩm khác mockup `trang-tac-pham.html`: bấm hàng chỉ chọn, khung phải mở bằng nút "⋯" trên hàng (có nút Đóng), khung bỏ "Dịch Chương này"/"Đọc từ Chương này", nút Dịch · Đọc trên hàng luôn Chìm, mọi control 28px, hàng chọn không viền. Mockup và DESIGN chưa ghi các thay đổi này.
  Cần: cập nhật khung 2 và 4 của mockup theo trang hiện tại.
  Chủ: Sally. Trỏ: dòng 🔵 2026-10-29 trong `story-trang-tac-pham-theo-mockup-khung-phai-va-nut-dich-oc-moi-chu-plan.md`.

## Deferred from: mở Epic 13, lưới 7px và canh baseline (2026-10-29)

- Lưới 7px chỉ máy đo được từng khối; độ đều nhịp trên màn thật, và ba nút cửa sổ macOS nằm giữa thanh tiêu đề 42px (AD-58 mục 6, `trafficLightPosition` đo lại), chỉ người nhìn được.
  Cần: một lượt dùng thật của Ice trên sáu bề mặt của mockup `luoi-7px.html` và thanh tiêu đề sau khi entry 1–8 xong.
  Chủ: Epic 13. Trỏ: `tickets/epic-luoi-7px-va-canh-baseline/epic-luoi-7px-va-canh-baseline.md` §Done when 3.
- Bốn điều lưới 7px dựa vào chỉ kiểm được trên WebView2: baseline tự sinh cho phần tử không có chữ trong hàng flex, `round(up, Nch, 7px)`, tỉ số giãn dòng ra đúng bội 7, và viền focus `forced-colors` không đổi sau khi đổi thang điều khiển.
  Cần: một lượt trên máy Windows.
  Chủ: B7. Trỏ: `ux-auratranslate/DESIGN.md` §Lưới 7px.

## Deferred from: Story 14.1, hạ cổng Kiểm M cùng sổ nợ chỉ co lại (2026-10-30)

- Kiểm M chỉ chứng minh văn bản `dispatch` tồn tại, không chứng minh nút bấm được trong app thật; 27 id khai `pointer` (đặc biệt `aim`, `auto`, `via`) chưa có lượt dùng thật.
  Cần: Ice chạy một lượt dùng thật chuột trên các bề mặt Epic 14 trước khi epic `done`.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/tickets.toml`.
  → 🔵 2026-10-31 (Story 14.6): thêm lượt dùng thật tầng khối nhập URL: nhắm khối, loại, đặt vùng, đổi Chương, kết quả nhập khớp; bấm bằng tap-to-click trên trackpad, vì bàn đo chỉ đo giữ 90 ms và `cliclick c:` nhả ngay mất `mouseup` cả trên điều khiển có sẵn. **Chủ: Epic 14.**
  → 🔵 2026-10-31 (Story 14.6): Ice đã dùng thật tầng khối nhập URL trên app thật, phần này và phần tap-to-click của dòng trên rời phạm vi mục, các bề mặt còn lại của Epic 14 vẫn mở. **Chủ: Epic 14.**
  → 🔵 2026-10-31 (Story 14.7): thêm lượt dùng thật cắt cặp ở nhập song ngữ: tới cặp lệch, cắt, bỏ cắt, nhập, đọc kết quả; bàn đo chỉ đo giữ 90 ms, tap-to-click chưa đo. **Chủ: Epic 14.**
  → 🔵 2026-10-31 (Story 14.7): bàn đo mất 1 cú (`mousedown` tới, `mouseup` và `click` không) sau khi con trỏ đã rê và đứng 200 ms, khác mục bấm lặp một điểm; hai lượt sau 0 mất trên 30 cú, nguyên nhân chưa xác định; lượt dùng thật để ý cú bấm điểm cắt không ăn. Trỏ: `14-7-ban-do/ket-qua.md`. **Chủ: Epic 14.**
  → 🔵 2026-10-31 (Story 14.9): thêm lượt dùng thật tám nút lẻ. Bàn đo mất cú ở tải 2–5: 1 trên 23 (`Ẩn`) và 3 trên 25 (ô soạn prompt, Đóng), đều có `mousedown` mà không có `mouseup`, `click`, nguyên nhân chưa xác định. Chưa đo trên app thật: Enter và Space trên nút, nút Ẩn tắt lúc quét. Trỏ: `14-9-ban-do/ket-qua.md`. **Chủ: Epic 14.**
- Hành vi focus của nút mới trên WebView2 (Windows) chưa đo; Epic 14 thêm nút và menu chuột phải chỉ đo trên WebKit và Chromium.
  Cần: kiểm trên WebView2 nút không cướp caret của ô Editor.
  Chủ: B7. Trỏ: `tickets/epic-san-chuot/epic-san-chuot.md`.
  → 🔵 2026-10-30 (Story 14.3): thêm vào phạm vi kiểm hai nút ‹ › của thanh trạng thái, dựa vào `mousedown` bị chặn mặc định để giữ caret; cần xác nhận trên WebView2 `click` vẫn bắn và caret không về `null`. **Chủ: B7.**
  → 🔵 2026-10-31 (Story 14.6): thêm cụm nút trên khối và ‹ › của tầng 2, mang `@mousedown.prevent`; cần xác nhận `click` vẫn bắn và phím `J` chạy tiếp sau khi nút biến mất. **Chủ: B7.**
  → 🔵 2026-10-31 (Story 14.7): thêm đích điểm cắt và hai nút Cặp lệch của màn song ngữ, mang `@mousedown.left.prevent` rồi đưa tiêu điểm về `panel`; cần xác nhận `click` vẫn bắn và `← →` chạy tiếp. **Chủ: B7.**
  → 🔵 2026-10-31 (Story 14.9): thêm nút Ẩn mang `@mousedown.prevent` và lượt trả tiêu điểm của Huỷ, Mục trước, Bỏ chọn; ca Vitest "như WebView2" chỉ chạy trên happy-dom. Cần xác nhận `click` vẫn bắn, gõ tiếp đúng chỗ caret, và phím chạy tiếp sau khi nút biến mất. **Chủ: B7.**
- Hàng chọn cột ở xem trước song ngữ tràn sang cột bảng mã khi ô mẫu dài: `.bip-columns` là flex không `flex-wrap`, nhãn và ô `Cột đích` đè lên danh sách bảng mã.
  Thấy trên ảnh bàn đo 14-7, cửa sổ rộng 1280, dòng đích 48 từ; CSS này story không đổi. Chưa quyết sửa.
  Chủ: Ice. Trỏ: `src/BilingualImportPreviewOverlay.vue` `.bip-columns`.
- Đường phím có thể làm rơi tiêu điểm về `body` ở màn song ngữ: `Enter` làm hàng cuối hết lệch thì `v-if` huỷ `.bip-mismatch-focus`, keydown không còn tới `.bip-screen`, kể cả `Esc`. Suy từ mã, chưa đo; đường chuột không bị vì tiêu điểm ở `panel`.
  Epic 14 cấm đổi đường phím nên story 14.7 không sửa.
  Chủ: Ice. Trỏ: `src/BilingualImportPreviewOverlay.vue` `.bip-mismatch-focus`.

## Deferred from: Story 14.2, menu chuột phải cho thao tác câu của Lưới (2026-10-30)

- Phím `Menu` mở menu câu tại ô có caret, và chuột phải trên Windows đi `mousedown → mouseup → contextmenu` thay vì thứ tự macOS; cả hai chưa chạy trên Windows, và việc WebView2 có tự bôi đen từ khi chuột phải hay không chưa biết.
  Cần: chạy tay trên Windows: chuột phải ở ba cột, phím `Menu`, đóng rồi gõ tiếp.
  Chủ: B7. Trỏ: `tickets/epic-san-chuot/tickets/story-menu-chuot-phai-cho-thao-tac-cau-cua-luoi-plan.md` §Design Notes.
  → 🔵 2026-10-31 (Story 14.10): thêm hai phép kiểm WebView2: rời cửa sổ khi menu câu mở rồi bấm mục (WebKit không bắn `focusout`, WebView2 chưa đo), và caret sau `Esc` ở Lịch sử, cả `Mod+H` lẫn mục menu. **Chủ: B7.**
  → 🔵 2026-11-01 (Story 14.11): trên WebView2, lớp phủ mở bằng chuột không để `Q` lọt vào ô bản dịch, và `Esc` rồi gõ chèn đúng điểm cũ (menu `Công cụ ▾`, nguồn Tra cứu, nút thanh trạng thái). **Chủ: B7.**
- Đo chuột thật ở `_bmad-output/implementation-artifacts/14-2-ban-do/ket-qua.md` đã phủ ba cột, đóng rồi gõ tiếp và Tách câu tắt; còn thiếu ba ca chỉ có sự kiện tổng hợp: Xác nhận trên câu chưa cắt bỏ, `Esc` giữ điểm cắt, bấm ra ngoài.
  Cần: Ice chạy ba ca đó trên app thật.
  Chủ: Epic 14. Trỏ: `_bmad-output/implementation-artifacts/14-2-ban-do/ket-qua.md`.
- Chưa đo: rời cửa sổ khi menu câu đang mở. Nếu WebKit bắn `focusout` thì `onColumnFocusOut` đặt caret `null`, menu vẫn mở và bấm mục không làm gì ngoài `console.warn`.
  Cần: Cmd-Tab khi menu mở trên app thật; nếu tái hiện thì đóng menu ở `blur` của cửa sổ.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/story-menu-chuot-phai-cho-thao-tac-cau-cua-luoi-plan.md` §Review Triage Log.
  → KHÔNG LÀM 2026-10-31 (Story 14.10) — không tái hiện: ba lượt Cmd-Tab thật khi menu mở trên WKWebView macOS 15, mỗi lượt menu còn mở, caret ở đúng câu nhắm, bấm `Cắt bỏ câu` cắt đúng câu; lúc Cmd-Tab chỉ có `blur` của ô và cửa sổ, không `focusout`. Trỏ: `_bmad-output/implementation-artifacts/14-10-ban-do/ket-qua.md`. Phạm vi: `osascript` Cmd-Tab, quay về từ Finder; Cmd-Tab của người qua một ứng dụng thứ ba chưa đo. WebView2 gộp vào mục `B7` `Phím \`Menu\`` của phần này.

## Deferred from: Story 14.3, chọn nhiều đoạn và chuyển Chương bằng chuột (2026-10-30)

- `Mod+Enter` trên 9.850 câu đo 109–119 ms ở cả bản `baseline_revision` của 14.13, vượt trần 100 ms; nghiệm thu `8260a92` ngày 2026-10-24 đo 68–97 ms, phím cuối 56–77 ms nay 80–92 ms. Tải máy tương đương, nguyên nhân chưa quy được.
  Cần: chặn đôi bằng bàn `2-15-ban-do` giữa `8260a92` và `27574847`.
  Chủ: Ice. Trỏ: `_bmad-output/implementation-artifacts/14-13-ban-do/ket-qua.md` §Bàn gõ trước và sau.
  → 🔵 2026-11-02: đo xen kẽ cùng bàn, 9.850 câu, dừng theo yêu cầu của Ice sau 3 phiên: HEAD `d8c6304e` `Mod+Enter` 139 · 113 ms, phím cuối 77 · 97 ms; `8260a92` 78 ms, phím cuối 59 ms. Nghiêng về hồi quy thật nhưng mốc cũ chỉ một phiên, chưa kết luận. Số thô: `2-15-ban-do/ket-qua-t15-*.json`.
- Lượt dùng thật chuột trên cột số câu: kéo, `Shift`+bấm, ‹ › từ ô đang gõ.
  Cần: Ice chạy một lượt trên app thật.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/story-chon-nhieu-oan-va-chuyen-chuong-bang-chuot-plan.md` §Verification.

## Deferred from: Story 14.4, mở Rà soát và Lịch sử bằng chuột (2026-10-31)

- Lượt dùng thật chuột: ô Review Mode (mở, hai nút diff, đóng bằng cùng ô, caret về câu cũ) và Lịch sử phiên bản từ menu câu rồi `Esc`, gõ tiếp không đè chữ.
  Cần: Ice chạy một lượt trên app thật.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/story-mo-ra-soat-va-lich-su-bang-chuot-plan.md` §Verification.
- Bấm lặp đúng một điểm không rê chuột mất `click` (3/8 lần có `click` trên ô preset có sẵn, 7/8 khi chuột dời): `mousedown` tới, `mouseup` không tới. Hành vi có trước story; "bấm lại chính ô đó" của KF-8 đúng là mẫu này. Đo bằng `cliclick`, chưa đo chuột người.
  Cần: Ice bấm ô Review Mode hai lần không rê chuột trên app thật; mất `click` thì tìm nguyên nhân.
  Chủ: Epic 14. Trỏ: `_bmad-output/implementation-artifacts/14-4-ban-do/ket-qua.md`.
- Lớp phủ khác mở bằng chuột khi caret đang trong ô bản dịch có thể để lọt phím xuống ô: WebKit giữ vùng chọn khi cú bấm chuột đổi tiêu điểm, đo được ở mục Lịch sử trước khi sửa. Các nút thanh tiêu đề, thanh trạng thái, `Công cụ ▾` chưa đo.
  Cần: đo từng đường; lọt thì xoá vùng chọn ở một chỗ chung thay vì từng nút. Mất chữ im lặng nên ưu tiên trước khi Epic 14 đóng.
  Chủ: Epic 14. Trỏ: `_bmad-output/implementation-artifacts/14-4-ban-do/ket-qua.md`.
  → 🔵 2026-11-01: Ice cho lập story riêng vì mục này giữ Epic 14 chưa đóng được. **Chủ: Story 14.11.**
  → 🟡 2026-11-01 (Story 14.11): `holdTargetCaret` ở `focus.ts` trong `focusReturnTargetOnOpen` (22/22 lớp phủ) và hai menu (đóng thì `restoreHeldSelection()`). Bàn đo chuột thật vòng 2: mọi đường đo được không lọt `Q`, gỡ `removeAllRanges` cho lọt 17/24. Chưa đo: liên kết bộ nhớ ở dải soát, hai nút Review Mode (quần thể bàn đo chưa có dải soát và Review Mode), chữ vào ô nhập của lớp phủ Glossary và Cài đặt, hai lớp phủ nhập (cần hộp thoại tệp). Chủ: Epic 14. Trỏ: `14-11-ban-do/ket-qua.md`.
- Lượt dùng thật: Review ở A, sang Thư viện, mở B thấy dải đóng; mở lại A khi Review ở A thấy dải còn; flush trượt thì lý do hiện ở Thư viện.
  Cần: Ice chạy một lượt trên app thật.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/story-mo-chuong-khac-khi-review-mode-ang-mo-plan.md` §Verification.

## Deferred from: Story 14.5, thêm thuật ngữ và mở cài đặt Glossary bằng chuột (2026-10-31)

- Lượt dùng thật chuột: chuột phải trong vùng bôi và ở ô số rồi Thêm thuật ngữ, đóng dải bằng `Esc` hay Lưu rồi gõ tiếp vào đúng chỗ caret cũ, `Công cụ ▾` tới mục Ngưỡng quét Glossary từ mục Cài đặt khác. Bàn đo `cliclick` đã chạy ở `_bmad-output/implementation-artifacts/14-5-ban-do/ket-qua.md`, trừ đường Lưu; còn thiếu chuột người.
  Cần: Ice chạy một lượt trên app thật.
  Chủ: Epic 14. Trỏ: `tickets/epic-san-chuot/tickets/story-them-thuat-ngu-va-mo-cai-at-glossary-bang-chuot-plan.md` §Verification.
- Chromium giữ từ bôi ở câu khác khi chuột phải ô số câu, WebKit thì thay vùng chọn; `onSentencePress` xoá vùng chọn nên ô thuật ngữ phải trống, và đóng dải phải trả caret đúng chỗ. Đo trên Playwright Chromium, chưa trên WebView2.
  Cần: kiểm trên Windows: ô số có từ bôi ở câu khác thì ô thuật ngữ trống; `Esc` trả caret về câu cũ.
  Chủ: B7. Trỏ: `tickets/epic-san-chuot/tickets/story-them-thuat-ngu-va-mo-cai-at-glossary-bang-chuot-plan.md` §Design Notes.

## Deferred from: Story 14.8, bật tắt panel bằng chuột (2026-10-31)

- Lượt đêm `41134334441` (2026-10-30, `5e488139`) đỏ: Vitest qua hết 242 tệp nhưng thoát 1 vì `EnvironmentTeardownError`, e2e đỏ 10/59 spec, gồm đo line box, thanh tiêu đề, `Đọc` trên hàng Chương. Lượt `push` cùng commit xanh; 14 commit sau chưa đẩy nên chưa có lượt đêm nào đọc được chúng.
  Cần: đẩy `master`, đọc lượt đêm kế tiếp, spec nào còn đỏ thì tìm nguyên nhân trước khi Epic 14 `done`.
  Chủ: Epic 14. Trỏ: `gh run view 41134334441`.
  → 🔵 2026-11-01: lượt đêm `41241138850` trên `5a871dda` đỏ đúng 10 spec như lượt trước, cùng số ca, nên lỗi lặp đều và không do 14 commit giữa hai lượt; lượt đêm xanh cuối `97bcb587` cách lượt đỏ đầu 171 commit. Chạy 67 spec trên máy (macOS 15, dpr 2, Vite 1421, cây có bản nháp 14.11) đỏ 9: tám spec trùng CI cùng số đọc (`12-2`, `12-7`, `12-8`, `12-9`, `12-14`, `12-18`, `12-34`, `13-4`), nên không do runner dpr 1; `13-7`, `5-11` chỉ đỏ ở CI; `13-6` chỉ đỏ trên máy. Cần: phân từng spec là sản phẩm hỏng hay spec cũ rồi sửa. **Chủ: Epic 14.**
  → 🔵 2026-11-17 (Story 13.9): nightly 43995942157 (`7e6b6b1e`) xanh cả 82 spec, gồm `12-2`, `12-7`, `12-8`, `12-9`, `12-14`, `12-18`, `12-34`, `13-4`, `13-6`, `13-7`, `5-11`; phần phân loại từng spec nằm ở `c5d38600`. **Chủ: Epic 14.**

## Deferred from: `plan-bo-cu-chi-backspace-gop-cau.md` (2026-11-01)

- `check:panel-refs` đỏ từ `48ea2d4b`: `heldCaret` ở `src/commands/focus.ts:434` là ô nhớ cấp module trong tệp không có hàm `reset*`, nên `pre-push` chặn ở cổng thứ sáu dù cả ba commit chưa đẩy lên `origin`.
  Cần: đổi `dropHeldCaret` thành `resetHeldCaret` tự gán `heldCaret = null`, hoặc thêm miễn trừ có lý do; quyết cùng lúc nó có phải dọn khi đổi Tác phẩm không.
  Chủ: Story 14.11. Trỏ: `scripts/check-panel-refs.mjs`.
- Bỏ cử chỉ `Backspace` cũng bỏ `preventDefault()` ở đầu ô, và lượt đo no-op bằng phím thật chỉ phủ WKWebView; Blink phát `beforeinput` ở offset 0 nên WebView2 chưa có số đo.
  Cần: trên Windows, `delete` nhiều cú ở đầu ô có chữ và ô rỗng, đọc lưới và đĩa không đổi.
  Chủ: B7. Trỏ: `_bmad-output/implementation-artifacts/bo-cu-chi-backspace-ban-do/ket-qua.md`.

## Deferred from: canh ô radio/checkbox lên dòng chữ đầu (2026-11-01)

- WebView2 chưa đo: `.ui-check` nay canh ô bằng `padding-block` và `margin` 3,5px, số lẻ nửa điểm ảnh có thể làm tròn khác WKWebView.
  Cần: `e2e/specs/check-box-on-text-line.e2e.mjs` xanh trên Windows, lệch không quá 0,5px.
  Chủ: B7. Trỏ: `src/tokens/controls.css` `.ui-check`.
- Thẻ bảng mã nhập tệp, đích nhập Library, nhập URL, tách Chương và Prompt mới đo bằng Playwright WebKit, chưa đo trong WKWebView vì cần tệp nguồn qua hộp thoại gốc.
  Cần: mở từng lớp phủ trong app, ô nằm giữa dòng chữ đầu.
  Chủ: Ice. Trỏ: `e2e/specs/check-box-on-text-line.e2e.mjs`.

## Deferred from: `plan-cau-dich-tham-khao-bang-cho-glossary.md` (2026-11-01)

- Chưa dùng thật: bấm `Dịch thử` với khoá thật trên một Tác phẩm tiếng Trung và một Tác phẩm tiếng Anh; test chỉ đo tới bước gửi bằng nhà cung cấp giả và cổng đóng.
  Chủ: Ice. Trỏ: `plan-cau-dich-tham-khao-bang-cho-glossary.md` §Verification.

## Deferred from: `epic-dich-nhanh` (2026-11-01)

- Lượt dùng thật của Epic 15: khoá thật trên một Tác phẩm `zh`, một Tác phẩm `en` và một lần nhập URL, kể cả `Dọn` thu nhỏ tệp; test chỉ đo bằng nhà cung cấp giả.
  Chủ: Epic 15. Trỏ: `tickets/epic-dich-nhanh/epic-dich-nhanh.md` §Done when.
  → 🟡 2026-11-11 (Story 15.5) — còn kiểm bằng tay Tab/Space/Enter ở công tắc Tự dịch và tiêu điểm/Esc khi hàng đang chờ hoặc đang dịch; WDIO không kích hoạt nút bằng bàn phím. Trỏ: `tickets/epic-dich-nhanh/tickets/story-tu-dich-hang-ang-mo-o-bang-cho-glossary-handoff.md`. Chủ: Epic 15.
- Windows chưa đo: ô khoá thứ hai trong Credential Manager và `VACUUM` khi kho đang có kết nối ghi.
  Chủ: B7. Trỏ: `tickets/epic-dich-nhanh/epic-dich-nhanh.md` §Done when.
  → 🟡 2026-11-11 (Story 15.5) — chưa chạy công tắc Tự dịch bằng Tab/Space/Enter và kiểm tiêu điểm/Esc trong WebView2 trên Windows. Trỏ: `tickets/epic-dich-nhanh/tickets/story-tu-dich-hang-ang-mo-o-bang-cho-glossary-handoff.md`. Chủ: B7.

## Deferred from: `plan-nightly-e2e-xanh` (2026-11-02)

- `panel-toggle-mouse` đỏ khi không chạy đầu tiên trên máy Ice: `ensureFullLayoutTier` không lặp lại được cùng cỡ, cửa sổ 5000 px lúc chụp `before` rồi 10000 px sau tải lại, hai lần đo khác cỡ. Tỉ lệ panel đúng, CI xanh vì cửa sổ kẹp theo màn hình.
  Cần: spec chụp `before` và `after` ở cùng cỡ cửa sổ.
  Chủ: Ice. Trỏ: `e2e/support/layoutTier.mjs`, `plan-nightly-e2e-xanh.md` §Implementation Notes.
  → 🟡 2026-11-02: giữ nguyên cỡ cửa sổ không đủ; từ vị trí 21 của trọn bộ, sau `location.reload()` lớp `tauri-service` báo `core.invoke not available after 5s timeout` ở mỗi lệnh nên menu không mở kịp, tức lỗi bộ chạy test. Chờ thêm 500 ms không đỡ. Tái hiện bằng 21 spec đầu, 4 phút; 2 spec thì xanh. CI vẫn xanh. **Chủ: Ice.**
- Đường URL: lệnh lazy `preview_chapter_detail` trả `None` khi 4 096 byte HTML thô đầu tiên không có dấu xuống dòng nào. Lỗi có từ Story 6.10a. Khi đó webview xoá cả danh sách khối lẫn tầng luật, im lặng. Đường này chạy mỗi lần đổi luật và mỗi lần dời con trỏ sang Chương k > 0, nên trên trang HTML nén một dòng, tiêu chí 7 của 6.24 (đổi luật thì chỗ gạch đổi ngay) mất khối thay vì đổi gạch.
  Cần: chi tiết lazy không phụ thuộc cửa sổ hiển thị của HTML thô; ca e2e với HTML một dòng dài hơn 4 096 byte.
  Chủ: Ice. Trỏ: `commands/project/mod.rs` `chapter_detail_for_index` → `display_window_for_chapter`; `story-man-xem-truoc-nhap-van-ban-hien-mot-lan-cho-luat-xoa-gach-ng-plan.md` §Review Triage Log.
  → 🔵 2026-11-29: gộp thêm trỏ từ mục trùng Story 14.6 — `src-tauri/src/core/segment/encoding.rs::pipeline_window_for` (`window_safe_prefix` cắt theo dòng ra `None`, trả `import.web_internal_error` cho Chương k > 0). **Chủ: Ice.**
- source_plan: `plan-dien-cau-trung-ngay-sau-khi-xac-nhan.md`
  summary: chưa kiểm trên app thật rằng ký một câu thì câu cùng nguồn trong Chương hiện ngay bản dịch, có dấu TM, vẫn chưa xác nhận; chưa chạy spec e2e nào sau thay đổi.
  evidence: chỉ vitest với mock và `tm_contract` qua vỏ IPC đã chạy; vitest không bắt lỗi khởi động webview.
  Chủ: Ice
- source_plan: `story-moi-luot-dich-mang-ba-cau-ung-truoc-lam-ngu-canh-uong-dich-m-plan.md`
  summary: chưa ai dịch một câu thật với mô hình cục bộ và với preset để xem Xem prompt có 3 câu kề (chỉ đọc) và kết quả không còn chữ câu kề; chưa đối chiếu token vào trước/sau (AD-65 ước +64% ở một câu, số mô hình tính).
  evidence: test chạy máy chủ SSE giả khung viết tay; Ollama/LM Studio thật có thể chép khối ngữ cảnh hoặc không theo định dạng khối, ra *thiếu kết quả AI* ở câu hôm nay vẫn dịch được.
  Chủ: Epic 4
- source_plan: `story-moi-luot-dich-mang-ba-cau-ung-truoc-lam-ngu-canh-uong-dich-m-plan.md`
  summary: lượt dịch một câu ra *thiếu kết quả AI* đã gửi đi và đã tốn token, nhưng màn Xem prompt vẫn ghi "chưa gửi" và không có usage; mọi `Err` sau khi gửi (`reply_empty`, đứt luồng) cũng vậy từ trước.
  evidence: `wire::ai_translate_segment`/`ai_translate_resend` chỉ gọi `mark_prompt_as_sent` ở nhánh `Ok(Done)`; cần Ice quyết lượt lỗi đã tốn tiền có hiện là "đã gửi" kèm usage hay không (FR71, FR76).
  Chủ: Epic 4
- source_plan: `story-muc-glossary-uoc-chen-mang-theo-ghi-chu-o-ghi-chu-noi-ro-uoc-plan.md`
  summary: dòng nhắc "Ghi chú của mục đã chốt được gửi cho AI…" cạnh ô ghi chú (thêm nhanh, sửa trong quản lý Glossary) chưa được nhìn trong app thật.
  evidence: test vitest chỉ canh `aria-describedby` và chữ; bố cục thật chỉ người mở app thấy.
  Chủ: Epic 4
- source_plan: `plan-thanh-doc-dinh-va-danh-sach-dau-sang-workspace.md`
  summary: panel "Chỗ đã đánh dấu" trong Workspace và thanh điều chỉnh dính ở Chế độ đọc chưa được dùng thử bằng chuột thật: "Sửa →" ở hàng 2 trở đi (con trỏ đặt qua `pointerdown`), "Đóng" trả tiêu điểm về lưới, bề ngang panel cạnh lưới, hai bảng modal nằm trên thanh dính.
  evidence: WebDriver nhúng không gửi `pointerdown`, nên e2e tự phát sự kiện đó trước cú bấm; bố cục và cảm giác dùng chỉ người mở app thấy.
  Chủ: Ice
- source_plan: none
  summary: chữ Hán kiểu Song song của tab Hán Việt chưa được nhìn trên Windows thật sau khi tách khoảng âm đọc theo engine (🔵 2026-11-04: nay là `padding-block` của `<rt>` ở `line-height: normal`, WebView2 2px/14px qua `data-web-engine='chromium'`), và ô dịch chưa được kiểm là hết gạch chính tả trên WebView2.
  evidence: 8px/16px đo bằng điểm ảnh mực trên Playwright Chromium 1248 và WebKit 2370 với font đóng gói; phiên bản Chromium của WebView2 trên máy Windows chưa đo, và e2e chỉ chạy macOS.
  Chủ: B7
- source_plan: `_bmad-output/initiative-auratranslate/plan-khong-tach-cau-tai-dau-cham-phay.md`
  summary: `verify` của Story 2.1 trong `tickets/epic-bien-tap-theo-segment/tickets/tickets.toml:8` và AC1 trong plan story đó vẫn ghi tách theo `。！？；`, trái FR23 mới (`。！？`).
  evidence: workflow build không được ghi vào tệp vé; FR23 ở PRD và requirements.md đã sửa cùng commit bỏ `；`.
  Chủ: Ice
- source_plan: `tickets/epic-ai-proofreader/tickets/story-chon-va-quan-ly-chi-dan-proofreader-tren-giao-dien-plan.md`
  summary: Ice chưa chạy lượt dùng thật: viết chỉ dẫn "chỉ so bản dịch với bản gốc của chính câu đó", chọn ở Global, quét lại Chương có seg 162/163; thẻ chỉ dẫn cũng chưa được nhìn trong cửa sổ thật.
  evidence: AC cuối của 9.15 và mục Manual checks; vitest và e2e không thay được kết quả quét thật, và driver WKWebView không mở được ô `<select>` gốc nên spec e2e 9-15 đặt giá trị rồi phát `change`. 🔵 2026-11-05: ô chọn nay là `SelectMenu`, spec bấm chọn bằng chuột thật.
  Chủ: Epic 9
- source_plan: `tickets/epic-quy-uoc-chu-viet/tickets/story-mot-luat-global-anh-dau-va-thay-mot-cho-trong-chuong-ang-mo-plan.md`
  summary: Ice chưa chạy lượt dùng thật (thêm luật `đảm bảo → bảo đảm`, bấm dấu, Nhận thay, F8 qua cả hai họ dấu) và chưa ai đo "không frame nào vượt 50 ms" khi quét Chương trong app thật.
  evidence: epic Done when 4 và AD-67 mục 11; vitest, e2e và số đo Rust (`story_16_1_measure_convention`) không thay được khung hình thật của WKWebView.
  Chủ: Epic 16
- source_plan: `tickets/epic-quy-uoc-chu-viet/tickets/story-mot-luat-global-anh-dau-va-thay-mot-cho-trong-chuong-ang-mo-plan.md`
  summary: phép kiểm luật còn hiệu lực của Nhận thay đọc `global.db` trước lượt ghi `project.db` (`convention_active_rule` ở `commands/segment/wire.rs`), không trong cùng giao dịch như AD-67 mục 7 viết; luật sửa, tắt hay xoá giữa hai bước vẫn được áp.
  evidence: 16.1 chưa có đường sửa/tắt/xoá luật nên khe chưa chạm được; 16.3 thêm các đường đó. Hai kho không có giao dịch chung, nên 16.3 đọc lại luật trong closure ghi hoặc nhờ Winston chữa câu chữ AD-67.
  Chủ: Story 16.3
  → 🟡 2026-11-09 (Story 16.3, Ice chọn hình thi hành được) — nửa tầng Tác phẩm của phép kiểm nằm trong giao dịch `project.db` ở `convention_replace_chapter` (`async`); nửa tầng Global là một lượt đọc `global.db` ngay trước lượt ghi, không nằm trong giao dịch. Khoảng còn hở: một luật Global sửa giữa lượt đọc và lượt ghi vẫn được áp; câu chữ AD-67 mục 7 để Winston chữa. Chủ: Winston
- source_plan: `tickets/epic-quy-uoc-chu-viet/tickets/story-mot-luat-global-anh-dau-va-thay-mot-cho-trong-chuong-ang-mo-plan.md`
  summary: `ai_config_get` giữ khoá `OpenWorkState` qua `keychain::configured()` (`commands/aiconfig.rs:421-424` → :206); một hộp thoại Keychain chờ người bấm làm treo mọi lệnh đồng bộ cần Tác phẩm đang mở.
  evidence: có từ trước 16.1; `sample` lúc spec e2e 16-1 treo trên máy khoá cho thấy main thread chờ mutex trong `read_open_chapter_segments`, một task tokio nằm trong lượt dò Keychain, `SecurityAgent` đang chạy.
  Chủ: Ice
- source_plan: `research-go-cham-luoi-subgrid-webkit/research-go-cham-luoi-subgrid-webkit.md`
  summary: bản dịch lưu trước 2026-11-06 có thể mang `U+00A0` ở chỗ người dùng gõ một dấu cách cuối dòng — dưới `white-space: pre-line` cả Blink lẫn WebKit chèn NBSP thay dấu cách thường, và nó đi thẳng vào `target_text` qua `noteEditorEdit`.
  evidence: đo trên Chrome for Testing 156.0.8078.4 và WebKit 2370; NBSP làm lệch khớp TM chính xác, và làm `scannedText` khác `textContent` nên `wrapProofread` bỏ vẽ ⇒ dấu quy ước im lặng biến mất. Bản vá `pre-wrap` chặn đường sinh ra NBSP mới nhưng KHÔNG dọn dữ liệu cũ.
  Chủ: Ice

## Deferred from: lượt dọn bốn món nợ hạ tầng (2026-11-09)

- source_plan: none
  summary: ba spec e2e đỏ ở nightly — `titlebar-tools` (danh sách Công cụ nay mười mục, không
    chín), `story-12-14-prompt-library` (ô soạn nay cao theo nội dung, không cuộn) và
    `story-16-1-convention-mark-accept` (lưới không đọc lại sau lượt ghi qua IPC; `browser.keys`
    rơi dấu cách) — nay xanh trên máy Ice; chưa lượt nào xác nhận trên runner.
  evidence: máy Ice dpr=2, runner dpr=1 ở 1920×1080 và chạy 73 spec chung một `global.db`, nên ba
    bản sửa chỉ được đo ở một trong hai nơi; nightly kế tiếp là phép đo trên runner.
  Chủ: Ice
- source_plan: none
  summary: `npm run test` thoát 1 với `Errors 1 error` dù 259/259 tệp và 4.106/4.106 ca XANH —
    `EnvironmentTeardownError: Closing rpc while "onUserConsoleLog" was pending`, khai là từ
    `tests/frontend/editorConfirmSegment.test.ts` — nên nó chặn một lượt push ở `pre-push` một
    cách ngẫu nhiên, không kèm một ca đỏ nào để đọc.
  evidence: cùng cây `dd1d3f9c`, lượt đầu đỏ (tải máy 3,18) và lượt hai xanh (tải 61,96) ⇒ chập
    chờn, và KHÔNG theo tải. Tệp đó cố ý chạm hai đường log của sản phẩm (`[editor] flush
    TRƯỢT…`, `[editor] KHÔNG ký segment…`), nên mỗi lượt có log đi qua RPC `onUserConsoleLog` mà
    teardown worker có thể đóng trước. Reporter mặc định ẩn log của tệp XANH, nên lượt chạy đủ
    không cho đếm còn bao nhiêu tệp cùng hình dạng.
  Chủ: Ice
  → 🔵 2026-11-29: gộp thêm ghi nhận cũ từ Story 11.2 (2026-09-26, 1/6 lượt tải cực cao ~346, 1485 ca vẫn xanh). **Chủ: Ice.**
- source_plan: `tickets/epic-quy-uoc-chu-viet/tickets/story-quan-ly-luat-hai-tang-global-va-tac-pham-plan.md`
  summary: lớp phủ Quản lý quy ước vẽ MỌI hàng luật một lúc, không cắt khúc và không cuộn ảo; chưa ai đo nó ở 2.000 luật, là chính con số AD-67 mục 11 lấy làm thang.
  evidence: ngân sách AD-67 mục 11 chỉ nói về lượt quét và bộ khớp, không nói về bảng luật, nên không cổng nào canh chỗ này; vitest dựng 3–4 hàng và e2e cũng vậy, nên cả hai im lặng. Số đo phải lấy trong app thật trên WKWebView, kèm thời gian mở lớp phủ và độ trễ của phím lên xuống.
  Chủ: Ice
  → 🟡 ĐÃ ĐO 2026-11-10 — bàn đo `e2e/measure/convention-manage-2000-rules.e2e.mjs`, app thật trên WebKit 605.1.15, binary **debug** (`cargo build --features wdio`), 2.000 luật tầng Global, máy rảnh (load 4,45 trước / 5,95 sau), hai mẫu: **mở lớp phủ 993 và 969 ms** · **một phím xuống 62 và 61 ms** · **2.000 hàng vẽ hết**, xác nhận không cắt khúc và không cuộn ảo. 🔴 Bản debug KHÔNG làm sai kết luận: phép tách cho thấy `convention_list_rules` chỉ chiếm **26 trên 969 ms (2,7%)**, nên 97% là lượt vẽ trong webview và một bản release không cứu được chỗ này. Đối chiếu thang: AD-67 mục 11 lấy *không frame nào quá 50 ms* cho lượt quét Chương, mà MỘT cú bấm phím ở đây đã 61 ms — giữ phím thì tối đa ~16 hàng mỗi giây. CÒN HỞ: quyết định có cắt khúc hay cuộn ảo hay không là của Ice; bàn đo nằm ngoài `e2e/specs/` nên lượt nightly không trả giá nó, chạy tay bằng `npm run test:e2e -- --spec e2e/measure/convention-manage-2000-rules.e2e.mjs`. Phép đo phím là một `KeyboardEvent` phát trong trang vào đúng handler thật, không phải một cú bấm vật lý.
- source_plan: `tickets/epic-quy-uoc-chu-viet/tickets/story-khong-phai-loi-nho-theo-tac-pham-plan.md`
  summary: nút *Không phải lỗi*, thẻ **Không phải lỗi** của lớp phủ và thanh thẻ (khối `<template v-else>` chưa chỉnh thụt dòng) chưa được chạy trong WKWebView thật: tiêu điểm sau khi bấm nút trong dải, hàng chọn bằng `@pointerdown`, và `onKeydown` đã tắt ở thẻ này mới chỉ có vitest.
  evidence: `conventionStripIgnore.test.ts` và `conventionIgnoreCard.test.ts` chạy trên happy-dom; AGENTS.md ghi WebKit không trao tiêu điểm cho nút trong lưới nên Chromium/Vitest không lộ lỗi loại này.
  Chủ: Story 16.7
  → 🟡 2026-11-11 (Story 16.5) — vế CHUỘT đã đóng bằng `e2e/specs/story-16-5-convention-not-an-error.e2e.mjs`, 3 ca xanh trên WKWebView thật: dấu hiện cho hai câu, nút trong dải ghi nhớ đúng một chỗ và KHÔNG giành tiêu điểm, thẻ liệt kê hàng rồi *Bỏ ghi nhớ* trả dấu về. Lượt đó bắt một lỗi THẬT: hàng của thẻ chỉ chọn theo `@pointerdown` nên không môi trường nào khác chọn được — đã thêm `@mousedown`. CÒN HỞ vế BÀN PHÍM: `e2e/AGENTS.md` ghi rằng bàn đo này không kích hoạt được một `<button>` bằng bàn phím; tôi đã thử cả Tab vào dải (12 lượt, không tới) và `focus()` rồi Space (tiêu điểm vào được, Space không kích hoạt). Vế này thuộc lượt dùng thật của mục `Chủ: Epic 16` đã có, không mở mục song song.
  → 🟡 2026-11-11 (Story 16.7) — khối `<template v-else>` đã thụt lại (chỉ khoảng trắng). Vế bàn phím còn hở thuộc lượt dùng thật của mục Chủ: Epic 16 (tiêu điểm sau khi bấm nút trong dải bằng bàn phím, Space/Enter trên thẻ). Chủ: Epic 16
- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-quy-uoc-chu-viet/tickets/story-xuat-va-nhap-danh-sach-quy-uoc-plan.md`
  summary: Xuất quy ước (và Glossary) ra TSV chỉ tới được bằng cách gõ đuôi `.tsv` trong hộp thoại lưu chỉ có bộ lọc CSV; chưa biết hộp thoại macOS/Windows có ép lại `.csv` không.
  evidence: chưa kiểm (maybe-false, medium nếu đúng: R9 hứa TSV mà giao diện không ra được). Muốn chốt: trong app thật, Xuất CSV/TSV, gõ `x.tsv`, xem tệp ghi ra có đuôi `.tsv` và dấu tab không, trên macOS và trên máy Windows.
  Chủ: Epic 16
- Story 15.5 chưa có CI Windows/UTC cho chính revision triển khai; CI/nightly đã đọc xanh ở `d2cf9d65d71004a0c084bec289757e6fef6a8e08`, trước thay đổi này.
  Cần đọc run chứa revision 15.5 sau khi push; không suy kết quả từ macOS cục bộ hoặc nightly cũ.
  Chủ: Epic 15. Trỏ: `tickets/epic-dich-nhanh/tickets/story-tu-dich-hang-ang-mo-o-bang-cho-glossary-handoff.md` §Parent CI inspection.
  → 🟡 2026-11-11 (Story 15.7) — mục này nhận cả revision 15.6 `c292f35c4311d80343e78438bde3f7d48af335bd` và các commit sau nó tới 15.7: chưa revision nào của 15.5–15.7 lên CI, cần đọc push CI (nửa Windows, UTC) và nightly e2e đầu tiên chứa chúng. Trỏ: `tickets/epic-dich-nhanh/tickets/story-refactor-sweep-plan.md` §Implementation Notes. Chủ: Epic 15.
  → 🟡 2026-11-11 (Story 15.7) — push CI run 43048708565 ở `41ae38264994e83fbc2f12821743417a0f1c055f` xanh cả `check (macos-26)` lẫn `check (windows-2025)`, bước `npm test`, `npm run build`, `cargo test` chạy thật. Còn nightly e2e đầu tiên chứa revision này. Chủ: Epic 15.

## Deferred from: research gõ chậm Song song, pha 0–2 (2026-11-12)

- Lượt vẽ lại gạch chân (`repaintProofreadHost`) gỡ rồi bọc lại mọi ô có dấu trong cả Chương, và tra mỗi câu bằng một lượt quét cả lưới. Chromium 156, 667 câu: 15 ms ở 25 ô có dấu, 72–112 ms ở 100, 0,7–1,4 s ở 667. Nó chạy mỗi lần danh sách câu hay kết quả soát lỗi/quy ước đổi, và sau mỗi `keydown`.
  Quan trọng vì Chương có nhiều dấu sẽ khựng ở mỗi lượt xác nhận và mỗi phím. Chủ: Epic 16. Trỏ: `research-go-cham-luoi-subgrid-webkit/handoff-xac-nhan-song-song.md` §Đã loại.
- Trên `master` sau v1.0.2, lượt quét lại quy ước chữ sau mỗi lần lưu (`conventionState.ts`, `onEditorFlushed`) luôn thay Map kết quả mới, nên cả Chương bị vẽ lại gạch chân mỗi 2–5 giây khi đang gõ liên tục, kể cả khi không có gì đổi.
  Quan trọng vì sẽ phát hành cùng bản kế tiếp, cộng dồn với mục ngay trên. Chủ: Epic 16. Trỏ: commit `c622f334` và mục ngay trên.

## Deferred from: bug 2.19 gõ có dấu ở Song song chậm (2026-11-12)

- Bản sửa `scrollbar-gutter: stable` trên `.grid-scroll` mới đo trên Chrome 157 ở Mac, chưa đo trên WebView2. Tiêu chí 1 và 2 của vé 19 (vệt Performance trên máy ảo Windows khi gõ có dấu bằng EVKey: trung vị ≤ 16 ms, p90 ≤ 25 ms, không tác vụ nào trên 100 ms; bảng trước/sau kèm phiên bản WebView2) đo trên bản `v1.0.3`, theo quyết định của Ice. 🔵 2026-11-13: bản phát hành mang bản sửa là `v1.1.0`, Ice chọn số này thay `v1.0.3`.
  Quan trọng vì nguyên nhân tìm ra trên Chrome của Mac, và chỉ vệt Windows mới chứng minh được nó đúng ở chỗ người dùng gặp lỗi. Chủ: Epic 2. Trỏ: `tickets/epic-bien-tap-theo-segment/tickets/bug-go-co-dau-o-song-song-cham-vi-moi-lan-sua-chu-bo-cuc-lai-ca-luoi-plan.md`, research D13.
- Tiêu chí 4 của vé 19: gõ có dấu ở Song song quá 100 câu trên máy Boot Camp nơi lỗi được báo, chữ phải theo kịp phím gõ. Cần bản `v1.0.3` và máy Windows thật. 🔵 2026-11-13: bản phát hành mang bản sửa là `v1.1.0`, Ice chọn số này thay `v1.0.3`.
  Quan trọng vì máy đó chậm hơn máy ảo, nên đạt trên máy ảo chưa chứng minh được là đạt ở đây. Chủ: B7. Trỏ: mục ngay trên.
- Bug 2.19 thêm `scrollbar-gutter: stable` cho `.grid-scroll`. Chưa ai nhìn trong app thật: ở Chương ngắn (không cuộn) và Chương dài, trên cả ba kiểu xem, lưới phải cuộn được, không cắt chữ, và mép phải phải đúng như Ice chấp nhận (Chương ngắn mất 10px).
  Quan trọng vì e2e chỉ kiểm thuộc tính, không kiểm hình. Chủ: Epic 2. Trỏ: plan bug 2.19, tiêu chí 4.
- `e2e/specs/grid-blocks.e2e.mjs`, ca "Mod+Shift+ArrowDown across the block boundary": đỏ một lần ở máy Ice ngày 2026-11-12 (nhận hàng 221–225 thay vì 199–203), ở cả hai phía của phép sửa 2.19. Lượt chạy lại xanh 5/5; nguyên nhân chưa tìm.
  Quan trọng vì một ca chập chờn ở ranh giới khối che được lỗi thật. Chủ: Epic 2. Trỏ: plan bug 2.19, Review Triage Log.
- Khi một lượt ghi `target_text` không qua gõ phím (`replaceEditorSegment`) chạm câu có chữ chưa flush, mà ô đó đang giữ tiêu điểm, Vue ghi đè chữ đang gõ, và lượt chép lại không đặt lại vì bỏ qua ô có tiêu điểm. Hành vi này có từ trước bug 2.18, ca `gridRestoreEditedText` "ô đang giữ tiêu điểm" ghi nhận nó.
  Quan trọng vì nếu có chỗ gọi chạm được ca này thì người dịch mất chữ đang gõ mà không có báo lỗi. Cần lần từng chỗ gọi (`conventionState.ts`, `proofreadState.ts`, `reviewModeState.ts`, `segmentHistoryState.ts`, `editorPanelState.ts`) xem có giữ tiêu điểm ô hay flush trước không. Chủ: Epic 2. Trỏ: plan bug 2.18, Review Triage Log.

## Deferred from: thiết kế tra bằng một cú bấm, FR21 (2026-11-12)

- Ở `dict-vietphrase.db`, điều kiện tra chính xác `(headword = ?1 OR headword_simp = ?1) AND lang = 'zh'` (`core/dict/query.rs:217`) ra kế hoạch `SCAN`, mất 77 ms một lượt, vì `headword_simp` toàn NULL nên `sqlite_stat1` khiến planner bỏ qua chỉ mục (`dict-core.db` vẫn đi `MULTI-INDEX OR`, 0,0 ms). Mới đo bằng SQLite 3.43 của hệ thống với tham số gắn, chưa đo bằng SQLite bundled của rusqlite 0.40.1.
  Quan trọng vì nếu app cũng quét bảng thì mỗi lượt Auto-Lookup trả thêm khoảng 77 ms ở đường nóng mà AD-26 bắt phải đi B-tree, và tra bằng một cú bấm sẽ gọi đường này nhiều hơn. Chủ: Amelia. Trỏ: commit `2358e434`.

## Deferred from: story 1.23 tra bằng một cú bấm (2026-11-12)

- Tiêu chí 8 của story 1.23: chưa có vệt Performance nào cho thấy việc tô `lookup-active` bằng Custom Highlight API không gây một lần bố cục lại lưới ở Song song 300 câu. Lý thuyết là API này chỉ vẽ lại, nhưng chưa đo trên WKWebView lẫn WebView2.
  Quan trọng vì cú bấm tra là thao tác lặp nhiều nhất, và bug 2.19 cho thấy một lần bố cục ở Song song tốn 39 ms. Chủ: Epic 1. Trỏ: plan story 1.23, Review Triage Log lượt 1.

## Deferred from: Shift+Enter gán lại cho xác nhận câu (2026-11-13)

- Chưa thử trong app thật (WKWebView) rằng khi gán `Shift+Enter` cho *Xác nhận câu đang sửa*, bấm nó trong ô bản dịch thì câu được xác nhận và không có dòng mới chèn vào ô. Test vitest chỉ thấy `preventDefault` được gọi, chưa thấy engine thật bỏ `insertLineBreak`. Với bộ gõ Vietnamese có sẵn của macOS, `Shift+Enter` chốt chữ cũng có thể tới với `isComposing = false`.
  Quan trọng vì nếu engine vẫn chèn dòng thì câu được ký kèm một `\n` thừa. Chủ: Epic 1. Trỏ: `plan-shift-enter-xac-nhan-trong-o-dich.md`.

## Deferred from: Esc trong ô bản dịch ẩn dải nội tuyến (2026-11-13)

- Chưa thử trong app thật (WKWebView): con trỏ trong ô bản dịch, dải đề xuất TM, quy ước hoặc Proofreader đang hiện, bấm `Esc` thì dải ẩn và con trỏ ở yên trong ô. happy-dom không tái hiện tiêu điểm và vùng chọn của WebKit.
  Quan trọng vì nếu lệnh ẩn trả tiêu điểm sai chỗ thì người dịch mất vị trí đang gõ. Chủ: Epic 2. Trỏ: `plan-esc-an-dai-noi-tuyen-tu-o-dich.md`.

## Deferred from: bấm gạch chân Proofreader mở lại dải (2026-11-13)

- Chưa thử bằng chuột thật trên WKWebView: bấm chữ gạch chân của Proofreader sau khi `Esc` đã ẩn dải thì dải hiện lại ở đúng lỗi; bấm ở câu khác thì con trỏ sang câu đó; kéo bôi đen rồi nhả trên chữ gạch chân thì không mở gì. Test chỉ phát `click` tổng hợp trong happy-dom.
  Quan trọng vì cú bấm thật trên WKWebView chạy Vue giữa hai listener, thứ `.click()` không tái hiện. Chủ: Epic 9. Trỏ: `plan-bam-gach-chan-proofread-mo-lai-dai.md`.

## Deferred from: xuất bản dịch đổi ngoặc kép cong (2026-11-13)

- `core::docx::read_element_text` (`src-tauri/src/core/docx/mod.rs`) bỏ qua `Event::GeneralRef` của quick-xml 0.41, nên `&quot; &amp; &lt; &gt;` trong `w:t` rơi im lặng khi đọc `.docx`; `tmx.rs` có xử lý nhánh này.
  Quan trọng vì nhập lại bản rà soát `.docx` hai cột sẽ báo câu có `"`/`&` là "đã sửa" với chữ mất dấu, và chấp nhận thì ghi chữ thiếu dấu vào `target_text`; nhập Tác phẩm `.docx` cũng mất các ký tự đó. Chủ: Ice. Trỏ: `plan-xuat-ngoac-kep-cong.md` Implementation Notes.
- Chưa mở bằng Word/Pages một tệp `.docx` một khối và một `.txt` xuất với ô "ngoặc kép cong" bật để xem `“ ”` đúng chiều, cột nguồn và tiêu đề không đổi. Test chỉ đọc lại XML/tệp.
  Quan trọng vì đây là bản xuất bản gửi người đọc. Chủ: Ice. Trỏ: `plan-xuat-ngoac-kep-cong.md`.

## Deferred from: kéo thả sắp xếp nguồn (2026-11-13)

- Kéo thả trong menu Nguồn mới được kiểm trong happy-dom (rect, pointer capture và `requestAnimationFrame` đều giả). Cần thử bằng chuột thật trên WKWebView: kéo bằng tay kéo ⋮⋮ có mượt không, có lỡ bật/tắt nguồn không, giữ chuột ở mép thì danh sách có tự cuộn không, panel hẹp như ảnh Ice gửi thì công tắc và đầu tên có còn bị cắt không.
  Quan trọng vì happy-dom không dàn trang, nên việc sửa bề rộng chỉ mới được kiểm qua giá trị style. Chủ: Ice. Trỏ: `plan-keo-tha-sap-xep-nguon.md`.

## Deferred from: Chế độ đọc đọc cả Chương đang dịch (2026-11-13)

- Chưa ai đọc một Chương Đang dịch trong app thật. Ice: mở Tác phẩm "test", vào Chế độ đọc, thấy bản dịch của Chương 1 cùng dòng mờ "… N câu chưa dịch", bấm dòng mờ để vào Workspace đúng câu, bật Song ngữ thì không thấy chữ Trung của câu chưa dịch; nút "Đọc" ở trang Tác phẩm có mặt cho Chương Đang dịch.
  Quan trọng vì e2e chỉ đi qua driver, không phải chuột và mắt người. 🔵 2026-11-13: e2e 5-12 đã xanh trên tệp thật sau khi tắt `tauri dev`. Chủ: Epic 5. Trỏ: `story-che-o-oc-oc-ca-chuong-ang-dich-va-tam-ngung-plan.md` §Implementation Notes.

## Deferred from: xoá Chương hẳn và mềm (2026-11-14)

- PRD chưa có FR nào cho xoá Chương và xoá Tác phẩm (FR cao nhất hiện là FR160), trong khi lệnh `delete_chapter` đã có, gồm cả đường xoá thư mục `.atproj` khi Chương cuối không còn gì để giữ.
  Quan trọng vì một hành vi phá dữ liệu (AD-49 lớp iii) đang chạy mà không có yêu cầu nào để đối chiếu. Cần một FR mới qua correct-course. Chủ: Sofia. Trỏ: `plan-xoa-chuong-cung-va-mem.md`.
  → 🔵 2026-12-03: `delete_work` (xoá hẳn một Tác phẩm từ menu "⋯" của thẻ Library, kể cả đang mở) nay đã có; vẫn chưa có FR. Chủ: Sofia. Trỏ: `plan-xoa-tac-pham.md`.
- Tác phẩm giữ lại sau khi xoá mềm Chương hiện cuối (0 Chương hiện ra, còn hàng `chapter_deleted`) không còn đường xoá nào trong UI: nút xoá cần một Chương được chọn, và plan cấm nút xoá Tác phẩm độc lập lẫn màn khôi phục.
  Quan trọng vì Tác phẩm ấy nằm mãi trong Library với thẻ 0/0. Cần quyết định sản phẩm (xoá Tác phẩm hay khôi phục Chương) cùng FR mới ở mục ngay trên. Chủ: Sofia. Trỏ: `plan-xoa-chuong-cung-va-mem.md` §Review Triage Log Q5.
  → ✅ ĐÃ ĐÓNG 2026-12-03 (`plan-xoa-tac-pham.md`): mục "Xoá Tác phẩm…" trong menu "⋯" của thẻ Library gọi `delete_work`.
- Chưa ai xoá một Tác phẩm thật từ menu "⋯" trên `npm run tauri dev`, cả lúc đang đóng lẫn lúc đang mở.
  Quan trọng vì test Rust và vitest không đi qua WKWebView, và đường xoá đang mở đụng `OpenWorkState`, scope `asset://` và các panel. Chủ: Ice. Trỏ: `plan-xoa-tac-pham.md` §Verification.
  → ✅ ĐÃ ĐÓNG 2026-12-03 (`plan-xoa-tac-pham.md`): Ice xoá thử một Tác phẩm thật trên `tauri dev`, xoá thành công.
  → 🟡 2026-12-04: Ice xác nhận lượt đó xoá Tác phẩm ĐANG MỞ; xoá Tác phẩm đang đóng trên `tauri dev` chưa ai thử. Chủ: Ice. Trỏ: `plan-sua-review-xoa-tac-pham.md`.
  → ✅ ĐÃ ĐÓNG 2026-12-04 (`plan-sua-review-xoa-tac-pham.md`): Ice xác nhận đã xoá thật cả Tác phẩm đang đóng lẫn đang mở trên `tauri dev`; dòng 🟡 trên ghi sai.
- `library_delete_work` khi gốc Library không phân giải được chưa có test: phải trả lỗi mà không đóng Tác phẩm đang mở, không xoá gì.
  Quan trọng vì nhánh này chạy TRƯỚC khi lấy Tác phẩm khỏi `OpenWorkState`; `MockRuntime` luôn phân giải gốc qua `document_dir`, override chỉ có ở feature `wdio`. Chủ: Ice. Trỏ: `plan-sua-review-xoa-tac-pham.md` §Phase 1 R4.
- Chưa ai kiểm trên `npm run tauri dev` hai sửa đổi của `plan-sua-review-xoa-tac-pham.md`: Tab bị nhốt giữa hai nút của hộp thoại xoá Tác phẩm và hợp âm (Mod+K, đổi mode) không chạy khi nó mở; xoá Tác phẩm ĐANG MỞ có ảnh rồi nhập lại cùng tên trong cùng phiên thì ảnh vẫn hiện.
  Quan trọng vì vitest không đi qua WKWebView và test Rust chỉ kiểm `Scope::is_allowed`, không kiểm ảnh thật hiện ra. Chủ: Ice. Trỏ: `plan-sua-review-xoa-tac-pham.md` §Sau khi xong.

## Deferred from: tắt kiểm chính tả của webview trên mọi ô nhập (2026-11-14)

- WebView2 chưa đo: `index.html` nay đặt `spellcheck="false"` ở `<html>` để mọi ô nhập kế thừa; mới đo kế thừa bằng Playwright Chromium 156 và WebKit 27.2, chưa trong app Windows đã cài.
  Cần: gõ sai chính tả vào ô tìm Lookup, ô Editor và một ô trong Settings, không hiện gạch đỏ, menu chuột phải không gợi ý sửa.
  Chủ: B7. Trỏ: `tests/frontend/spellcheckRoot.test.ts`.

## Deferred from: bảng Mod+K mở Tác phẩm và chạy lệnh (2026-11-14)

- Chưa ai dùng bảng Mod+K trong app thật. Ice: đặt con trỏ trong ô dịch, bấm `Mod+K`, gõ không dấu một phần tên Tác phẩm, Enter thì vào Workspace đúng Chương và vị trí đọc cuối; mở lại, Esc thì con trỏ về đúng ô cũ; bấm một dòng lệnh bằng chuột thì lệnh chạy.
  Quan trọng vì test chỉ dùng `textarea` trong jsdom, không phải ô Editor trong WKWebView. Chủ: Ice. Trỏ: `plan-bang-mod-k-mo-tac-pham-va-chay-lenh.md`.
  → 🔵 2026-11-14: thêm vào lượt dùng thật: nền phía sau bảng tối đi (`backdrop-filter: brightness(0.82)`) ở cả hai theme; Playwright WebKit không vẽ `backdrop-filter` nên chỉ Chromium đã thấy. Chủ: Ice. Trỏ: `plan-bang-mod-k-noi-hon-bo-vien.md`.
- Mọi `*Overlay.vue` (Settings, TM, nay cả bảng Mod+K) gắn `@keydown.esc` trên scrim; bấm chuột vào vùng scrim ngoài khung có thể đưa tiêu điểm về `body`, khi đó Esc và Tab không tới lớp phủ mà `isBlocked` vẫn nuốt phím toàn cục. Chưa đo trong WKWebView.
  Quan trọng vì người dùng chỉ còn nút đóng để thoát. Chủ: Ice. Trỏ: `plan-bang-mod-k-mo-tac-pham-va-chay-lenh.md` §Review Triage Log.
  → 🔵 2026-11-14: bảng Mod+K nay đóng khi bấm ra ngoài và chặn mousedown trên scrim, nên không còn mắc; Settings và TM vẫn như cũ. Chủ: Ice.
  → 🟡 2026-11-14: cả 26 `*Overlay.vue` nay chặn mousedown trên phần tử gốc (`tests/frontend/overlayScrimFocus.test.ts`); Playwright WebKit 2370 xác nhận tiêu điểm ở lại ô đang gõ và Esc tới lớp phủ. Còn: bấm nền rồi Esc trong app thật (WKWebView). Chủ: Ice.

## Deferred from: bấm "Tra riêng" ở panel Lookup mở popup tra cứu (2026-11-14)

- Chưa ai dùng popup "Tra riêng" trong app thật. Ice: tra một câu không có trong từ điển, bấm vài chữ ở dải "Tra riêng", popup hiện dưới chữ và panel giữ câu; chữ ở hàng cuối thì popup lật lên trên, không tràn khỏi vùng cuộn (AC3); bấm vùng trống hoặc Esc thì con trỏ về chữ (AC2); ghim một mục trong popup.
  Quan trọng vì happy-dom không đo hình học và không chuyển tiêu điểm khi bấm. Chủ: Ice. Trỏ: `plan-tra-rieng-mo-popup-tra-cuu.md`.

## Deferred from: story 6-25 màn nhập một khối chung (2026-11-15)

- Kéo một tệp từ Finder thả lên lớp phủ nhập chưa thử ở app thật: khung nét đứt hiện, tệp vào tab Tệp. e2e chỉ đi qua sự kiện `aura://file-dropped` do JS phát, không qua kéo-thả hệ điều hành.
  Quan trọng vì khung kéo dựa vào `aura://file-drag-enter` mang số tệp từ Rust, vitest và e2e không đo được. Chủ: Epic 6. Trỏ: `e2e/specs/story-6-25-import-entry.e2e.mjs`.

## Deferred from: story 8-18 Màn Xuất gọn (2026-11-16)

- source_plan: `_bmad-output/initiative-auratranslate/tickets/epic-cau-noi-reviewer/tickets/story-man-xuat-gon-cot-cau-hinh-cot-xem-truoc-chan-dinh-plan.md`
  summary: Lượt dùng thật màn Xuất mới ở cửa sổ 1280×860: bản xem trước và nút Xuất hiện không cuộn, đổi một lựa chọn thì cột cấu hình giữ vị trí cuộn và chân dính còn đó, ba nhãn phạm vi không bị cắt.
  evidence: e2e chỉ đo lúc vừa mở với một Chương ba câu; vị trí cuộn khi đổi lựa chọn và tổ hợp dài nhất (Nhiều Chương + theo link gốc có ảnh thiếu link + bật ghi nguồn) cần mắt người trong WKWebView. Chủ: Epic 8.

## Deferred from: Xuất Chương Save As (2026-11-16)

- Kiểm Save As trong app macOS thật: tên/bộ lọc, huỷ, đổi tên và xác nhận thay thế; test IPC không chứng minh hộp thoại native. Chủ: Ice. Trỏ: `plan-xuat-chuong-save-as.md`.
- Kiểm Save As và thay thế tệp trên Windows sau khi đẩy mã; máy hiện tại chỉ kiểm Rust/macOS. Chủ: B7. Trỏ: `plan-xuat-chuong-save-as.md`.

## Deferred from: mở Epic 17, lớp phủ một bề rộng (2026-11-17)

- Máy đo được bề rộng khung và số vùng cuộn; cảm giác một bề rộng chung, ô chữ giãn trên màn vốn hẹp, và nút chân luôn thấy khi cuộn chỉ người dùng thật mới xác nhận được.
  Cần: một lượt dùng thật của Ice trên các màn của mockup `lop-phu-mot-be-rong.html` và ba lớp phủ khác do Ice chọn, sau khi entry 1–6 xong.
  Chủ: Epic 17. Trỏ: `tickets/epic-lop-phu-mot-be-rong/epic-lop-phu-mot-be-rong.md` §Done when 5.

## Deferred from: Story 13.9, Refactor sweep lưới 7px (2026-11-17)

- e2e `titlebar-tools` đỏ hai ca trên `f01fe131` (đo trên cây gốc và cây có diff 13.9, cùng hai ca): danh sách Công cụ có thêm `library.add_chapters` (`8094be23`) và `palette.open` (`0c8f8d43`) mà `ITEM_IDS` của spec không có, ca `glossary.manage.open` đỏ theo. Nightly chưa thấy vì 48 commit chưa đẩy.
  Cần: cập nhật `ITEM_IDS` theo menu mới khi menu xếp lại theo nhóm.
  Chủ: Story 17.6. Trỏ: `e2e/specs/titlebar-tools.e2e.mjs:6`, `tickets/epic-lop-phu-mot-be-rong/tickets/tickets.toml` entry 6.
- Hàng một dòng chưa khai chiều cao bội 7 vì lệch bậc, có thể xuống dòng hoặc không với tới: `.lookup-head-row` (37), `.review-bar` (ba `<p>` cao 35, xuống dòng), `.ai-batch-row` (~25,8), `.hist-row` và `.aip-bh` (con có viền 22/23), `.pl-kind` (30), `.work-stat` (xuống dòng ở thẻ 238px), `.lookup-tabs` (khai 28 làm `.lookup-tabrow` 31, 13-6 đỏ); chưa đo được vì cần dữ liệu một e2e không dựng được: `.aip-tabs`, `.aip-brow`, `.aip-set-field`, `.ex-legend`, `.cm-row`, `.tm-legend-item`, `.crv-group-head`; không với tới: `.bip-head`, `.bip-chapters-entry`, `.ip-chapters-entry`, `.rl-head`, `.lcp-head`.
  Cần: Ice chọn từng hàng giữ nguyên hay sửa nguồn lệch (không hạ bậc); hàng đo được thì thêm vào bảng của `story-13-9`.
  Chủ: Ice. Trỏ: `e2e/specs/story-13-9-chieu-cao-hang-va-icon.e2e.mjs`, `tickets/epic-luoi-7px-va-canh-baseline/tickets/story-refactor-sweep-plan.md` §Code Map.
  → 2026-11-17 (Story 13.9): ca `.lookup-collapse` của `story-13-9` `skip` khi máy không có nguồn từ điển, nên CI (không có từ điển thật) không bao giờ chạy nó. Chủ: Ice.
  → 2026-11-17 (Story 13.9): chevron trong nút chỉ có biểu tượng nay đặt đáy trên baseline, nên có thể trông cao hơn quy tắc chevron của DESIGN.md (quy tắc đó nói chevron "đứng cạnh chữ", hạ 3px); cần Ice nhìn ở lượt dùng thật. Chủ: Ice.

## Deferred from: Di chuyển đến câu chưa xác nhận (2026-11-29)

- FR25 và bảng Phím của EXPERIENCE.md chưa nêu hai lệnh `editor.next_unconfirmed` / `editor.prev_unconfirmed` mà Ice chọn 2026-11-29 (kể cả câu rỗng, dừng ở biên, không phím mặc định).
  Quan trọng vì PRD đang là nơi duy nhất định nghĩa các lệnh điều hướng câu. Chủ: John. Trỏ: `plan-den-cau-chua-xac-nhan.md`.
- Lượt dùng thật hai lệnh đó bằng phím tự gán trong WKWebView chưa ai làm. Chủ: Ice. Trỏ: `plan-den-cau-chua-xac-nhan.md` §Manual checks.

## Deferred from: Dịch một câu ra ba bản (2026-11-30)

- Lượt dùng thật ba bản bằng nhà cung cấp của Ice trong app thật: ba bản có khác nhau, giữ thuật ngữ Glossary, đổi qua lại bằng chuột và kéo vách panel thật chưa ai làm; e2e chạy với cổng nghe cục bộ và ép bề rộng. Chủ: Ice. Trỏ: `plan-dich-mot-cau-ra-ba-ban.md` §Manual checks.
- Dịch vùng chọn, cả Chương và thử lại vẫn dùng `BLOCK_FORMAT_INSTRUCTION` tiếng Anh. Đo 2026-11-29 bằng `gemini-3.5-flash-lite`, đường một câu cũ, bộ prompt rút gọn: 3/30 lượt trả chữ Hán thay vì tiếng Việt; chỉ dẫn tiếng Việt 0/30. Chưa đo trên lô và bộ prompt thật. Chủ: Ice. Trỏ: `plan-dich-mot-cau-ra-ba-ban.md` §Design Notes.
- `EXPERIENCE.md` và `DESIGN.md` chưa nêu ba thẻ của panel AI (cạnh nhau từ 210px mỗi cột, xếp dọc khi hẹp, cờ từng thẻ). Chủ: Sally. Trỏ: FR162, AD-70 mục 7.
- AD-70 test (p) chỉ đứng ở cấu trúc: hai cột mốc đọc bằng `tx` trong cùng closure `store.write` của `promote_inner`, nhưng chưa có móc để chen một lượt flush giữa đọc và ghi, nên dời phép đọc ra ngoài giao dịch chưa làm đỏ ca nào. Chủ: Amelia. Trỏ: AD-70 mục 6, `src-tauri/src/commands/segment/targets.rs`.

- source_plan: `_bmad-output/initiative-auratranslate/plan-nhap-song-ngu-giu-khoi-doan.md`
  summary: Nút "Nhập không khớp" (`MismatchedRowPolicy::ImportUnlinked`) gộp cả một hàng lệch thành MỘT segment, nối các đoạn bằng dấu cách; với `.docx` một hàng (cả Chương) đó là một segment ~12 nghìn ký tự, mất mọi ranh giới đoạn.
  evidence: có từ trước thay đổi này (chế độ Tách câu trên cùng tệp cho ra y hệt); chế độ Giữ khối đoạn làm nó dễ gặp hơn vì hàng lệch giờ là chuyện đoạn. Chủ: Ice. Trỏ: `pipeline.rs` nhánh `ImportUnlinked` trong `split_segments_step`.
  → ✅ ĐÃ ĐÓNG 2026-12-02 (plan-nhap-luon-giu-ranh-gioi-doan) cho chế độ Giữ khối đoạn: mỗi đoạn nguồn một segment ghép theo thứ tự, đều chưa nối.
  → 🟡 Tách câu vẫn một segment mỗi hàng lệch. Chủ: Ice.

- source_plan: `_bmad-output/initiative-auratranslate/plan-nhap-luon-giu-ranh-gioi-doan.md`
  summary: Chưa ai nhập lại tệp `.docx` thật trong `docs/` bằng "Nhập luôn, nối sau" ở Giữ khối đoạn trong app thật; lưới Dịch phải có 39 dòng, mỗi dòng mang dấu chưa nối.
  evidence: chỉ có ca Rust trên tệp thật, chưa có lượt dùng trong app. Chủ: Ice. Trỏ: `plan-nhap-luon-giu-ranh-gioi-doan.md` §Manual checks.
  → ✅ ĐÃ ĐÓNG 2026-12-02 (plan-nhap-luon-giu-ranh-gioi-doan) — Ice nhập lại trong app thật và xác nhận ổn.
- source_plan: `_bmad-output/initiative-auratranslate/plan-nhap-luon-giu-ranh-gioi-doan.md`
  summary: Ca e2e "Nhập luôn, nối sau" ở `e2e/specs/story-12-6-import-preview.e2e.mjs:195` dùng CSV chỉ lệch ở Tách câu (`甲。乙。,Mot hai`), mà màn xem trước mặc định Giữ khối đoạn từ 37e3f5dd, nên có lẽ hàng không lệch, `primaryDisabled` sai, và ca chưa từng chạm nhánh khối của ImportUnlinked.
  evidence: chưa xác minh (maybe-false, nếu đúng là medium); đọc lượt nightly e2e gần nhất cho spec này hoặc chạy riêng nó sẽ phân xử. Chủ: Amelia. Trỏ: `src/config/project.ts:917`.
  → 🔵 2026-12-05: đúng — lượt CI bấm tay 47380313186 (commit 88893167, nhánh tạm Thôi Xao) đỏ ở ca này: `expect(received).toBe(expected)`.
- source_plan: `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md`
  summary: Hai spec e2e đỏ vì mã nhập song ngữ đổi mà spec chưa theo: `story-12-14-tm-only-mine` gọi `preview_bilingual_import_from_file` thiếu khoá bắt buộc `paragraphBlocks` (37e3f5dd); ca đầu của `story-12-6-import-preview` và `story-6-25-import-entry` chờ câu "Chỉ tải đúng 3 link" mà d85703b9 đã bỏ (nhận chuỗi rỗng).
  evidence: lượt CI bấm tay 47380313186, macOS e2e đỏ đúng ba spec này; nightly gần nhất (45528821317, 2026-11-25, trước hai commit) không đỏ chúng; nhánh Thôi Xao chỉ đổi năm chuỗi `vi.json` không spec nào đọc. Chủ: Amelia. Trỏ: `e2e/specs/story-12-14-tm-only-mine.e2e.mjs:43`, `story-12-6-import-preview.e2e.mjs:185`.

- source_plan: `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md`
  summary: Chưa ai nhìn bản dựng macOS thật mang tên Thôi Xao (Dock, Finder, menu, hộp thoại Giới thiệu, title cửa sổ, icon và độ tràn viền, màu lam Hồ thu hai theme, ảnh website) nên REQ-06, REQ-14, REQ-15, REQ-21 chưa nghiệm thu.
  evidence: chỉ có test Rust/vitest và ảnh chụp bằng script; `tauri build --bundles app,dmg` dựng được `Thôi Xao.app` nhưng `bundle_dmg.sh` lỗi trên máy của agent, nên chưa có `.dmg` để thấy tên tệp và cửa sổ cài; `Decision:` về `productName` có dấu chưa ghi. Chủ: Ice. Trỏ: `story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md` §Verification.
  → ✅ ĐÃ ĐÓNG 2026-12-05 (story-ung-dung-mang-ten-va-mau-thoi-xao) — Ice kiểm bản macOS thật, mọi thứ hoạt động bình thường.
- source_plan: `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md`
  summary: Chưa ai thấy bản macOS có tệp `ThoiXao.app` (tên bản địa hoá) trong app thật: Finder, Dock, Launchpad, menu, hộp Giới thiệu phải hiện `Thôi Xao`; ổ đĩa `.dmg` là `ThoiXao`; hộp thoại Gatekeeper mà INSTALL.md dòng 42, 52 trích nguyên văn có thể đổi chữ.
  evidence: chỉ đo `NSURLLocalizedNameKey` trên bản dựng của agent; Gatekeeper chỉ hiện với tệp tải về có cờ quarantine. Chủ: Ice. Trỏ: `story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md` §Plan Change Log.
  → 🟡 2026-12-05: Ice kiểm `ThoiXao.app` trong app thật, đạt. Còn chữ hộp thoại Gatekeeper mà INSTALL.md dòng 42, 52 trích, chỉ thấy với bản tải về ở lượt release. Chủ: Ice.
- source_plan: `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md`
  summary: Windows chưa kiểm: MSI mới có nâng cấp tại chỗ từ 1.3.0 (REQ-10, `upgradeCode` ghim), tên `Thôi Xao` hiển thị đúng ở Start, Programs and Features, tiêu đề cửa sổ, và tên tệp `thoixao_…msi` sau đổi tên ở `release.yml`.
  evidence: máy hiện tại chỉ có macOS; MSI lấy từ nhánh tạm có `upload-artifact`. Chủ: B7. Trỏ: `story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md` REQ-06, REQ-10.
  → 🟡 2026-12-05: Ice cài MSI xem trước (CI 47380313186) lên máy Windows, nâng cấp và tên hiển thị đạt. Còn: thư mục cài `ThoiXao` (template WiX riêng) chưa thấy trên MSI thật; tên tệp `thoixao_…msi` chỉ thấy ở lượt release. Chủ: B7.
  → 🔵 2026-12-05: `productName` nay là `ThoiXao` nên lối tắt và thư mục Start menu thành `ThoiXao`, Programs and Features và tiêu đề trình cài giữ `Thôi Xao` qua template WiX; cả hai chưa thấy trên MSI thật. Chủ: B7.
- source_plan: `_bmad-output/backlog/story-ung-dung-mang-ten-va-mau-thoi-xao-plan.md`
  summary: INSTALL.md nay gọi app là Thôi Xao ("Thôi Xao.app" Not Opened, Launch Thôi Xao) nhưng ảnh trong `install-guide/` vẫn chụp hộp thoại và cửa sổ mang tên AuraTranslate, nên chữ và ảnh lệch nhau.
  evidence: story cấm đụng ảnh `install-guide/`; chụp lại cần bản cài thật trên macOS và Windows. Chủ: Ice. Trỏ: `INSTALL.md` §macOS Bước 3–5, §Windows Bước 4–5.
- source_plan: `_bmad-output/initiative-auratranslate/design-direction-ho-thu/design-direction-ho-thu.md`
  summary: DESIGN.md chung đã mang giá trị Hồ thu (46 màu mỗi theme, bo 10/8, panel tách bằng khe 14px cộng bóng, thanh điều hướng có lockup) nhưng app vẫn chạy bảng cũ: `tokens.json`, bảng đóng băng của `check-tokens.mjs`, component và ảnh website chưa đổi.
  evidence: Ice duyệt hướng 2026-12-05; chưa có story thi công. Chủ: Ice (mở story qua Sofia). Trỏ: `design-direction-ho-thu/DESIGN.md` §Việc của story thi công.
  → 🟡 2026-12-05 (Story 4): token, cổng `check:tokens`, khe 14px + bóng, vùng giấy ấm, thanh điều hướng có lockup và tông bìa 7 đã vào app. Còn AP-1…AP-6: kiểu "đang chọn" ngoài thanh điều hướng, nút chính/phụ, bo `control` 8px, nhóm phân đoạn trong panel, bảng quản lý, nhãn, thẻ Tác phẩm ngoài tông bìa, và chụp lại `website/assets/screenshots/`. Chủ: Story 5.
  → 🟡 2026-12-05 (Story 5): AP-1…AP-6 vào app (một ngôn ngữ chọn, nút Chính `primary`/Phụ không viền, bo 8px, nhóm phân đoạn rãnh, icon Sửa/Xoá trên hàng, nhãn không viền, thẻ Thư viện) và hai DESIGN.md đã ghi 🔵. Còn: chụp lại năm ảnh `website/assets/screenshots/` và Ice xem app thật hai theme (REQ-34, REQ-35). Chủ: Story 5.
  → 🟡 2026-12-06 (Story 5): năm ảnh `website/assets/screenshots/` đã chụp lại từ app đã xong. Còn: Ice xem app thật hai theme và duyệt năm ảnh (REQ-34, REQ-35), rồi quyết rãnh `surface-sunken` của nhóm Trung | Hán Việt nằm trong vùng giấy `surface-page` (REQ-04 đòi rãnh, Hồ thu §Do's cấm `surface-sunken` trong vùng giấy). Chủ: Story 5.
- source_plan: `_bmad-output/backlog/story-mot-ngon-ngu-chon-va-bo-khung-thua-ho-thu-plan.md`
  summary: e2e `story-12-14-tm-only-mine` đỏ cả hai ca vì gọi `preview_bilingual_import_from_file` thiếu khoá `paragraphBlocks`, lệnh đã đòi khoá này từ 7e900a0f (2026-12-02).
  evidence: đỏ ở lượt e2e 2026-12-06 (macOS, `--features wdio`) với "missing required key paragraphBlocks" tại `e2e/specs/story-12-14-tm-only-mine.e2e.mjs:43`; spec sửa lần cuối 2026-10-20, không do Story 5. Nightly e2e sẽ đỏ theo. Chủ: Ice.
  → ✅ ĐÃ ĐÓNG 2026-12-06 — spec gửi `paragraphBlocks: true` (mặc định `BILINGUAL_PARAGRAPH_BLOCKS_DEFAULT`) cho cả `preview_bilingual_import_from_file` lẫn `confirm_bilingual_import`; chạy riêng spec: 2 passing (macOS, `--features wdio`).
- source_plan: `_bmad-output/initiative-auratranslate/plan-ai-config-get-cho-keychain.md`
  summary: Kho Windows (và Secret Service) chưa được đọc nguồn xem có `search` không; nếu không, `configured_account` quay về `get_password` (AD-72 mục 5) và `ai_config_get` chưa đo trên Windows.
  evidence: chỉ kiểm trên macOS (mock có search; kho Apple search chỉ `load_attributes`). Cần đo `ai_config_get` lượt đầu trên MSI thật. Chủ: B7.
  → ✅ ĐÃ ĐÓNG 2026-12-06 — kho Windows có `search` nhưng chỉ nhận khoá `pattern`, nên spec `service`/`user` trả lỗi và `key_configured` sẽ luôn là "chưa rõ" trên Windows; nay search chỉ chạy trên macOS, Windows đọc khoá như trước AD-72 nên không còn gì mới để đo (AD-72 mục 5 🔵).
- source_plan: `_bmad-output/initiative-auratranslate/plan-ai-config-get-cho-keychain.md`
  summary: Lần mở màn Dịch đầu tiên sau khi bật app làm luồng webview bận ~300 ms (162–213 ms tới lúc hàng hiện, rồi 120–140 ms nữa), các lần sau 75–85 ms; Vue chỉ ~55–80 ms (`DockviewPortals`), ~200 ms còn lại chưa rõ nguồn.
  evidence: bàn đo `e2e/measure/continue-translation-cold.e2e.mjs` (dòng "JS bận", "vue"), macOS, debug `--features wdio`, 7 lần mở lạnh 2026-12-06; vẽ trước 951 chữ Hán bằng font CJK không đổi số. Cần bản Timelines của Safari Web Inspector để phân bố layout với JS. Chủ: Ice.
  → 🟡 2026-12-06: bọc getBoundingClientRect/getComputedStyle/offset*/client*/scroll* trong lượt mở lạnh: chỉ 1 lời gọi >3 ms (7 ms, `clientWidth` trong dockview), nên ~200 ms không phải layout bị JS ép. Còn lại: JS ngoài Vue hay bước style/layout/paint tự nhiên của WebKit, chỉ Timelines của Safari Web Inspector tách được. Chủ: Ice.
- source_spec: `_bmad-output/initiative-auratranslate/tickets/epic-phat-hanh-va-tin-cay/tickets/story-bam-cap-nhat-ngay-trong-app.md`
  summary: Nâng thật bằng nút Cập nhật giữa hai release đã đăng (bản đầu mang nút → bản kế tiếp) chưa kiểm được ở lần phát hành có nút, vì bản kế tiếp chưa tồn tại; 10.12 chỉ kiểm giữa hai bản dựng thử.
  evidence: AD-74 Chưa đo (ii), Decision của Ice 2026-12-07 ở epic. Kiểm trên macOS ở lần phát hành sau, gồm cả trường hợp `/Applications` không ghi được và Gatekeeper với bundle bị thay. Chủ: Epic 10.
- source_spec: `_bmad-output/initiative-auratranslate/tickets/epic-phat-hanh-va-tin-cay/tickets/story-nguoi-dung-cu-mo-thoixao-thay-nguyen-du-lieu.md`
  summary: Windows: nâng 1.4.0 lên bản ThoiXao (`%APPDATA%`, thư mục Library, Credential Manager, exe đổi tên dưới `upgradeCode` ghim, ghim taskbar) và cập nhật trong app (`passive` + UAC, mở lại, chữ đang gõ còn) chưa đo.
  evidence: AD-73 Chưa đo (iii), AD-74 Chưa đo (iii). Chủ: B7.
  → 🔵 2026-12-07 (Story 10-11): `tauri.conf.json` ghim `publisher` `ztavi`, nên khoá registry MSI `HKCU\Software\{{manufacturer}}\{{product_name}}` đổi từ `auratranslate\ThoiXao` sang `ztavi\ThoiXao`; ai cài vào thư mục tuỳ chọn bị đưa về `C:\Program Files\ThoiXao\` ở lần nâng này. Cần đo trên Windows. Chủ: B7.
- source_spec: `_bmad-output/initiative-auratranslate/tickets/epic-phat-hanh-va-tin-cay/tickets/story-bam-cap-nhat-ngay-trong-app-plan.md`
  summary: Windows: nếu `Update::install` lỗi SAU khi `on_before_exit` đã chạy `run_exit_close`, app còn chạy với kho đã đóng; chưa đo vì mã Windows không dựng được trên máy Ice.
  evidence: `core/update/mod.rs::install`, `commands/update.rs::build_updater`; nối với mục B7 về `passive` + UAC. Chủ: B7.
  → 🔵 2026-12-07 (Story 10-12, review): sau lỗi đó màn Cập nhật vẫn hiện "Thử cài lại", nên người dùng bấm tiếp trên một app đã đóng kho; cần đo cùng lượt Windows. Chủ: B7.

## Deferred from: FR163 Sao chép bản dịch (2026-12-08)

- Dán thật nội dung Sao chép bản dịch vào Google Docs và một trình soạn thảo website (WordPress) trong app macOS thật: đúng số đoạn, không mảnh vụn, ngoặc cong còn nguyên.
  Quan trọng vì vitest và e2e không đi qua nơi dán thật. Chủ: Epic 8. Trỏ: PRD FR163 §Nghiệm thu, `tickets/epic-cau-noi-reviewer/tickets/story-sao-chep-ban-dich-vao-clipboard.md`.
- Ghi clipboard bằng `ClipboardItem` nhận Promise sau lượt gọi Rust chưa đo trên WebView2 Windows; số đo 2026-12-08 chỉ ở Playwright WebKit và Chromium.
  Quan trọng vì WebView2 có thể từ chối khác Chromium có cấp quyền. Chủ: B7. Trỏ: Notes của story 8.19.

## Deferred from: rà test và CI (2026-12-08)

- e2e nightly tắt từ commit `946d7e74`; 7 lượt `schedule` 2026-11-18 → 11-25 đều đỏ ở `npm run test:e2e`, nên 97 spec e2e không chạy tự động ở đâu.
  Quan trọng vì lỗi chỉ lộ trong WKWebView thật (vòng import, tiêu điểm, chuột) không còn lưới nào bắt. Ice quyết: sửa spec đỏ rồi bật lại lịch, hay cắt bớt spec. Chủ: Ice. Trỏ: `_bmad-output/inbox/test-cham-so-do-2026-12-08.md` §Việc còn treo.
- **App release dựng với `SQLITE_DEFAULT_MEMSTATUS=0` chưa được dùng thật** (`.cargo/config.toml` gốc repo, Story 11-9) — cờ đổi SQLite của app, không chỉ của test; bộ test xanh không chứng minh app đóng gói mở được kho, nhập và tra như trước. Kiểm trong lượt dùng thật của Epic 11: mở bản release, nhập một Chương, tra một từ, không lỗi. Chủ: Epic 11.

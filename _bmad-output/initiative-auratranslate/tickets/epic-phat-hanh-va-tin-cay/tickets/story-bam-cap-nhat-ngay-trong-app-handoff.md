# Handoff: Pha Rust -> Pha Webview / Tests (Story 10.12)

Pha Rust xong. Chưa commit. Đã chạy xanh: `cargo test --test update_check_contract` (9 ca), `config_invariants` (57), `webimport_boundary`, `ipc_contract`; `cargo check --features wdio --lib`; `node scripts/check-commands.mjs`, `check-i18n.mjs`.

## Lệnh IPC và dạng trên dây (`src-tauri/src/commands/update.rs`, vỏ trong `wire`)
- `update_check()` -> `{kind:"up_to_date", current:string} | {kind:"available", latest:string}`. Không còn `no_app_release`, `update_available`. Vẫn từ chối `update.disabled` khi công tắc tắt, trước mọi kết nối. Thành công thì Rust giữ `Update` trong state; kết quả `up_to_date` xoá state.
- `update_download(onProgress: Channel)` -> `void`. Kênh nhận `{kind:"progress", downloaded:number, total:number|null}` khoảng mỗi 512 KiB và một lần cuối khi đủ byte (trước lúc xác minh chữ ký; chữ ký hỏng thì lệnh trả lỗi sau lần cuối). Tham số JS tên `onProgress`. Chưa `update_check` ra `available` thì lỗi `update.failed`.
- `update_install()` -> `void`. Webview PHẢI `flushEditorNow()` rồi `flushChapterPositionNow()` ngay trước, `failed` thì không gọi. Rust không biết webview đã flush. Thành công trên macOS: `request_restart()` nên app thoát và mở lại, lời gọi có thể không bao giờ trả. Windows: plugin `exit(0)`, `on_before_exit` chạy `run_exit_close`. Chưa tải byte thì lỗi `update.failed`, 0 lượt gọi bộ cài. Lỗi cài giữ nguyên bản đã tải để thử lại.
- `update_open_release_page(version?: string)`: có số `X.Y.Z` thì mở `.../releases/tag/vX.Y.Z`, không có hoặc `null` thì `.../releases/latest`. Số sai dạng -> `update.invalid_version`.
- Lỗi plugin: `IpcError` code `update.failed`, key `err.update.failed`, param `detail` = nguyên văn lỗi plugin (hoặc câu tiếng Anh "no update was checked…" / "no update package was downloaded…" khi gọi sai thứ tự), `retryable: true`. Khoá cũ `err.update.connect_failed|timeout|rate_limited|bad_response` đã BỎ khỏi `MessageKey` và khỏi `src/i18n/vi.json` (đã thay bằng `err.update.failed` có `{detail}`; Webview nên rà lại câu chữ). Giữ: `disabled`, `invalid_version`, `open_failed`.

## State và hàm
- `core::update::PendingUpdate` (`manage` ở `open_work_slot` trong `lib.rs`): `Mutex<{Option<Update>, Option<Vec<u8>>}>`; `has_update()`, `has_bytes()`. Hàm: `check(&Updater, current, &PendingUpdate)`, `download(&PendingUpdate, on_progress)`, `install(&PendingUpdate, installer)` (seam bộ cài là closure `FnOnce(&Update,&[u8])`; wire truyền `update.install(bytes)`), `release_page_url(Option<&str>)`.
- `commands::update::{run_update_check(store, &Updater, current, &PendingUpdate) (async), run_update_download, run_update_install, update_failed, open_release_page(Option<&str>, open)}`.
- `lib.rs`: plugin `tauri_plugin_updater::Builder::new().build()` (không quyền `updater:*`, `capabilities/main.json` không đổi); `pub(crate) fn run_exit_close(handle)` tách từ callback `RunEvent::Exit`; `update_endpoint_override()`.
- Updater dựng mỗi lần gọi `build_updater` (connect timeout 10 s, read timeout 30 s; KHÔNG đặt `timeout` tổng vì gói `.msi` 487 MB).

## Endpoint giả cho e2e
Biến môi trường `THOIXAO_E2E_UPDATE_ENDPOINT` (hằng `E2E_UPDATE_ENDPOINT_ENV`), chỉ có dưới `debug_assertions` + `feature = "wdio"`; giá trị là URL đầy đủ của `latest.json` (http được phép ở bản debug). Bản phát hành: hàm trả `None`.

## Cấu hình
- `tauri.conf.json`: `plugins.updater` có `pubkey` thật của Ice, endpoint `https://github.com/vannamhh/ThoiXao/releases/latest/download/latest.json`, `windows.installMode: "passive"`.
- `tauri.release.conf.json`: thêm `bundle.createUpdaterArtifacts: true`.
- `Cargo.lock`: đúng 10 gói mới, 0 gói đổi phiên bản (chỉ hai dòng `"zip"` thành tên có phiên bản vì có hai bản zip).

## Đã đụng test sẵn có (Pha Tests không cần làm lại)
- `tests/update_check_contract.rs` viết lại trên app giả `tauri::test` + máy chủ giả đếm theo đường: AC1, AC2, AC3, lỗi 404/JSON hỏng, công tắc, thiếu store, lệnh cài không byte, trang phát hành; quét nguồn "không ghi tệp/không chạy tiến trình" giữ nguyên. CHƯA có: tải thật, `.sig` hỏng/khoá khác, cắt giữa thân (AC5 chữ ký, AC6) và fixtures khoá thử. Mẫu khai plugin cho app giả: chèn `plugins.0["updater"]` vào `mock_context` với `dangerousInsecureTransportProtocol: true`; `updater_builder().endpoints(..)`.
- `config_invariants.rs`: lớp phủ release được có `createUpdaterArtifacts`; census `commands/update.rs` 2 -> 4 plain; tổng cây 141 -> 143. AC9 mới (0 quyền `updater:`, endpoint, `installMode`, `pubkey`) và AC10 (`release.yml`) CHƯA viết.
- `webimport_boundary.rs`: allowlist `reqwest` có `core/update/` còn nguyên; `core/update/mod.rs` không còn gõ `reqwest`, Pha Tests quyết bỏ hay giữ.

## Bất ngờ / rủi ro
- `Update::download` giữ trọn gói trong `Vec<u8>` (487 MB `.msi`) rồi mới xác minh chữ ký, đúng như plugin; không có đường ghi đĩa.
- Windows: nếu `Update::install` lỗi SAU khi `on_before_exit` đã đóng kho thì app còn chạy với kho đã đóng. Chưa đo; ghi vào `B7`/Implementation Notes khi cần.
- `Store::close()` không báo lỗi nên vế "đóng thất bại" của AC7 không có ca (Quyết định của Ice, ghi vào Implementation Notes).
- Chưa chạy được: dựng Windows, cài thật, `cargo test` đủ bộ.
- `request_restart()` gọi cả khi Windows (không bao giờ tới vì `exit(0)`).

# Handoff: Pha Webview -> Pha Tests
Pha Webview xong, chưa commit. Xanh: `vitest settingsUpdateSection` (8 ca, đã sửa theo dạng mới), `check-panel-refs`, `check-i18n`, `check-tokens`, `vue-tsc`, eslint ba tệp.

- `src/config/update.ts`: `updateCheck()` (outcome `up_to_date{current}` | `available{latest}`), `updateDownload(onProgress)` (Channel, tham số `onProgress`), `updateInstall()`, `updateOpenReleasePage(version|null)`.
- `src/updateCheckState.ts`: `updatePhase` (`idle|downloading|downloaded|installing`), `updateProgress`, `updateInstallError`; `startUpdateDownload()` = tải rồi tự gọi `installUpdate()` (một cú bấm Cập nhật); `installUpdate()` = `flushEditorNow()`, `failed` thì dừng (phase về `downloaded`, lỗi `settings.update.flush_failed`, KHÔNG gọi `update_install`), rồi `flushChapterPositionNow()`, rồi `update_install`. Lỗi tải -> phase `idle`; lỗi cài -> phase `downloaded` (nút "Thử cài lại").
- `runUpdateCheck` bị chặn khi phase khác `idle`. Trang phát hành mở được kể cả khi chưa có outcome (version null).
- Hook test (`SettingsUpdateSection.vue`): `[data-update-install]`, `[data-update-progress]`, `[data-update-installing]`, `[data-update-retry]`, `[data-update-install-error]`, `[data-update-open]` (chỉ hiện khi có lỗi cài/tải), `[data-update-outcome]`, `[data-update-error]`. Đã bỏ `[data-update-checksum]`, `no_app_release`, `settings.update.checksum_hint`.
- Test mới cần: AC4 (invoke theo thứ tự download -> flush -> install; mock `editorPanelState.flushEditorNow`), AC7 (`failed` -> 0 lượt `update_install`), lỗi tải hiện nút trang phát hành. Test hiện có chưa phủ gì trong số này. Mock `@tauri-apps/api/core` hiện chỉ có `invoke`; ca tải cần thêm `Channel` vào mock.
- Đối chứng đỏ: gỡ lời gọi `flushEditorNow()` trong `installUpdate` (giữ chữ ký).
- `check-panel-refs.mjs`: thêm 3 miễn trừ `phase`, `progress`, `installError`.
- Chưa mở app thật; chưa e2e.

# Handoff: Pha release -> Pha Tests
Pha release xong, chưa commit. Xanh: `cargo test --test config_invariants` (57, không sửa test nào). Chưa chạy workflow.

- Tên tệp `tauri build` thật sự ra (đọc nguồn `tauri-bundler-2.11.0` + `tauri-cli-2.11.4` trong ~/.cargo/registry, khớp CLI cài sẵn; `bundle.rs:195-225`, `updater_bundle.rs:65`, `tauri-cli/src/bundle.rs:225-310`, `helpers/updater_signature.rs:117-130`): macOS `bundle/macos/ThoiXao.app.tar.gz` + `.app.tar.gz.sig` (không có phiên bản/arch trong tên); Windows với `createUpdaterArtifacts: true` (không v1) KHÔNG có `.msi.zip`: chính `.msi` được ký, ra `bundle/msi/<msi>.msi.sig`. Plugin Windows nhận `.msi` trần (`updater.rs:998`).
- Workflow `build`: hai bước `tauri build` có `env` `TAURI_SIGNING_PRIVATE_KEY` + `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` từ `secrets.*` (tên secret là chuẩn của tauri-cli, Ice phải khớp tên khi cất). Hai bước upload mới, artifact `aura-translate-updater-<OS>` (khớp `aura-translate-*`, merge-multiple) có `.app.tar.gz`+`.sig` / `.msi.sig`; mỗi artifact một thư mục gốc nên không lồng thư mục.
- Workflow `publish`, bước `create the release`: đổi tên `ThoiXao.app.tar.gz` thành `thoixao_<phần sau dấu _ đầu của tên dmg, bỏ .dmg>.app.tar.gz` (vd `thoixao_1.4.0_universal.app.tar.gz`) và `.sig` cùng tên; `<msi>.sig` đổi theo tên `thoixao_…msi`; mảng `TARS`. Mọi `mv` đứng trước `release-latest-json.mjs`, rồi `release-checksums.mjs`, rồi `gh release create`. Băm và đính: dmg, msi, tar.gz, `tar.gz.sig`, `msi.sig`, `$RUNNER_TEMP/release/latest.json` (cùng danh sách token hai dòng, `every_release_asset_has_a_checksum` vẫn xanh) + `SHA256SUMS.txt` chỉ đính.
- `scripts/release-latest-json.mjs --version X.Y.Z --tag vX.Y.Z --repo owner/name --out f --darwin <tar.gz> --windows <msi>`: đọc `<tệp>.sig` (trim), lỗi (exit 1, không ghi) khi thiếu `.sig`/tệp, `.sig` rỗng, semver sai, tag khác `v<version>`, repo sai dạng. Xuất `{version, pub_date (ISO), platforms:{"darwin-x86_64":{signature,url},"darwin-aarch64":{cùng giá trị},"windows-x86_64":{signature,url}}}`, url `https://github.com/<repo>/releases/download/<tag>/<tên tệp>`. Xuất hàm `parseArgs`, `buildLatestJson({version,tag,repo,darwin,windows,pubDate})`.
- AC10 nên ghim (trong `config_invariants.rs`, dùng `release_job_lines(&raw,"publish")` + `code_lines`): (1) hai bước build có `TAURI_SIGNING_PRIVATE_KEY` và `..._PASSWORD`; (2) trong `publish`: vị trí mọi `mv` của `.app.tar.gz`/`.sig` < `release-latest-json.mjs` < `release-checksums.mjs` < `gh release create`; (3) dòng checksum và dòng `gh release create` đều chứa `"${TARS[0]}"`, `"${TARS[0]}.sig"`, `"${MSIS[0]}.sig"`, `latest.json` (test `every_release_asset_has_a_checksum` đã bắt lệch giữa hai danh sách); (4) `latest.json` sinh trước khi băm, không bị `--clobber`. Test script (vitest hoặc node, tuỳ khuôn tests/): `buildLatestJson` ba nền tảng, URL theo tên đã đổi, hai khoá darwin cùng chữ ký, từ chối thiếu `.sig`/tag lệch.
- Rủi ro: chưa chạy workflow thật; chữ ký `.sig` chứa trusted comment `file:ThoiXao.app.tar.gz` (tên gốc) còn tệp đã đổi tên, plugin chỉ xác minh chữ ký nên không ảnh hưởng nhưng AC11 kiểm ngoài app bằng `minisign -V` cũng không đòi tên khớp. `release-notes.md` còn nói "không được ký số" (đúng với code-signing; không đụng).

## Người điều phối → Pha Tests

- Mục nợ `B7` (Windows) nối thêm: nếu `Update::install` lỗi sau khi `on_before_exit` đã chạy `run_exit_close`, app còn chạy với kho đã đóng; chưa đo vì mã Windows không dựng được trên máy Ice.
- Ghi vào `## Implementation Notes` của plan (ngắn): vế "đóng Tác phẩm thất bại" của AC7 không có ca chạm tới, vì `Store::close()` không báo lỗi (quyết định 1A của Ice); AC7 chỉ canh bước flush ở webview.
- `release.yml` đã được kiểm bằng `ruby -ryaml`: đọc được, hai job `build`, `publish`.

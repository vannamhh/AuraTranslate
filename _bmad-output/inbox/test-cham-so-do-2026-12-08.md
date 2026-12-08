# Test chậm: số đo và quyết định (bàn giao cho Sofia)

Ghi chép làm việc để cắt story, không phải spec. Đo ngày 2026-12-08.

## Quyết định của Ice

- Tắt mutex thống kê bộ nhớ của SQLite bằng **cờ biên dịch** `LIBSQLITE3_FLAGS="-DSQLITE_DEFAULT_MEMSTATUS=0"`. Không chọn cách gọi `sqlite3_config` lúc chạy.
- Lộ trình: sửa hai cổng đỏ trước (đã xong, commit `4d9d5213`), rồi cắt story hạ tầng.

## Số đo

Máy Ice là Intel i9-9980HK, 16 luồng, có một máy ảo đang chạy. Mỗi phép đo chạy một lần.

| Đối tượng | Điều kiện | Thời gian |
|---|---|---|
| `tm_contract` (174 ca), 16 luồng | tải 24,5 | 99 s thực, 134 s user, **556 s sys** |
| `tm_contract`, 4 luồng | tải 21 | 69 s |
| `tm_contract`, 1 luồng | tải 25 | 48 s |
| `tm_contract`, 16 luồng, `MEMSTATUS=0` | tải 27 | **15,1 s**, sys 17 s |
| `cargo test --no-run` ấm sau `touch src/lib.rs` | tải 26–310 | 331 s, gần hết là pha 121 test target chạy song song |
| `cargo test --no-run --test ai_boundary` một mình | tải 280 | 57 s (lib 17 s, bin 36 s, target 1,9 s) |
| Pha chạy test của `cargo test` (mọi target) | tải 35–260 | khoảng 20 phút; tổng thời gian trong tiến trình 1.121 s |

- `sample` khi chạy 16 luồng: khoảng 12.300 trên 12.743 mẫu `__psynch_mutexwait` nằm dưới `pthreadMutexEnter ← sqlite3_mutex_enter ← sqlite3Malloc/sqlite3_free`, tức mutex STATIC_MEM mà `SQLITE_DEFAULT_MEMSTATUS=1` (giá trị mặc định) bắt mọi lần cấp phát phải lấy.
- `src-tauri/src` và `tools/dict-build/src` không gọi `sqlite3_memory_used`, `soft_heap_limit`, `hard_heap_limit` hay `sqlite3_status`.
- Số đo `MEMSTATUS=0` mới có trên **một** target. Cả bộ chưa đo.

CI, run `47755673532` (push, xanh), tách theo cặp dòng `Running` / `test result` trong log:

| | Windows (`windows-2025`) | macOS (`macos-26`) |
|---|---|---|
| Bước `cargo test` | 26 phút | 9 phút |
| Pha chạy, tổng thời gian trong tiến trình | 18,3 phút | 3,7 phút |
| `dict_sources` | 281,8 s | 4,38 s |
| `quick_lookup` | 39,5 s | 0,56 s |
| `tm_contract` | 82,3 s | 18,5 s |

Chi phí khởi động tiến trình gần như bằng 0 trên cả hai nền tảng. Vì vậy **gộp 119 test binary không giảm thời gian chạy**, nó chỉ có thể giảm thời gian dựng.

## Bẫy cho lượt dựng

- ⚠️ CI chạy `cargo test --manifest-path src-tauri/Cargo.toml` từ gốc repo, mà Cargo tìm `.cargo/config.toml` theo thư mục đang đứng chứ không theo manifest. Đặt cờ trong `src-tauri/.cargo/` thì CI không đọc. Cần đặt ở `.cargo/config.toml` gốc, hoặc trong env của workflow, rồi đối chiếu cả `release.yml` và `tools/dict-build`.
- `libsqlite3-sys` 0.38.1 đọc `LIBSQLITE3_FLAGS` và khai `rerun-if-env-changed`. Phải đo xem `[env]` của Cargo có kích hoạt dựng lại không. Không tự suy ra.
- Một guard có thể đỏ được: đọc `PRAGMA compile_options` qua đúng đường mở kết nối của app và khẳng định có `DEFAULT_MEMSTATUS=0`. Đối chứng bằng cách gỡ cờ thật.
- Cờ này đổi SQLite của **app**, không chỉ của test. Ice xem có cần Winston ghi AD không. Bảng Stack (`rusqlite` `bundled`) hiện không ghi cờ biên dịch nào.
- CI Windows chậm vì I/O (gấp 64–70 lần macOS ở các target tạo fixture SQLite). Ứng viên: thêm `$env:TEMP` và `$env:GITHUB_WORKSPACE` vào `Add-MpPreference -ExclusionPath`, hoặc trỏ `TEMP` sang ổ `D:`. Chưa đo, cần một lượt CI trên nhánh.

## Việc còn treo, chưa cắt

- e2e nightly tắt từ commit `946d7e74`. 7 lượt nightly 2026-11-18 → 11-25 đỏ ở `npm run test:e2e`. 97 spec hiện không chạy ở đâu. Ice quyết sửa hay cắt.
- `check:layout` `FILE_FLOOR` phải nâng tay mỗi khi `src/**` lớn lên (quyết định #7); đây là một nguồn đỏ không có lỗi.
- `cargo clean` ngày 2026-12-08 đưa `src-tauri/target` từ 151 GB xuống 21 GB sau khi dựng lại.

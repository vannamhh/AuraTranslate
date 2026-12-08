---
id: 9
type: story
title: "Bộ test Rust không còn giành mutex bộ nhớ của SQLite"
parent: epic-tra-no-nen
covers: []
context: [_bmad-output/inbox/test-cham-so-do-2026-12-08.md, src-tauri/AGENTS.md, tests/AGENTS.md]
after: []
refined: true
hitl: false
risk: medium
---

# Bộ test Rust không còn giành mutex bộ nhớ của SQLite

## Description

SQLite của app và của test được dựng với `SQLITE_DEFAULT_MEMSTATUS=0`, nên các luồng test không còn xếp hàng chờ một mutex toàn cục mỗi lần SQLite cấp phát. Lượt `pre-push` và CI ngắn lại mà không bớt ca test nào và không giảm số luồng test.

## Requirements

- **REQ-01 — Cờ đến được SQLite khi chạy test:** WHEN `cargo test` chạy từ gốc repo, SQLite được dựng shall báo `DEFAULT_MEMSTATUS=0` trong `PRAGMA compile_options`.
- **REQ-02 — Cờ đến được SQLite khi chạy trong `src-tauri`:** WHEN `cargo test` chạy với thư mục làm việc là `src-tauri`, SQLite được dựng shall báo `DEFAULT_MEMSTATUS=0`.
- **REQ-03 — Cờ đến được bản phát hành:** WHEN bản release được dựng theo đường của `release.yml`, SQLite trong binary đó shall báo `DEFAULT_MEMSTATUS=0`.
- **REQ-04 — Guard đọc qua đường mở của app:** Guard của REQ-01 shall đọc `compile_options` từ một kết nối mở bằng đúng hàm mở kho mà app dùng.
- **REQ-05 — Guard đỏ được:** IF cờ bị gỡ khỏi cấu hình dựng, THEN guard của REQ-01 shall đỏ và nêu tùy chọn đang thiếu.
- **REQ-06 — Thời gian chạy giảm:** WHEN `tm_contract` chạy 16 luồng, thời gian thực có cờ shall dưới một nửa lượt không cờ đo ngay trước đó trên cùng máy.
- **REQ-07 — Không bớt test:** Bộ `cargo test` sau thay đổi shall chạy đúng số ca đã chạy trước thay đổi, mọi ca xanh.

## Invariants & Boundaries

- Must not change: số luồng test mặc định, danh sách ca test, mã sản phẩm ngoài cấu hình dựng SQLite.
- Must not change: phiên bản `rusqlite`/`libsqlite3-sys` và feature `bundled` trong bảng Stack của spine.
- Must not change: cấu hình `~/.cargo/config.toml` của máy Ice (cờ phải sống trong repo để CI và người khác cùng có).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-04 | `cargo test --manifest-path src-tauri/Cargo.toml` từ gốc repo | Guard xanh, `compile_options` chứa `DEFAULT_MEMSTATUS=0` | Test Rust |
| REQ-02 | `cd src-tauri && cargo test --test <guard>` | Guard xanh | Test Rust |
| REQ-03 | Binary release dựng theo `release.yml` (hoặc cùng lệnh trên máy) | `DEFAULT_MEMSTATUS=0` có trong `compile_options` của binary | Đo một lần, ghi lệnh và kết quả vào Implementation Notes |
| REQ-05 | Gỡ thật cờ khỏi cấu hình dựng, dựng lại | Guard đỏ, thông báo nêu `DEFAULT_MEMSTATUS` | Đối chứng đỏ, rồi trả lại |
| REQ-06 | `tm_contract` 16 luồng, không cờ rồi có cờ, cùng máy, ghi tải máy | Lượt có cờ < 50% lượt không cờ | Đo A/B, ghi hai số kèm tải |
| REQ-07 | `cargo test --locked` trước và sau | Cùng tổng số ca passed/ignored, 0 failed | So hai dòng tổng |

Verify: Ice chạy `git push` và thấy bước `cargo test` của `pre-push` xong nhanh hơn trước; số trước và sau ghi trong Implementation Notes.

## References

- parent — _bmad-output/initiative-auratranslate/tickets/epic-tra-no-nen/epic-tra-no-nen.md, Boundaries
- evidence — _bmad-output/inbox/test-cham-so-do-2026-12-08.md, Số đo và Bẫy cho lượt dựng
- constraint — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, bảng Stack (hàng `rusqlite`) và đoạn về SQLite `bundled`

## Notes

- Decision: 2026-12-08 — Ice chọn cờ biên dịch `LIBSQLITE3_FLAGS`, không gọi `sqlite3_config` lúc chạy.
- Decision: 2026-12-08 — Ice chọn đặt story trong Epic 11, tách khỏi story Defender, rủi ro medium.
- Open question: cờ biên dịch SQLite của app cần một AD mới (Winston) hay chỉ một dòng trong bảng Stack? Ice quyết trước khi story sang review.
- Kiểm thêm vì rủi ro medium: mở app release đã dựng với cờ, nhập một Chương và tra cứu một từ, không lỗi.
- ⚠️ Cargo tìm `.cargo/config.toml` theo thư mục làm việc, không theo `--manifest-path`; CI chạy từ gốc repo.
- ⚠️ `rust-cache` trên CI có thể giữ SQLite dựng cũ; REQ-01 đọc kết quả thật nên bắt được, đừng thay nó bằng kiểm cấu hình.

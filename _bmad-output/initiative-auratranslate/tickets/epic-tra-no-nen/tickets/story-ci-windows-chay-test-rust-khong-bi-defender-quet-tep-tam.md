---
id: 10
type: story
title: "CI Windows chạy test Rust không bị Defender quét tệp tạm"
parent: epic-tra-no-nen
covers: []
context: [_bmad-output/inbox/test-cham-so-do-2026-12-08.md, .github/workflows/ci.yml]
after: [9]
refined: true
hitl: false
risk: low
---

# CI Windows chạy test Rust không bị Defender quét tệp tạm

## Description

Job Windows của CI loại thư mục tạm và workspace khỏi quét thời gian thực của Defender trước bước `cargo test`, hoặc story kết thúc bằng số đo cho thấy việc đó không rút ngắn được. Story chạy sau Story 11.9 để số đo Windows không lẫn hiệu ứng của cờ MEMSTATUS.

## Requirements

- **REQ-01 — Ghi trạng thái Defender:** WHEN job `check (windows-2025)` chạy, workflow shall in trạng thái quét thời gian thực của Defender trước bước `cargo test`.
- **REQ-02 — Loại trừ trước test:** WHEN job `check (windows-2025)` chạy, workflow shall thêm thư mục tạm của runner và workspace vào danh sách loại trừ trước bước `cargo test`.
- **REQ-03 — Chỉ Windows:** Job `check (macos-26)` shall không có bước loại trừ nào.
- **REQ-04 — Số đo quyết định:** IF pha chạy `cargo test` Windows giảm dưới một phần tư so với lượt đối chứng, THEN người dựng shall gỡ bước của REQ-02.
- **REQ-05 — Không bớt test:** Bước `cargo test` trên Windows shall chạy cùng số ca trước và sau thay đổi.
- **REQ-06 — Ghi số đo:** Implementation Notes shall ghi thời gian pha chạy Windows của lượt đối chứng và lượt có loại trừ.

## Invariants & Boundaries

- Must not change: lệnh `cargo test`, danh sách ca test, mã sản phẩm, job macOS, ba danh sách cổng (`check:gates`).
- Must not change: bước Windows-only của nightly (`schedule`/`workflow_dispatch`).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 | Lượt CI trên nhánh | Log Windows có dòng trạng thái quét thời gian thực | Đọc log CI |
| REQ-02, REQ-04, REQ-06 | Lượt đối chứng (không loại trừ) và lượt có loại trừ, cùng nhánh | Tổng thời gian trong tiến trình của pha chạy, `dict_sources`, `quick_lookup` trước/sau | Tách cặp `Running`/`test result` trong log, cách của tệp evidence |
| REQ-03 | `ci.yml` sau thay đổi | Bước loại trừ chỉ chạy khi `runner.os == 'Windows'` | Đọc log macOS: không có bước đó |
| REQ-05 | Hai lượt CI | Cùng tổng passed/ignored, 0 failed | So dòng tổng |

Verify: Ice mở trang CI của lượt push kế tiếp lên `master` và thấy bước `cargo test` của Windows ngắn hơn 26 phút, hoặc đọc trong Implementation Notes vì sao bước loại trừ bị gỡ.

## References

- parent — _bmad-output/initiative-auratranslate/tickets/epic-tra-no-nen/epic-tra-no-nen.md, Boundaries
- evidence — _bmad-output/inbox/test-cham-so-do-2026-12-08.md, Số đo (bảng CI) và Bẫy cho lượt dựng

## Notes

- Decision: 2026-12-08 — Ice chọn tách story này khỏi Story 11.9 và đặt nó sau 11.9.
- Decision: 2026-12-08 — Ice duyệt ngưỡng "giảm ít nhất một phần tư" của REQ-04.
- Open question: ảnh `windows-2025` có bật quét thời gian thực sẵn không? Đọc ở lượt CI đầu (REQ-01); nếu đã tắt, story đi thẳng REQ-04 với kết luận "không đổi".
- Lượt CI trên nhánh là đẩy ra ngoài: hỏi Ice trước mỗi lần push nhánh.

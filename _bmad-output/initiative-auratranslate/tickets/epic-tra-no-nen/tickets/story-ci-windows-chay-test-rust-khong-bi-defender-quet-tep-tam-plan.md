---
title: 'CI Windows chạy test Rust không bị Defender quét tệp tạm'
type: chore
ticket: '10'
created: '2026-12-08'
status: in-progress
baseline_revision: '47e3962ad483729f6d79127ee8631c0774e719be'
route: oneshot
route_source: auto
risk: low
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context: [_bmad-output/inbox/test-cham-so-do-2026-12-08.md, .github/workflows/ci.yml]
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06

**Problem:** Pha chạy `cargo test` trên `windows-2025` mất 18,3 phút trong tiến trình so với 3,7 phút trên macOS; các target tạo fixture SQLite chậm gấp 64–70 lần, dấu hiệu của I/O bị quét thời gian thực.

**Approach:** Trong job `check`, thêm hai bước chỉ chạy khi `runner.os == 'Windows'`, đặt ngay sau `actions/checkout`: một bước in trạng thái Defender và danh sách loại trừ hiện có (REQ-01), một bước `Add-MpPreference -ExclusionPath` cho `$env:TEMP`, `$env:RUNNER_TEMP` và `$env:GITHUB_WORKSPACE` (REQ-02). Đo bằng hai lượt CI trên cùng nhánh: lượt đối chứng chỉ có bước REQ-01, lượt sau có thêm REQ-02; giảm dưới một phần tư thì gỡ bước REQ-02 (REQ-04).

</frozen-after-approval>

## Implementation Notes

Oneshot: thay đổi mã khoảng 25 dòng trong một tệp (`ci.yml`); phần nặng là hai lượt CI để đo.

- Đặt sau checkout chứ không sát trước `cargo test`: `npm ci`, `npm run build` và pha dựng Rust (thư mục `target/` nằm trong workspace) cũng được hưởng; REQ-02 chỉ đòi "trước". Số đo REQ-04/06 lấy từ pha chạy trong log test nên vị trí bước không làm lệch phép so.
- Bước REQ-01 bọc `try/catch` và in lỗi thành văn bản: ảnh runner không có dịch vụ Defender thì job không được đỏ, nhưng cũng không được im.
- Các bước Windows-only của nightly, lệnh `cargo test`, job macOS và ba danh sách cổng không đổi.

## Verification

**Commands:**
- `npm run check:gates` -- xanh (ci.yml vẫn khớp hai danh sách kia).
- Nhánh `11-10-defender`, commit 1 chỉ có bước REQ-01, push (hỏi Ice trước) -- lượt đối chứng A; log Windows có dòng trạng thái (REQ-01).
- Commit 2 thêm bước REQ-02, push (hỏi Ice trước) -- lượt B.
- Với mỗi lượt: `gh run view <id> --log --job <windows job id>` rồi cộng `finished in` của mọi cặp `Running`/`test result` trong bước `cargo test`; ghi tổng, `dict_sources`, `quick_lookup`, tổng passed/ignored/failed (REQ-05, REQ-06).
- B ≥ 25% nhanh hơn A ⇒ giữ; ngược lại gỡ bước REQ-02 và ghi lý do (REQ-04).
- Log macOS của lượt B không có hai bước Defender (REQ-03).

## Review Triage Log

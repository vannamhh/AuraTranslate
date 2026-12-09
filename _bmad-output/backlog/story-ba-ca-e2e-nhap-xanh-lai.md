---
id: 7
type: story
title: "Ba ca e2e màn nhập xanh lại theo giao diện hiện tại"
parent: none
covers: []
okrs: []
invariants: []
context:
  - _bmad-output/initiative-auratranslate/deferred-work.md
  - e2e/AGENTS.md
after: []
refined: true
hitl: false
risk: low
---

# Ba ca e2e màn nhập xanh lại theo giao diện hiện tại

## Description

Lượt CI bấm tay 47380313186 (2026-12-04) đỏ ở ba spec e2e của màn nhập. Spec 12-14 đã sửa ở `c758517d`. Còn ba ca đỏ vì spec chưa theo giao diện mới: hai ca còn đòi câu hứa "Chỉ tải đúng 3 link" mà `d85703b9` đã bỏ, và một ca dùng CSV không còn lệch từ khi màn xem trước mặc định Giữ khối đoạn. Khi story xong, cả ba ca xanh và mỗi ca kiểm đúng điều tên nó nói.

## Requirements

- **REQ-01 — Màn URL ở 12-6:** Ca "Nhập từ website" của spec 12-6 shall khẳng định màn URL không còn câu hứa "Chỉ tải đúng".
- **REQ-02 — Màn URL ở 6-25:** Ca mở màn nhập của spec 6-25 shall khẳng định tab URL không còn câu hứa "Chỉ tải đúng".
- **REQ-03 — Phần còn lại của màn URL:** Hai ca ở REQ-01 và REQ-02 shall vẫn kiểm dòng đếm link, nhãn nút "Tải 3 link" và chỗ trả tiêu điểm khi Huỷ.
- **REQ-04 — CSV thật sự lệch:** Tệp song ngữ của ca "Nhập luôn, nối sau" shall có ít nhất một hàng lệch ở chế độ mặc định Giữ khối đoạn.
- **REQ-05 — Nhánh nối sau:** WHEN ca bấm "Nhập luôn, nối sau", Tác phẩm tạo ra shall đánh dấu chưa nối đúng hàng lệch của REQ-04.
- **REQ-06 — Lượt CI xanh:** Một lượt CI bấm tay trên `master` chứa story này shall xanh ở job e2e macOS.

## Invariants & Boundaries

- Must not change: mã ứng dụng. Story chỉ sửa spec e2e; nếu một ca cần sửa mã mới xanh thì dừng và báo Ice.
- Must not change: lịch nightly trong `ci.yml` giữ trạng thái tắt.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-02, REQ-03 | Chạy riêng spec 12-6 và 6-25 trên máy | Hai ca xanh; dòng đếm, nhãn nút, tiêu điểm vẫn được kiểm | `npm run test:e2e` một spec |
| REQ-01 | Tạm thêm lại câu hứa vào `vi.json` | Ca 12-6 đỏ đúng ở khẳng định "không còn" | Đối chứng đỏ |
| REQ-04, REQ-05 | Chạy riêng ca "Nhập luôn, nối sau" | Nút chính bật đúng lúc, hàng lệch được đánh dấu chưa nối | `npm run test:e2e` một spec |
| REQ-04 | Chạy ca với CSV cũ `甲。乙。,Mot hai` | Ca đỏ, đúng vì không có hàng lệch | Đối chứng đỏ |
| REQ-06 | `gh workflow run` trên `master` | Job e2e macOS xanh; số run ghi vào plan | CI |

Verify: Ice mở lượt CI bấm tay ghi trong plan và thấy job e2e macOS xanh, không spec nào đỏ.

## References

- ledger — _bmad-output/initiative-auratranslate/deferred-work.md, §Deferred from: Dịch một câu ra ba bản (2026-11-30)
- evidence — CI run 47380313186, job e2e macOS (ba spec đỏ: 12-14, 12-6, 6-25)
- evidence — commit `d85703b9` (bỏ câu hứa ở màn URL), commit `c758517d` (sửa spec 12-14)

## Notes

- Decision: 2026-12-09 (Ice) — giữ lịch nightly tắt (tắt từ `946d7e74`, 2026-11-25); thay bằng một lượt CI bấm tay trước khi done.
- Decision: 2026-12-09 (Ice duyệt story) — risk low, vì story chỉ sửa test.
- Khi xong: đóng hai mục tương ứng trong `deferred-work.md` bằng `→ ✅ ĐÃ ĐÓNG <ngày> (Story <id>)`; mục spec 12-14 đóng bằng `c758517d`.
- Trỏ: `e2e/specs/story-12-6-import-preview.e2e.mjs` dòng 173–195; `e2e/specs/story-6-25-import-entry.e2e.mjs` dòng 43–58.

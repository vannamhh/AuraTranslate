---
type: change
title: "Sprint Change Proposal — 2026-11-29 · Dịch một câu ra ba bản"
status: done
created: 2026-11-29
skill: bmad-correct-course
---
# Sprint Change Proposal — 2026-11-29 · Dịch một câu ra ba bản

**Người soạn:** John (PM), `bmad-correct-course` · **Người duyệt:** Ice, đã duyệt 2026-11-29
**Baseline:** `98a0e83f` (master; cây có một tệp chưa theo dõi là plan của chính thay đổi này)
**Nguồn:** `plan-dich-mot-cau-ra-ba-ban.md` §Intent, quyết định của Ice 2026-11-29
**Trạng thái:** đã viết FR162. AD-70 do Winston viết riêng ở spine.

---

## 1. Vấn đề

Lệnh Dịch một câu chỉ trả một bản. Muốn so cách diễn đạt, người dịch phải dịch lại, và lượt sau xoá lượt trước.

Hai chỗ của quy hoạch chưa có chỗ cho việc này:
- **FR72, FR73:** nói kết quả AI là một đề xuất cho một segment. Không FR nào nói một lượt ra nhiều bản, thiếu bản, hay đổi giữa các bản mà không hỏi ghi đè.
- **Spine:** AD-65 mục 5 chốt đường một câu chỉ lấy khối 1. Đổi nó là một AD mới (AD-70).

Bằng chứng đo 2026-11-29 nằm ở plan §Design Notes: một lượt ba khối tốn 480 token vào, ba lượt riêng tốn 1.188; ba lượt riêng cho hai bản trùng hệt ở 2/10 câu.

## 2. Phân tích tác động

| Tài liệu | Tác động |
|---|---|
| PRD | FR162 mới ở C6, kèm tám ca nghiệm thu. 🔵 một dòng ở FR72, FR73, FR74, FR76, FR145. Bảng C6 ở §5.1 thêm FR162; tổng 160 thành 161. `updated` thành 2026-11-29. |
| Spine | AD-70 mới, đổi AD-65 mục 5 và thêm 🔵 ở đó. Việc của Winston, không nằm trong lượt này. |
| Epic và ticket | Không sửa. Việc chạy theo plan, không qua story. `covers` của epic AI mở là danh sách đã đóng; lượt FR161 cũng không thêm gì vào ticket. |
| `EXPERIENCE.md`, `DESIGN.md` | Chưa sửa. Ba thẻ cạnh nhau ở panel AI thuộc Sally. |
| FR71, FR75, FR153–FR158 | Không đổi. Prompt của lô, vùng chọn, Chương và Dịch nhanh giống từng byte. |
| FR145 | Chỉ thêm một dòng: Gửi lại một lượt một câu trả ba bản. |

**Cái giá:** một lượt một câu sinh nhiều token ra hơn một bản, nhưng vẫn một lần gọi và một dòng chi phí.

## 3. Quyết định của Ice (2026-11-29)

| # | Quyết định |
|---|---|
| 1 | Một lượt gọi ra ba khối, không gọi ba lượt |
| 2 | Lệnh Dịch một câu luôn ra ba bản, không có nút riêng |
| 3 | Ba bản khác nhau tự do về từ ngữ và cấu trúc, giữ sắc thái nguồn; không có văn phong đặt tên |
| 4 | Đổi giữa các bản của cùng lượt không hỏi ghi đè khi ô còn nguyên văn một bản; sửa dù một chữ thì vẫn hỏi |

## 4. Đề xuất sửa chi tiết

### PRD
- Đầu tệp: `updated` 2026-11-29.
- §5.1: dải C6 thêm FR162; tổng thành 161 (FR1–FR162, trừ FR20).
- §6 Luồng dịch: 🔵 ở FR72, FR73, FR74, FR76, FR145; FR162 đặt sau FR76.

### Không làm ở lượt này
- Không viết code, không sửa spine, không tạo ticket, không sửa epic file.

## 5. Bàn giao

**Phạm vi:** Minor. Thêm một FR; không xếp lại epic.

- **Winston:** AD-70, đổi AD-65 mục 5.
- **Sally:** bố cục ba thẻ trong `EXPERIENCE.md` và `DESIGN.md`.
- **Ice, sau story:** thử một câu thật bằng nhà cung cấp của mình (plan §Verification, kiểm tay).

**Tiêu chí thành công:**
- `grep -n 'FR162' prd-auratranslate.md` thấy mặt ở §5.1, FR72, FR73, FR74, FR76, FR145 và FR162.
- `grep -n 'AD-70' architecture-auratranslate.md` thấy tiêu đề AD-70 (việc của Winston).
- Không mục nợ hay ticket nào đổi ở lượt này.

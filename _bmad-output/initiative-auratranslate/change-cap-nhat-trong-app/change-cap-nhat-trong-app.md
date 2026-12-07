---
type: change
title: "Sprint Change Proposal — 2026-12-07 · Cập nhật trong app"
status: done
created: 2026-12-07
skill: bmad-correct-course
---
# Sprint Change Proposal — 2026-12-07 · Cập nhật trong app

**Người soạn:** John (PM), `correct-course` · **Người duyệt:** Ice, đã duyệt 2026-12-07
**Baseline:** `0967b3bb` (master; cây đang có AD-73, AD-74 và brief ThoiXao chưa commit)
**Nguồn:** spine AD-74 (Ice ký 2026-12-07), phương án A Ice chọn cùng ngày
**Trạng thái:** đã sửa FR111 trong PRD; Ice ký 2026-12-07, AD-74 có hiệu lực.

---

## 1. Vấn đề

AD-74 cho người dùng bấm để kiểm, tải và cài bản mới ngay trong app. FR111 cấm đúng việc đó: *"chỉ kiểm tra và thông báo… Không tự động tải, không tự động cài."* Phần Binds của AD-74 ghi rằng nó chờ lượt này.

Lý do của FR111 là "không có chữ ký thì không xác minh được bản tải về". Gói cập nhật ký bằng minisign thì xác minh được, nên lý do đó không còn áp cho gói cập nhật. Việc thiếu ký mã của Apple và Microsoft vẫn y nguyên.

## 2. Phân tích tác động

| Tài liệu | Tác động |
|---|---|
| PRD | Viết lại FR111 và phần "Vì sao" của nó, kèm 🔵 giữ nguyên văn cũ. Mắt xích cuối §9.2 đổi kèm 🔵. Thêm 🔵 ở dòng Kết nối mạng (§3) và NFR12, kèm một ca nghiệm thu mới. `updated` thành 2026-12-07. Số FR giữ 161. |
| Spine | AD-74 đã viết. 🔵 ở AD-15 đã có. Lượt này không sửa spine. |
| Epic và ticket | Không sửa. Epic Phát hành & tin cậy đã `covers` FR111; Story 10.7 (`done`) dựng bản "chỉ kiểm tra". Story mới do Sofia cắt. |
| `EXPERIENCE.md`, `mockups/settings.html` | Lệch nhưng chưa sửa, vì là việc của Sally. Mockup còn ghi *"Vì sao không có nút Cập nhật ngay"* và một công tắc *"Kiểm tra bản mới khi khởi động: Bật"*. Công tắc này đã lệch AD-15 từ trước lượt này. |
| `spec-auratranslate/` | Không sửa. Đó là bản 131 FR cũ, đã lệch PRD từ lâu. |
| FR106, FR107, FR108 | Không đổi. Tải tay vẫn là một đường, và đó cũng là đường lui khi nút lỗi. |

**Cái giá:**
- Mỗi lần cập nhật tải lại trọn bản cài: `.dmg` 202 MB, `.msi` 487 MB.
- Mất khoá riêng thì người dùng phải tải tay một lần.
- Bản đầu tiên có nút phải tải tay một lần.

Ba con số và điều kiện trên đều lấy từ AD-74 §Hệ quả.

## 3. Quyết định của Ice (2026-12-07)

| # | Quyết định |
|---|---|
| 1 | Cập nhật trong app qua plugin, kiểm, tải và cài trong một luồng (phương án A, không chọn "tải về, người dùng tự cài") |
| 2 | Ký AD-74: chỉ theo cú bấm, chỉ cài gói ký minisign, lưu chữ đang gõ trước khi cài, lỗi kèm liên kết trang phát hành |
| 3 | Ký bản sửa FR111 này |
| 4 | Nút cập nhật ra **cùng** bản đổi tên ThoiXao (AD-73), không ra sau |

## 4. Đề xuất sửa chi tiết

### PRD
- Frontmatter: `updated` 2026-12-07.
- §3, dòng Kết nối mạng: 🔵 chỗ thứ hai là kiểm, tải và cài, vẫn theo cú bấm.
- FR111: viết lại. Mỗi bước theo một cú bấm; không kiểm lúc khởi động, không kiểm định kỳ, không tải trước; chỉ cài gói có chữ ký khớp; lưu chữ đang gõ trước khi cài; lỗi hiện nguyên văn kèm liên kết. "Vì sao" viết lại; 🔵 giữ nguyên văn cũ.
- §9.2: mắt xích cuối thành *"cập nhật trong app chỉ cài gói ký minisign (FR111)"*, kèm 🔵 nói rõ gỡ có chủ ý.
- NFR12: 🔵 luồng vẫn là ba, cộng một ca nghiệm thu 0 lời gọi khi không bấm.

### Không làm ở lượt này
- Không viết code.
- Không sửa spine, epic file hay mockup.
- Không tạo ticket.

## 5. Bàn giao

Sofia cắt story. Ice chọn gộp (quyết định 4): story cập nhật trong app và story đổi định danh ThoiXao (AD-73) ra trong cùng một bản phát hành, nên người dùng cũ chỉ tải tay đúng một lần.

Ca nghiệm thu cho story:

> - Mở app và dùng mà không bấm Kiểm tra hay Cập nhật: 0 lời gọi tới máy chủ cập nhật.
> - Bấm Kiểm tra khi có bản mới: hiện số phiên bản, chưa tải byte nào của bản cài.
> - Bấm Cập nhật: thấy tiến độ tải, cài xong app mở lại ở bản mới, chữ đang gõ dở trước lúc bấm còn nguyên.
> - Gói thiếu chữ ký, sai chữ ký, hoặc release thiếu `latest.json`: báo lỗi nguyên văn kèm liên kết trang phát hành, bản cũ vẫn chạy, không cài gì.
> - Mất mạng giữa lúc tải: báo lỗi kèm liên kết, không cài gì.
> - Lưu chữ đang gõ thất bại trước khi cài: không cài, báo lỗi.
> - macOS, thư mục cài không ghi được: hỏi quyền quản trị. Người dùng từ chối thì báo lỗi và giữ bản cũ.
> - Ba mục "Chưa đo" của AD-74 là nghiệm thu của story: Gatekeeper với bản bị thay, nâng thật trên macOS, và Windows `passive` + UAC. Mục Windows thuộc `B7`.

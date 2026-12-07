---
id: 12
type: story
title: "Bấm Cập nhật ngay trong app"
parent: epic-phat-hanh-va-tin-cay
covers: [FR111]
context: [_bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, _bmad-output/initiative-auratranslate/change-cap-nhat-trong-app/change-cap-nhat-trong-app.md, _bmad-output/initiative-auratranslate/ux-auratranslate/mockups/settings.html]
after: [11]
refined: false
hitl: true
risk: high
---

# Bấm Cập nhật ngay trong app

## Description

Ở Cài đặt → Cập nhật, người dùng kiểm, tải và cài bản mới theo FR111. Bản phát hành chứa cả 10.11 lẫn story này được đăng kèm `latest.json` cùng chữ ký minisign. Ice tạo khoá minisign, cất vào hai secret của repo và đẩy tag.

Story này thay lượt kiểm "chỉ thông báo" của Story 10.7 bằng luồng của AD-74. Bản đầu tiên mang nút vẫn phải tải tay một lần.

## Requirements

Verify: Bảy ca nghiệm thu của hồ sơ change-cap-nhat-trong-app §5 đạt trên bản dựng release. Ca nâng thật từ bản có nút lên bản kế tiếp là mục nợ `Chủ: Epic 10`.

1. **Không bấm thì không ra mạng** (FR111, NFR12, AD-15)
   **Given** ứng dụng vừa mở
   **When** người dùng dùng ứng dụng mà không bấm Kiểm tra hay Cập nhật
   **Then** có 0 lời gọi tới máy chủ cập nhật, kể cả lúc khởi động và theo định kỳ

2. **Kiểm không tải** (FR111)
   **Given** release mới nhất có phiên bản cao hơn bản đang chạy
   **When** người dùng bấm Kiểm tra
   **Then** màn Cập nhật hiện có bản mới, kèm số phiên bản
   **And** chưa byte nào của bản cài được tải

3. **Đã là bản mới nhất** (FR111)
   **Given** release mới nhất có cùng phiên bản với bản đang chạy
   **When** người dùng bấm Kiểm tra
   **Then** màn Cập nhật báo đã là bản mới nhất, và không có nút Cập nhật

4. **Cập nhật trọn vòng** (FR111, AD-74 Rule 3)
   **Given** người dùng đã thấy bản mới, và đang có chữ gõ dở chưa flush trong một ô dịch
   **When** người dùng bấm Cập nhật
   **Then** màn hiện tiến độ tải
   **And** ứng dụng cài xong rồi mở lại ở bản mới
   **And** chữ gõ dở trước lúc bấm còn nguyên trong ô đó

5. **Chữ ký sai thì không cài** (FR111, AD-74 Prevents 4)
   **Given** gói tải về thiếu chữ ký, chữ ký không khớp khoá công khai, hoặc release thiếu `latest.json`
   **When** lượt kiểm hoặc lượt cập nhật chạy
   **Then** màn Cập nhật hiện lỗi nguyên văn kèm liên kết trang phát hành
   **And** không gì được cài, bản cũ vẫn chạy

6. **Mất mạng giữa lúc tải** (FR111, AD-74 Rule 7)
   **Given** đang tải bản cài
   **When** mạng mất
   **Then** màn Cập nhật hiện lỗi kèm liên kết trang phát hành, và không gì được cài

7. **Lưu thất bại thì không cài** (FR111, AD-74 Rule 3)
   **Given** người dùng đã bấm Cập nhật và gói đã tải xong
   **When** lượt lưu chữ đang gõ hoặc lượt đóng Tác phẩm đang mở thất bại
   **Then** ứng dụng không cài, và màn Cập nhật báo lỗi

8. **macOS không ghi được chỗ cài** (AD-74 Rule 5)
   **Given** bundle nằm ở một thư mục người dùng hiện tại không ghi được
   **When** người dùng bấm Cập nhật
   **Then** macOS hỏi quyền quản trị
   **And** nếu người dùng từ chối thì màn Cập nhật báo lỗi và bản cũ vẫn chạy

9. **Webview không tự cập nhật được** (AD-74 Rule 2, AD-48)
   **Given** bản dựng release
   **When** đọc quyền webview được cấp
   **Then** không có quyền nào của plugin cập nhật, và mọi bước đi qua lệnh của ứng dụng

10. **Bản phát hành mang đủ tệp cập nhật** (AD-74 Binds, FR106)
    **Given** một tag phát hành được đẩy
    **When** workflow phát hành chạy xong
    **Then** release có `latest.json` với đủ ba khoá nền tảng, gói cập nhật macOS và chữ ký của nó, chữ ký của `.msi`
    **And** mọi tệp đó có tên trong `SHA256SUMS.txt`

11. **Khoá ký của Ice** (AD-74 Rule 6) — **hitl**
    **Given** chưa có khoá minisign
    **When** Ice tạo khoá có mật khẩu và cất vào hai secret của repo
    **Then** khoá riêng và mật khẩu không có trong git, và Ice giữ một bản sao ngoại tuyến
    **And** khoá công khai nằm trong cấu hình ứng dụng của bản dựng

12. **Phát hành chung với 10.11** — **hitl**
    **Given** 10.11 và story này đã vào `master`
    **When** Ice đẩy tag phát hành
    **Then** một release duy nhất mang cả hai thay đổi

## Invariants & Boundaries

- Ràng buộc: AD-74 Rule 1–8; AD-15 điểm (2); AD-35; AD-12; AD-22 (tiến độ qua Channel); AD-48; NFR12; NFR15 (gói mới đã ghi ở §Stack của spine).
- Không đổi: đường tải tay qua GitHub Releases và checksum SHA-256 (FR106, FR108); hai luồng ra mạng còn lại (AI, nhập từ URL).
- Không thuộc story này: di trú định danh (10.11).

## Verification

| Ca | Điều kiện | Kết quả quan sát được | Cách kiểm |
| --- | --- | --- | --- |
| 1 | Mở và dùng, không bấm | 0 lời gọi tới máy chủ cập nhật | Test Rust đếm lời gọi; e2e |
| 2–3 | `latest.json` giả, cao hơn và bằng | Hiện số phiên bản, 0 byte tải; báo mới nhất | Test Rust + vitest |
| 4 | Hai bản dựng release ký bằng khoá thật, bản cũ trỏ tới `latest.json` thử của bản mới; chữ gõ dở | Mở lại ở bản mới, chữ còn | Ice làm tay trên macOS; nâng giữa hai release đã đăng là mục nợ `Chủ: Epic 10`; Windows ở `B7` |
| 5–7 | Chữ ký sai, thiếu `latest.json`, mất mạng, lưu thất bại | Lỗi nguyên văn kèm liên kết, không cài | Test Rust với máy chủ giả và tiêm lỗi |
| 8 | Bundle ở thư mục không ghi được | Hỏi quyền; từ chối thì giữ bản cũ | Ice làm tay trên macOS |
| 9 | Tệp capabilities | 0 quyền `updater:*` | Test đọc capabilities |
| 10 | Release thật | Đủ tệp, có trong `SHA256SUMS.txt` | Đọc release sau khi đẩy tag |
| 11–12 | Khoá và tag | Không khoá trong git; một release | Ice làm; `git grep` khoá riêng = 0 |

Verify: Trên một bản dựng release cài trên máy Ice, bấm Kiểm tra rồi Cập nhật tới một bản dựng thử ký bằng khoá thật: ứng dụng mở lại ở bản mới và chữ đang gõ còn nguyên.

## References

- parent — _bmad-output/initiative-auratranslate/tickets/epic-phat-hanh-va-tin-cay/epic-phat-hanh-va-tin-cay.md
- prd — _bmad-output/initiative-auratranslate/prd-auratranslate/prd-auratranslate.md, FR111
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md (AD-74, AD-15, AD-35, AD-48)
- change — _bmad-output/initiative-auratranslate/change-cap-nhat-trong-app/change-cap-nhat-trong-app.md, section 5 Bàn giao
- design — _bmad-output/initiative-auratranslate/ux-auratranslate/mockups/settings.html, mục Cập nhật (lệch FR111 mới, xem Notes)

## Notes

- Decision: 2026-12-07, Ice — ra cùng bản phát hành với 10.11.
- Decision: 2026-12-07, Ice — không mở Sally trước khi cắt. Mockup mục Cập nhật còn ghi "Vì sao không có nút Cập nhật ngay" và một công tắc kiểm lúc khởi động trái AD-15; người dựng giữ khung mục hiện có của Story 12.18 và không dựng công tắc đó. Bố cục nút, thanh tiến độ và trạng thái lỗi do người dựng chọn theo `DESIGN.md`.
- Decision: 2026-12-07, Ice — ca nâng thật từ bản có nút lên bản kế tiếp là mục nợ `Chủ: Epic 10`, kiểm ở lần phát hành sau; Windows `passive` + UAC thuộc `B7` (AD-74 Chưa đo (ii), (iii)).
- Open question: Gatekeeper có hỏi lại khi mở bundle do plugin thay không (AD-74 Chưa đo (i)); ghi kết quả vào spec ở ca 4.
- Kiểm thêm vì rủi ro cao: sau khi đẩy tag, tải `latest.json` của release và xác minh chữ ký của từng gói bằng khoá công khai trong bản dựng, ngoài ứng dụng.

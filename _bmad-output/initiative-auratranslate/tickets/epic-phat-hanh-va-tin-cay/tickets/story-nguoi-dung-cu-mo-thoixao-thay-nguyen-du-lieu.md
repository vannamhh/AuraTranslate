---
id: 11
type: story
title: "Người dùng cũ mở ThoiXao thấy nguyên dữ liệu"
parent: epic-phat-hanh-va-tin-cay
covers: []
context: [_bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md, _bmad-output/initiative-auratranslate/ad-brief-doi-dinh-danh-thoixao/ad-brief-doi-dinh-danh-thoixao.md]
after: []
refined: false
hitl: true
risk: medium
---

# Người dùng cũ mở ThoiXao thấy nguyên dữ liệu

## Description

Bản cài mang định danh `com.ztavi.thoixao` đưa dữ liệu ứng dụng, thư mục Library mặc định và khoá AI của bản AuraTranslate sang chỗ mới theo thứ tự khởi động của AD-73, để người dùng cũ không bao giờ thấy một kho rỗng thay cho kho cũ. Ice nâng thật một bản 1.4.0 đã cài trên macOS và ghi lại hộp thoại quyền keychain.

Story này làm trọn AD-73, cộng các đổi tên cơ học không dính dữ liệu ở brief §2. Nó ra cùng bản phát hành với 10.12 (Decision của epic, 2026-12-07).

## Requirements

Verify: Trên máy Ice đang cài 1.4.0, cài bản mới rồi mở: Library, Glossary và cấu hình AI còn nguyên, thư mục cũ không bị sửa, mở lại lần hai không chép lại.

1. **Định danh mới** (AD-73 Binds)
   **Given** bản dựng của story này
   **When** đọc định danh ứng dụng, service keychain, tên thư mục Library mặc định, chuỗi định dạng tệp phím tắt và tên gói Rust
   **Then** lần lượt là `com.ztavi.thoixao`, `com.ztavi.thoixao`, `ThoiXao`, `thoixao-shortcuts`, `thoixao`
   **And** MSI vẫn nâng cấp tại chỗ bản đã cài, vì `upgradeCode` không đổi

2. **Dữ liệu ứng dụng được chép một lần** (AD-73 Rule 2)
   **Given** thư mục dữ liệu cũ có `global.db` và thư mục mới chưa có
   **When** ứng dụng khởi động
   **Then** thư mục mới có `global.db`, `quick-translation.db` và mọi tệp `global.db.bak-v*` của thư mục cũ, với nội dung đọc được như ở bản cũ
   **And** `library-index.db`, dữ liệu WebView và bộ đệm không được chép
   **And** thư mục cũ giữ nguyên từng byte

3. **Không chép lần hai** (AD-73 Rule 2)
   **Given** thư mục mới đã có `global.db`
   **When** ứng dụng khởi động
   **Then** không tệp nào được chép, và thư mục cũ không được đọc

4. **Chép dở không bao giờ thành kho rỗng** (AD-73 Rule 2)
   **Given** lượt chép thất bại giữa chừng, hoặc còn thư mục tạm từ lượt trước
   **When** ứng dụng khởi động
   **Then** lượt chạy đó dùng thư mục cũ làm thư mục dữ liệu, và người dùng thấy dữ liệu cũ
   **And** thư mục mới không có `global.db` chép dở
   **And** lần mở sau thử chép lại

5. **Kho bản cũ không bị nâng lược đồ** (AD-73 Rule 2, AD-30)
   **Given** `global.db` cũ ở lược đồ của bản 1.4.0
   **When** lượt chép chạy xong
   **Then** phiên bản lược đồ của `global.db` cũ không đổi, nên bản cũ còn cài vẫn mở được kho của nó

6. **Thư mục Library mặc định đổi tên** (AD-73 Rule 3)
   **Given** người dùng chưa từng chọn gốc Library, `~/Documents/AuraTranslate` tồn tại và `~/Documents/ThoiXao` chưa có
   **When** ứng dụng khởi động
   **Then** thư mục được đổi tên thành `~/Documents/ThoiXao`
   **And** Library hiện đủ các Tác phẩm cũ, không Tác phẩm nào bị đánh dấu mồ côi
   **And** cấu hình vẫn ghi gốc Library là chưa cấu hình

7. **Gốc người dùng đã chọn không bị đụng** (AD-73 Rule 3)
   **Given** người dùng đã chọn một gốc Library, kể cả chọn đúng `~/Documents/AuraTranslate`
   **When** ứng dụng khởi động
   **Then** không thư mục nào bị đổi tên, và Library mở đúng gốc đã chọn

8. **Hai thư mục cùng tồn tại** (AD-73 Rule 3)
   **Given** cả `~/Documents/AuraTranslate` và `~/Documents/ThoiXao` tồn tại
   **When** ứng dụng khởi động
   **Then** nếu `ThoiXao` rỗng hoàn toàn thì nó bị thay bằng thư mục cũ đổi tên
   **And** nếu `ThoiXao` có nội dung thì gốc là `ThoiXao`, thư mục cũ giữ nguyên, và một dòng log ghi lại

9. **Đổi tên thất bại không làm Library trống** (AD-73 Rule 3)
   **Given** đổi tên thất bại (ví dụ một tệp bên trong đang bị bản cũ giữ trên Windows)
   **When** ứng dụng khởi động
   **Then** người dùng không thấy lỗi, Library mở từ thư mục cũ với đủ Tác phẩm
   **And** lần mở sau thử đổi tên lại

10. **Thứ tự khởi động** (AD-73 Rule 1)
    **Given** một máy có cả dữ liệu ứng dụng cũ lẫn thư mục Library cũ
    **When** ứng dụng khởi động lần đầu
    **Then** chép dữ liệu ứng dụng xong trước khi kho chung mở, và đổi tên Library xong trước lượt dựng chỉ mục Library đầu tiên
    **And** khi móc e2e đặt thư mục dữ liệu hoặc gốc Library thì bước tương ứng bị bỏ qua

11. **Khoá AI chuyển ở lượt đọc đầu** (AD-73 Rule 4)
    **Given** khoá AI chỉ có ở service cũ
    **When** ứng dụng cần đọc khoá lần đầu (ví dụ một lượt gọi AI)
    **Then** lượt gọi dùng đúng khoá cũ
    **And** khoá được ghi sang service mới, đọc lại thành công, rồi mục cũ mới bị xoá
    **And** lúc khởi động không có lượt đọc keychain nào

12. **Từ chối hộp thoại quyền không mất khoá** (AD-73 Rule 4)
    **Given** đọc service cũ thất bại (người dùng từ chối hộp thoại quyền macOS)
    **When** lượt đọc khoá chạy
    **Then** người dùng thấy lỗi keychain như hiện nay, không gì bị ghi hay xoá
    **And** lần đọc sau thử lại

13. **"Đã cấu hình" thấy khoá cũ, xoá khoá xoá cả hai** (AD-73 Rule 4, AD-72)
    **Given** khoá chỉ có ở service cũ
    **When** màn Cài đặt AI hỏi khoá đã cấu hình chưa
    **Then** câu trả lời là đã cấu hình, và trên macOS không đọc bí mật
    **And** khi người dùng xoá khoá, mục ở cả hai service đều bị xoá, và câu trả lời thành chưa cấu hình

14. **Tệp phím tắt định dạng cũ bị từ chối** (AD-73 Binds)
    **Given** một tệp phím tắt mang định dạng `auratranslate-shortcuts`
    **When** người dùng nhập nó
    **Then** ứng dụng báo sai định dạng như với mọi tệp lạ, không nhận phím nào

15. **Nâng thật trên máy Ice** (AD-73 Chưa đo (i), (ii)) — **hitl**
    **Given** máy Ice đang cài 1.4.0 có Library, Glossary và khoá AI
    **When** Ice cài bản dựng release của story này rồi mở, dùng một lượt AI, rồi mở lại lần hai
    **Then** Library, Glossary, cấu hình và khoá AI còn nguyên
    **And** spec ghi lại macOS có bật hộp thoại quyền keychain ở lượt đọc khoá đầu không, và lúc xoá mục cũ có bật lần nữa không

## Invariants & Boundaries

- Ràng buộc: AD-73 Rule 1–7; AD-23 với hai ngoại lệ có tên ở AD-73 Rule 7; AD-29; AD-72 Rule 1, 2, 5; AD-30; AD-8.
- Không đổi: văn bản giấy phép trong `.db` từ điển (không có `dict-v6`), chuỗi đầu vào UUID của `upgradeCode`, các sự thật lịch sử ở brief §2.
- Không thuộc story này: nút cập nhật trong app (10.12).

## Verification

| Ca | Điều kiện | Kết quả quan sát được | Cách kiểm |
| --- | --- | --- | --- |
| 1 | Bản dựng mới | Năm định danh mới; MSI nâng tại chỗ | Test Rust/vitest trên giá trị; MSI ở `B7` |
| 2–5 | Thư mục dữ liệu cũ dựng giả trong thư mục tạm | Chép đúng tập tệp, cũ nguyên byte, lược đồ cũ không đổi, thất bại dùng thư mục cũ | Test Rust, có ca tiêm lỗi chép |
| 6–9 | Gốc Library giả trong thư mục tạm | Đổi tên, giữ gốc đã chọn, hai thư mục, thất bại vẫn đủ Tác phẩm | Test Rust |
| 10 | Cả hai di trú cùng lúc | 0 Tác phẩm mồ côi sau lượt dựng chỉ mục đầu | Test Rust chạy đúng đường khởi động |
| 11–13 | Keychain giả có mục ở service cũ | Chuyển lười, lỗi không xoá, xoá cả hai | Test Rust với keychain giả |
| 14 | Tệp `auratranslate-shortcuts` | Báo sai định dạng | Vitest |
| 15 | Máy Ice, 1.4.0 → bản mới | Dữ liệu nguyên vẹn; ghi lại hộp thoại keychain | Ice làm tay, ghi vào spec |

Verify: Ice cài bản mới đè lên 1.4.0 trên macOS và thấy nguyên Library, Glossary, khoá AI; thư mục cũ trong `~/Library/Application Support` vẫn y nguyên.

## References

- parent — _bmad-output/initiative-auratranslate/tickets/epic-phat-hanh-va-tin-cay/epic-phat-hanh-va-tin-cay.md
- architecture — _bmad-output/initiative-auratranslate/architecture-auratranslate/architecture-auratranslate.md (AD-73, AD-23, AD-29, AD-72)
- brief — _bmad-output/initiative-auratranslate/ad-brief-doi-dinh-danh-thoixao/ad-brief-doi-dinh-danh-thoixao.md, section 2 Kiểm kê

## Notes

- Decision: 2026-12-07, Ice — ra cùng bản phát hành với 10.12, để người dùng cũ chỉ tải tay đúng một lần.
- Phần Windows của ca 15 (`%APPDATA%`, Credential Manager, exe đổi tên, ghim taskbar) thuộc `B7` (AD-73 Chưa đo (iii)).

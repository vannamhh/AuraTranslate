# Facts for the AD "thứ tự ưu tiên lớp từ điển tường minh" — factual only, no recommendations

Spine = `architecture-auratranslate/architecture-auratranslate.md`. Code paths under `src-tauri/src/` unless noted.

## Why now

- Ice chốt 2026-12-01 (plan `plan-lop-go-roi-dao-duy-anh.md`, đang `blocked` chờ AD này): thêm lớp gỡ rời thứ tư `dao-duy-anh` (Đào Duy Anh, *Hán Việt từ điển giản yếu*, OCR của dự án). Ice chọn **thứ tự ưu tiên tường minh** thay vì (a) để Đào Duy Anh thắng theo chữ cái hoặc (b) chỉ ghi âm Hán Việt cho từ ghép.
- Hậu quả nếu giữ luật hiện tại: mã `dao-duy-anh` < `thieu-chuu` < `tran-van-chanh` < `vietphrase` theo chữ cái, nên âm riêng của sách (dá 駕, phiền 繁, cậu 臼) sẽ đè âm Thiều Chửu cho chữ đơn ở tab Hán Việt.

## Luật hiện tại trong mã

- `core/dict/layer.rs:765` `order_key(layer) = (layer != "base", layer code, path)` — thứ tự ổn định của `DictLayers::layers()`: `base` trước, rồi mã lớp tăng dần.
- `core/dict/mod.rs:1167-1186` `priority_order`: lớp gỡ rời trước (giữ thứ tự mã tăng dần), lớp NỀN xuống cuối. Doc-comment: *"Quy tắc phát biểu được, không viết cứng tên lớp"*.
- `core/dict/mod.rs:~1250-1258` tầng gom âm Hán Việt: với mỗi ký tự, hàng đầu tiên theo `priority_order` thắng (`per_char.entry(..).or_insert(hit)`); nguồn đang TẮT bị bỏ trước cuộc đua (Story 1.19 §Quyết định #3a), nên ký tự rơi về lớp kế.
- Doc-comment `mod.rs:1145` gọi `dict-tran-van-chanh.db` là "ưu tiên CAO NHẤT" — đã sai từ khi có `thieu-chuu` đứng trước theo chữ cái.

## Thứ tự do người dùng đặt đã có sẵn

- Panel Lookup có menu Nguồn sắp xếp bằng kéo thả, ghi bằng `dict_sources_order` (plan `plan-keo-tha-sap-xep-nguon.md`, built 2026-11-13; trước đó nút ↑↓ và `Alt+Shift+↑/↓`).
- Plan `plan-thu-tu-nguon-va-danh-so-nghia.md:41` ghi rõ: *"Không đổi `priority_order`, tức cách chọn âm Hán Việt."* — tức thứ tự người dùng hiện chỉ áp cho thứ tự hiển thị bản ghi, KHÔNG cho cuộc đua âm Hán Việt.

## Ràng buộc spine liên quan

- AD-10 (:152): mỗi lớp gỡ rời là một tệp `.db` độc lập; gỡ = xoá một tệp (FR36/FR112).
- AD-19 (:306): không có bước hợp nhất nguồn; kết quả luôn mang `source`.
- :634: không tồn tại sổ đăng ký "tệp nào chứa ngôn ngữ nào" — mọi tệp gắn đều được tra.
- `src-tauri/tests/dict_boundary.rs:390-401` cấm chuỗi mã nguồn thật trong `src-tauri/src/**` và `src/**` — mọi thứ tự phải đến từ dữ liệu hoặc cấu hình người dùng, không viết cứng tên lớp.

## Câu hỏi AD phải trả lời

- Thứ tự âm Hán Việt lấy từ đâu: thứ tự người dùng (`dict_sources_order`), một hạng ưu tiên khai trong dữ liệu (`dict_meta`/`dict_source` của từng tệp), hay cả hai (dữ liệu là mặc định, người dùng ghi đè)?
- Mặc định khi người dùng chưa sắp: lớp mới (`dao-duy-anh`) đứng ở đâu so với `thieu-chuu`?
- Phạm vi: chỉ cuộc đua âm Hán Việt, hay mọi chỗ đang dùng `priority_order`/`order_key`?

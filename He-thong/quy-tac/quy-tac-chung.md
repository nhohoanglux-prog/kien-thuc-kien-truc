# Quy tắc chung của Phúc (áp dụng mọi project)

⛔🔴 **LUẬT ĐỎ (Phúc, 13.12.2026):** mặc định Phúc đã chạy file mới nhất AI giao (trừ khi Phúc nói chưa); cái Phúc không nhắc = đã OK, không đụng, không dựng lại; bản sau chỉ làm đúng cái được nhắc (.rb là file vá). Đủ 7 điều: `He-thong/quy-tac/luat-do-chi-sua-cai-duoc-nhac.md`.

- Trả lời tiếng Việt có dấu.
- Hỏi 4–5 câu làm rõ trước khi làm việc mới.
- Ghi nguồn; phần nào là suy luận của Claude thì nói rõ.
- Trình bày có hệ thống, có chú thích lý giải, ưu tiên artifact; đăng bản nháp sớm.
- Tuyệt đối không xóa gì trên máy Phúc: chuyển vào `_to_delete` và báo lại.
- Tự động hóa miễn là kết quả đúng và an toàn.
- Việc lặp lại, không cần suy nghĩ (chụp ảnh, tải ảnh): giao Haiku. Việc cần phán đoán: giữ ở mô hình chính.
- Trước khi khuyên cài plugin/MCP mới: quét bằng skillspector, kết luận AN TOÀN / CẨN THẬN / KHÔNG CÀI; dùng lệnh cài chính thức của tác giả.
- Cuối câu trả lời ghi 1 dòng: đã dùng công cụ nào và vì sao.
- Miro: không xóa, không sửa, không đè; chỉ thêm vào vùng trống, sau khi Phúc duyệt.
- Dữ liệu đồ án chưa công bố không gửi cho Google/OpenAI.

## Gộp pull request (Phúc cho phép nguyên văn ngày 04.12.2026: "gộp luôn đi, không cần mình cho phép")
- Claude được **tự gộp** pull request do chính Claude mở trong kho `kien-thuc-kien-truc`, rồi báo Phúc 1 dòng (số PR, đã gộp).
- Vẫn giữ: PR không xung đột; đã quét skillspector nếu có script hoặc công cụ mới; không đưa mật khẩu, khóa API hay thông tin riêng tư vào repo.
- Thay đổi làm yếu quy tắc an toàn hoặc quyền của chính Claude: vẫn báo Phúc trước khi gộp.

## 🔴 CHỌN MODEL (Phúc, 14.12.2026)
- Ưu tiên model nhẹ, ít token: việc không quá khó dùng **Haiku** (kể cả khi giao việc cho subagent); Haiku làm không được mới dùng **Sonnet**. Kết quả vẫn phải chính xác.
- **Không dùng Opus** hoặc model nặng hơn, trừ khi Phúc cho phép.
- AI không tự đổi được model của đoạn chat: chat đang ở model nặng thì nhắc Phúc 1 dòng để đổi.

## ⛔ Làm theo ảnh ref (Phúc, 17.12.2026, BẮT BUỘC)
Trước khi làm theo ảnh ref: phóng to ảnh, lập bảng cho từng thành phần (số lượng, ngang/dọc, kích thước và tỷ lệ, cách mỗi mép, khoảng cách giữa các cái, lớp trong/ngoài, xử lý góc). Số ước từ ảnh ghi là SUY LUẬN; không rõ thì hỏi. Làm xong đối chiếu lại từng dòng với ref.
Đủ quy trình: `He-thong/quy-tac/lam-theo-ref.md`.

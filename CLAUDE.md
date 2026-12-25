# kien-thuc-kien-truc (kho công khai): ghi chú cho Claude

⛔🔴 **LUẬT ĐỎ (Phúc, 13.12.2026):** mặc định Phúc đã chạy file mới nhất AI giao (trừ khi Phúc nói chưa); cái Phúc không nhắc = đã OK, không đụng, không dựng lại; bản sau chỉ làm đúng cái được nhắc (.rb là file vá). Đủ 7 điều: `He-thong/quy-tac/luat-do-chi-sua-cai-duoc-nhac.md`.
- Trả lời Phúc bằng tiếng Việt có dấu. Luôn ghi nguồn, nói rõ đâu là suy luận. Không xóa file của Phúc.
- Kho này CÔNG KHAI: không đưa vào đây mật khẩu, token, email, số điện thoại, thông tin thực tập hay tài khoản AI, dữ liệu riêng của người khác. Nghi ngờ thì hỏi Phúc.
- (25.12.2026) Ngoại lệ Phúc yêu cầu: số điện thoại, Gmail liên hệ và Facebook CỦA PHÚC được hiện ở mục Liên hệ của studio-app.
- Phần riêng tư (thực tập, tài khoản, prompt cá nhân, trang tổng) nằm ở kho riêng `nhohoanglux-prog/KienThucKienTruc`. Claude gắn được cả hai kho; Gemini mỗi chat chỉ nhập một kho.
- Mục: Do-an/, In-3D/, Cong-cu/, He-thong/. Thêm mục mới thì cập nhật MUC-LUC.md và README.md.
- Mã plugin SketchUp nằm ở nhohoanglux-prog/BoToolSketchUp, không chép vào đây.
- Làm trên nhánh riêng, mở pull request. Cập nhật CHANGELOG.md cùng commit.
- Đầu mỗi việc (trừ hỏi đáp ngắn) tra `He-thong/skills/chon-dung-skill/SKILL.md`; kiểm và đọc kết quả rồi mới báo xong.
- Tool mới, tính năng nhiều bước, lỗi sửa mãi chưa xong: theo `He-thong/skills/spec-kit/SKILL.md`; việc nhỏ thì không dùng.
- In 3D: đọc In-3D/LOI-KHONG-DUOC-LAP-LAI.md TRƯỚC, làm đủ bảng kiểm; lỗi mới thì thêm vào đó.
- Đồ án quy hoạch: số liệu và luật ở Do-an/Quy-hoach/chung-cu.md, file .rb ở file-rb/, đánh dấu [Phúc]/[File]/[Claude]. Code Ruby: theo Ponytail (nhỏ nhất làm đủ việc, mỗi script có một phép tự kiểm, ghi "shortcut: ..."), chạy `ruby -c` trước khi giao, nói rõ nếu chưa chạy trên SketchUp thật.
- Graphify (`pip install --break-system-packages graphifyy`): dùng cho thư mục nhiều file code, `graphify update <thư mục>` rồi `graphify query "<câu>" --budget 400`; chạy trên bản sao trong /tmp.
- Phúc làm cả với Gemini: đầu phiên đọc He-thong/nhat-ky/chuyen-giao/ (3–5 file mới nhất) và git log, đối chiếu rồi tự làm tiếp; cuối đợt tạo thêm một file chuyển giao theo mẫu trong README của thư mục đó.
- Dựng bình khối chung cư: đọc phần "QUY TẮC DỰNG BÌNH KHỐI CHUNG CƯ" cuối Do-an/Quy-hoach/chung-cu.md trước (hình = copy module có hốc, tầng tính cả trệt, tối thiểu 7 tầng, kề lệch <= 3, gờ nhô 500 mm nhưng khe hốc >= 1,0 m, gờ đỏ mỗi 5 tầng).

## 🔴 CHỌN MODEL (Phúc, 14.12.2026)
- Ưu tiên model nhẹ, ít token: việc không quá khó dùng **Haiku** (kể cả khi giao việc cho subagent); Haiku làm không được mới dùng **Sonnet**. Kết quả vẫn phải chính xác.
- **Không dùng Opus** hoặc model nặng hơn, trừ khi Phúc cho phép.
- AI không tự đổi được model của đoạn chat: chat đang ở model nặng thì nhắc Phúc 1 dòng để đổi.

## ⛔ Làm theo ảnh ref (Phúc, 17.12.2026, BẮT BUỘC)
Trước khi làm theo ảnh ref: phóng to ảnh, lập bảng cho từng thành phần (số lượng, ngang/dọc, kích thước và tỷ lệ, cách mỗi mép, khoảng cách giữa các cái, lớp trong/ngoài, xử lý góc). Số ước từ ảnh ghi là SUY LUẬN; không rõ thì hỏi. Làm xong đối chiếu lại từng dòng với ref.
Đủ quy trình: `He-thong/quy-tac/lam-theo-ref.md`.

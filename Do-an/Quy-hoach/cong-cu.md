# Công cụ và kinh nghiệm

## Plugin
- [Bộ Tool SketchUp](https://github.com/nhohoanglux-prog/BoToolSketchUp): mở bảng → **Chạy file .rb** để chạy các file trong `file-rb/`. Có tool **Khối đặc để in 3D**.

## Skill Claude dùng được cho đồ án này
- `slide-phan-tich-do-thi`: slide và bản vẽ phân tích đô thị.
- `case-study-do-an-kien-truc`: tìm và kiểm chứng case study.

## Kinh nghiệm dựng từ DAE [Claude]
- DAE của SketchUp tính bằng inch, trục Z lên. Nét mặt bằng nằm trong `<lines>`, không nằm trong tam giác.
- Nhúng sẵn hình và toạ độ vào `.rb`, đừng để script đi dò mô hình (đã từng không tìm thấy khối).
- Block lặp lại (đơn nguyên, lô) thì khớp phép xoay và lật cho từng cái rồi dùng chung một component.
- Không đục lỗ bằng cách xoá mặt (đã từng xoá nhầm mặt có sẵn); dựng mặt từ lưới tam giác.
- Trước khi giao: mô phỏng, vẽ hình xem trước, nói rõ chưa chạy trên SketchUp thật.

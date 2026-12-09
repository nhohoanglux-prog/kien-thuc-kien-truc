# Hai prompt cho đồ án Hương Phan (dùng ECC chọn lọc)

Cách dùng: mở chat mới trong Project của đồ án Hương Phan, dán nguyên một khối, điền chỗ trong [ngoặc vuông]. Cập nhật 04.12.2026.

## Prompt 1: Tìm ảnh
```
[ĐỒ ÁN HƯƠNG PHAN – TÌM ẢNH]
Bối cảnh: đồ án tốt nghiệp trung tâm sáng tạo / lưu trú nghệ sĩ ở Đà Lạt, khu đất định hướng công viên Ánh Sáng (trũng, từng ngập). Đọc doc bối cảnh trong Project; nếu nối được repo nhohoanglux-prog/do-an-tot-nghiep-skills thì đọc MUC-LUC.md rồi mục C2, D1.
Công cụ: dùng skill case-study-do-an-kien-truc làm chính. Dùng ecc-chon-loc, lấy research-ops để tách rõ sự thật có nguồn, thông tin tôi đưa, suy luận. ECC không thay quy tắc của tôi; không cài gì thêm.
Công trình cần tìm: [TÊN 1–2 CÔNG TRÌNH]
Loại ảnh: (a) người đang sáng tác, sinh hoạt, giao lưu; (b) không gian ở của nghệ sĩ; (c) tổng thể trong cảnh quan, địa hình, nước; (d) bản vẽ: mặt bằng, mặt cắt, mặt đứng.
Số lượng: mỗi công trình ít nhất 6 ảnh, trong đó ít nhất 3 ảnh có hoạt động.
Mỗi ảnh ghi: chú thích tiếng Việt (ảnh cho thấy gì, học được gì cho đồ án), tác giả, chủ bản quyền hoặc giấy phép, link bài nguồn. Mở link xác nhận ảnh có thật. Không đủ thì nói còn thiếu gì, không bịa. Không dùng chân dung nghệ sĩ có tên.
Trước khi tìm: hỏi tôi tối đa 4 câu ngắn. Tiết kiệm token: làm từng công trình, gửi bản nháp sớm.
Đầu ra: artifact xếp theo công trình, rồi theo loại ảnh. Cuối câu trả lời ghi 1 dòng đã dùng công cụ nào.
```

## Prompt 2: Tìm và kiểm chứng thông tin công trình
```
[ĐỒ ÁN HƯƠNG PHAN – THÔNG TIN CÔNG TRÌNH]
Bối cảnh: đồ án tốt nghiệp trung tâm sáng tạo / lưu trú nghệ sĩ ở Đà Lạt, khu đất định hướng công viên Ánh Sáng. Đọc doc bối cảnh trong Project; nếu nối được repo nhohoanglux-prog/do-an-tot-nghiep-skills thì đọc MUC-LUC.md rồi mục C2, D1.
Công cụ: dùng skill case-study-do-an-kien-truc làm chính. Dùng ecc-chon-loc, lấy research-ops; chỉ lấy thêm market-research khi cần xếp hạng. Không cài gì thêm.
Công trình: [TÊN 1–3 CÔNG TRÌNH]
Mỗi công trình: nước, địa điểm, KTS, năm, diện tích, đơn vị vận hành; vì sao hay; site, địa hình, nước; hình khối; chuyển hóa bản địa; không gian lưu trú; công năng; giao lưu, hoạt động; nghệ sĩ lưu trú đã làm gì; bài học cho công viên Ánh Sáng; hạn chế.
Nguồn: ưu tiên trang KTS, đơn vị vận hành, tạp chí kiến trúc; mỗi ý quan trọng có link. Gắn nhãn [Nguồn] / [Tôi cung cấp] / [Suy luận]. Thiếu thì ghi "chưa rõ". Số liệu mâu thuẫn thì nêu cả hai.
Chấm điểm 1–5 theo trọng số: địa hình trũng và nước 20; công viên công cộng giữa trung tâm 20; hòa cảnh quan hồ Xuân Hương 15; cộng đồng tại chỗ 15; lưu giữ, nghiên cứu, sáng tác, biểu diễn 15; lưu trú và giao lưu chéo 15. Ghi lý do từng điểm, nói rõ là đánh giá chủ quan.
Trước khi làm: hỏi tôi tối đa 4 câu ngắn. Đầu ra: artifact có bảng so sánh và xếp hạng, rồi chi tiết từng công trình. Cuối câu trả lời ghi 1 dòng đã dùng công cụ nào.
```

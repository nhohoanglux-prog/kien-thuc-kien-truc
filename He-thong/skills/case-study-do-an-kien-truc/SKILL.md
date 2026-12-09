---
name: "case-study-do-an-kien-truc"
description: "Dùng khi Phúc cần tìm, kiểm chứng, xếp hạng và trình bày case study công trình cho đồ án kiến trúc, kể cả đánh giá danh sách do ChatGPT đưa."
---

# Case study cho đồ án kiến trúc

Trả lời và trình bày bằng tiếng Việt có dấu.

## 1. Lấy bối cảnh
- Nếu đang ở trong một project, đọc các doc bối cảnh và bản ghi âm trước.
- Rút ra: đề tài, địa điểm, vấn đề, thể loại công trình cần tìm, hạn nộp.

## 2. Hỏi trước khi làm
Hỏi 4-5 câu: thể loại, số lượng, khu vực, tiêu chí "hay", định dạng đầu ra.

## 3. Nghiên cứu
- Chỉ chọn công trình thật hay và nói rõ hay ở đâu.
- Ưu tiên trang KTS, trang chính thức, tạp chí kiến trúc. Ghi link bài nguồn cho từng công trình.
- Thiếu số liệu thì ghi "chưa rõ", không ước đoán.
- Tách rõ phần lấy từ nguồn và phần tự suy luận.

## 4. Mỗi công trình gồm
Thông tin (nước, địa điểm, KTS, năm, diện tích, đơn vị vận hành); vì sao hay; site; hình khối; chuyển hóa bản địa; không gian lưu trú; khối công năng; giao lưu và hoạt động; người sử dụng đã làm gì (với nghệ sĩ lưu trú: tác phẩm, dự án); bài học cho đề tài; hạn chế; link nguồn.

## 5. Hình ảnh
- Mục tiêu ít nhất 5-6 ảnh mỗi công trình, có ảnh hoạt động.
- Ghi tác giả, giấy phép, link ảnh. Không đủ thì nói rõ còn thiếu và đưa link bài có ảnh.
- Ưu tiên ảnh có người đang làm việc, sinh hoạt, và ảnh không gian ở của nghệ sĩ. Gỡ ảnh người không liên quan (du khách chụp tự sướng). Không dùng chân dung nghệ sĩ có tên.
- Phúc đã cho phép lấy ảnh từ các trang web anh truy cập được để học tập, nghiên cứu nội bộ, miễn ghi nguồn đầy đủ (tác giả, © chủ ảnh, link bài). Giữ dòng ghi nguồn dưới mỗi ảnh; nhắc anh khi trang được chia sẻ công khai.
- Ảnh Flickr/Wikimedia/Openverse: lấy qua API trong shell (scripts/dl.py). Máy chủ bị chặn nhiều trang (ArchEyes, ArchDaily...), nên ảnh ở các trang này lấy bằng Claude in Chrome: mở trang, dùng JS cuộn từng ảnh vào giữa khung (không đọc URL ảnh vì bị chặn), chụp màn hình save_to_disk ở tỉ lệ đầy đủ, cắt đúng khung ảnh bằng Pillow. Nhớ đóng tab đã mở xong.
- Việc lặp lại, máy móc (mở trang, cuộn, chụp, cắt, tải hàng loạt) giao cho model nhẹ như Haiku qua subagent. Việc cần phán đoán (chọn ảnh, viết chú thích tiếng Việt, ghi nguồn, kiểm tra trang) giữ ở model chính.

## 5b. Bản vẽ kỹ thuật
- Tìm đủ mặt bằng, mặt đứng, mặt cắt cho từng công trình (ArchDaily, ArchEyes mục Plans & Drawings, urbanNext, tạp chí, PDF của đơn vị vận hành).
- Mở từng link để xác nhận thật sự có bản vẽ. Công trình nào chưa thấy thì ghi rõ "chưa tìm thấy", không bịa.
- Phúc cho phép lấy bản vẽ để học tập, kèm nguồn; không thì gắn link.

## 5c. Đủ tiêu chí cho MỌI công trình, thử lại trước khi báo thiếu
- Mọi công trình trong thư viện (kể cả do ChatGPT đưa, kể cả ngoài top) đều phải có đủ: Site, Hình khối, Chuyển hóa bản địa, Không gian lưu trú, Giao lưu và loại hình sáng tác, Khối công năng, Nghệ sĩ ở thế nào làm gì, Bản vẽ, ảnh. Không được để nhóm "ngoài top" chỉ có mô tả ngắn. Mỗi mục có nguồn riêng; chưa kiểm chứng thì gắn nhãn; không tìm được thì ghi "Chưa tìm thấy nguồn" kèm các nguồn đã thử.
- Trước khi báo "chưa có ảnh/bản vẽ/nguồn": thử ít nhất 2–3 nguồn KHÁC LOẠI rồi mới báo, ghi lại đã thử gì. Thứ tự gợi ý: trang chính thức; báo tiếng Anh và tiếng Việt (Tuổi Trẻ News, MIA.vn, VietnamPlus, Tiền Phong, Đại biểu Nhân dân); ArchDaily, Designboom, ArchEyes, urbanNext; Wikimedia Commons, Flickr, Openverse; trang TransArtists/Behance. Trang ảnh lỗi ("NO IMAGE", ảnh vỡ) thì chuyển nguồn, không dừng.
- Cẩn thận trùng tên: kiểm tra trang có đúng công trình không (ví dụ canserrat.com là hàng thịt, không phải Can Serrat ở El Bruc). Địa điểm hoặc tên lệch với trang đang có thì nói rõ, không lặng lẽ sửa.
- Sau mỗi đợt có subagent: kiểm tra id ảnh trùng khóa trang, đếm ảnh theo từng mục (subagent từng tự đổi id làm ảnh mất), rồi mới nói "đã đăng".
- Subagent nghiên cứu: giao khóa cố định + schema JSON {text, src, chua_kiem}; sau khi nhận phải gỡ câu thừa do prompt gây ra và sửa link lỗi.
- Chrome: popup quảng cáo thì đóng bằng nút X; browser_batch có save_to_disk có thể bị từ chối, gọi từng bước; ảnh minh họa chỉ lấy ảnh đúng công trình, không lấy ảnh sản phẩm (đồ gốm) hay quảng cáo.

## 6. Phân tích trực quan
- Bảng so sánh, ma trận công năng, sơ đồ nguyên lý hình khối, sơ đồ công năng đề xuất.
- Sơ đồ tự vẽ phải ghi là sơ đồ khái niệm, không đúng tỉ lệ.
- Xếp hạng Top 1, Top 5, Top 10: chấm 1-5 theo trọng số, công bố tiêu chí và ghi rõ là đánh giá chủ quan.
- Tiêu chí phải gắn chặt với khu đất của đề tài (ví dụ công viên Ánh Sáng ở Đà Lạt: trũng, ngập, đô thị, hạ tầng). Mỗi tiêu chí ghi nguồn gốc thang điểm, mô tả từng mức 1-5, và lý do chấm cho từng công trình. Sắp xếp trang từ trên xuống theo thứ hạng.

## 7. Đánh giá danh sách từ ChatGPT
- Đối chiếu từng ý với nguồn.
- Kết luận mỗi case: Dùng, Cần sửa, hoặc Bỏ, kèm lý do và link.
- Prompt viết cho ChatGPT phải ngắn.

## 8. Giao sản phẩm
- Trình bày trong artifact; đăng bản nháp sớm để Phúc sửa kịp.
- Kiểm tra hiển thị và rà lại số liệu trước khi báo xong.
- Khi Phúc muốn đưa lên Miro: chia khung theo công trình hoặc theo tiêu chí, hỏi cách nào.
- Cập nhật doc bối cảnh trong project sau mỗi đợt làm.
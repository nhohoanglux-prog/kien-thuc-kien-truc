---
name: in-3d
description: Dùng khi Phúc làm việc in 3D (sa bàn, mô hình công trình, file lẻ, Bambu, STL) hoặc làm đồ án quy hoạch, để lấy bối cảnh đã lưu trong Kiến thức kiến trúc.
---

# In 3D và đồ án

**⛔ Việc in 3D: BẮT BUỘC đọc `In-3D/LOI-KHONG-DUOC-LAP-LAI.md` trước tiên và làm đủ bảng kiểm trong đó.**

1. Gắn kho `nhohoanglux-prog/kien-thuc-kien-truc` (công khai) (đọc là đủ; cần ghi mới xin quyền đẩy). Không nối được thì nói rõ và hỏi Phúc, đừng đoán.
2. Đọc `MUC-LUC.md` trước (cấu trúc kho có thể đổi), rồi mở mục **In 3D** và, nếu liên quan, **Đồ án quy hoạch**. Chỉ mở 1–2 file đúng việc.
3. Có thông tin mới (thông số, quyết định, lỗi và cách sửa, file đã dựng) thì tự ghi vào đúng file, đánh dấu [Phúc] hoặc [Claude], cập nhật dòng và ngày trong `MUC-LUC.md`.
4. Làm trên nhánh riêng, mở pull request, tự gộp; theo `CLAUDE.md` của kho.
5. Trả lời bằng tiếng Việt có dấu, ghi nguồn. Không xoá file của Phúc.

## Quy trình (Phúc duyệt kết quả 09.12.2026)
Chi tiết ở `In-3D/quy-trinh.md`, script ở `In-3D/script/`.
1. Kiểm `.dae` có dòng cuối `</COLLADA>`; so MỌI loại khối đem in với DAE mới nhất.
2. Mặt SketchUp không kín: dựng khối kín theo lớp in (`solid.py`). Không voxel rồi giản lược, không bảo Phúc bấm Fix/Repair.
3. Tường dưới 0,45 mm, cột đứng riêng quá nhỏ: làm dày, nói rõ cho Phúc.
4. Giữ vị trí và setting từ 3MF gần nhất; Wall generator Arachne; xuất tên mới.
5. Trước khi giao: 0 lỗi lưới, soát MỌI lớp, không mảnh lơ lửng. Gửi MỘT file 3MF kèm ảnh soát.
6. "RP" khi Phúc nói là file `.rb`; hỏi rõ mô hình còn hình cũ không.
7. Phúc khoanh/gạch X trên ảnh: không đoán. Dựng ảnh cùng góc nhìn với ảnh của Phúc, đánh dấu chỗ định sửa, đối chiếu từng khung; "cột ở đây" = cột đi lên từ cột tầng trệt ngay dưới chỗ khoanh; chỉ làm đúng tầng được khoanh. Chi tiết: mục "Khoanh trên ảnh" trong `LOI-KHONG-DUOC-LAP-LAI.md`.
8. Biệt thự 3 tầng (v12): `script/biet_thu_3tang.py`, `pack_3tang.py`, `chi_biet_thu.py`; không in support nên sàn chìa ra cần cột; chưa cắt thử.
9. Xong việc: ghi lỗi, đúng/sai, file vào `In-3D/` ngay, không chờ nhắc.

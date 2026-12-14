---
name: dung-boi-canh-dia-hinh
description: Dùng khi Phúc cần dựng bối cảnh, địa hình, công trình hiện trạng quanh khu đất trong SketchUp (từ link Maps, ảnh khoanh vùng, file CAD cao độ, ảnh/video hiện trạng).
---
# Dựng bối cảnh địa hình

Đọc `Cong-cu/Dung-boi-canh-dia-hinh/README.md`. Không viết script mới cho mỗi địa điểm: dùng tool DungBoiCanh.

1. Lấy đủ đầu vào, chỉ hỏi cái còn thiếu: tọa độ/link, kích thước khu vực, có CAD cao độ không.
2. Mặc định mức gọn: địa hình, đường, nước, khối nhà. Cầu, cây, mặt cắt chỉ làm khi được gọi.
3. Phúc tự chạy tool. AI chỉ vào việc khi:
   - Ảnh khoanh vùng: đọc ra tâm và kích thước.
   - CAD: DXF thì trích `x,y,z` ra CSV (đối chiếu cao độ chữ); DWG thì nhờ Phúc nhập vào SketchUp rồi chọn.
   - Thiếu nhà so với ảnh: thêm phần tử `{"type":"way","id":<số mới>,"tags":{"building":"yes","height":"12"},"geometry":[{"lat":..,"lon":..},...,<điểm đầu lặp lại>]}` vào `elements` của file JSON (lưu bản mới), Phúc bấm "Dựng lại từ file". Chiều cao ước thì nói rõ.
4. Trước khi giao: nêu nguồn, chỗ nào ước, chưa chạy thật hay đã chạy.
5. Lỗi hoặc Phúc chỉnh: vá đúng chỗ trong tool (luật đỏ), ghi thêm vào `bai-hoc-UIA.md`.

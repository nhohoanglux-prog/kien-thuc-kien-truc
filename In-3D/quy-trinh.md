# Từ SketchUp tới file in (quy trình đang dùng, chốt 09.12.2026)

> ⛔ Đọc [LỖI KHÔNG ĐƯỢC LẶP LẠI](LOI-KHONG-DUOC-LAP-LAI.md) trước.
> **[Phúc, 09.12.2026 01:22]** xem bản v7 đã slice trên Bambu: "file chuẩn chỉnh rồi". Chưa in thật.

## Các bước
| # | Làm gì | Vì sao |
|---|---|---|
| 1 | Nhận `.dae`, kiểm dòng cuối `</COLLADA>` | File cụt từng thiếu cả component |
| 2 | So MỌI loại khối đem in với DAE mới nhất | Biệt thự bản cũ từng nằm lại qua v4–v6 |
| 3 | Dựng khối kín theo lớp in ([script](script/README.md)) | Mặt SketchUp không kín: mất tường, đặc ngẫu nhiên, Repair văng |
| 4 | Làm dày chỗ mỏng, cột nhỏ đứng riêng nở khoảng 0,7–0,8 mm | Cắt thử: cột 0,5 mm chỉ ra một chấm |
| 5 | Lấy 3MF Phúc chỉnh gần nhất làm nền, giữ vị trí và setting, đặt tên mới | Không mất công chỉnh lại |
| 6 | Kiểm: 0 cạnh hở, 0 cạnh non-manifold; soát mọi lớp; không mảnh lơ lửng | Từng giao file mới soát một lớp |
| 7 | Gửi MỘT file 3MF, kèm ảnh so sánh hoặc đánh số | Phúc dễ soát |
| 8 | Dặn: không bấm Repair, giữ lớp 0,16, in thử một miếng trước | Chưa in thật |

## Setting đang dùng trong file
- A1, đầu phun 0,4; lớp 0,2 rồi 0,16; infill 3%; Wall generator **Arachne**; brim ngoài 5 mm.
- [File] Profile `@0.16_BB_PLA_MATTE_Nho v1`, PLA Matte R3D 205 độ; overhang 40/40/15/5 mm/s, bridge 25 mm/s.
- Support: file Claude giao để **tắt**. Ảnh Phúc slice 09.12 01:22 đang **bật** support cây (17,62 g trên 84,80 g). Chưa rõ Phúc cố ý bật hay không.

## Quyết định của Phúc về hình khối
- Giữ mái và ban công; các căn trong dãy dính liền, hai dãy quay lưng là hai miếng.
- 126 căn liên kế; 80 biệt thự, in 81.
- Được làm dày chỗ mỏng; hình phải giống mô hình.

## Đúng và sai đã gặp
| Cách | Kết quả |
|---|---|
| Voxel 0,2 mm rồi giản lược lưới (tool Khối đặc để in 3D, bản đầu) | ❌ Mái, cột, lan can nát |
| Giữ mặt SketchUp thô | ❌ Mất tường tầng trên, cảnh báo lưới |
| Bấm Repair/Fix trong Bambu | ❌ Mất khối, thủng cửa, văng phần mềm |
| Thêm khối trụ thành part riêng (v5) | ❌ Trụ dày nhưng tường vẫn lỗi |
| Wall generator Classic | ❌ Bỏ tường mỏng |
| Arachne | ✅ Giữ tường mỏng (Phúc thử trên Bambu) |
| Cắt từng nhóm theo từng lớp in rồi dựng khối kín (v6, v7) | ✅ Phúc duyệt trên Bambu, chưa in |

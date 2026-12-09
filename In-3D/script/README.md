# Script dựng file in sa bàn 1/1000

[Claude] Chạy trong máy ảo của Claude, KHÔNG cài gì lên máy Phúc. Cần Python với `trimesh`, `manifold3d`, `shapely`, `scipy`, `matplotlib`, và `prusa-slicer` 2.7 để cắt thử.
Đường dẫn `/tmp/p4`, `/tmp/p9`, `/tmp/p10` là của phiên 09.12.2026, **lần sau phải sửa**. Chưa chạy lại từ đầu trên máy sạch.

| Thứ tự | File | Việc |
|---|---|---|
| 1 | `ld.py` | Đọc .dae (kiểm dòng cuối `</COLLADA>` trước), ra `d.pkl` |
| 2 | `tach_nhom.py` | Lọc nhóm nhà liên kế, ra `sel.pkl` |
| 3 | `rows.py` | Tách căn thành dãy theo hướng mặt tiền và khe hở |
| 4 | `build.py` (dùng `doc_3mf.py`) | Khớp từng dãy với miếng trong 3MF cũ, ra `final.pkl`, `rc.pkl` |
| 5 | `t1.py <tên khối>` → `solid.py` | Dựng khối kín theo lớp in cho 5 loại khối liên kế |
| 6 | `fillv.py` → `fix.py` | Lưới sạch, lấp hốc kín, đóng khe tóc |
| 7 | `pack6.py` | Thay lưới vào 3MF, giữ vị trí và setting |
| 8 | `biet_thu.py`, `pack7.py` | Dựng biệt thự từ DAE và thay vào 81 bản |
| 9 | `allz.py`, `fin.py` | Soát MỌI lớp: viền thiếu đường in, tường mất, mảnh lơ lửng |

Cũ, không dùng nữa: `pack.py`, `slice.py` (bản v5).

## Biệt thự 3 tầng (v8, 09.12.2026)
| File | Việc |
|---|---|
| `biet_thu_3tang.py` | Lấy lớp in của biệt thự v7, nhân đôi 20 lớp tầng 2, dựng khối kín (thử thông số đến khi 0 lỗi lưới) |
| `pack_3tang.py` | Thay lưới dùng chung của 81 biệt thự trong 3MF, giữ vị trí và setting |
| `chi_biet_thu.py` | Tách file chỉ còn 81 biệt thự trên một bàn, dịch 307,2 mm về gốc bàn 1 |
| `soat_v8.py` | Soát: liên kế giữ nguyên, lưới sạch, mọi lớp khớp nguồn, không mảnh lơ lửng |

Chạy: `python3 pack_3tang.py <v7.3mf> <v8.3mf>` rồi `python3 soat_v8.py <v7.3mf> <v8.3mf>`. Cần `trimesh manifold3d shapely scipy rtree`.

Cột chống sàn (v9–v12): sửa `COT_GOC` trong `biet_thu_3tang.py` (x0, y0, x1, y1, lớp đầu, lớp cuối; tọa độ từ tâm biệt thự), chạy `pack_3tang.py <v7.3mf> <out.3mf>` rồi `chi_biet_thu.py <out.3mf> <chỉ biệt thự.3mf>`. v12: một cột x −4,13..−3,33; y −4,18..−3,38; lớp 20–35 (tầng dưới), thẳng trục cột tầng trệt. Soát: lát cắt tại z 1,3 / 4,5 / 5,3 / 7,5 phải thấy cột đúng chỗ; `soat_v8.py` báo lớp khác v7 ở các lớp có cột (đúng).

# Việc đã làm

## Sa bàn quy hoạch 1/1000 (đang làm)
- [Phúc] Phần nhà liên kế của đồ án quy hoạch, in trên Bambu A1.
- Mô hình và file: [Đồ án quy hoạch](../Do-an/Quy-hoach/README.md).
- [File] `file_xuất_in_3d_nhi.dae`: 126 căn liên kế (16 dãy) và 80 biệt thự.
- [Phúc, 08.12.2026] Mỗi dãy dính liền thành một miếng; hai dãy quay lưng là hai miếng. Biệt thự in dư 1 (81). Gửi kèm ảnh chụp có đánh số để soát.
- [Claude, 08.12.2026] Đã xuất 2 bàn in 256 × 256 mm đúng 1/1000 (`File_ban_in_1-1000.zip`, gửi trong chat, không lưu vào kho). Chưa slice, chưa in thử.
- [Phúc, 08.12.2026] Bản khối đặc đó **bị nát**, không dùng. Thay bằng `Ban_in_goc_1-1000.3mf`: một bàn gồm 16 miếng liên kế + 81 biệt thự, mặt gốc. Chưa slice.
- Thể tích khối đặc: liên kế 142 cm³, biệt thự 30 cm³ (số thật tốn nhựa tuỳ infill).

| Miếng | Số căn |
|---|---|
| M1, M2, M7–M12, M15, M16 | 8 |
| M3, M4, M13, M14 | 9 |
| M5 (dãy cong) | 7 |
| M6 | 3 |

![Liên kế đánh số](hinh/lien-ke-danh-so.jpg)

![Biệt thự đánh số](hinh/biet-thu-danh-so.jpg)

## Mẫu thêm việc mới
- Tên việc, ngày, ai đặt
- Tỷ lệ, nhựa, thời gian in, số gram
- File nằm ở đâu, lỗi gặp và cách sửa

## 09.12.2026 – Sa bàn 1/1000, bản v5 làm dày trụ
- [Phúc] Gửi `CHUẨN_BỊ_FILE_IN_3D_NHIV1.dae`, yêu cầu xếp lên Bambu, áp dụng hết kinh nghiệm, lưu lên GitHub.
- File: [ban-in](ban-in/) · script: [script](script/README.md) · chưa in.

![Xếp bàn v5](hinh/Ban_xep_v5.png)

![Cắt thử trụ v5](hinh/Cat_thu_v5.png)

## 09.12.2026 – v6, v7 (bản đang dùng)
- v6: khối liên kế dựng lại thành khối kín. v7: thay 81 biệt thự theo `CHUẨN_BỊ_FILE_IN_3D_NHIv3.dae`.
- [Phúc, 01:22] "file chuẩn chỉnh rồi". [Ảnh] Bàn 1: 8 giờ 40 phút, 84,80 g (mô hình 67,18 g, support 17,62 g), Bambu tính tiền 19.927,80. Chưa in.

![Slice v7 bàn 1](hinh/v7_slice_Bambu_ban1.png)

## 09.12.2026 – v8: biệt thự 3 tầng (chờ Phúc duyệt)
- [Phúc, 22:00] Biệt thự in cho Nhi chỉ có 2 tầng, muốn bản 3 tầng để xem review rồi in Bambu.
- File: `ban-in/In3D_NHI_v8_biet_thu_3_tang_1-1000.3mf`; script `script/biet_thu_3tang.py`, `pack_3tang.py`, `soat_v8.py`; ảnh `hinh/v8_so_sanh_2_3_tang.png`, `hinh/v8_mat_cat_2_3_tang.png`.
- [Claude] Cách làm: lấy từng lớp in của biệt thự v7, nhân đôi 20 lớp của tầng 2 (sàn + thân, z 2,6 → 5,8 mm), đặt mái lên trên. Tầng 3 lặp lại tầng 2. Chiều cao 7,55 → 10,75 mm (cao thêm 3,2 mm = 20 lớp 0,16, không lệch lớp in). Thể tích 340,6 → 515,1 mm³ (+51%).
- Giữ nguyên: 16 miếng liên kế (từng đỉnh), vị trí 81 biệt thự trên bàn 2, toàn bộ setting (Arachne, brim ngoài 5 mm, lớp 0,16, infill 3%).
- Đã soát (`soat_v8.py`): lưới 0 cạnh hở, 0 non-manifold, 1 khối liền; 67 lớp khớp lớp nguồn (sai khác lớn nhất 0,024 mm²); không mảnh lơ lửng.
- CHƯA cắt thử bằng Bambu/PrusaSlicer (máy ảo không tải được), CHƯA in. Ảnh xem trước trong file 3MF là bản 2 tầng cũ, Bambu tự làm mới khi cắt.
- Chưa hỏi: tầng 3 có cần khác tầng 2 không (lùi vào, mái riêng); có in tất cả 81 căn 3 tầng hay chỉ một số.
- (22:10) [Phúc] Muốn file chỉ có biệt thự, xếp sẵn trên bàn in: `ban-in/In3D_NHI_v8_chi_biet_thu_3_tang_1-1000.3mf` (script `script/chi_biet_thu.py`). Bỏ 16 miếng liên kế, bàn biệt thự thành bàn duy nhất, dịch 307,2 mm về gốc bàn; giữ nguyên vị trí tương đối và setting. Lưới từng căn giống v8. Khe giữa 2 biệt thự nhỏ nhất 0,62 mm (từ bố trí cũ), brim ngoài 5 mm sẽ nối nhau. Chưa cắt thử, chưa in. Thay cho file v8 có liên kế khi chỉ in biệt thự.

## 09.12.2026 – v9: thêm cột ở góc lan can (không in support)
- [Phúc, 22:25] Khoanh góc ngoài lan can chữ L trên sân thượng, sợ sàn trên chìa ra không có gì đỡ, in vỡ; không dùng support. Yêu cầu thêm cột.
- File: `ban-in/In3D_NHI_v9_chi_biet_thu_3_tang_them_cot_1-1000.3mf` (81 biệt thự, một bàn); ảnh `hinh/v9_cot_goc_lan_can.png`. Cột vuông 0,8 mm tại (x 2,76..3,56; y −4,38..−3,58) tính từ tâm biệt thự, cao từ sàn dưới đến sàn trên (z 3,24–5,80 và 6,44–9,00), ngàm 0,16 mm vào hai sàn. Mã: `COT_GOC` trong `script/biet_thu_3tang.py`.
- [Claude] Chỉ 32 lớp đổi so với v8 (lớp 20–35, 40–55); lưới 0 lỗi; không mảnh lơ lửng; thể tích 515,1 → 517,3 mm³.
- [Claude] Còn lại: sàn tại z 5,8 vẫn chìa xa nhất 4,62 mm cách phần đỡ bên dưới (diện tích chìa 37,1 → 36,0 mm²). Điểm xa nhất ở đầu kia của lan can mặt trước (x −4,56; y −4,76). Một cột ở góc không giải quyết hết; đề xuất thêm cột ở hai đầu lan can. CHƯA cắt thử, chưa in.

## 09.12.2026 – v10: dời cột về góc ngoài cùng của sàn
- [Phúc, 22:30] v9 đặt cột sai chỗ. Chỗ đúng: ngay dưới góc ngoài cùng của sàn (trước-phải), giữa sàn dưới và sàn trên.
- [Claude] `COT_GOC` đổi thành x 3,88..4,68; y −4,89..−4,09 (tính từ tâm), lớp 20–35 và 40–55. Lưới 0 lỗi, kín, 1 khối; thể tích 518,0 mm³. File `ban-in/In3D_NHI_v10_chi_biet_thu_3_tang_cot_goc_san_1-1000.3mf`. v9 là bản đặt sai chỗ. Chưa cắt thử.

## 09.12.2026 – v11: cột nằm trên cột tầng trệt ở góc gần nhất
- [Phúc, 22:36] v10 vẫn sai (đánh dấu X chỗ cột bên phải). Chỗ đúng (khung vàng): góc gần nhất, cột đi lên từ cột tầng trệt, giữa sàn dưới và sàn trên.
- [Claude] Cột tầng trệt góc (−x,−y) ở x −4,08..−3,38; y −4,13..−3,43 (tính từ tâm). `COT_GOC` đổi thành x −4,13..−3,33; y −4,18..−3,38 (0,8 mm), lớp 20–35 và 40–55; bỏ cột bên phải. Lưới 0 lỗi, kín, 1 khối, 517,6 mm³. File `ban-in/In3D_NHI_v11_chi_biet_thu_3_tang_cot_tren_cot_tret_1-1000.3mf`; v9 và v10 đặt sai chỗ. Chưa cắt thử.

## 09.12.2026 – v12: chỉ giữ cột tầng dưới
- [Phúc, 22:38] Cột chỉ cần ở tầng dưới (từ cột tầng trệt lên sàn tầng 2); cột ở sân thượng tầng trên bỏ (gạch X).
- [Claude] `COT_GOC` còn một cột (lớp 20–35), x −4,13..−3,33; y −4,18..−3,38. Lưới 0 lỗi, kín, 1 khối, 516,3 mm³. File `ban-in/In3D_NHI_v12_chi_biet_thu_3_tang_cot_tang_2_1-1000.3mf`; v9–v11 là bản cũ. Chưa cắt thử.

- 2026-12-10 (đồ án quy hoạch Nhi): bình khối chung cư để chuẩn bị in 3D. File .rb dựng đúng toạ độ thật + luật bậc thang: Do-an/Quy-hoach/file-rb/Binh_khoi_Nhi_vi_tri_that.rb; trang kéo tầng: Do-an/Quy-hoach/artifact-keo-tang/. Mới là bình khối đặc để chốt cao thấp, CHƯA phải file in; khi chốt tầng mới làm lưới kín và đọc LOI-KHONG-DUOC-LAP-LAI.md.

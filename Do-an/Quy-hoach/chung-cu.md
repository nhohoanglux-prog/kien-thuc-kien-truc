# Chung cư

## Đã chốt
- [Phúc] **Tầng trệt cao 4 m, các tầng khác cao 3,3 m.**
- [Phúc] Hai nét trên mặt bằng: nét ngoài là ban công, nét trong là tường.
- [Phúc] Mặt đứng: cửa kính ban công và cửa sổ.

## Chưa tính
- [Phúc] Số tầng và số dân: tính sau, cùng Claude.
- [Claude] Mặt đứng tầng trệt (chưa được chọn): tạm tính vách kính lớn kiểu shop hoặc sảnh, không lan can.

## Số đo một đơn nguyên [File]
- Khối cong khoảng 29 × 29 m, lõi thang ở giữa; ban công rộng khoảng 1,4 m.
- Diện tích trong nét ngoài (gồm ban công): khoảng 420 m². Trong nét tường: khoảng 305 m² (gồm lõi và tường, chưa trừ). Dùng làm đầu vào khi tính dân số.
- Khu Phúc chụp có **21 đơn nguyên** (12 cái lật gương). Cả file còn nhiều block cùng mẫu ở chỗ khác.

## Module đã dựng: `file-rb/Tang_chung_cu.rb`
- Tạo nhóm `CC - Tang 1` (21 đơn nguyên) và `CC - Mai`.
- [Claude] Sàn dày 20 cm; tường 20 cm; lan can kính; hai đầu giáp đơn nguyên bên cạnh là tường đặc; kích thước cửa, màu, tường chắn mái tự chọn.
- **Còn thiếu: tầng trệt 4 m.** Bản này mọi tầng là 3,3 m, đừng nhân tầng làm bản cuối.
- Mới mô phỏng, chưa chạy trên SketchUp thật.

![module](hinh/chung-cu-module.png)
![toàn khu](hinh/chung-cu-toan-khu.png)


## Phương án NHI: bình khối chung cư (10.12.2026)
Nhãn: [Phúc] = Phúc nói; [File] = đo từ `Cơ_cấu_link_revit_new.dwg` (của Nhi); [Claude] = suy luận. File DAE gốc (hai file đầu) là của Nho, không dùng cho Nhi.
- [Phúc] Ranh tính dân theo đề **26,47 ha** (CAD đo 26,79 ha). 13.12.2026 Phúc xác nhận lại: 26,47 ha là số đúng của đề. 1 đơn nguyên = 4 hộ/tầng; 1 ellipse = 8 hộ/tầng (5 ellipse = 40 hộ/tầng); 4 người/hộ.
- [Phúc] Ellipse công trình là vòng trong (35,9 × 26,7 m, ≈ 753 m²); vòng ngoài 44,6 × 33,2 m chỉ là lối đi, hành lang, ban công.
- [File] 32 đơn nguyên (lô phải 21 gồm 6 cung 4+4+3+4+2+4; lô trái 11 gồm 3 cung 5+3+3) + 5 ellipse (cụm 3 và cụm 2). Đơn nguyên ≈ 23,0 × 29,3 m, ≈ 418–438 m² theo nét ngoài.
- [Claude, tính] Dân: 264.700 ÷ 28 = 9.453,6 → 9.454; LK 126 + BT 80 = 824 dân; chung cư ≥ 8.630 dân = 2.158 hộ = 540 tầng-đơn nguyên. Phương trình: 4 × Σ tầng ở (32 đơn nguyên) + 8 × Σ tầng ở (5 ellipse) ≥ 2.158 hộ.
- [Claude] Bảng 480 m²/sàn (đơn nguyên) và 960 m²/sàn (ellipse) của Nhi là số yêu cầu, đo thật nhỏ hơn (≈ 8–13% và ≈ 22%); số hộ không đổi nhưng mỗi hộ nhỏ hơn 100 m².
- [Claude] Phân tầng thử (chưa duyệt): ellipse 22 tầng ở; cung xa vườn, về phía biển cao 14; trung gian 11; gần vườn 8. Tổng 2.180 hộ. Chỉ để xem cao thấp.
- [Phúc] Gờ tầng nhô 500 mm; làm solid trước để xem cao thấp, chốt rồi mới làm bản thật. Mái: có sân thượng và khối máy kỹ thuật (Claude đặt hộp 8×9 m, chưa có nguồn).
- [File] Bố cục thật của các khối KHÔNG nằm trong DWG này (chỉ có các bản thử rời). Cần Phúc xuất nét mặt bằng cung + ellipse từ SketchUp để đặt đúng. Script: `file-rb/Binh_khoi_chung_cu_Nhi.rb` (chọn đơn nguyên, nhập số tầng).

### Vị trí thật trong mô hình của Nhi (10.12.2026, đọc từ CHUẨN_BỊ_FILE_IN_3D_NHI.dae) [File]
- Hệ toạ độ mô hình, mét, nền z = 0. Lô phải A (6 cung, 21 đơn nguyên) quanh x 3250–3460, y 1150–1400; lô trái B (3 cung, 11 đơn nguyên) quanh x 3660–3860, y 930–1035; 5 ellipse 35,9 × 26,7 m tâm (3446;1073), (3469;1026), (3518;999), (3598;991), (3555;959).
- Mỗi đơn nguyên 438 m² (nét ngoài), khớp số đo từ DWG. Các nét nằm trong khối DWG nhập `Cơ_cấu_link_revit_new.dwg_1`, từng đơn nguyên là instance `@sega_2`.
- Script `file-rb/Binh_khoi_Nhi_vi_tri_that.rb` đặt khối đúng toạ độ này (tên cung A1–A6, B1–B3 do Claude gom theo khoảng cách). Tầng mặc định là phương án thử của Claude, chưa duyệt.

### Luật bình khối rút từ phương án Nho (10.12.2026)
- [File] .dae của Nho (dựng_su_final_cho_quy_hoạch.dae, chuyên gia tự đo): mái chung cư ở đúng 5 cao độ 42 / 52,5 / 63 / 73,5 / 84 m, cách đều 10,5 m (= 3 tầng × 3,5 m, SUY LUẬN). Cao nhất ở rìa, hạ dần vào trong.
- [Phúc] ngay biên cao nhất, mỗi đơn nguyên hoặc cặp 2 đơn nguyên ngang nhau thì cụm kế giảm 3 tầng; ellipse giữa cao nhất, đối xứng; tạo hình là chính, rồi cân dân số.
- [Claude] Áp cho Nhi: tầng = max(5, 16 − 3·bậc), bậc rộng 50 m theo hướng ra ngoài (lô A hướng mũi tên Phúc vẽ, lô B +X: chưa xác nhận); ellipse 24/21/18 theo X. Tổng 2.280 hộ ≥ 2.158. Chưa rõ: Nho dùng 3,5 m hay 3,3 m/tầng.

### Quy ước làm việc với Phúc về bình khối (10.12.2026)
- [Phúc] Việc bình khối quy hoạch/in 3D: LƯU vào kho này (quy hoạch, In-3D, CLAUDE.md), không để rời trong chat. File .rb, trang artifact, luật, số liệu đều có chỗ riêng.
- [Phúc] Hình diagram/artifact phải đúng HƯỚNG NHÌN của ảnh SketchUp mình gửi (lô B trái, lô A phải, ellipse phía sau); nhãn chữ không được che số.
- [Phúc] Tạo hình trước (cao thấp, bậc 3 tầng, biên cao nhất, ellipse giữa cao nhất đối xứng), rồi cân số hộ >= 2.158. Cung nào ở biên theo mũi tên vẽ trên ảnh (suy luận: A4/A6 góc ngoài).

- [Phúc 10.12.2026] A2, A6, B3 đang cùng một độ cao, phải chia nhỏ bậc hơn -> [Claude] thêm bậc dọc theo cung (3 tầng/đơn nguyên, tính từ đầu ngoài nhất của cung); gốc từng cung vẫn theo bậc 3 tầng/100 m. Số cụ thể là mặc định thử, Phúc kéo chỉnh trong trang.

- [Phúc 10.12.2026] Tổng hộ phải LUÔN cố định khi kéo: kéo một khối lên thì các khối khác bị ảnh hưởng theo. [Claude] làm công tắc "Khóa tổng hộ" trong trang kéo tầng: chọn khối cao nhất của phần còn lại để hạ (mỗi tầng = 4 hộ, ellipse 8), cách chọn khối bị hạ là quy ước tạm của Claude, chưa hỏi Phúc.

- [Phúc 10.12.2026, ảnh khoanh 4 màu trên mô hình của Nho] [Claude] đọc luật: 4 mức cao (đỏ>vàng>cam>xanh), mỗi mức hơn kém 3 tầng; mỗi vòng màu là cụm 1–2 đơn nguyên cùng cao; cùng mức xuất hiện ở nhiều chỗ tách rời (mức theo khoảng cách tới biên, không theo cung). Áp: bậc theo cụm 2 đơn nguyên trong cung. Chưa đối chiếu được từng vòng màu với vị trí thật trong .dae của Nho (cần thêm dữ liệu).

- [Phúc 10.12.2026, ảnh 2 mũi tên đỏ trên mặt bằng lô B] lô B hạ thấp dần về phía góc dưới-phải của mặt bằng (theo hướng nhìn mặc định). [Claude] quy ra toạ độ mô hình: hạ về +Y, cao nhất ở -Y (B1 cao nhất, B2 thấp nhất). Suy luận từ hướng nhìn az -145 của trang, cần Phúc kiểm.

- [Phúc 10.12.2026 01:37] B1, B2 phải xoay NGƯỢC lại và theo đúng nguyên tắc cụm như lô A. [Claude] đảo hướng lô B từ -Y sang +Y (B2 cao, B1 hạ); đây là cách hiểu của Claude, hướng B đã đổi 2 lần trong đêm nên cần Phúc chốt hẳn bằng một ảnh chụp mặt bằng ghi mức cao thấp.

- [Phúc 10.12.2026 01:39] SỐ TẦNG CHỐT cho lô B: B1 = 15,15,12; B2 = 12,12,9; B3 = 15,15,12,12,9; thấp tầng phải nhìn ra biển nhiều hơn. [Claude] đặt hướng lô B = -Y để ra đúng các số này (đọc từ đầu -Y); trong trang có ô tick đảo chiều từng cung nếu thứ tự đọc ngược. Hướng đã đổi 3 lần, nay có số cụ thể từ Phúc nên coi là chốt.

- [Phúc 10.12.2026 01:47] SỐ TẦNG CHỐT (dán từ trang kéo tầng, thứ tự trái sang phải theo X trong từng cung): A1 10,10,10,10; A2 10,10,10,10; A3 12,12,9,9; A4 15,15,12; A5 12,12; A6 12,15,15,12; B1 15,15,12; B2 15,12,9; B3 9,15,12,15,12; ellipse 14,18,24,18,14. [Claude] cộng lại = 2.236 hộ (8.944 dân), >= 2.158; trang ghi 2.224, lệch 12 hộ chưa rõ nguyên nhân (nghi B2 sửa sau khi sao chép). File-rb/Binh_khoi_Nhi_vi_tri_that.rb dựng đúng các số này khi chọn Có. Khối >= 13 tầng ở (ellipse 14/18/24, A4, B1, B2, A6, B3 có 15) phải kiểm cạnh dài >=25 m, hồi >=15 m, SDĐ <=13.

- [Phúc 10.12.2026 01:52] Cập nhật số chốt: A1 10,10,7,7; A2 10,10,10,7 (các cung khác giữ như 01:47). [Claude] cộng tay: 374 tầng-đơn nguyên x 4 = 1.496 hộ + ellipse 88 tầng x 8 = 704 hộ = 2.200 hộ, 8.800 dân chung cư + 824 dân LK/BT = 9.624 dân so với ngưỡng 9.454 (đạt, dư 170 người = 42 hộ chung cư). Trang kéo tầng ghi 2.224, lệch 24 hộ, chưa tìm ra nguyên nhân.

- [Phúc 10.12.2026 01:53] Ảnh vòng xanh quanh ellipse = hành lang/vành nối các ellipse (cụm 3 trái + cụm 2 phải), phải có trong file .rb. [Claude] làm: sàn dày 0,5 m ở từng tầng tới tầng của ellipse thấp nhất trong cụm, vòng ngoài suy luận từ ảnh (lân cận 7 m, đóng 9 m; 5.096 m2 và 3.344 m2). Chưa biết hành lang thật có sàn ở MỌI tầng hay chỉ tầng trệt: cần Phúc xác nhận. [Claude] số hộ với số chốt 01:52: 2.200 hộ, dư 42 hộ so với 2.158 (tương đương 5 tầng ellipse, mỗi tầng 8 hộ).


## Mặt bằng mới của Nhi (10.12.2026 11:44) - file CHUẨN_BỊ_FILE_IN_3D_NHIasasasdsad.dae
- [File] CAD mới: lô 1 = 21 đơn nguyên; lô 2 = 9 đơn nguyên cung + 3 ellipse (853 m2, thay 5 ellipse cũ); lô 3 = 11 đơn nguyên. Tổng 41 đơn nguyên + 3 ellipse. Chưa có bình khối chung cư trong file (chỉ nét CAD).
- [Phúc] Số hồng Nhi ghi trên mặt bằng = TẦNG MAX cho cụm đó; chung cư dựng lại toàn bộ từ CAD mới; xuất file .rb.
- [Claude, SUY LUẬN] Đọc số hồng từ ảnh (nhiều số khó đọc, cột "tầng max" trong DON_NGUYEN cần Phúc soát; ảnh đối chiếu KiemTra_tang_max_mat_bang_moi.png). Lô 3: "max 10 tầng" gán cho nửa trên, "max 14" nửa dưới. Ellipse 18/28/21 (số "21" có thể là 27).
- [Claude] Tầng dựng = max(5, tầng max - 3 x số bậc 60 m từ khối ngoài nhất của lô; hướng ra ngoài lô1 = (-1,1)/căn2, lô2-3 = -Y). Kết quả 2.332 hộ (đơn nguyên x4 + ellipse x8) >= 2.158, dư 174. Nếu cộng toàn bộ tầng max: 2.820 hộ.
- [Claude] LK 126 + BT 80 giữ nguyên (chưa đếm lại trong file mới).

- [Phúc 10.12.2026 12:01] Bản chất: tạo 1 đơn nguyên chuẩn rồi duplicate, xoay, thêm tầng; không dựng từng vòng CAD. Khe hẹp cắt mất một khúc mặt bằng là sai; cục dư ở góc phải cắt.
- [Claude] v2: 3 khuôn (420 m2, đầu cung 305, 280), IoU khớp CAD 0,95-1,0; lấp khe; bỏ L2-43 (tam giác thừa chồng lên L2-14, L2-47). Còn 40 đơn nguyên, 2.284 hộ (dư 126 so với 2.158). Tam giác nét CAD ở đầu cung (Phúc khoanh) là nét 2D có sẵn trong CAD, file .rb không đụng.

- [Phúc 10.12.2026 12:37] Giới hạn tầng của Nhi (vd 15) TÍNH CẢ TẦNG TRỆT: trệt + 14 tầng ở. v3: tầng ở = max(5, số ghi - 1 - 3 x số bậc 70 m); ellipse 17/27/20 tầng ở; tổng 2.244 hộ (dư 86). Bậc 60 m chỉ ra 2.112 (thiếu) nên [Claude] nới lên 70 m.

- [Phúc 10.12.2026 12:40] Muốn đánh dấu tầng 5, 10, 15... bằng màu đỏ để dễ đếm. [Claude] v4: gờ sàn đỏ (nhô 0,9 m, dày 0,9 m) ở các tầng đó; tầng đếm cả trệt (trệt = tầng 1).

- [Phúc 10.12.2026 12:49] Muốn hoán đổi 2 đơn nguyên mà vẫn đúng hướng, góc, mặt bằng (không phải xoá rồi xoay lại). [Claude, HIỂU] v5: mọi đơn nguyên là copy của cùng khuôn nên hoán đổi = đổi số tầng; chọn đúng 2 khối rồi chạy file. Khối dựng bằng bản cũ chưa có dữ liệu, phải dựng lại 1 lần.

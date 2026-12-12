# ⛔ IN 3D: LỖI KHÔNG ĐƯỢC LẶP LẠI

⛔🔴 **LUẬT ĐỎ (Phúc, 13.12.2026):** mặc định Phúc đã chạy file mới nhất AI giao (trừ khi Phúc nói chưa); cái Phúc không nhắc = đã OK, không đụng, không dựng lại; bản sau chỉ làm đúng cái được nhắc (.rb là file vá). Đủ 7 điều: `He-thong/quy-tac/luat-do-chi-sua-cai-duoc-nhac.md`.

> **[Phúc, 08.12.2026]** "Những cái lỗi sai này mình không bao giờ muốn gặp lại." Sửa một lần rất mất thời gian.
> **Claude: đọc hết file này TRƯỚC khi đụng vào bất kỳ file in nào.**

## Tóm tắt phải nhớ (cập nhật 09.12.2026, thay "5 điều cấm" cũ)

Bản đang đúng: `ban-in/In3D_NHI_v12_chi_biet_thu_3_tang_cot_tang_2_1-1000.3mf` (81 biệt thự 3 tầng, một bàn, cột tầng dưới; chưa cắt thử, chưa in). Bản liên kế + biệt thự 2 tầng đã duyệt: `v7_biet_thu_moi` ([Phúc] duyệt 09.12 01:22). Cách làm: [quy-trinh.md](quy-trinh.md).

| # | CẤM | Đã xảy ra gì | Làm thay thế |
|---|---|---|---|
| 1 | Không voxel rồi giản lược lưới | Mái, cột, lan can nát | Dựng khối kín theo lớp in (`script/solid.py`), hình khớp mô hình |
| 2 | Không bấm, không bảo Phúc bấm Fix/Repair | Mất tầng trệt, thủng cửa, văng phần mềm | Tự sửa lưới bên Claude rồi giao file sạch |
| 3 | Không giao mặt SketchUp thô | Mất tường, đặc ngẫu nhiên ở tầng trên | Lưới 0 cạnh hở, 0 non-manifold |
| 4 | Không soát một vài lớp rồi giao | v5 lỗi, Phúc phát hiện | Soát MỌI lớp, mọi loại khối |
| 5 | Không giữ lại miếng cũ mà không đối chiếu | Biệt thự cũ (lam 0,1 mm) qua v4–v6 | So mọi khối với DAE mới nhất |
| 6 | Không nói "in được" khi chưa cắt thử | Gợi ý sai | Ghi rõ "chưa thử" |
| 7 | Không gửi nhiều file trùng nội dung | Phúc không biết mở file nào | MỘT file 3MF |
| 8 | Không đoán yêu cầu mơ hồ | Làm sai file .rb "RP" | Hỏi: mô hình còn hình cũ không |
| 9 | Không đoán chỗ Phúc khoanh/gạch X trên ảnh | Cột đặt sai 3 lần (v9 đầu lan can, v10 góc sàn bên phải, v11 thừa cột tầng trên) | Xem mục "Khoanh trên ảnh" bên dưới |

## Bảng kiểm trước khi giao
- [ ] Đúng tỷ lệ, đúng số lượng, đúng cách ghép.
- [ ] Khớp DAE mới nhất ở mọi loại khối.
- [ ] Lưới sạch; soát mọi lớp; không mảnh lơ lửng; mọi miếng chạm bàn.
- [ ] Nói rõ chỗ khác mô hình (làm dày, nở cột) và chỗ chưa thử.
- [ ] Phúc khoanh/gạch X chỗ nào: đã dựng ảnh cùng góc nhìn, đánh dấu chỗ định sửa, đối chiếu từng khung vàng/dấu X.

---
Phần dưới là nhật ký theo thời gian; mục cũ có thể đã được thay bằng mục mới hơn.

## Tường mỏng biến mất khi cắt lớp (08.12.2026)
- [Phúc] Mở Prepare thấy có tường, sang Preview thì mất. Đo được **0,368 mm**, mỏng hơn đầu phun 0,4.
- [Claude, cắt thử dãy M03 bằng PrusaSlicer] Wall generator **Classic** bỏ tường mỏng, **Arachne** in liền. **[Phúc, 08.12.2026 23:41] Đã thử trên Bambu Studio: đổi Arachne thì tường hiện đủ.** Chưa in thật.
- Cách làm: file in sa bàn để **Quality > Wall generator = Arachne**. Arachne **không** cứu được cột biệt thự khoảng 0,3 mm.
- Trước khi giao file: so lớp cắt Classic và Arachne ở các tầng trên.

## Kích thước tối thiểu khi vẽ trong SketchUp để in 1/1000 (09.12.2026)
Đầu phun 0,4 mm, Arachne. Cột "ngoài thật" = số vẽ trong SketchUp (1 mm in = 1 m thật).

| Chi tiết | Nên vẽ tối thiểu: trên bản in / ngoài thật |
|---|---|
| Tường, vách, lan can | 0,45 mm / 0,45 m |
| Cột, trụ đứng riêng | 0,8 mm / 0,8 m |
| Gờ nhô, rãnh lõm muốn nhìn thấy | 0,4 mm / 0,4 m |
| Hai khối: dính liền thì chồng lên nhau; muốn tách thì cách | 0,5 mm / 0,5 m |

- [Cắt thử PrusaSlicer] Tường từ 0,2 mm và cột từ 0,3 mm còn ra sợi; mỏng hơn thì mất. Các số trong bảng là mức khuyên của Claude để chắc tay, chưa in thật.
- Phúc quyết 09.12: sửa tường mỏng **ngay trong SketchUp**, không trông vào sửa lưới trong Bambu.

## File .dae bị cụt (09.12.2026)
- File 11,9 MB thiếu phần định nghĩa component; xuất lại đủ là 19,6 MB. Đọc file mới: **kiểm dòng cuối có `</COLLADA>`** trước khi làm.
- Cụm quạt (7 căn cong + 3 căn trong): đã dựng `Khoi_cong_va_3can_1-1000.3mf`. Trụ mặt tiền trong file này **vẫn mảnh** (nửa trụ khoảng 0,4 mm, cổ nối 0,08 mm), giống bản cũ.

## Khi Phúc gửi file đã chỉnh
- So với bản gốc trước khi làm tiếp, đừng tin là còn đủ.
- Giữ nguyên profile, vị trí và những gì Phúc đã chỉnh; xuất bản mới tên khác, không đè bản cũ.

## Việc khác
- Tìm kho GitHub: xếp theo **số sao**, ghi rõ số sao.

## Còn treo (ghi ngày 08.12, phần lớn đã giải quyết ở v5–v7)
- Cột biệt thự khoảng 0,3 mm gần như không in ra. Chờ Phúc quyết có làm to lên khoảng 0,8 mm không.
- Bản mới nhất: `in_3D_NHI_v4_tra_luoi_goc.3mf` (file Phúc gửi 23:52, giữ setting và vị trí, trả lưới gốc; miếng 8 căn dùng dãy M01). Chưa mở trên Bambu, chưa in.
- [Phúc] chọn in liền kề bằng cách nhân bản: 3 miếng M03 9 căn, 10 miếng 8 căn, M04, M05, M06 = đủ 126 căn.
- Trụ mặt tiền (mỗi nửa rộng khoảng 0,4 mm, cổ nối khoảng 0,1 mm) in thiếu. Chờ Phúc đồng ý làm dày.
- Dãy M03: căn cuối tách 8 căn kia một khe khoảng 0,6 mm ngay trong file gốc. Chờ Phúc quyết có nối không.
- 08.12 23:45: file Phúc đang mở (đã bấm Fix) mất vách ở góc cuối M03, bản gốc vẫn đủ.

## Làm dày trụ mặt tiền, khối cong 7 căn + khối 3 căn (09.12.2026)
- [Phúc] chọn: tự làm dày trụ bằng file .rb chạy trong SketchUp.
- [Claude] File: Do-an/Quy-hoach/file-rb/Lam_day_tru_in3D.rb. Thêm 20 khối đỏ (nhóm In3D_tru_lam_day), không sửa hình cũ. Mới thử trên mô phỏng, CHƯA chạy trên SketchUp thật.
- [Claude] Khi dựng file in: để khối làm dày thành PART RIÊNG rồi cắt thử. Gộp chung một lưới thì chỗ chồng nhau bị hở (suy luận: do mặt lật trong mô hình).
- (09.12, 00:23) HIỂU SAI: Phúc đã xóa hai khối và cần file .rb DỰNG LẠI chúng, Claude lại làm file chỉ làm dày trụ có sẵn. Bài học: "gửi file RP trước" mà không rõ thì hỏi "mô hình còn hai khối đó không?".
- [Claude] Dùng file-rb/Dung_cum_quat_in3D.rb (dựng 10 căn từ DAE 00:12 + 20 trụ dày). Lam_day_tru_in3D.rb chỉ dùng khi mô hình còn cụm cũ. Chưa chạy trên SketchUp thật.

## Bản v5 (09.12.2026, 00:30) – bản mới nhất
- File: `ban-in/In3D_NHI_v5_tru_day_1-1000.3mf`. Giữ vị trí và setting của Phúc (Arachne, không support, brim ngoài). Bàn 1: 16 miếng = 126 căn; bàn 2: 81 biệt thự.
- Thêm 252 khối trụ (2 trụ × 126 căn) thành part `Tru_lam_day` trong từng miếng. Hình cũ giữ nguyên.
- [Claude] Đã cắt thử PrusaSlicer (khối trụ cắt riêng rồi chồng lên). CHƯA mở trên Bambu Studio, CHƯA in.
- Nhớ: lỗi trụ mảnh có ở MỌI dãy, không chỉ cụm quạt. Phúc sửa một chỗ thì soát cả 126 căn.
- Nhớ: file .dae 09.12 có thêm một bộ dãy nhà thứ hai gần gốc toạ độ (x 470–710); 126 căn đúng là các nhóm trên khu đất (group_75–84 + cụm quạt).

## ⛔ Mất tường / đặc ngẫu nhiên ở tầng trên, bấm Repair thì văng (09.12.2026, 00:44–00:49)
- [Phúc] Bản v5: Bambu báo lỗi lưới, nhiều ô tầng trên thủng/lỗi tường; thử Repair khối 8 căn thì phần mềm văng.
- [Claude] Nguyên nhân: hình SketchUp không phải khối kín (nhóm hở, mặt lật, mặt trùng). Máy cắt lát đoán sai trong/ngoài. Lỗi của Claude: chỉ cắt thử MỘT lớp (6 mm) rồi giao.
- BẮT BUỘC từ nay: (1) lưới đem giao phải 0 cạnh hở, 0 cạnh non-manifold; (2) cắt thử và soát MỌI lớp; (3) không bảo Phúc bấm Repair.

## Bản v6 khối kín (09.12.2026) – bản mới nhất, thay v5
- File `ban-in/In3D_NHI_v6_khoi_kin_1-1000.3mf`; giữ vị trí, setting của v4/v5. Ảnh so sánh `hinh/So_sanh_v6.png`.
- [Claude] Cách làm: cắt từng nhóm SketchUp theo từng lớp in (0,2 rồi 0,16), khép đầu hở, gộp, dựng lại thành khối kín (`script/solid.py`, `fix.py`). Hốc kín bên trong lấp đặc; chỗ mỏng hơn 0,42 mm làm dày; cột đứng riêng quá nhỏ nở ra khoảng 0,8 mm.
- [Claude] Đã kiểm: 97 miếng không lỗi lưới; 5 loại khối liên kế đủ 101 lớp, đường viền thiếu đường in dưới 0,1% (PrusaSlicer); không mảnh lơ lửng. Biệt thự giữ nguyên (lưới đã kín).
- Giới hạn: mặt sân phẳng không bề dày không in được (v5 cũng vậy). Cao độ bám lớp 0,16 mm, đừng đổi lớp in lớn hơn. CHƯA mở trên Bambu Studio, CHƯA in.

## Bản v7 (09.12.2026, 01:15) – bản mới nhất, thay v6
- [Phúc] Tường (dãy lam) biệt thự mỏng dưới 0,45 mm, đã kéo dày trong file DAE mới; chỉ thay biệt thự, liên kế giữ v6.
- [Claude] File `ban-in/In3D_NHI_v7_biet_thu_moi_1-1000.3mf`; script `script/biet_thu.py`, `script/pack7.py`. 81 biệt thự dựng lại từ DAE mới (khối kín), cột nhỏ nở ra khoảng 0,7 mm. 0 lỗi lưới, soát đủ lớp (PrusaSlicer). CHƯA mở trên Bambu, CHƯA in.
- LỖI của Claude: biệt thự trong v4–v6 là bản CŨ (dãy lam chỉ dày 0,1 mm, cột hẹp hơn mô hình) vì chỉ "giữ nguyên" miếng cũ mà không đối chiếu với DAE mới nhất. Từ nay: mỗi lần nhận DAE, so MỌI loại khối đem in với DAE, kể cả khối "đã ổn".

## Sau khi Phúc duyệt v7 (09.12.2026, 01:22)
- Còn treo: ảnh slice đang bật support (17,62 g), trái với ý "không support" 08.12, chờ Phúc xác nhận.
- Chưa in thật. In thử một miếng trước; in xong ghi kết quả vào `viec-da-lam.md`.
- Căn cuối dãy M03 cách khe khoảng 0,6 mm trong mô hình: chưa hỏi lại được.

## Thêm tầng cho biệt thự bằng cách nhân đôi lớp (09.12.2026)
- Chiều cao thêm phải là **bội của 0,16 mm** (tầng 3,2 mm = 20 lớp), cắt tại ranh lớp: tránh lệch lớp in.
- Lưới dựng từ các lớp mà để lệch micromet giữa lớp sẽ sinh cạnh non-manifold giả khi gộp đỉnh 1e-5. Cách chữa: làm tròn tọa độ mỗi lớp về lưới 0,001 mm (`snap` trong `script/biet_thu_3tang.py`) trước khi đùn.
- `manifold3d` bản mới không còn `FillRule`; dùng `CrossSection(contours)` (vòng trong ngược chiều nên vẫn đúng).
- Khi thay lưới trong 3MF: các biệt thự dùng chung một file lưới, tâm ở gốc toạ độ; giữ nguyên cao độ đáy trong tọa độ cục bộ, đừng căn lại tâm kẻo chìm vào bàn.

- (09.12.2026) Phúc khoanh chỗ cần cột mà mình đặt sai (đầu lan can thay vì dưới góc ngoài cùng của sàn). Lần sau: khi Phúc khoanh trên ảnh, dựng ảnh đối chiếu cùng góc nhìn với ảnh của Phúc và đánh dấu chỗ định đặt, hỏi xác nhận trước khi giao file.

- (09.12.2026) Cột đặt sai chỗ lần 2 (v10). "Cột ở đây" nghĩa là cột đi lên từ cột tầng trệt ngay bên dưới chỗ khoanh: tìm cột tầng trệt gần chỗ khoanh nhất, đặt cột thẳng trục với nó. Trước khi giao: dựng ảnh cùng góc nhìn với ảnh của Phúc (ở đây là góc gần nhất, −x/−y) và đối chiếu khung khoanh.

## Khoanh trên ảnh (09.12.2026, cột biệt thự 3 tầng, v9 → v12)
Phúc không in support nên sàn chìa ra dễ vỡ; Phúc khoanh chỗ cần cột. Mình sai ba lần liền (mỗi lần Phúc phải nói lại):
1. **v9:** đặt cột ở đầu lan can chữ L. Sai: Phúc khoanh dưới góc ngoài cùng của sàn. Nguyên nhân: tự hiểu "góc" theo hình học đã phân tích, không đối chiếu ảnh.
2. **v10:** đặt ở góc sàn bên phải (+x, −y). Sai: Phúc khoanh góc GẦN NHẤT (−x, −y) và nói rõ cột đi lên từ cột tầng trệt. Nguyên nhân: không dựng ảnh cùng góc nhìn với ảnh của Phúc nên nhầm góc trái/phải.
3. **v11:** có cột ở cả hai sân thượng. Sai: Phúc chỉ cần cột tầng dưới, sân thượng trên bỏ (gạch X). Nguyên nhân: tự nhân đôi theo "giống nhau" mà không hỏi.
**Cách đúng:**
- "Cột ở đây" = cột nối từ cột tầng trệt ngay bên dưới chỗ khoanh lên sàn phía trên; lấy tọa độ cột tầng trệt từ lát cắt (z ≈ 1,3) và đặt thẳng trục.
- Dựng ảnh đối chiếu cùng hướng nhìn với ảnh của Phúc (tựa Bambu: góc gần nhất −x/−y ứng với azim −150 trong script vẽ), đánh dấu bằng màu đỏ chỗ định sửa.
- Phúc không chỉ ra tầng nào thì chỉ làm đúng tầng được khoanh, không tự nhân ra tầng khác; nếu muốn nhân, hỏi.
- Cột tối thiểu 0,8 mm vuông, ngàm 0,16 mm vào hai sàn (`COT_GOC` trong `script/biet_thu_3tang.py`: x0, y0, x1, y1, lớp đầu, lớp cuối; tọa độ tính từ tâm biệt thự).
- Còn rủi ro: các góc sàn khác vẫn chìa ra; chưa cắt thử. Hỏi Phúc trước khi thêm cột.

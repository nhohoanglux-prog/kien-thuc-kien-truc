# Hệ khung gỗ chuẩn của Nho (khung chống tấm ván) và tool KhungGan

![Hệ khung chuẩn: 3 khung chữ A, 3 thanh dọc dài, thanh sàn đặt bao cát](anh/khung-chuan.png)
*Ảnh: bản xem trước trong file .skp Nho gửi 19.12.2026 (3 khung, 3 thanh ngang dài, thanh sàn dưới chân).*

## Nguồn (đọc kỹ để biết cái nào chắc, cái nào suy luận)
- [File] `hệ khung chuẩn.skp` (SketchUp 21): là file zip; chỉ đọc được ảnh xem trước, vật liệu, kiểu hiển thị. Hình học nằm trong `model.dat` (nhị phân) **chưa giải mã**.
- [File] bản liệt kê `.txt` (cây group/component, kích thước, vị trí) + ảnh chụp màn hình của Nho. Số đo dưới đây lấy từ bản liệt kê, làm tròn.
- Ảnh chụp có thêm cảnh nền (tường, thanh tròn) không có trong bản liệt kê: không dùng làm số liệu.

## Cấu tạo hệ khung chuẩn [File]
Trục: X = chiều sâu (chân chống ra), Y = dọc theo tường, Z = lên. Cả hệ 2,38 x 3,93 x 4,19 m, một vật liệu "Go khung" (#deb887), 396 tam giác.

| Thành phần | Số lượng | Kích thước (X x Y x Z, m) / vị trí |
|---|---|---|
| Khung phẳng (1 Component dùng 3 lần) | 3, cách nhau ~1,87 m dọc Y (y = 0,06; 1,92; 3,79) | 2,38 x 0,09 x 4,19 |
| Thanh đáy, thanh giằng, thanh giằng trên | mỗi khung 2 thanh kép mỏng (dày 0,02 x rộng 0,10) | đáy dài 2,38 ở z = 0,09; giằng dài 1,40 ở z = 1,52; giằng trên dài 0,57 ở z = 2,95 |
| Chống xiên ngắn (Component, có thành phần con) | 1 / khung | 0,88 x 0,05 x 1,77 ở x = 0,28 |
| Thanh xiên dài | 1 / khung | 2,14 x 0,05 x 3,60 |
| Thanh đứng | 1 / khung | 0,10 x 0,05 x 4,10, x = 0, từ z = 0,09 |
| Thanh ngang dài dọc tường (Component) | 3 | 0,05 x 3,88 x 0,15 (tiết diện 50 x 150, đặt đứng cạnh), ba độ cao khác nhau, một cái ở z ~ 1,62 |
| Thanh sàn đặt bao cát | 1 | 0,15 x 3,92 x 0,05 ở x = 2,17, z = 0,19 (nằm TRÊN thanh đáy) |
| Ván chắn thấp | 2 | 0,05 x 2,00 x 1,42 (x = 0,10, z = 0,09) và 0,05 x 2,04 x 1,44 |

## So bản dựng đầu của Claude (ảnh ref cột gỗ chống tấm ván, 19.12.2026) với hệ chuẩn
Cột "Sai/thiếu" là SUY LUẬN của Claude khi so hai bản; ảnh ref và hệ chuẩn có thể là hai vật khác cỡ, nên có chỗ là "khác quy ước" chứ chưa chắc "sai theo ref".

| Điểm | Bản của Claude | Hệ chuẩn của Nho | Đánh giá |
|---|---|---|---|
| Cách đóng gói | 43 group rời, không có Component | 1 khung = 1 Component, copy 3 lần | **Thiếu**: không sửa hàng loạt được |
| Số khung, cỡ | 5 tam giác, cao 2,5 m, sâu 1,07 m, cách 0,60 m | 3 khung, cao 4,19 m, sâu 2,38 m, cách 1,87 m | **Khác cỡ**: chưa hỏi Nho cỡ và số khung của hệ mình |
| Tiết diện | thanh đặc 50 x 70 / 50 x 50 | thanh kép mỏng 20 x 100, thanh xiên 50 | **Sai kiểu**: thiếu thanh kép |
| Thanh ngang dài | 3 thanh 35 x 90 (z = 1,72; 1,00; đáy) | 3 thanh 50 x 150 đứng cạnh ở 3 độ cao | Số lượng khớp; **sai tiết diện** (nhỏ hơn nhiều) |
| Chống xiên ngắn | gặp thanh xiên dài ở dưới thanh giằng (z ~ 0,98) | gặp ở z = 1,77, cao hơn thanh giằng 1,52 | **Sai chỗ nối** (suy luận từ số liệu) |
| Thanh sàn | thấp (z 0,06 - 0,10) | z = 0,19, nằm trên thanh đáy | **Sai độ cao** |
| Tấm | 1 tấm cao hết (2,45 x 2,44) | 2 ván thấp 2,0 x 1,42, đặt sát khung (x = 0,10) | **Khác**: ref có tấm cao, hệ chuẩn chỉ ván thấp |
| Vật liệu | 4 vật liệu | 1 vật liệu "Go khung" | Khác |
| Trục | dựng theo YZ, thêm bước đổi dấu Y | X sâu, Y dọc tường, Z lên | Nên dựng theo trục chuẩn từ đầu |
| Bao cát | có 8 bao (loft) | không có trong bản liệt kê | Không so được |

## Tool dựng khung: KhungGan (mục "Khung chống chữ A")
- Mã: kho `BoToolSketchUp`, `MaNguon/phuc_botool/tools/KhungGan/main.rb`. Bấm vào mặt tường là đặt một khung, Esc thoát.
- **v1.5.0 (19.12.2026) [Nho muốn]:** mỗi khung tool tạo ra là một **Component** để chỉnh hàng loạt. Cùng kiểu, cùng cao, cùng rộng thì dùng CHUNG một định nghĩa tên `Khung chong <kiểu>_<thông số>_<cao mm>_<rộng mm>`; mở sửa một cái là cả loạt đổi. Khác cao/rộng thì sinh định nghĩa mới. Bản đặt tên "Chong n".
- Đã kiểm bằng Ruby thường (khung trong Component trùng khít khung dựng trực tiếp, 2 kiểu x 4 hướng) và cú pháp Ruby 2.7. **Chưa chạy trên SketchUp thật.**
- Lệnh lẻ `LenhMoi/khung_day.rb` (đổi cả block khung cũ) chưa đổi sang Component.

## Bài học rút ra khi dựng khung/giàn gỗ
1. Hỏi Nho cỡ và số khung của hệ mình trước khi dựng theo ảnh; ảnh một góc không chốt được bề rộng (camera fit ra 2,3 - 4,0 m tuỳ tiêu cự).
2. Một kiểu khung = một Component, đặt nhiều bản; không dựng group rời.
3. Dùng tiết diện gỗ thật (thanh kép 20 x 100, 50 x 150) và một vật liệu duy nhất cho cả hệ.
4. Dựng theo trục chuẩn của Nho (X sâu, Y dọc tường, Z lên); kiểm hướng bằng ảnh Front có bị đối xứng gương không.
5. Chạy `ruby -c` và thử trên API giả trước khi giao; ghi rõ chưa chạy SketchUp thật.

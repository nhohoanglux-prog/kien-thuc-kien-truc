# Nhà thấp tầng

## Cụm nhà liên kế hình quạt (10 lô)
- [Phúc] Làm đủ 10 lô, bóp module nhà chuẩn theo ranh lô, ruột như nhà đã có, cao bằng dãy bên cạnh.
- File: `file-rb/Cum_nha_quat_v4.rb` (nhúng sẵn hình khối và toạ độ).
- [Claude] Trong nhà chuẩn, mỗi tầng là hộp kín rỗng, không có vách ngăn.
- Chưa có phản hồi sau khi chạy bản v4.

## Biệt thự bị lệch khỏi lô
- [Phúc] Trong CAD nhà nằm đúng lô, vào SketchUp thì lệch.
- [File] Component `lô_bt` (lô 15 × 20 m, 80 lô) có nhà bên trong lệch khoảng 9 m về sau và 8 m sang ngang, lô nào cũng như nhau.
- [Claude] Đoán do điểm chèn block khi import DWG; chưa kiểm vì không có DWG.
- Sửa: `file-rb/Sua_lech_biet_thu.rb` (đưa nhà vào giữa lô, Ctrl+Z được). [File] DAE gửi tối 08/12: cả 80 lô đã nằm đúng giữa (tên component lúc này là `lô_bt_1`).

![trước sau](hinh/biet-thu-truoc-sau.png)

## Đặt biệt thự mẫu 3D vào các lô
- [Phúc] Đã đặt sẵn 1 căn mẫu trong một lô; đặt đúng căn đó vào các lô còn lại trong khu khoanh.
- [File] Căn mẫu (cao 7,55 m) khớp khít nét nhà 2D trong lô; 80 lô đều không lật gương.
- File: `file-rb/Dat_biet_thu.rb`: đổi căn mẫu thành component, đặt thêm 79 căn trong nhóm `BT - nha mau`. Chưa chạy trên SketchUp thật.
- [Claude] Tổng khoảng 1,1 triệu tam giác, SketchUp có thể nặng; ẩn nhóm khi không cần xem.

![80 căn](hinh/biet-thu-80-can.png)


## Sửa khung lô biệt thự theo nhà (10.12.2026, mặt bằng mới)
- [File] 80 lô "lô_bt_2" ghép 1-1 với 80 biệt thự 3D (sai số 0,002 m); khung + nét 2D nhà lệch nhà 3D trung bình 0,15 m (tối đa 0,153 m), xoay <= 0,2 độ (bỏ qua). Phúc chọn: giữ nhà, dịch khung lô. Bảng dịch nhúng trong file-rb/Binh_khoi_Nhi_mat_bang_moi.rb (BT_LO). CHƯA chạy trên SketchUp thật.

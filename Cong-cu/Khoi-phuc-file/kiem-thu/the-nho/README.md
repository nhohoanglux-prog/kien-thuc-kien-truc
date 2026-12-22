# Thử thẻ nhớ máy ảnh (RAW đã xóa + chụp đè)
Chạy trong thư mục tạm (cần mtools, dosfstools, mẫu ở /tmp/kp-mau):
1. `node mk.js` tạo 14 file RAW giả cỡ ~20 MB (CR2: đầu TIFF, JPEG nhúng, dải dữ liệu) + 4 file "ảnh mới" và `man.json` (SHA-256).
2. `truncate -s 400M sd.img; mkfs.vfat -F 32 sd.img; mcopy` 14 file vào ::DCIM/100CANON; `mdel` 8 file đầu; chép 4 file mới.
3. `node t.js` đọc tên (FAT) + carving RAW, so nội dung với `man.json`.
4. `node ow.js` ghi đè thật lên vị trí file cũ (toàn bộ / nửa sau / 30% đầu) rồi chạy lại `t.js`.
Kết quả 22.12.2026: chưa ghi đè: 14/14 (FAT 10 + carving 14); sau ghi đè 4 vùng: còn 10/14 nguyên vẹn, 4 file bị ghi đè hỏng là mất (file nửa sau bị đè vẫn còn ảnh JPEG nhúng).

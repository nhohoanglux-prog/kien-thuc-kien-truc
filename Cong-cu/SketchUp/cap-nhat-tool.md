# Giới thiệu cho dự án tổng: cập nhật tool SketchUp

## Hai kho
| Kho | Chứa gì |
|---|---|
| https://github.com/nhohoanglux-prog/BoToolSketchUp (công khai) | Mã plugin SketchUp: khung bảng tool và các tool |
| https://github.com/nhohoanglux-prog/kien-thuc-kien-truc (công khai) | Kiến thức kiến trúc: đồ án, in 3D, công cụ, quy tắc |

## Bộ Tool SketchUp là gì
- Khung: bảng tool (tìm không dấu, chia nhóm, mô tả, phiên bản, ngày), nút "Cập nhật ngay", cài một lần bằng BoToolSketchUp.rbz.
- Tool nằm ở MaNguon/phuc_botool/tools/<Id>/ . Danh sách và phiên bản mới nhất: đọc capnhat.json trong kho.
- Máy dùng: SketchUp 2021, Windows 11.

## Khi Phúc yêu cầu thêm hoặc sửa tool SketchUp
1. Gắn kho BoToolSketchUp vào phiên, đọc CLAUDE.md và CHANGELOG.md trước.
2. Hỏi ngắn cho đúng ý; việc nhỏ, rõ thì làm và nói rõ cách hiểu.
3. Tool mới phải hiện trong bảng hiện có, không tạo bảng hay file cài riêng; không làm mất tool cũ.
4. Tăng phiên bản và ngày; ghi CHANGELOG.md, cập nhật CLAUDE.md, chạy python3 dong_goi.py.
5. Làm trên nhánh riêng, mở pull request, tự gộp vào main.
6. Báo Phúc mở bảng, bấm "Cập nhật ngay". Chỉ gửi một file BoToolSketchUp.zip khi cài lần đầu hoặc khi đổi file nạp.
7. Nói rõ phần nào chưa chạy thử trên SketchUp thật.

## Quy tắc
- Tiếng Việt có dấu đầy đủ, luôn ghi nguồn và ghi rõ suy luận.
- Tuyệt đối không xóa file trên máy Phúc; file thừa chuyển vào _to_delete.
- Mã plugin không chép sang kho kiến thức.

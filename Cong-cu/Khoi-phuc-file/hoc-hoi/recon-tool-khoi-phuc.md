# Học từ các công cụ khôi phục / sửa file có sẵn (recon, theo kiểu Replica skill)

Ngày: 22.12.2026. Cách làm theo skill `replica-recon` (kho Jakeschincariol/replica-skill, MIT): chỉ đọc trang CÔNG KHAI, học **tính năng và luồng dùng**, KHÔNG chép mã, logo, chữ của họ. Phần "Đã có / Làm tiếp" là suy luận của Claude.

## Nguồn (đã đọc)
| Công cụ | Nguồn công khai | Điều học được |
|---|---|---|
| Disk Drill (Windows) | https://www.cleverfiles.com/disk-drill-windows.html | Chọn nguồn → quét → lọc/xem trước → chọn → khôi phục ra ổ khác. Nhóm kết quả theo loại, sắp theo khả năng khôi phục, xem trước hex, quét ảnh ổ (byte-level), S.M.A.R.T., "Reconstructed" (dựng theo chữ ký) |
| Stellar Toolkit for File Repair | https://www.stellarinfo.com/file-repair/file-repair-toolkit.php | Sửa hàng loạt, xem trước bản đã sửa rồi mới lưu, lưu về chỗ gốc hoặc chỗ khác, PPT có chế độ "RAW" cho file nặng, PDF tách thành phần (chữ, ảnh, liên kết) |
| PhotoRec | https://www.cgsecurity.org/wiki/PhotoRec | Carving theo chữ ký bất chấp hệ tệp, chỉ đọc nguồn, khuyên không ghi ra cùng phân vùng, thử lại khi file phân mảnh |

## Bảng tính năng → trạng thái trong bộ của Phúc
| Tính năng học được | Trạng thái |
|---|---|
| Chọn file / thư mục / ảnh ổ để quét | Có (đợt giao diện) |
| Nhóm kết quả theo loại (Ảnh, Tài liệu, Lưu trữ, CAD/BIM, Khác) + số lượng | Có (đợt giao diện) |
| Lưới thumbnail / danh sách / khung xem trước, **nút bật-tắt thumbnail** | Có (đợt giao diện) |
| Lọc theo loại, kích cỡ, tình trạng; tìm tên; sắp theo "khả năng cứu" | Có (đợt giao diện) |
| Hộp "Thêm vào danh sách khôi phục", "Khôi phục tất cả" | Có (đợt giao diện) |
| Xem trước bản đã sửa trước khi lưu; không bao giờ ghi đè gốc | Có (lõi + giao diện) |
| Sửa hàng loạt | Có (thư mục) |
| Carving theo chữ ký (JPG, PNG, PDF, ZIP/Office, GIF, BMP, PSD, OLE, SKP, DWG) | Có (lõi `KP.carve`) |
| Xem hex | Có (đợt giao diện) |
| Sức khỏe ổ (S.M.A.R.T.) | App Windows (PowerShell chỉ đọc) |
| Quét ổ vật lý trực tiếp | KHÔNG làm trong trình duyệt; dùng ddrescue/TestDisk/DiskGenius tạo ảnh ổ rồi nạp ảnh |
| PDF: tách ảnh/chữ khi trang hỏng | Làm tiếp |
| Giải mã ransomware | Không làm (chỉ chẩn đoán + hướng dẫn) |

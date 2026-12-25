# Khôi phục file (Recover file)

## Công cụ web "Recover File vạn năng – Nho Phúc" (22.12.2026) [Claude làm, Phúc yêu cầu]
- **Dùng:** trang Kiến thức kiến trúc → Công cụ → Khôi phục file (hoặc mở `dist/index.html`). Chạy 100% trong trình duyệt, file không gửi đi đâu.
- **Nguyên tắc:** không bao giờ ghi lên file gốc; sửa trên bản sao, luôn có báo cáo (chẩn đoán, đã làm gì, kết quả, độ tin cậy, SHA-256 bản gốc).
- **Hỗ trợ:** IFC (BIM; cắt cụt/mất đuôi thì đóng chuẩn, bỏ tham chiếu treo), PDF, ảnh (JPG/PNG/GIF/BMP/WebP/TIFF/RAW), ZIP, Word/Excel/PowerPoint, DWG/DXF, Revit (RVT/RFA), SketchUp (SKP), PSD; ransomware/0 KB/đuôi sai/mất header (chỉ chẩn đoán + hướng dẫn); carving từ ảnh ổ đĩa.
- **Giao diện** kiểu trình quét ổ đĩa: nhóm loại, lọc sức khỏe, lưới thumbnail có nút Bật/Tắt, xem trước, hex, danh sách khôi phục, lưu thư mục/zip.
- **Kiểm thử (đã chạy trong môi trường Claude, KHÔNG phải máy Windows thật):** 165 ca file hỏng tự tạo (0 KB, toàn số 0, chèn lệch, đuôi sai, DWG/DXF/Revit/SKP/PSD/RAW/TIFF, ransomware), 165/165 đúng dự kiến; 88/88 file khôi phục mở được bằng thư viện thật (python-docx, openpyxl, python-pptx, pdfium, pypdf, Pillow).
- **Khóa bảo mật + lịch sử (22.12, Phúc yêu cầu):** đặt mã PIN ≥ 6 ký tự (PBKDF2-SHA256 250.000 vòng → AES-256-GCM); khóa tự bật sau 10 phút không dùng và xóa file khỏi bộ nhớ trang; sai 3 lần bị khóa tạm; đổi mã giữ lịch sử; quên mã = xóa khóa + lịch sử. Lịch sử lưu **3 lần quét gần nhất** (tên file, chẩn đoán, báo cáo, số file đã lưu khôi phục; KHÔNG lưu nội dung file), mã hóa trong trình duyệt máy này, có nút xóa từng lần/tất cả. Kiểm bằng Chrome thật: `kiem-thu/kiem-khoa-lich-su.py` 13/13. **Giới hạn nói thẳng:** trang web công khai không chặn được người mở trang; khóa bảo vệ lịch sử đã lưu và giao diện trên máy này; ai đang dùng sẵn máy đã đăng nhập thì cần thêm khóa Windows.
- **Ổ đã format / file đã xóa (22.12, Phúc yêu cầu):** nút "Ổ đã format / file đã xóa: nạp ảnh ổ". Đọc bảng phân vùng MBR/GPT (mất bảng thì dò lại chữ ký mỗi 1 MiB), nhận hệ tệp NTFS/FAT32/FAT16/exFAT/ext/APFS/HFS+, rồi **NTFS: quét bản ghi $MFT còn sót (kể cả sau format nhanh) lấy lại tên + nội dung**; **FAT: quét thư mục cũ, mục đã xóa, tên dài**; sau đó cắt tìm theo nội dung (carving) cho file không còn tên. Kiểm trên ảnh ổ THẬT tạo bằng mkfs.ntfs/mkfs.vfat/ntfscp/mtools: NTFS đã xóa + format nhanh 4/4 file khớp SHA-256 với bản gốc kể cả khi mất bảng phân vùng; FAT32 đã xóa 4/4, format nhanh 3/4 (file nằm ở thư mục gốc bị xóa danh sách thì chỉ còn carving). **exFAT: thư mục cũ (đã xóa 4/4, format nhanh 2/4 vì file ở thư mục gốc mất danh sách).** ext4/APFS/HFS+: mới nhận loại + carving (ext4 thật xóa extent khi xóa file nên không đọc lại được tên/nội dung theo cách này). **Giới hạn:** trình duyệt không đọc trực tiếp ổ vật lý, cần ảnh ổ (ddrescue/Win32DiskImager) hoặc bản app; format đầy (zero-fill) hay đã ghi đè nhiều thì không còn; file phân mảnh (FAT) có thể sai. Kiểm: `kiem-thu/kiem-o-dia.js`, `kiem-o-dia-ui.py`.
- **App (22.12, chọn cách ít tốn token nhất):** KHÔNG viết app riêng; dùng chính trang web chạy trong cửa sổ Edge/Chrome có sẵn qua `windows/KhoiPhucFile.bat` + `launcher.ps1` (máy chủ cục bộ 127.0.0.1, mã thông hành mỗi lần chạy). Có: nút **Cập nhật** (tải từ raw.githubusercontent.com, kiểm SHA-256, chỉ nguồn khai trong `cau-hinh.json`), **Kiểm tra sức khỏe ổ** (chỉ đọc), **Quét ổ đĩa / thẻ nhớ** (ô 2 "Bạn bị gì?"; `/api/o-dia`, `/api/doc`: chỉ đọc FileAccess.Read, chỉ nhận PhysicalDriveN hoặc ký tự ổ, tối đa 16 MiB/lần, cần Run as administrator). Mac: `mac/KhoiPhucFile.command` tối giản (chỉ mở trang). `python3 dong-goi.py` tạo hai gói zip ở /home/user/kp-out (KHÔNG commit zip; gửi cho Phúc qua chat). **Đã kiểm:** cú pháp PowerShell 7, máy chủ cục bộ + đọc thô theo offset lệch sector + chặn token sai/tên thiết bị xấu/len quá lớn (chạy bằng PowerShell 7 trên Linux, thay đường dẫn ổ bằng file ảnh). **CHƯA kiểm trên Windows thật:** mở cửa sổ app, `Get-PhysicalDisk`, đọc `\\.\PhysicalDriveN`, đọc ổ vật lý thật. **Đã kiểm thêm:** nút Cập nhật tải bản thật từ GitHub (kho công khai `kien-thuc-kien-truc/Cong-cu/Khoi-phuc-file/capnhat.json`), kiểm SHA-256 và ghi đúng file (PowerShell 7/Linux). Mỗi lần đổi mã nhớ cập nhật CẢ HAI kho và tăng KP.VERSION.
- **Mã:** `engine/` (lõi JS), `web/` (giao diện), `dong-goi.py` (gộp bundle + capnhat.json), `kiem-thu/` (tạo mẫu hỏng, chạy ca, xác nhận), `hoc-hoi/` (đối chiếu Disk Drill, Stellar, PhotoRec), `windows/` (bản app mở trong cửa sổ riêng + nút Cập nhật, **chưa kiểm trên Windows thật**, ưu tiên cuối).
- **Giới hạn:** không giải mã ransomware; không cứu được dữ liệu đã ghi đè; cứu ảnh/thumbnail từ file cụt chỉ là phần còn lại; app cập nhật lấy từ kho công khai `kien-thuc-kien-truc` nên cần kho đó có thư mục này.

- **0.2.60 (25.12, Phúc yêu cầu):** mỗi mức tình trạng có màu và một dòng giải nghĩa; hiện thời gian còn lại theo tốc độ đọc thật; ảnh xem trước RAW bỏ qua JPEG giả nằm trong dữ liệu cảm biến (trước đó hiện khung lỗi 40690×60527), đọc lại khi ảnh đã bị bỏ khỏi bộ nhớ; file đã xóa có cụm bị ghi đè tối đa "Khả quan". **Giới hạn:** công cụ không giải mã điểm ảnh RAW, nên "Tốt" với RAW chỉ nghĩa là cấu trúc đọc được. Đã kiểm bằng file NEF giả lập, chưa kiểm trên NEF thật.

- **0.2.63 (25.12, Phúc yêu cầu):** quét ổ/thẻ có ô "Chỉ tìm file không còn trên thẻ": ẩn file thẻ vẫn còn, bản tìm được trùng với chúng và bản trùng của file đã hiện tên; khi bật, Lưu chỉ lưu phần đang hiện. Đã thử ảnh ổ giả lập, chưa thử thẻ thật.
- **0.2.62 (25.12, Phúc yêu cầu):** file không nhận ra hoặc dựng lại không mở được thì không lưu ra dưới tên gốc (ghi vào _khong-cuu-duoc.txt); bỏ JPEG giả trong dữ liệu RAW (hết báo "cắt cụt" oan và ảnh tim-duoc rác); ảnh mất đầu file được ghép lại tên gốc nếu cắt tìm thấy đúng tấm đó (giờ chụp + cỡ file). Đã kiểm bằng ảnh ổ giả lập và Chromium, chưa kiểm thẻ thật và app Windows.
- **0.2.61 (25.12, Phúc yêu cầu):** bấm file thì chi tiết mở ở khung bên phải, không kéo xuống cuối trang; thanh tiến trình dính đầu trang; nút "↑ Lên đầu". Đã kiểm bằng Chromium, chưa kiểm app Windows thật.

---
## Quy trình cứu dữ liệu văn phòng khách (bản 21.12.2026)

Ngày lập: 21.12.2026. Nguồn: [Phúc] nêu tình huống; [Claude] đề xuất quy trình. **Toàn bộ phần [Claude] là kinh nghiệm chung về khôi phục dữ liệu, suy luận, CHƯA kiểm trên máy khách thật.**

## Tình huống [Phúc]
Phúc sắp làm cho văn phòng. Có văn phòng khác bị mất dữ liệu cả ổ cứng lớn; có chỗ file tự nhiên biến thành màu trắng, bấm vào không mở được, và nhờ Phúc khôi phục. File rất quan trọng, làm mất hoặc thay đổi không hoàn tác được thì nguy hiểm. Phúc hỏi: làm một tool "sửa mọi lỗi", hay đưa file cho Claude xem, hay cập nhật vào máy khách; cần bản copy ra trước; cách nào nhanh, hiệu quả, ít tốn token.

## Câu trả lời ngắn [Claude]
Không có tool "bấm một nút sửa mọi lỗi". Nên làm **bộ quy trình + script chẩn đoán chỉ đọc**: ra báo cáo vài chục dòng, gửi Claude báo cáo (không gửi file khách) để đề xuất hướng sửa. Tốn rất ít token.

## 1. Nguyên tắc sống còn: không đụng ổ gốc
- Ngừng dùng ổ ngay; không cài phần mềm lên ổ đó; không "Check disk", không Format.
- Dùng ổ khác dung lượng bằng hoặc lớn hơn, tạo bản sao nguyên khối (image) bằng ddrescue hoặc DiskGenius/R-Studio. Mọi thao tác sau chỉ làm trên bản sao, ổ gốc cất kỹ. Đây là "bảng copy ra" Phúc nói; sai thì làm lại từ bản sao.
- Ổ kêu lạ, không nhận, đọc chậm bất thường: dừng, đưa đơn vị cứu dữ liệu phần cứng (chạy tiếp có thể hỏng nặng hơn).

## 2. Chẩn đoán trước: "file trắng, mở không được" có nhiều nguyên nhân
| Nguyên nhân | Dấu hiệu / cách xử lý |
|---|---|
| Mất liên kết mở file | Mở bằng "Open with" là được |
| File chỉ là bản giữ chỗ OneDrive/đám mây | Chưa tải về; tải về lại |
| File 0 KB hoặc hỏng giữa chừng | Kiểm dung lượng |
| Hệ tệp hỏng (RAW, mất phân vùng) | TestDisk / DiskGenius sửa được |
| Ransomware | Đuôi bị đổi lạ (.locked, .id-xxx), có file đòi tiền chuộc; khác hẳn, cách ly máy trước |

## 3. Tool nên làm: bộ "chẩn đoán + báo cáo" (chưa viết)
Script chạy trên máy khách, chỉ đọc, trên bản sao:
- đếm file theo đuôi;
- đọc 16 byte đầu mỗi file, đối chiếu đuôi với kiểu thật (chữ ký docx/xlsx/pdf/jpg có đúng không);
- liệt kê file 0 KB, đuôi lạ, file không mở được;
- xuất báo cáo vài chục dòng.

Phần nặng dùng tool chuyên dụng: TestDisk/PhotoRec (miễn phí), R-Studio, DiskGenius; Office có "Open and Repair"; PDF/ảnh có tool sửa riêng.
Khi viết script: theo Ponytail, kiểm `ruby -c` / `python -m py_compile` trước khi giao, nói rõ chưa chạy trên máy thật.

## 4. Đưa file hay cài vào máy khách
- Claude không điều khiển được máy khách từ đây. Hướng khả thi: Claude viết script, Phúc chạy, gửi lại báo cáo.
- Dữ liệu văn phòng là thông tin khách hàng: **không upload file thật**. Chỉ gửi báo cáo, hoặc 1–2 file mẫu khi khách đồng ý.
- Lập **biên bản nhận máy** (tình trạng ban đầu, đã làm gì, giao lại gì) để tự bảo vệ nếu không cứu hết được.

## Việc tiếp theo (câu hỏi còn mở, chờ Phúc)
1. Máy khách Windows hay Mac? Ổ loại gì (HDD, SSD, USB, NAS)? Có kêu lạ hoặc không nhận không?
2. File trắng chủ yếu loại gì (Word/Excel/PDF/ảnh/CAD)? Đuôi file còn như cũ hay bị đổi?
3. Sau khi có trả lời: viết script chẩn đoán đầu tiên + checklist 1 trang cho mọi ca; mẫu biên bản nhận máy.


## Kiểm bằng phá ngẫu nhiên (fuzz) so nội dung

`node kiem-thu/fuzz.js /tmp/kp-mau /tmp/kp-fuzz 12 <hạt>` phá ngẫu nhiên có hạt giống (cắt, ghi 0, đổi bit, rác trước, chèn lệch, mất đuôi) từng file mẫu, chạy lõi, kiểm dữ liệu đầu vào không bị sửa; rồi `python3 kiem-thu/fuzz-so.py /tmp/kp-fuzz` mở file cứu được bằng thư viện thật và so NỘI DUNG với bản gốc (mục lạ, phần cứu được, độ tin quá cao). Nguyên tắc: chạy số ca nhỏ trước, hết lỗi mới tăng số ca/cỡ file. Giới hạn đã biết: PDF font nhúng hỏng bảng ToUnicode vẫn hiển thị đúng nhưng chữ copy ra sai.


## Kiểm ổ lớn (0.2.14)
`node kiem-thu/kiem-o-dia-lon.js <ảnh> [thư mục mẫu...]` so NỘI DUNG file đọc từ ảnh ổ với bản gốc. Kết quả 22.12: exFAT 600 MB 156/156 (52 đã xóa), ext4 600 MB 104/104 file còn nguyên (52 file xóa bằng debugfs không còn vị trí dữ liệu, chỉ carving). Lưu ý: `kiem-o-dia.js` cần ảnh dựng bằng đúng bộ mẫu hiện tại (mẫu tạo lại thì hash đổi).

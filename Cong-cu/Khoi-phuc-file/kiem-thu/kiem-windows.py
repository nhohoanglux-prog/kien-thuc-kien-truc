# File chạy trên Windows phải đọc được bằng Windows PowerShell 5.1 và cmd:
# .ps1 có ký tự ngoài ASCII thì BẮT BUỘC có BOM UTF-8 (không có BOM, PowerShell 5.1 đọc theo cp1252 và vỡ chuỗi);
# .bat chỉ dùng ASCII; cả hai xuống dòng CRLF. Kiểm cả thư mục nguồn lẫn zip phát hành.
import glob, os, sys, zipfile
goc = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ds = [(f, open(f, 'rb').read()) for f in glob.glob(os.path.join(goc, 'windows', '*')) if f.endswith(('.ps1', '.bat'))]
z = os.path.join(os.environ.get('KP_OUT', '/home/user/kp-out'), 'KhoiPhucFile-Windows.zip')
if os.path.exists(z):
    with zipfile.ZipFile(z) as zz:
        ds += [('zip:' + n, zz.read(n)) for n in zz.namelist() if n.endswith(('.ps1', '.bat'))]
loi = []
for ten, b in ds:
    if ten.endswith('.ps1') and not b.isascii() and not b.startswith(b'\xef\xbb\xbf'): loi.append(ten + ': thiếu BOM UTF-8')
    if ten.endswith('.bat') and not b.isascii(): loi.append(ten + ': .bat có ký tự ngoài ASCII')
    if b.count(b'\n') != b.count(b'\r\n'): loi.append(ten + ': có dòng không phải CRLF')
print('\n'.join(loi) if loi else 'ĐẠT: %d file Windows đúng mã hóa' % len(ds))
sys.exit(1 if loi or not ds else 0)

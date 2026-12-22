"""Tạo file MẪU LỚN lành (docx nhiều đoạn + ảnh, xlsx 40.000 dòng, pdf 200 trang, jpg/png 12 MP, zip 300 mục) để fuzz tăng cỡ. Dùng: python3 tao-mau-lon.py /tmp/kp-mau-lon"""
import sys, os, random, io, zipfile
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-mau-lon'; os.makedirs(out, exist_ok=True); random.seed(7)
from PIL import Image, ImageDraw
def photo(w, h):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    for y in range(0, h, 4): d.rectangle([0, y, w, y + 4], fill=(int(40 + 180 * y / h), 90, int(220 - 150 * y / h)))
    for _ in range(400):
        x, y, r = random.randint(0, w), random.randint(0, h), random.randint(10, 120)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(random.randint(0, 255), random.randint(0, 255), 40), width=4)
    return im
im = photo(4000, 3000); im.save(f'{out}/anh-lon.jpg', quality=88); im.save(f'{out}/anh-lon.png')
import docx
d = docx.Document()
for i in range(1500): d.add_paragraph(f'Đoạn {i}: Công trình nhà máy, kết cấu thép, mái tôn, tường bao che, số hiệu {i*7}.')
bio = io.BytesIO(); photo(900, 600).save(bio, 'PNG'); bio.seek(0)
for k in range(5): d.add_picture(io.BytesIO(bio.getvalue()))
d.save(f'{out}/van-ban-lon.docx')
import openpyxl
wb = openpyxl.Workbook(); ws = wb.active; ws.append(['Hạng mục', 'Số lượng', 'Đơn giá'])
for i in range(40000): ws.append([f'Hạng mục {i}', i % 50 + 1, 1000 + i])
wb.save(f'{out}/bang-tinh-lon.xlsx')
from reportlab.pdfgen import canvas
c = canvas.Canvas(f'{out}/ho-so-200-trang.pdf')
for pg in range(200):
    c.drawString(60, 800, f'Trang {pg+1} - Ho so thiet ke')
    for k in range(45): c.drawString(60, 770 - k * 16, f'Dong {k}: noi dung mau cua trang {pg+1} khoi phuc file {random.randint(1000,9999)}')
    c.showPage()
c.save()
with zipfile.ZipFile(f'{out}/ho-so-lon.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for i in range(300): z.writestr(f'thu-muc{i%10}/file{i}.txt', ('Dòng mẫu %d ' % i) * 300)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(f'{out}/{f}') // 1024, 'KB')

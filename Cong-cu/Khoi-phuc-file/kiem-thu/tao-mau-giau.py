#!/usr/bin/env python3
"""Tạo bộ mẫu "giàu" cho fuzz: Word có bảng/ảnh/đầu-chân trang, Excel nhiều sheet/công thức/gộp ô/tô nền, PowerPoint có ảnh và ghi chú.
Dùng: python3 tao-mau-giau.py [thư mục ra=/tmp/kp-mau2]; rồi
  KP_FILES=van-ban-giau.docx,bang-tinh-giau.xlsx,trinh-bay-giau.pptx node fuzz.js /tmp/kp-mau2 /tmp/kp-gz1 20 1 && python3 fuzz-so.py /tmp/kp-gz1"""
import sys, os, docx, openpyxl, pptx
from docx.shared import Inches
from openpyxl.styles import Font, PatternFill
from PIL import Image
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-mau2'; os.makedirs(out, exist_ok=True)
png = out + '/i.png'; Image.effect_noise((300, 200), 60).convert('RGB').save(png)
d = docx.Document(); d.add_heading('Thuyết minh đồ án', 0)
sec = d.sections[0]; sec.header.paragraphs[0].text = 'Đầu trang: dự án nhà máy'; sec.footer.paragraphs[0].text = 'Chân trang'
for i in range(30): d.add_paragraph('Mục %d: Công trình nhà máy, vật liệu đá, kết cấu thép. ' % i * 3, style='List Bullet' if i % 5 == 0 else None)
t = d.add_table(rows=6, cols=4); t.style = 'Table Grid'
for r in range(6):
    for c in range(4): t.cell(r, c).text = 'Ô %d-%d giá trị' % (r, c)
d.add_picture(png, width=Inches(3))
for i in range(20): d.add_paragraph('Đoạn cuối số %d: bê tông cốt thép, mái và tường bao.' % i)
d.save(out + '/van-ban-giau.docx')
wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Dự toán'; ws.append(['Hạng mục', 'SL', 'Đơn giá', 'Thành tiền'])
for i in range(1, 80): ws.append(['Hạng mục %d' % i, i, 1000 * i, '=B%d*C%d' % (i + 1, i + 1)])
ws.merge_cells('F1:H1'); ws['F1'] = 'Tổng hợp'
for c in ws[1]: c.font = Font(bold=True); c.fill = PatternFill('solid', fgColor='DDDDDD')
ws2 = wb.create_sheet('Vật tư')
for i in range(60): ws2.append(['Vật tư %d' % i, i * 3.5, 'm2'])
wb.create_sheet('Ghi chú')['A1'] = 'Ghi chú dự án'; wb.save(out + '/bang-tinh-giau.xlsx')
p = pptx.Presentation()
for i in range(6):
    s = p.slides.add_slide(p.slide_layouts[1]); s.shapes.title.text = 'Slide %d: Phương án' % i; s.placeholders[1].text = 'Nội dung thiết kế mặt bằng số %d. ' % i * 4
    s.notes_slide.notes_text_frame.text = 'Ghi chú trình bày %d' % i
    if i % 2 == 0: s.shapes.add_picture(png, pptx.util.Inches(1), pptx.util.Inches(4), pptx.util.Inches(2))
p.save(out + '/trinh-bay-giau.pptx')
print('Đã tạo 3 mẫu giàu ở', out)
# thêm: ZIP ghi kiểu luồng (data descriptor, không biết cỡ trước) và ZIP64 ép buộc, dựng từ Word mẫu
import zipfile, io
src = zipfile.ZipFile(out + '/van-ban-giau.docx')
class NS(io.RawIOBase):
    def __init__(s, f): s.f = f
    def writable(s): return True
    def write(s, b): return s.f.write(b)
with open(out + '/van-ban-stream.docx', 'wb') as f:
    z = zipfile.ZipFile(NS(f), 'w', zipfile.ZIP_DEFLATED)
    for n in src.namelist(): z.writestr(n, src.read(n))
    z.close()
with zipfile.ZipFile(out + '/ho-so-z64.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for n in src.namelist():
        with z.open(zipfile.ZipInfo(n), 'w', force_zip64=True) as w: w.write(src.read(n))
print('Đã tạo thêm van-ban-stream.docx (data descriptor) và ho-so-z64.zip (ZIP64). Fuzz: KP_FILES=van-ban-stream.docx,ho-so-z64.zip ...')
# thêm: PDF nhiều trang có ảnh/bookmark/link (reportlab) và ảnh các kiểu (JPEG progressive, PNG palette/alpha/xám, TIFF LZW/deflate, WebP, GIF, BMP)
try:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    c = canvas.Canvas(out + '/ho-so-giau.pdf', pagesize=A4); c.setTitle('Hồ sơ giàu')
    for p_ in range(1, 26):
        c.setFont('Helvetica-Bold', 18); c.drawString(60, 780, 'Trang %d - Thuyet minh do an' % p_); c.bookmarkPage('p%d' % p_); c.addOutlineEntry('Trang %d' % p_, 'p%d' % p_, level=0)
        c.setFont('Times-Roman', 11)
        for i in range(35): c.drawString(60, 740 - i * 17, 'Dong %d: Cong trinh nha may, vat lieu da, ket cau thep, mai va tuong bao. ' % i)
        c.drawImage(png, 60, 60, width=160, height=100); c.linkURL('http://example.com', (60, 60, 220, 160)); c.showPage()
    c.save()
except ImportError: print('thiếu reportlab: bỏ qua PDF giàu')
import random
from PIL import ImageDraw
random.seed(3); W, H = 640, 480; im = Image.new('RGB', (W, H)); dr = ImageDraw.Draw(im)
for y in range(0, H, 8):
    for x in range(0, W, 8): dr.rectangle([x, y, x + 7, y + 7], fill=(random.randint(0, 255), (x * 255) // W, (y * 255) // H))
im.save(out + '/prog.jpg', progressive=True, quality=85, optimize=True); im.save(out + '/base.jpg', quality=90, subsampling=0)
im.convert('P', palette=Image.ADAPTIVE, colors=64).save(out + '/pal.png'); im.convert('RGBA').save(out + '/alpha.png'); im.convert('L').save(out + '/gray16.png')
im.save(out + '/anh.tiff', compression='tiff_lzw'); im.save(out + '/anh-deflate.tif', compression='tiff_adobe_deflate'); im.save(out + '/anh2.webp', quality=80); im.save(out + '/anh2.gif'); im.save(out + '/anh2.bmp')
print('Đã tạo thêm PDF giàu + 10 ảnh các kiểu')

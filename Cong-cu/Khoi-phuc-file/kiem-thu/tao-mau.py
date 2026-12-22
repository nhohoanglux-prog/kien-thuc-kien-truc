#!/usr/bin/env python3
"""Tạo bộ file MẪU LÀNH (docx, xlsx, pptx, pdf, jpg, png, gif, bmp, tiff, psd, dxf, skp giả...) vào thư mục chỉ định.
Dùng: python3 tao-mau.py /tmp/kp-mau   (cần: python-docx openpyxl python-pptx reportlab pillow numpy)"""
import sys, os, struct, zlib, io, random
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-mau'
os.makedirs(out, exist_ok=True)
random.seed(7)
from PIL import Image, ImageDraw
def photo(w=640, h=480):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=(int(255 * y / h), 90, 255 - int(255 * y / h)))
    for i in range(60):
        x, y, r = random.randint(0, w), random.randint(0, h), random.randint(8, 60)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(random.randint(0, 255), random.randint(0, 255), 40), width=3)
    d.text((20, 20), 'MAU KHOI PHUC', fill=(255, 255, 255))
    return im
im = photo()
im.save(f'{out}/anh.jpg', quality=88)
im.save(f'{out}/anh.png')
im.convert('P').save(f'{out}/anh.gif')
im.save(f'{out}/anh.bmp')
im.save(f'{out}/anh.tif')
im.save(f'{out}/anh.webp', quality=85)
import shutil, subprocess
if shutil.which('ffmpeg'):  # video mẫu thật (H.264): moov ở cuối và moov ở đầu (faststart)
    for nm, fl in (('video.mp4', []), ('video-faststart.mp4', ['-movflags', '+faststart'])):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=15:duration=3', '-pix_fmt', 'yuv420p'] + fl + [f'{out}/{nm}'], check=True)
im.save(f'{out}/anh-tien-trinh.jpg', quality=85, progressive=True)
im.convert('CMYK').save(f'{out}/anh-cmyk.jpg', quality=85)
im.convert('L').save(f'{out}/anh-xam.png')
# docx
import docx
d = docx.Document(); d.add_heading('Báo cáo thử nghiệm khôi phục', 1)
for i in range(120): d.add_paragraph(f'Đoạn số {i}: Công trình nhà máy, vật liệu đá, kết cấu thép, mái và tường bao. ' * 3)
t = d.add_table(rows=6, cols=4); t.style = 'Table Grid'
for r in range(6):
    for c in range(4): t.cell(r, c).text = f'ô {r},{c}'
bio = io.BytesIO(); im.save(bio, 'PNG'); bio.seek(0); d.add_picture(bio, width=docx.shared.Inches(4))
d.add_paragraph('CUỐI TÀI LIỆU – dòng này phải còn.')
d.save(f'{out}/van-ban.docx')
# xlsx
import openpyxl
wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Dự toán'
ws.append(['Hạng mục', 'Số lượng', 'Đơn giá', 'Thành tiền'])
for i in range(2000): ws.append([f'Hạng mục {i}', i % 17 + 1, 1000 + i, f'=B{i+2}*C{i+2}'])
ws2 = wb.create_sheet('Ghi chú'); ws2['A1'] = 'Bảng thứ hai'
wb.save(f'{out}/bang-tinh.xlsx')
# pptx
import pptx
from pptx.util import Inches
p = pptx.Presentation()
for i in range(4):
    s = p.slides.add_slide(p.slide_layouts[1]); s.shapes.title.text = f'Slide {i+1}'; s.placeholders[1].text = 'Nội dung slide ' * 20
    bio = io.BytesIO(); photo(320, 240).save(bio, 'JPEG'); bio.seek(0); s.shapes.add_picture(bio, Inches(1), Inches(4), width=Inches(3))
p.save(f'{out}/trinh-bay.pptx')
# pdf (nhiều trang, nén)
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
c = canvas.Canvas(f'{out}/ban-ve.pdf', pagesize=A4, pageCompression=1)
c.setTitle('Mau PDF')
for pg in range(8):
    c.setFont('Helvetica', 14); c.drawString(60, 780, f'Trang {pg+1} cua tai lieu thu nghiem')
    for k in range(40): c.drawString(60, 740 - k * 16, f'Dong {k} - noi dung mau cua trang {pg+1} khoi phuc file')
    c.drawInlineImage(im.resize((200, 150)), 330, 100)
    c.showPage()
c.save()
# pdf có ObjStm + xref stream (cần pikepdf, tùy chọn)
try:
    import pikepdf
    pikepdf.open(f'{out}/ban-ve.pdf').save(f'{out}/ban-ve-objstm.pdf', object_stream_mode=pikepdf.ObjectStreamMode.generate)
except Exception as e: print('bỏ qua pdf objstm:', e)
# dxf
lines = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1027', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES']
for i in range(300): lines += ['0', 'LINE', '8', '0', '10', str(i), '20', '0.0', '30', '0.0', '11', str(i + 5), '21', '7.5', '31', '0.0']
lines += ['0', 'ENDSEC', '0', 'EOF']
open(f'{out}/mat-bang.dxf', 'w').write('\n'.join(lines) + '\n')
# psd (RGB 8-bit, RLE composite + thumbnail resource) tối giản
def psd(path, w=200, h=150, rle=True):
    im2 = photo(w, h).convert('RGB'); px = im2.tobytes()
    chans = [px[i::3] for i in range(3)]
    hdr = b'8BPS' + struct.pack('>H', 1) + b'\0' * 6 + struct.pack('>HIIHH', 3, h, w, 8, 3)
    cm = struct.pack('>I', 0)
    bio = io.BytesIO(); im2.resize((80, 60)).save(bio, 'JPEG'); jpg = bio.getvalue()
    th = struct.pack('>IIIIIIHH', 1, 80, 60, 80 * 3, 80 * 60 * 3, len(jpg), 24, 1) + jpg
    if len(th) % 2: th += b'\0'
    res = b'8BIM' + struct.pack('>H', 0x040C) + b'\0\0' + struct.pack('>I', len(th)) + th
    ir = struct.pack('>I', len(res)) + res
    lm = struct.pack('>I', 0)
    if rle:
        rows = []; counts = []
        for ch in chans:
            for y in range(h):
                row = ch[y * w:(y + 1) * w]; enc = bytearray()
                i = 0
                while i < w:
                    j = i
                    while j + 1 < w and row[j + 1] == row[i] and j - i < 127: j += 1
                    if j > i: enc += bytes([257 - (j - i + 1)]) + bytes([row[i]]); i = j + 1
                    else:
                        k = i
                        while k + 1 < w and (k + 2 >= w or row[k + 1] != row[k + 2]) and k - i < 127: k += 1
                        enc += bytes([k - i]) + row[i:k + 1]; i = k + 1
                rows.append(bytes(enc)); counts.append(len(enc))
        img = struct.pack('>H', 1) + b''.join(struct.pack('>H', c) for c in counts) + b''.join(rows)
    else:
        img = struct.pack('>H', 0) + b''.join(chans)
    open(path, 'wb').write(hdr + cm + ir + lm + img)
psd(f'{out}/anh-rle.psd'); psd(f'{out}/anh-raw.psd', rle=False)
# DWG giả (AC1027) có preview PNG nhúng đúng cấu trúc
import hashlib
bio = io.BytesIO(); im.resize((160, 120)).save(bio, 'PNG'); prev = bio.getvalue()
body = bytearray(random.randbytes(60000))
hdr = bytearray(b'AC1027' + b'\0' * 7 + b'\0' * 400)
seek = 1024
hdr_len = len(hdr)
blob = b'\x1f\x25\x6d\x07\xd4\x36\x28\x28\x9d\x57\xca\x3f\x9d\x44\x10\x2b' + struct.pack('<I', 0) + bytes([1]) + bytes([6]) + struct.pack('<II', 0, 0)
ppos = seek + 16 + 4 + 1 + 9 + 16
blob = b'\x1f\x25\x6d\x07\xd4\x36\x28\x28\x9d\x57\xca\x3f\x9d\x44\x10\x2b' + struct.pack('<I', len(prev) + 30) + bytes([1]) + bytes([6]) + struct.pack('<II', ppos, len(prev)) + b'\0' * 0
full = bytearray(hdr) + bytearray(seek - len(hdr)) + bytearray(blob) + bytearray(prev) + body
struct.pack_into('<I', full, 13, seek)
open(f'{out}/ban-ve.dwg', 'wb').write(bytes(full))
# SKP giả: tiêu đề UTF-16 + thumbnail PNG + dữ liệu
skp = b'\xff\xfe\xff\x0e' + 'SketchUp Model'.encode('utf-16le') + '{22.0.354}'.encode('utf-16le') + b'\0' * 200 + prev + bytes(random.randbytes(80000))
open(f'{out}/mo-hinh.skp', 'wb').write(skp)
# RAW giả (DNG): TIFF nhỏ + 2 JPEG nhúng
bio = io.BytesIO(); photo(1200, 800).save(bio, 'JPEG', quality=85); big = bio.getvalue()
bio = io.BytesIO(); photo(256, 170).save(bio, 'JPEG'); small = bio.getvalue()
t = bytearray(b'II*\0' + struct.pack('<I', 8) + struct.pack('<H', 3))
t += struct.pack('<HHII', 256, 4, 1, 4000) + struct.pack('<HHII', 257, 4, 1, 3000) + struct.pack('<HHII', 259, 3, 1, 7) + b'\0\0' + struct.pack('<I', 0)
t = bytes(t) + b'\0' * 4000 + small + b'\0' * 100 + big + bytes(random.randbytes(200000))
open(f'{out}/anh-may.dng', 'wb').write(t)
# CFB (OLE) tối giản kiểu Revit
def cfb(streams):
    SS = 512; sectors = []; ents = []
    def put(data):
        start = len(sectors); n = max(1, (len(data) + SS - 1) // SS)
        for i in range(n): sectors.append(data[i * SS:(i + 1) * SS].ljust(SS, b'\0'))
        return start
    infos = []
    for name, data in streams: infos.append((name, put(data), len(data)))
    dirents = []
    def ent(name, typ, left, right, child, start, size):
        nb = name.encode('utf-16le') + b'\0\0'
        e = nb.ljust(64, b'\0') + struct.pack('<HBB', len(nb), typ, 1) + struct.pack('<III', left, right, child) + b'\0' * 16 + b'\0' * 4 + b'\0' * 16 + struct.pack('<IQ', start, size)[0:4] + struct.pack('<Q', size)
        e = nb.ljust(64, b'\0') + struct.pack('<HBB', len(nb), typ, 1) + struct.pack('<III', left, right, child) + b'\0' * 16 + struct.pack('<I', 0) + b'\0' * 16 + struct.pack('<I', start) + struct.pack('<Q', size)
        return e
    n = len(infos); dirents.append(ent('Root Entry', 5, 0xFFFFFFFF, 0xFFFFFFFF, 1 if n else 0xFFFFFFFF, 0xFFFFFFFE, 0))
    for i, (nm, st, sz) in enumerate(infos): dirents.append(ent(nm, 2, 0xFFFFFFFF, i + 2 if i + 1 < n else 0xFFFFFFFF, 0xFFFFFFFF, st, sz))
    while len(dirents) % 4: dirents.append(b'\0' * 128)
    dstart = put(b''.join(dirents)); nd = len(sectors) - dstart
    total = len(sectors); fat_entries = []
    nfat = 1
    while nfat * 128 < total + nfat: nfat += 1
    fat = [0xFFFFFFFF] * (nfat * 128)
    def chain(start, count):
        for i in range(count): fat[start + i] = start + i + 1 if i + 1 < count else 0xFFFFFFFE
    for nm, st, sz in infos: chain(st, max(1, (sz + SS - 1) // SS))
    chain(dstart, nd)
    fatstart = len(sectors)
    for i in range(nfat): fat[fatstart + i] = 0xFFFFFFFD
    fatsec = struct.pack('<%dI' % len(fat), *fat)
    for i in range(nfat): sectors.append(fatsec[i * SS:(i + 1) * SS])
    header = b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1' + b'\0' * 16 + struct.pack('<HHHHH', 0x3E, 3, 0xFFFE, 9, 6) + b'\0' * 6 + struct.pack('<IIIIIIIII', 0, nfat, dstart, 0, 4096, 0xFFFFFFFE, 0, 0xFFFFFFFE, 0)
    difat = [fatstart + i for i in range(nfat)] + [0xFFFFFFFF] * (109 - nfat)
    header += struct.pack('<109I', *difat)
    return header.ljust(512, b'\0') + b''.join(sectors)
bfi = ('Worksharing: Not enabled\nUsername: nguyen\nCentral Model Path: \nFormat: 2022\nBuild: 20210224_1515(x64)\nLast Save Path: D:\\DuAn\\NhaMay.rvt\nOpen Workset Default: 1').encode('utf-16le')
bio = io.BytesIO(); photo(300, 200).save(bio, 'PNG')
open(f'{out}/nha-may.rvt', 'wb').write(cfb([('BasicFileInfo', bfi), ('RevitPreview4.0', b'\x00' * 16 + bio.getvalue()), ('Formats', bytes(random.randbytes(30000))), ('Global', bytes(random.randbytes(900000)))]))
print('Đã tạo mẫu ở', out, sorted(os.listdir(out)))

# zip thường (kho bản vẽ: nhiều file kiểu khác nhau, có nén và lưu thẳng)
import zipfile as _zf, os as _os
with _zf.ZipFile(f'{out}/ho-so.zip', 'w') as z:
    z.writestr('ghi-chu.txt', ('Ghi chú dự án\n' * 400), _zf.ZIP_DEFLATED)
    z.writestr('bang/du-lieu.csv', '\n'.join('%d,%d,ten %d' % (i, i * i, i) for i in range(3000)), _zf.ZIP_DEFLATED)
    z.write(f'{out}/anh.jpg', 'anh/anh.jpg', _zf.ZIP_STORED)
    z.write(f'{out}/ban-ve.pdf', 'pdf/ban-ve.pdf', _zf.ZIP_DEFLATED)
    z.write(f'{out}/mat-bang.dxf', 'cad/mat-bang.dxf', _zf.ZIP_DEFLATED)

# ifc (STEP text, kiểu BIM): có tham chiếu chéo giữa các đối tượng
L = ["ISO-10303-21;", "HEADER;", "FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');", "FILE_NAME('mau.ifc','2026-12-22T10:00:00',('Tac gia'),('To chuc'),'KP','KP','');", "FILE_SCHEMA(('IFC4'));", "ENDSEC;", "DATA;", "#1=IFCPROJECT('0YvctVUKr0kugbFTf53O9L',#2,'Du an mau',$,$,$,$,$,$);", "#2=IFCOWNERHISTORY($,$,$,$,$,$,$,0);"]
for i in range(3, 2003):
    L.append("#%d=IFCWALL('%022d',#2,'Tuong %d',$,$,#%d,$,$,$);" % (i, i, i, max(2, i - 1)))
L += ["ENDSEC;", "END-ISO-10303-21;"]
open(f'{out}/mo-hinh.ifc', 'w').write('\n'.join(L) + '\n')

# pdf tiếng Việt: font nhúng TTF -> chữ lưu bằng mã glyph (Identity-H), chỉ đọc lại được nhờ bảng ToUnicode
try:
    from reportlab.pdfgen import canvas as _cv
    from reportlab.pdfbase import pdfmetrics as _pm
    from reportlab.pdfbase.ttfonts import TTFont as _TT
    _pm.registerFont(_TT('DJV', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
    c = _cv.Canvas(f'{out}/ho-so-tieng-viet.pdf')
    for pg in range(8):
        c.setFont('DJV', 11)
        c.drawString(60, 780, f'Thuyết minh thiết kế – trang {pg+1}')
        for k in range(40): c.drawString(60, 750 - k * 16, f'Dòng {k}: nhà máy kết cấu thép, mái tôn, tường bao che – trang {pg+1}')
        c.showPage()
    c.save()
except Exception as e:
    print('bỏ qua pdf tiếng Việt:', e)

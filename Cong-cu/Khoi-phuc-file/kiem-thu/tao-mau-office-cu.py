#!/usr/bin/env python3
"""Tạo mẫu .doc/.xls/.ppt THẬT (đời 97-2003) bằng LibreOffice, kèm chữ gốc (goc.json).
Dùng: python3 tao-mau-office-cu.py [thư mục ra=/tmp/kp-office] [thư mục có docx/xlsx/pptx sẵn=/tmp/kp-mau7]"""
import json, os, random, shutil, subprocess, sys, unicodedata, datetime
import docx, openpyxl, pptx
from PIL import Image

ra = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-office'
co = sys.argv[2] if len(sys.argv) > 2 else '/tmp/kp-mau7'
src = os.path.join(ra, 'nguon'); os.makedirs(src, exist_ok=True)

# VNI-Windows: nguyên âm gốc + dấu rời (dựng theo quy tắc, độc lập với mã JS)
TONE = {'\u0301': 0, '\u0300': 1, '\u0309': 2, '\u0303': 3, '\u0323': 4}
def vni(s):
    out = ''
    for ch in s:
        d = unicodedata.normalize('NFD', ch); base = d[0]; marks = d[1:]; up = base.isupper(); b = base.lower()
        f = (lambda x: x.upper()) if up else (lambda x: x)
        if ch in 'đĐ': out += f('ñ'); continue
        tone = next((TONE[m] for m in marks if m in TONE), None)
        hat, br, horn = '\u0302' in marks, '\u0306' in marks, '\u031b' in marks
        if b not in 'aeiouy' or (tone is None and not (hat or br or horn)): out += ch; continue
        if b == 'i': out += f('íìæóò'[tone]); continue
        if b == 'y' and tone == 4: out += f('î'); continue
        if horn: b = 'ô' if b == 'o' else 'ö'; m = '' if tone is None else 'ùøûõï'[tone]
        elif hat: m = 'â' if tone is None else 'áàåãä'[tone]
        elif br: m = 'ê' if tone is None else 'éèúüë'[tone]
        else: m = 'ùøûõï'[tone]
        out += f(b) + (f(m) if m else '')
    return out
def tcvn(s):  # qua iconv TCVN5712-1 (phần chữ thường trùng TCVN3/ABC)
    return subprocess.run(['iconv', '-f', 'UTF-8', '-t', 'TCVN5712-1'], input=s.encode(), capture_output=True, check=True).stdout.decode('latin-1')

CAU = ['Thuyết minh đồ án chung cư, tầng trệt bố trí thương mại và nhà để xe.',
       'Mặt đứng hướng đông nam dùng lam che nắng, gạch thông gió và cây xanh.',
       'Diện tích sàn điển hình khoảng 850 mét vuông, mật độ xây dựng 40 phần trăm.',
       'Đường nội bộ rộng sáu mét, bảo đảm xe chữa cháy tiếp cận được mọi khối nhà.',
       'Kết cấu khung bê tông cốt thép, móng cọc ép, sàn phẳng có mũ cột.',
       'Hồ sơ gồm mặt bằng, mặt cắt, phối cảnh và bảng thống kê vật liệu hoàn thiện.',
       'Những thay đổi được ghi vào sổ nhật ký công trường mỗi ngày.',
       'Chủ đầu tư yêu cầu nghiệm thu từng hạng mục trước khi chuyển bước tiếp theo.']
# đoạn đủ dài để luồng nằm ở FAT thường (>4 KB) và cắt/phá có ý nghĩa
rng = random.Random(7)
doan = ['Mục %d: %s %s' % (i + 1, CAU[i % len(CAU)], CAU[rng.randrange(len(CAU))]) for i in range(60)]
# TCVN3 không có chữ hoa có dấu: bỏ hoa (trừ Đ)
doan_tc = [''.join(c if c.isascii() or c == 'Đ' else c.lower() for c in s) for s in doan]
BANG = {'uni': (lambda s: s, doan), 'vni': (vni, doan), 'tcvn3': (tcvn, doan_tc)}

img = Image.new('RGB', (240, 160)); img.putdata([(x % 256, y % 256, (x * y) % 256) for y in range(160) for x in range(240)])
jpg, png = os.path.join(src, 'anh.jpg'), os.path.join(src, 'anh.png'); img.save(jpg, quality=92); img.rotate(180).save(png)

goc = {}
files = []
for ten, (enc, goc_u) in BANG.items():
    d = docx.Document()
    for s in goc_u: d.add_paragraph(enc(s))
    d.add_picture(jpg); d.save(os.path.join(src, 'van-ban-%s.docx' % ten))
    goc['van-ban-%s.doc' % ten] = {'dong': goc_u, 'ma': None if ten == 'uni' else ten, 'anh': 1}
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'KhoiLuong'; o = []
    ws.append([enc('Tên hạng mục' if ten != 'tcvn3' else 'tên hạng mục'), enc('Số lượng' if ten != 'tcvn3' else 'số lượng'), 'Ngay'])
    o.append(['Tên hạng mục' if ten != 'tcvn3' else 'tên hạng mục', 'Số lượng' if ten != 'tcvn3' else 'số lượng', 'Ngay'])
    for i, s in enumerate(goc_u):
        n = i * 3 + 0.25 if i % 2 else i * 7
        ngay = datetime.date(2011, 1, 1) + datetime.timedelta(days=i * 31)
        ws.append([enc(s), n, ngay]); ws.cell(ws.max_row, 3).number_format = 'yyyy-mm-dd'
        o.append([s, ('%g' % n), ngay.isoformat()])
    w2 = wb.create_sheet('Phu'); w2['A1'] = 1234567; w2['B2'] = -0.5; w2['C3'] = 'xong, "het"'; w2['D4'] = '=A1*2'
    wb.save(os.path.join(src, 'bang-%s.xlsx' % ten))
    goc['bang-%s.xls' % ten] = {'o': o, 'phu': [['1234567', '', '', ''], ['', '-0.5', '', ''], ['', '', 'xong, "het"', ''], ['', '', '', '2469134']], 'ma': None if ten == 'uni' else ten}
    p = pptx.Presentation(); sl = []
    for i in range(12):
        s = p.slides.add_slide(p.slide_layouts[1]); a, b = goc_u[i * 2], goc_u[i * 2 + 1]
        s.shapes.title.text = enc(a); s.placeholders[1].text = enc(b); sl.append([a, b])
        if i == 0:
            tb = s.shapes.add_textbox(0, 0, 3000000, 500000); tb.text_frame.text = enc(goc_u[40]); sl[0].append(goc_u[40]); s.shapes.add_picture(png, 100, 100)
    p.save(os.path.join(src, 'slide-%s.pptx' % ten))
    goc['slide-%s.ppt' % ten] = {'slide': sl, 'ma': None if ten == 'uni' else ten, 'anh': 1}
    files += ['van-ban-%s.docx' % ten, 'bang-%s.xlsx' % ten, 'slide-%s.pptx' % ten]

for f in ['van-ban-giau.docx', 'bang-tinh-giau.xlsx', 'trinh-bay-giau.pptx']:
    if os.path.exists(os.path.join(co, f)): shutil.copy(os.path.join(co, f), os.path.join(src, f)); files.append(f)

def doi(f, fmt, out=None):
    subprocess.run(['soffice', '--headless', '--convert-to', fmt, '--outdir', out or ra, os.path.join(src, f)], check=True, capture_output=True)
for f in files:
    ext = f.rsplit('.', 1)[1][:3]
    doi(f, {'doc': 'doc:MS Word 97', 'xls': 'xls:MS Excel 97', 'ppt': 'ppt:MS PowerPoint 97'}[ext])
# LibreOffice 24 không xuất được BIFF5: phần BIFF5 được kiểm bằng luồng dựng tay trong kiem-office-cu.js
json.dump(goc, open(os.path.join(ra, 'goc.json'), 'w'), ensure_ascii=False)
print('\n'.join(sorted('%s %d' % (f, os.path.getsize(os.path.join(ra, f))) for f in os.listdir(ra) if f.endswith(('.doc', '.xls', '.ppt')))))

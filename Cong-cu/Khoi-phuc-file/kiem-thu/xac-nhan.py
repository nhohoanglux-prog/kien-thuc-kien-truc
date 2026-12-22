#!/usr/bin/env python3
"""Mở các file khôi phục bằng THƯ VIỆN THẬT (python-docx, openpyxl, python-pptx, pypdf, pdfium, Pillow) để có bằng chứng.
Dùng: python3 xac-nhan.py /tmp/kp-ra [lọc]   → in bảng, ghi ketqua.md"""
import sys, os, json, io, warnings
warnings.filterwarnings('ignore')
ra = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-ra'
loc = sys.argv[2] if len(sys.argv) > 2 else ''
man = json.load(open(os.path.join(ra, 'manifest.json')))
from PIL import Image, ImageFile
def chk_docx(f):
    import docx
    d = docx.Document(f); n = len(d.paragraphs)
    last = d.paragraphs[-1].text if n else ''
    return 'mở được; %d đoạn, %d bảng, cuối="%s"' % (n, len(d.tables), last[:20]), n
def chk_xlsx(f):
    import openpyxl
    wb = openpyxl.load_workbook(f); ws = wb.worksheets[0]
    return 'mở được; %d sheet, %d dòng sheet1' % (len(wb.worksheets), ws.max_row), ws.max_row
def chk_pptx(f):
    import pptx
    p = pptx.Presentation(f); return 'mở được; %d slide' % len(p.slides), len(p.slides)
def chk_pdf(f):
    import pypdfium2 as pdfium
    pdf = pdfium.PdfDocument(f); n = len(pdf)
    txt = pdf[n - 1].get_textpage().get_text_range()[:40].replace('\n', ' ') if n else ''
    pdf[0].render(scale=0.3)
    return 'mở được (pdfium); %d trang, cuối: "%s"' % (n, txt), n
def chk_pdf_pypdf(f):
    import pypdf
    r = pypdf.PdfReader(f, strict=False); n = len(r.pages); r.pages[0].extract_text(); return 'pypdf %d trang' % n, n
def chk_img(f):
    ImageFile.LOAD_TRUNCATED_IMAGES = False
    im = Image.open(f); im.load(); return 'giải mã trọn vẹn %dx%d %s' % (im.size[0], im.size[1], im.mode), im.size[1]
def chk_img_partial(f):
    ImageFile.LOAD_TRUNCATED_IMAGES = True
    im = Image.open(f); im.load(); return 'ảnh %dx%d' % im.size, im.size[1]
def chk_zip(f):
    import zipfile
    z = zipfile.ZipFile(f); bad = z.testzip(); n = len(z.namelist())
    if bad: raise Exception('mục hỏng CRC: ' + bad)
    return 'mở được; %d mục, CRC đều khớp' % n, n
def chk_zip_loose(f):
    import zipfile
    z = zipfile.ZipFile(f); n = len(z.namelist()); return 'mở được; %d mục (một số mục có thể lệch CRC)' % n, n
def chk_ifc(f):
    t = open(f, encoding='latin1').read(); import re
    ids = set(re.findall(r'^#(\d+)=', t, re.M)); refs = set(re.findall(r'#(\d+)', ''.join(l.split('=', 1)[1] for l in t.splitlines() if l.startswith('#') and '=' in l)))
    miss = refs - ids
    if not t.rstrip().endswith('END-ISO-10303-21;') or 'ENDSEC;' not in t: raise Exception('thiếu phần kết')
    if miss: raise Exception('%d tham chiếu treo' % len(miss))
    return 'cấu trúc STEP khép kín, %d đối tượng, 0 tham chiếu treo' % len(ids), len(ids)
CH = {'ifc': chk_ifc, 'zip': chk_zip, 'zipl': chk_zip_loose, 'docx': chk_docx, 'xlsx': chk_xlsx, 'pptx': chk_pptx, 'pdf': chk_pdf, 'img': chk_img, 'imgp': chk_img_partial, 'pdf2': chk_pdf_pypdf}
rows = []; okc = 0; tot = 0
for r in man:
    if loc and loc not in r['id']: continue
    kt = r.get('kiemTra')
    if not kt or not r['outs']:
        rows.append((r['id'], r['mota'], 'không có file sửa' if not r['outs'] else '', r.get('suckhoe', ''), '')); continue
    for o in r['outs']:
        if not o['file'].lower().endswith(('.docx', '.xlsx', '.pptx', '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tif', '.tiff', '.webp', '.zip', '.ifc')):
            rows.append((r['id'], r['mota'], os.path.basename(o['file']), '(không có bộ mở tự động)', '')); continue
        tot += 1
        fn = o['file']
        try:
            msgs = []
            for k in (kt if isinstance(kt, list) else [kt]):
                m, n = CH[k](fn); msgs.append(m)
            res = '✅ ' + ' | '.join(msgs); okc += 1
        except Exception as e:
            res = '❌ KHÔNG mở được: ' + str(e)[:100]
        rows.append((r['id'], r['mota'], os.path.basename(fn), res, '%s%%' % o['tin']))
with open(os.path.join(ra, 'ketqua.md'), 'w') as f:
    f.write('| Ca | Mô tả | File ra | Kết quả mở bằng thư viện thật | Tin cậy |\n|---|---|---|---|---|\n')
    for r in rows: f.write('| ' + ' | '.join(str(x) for x in r) + ' |\n')
for r in rows: print(' · '.join(str(x) for x in r))
print('\nMở được %d/%d file khôi phục' % (okc, tot))

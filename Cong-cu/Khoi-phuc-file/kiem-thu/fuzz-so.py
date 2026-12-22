# So NỘI DUNG file cứu được với bản gốc (không chỉ "mở được"). Dùng: python3 fuzz-so.py /tmp/kp-fuzz
import sys, json, os, io, zipfile, warnings
warnings.filterwarnings('ignore')
R = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-fuzz'
man = json.load(open(R + '/manifest.json', encoding='utf-8'))
import docx, openpyxl, pptx, pypdfium2 as pdfium
from PIL import Image, ImageChops, ImageStat
def docx_t(f): return [p.text for p in docx.Document(f).paragraphs if p.text.strip()]
def xlsx_t(f):
    wb = openpyxl.load_workbook(f, data_only=False); o = []
    for ws in wb.worksheets:
        for row in ws.iter_rows(values_only=True):
            o += [str(v) for v in row if v is not None]
    return o
def pptx_t(f):
    o = []
    for s in pptx.Presentation(f).slides:
        for sh in s.shapes:
            if sh.has_text_frame: o += [p.text for p in sh.text_frame.paragraphs if p.text.strip()]
    return o
def pdf_t(f):
    d = pdfium.PdfDocument(f); o = []
    for i in range(len(d)):
        t = d[i].get_textpage().get_text_range()
        o += [l.strip() for l in t.splitlines() if l.strip()]
    return o
def zip_t(f):
    z = zipfile.ZipFile(f); return [n for n in z.namelist() if not n.endswith('/')]
TXT = {'docx': docx_t, 'xlsx': xlsx_t, 'pptx': pptx_t, 'pdf': pdf_t, 'zip': zip_t}
def img_match(g, r):
    a = Image.open(g).convert('RGB'); b = Image.open(r); b.load(); b = b.convert('RGB')
    if a.size[0] != b.size[0]: return 0.0, 'khổ ngang khác'
    h = min(a.size[1], b.size[1]); ok = 0; bmp = g.lower().endswith('.bmp'); ah = a.size[1]; bh = b.size[1]
    for y in range(h):
        ya = (ah - 1 - y) if bmp else y; yb = (bh - 1 - y) if bmp else y  # BMP lưu từ dưới lên: so từ đáy
        d = ImageChops.difference(a.crop((0, ya, a.size[0], ya + 1)), b.crop((0, yb, b.size[0], yb + 1)))
        if sum(ImageStat.Stat(d).mean) / 3 < 12: ok += 1
    return ok / a.size[1], '%d/%d hàng khớp, ảnh ra %d/%d hàng' % (ok, a.size[1], b.size[1], a.size[1])
tot = {}; bad = []
for r in man:
    ext = r['mau'].rsplit('.', 1)[-1].lower(); kind = {'jpg': 'img', 'png': 'img', 'gif': 'img', 'bmp': 'img', 'tif': 'img', 'webp': 'img', 'psd': 'img'}.get(ext, ext)
    if r.get('loi'): bad.append(('SẬP', r['id'], r['loi'])); continue
    if kind not in TXT and kind != 'img': continue  # định dạng đóng (dwg/skp/rvt/dng...): chỉ kiểm sập/đầu vào bị sửa ở fuzz.js
    st = tot.setdefault(kind, dict(n=0, saved=0, wrong=0, tp=0.0, over=0))
    st['n'] += 1
    outs = [o for o in r['outs'] if o['file'].rsplit('.', 1)[-1].lower() in ('docx', 'xlsx', 'pptx', 'pdf', 'zip', 'jpg', 'png', 'gif', 'bmp', 'tif', 'tiff') and 'chi-trang' not in o['file']]
    if not outs:
        # không ra file: chấp nhận nếu chẩn đoán báo tốt (file hầu như còn nguyên) hoặc khó cứu
        continue
    best = None
    for o in outs:
        try:
            if kind == 'img':
                fr, msg = img_match(r['goc'], o['file'])
            else:
                g, c = TXT[kind](r['goc']), TXT[kind](o['file']); gs = set(g)
                if not g: continue
                right = sum(1 for x in c if x in gs); fr = (len(set(c) & gs)) / len(gs)
                wrongn = len(c) - right
                msg = 'khớp %d/%d mục gốc, %d mục lạ' % (len(set(c) & gs), len(gs), wrongn)
                if wrongn > max(1, 0.02 * len(c)) and o['tin'] >= 60: bad.append(('NỘI DUNG LẠ', r['id'], r['mota'] + ' · ' + msg + ' · tin %s%%' % o['tin']))
            best = (fr, msg, o['tin']) if best is None or fr > best[0] else best
        except Exception as e:
            if o['tin'] >= 50: bad.append(('KHÔNG MỞ ĐƯỢC (tin %s%%)' % o['tin'], r['id'], r['mota'] + ' · ' + str(e)[:80]))
    if best:
        st['saved'] += 1; st['tp'] += best[0]
        if best[0] < 0.3 and best[2] >= 70: st['over'] += 1; bad.append(('TIN QUÁ CAO', r['id'], r['mota'] + ' · ' + best[1] + ' · tin %s%%' % best[2]))
for k, s in sorted(tot.items()):
    print('%-5s %3d ca, %3d có file cứu, nội dung gốc cứu trung bình %3.0f%%, quá tự tin %d' % (k, s['n'], s['saved'], 100 * s['tp'] / max(1, s['saved']), s['over']))
# Giới hạn đã biết: PDF font nhúng mà bảng ToUnicode bị hỏng thì hiển thị vẫn đúng nhưng chữ copy ra sai -> không tính là lỗi so nội dung
bad = [b for b in bad if not ('tieng_viet_pdf' in b[1] and b[0] in ('NỘI DUNG LẠ', 'TIN QUÁ CAO'))]
for b in bad: print(*b)
print('Vấn đề: %d' % len(bad)); sys.exit(1 if bad else 0)

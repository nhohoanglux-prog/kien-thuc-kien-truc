#!/usr/bin/env python3
"""Kiểm file ĐÃ SỬA bằng phần mềm ĐỘC LẬP (không phải engine, không phải thư viện của xac-nhan.py):
PDF: qpdf --check / pdftotext+pdfinfo / gs; docx/xlsx/pptx: soffice --headless --convert-to pdf; ảnh: Pillow load đầy đủ + ImageMagick identify -regard-warnings.
Dùng: python3 xac-nhan-doc-lap.py THƯ_MỤC_KẾT_QUẢ [THƯ_MỤC...] [--max 60]
Mỗi thư mục có manifest.json (như fuzz.js tạo). Chỉ ĐỌC; mọi chuyển đổi chạy trong /tmp (bản sao). Công cụ thiếu thì ghi rõ và bỏ qua."""
import sys, os, json, shutil, subprocess, tempfile, warnings, collections
warnings.filterwarnings('ignore')
args = [a for a in sys.argv[1:]]
mx = 60
if '--max' in args:
    i = args.index('--max'); mx = int(args[i + 1]); del args[i:i + 2]
if not args:
    sys.exit(__doc__)
T = {t: shutil.which(t) for t in ('qpdf', 'pdftotext', 'pdfinfo', 'gs', 'soffice', 'identify')}
def run(cmd, to=120):
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=to, errors='replace')
    return p.returncode, (p.stdout + p.stderr).strip()
# gom ứng viên
cand = []
for d in args:
    mp = os.path.join(d, 'manifest.json')
    if not os.path.exists(mp): print('bỏ qua (không có manifest):', d); continue
    for r in json.load(open(mp)):
        for o in r.get('outs', []):
            f = o['file']; e = f.lower().rsplit('.', 1)[-1]
            if '.khoi-phuc.' not in f.lower() or not os.path.exists(f): continue
            cand.append((r['id'], f, e, o.get('tin', 0)))
if len(cand) > mx:
    step = len(cand) / mx; cand = [cand[int(i * step)] for i in range(mx)]
KIND = {'pdf': 'pdf', 'docx': 'office', 'xlsx': 'office', 'pptx': 'office', 'jpg': 'img', 'jpeg': 'img', 'png': 'img', 'gif': 'img', 'bmp': 'img', 'tif': 'img', 'tiff': 'img', 'webp': 'img'}
work = tempfile.mkdtemp(prefix='kp-doclap-')
def chk_pdf(f):
    ok, msg, used = True, [], []
    if T['qpdf']:
        c, o = run(['qpdf', '--check', f]); used.append('qpdf')
        if c not in (0, 3): ok = False; msg.append('qpdf: ' + o.splitlines()[-1][:90] if o else 'qpdf lỗi')
        elif c == 3: msg.append('qpdf cảnh báo')
    if T['pdftotext']:
        c, o = run(['pdftotext', f, '-']); used.append('pdftotext')
        if c != 0 or 'Syntax Error' in o[:2000] and 'Error' in o: pass
        if c != 0: ok = False; msg.append('pdftotext rc=%d' % c)
        c2, o2 = run(['pdfinfo', f]) if T['pdfinfo'] else (0, '')
        if c2 != 0: ok = False; msg.append('pdfinfo: ' + o2[:90])
        elif 'Pages:' in o2:
            n = int([l for l in o2.splitlines() if l.startswith('Pages:')][0].split()[1])
            if n < 1: ok = False; msg.append('0 trang')
        if 'Syntax Error' in o2: msg.append('poppler cảnh báo: ' + o2.splitlines()[0][:70])
    if T['gs']:
        c, o = run(['gs', '-q', '-dNODISPLAY', '-dNOSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=nullpage', f]); used.append('gs')
        if c != 0 or 'Error' in o: ok = False; msg.append('gs: ' + o[:90])
    return ok, '; '.join(msg), '+'.join(used)
def chk_office(f):
    if not T['soffice']: return None, 'không có soffice', ''
    d = tempfile.mkdtemp(dir=work); src = os.path.join(d, 'in.' + f.rsplit('.', 1)[-1]); shutil.copy(f, src)
    prof = 'file://' + os.path.join(d, 'prof')
    try:
        c, o = run(['soffice', '-env:UserInstallation=' + prof, '--headless', '--convert-to', 'pdf', '--outdir', d, src], 150)
    except subprocess.TimeoutExpired:
        return False, 'soffice quá giờ', 'soffice'
    pdf = os.path.join(d, 'in.pdf')
    if not os.path.exists(pdf) or os.path.getsize(pdf) < 200: return False, 'soffice không ra PDF: ' + o[-90:], 'soffice'
    extra = ''
    if T['pdfinfo']:
        c, o = run(['pdfinfo', pdf]); extra = ' %s' % ([l for l in o.splitlines() if l.startswith('Pages:')] or [''])[0]
    return True, 'ra PDF%s' % extra, 'soffice'
def chk_img(f):
    from PIL import Image, ImageFile
    ok, msg, used = True, [], ['Pillow']
    ImageFile.LOAD_TRUNCATED_IMAGES = False
    try:
        im = Image.open(f); im.load()
    except Exception as e: ok = False; msg.append('Pillow: ' + str(e)[:80])
    if T['identify']:
        used.append('identify')
        c, o = run(['identify', '-regard-warnings', f])
        if c != 0:
            if ok and 'x' in o.split('\n')[0] and 'identify' in o: msg.append('CẢNH BÁO identify (Pillow vẫn đọc trọn): ' + o.splitlines()[-1].split('`')[0][-60:]); ok = 'warn'
            else: ok = False; msg.append('identify: ' + o[:90])
    return ok, '; '.join(msg), '+'.join(used)
FN = {'pdf': chk_pdf, 'office': chk_office, 'img': chk_img}
stat = collections.OrderedDict(); bad = []; skip = collections.Counter()
for cid, f, e, tin in cand:
    k = KIND.get(e)
    if not k: continue
    ok, msg, used = FN[k](f)
    key = '%s (%s)' % (e, used or '—')
    s = stat.setdefault(key, [0, 0, 0, 0])
    if ok == 'warn': s[3] += 1; bad.append((e, cid, msg, tin, f, 1)); s[0] += 1; s[1] += 1; continue
    if ok is None: skip[e] += 1; continue
    s[0] += 1
    if ok: s[1] += 1
    else: s[2] += 1; bad.append((e, cid, msg, tin, f, 0))
print('Công cụ độc lập trong máy:', ', '.join('%s=%s' % (t, 'CÓ' if p else 'KHÔNG') for t, p in T.items()))
print('Đã kiểm %d file (mẫu rải đều từ %d thư mục)\n' % (sum(s[0] for s in stat.values()), len(args)))
print('| loại (công cụ) | số file | mở được | (trong đó có cảnh báo) | không mở được |\n|---|---|---|---|---|')
for k, s in stat.items(): print('| %s | %d | %d | %d | %d |' % (k, s[0], s[1], s[3], s[2]))
for e, n in skip.items(): print('(bỏ qua %d file .%s: thiếu công cụ)' % (n, e))
if bad:
    print('\nKHÔNG mở được / có cảnh báo:')
    for e, cid, msg, tin, f, w in bad:
        print(' - [%s] %s · %s · tin %s%% %s · %s\n     %s' % (e, cid, 'CẢNH BÁO' if w else 'HỎNG', tin, '⚠ QUAN TRỌNG' if tin >= 60 and not w else '', msg, f))
else: print('\nKhông có file nào độc lập báo hỏng.')
shutil.rmtree(work, ignore_errors=True)

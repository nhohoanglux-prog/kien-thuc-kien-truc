# Kiểm file .van-ban-trich-ra.txt: PDF/Office hỏng phải trích ra được chữ gốc. Chạy: python3 kiem-van-ban.py /tmp/kp-ra
import sys, glob, os
R = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-ra'
want = {'pdfvn-giua-': 'nhà máy kết cấu thép', 'pdf-cut-': 'noi dung mau', 'pdf30-cut-': 'Ho so thiet ke', 'docx-cut-': 'Công trình', 'pptx-cut-': '', 'xlsx-cut-': '---'}
ok = bad = 0
for pre, kw in want.items():
    fs = glob.glob(os.path.join(R, pre + '*', '*.van-ban-trich-ra.txt'))
    if not fs: print('KHÔNG có .txt cho', pre); bad += 1; continue
    for f in fs:
        t = open(f, encoding='utf-8').read()
        if len(t) >= 20 and kw in t: ok += 1
        else: bad += 1; print('SAI', f, len(t))
print('Trích chữ: %d đạt, %d lệch' % (ok, bad)); sys.exit(1 if bad else 0)

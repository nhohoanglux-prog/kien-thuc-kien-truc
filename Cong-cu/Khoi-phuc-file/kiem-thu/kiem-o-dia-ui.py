#!/usr/bin/env python3
"""Nạp ảnh ổ đã format (thật, tạo bằng mkfs) vào giao diện, kiểm danh sách tên file tìm lại. Dùng: python3 kiem-o-dia-ui.py [thư mục ảnh]"""
import os, sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
img = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-disk'
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=d); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []; ok = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, want in [('ntfs-format.img', ['Bao cao tuan.docx', 'phoi-canh-01.jpg', 'ban-ve-tang-1.pdf', 'du-toan.xlsx']), ('fat-format.img', ['phoi-canh-01.jpg', 'ban-ve-tang-1.pdf'])]:
        pg = b.new_page(viewport={'width': 1200, 'height': 900})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:8766/index.html')
        pg.set_input_files('input[type=file]:not([webkitdirectory]) >> nth=1', img + '/' + name)
        pg.wait_for_function('document.querySelectorAll(".kp .it").length>0', timeout=60000)
        pg.wait_for_function('document.querySelector(".kp .prog").style.display=="none"', timeout=120000); pg.wait_for_timeout(1500)
        txt = pg.inner_text('.kp'); banner = pg.inner_text('.kp .verdict.nhe')
        for w in want:
            c = w in txt; ok.append(c); print(('ĐẠT ' if c else 'LỖI '), name, 'thấy tên', w)
        print('   ', banner[:200].replace('\n', ' '))
        pg.screenshot(path='/tmp/kp-shots-odia-%s.png' % name.split('.')[0])
        pg.close()
    b.close()
print('lỗi trang:', errs[:3]); print('KẾT QUẢ', sum(ok), '/', len(ok))

#!/usr/bin/env python3
"""Kiểm gói .zip giữ ĐÚNG cấu trúc thư mục gốc: nạp cả thư mục (có file hỏng ở thư mục con), bấm 'Tải 1 gói .zip', đọc tên trong zip. Dùng: python3 kiem-giu-cau-truc.py <thư mục cây mẫu> (mặc định /tmp/kp-tree)"""
import os, sys, http.server, threading, functools, zipfile
from playwright.sync_api import sync_playwright
tree = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-tree'
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=d); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    pg = b.new_page(accept_downloads=True); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8767/index.html')
    pg.set_input_files('input[webkitdirectory]', tree)
    n = sum(len(f) for _, _, f in os.walk(tree))
    pg.wait_for_function('document.querySelectorAll(".kp .it").length>=%d' % n, timeout=60000)
    pg.wait_for_function('document.querySelector(".kp .prog").style.display=="none"', timeout=120000); pg.wait_for_timeout(1500)
    pg.get_by_text('Chọn mọi file cần sửa').click(); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('.kp .it input[type=checkbox]').forEach(c=>{if(!c.checked)c.click()})"); pg.wait_for_timeout(300)
    with pg.expect_download(timeout=60000) as dl: pg.get_by_text('Tải 1 gói .zip').click()
    path = '/tmp/kp-giu-cau-truc.zip'; dl.value.save_as(path); b.close()
names = zipfile.ZipFile(path).namelist(); print('\n'.join(sorted(names)))
# chỉ file mới đã khôi phục: không báo cáo, không bản phụ, không chép lại bản gốc hỏng; file đúng thư mục con
thua = [x for x in names if x.endswith('.md') or '.khoi-phuc' in x or x.startswith(('_bao-cao', '_ban-phu', '_goc'))]
need = ['kp-tree/Do-an/', 'kp-tree/Thuyet-minh/']
bad = [x for x in need if not any(n.startswith(x) for n in names)]; print('lỗi trang:', errs, '| thừa:', thua, '| thiếu thư mục:', bad)
sys.exit(1 if bad or thua or errs else 0)

#!/usr/bin/env python3
"""Giả lập launcher Windows (cùng giới hạn đọc <= 16 MB/lần của Read-Raw) rồi chạy "Quét ổ đĩa thật" trong giao diện với một ảnh ổ.
Dùng: python3 kiem-o-dia-song.py <ảnh ổ> [số file kỳ vọng tối thiểu]"""
import os, sys, json, http.server, threading, functools, urllib.parse
from playwright.sync_api import sync_playwright
img = sys.argv[1]; want = int(sys.argv[2]) if len(sys.argv) > 2 else 1
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist'); TOK = 'tok123'; calls = {'n': 0, 'max': 0, 'bad': 0}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=d, **k)
    def log_message(s, *a): pass
    def send(s, b, t='application/json', code=200):
        s.send_response(code); s.send_header('Content-Type', t); s.send_header('Content-Length', str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        u = urllib.parse.urlparse(s.path)
        if u.path == '/api/ping': return s.send(json.dumps({'app': True, 'version': 'thử', 'token': TOK}).encode())
        if u.path.startswith('/api/'):
            if s.headers.get('X-KP-Token') != TOK: return s.send(b'sai ma', 'text/plain', 403)
            if u.path == '/api/o-dia': return s.send(json.dumps([{'dev': 'PhysicalDrive9', 'ten': 'Thẻ thử', 'size': os.path.getsize(img)}]).encode())
            if u.path == '/api/doc':
                q = urllib.parse.parse_qs(u.query); off = int(q['off'][0]); n = int(q['len'][0]); calls['n'] += 1; calls['max'] = max(calls['max'], n)
                if n < 1 or n > 16777216 or off < 0: calls['bad'] += 1; return s.send('tham số sai'.encode(), 'text/plain', 500)
                with open(img, 'rb') as f: f.seek(off); return s.send(f.read(n), 'application/octet-stream')
        return super().do_GET()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(viewport={'width': 1200, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto('http://127.0.0.1:8767/index.html')
    pg.get_by_text('Quét ổ đĩa thật').click(); pg.get_by_role('button', name='Quét', exact=True).click()
    pg.wait_for_function('document.querySelectorAll(".kp .it").length>0', timeout=120000)
    pg.wait_for_function('document.querySelector(".kp .prog").style.display=="none"', timeout=600000); pg.wait_for_timeout(2000)
    n = pg.evaluate('document.querySelectorAll(".kp .it").length'); st = pg.inner_text('.kp .status') if pg.query_selector('.kp .status') else ''
    print('các mục:', pg.evaluate('[...document.querySelectorAll(".kp .it")].map(e=>e.innerText.replace(/\\n/g," ").slice(0,90))')); print('mục trong danh sách:', n, '| số lần đọc', calls['n'], 'lớn nhất', calls['max'], 'bị từ chối', calls['bad'], '| lỗi trang', errs[:2]); print(st[:200])
    b.close()
ok = n >= want and calls['bad'] == 0 and not errs; print('ĐẠT' if ok else 'LỖI'); sys.exit(0 if ok else 1)

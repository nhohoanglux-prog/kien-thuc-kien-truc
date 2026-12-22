#!/usr/bin/env python3
"""Kiểm khóa PIN + lịch sử bằng Chrome thật. Dùng: python3 kiem-khoa-lich-su.py  (cần /tmp/kp-mau)"""
import os, glob, http.server, threading, functools
from playwright.sync_api import sync_playwright
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=d)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
files = sorted(glob.glob('/tmp/kp-mau/*'))[:6]; errs = []; ok = []
def chk(name, cond): ok.append(cond); print(('ĐẠT ' if cond else 'LỖI '), name)
def scan(pg):
    pg.set_input_files('input[type=file]:not([webkitdirectory])', files)
    pg.wait_for_function('document.querySelectorAll(".kp .it").length>0', timeout=60000)
    pg.wait_for_function('document.querySelector(".kp .prog").style.display=="none"', timeout=60000); pg.wait_for_timeout(600)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1200, 'height': 900})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:8765/index.html')
    chk('chưa đặt mã thì không khóa', pg.is_visible('text=Đặt mã khóa'))
    pg.click('button:has-text("Đặt mã khóa")'); pg.fill('input[placeholder^="Mã mới"]', '123'); pg.fill('input[placeholder="Nhập lại mã"]', '123'); pg.click('button:has-text("Lưu")')
    chk('mã ngắn bị từ chối', pg.is_visible('text=tối thiểu 6'))
    pg.fill('input[placeholder^="Mã mới"]', 'mat-khau-1'); pg.fill('input[placeholder="Nhập lại mã"]', 'mat-khau-1'); pg.click('button:has-text("Lưu")'); pg.wait_for_timeout(800)
    chk('đặt mã xong là mở khóa', pg.is_visible('text=Đã mở khóa'))
    for i in range(4):
        scan(pg)
        if i < 3: pg.reload(); pg.fill('input[placeholder="Nhập mã khóa"]', 'mat-khau-1'); pg.click('button:has-text("Mở khóa")'); pg.wait_for_timeout(800)
    # lần 4 trong cùng phiên: dùng reload mới để tạo bản ghi riêng -> kiểm đủ 3
    pg.wait_for_timeout(500)
    cnt = pg.evaluate("JSON.parse(localStorage.getItem('kp-sec-ids')).length")
    chk('mỗi lần quét 1 bản, tối đa 3 (đang có %d)' % cnt, cnt == 3)
    raw = pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('kp-sec-h-')).map(k=>localStorage[k]).join('')")
    chk('dữ liệu lưu không chứa tên file dạng rõ', 'anh.bmp' not in raw and 'bao-cao' not in raw and len(raw) > 100)
    pg.click('button:has-text("Lịch sử")'); pg.wait_for_timeout(500)
    chk('xem được lịch sử', pg.is_visible('text=Xem báo cáo'))
    pg.screenshot(path='/tmp/kp-shots-lich-su.png')
    pg.click('button:has-text("Xóa lần này") >> nth=0'); pg.wait_for_timeout(500)
    chk('xóa 1 lần còn 2', pg.evaluate("JSON.parse(localStorage.getItem('kp-sec-ids')).length") == 2)
    pg.click('button:has-text("Khóa ngay")'); pg.wait_for_timeout(300)
    chk('khóa ngay ẩn công cụ', not pg.is_visible('text=Chọn file…') and pg.is_visible('text=Công cụ đang khóa'))
    chk('đã xóa file khỏi bộ nhớ trang', pg.evaluate("document.querySelectorAll('.kp .it').length") == 0)
    for i in range(3):
        pg.fill('input[placeholder="Nhập mã khóa"]', 'sai-roi'); pg.click('button:has-text("Mở khóa")'); pg.wait_for_timeout(700)
    chk('sai 3 lần bị khóa tạm', pg.is_visible('text=khóa tạm') or pg.is_visible('text=Thử lại sau'))
    pg.screenshot(path='/tmp/kp-shots-khoa.png')
    pg.evaluate("(()=>{const k='kp-sec-meta';const m=JSON.parse(localStorage[k]);m.until=0;localStorage[k]=JSON.stringify(m)})()")
    pg.fill('input[placeholder="Nhập mã khóa"]', 'mat-khau-1'); pg.click('button:has-text("Mở khóa")'); pg.wait_for_timeout(800)
    chk('mã đúng mở lại được', pg.is_visible('text=Chọn file…'))
    pg.click('button:has-text("Đổi mã")'); pg.fill('input[placeholder="Mã hiện tại"]', 'mat-khau-1'); pg.fill('input[placeholder^="Mã mới"]', 'mat-khau-2'); pg.click('button:has-text("Lưu")'); pg.wait_for_timeout(1500)
    pg.click('button:has-text("Khóa ngay")'); pg.fill('input[placeholder="Nhập mã khóa"]', 'mat-khau-2'); pg.click('button:has-text("Mở khóa")'); pg.wait_for_timeout(800)
    pg.click('button:has-text("Lịch sử")'); pg.wait_for_timeout(500)
    chk('đổi mã vẫn giữ lịch sử', pg.evaluate("document.querySelectorAll('.kp .detail.on .it').length") == 2)
    chk('không lỗi console', not errs); print(errs[:3])
    b.close()
print('KẾT QUẢ', sum(ok), '/', len(ok))

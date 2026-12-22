#!/usr/bin/env python3
"""Mở giao diện bằng Chrome thật (Playwright), nạp file hỏng giả, chụp màn hình, kiểm lỗi console.
Dùng: python3 chup-giao-dien.py <thư mục ca hỏng /tmp/kp-ra> <thư mục ảnh ra>"""
import sys, os, glob, json
from playwright.sync_api import sync_playwright
ra = sys.argv[1]; shots = sys.argv[2]; os.makedirs(shots, exist_ok=True)
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'index.html')
files = sorted(glob.glob(ra + '/*/HONG-*'))[:60] + sorted(glob.glob('/tmp/kp-mau/*'))
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + os.path.abspath(d))
    pg.set_input_files('input[type=file]:not([webkitdirectory])', files)
    pg.wait_for_function('document.querySelectorAll(".kp .it").length>0', timeout=60000)
    pg.wait_for_function('!document.querySelector(".kp .prog") || document.querySelector(".kp .prog").style.display=="none"', timeout=120000)
    pg.wait_for_timeout(800)
    pg.screenshot(path=shots + '/1-luoi-thumbnail-bat.png', full_page=False)
    pg.click('text=Tắt'); pg.wait_for_timeout(300); pg.screenshot(path=shots + '/2-thumbnail-tat.png')
    pg.click('text=Xem trước: Bật'); pg.click('text=Danh sách'); pg.wait_for_timeout(300); pg.screenshot(path=shots + '/3-danh-sach.png')
    pg.click('text=Lưới'); pg.click('.kp .cat:has-text("Cần sửa")'); pg.wait_for_timeout(300)
    pg.click('.kp .it >> nth=0'); pg.wait_for_timeout(500); pg.screenshot(path=shots + '/4-chan-doan.png')
    pg.click('.kp .tabs button:has-text("Xem trước")'); pg.wait_for_timeout(500); pg.screenshot(path=shots + '/5-xem-truoc.png')
    pg.click('.kp .tabs button:has-text("Hex")'); pg.wait_for_timeout(500); pg.screenshot(path=shots + '/6-hex.png')
    n = pg.evaluate('document.querySelectorAll(".kp .it").length')
    print('mục hiển thị:', n, '· lỗi console:', errs[:5])
    b.close()

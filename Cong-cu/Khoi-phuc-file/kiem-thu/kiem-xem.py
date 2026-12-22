"""Kiểm giao diện: mọi mục cứu được phải hiện ra và xem được. Chạy: python3 kiem-thu/kiem-xem.py <thư mục mẫu>... (sau dong-goi.py)"""
import os, sys, glob
from playwright.sync_api import sync_playwright
d = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = [f for a in sys.argv[1:] for f in sorted(glob.glob(a + '/*')) if os.path.isfile(f) and os.path.getsize(f) < 5e6][:80]
with sync_playwright() as p:
    pg = p.chromium.launch(executable_path='/opt/pw-browsers/chromium').new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    loi = []; pg.on('pageerror', lambda e: loi.append(str(e)))
    pg.goto('file://' + d + '/dist/index.html')
    pg.locator('input[type=file]').first.set_input_files(files)
    pg.wait_for_function("document.querySelector('.kp').innerText.match(/Xong \\d+ file/)", timeout=300000)
    n = pg.locator('.cuu .it').count(); print('file nạp', len(files), '| tiêu đề:', pg.locator('.cuu h4').inner_text())
    while pg.locator('.cuu > button', has_text='Hiện thêm').count(): pg.locator('.cuu > button', has_text='Hiện thêm').click()
    n = pg.locator('.cuu .it').count(); trong = []; loai = {}
    for i in range(n):
        it = pg.locator('.cuu .it').nth(i); ten = it.locator('.nm').inner_text(); it.click()
        x = pg.locator('.modal .xem').first
        kieu = x.evaluate("e => e.querySelector('img') ? 'ảnh' : e.querySelector('table') ? 'bảng' : e.querySelector('embed') ? 'pdf' : e.querySelector('pre') ? 'chữ' : e.querySelector('video,audio') ? 'phim/tiếng' : ''")
        if not kieu: trong.append((ten, x.inner_text()[:80]))
        loai[kieu] = loai.get(kieu, 0) + 1
        if i == 0: pg.screenshot(path='/tmp/kp-xem.png')
        pg.locator('.modal .dau button', has_text='Đóng').click()
    pg.locator('.cuu > button', has_text='Thẻ trình chiếu').click()
    the = pg.locator('.modal .the').inner_text(); pg.screenshot(path='/tmp/kp-the.png')
    assert 'MÔ PHỎNG' in the and 'Ẩn tên file' in the and 'NaN' not in the and 'undefined' not in the, the[:300]
    pg.locator('.modal select').select_option('opus'); assert 'NaN' not in pg.locator('.modal .the').inner_text()
    pg.locator('.modal .dau button', has_text='Đóng').click()
    hong = pg.evaluate("[...document.querySelectorAll('.cuu .th img')].filter(i => i.complete && !i.naturalWidth).length")
    pg.locator('.cuu').screenshot(path='/tmp/kp-cuu.png') if n < 30 else pg.screenshot(path='/tmp/kp-cuu.png')
    print('mục', n, '| kiểu xem', loai, '| không có nội dung', len(trong), trong[:5], '| ảnh nhỏ không vẽ được', hong, '| lỗi trang', loi[:3])
    sys.exit(1 if loi or trong or not n else 0)

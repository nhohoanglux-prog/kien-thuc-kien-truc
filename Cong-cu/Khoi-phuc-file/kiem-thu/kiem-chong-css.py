# Trang chứa có CSS trùng tên lớp (.bar, .kp, img, button) thì giao diện công cụ không được vỡ.
import os, sys
from playwright.sync_api import sync_playwright
goc = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
js = open(os.path.join(goc, 'dist/khoiphuc.bundle.js'), encoding='utf-8').read()
CSS_LA = '.bar{height:6px;max-width:340px;margin:6px 0 4px}.kp{font-size:11px;border:1px solid;white-space:nowrap;margin-left:4px}.btn{white-space:nowrap}'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium')
    loi = []
    for rong in (1800, 1000, 780, 390):
        g = b.new_page(viewport={'width': rong, 'height': 900})
        g.set_content('<div id="x"></div>')
        g.add_script_tag(content=js)
        g.evaluate('KP.mountUI(document.getElementById("x"),{app:false})')
        # CSS lạ nằm trong body, đứng SAU CSS của công cụ (giống trang thật)
        g.evaluate('c=>{const s=document.createElement("style");s.textContent=c;document.body.appendChild(s)}', CSS_LA)
        loi += g.evaluate('()=>[...document.querySelectorAll(".kp .bar")].filter(e=>e.offsetParent&&e.scrollHeight>e.clientHeight+4).map(e=>e.className+" bị ép cao "+e.clientHeight+"/"+e.scrollHeight)')
        loi += g.evaluate('()=>[...document.querySelectorAll(".kp .cat")].filter(e=>e.offsetHeight>44).map(e=>"nhãn rớt dòng: "+e.textContent)')
        if g.evaluate('document.documentElement.scrollWidth') > rong: loi.append('tràn ngang ở %d px' % rong)
        if g.evaluate('getComputedStyle(document.querySelector("div.kp")).whiteSpace') != 'normal': loi.append('lớp .kp của trang chứa lọt vào')
    b.close()
print('\n'.join(loi) if loi else 'ĐẠT: CSS trang chứa không làm vỡ giao diện')
sys.exit(1 if loi else 0)

#!/usr/bin/env python3
"""Gộp engine/*.js + web/giao-dien.js thành dist/khoiphuc.bundle.js, sao chép web/index.html, và ghi capnhat.json
(danh sách file + SHA-256 để nút "Cập nhật" tải đúng, kiểm đúng). Chạy: python3 dong-goi.py"""
import os, json, hashlib, glob, re, shutil, datetime
d = os.path.dirname(os.path.abspath(__file__))
ver = re.search(r"KP.VERSION = '([^']+)'", open(os.path.join(d, 'engine', '00-util.js'), encoding='utf-8').read()).group(1)
parts = [open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(d, 'engine', '*.js')))] + [open(os.path.join(d, 'web', 'giao-dien.js'), encoding='utf-8').read()]
os.makedirs(os.path.join(d, 'dist'), exist_ok=True)
bundle = '/* Recover File vạn năng – Nho Phúc v%s – tạo bởi dong-goi.py, đừng sửa tay (sửa trong engine/ và web/) */\n' % ver + '\n'.join(parts)
open(os.path.join(d, 'dist', 'khoiphuc.bundle.js'), 'w', encoding='utf-8').write(bundle)
shutil.copy(os.path.join(d, 'web', 'index.html'), os.path.join(d, 'dist', 'index.html'))
shutil.copy(os.path.join(d, 'web', 'app.ico'), os.path.join(d, 'dist', 'app.ico'))
# trang xem thử một file (cho artifact claude.ai): kèm nhật ký làm việc từ tien-do.json
if os.path.exists(os.path.join(d, 'tien-do.json')):
    td = json.load(open(os.path.join(d, 'tien-do.json'), encoding='utf-8'))
    rows = ''.join('<li><b>%s</b> %s</li>' % (e['gio'], e['viec']) for e in td['nhatKy'])
    kq = ''.join('<tr><td>%s</td><td>%s</td></tr>' % (a, b) for a, b in td['ketQua'])
    art = ('<!DOCTYPE html>\n<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Recover File vạn năng – Nho Phúc – bản đang build</title>\n'
      '<meta name="claude:search" content="Công cụ web chẩn đoán và khôi phục file hỏng (PDF, ảnh, Word, Excel, PowerPoint, DWG, Revit, SketchUp, Photoshop). Thả file vào, xem nhóm loại, thumbnail, chẩn đoán, bản sửa. Giao diện giống trình quét của phần mềm khôi phục dữ liệu, kèm nhật ký tiến độ.">\n'
      '<style>:root{--bg:#eef0ee;--card:#fff;--ink:#1d2421;--mut:#5d6762;--line:#d7dcd8;--acc:#1f5c46;--acc2:#e6f0eb;--warn:#a9560f;--warnbg:#fbeedd;--ok:#1f7a4c;--f:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:400 15px/1.55 var(--f)}header{background:var(--acc2);border-bottom:2px solid var(--line);padding:14px 16px}.in,main{max-width:1100px;margin:0 auto}h1{margin:0;font-size:22px}h1 em{font-style:normal;color:var(--acc)}main{padding:16px}.log{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin-bottom:14px}.log h2{margin:0 0 6px;font-size:16px}.log ul{margin:0;padding-left:18px}.log li{margin:2px 0}.log table{border-collapse:collapse;width:100%%;margin-top:8px;font-size:13.5px}.log td{border-top:1px solid var(--line);padding:4px 6px}.note{color:var(--mut);font-size:13px}</style></head><body>\n'
      '<header><div class="in"><h1>Recover File <em>vạn năng</em> – Nho Phúc <small style="font-size:13px;color:var(--mut)">bản đang build %s · cập nhật %s</small></h1></div></header><main>\n'
      '<section class="log"><h2>Đang làm đến đâu</h2><p>%s</p><ul>%s</ul><table>%s</table>'
      '<p class="note">Thử ngay bên dưới: kéo thả file (kể cả file hỏng) vào khung. File xử lý trong trình duyệt, không gửi đi đâu. Trên trang xem thử này, nút tải xuống bị khung bảo mật của claude.ai chặn; bản đầy đủ (lưu vào thư mục, app Windows) nằm trên GitHub.</p></section>\n'
      '<div id="kp"></div></main>\n<script>\n%s\n</script>\n<script>KP.mountUI(document.getElementById("kp"),{app:false});</script></body></html>') % (ver, td['gio'], td['tomTat'], rows, kq, bundle.replace('</script>', '<\\/script>'))
    open(os.path.join(d, 'dist', 'artifact.html'), 'w', encoding='utf-8').write(art)
files = ['dist/khoiphuc.bundle.js', 'dist/index.html', 'dist/app.ico', 'windows/KhoiPhucFile.bat', 'windows/Chay-voi-quyen-Quan-tri.bat', 'windows/launcher.ps1', 'mac/KhoiPhucFile.command', 'HUONG-DAN.txt']
man = {'ten': 'Recover File vạn năng – Nho Phúc', 'phienBan': ver, 'ngay': datetime.date.today().isoformat(), 'files': []}
for f in files:
    p = os.path.join(d, f)
    if os.path.exists(p):
        man['files'].append({'duongDan': f, 'sha256': hashlib.sha256(open(p, 'rb').read()).hexdigest(), 'bytes': os.path.getsize(p)})
json.dump(man, open(os.path.join(d, 'capnhat.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# gói sẵn cho Windows/Mac (zip nằm NGOÀI kho: /home/user/kp-out, không commit)
import zipfile
out = os.environ.get('KP_OUT', '/home/user/kp-out'); os.makedirs(out, exist_ok=True)
def addz(z, src, dst): z.write(os.path.join(d, src), dst)
with zipfile.ZipFile(os.path.join(out, 'KhoiPhucFile-Windows.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    pre = 'KhoiPhucFile-Windows/'
    for s_, d_ in [('windows/KhoiPhucFile.bat', 'KhoiPhucFile.bat'), ('windows/Chay-voi-quyen-Quan-tri.bat', 'Chay-voi-quyen-Quan-tri.bat'), ('windows/launcher.ps1', 'launcher.ps1'), ('windows/cau-hinh.json', 'cau-hinh.json'), ('HUONG-DAN.txt', 'HUONG-DAN.txt'), ('dist/index.html', 'www/index.html'), ('dist/khoiphuc.bundle.js', 'www/khoiphuc.bundle.js'), ('dist/app.ico', 'www/app.ico')]:
        addz(z, s_, pre + d_)
    z.writestr(pre + 'phien-ban.txt', ver)
with zipfile.ZipFile(os.path.join(out, 'KhoiPhucFile-Mac.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    pre = 'KhoiPhucFile-Mac/'
    zi = zipfile.ZipInfo(pre + 'KhoiPhucFile.command'); zi.external_attr = 0o755 << 16; zi.compress_type = zipfile.ZIP_DEFLATED; z.writestr(zi, open(os.path.join(d, 'mac/KhoiPhucFile.command'), 'rb').read())
    for s_, d_ in [('HUONG-DAN.txt', 'HUONG-DAN.txt'), ('dist/index.html', 'www/index.html'), ('dist/khoiphuc.bundle.js', 'www/khoiphuc.bundle.js')]:
        addz(z, s_, pre + d_)
print('Đã gộp bundle %d KB, phiên bản %s, %d file trong capnhat.json' % (len(bundle) // 1024, ver, len(man['files'])))

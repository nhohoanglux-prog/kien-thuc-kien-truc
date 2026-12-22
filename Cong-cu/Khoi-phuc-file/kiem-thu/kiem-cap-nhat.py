# Chạy launcher.ps1 thật (bằng pwsh) từ một thư mục cài "bản cũ", nguồn cập nhật là máy chủ giả trong máy:
# tự cập nhật khi mở (www, trình mở, .bat), nguồn hỏng/bản lỗi thì vẫn mở bản cũ. Cần: PWSH=/đường/dẫn/pwsh
# Giới hạn: chạy trên PowerShell 7/Linux, không phải Windows PowerShell 5.1 hay cmd thật.
import os, sys, json, time, shutil, signal, socket, hashlib, tempfile, subprocess, threading, urllib.request, functools, http.server
goc = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PWSH = os.environ.get('PWSH') or shutil.which('pwsh')
if not PWSH: sys.exit('BỎ QUA: không có pwsh (đặt biến PWSH)')
goc_ps = open(os.path.join(goc, 'windows/launcher.ps1'), 'rb').read()
CHAN = b"if ($uri.Host -ne 'raw.githubusercontent.com')"
assert goc_ps.count(CHAN) == 1
thu = goc_ps.replace(CHAN, b"if ($uri.Host -ne '127.0.0.1')")   # chỉ bản thử mới cho nguồn trong máy
loi = []

def ca(ten, launcher_moi, co_mang=True):
    d = tempfile.mkdtemp(); cai = os.path.join(d, 'cai'); ng = os.path.join(d, 'nguon')
    for p in (cai + '/www', ng + '/dist', ng + '/windows'): os.makedirs(p)
    open(cai + '/launcher.ps1', 'wb').write(thu); open(cai + '/phien-ban.txt', 'w').write('0.0.1')
    open(cai + '/www/index.html', 'w').write('CU'); open(cai + '/KhoiPhucFile.bat', 'w').write('CU')
    moi = {'dist/index.html': b'MOI', 'windows/launcher.ps1': launcher_moi, 'windows/KhoiPhucFile.bat': b'BAT-MOI\r\n'}
    for f, b in moi.items(): open(os.path.join(ng, f), 'wb').write(b)
    json.dump({'phienBan': '9.0.0', 'files': [{'duongDan': f, 'sha256': hashlib.sha256(b).hexdigest()} for f, b in moi.items()]}, open(ng + '/capnhat.json', 'w'))
    class Im(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    sv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Im, directory=ng))
    threading.Thread(target=sv.serve_forever, daemon=True).start()
    cong = sv.server_address[1]
    if not co_mang: sv.shutdown(); sv.server_close()
    json.dump({'nguon': 'http://127.0.0.1:%d/' % cong}, open(cai + '/cau-hinh.json', 'w'))
    p = subprocess.Popen([PWSH, '-NoProfile', '-File', cai + '/launcher.ps1'], stdout=open(d + '/ra.txt', 'w'), stderr=subprocess.STDOUT, start_new_session=True)
    ping = None
    for _ in range(80):
        time.sleep(0.5)
        for c in range(17890, 17910):
            try: ping = json.load(urllib.request.urlopen('http://127.0.0.1:%d/api/ping' % c, timeout=0.5)); break
            except Exception: pass
        if ping or p.poll() is not None: break
    try: os.killpg(p.pid, signal.SIGKILL)
    except ProcessLookupError: pass
    p.wait()
    if co_mang: sv.shutdown(); sv.server_close()
    doc = lambda f: open(os.path.join(cai, f), 'rb').read()
    return ping, doc, open(d + '/ra.txt', encoding='utf-8', errors='replace').read()

def kiem(dk, ten, ra):
    print(('đạt  ' if dk else 'LỆCH ') + ten)
    if not dk: loi.append(ten); print(ra[-1500:])

ban_moi = thu + b"\r\nWrite-Host 'x'\r\n"
ping, doc, ra = ca('cập nhật', ban_moi)
kiem(ping and ping['version'] == '9.0.0', 'mở lên là bản mới', ra)
kiem(doc('www/index.html') == b'MOI' and doc('launcher.ps1') == ban_moi and doc('KhoiPhucFile.bat') == b'BAT-MOI\r\n', 'trang, trình mở và .bat đã thay', ra)
kiem(doc('launcher.ps1.cu') == thu, 'còn giữ trình mở cũ (.cu)', ra)
ping, doc, ra = ca('mất mạng', ban_moi, co_mang=False)
kiem(ping and ping['version'] == '0.0.1' and doc('www/index.html') == b'CU', 'mất mạng vẫn mở bản cũ', ra)
ping, doc, ra = ca('bản lỗi', b'function {{{ hong\r\n')
kiem(ping and ping['version'] == '0.0.1' and doc('launcher.ps1') == thu and doc('www/index.html') == b'CU', 'trình mở mới bị lỗi cú pháp thì không nhận gì', ra)
print('ĐẠT' if not loi else 'CÓ CA LỖI: %s' % loi); sys.exit(1 if loi else 0)

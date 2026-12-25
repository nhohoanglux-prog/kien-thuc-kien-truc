# -*- coding: utf-8 -*-
"""Dịch sách PDF Anh – Việt, xem song song. Chạy máy chủ nhỏ trên chính máy này rồi mở cửa sổ trình duyệt."""
import hashlib, json, os, re, shutil, subprocess, sys, threading, time, traceback, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs, quote
from urllib.request import urlopen

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pymupdf
import engine as E

DATA = os.path.join(os.path.dirname(HERE), "du-lieu")
PORT = int(os.environ.get("DICHSACH_PORT", "8765"))
JOBS = {}                                    # id -> Job
LAST_PING = [time.time()]
MAX_UPLOAD = 2 * 1024 ** 3

def book_dir(i):
    if not re.fullmatch(r"[0-9a-f]{16}", i or ""):
        raise ValueError("id")
    return os.path.join(DATA, i)

def books():
    out = []
    if os.path.isdir(DATA):
        for i in os.listdir(DATA):
            m = os.path.join(DATA, i, "sach.json")
            if os.path.exists(m):
                with open(m, encoding="utf-8") as f:
                    b = json.load(f)
                b["done"] = os.path.exists(os.path.join(DATA, i, "vi.pdf"))
                out.append(b)
    return sorted(out, key=lambda b: b["name"].lower())

DOCS = {}
def open_doc(path):
    key = (path, os.path.getmtime(path))
    if key not in DOCS:
        DOCS[key] = pymupdf.open(path)
    return DOCS[key]

def render(page, z):
    return page.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False).tobytes("jpeg", jpg_quality=88)

def add_book(tmp, name):
    h = hashlib.sha1()
    with open(tmp, "rb") as f:
        h.update(f.read(4 << 20))
    h.update(str(os.path.getsize(tmp)).encode())
    i = h.hexdigest()[:16]
    d = book_dir(i)
    os.makedirs(d, exist_ok=True)
    goc = os.path.join(d, "goc.pdf")
    if os.path.exists(goc):
        os.remove(tmp)
    else:
        os.replace(tmp, goc)
    with E.LOCK:
        doc = open_doc(goc)
        if doc.needs_pass:
            raise ValueError("PDF có mật khẩu, không mở được.")
        info = {"id": i, "name": name, "pages": len(doc), "sizes": [[round(p.rect.width), round(p.rect.height)] for p in doc],
                "scan": sum(len(doc[n].get_text().strip()) for n in range(min(len(doc), 30))) < 200}
    with open(os.path.join(d, "sach.json"), "w", encoding="utf-8") as f:
        json.dump(info, f, ensure_ascii=False)
    return info

class Job:
    def __init__(self, i):
        self.id, self.done, self.error, self.stop, self.first = i, set(), "", False, 0
        self.failed, self.translated, self.running, self.phase = [], 0, True, "Đang đọc kiểu chữ"
        threading.Thread(target=self.run, daemon=True).start()

    def run(self):
        d = book_dir(self.id)
        try:
            goc = os.path.join(d, "goc.pdf")
            work = pymupdf.open(goc)
            styles = E.style_languages(work)
            tr = E.Translator(os.path.join(d, "cache.json"))
            todo = list(range(len(work)))
            self.phase = "Đang dịch"
            while todo and not self.stop:
                n = next((x for x in todo if x >= self.first), todo[0])      # trang đang xem được dịch trước
                todo.remove(n)
                try:
                    self.translated += E.translate_page(work, n, styles, tr)
                except RuntimeError:
                    raise
                except Exception:
                    traceback.print_exc()
                    self.failed.append(n + 1)
                    with E.LOCK:
                        src = pymupdf.open(goc)
                        work.delete_page(n); work.insert_pdf(src, from_page=n, to_page=n, start_at=n)
                with E.LOCK:
                    with open(os.path.join(d, "vi_%04d.jpg" % n), "wb") as f:
                        f.write(render(work[n], 2))
                self.done.add(n)
            if not self.stop:
                if not self.translated:
                    self.error = "Không tìm thấy chữ tiếng Anh nào để dịch (sách scan thì chữ là ảnh, tool chưa đọc được)."
                else:
                    self.phase = "Đang lưu PDF"
                    tmp = os.path.join(d, "vi.tmp.pdf")
                    E.finish(work, tmp)
                    os.replace(tmp, os.path.join(d, "vi.pdf"))
        except Exception as e:
            traceback.print_exc()
            self.error = str(e)
        self.running = False

def status(i):
    j = JOBS.get(i)
    d = book_dir(i)
    ready = os.path.exists(os.path.join(d, "vi.pdf"))
    done = sorted(int(f[3:7]) for f in os.listdir(d) if re.fullmatch(r"vi_\d{4}\.jpg", f))
    return {"running": bool(j and j.running), "phase": j.phase if j else "", "error": j.error if j else "",
            "failed": j.failed if j else [], "done": done, "count": len(j.done) if j and j.running else len(done), "ready": ready}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def local(self):
        return (self.headers.get("Host") or "").split(":")[0] in ("127.0.0.1", "localhost")

    def do_GET(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        LAST_PING[0] = time.time()
        try:
            if not self.local():
                return self.send(403, {})
            if u.path == "/":
                with open(os.path.join(HERE, "ui.html"), "rb") as f:
                    return self.send(200, f.read(), "text/html; charset=utf-8")
            if u.path == "/books":
                return self.send(200, books())
            if u.path == "/status":
                if "page" in q and q["id"] in JOBS:
                    JOBS[q["id"]].first = int(q["page"])
                return self.send(200, status(q["id"]))
            if u.path == "/img":
                d, n = book_dir(q["id"]), int(q["page"])
                if q.get("lang") == "vi":
                    jpg = os.path.join(d, "vi_%04d.jpg" % n)
                    if not os.path.exists(jpg):
                        return self.send(404, {})
                    with open(jpg, "rb") as f:
                        return self.send(200, f.read(), "image/jpeg")
                with E.LOCK:
                    b = render(open_doc(os.path.join(d, "goc.pdf"))[n], 2)
                return self.send(200, b, "image/jpeg")
            if u.path == "/pdf":
                d = book_dir(q["id"])
                with open(os.path.join(d, "sach.json"), encoding="utf-8") as f:
                    name = os.path.splitext(json.load(f)["name"])[0] + " - tiếng Việt.pdf"
                path = os.path.join(d, "vi.pdf")
                self.send_response(200)
                self.send_header("Content-Type", "application/pdf")
                self.send_header("Content-Length", str(os.path.getsize(path)))
                self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + quote(name))
                self.end_headers()
                with open(path, "rb") as f:
                    shutil.copyfileobj(f, self.wfile)
                return
            self.send(404, {})
        except (BrokenPipeError, ConnectionError):
            pass
        except Exception as e:
            traceback.print_exc()
            self.send(500, {"error": str(e)})

    def do_POST(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        LAST_PING[0] = time.time()
        try:
            if not self.local() or self.headers.get("X-DichSach") != "1":   # chặn trang web khác gọi vào
                return self.send(403, {})
            if u.path == "/upload":
                left = int(self.headers.get("Content-Length") or 0)
                if not 0 < left <= MAX_UPLOAD:
                    return self.send(400, {"error": "File rỗng hoặc quá lớn."})
                os.makedirs(DATA, exist_ok=True)
                tmp = os.path.join(DATA, "tai-len-%d.tmp" % threading.get_ident())
                with open(tmp, "wb") as f:
                    while left:
                        chunk = self.rfile.read(min(left, 1 << 20))
                        if not chunk:
                            raise ValueError("Tải file bị ngắt.")
                        f.write(chunk); left -= len(chunk)
                return self.send(200, add_book(tmp, os.path.basename(q.get("name", "sach.pdf"))))
            if u.path == "/translate":
                i = q["id"]
                if not (i in JOBS and JOBS[i].running):
                    if any(j.running for j in JOBS.values()):
                        return self.send(409, {"error": "Đang dịch một cuốn khác, đợi xong hoặc bấm Dừng."})
                    JOBS[i] = Job(i)
                JOBS[i].first = int(q.get("page", 0))
                return self.send(200, status(i))
            if u.path == "/stop":
                if q["id"] in JOBS:
                    JOBS[q["id"]].stop = True
                return self.send(200, {})
            self.send(404, {})
        except Exception as e:
            traceback.print_exc()
            self.send(500, {"error": str(e)})

def open_window(url):
    if os.name == "nt":
        for base in (os.environ.get("ProgramFiles(x86)"), os.environ.get("ProgramFiles")):
            exe = os.path.join(base or "", "Microsoft", "Edge", "Application", "msedge.exe")
            if os.path.exists(exe):
                subprocess.Popen([exe, "--app=" + url, "--start-maximized"])
                return
    webbrowser.open(url)

def watchdog(server):
    while True:
        time.sleep(15)
        if time.time() - LAST_PING[0] > 600 and not any(j.running for j in JOBS.values()):
            server.shutdown()
            return

def main():
    url = "http://127.0.0.1:%d/" % PORT
    os.makedirs(DATA, exist_ok=True)
    if sys.stdout is None or sys.stderr is None:       # pythonw không có cửa sổ lệnh: ghi vào file
        sys.stdout = sys.stderr = open(os.path.join(DATA, "nhat-ky.txt"), "a", encoding="utf-8", buffering=1)
    try:                                              # đã chạy sẵn thì chỉ mở cửa sổ
        urlopen(url + "books", timeout=1)
        return open_window(url)
    except Exception:
        pass
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=watchdog, args=(server,), daemon=True).start()
    if "--khong-mo" not in sys.argv:
        open_window(url)
    server.serve_forever()

if __name__ == "__main__":
    main()

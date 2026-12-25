/* Chạy đúng bộ máy của app (engine.py + PyMuPDF) ngay trong trình duyệt. Sách không rời máy; chỉ chữ cần dịch gửi tới Google Dịch như bản app. */
var PYODIDE='https://cdn.jsdelivr.net/pyodide/v0.29.4/full/';
var MUPDF='https://files.pythonhosted.org/packages/58/8c/d897dcd32a25b58186c968b15ce4324ca029e9d96460de12325314e390be/pymupdf-1.28.2-cp313-abi3-pyemscripten_2025_0_wasm32.whl';
var FONTS=['Roboto-Light.ttf','Roboto-LightItalic.ttf'];['','cn'].forEach(function(c){['regular','italic','bold','bolditalic'].forEach(function(s){FONTS.push('texgyreheros'+c+'-'+s+'.otf')})});
var py,khoi;
var MA=`
import json, hashlib, shutil, os, sys, urllib.parse
sys.path.insert(0, "/e")
import pymupdf, engine as E
from js import XMLHttpRequest

def _post(self, texts):   # trình duyệt không có urllib ra mạng: gọi Google Dịch bằng XHR, cùng địa chỉ như app
    data = urllib.parse.urlencode([("q", t) for t in texts])
    err = ""
    for k in range(4):
        try:
            x = XMLHttpRequest.new()
            x.open("POST", self.URL, False)
            x.setRequestHeader("Content-Type", "application/x-www-form-urlencoded")
            x.send(data)
            if x.status == 200:
                return [r if isinstance(r, str) else r[0] for r in json.loads(x.responseText)]
            err = "mã %s" % x.status
        except Exception as e:
            err = str(e)
        E.time.sleep(2 * (k + 1) ** 2)
    raise RuntimeError("Không kết nối được Google Dịch (kiểm tra mạng, hoặc đợi vài phút rồi bấm Dịch tiếp). Chi tiết: " + err)
E.Translator._post = _post

S = {}
def mo(cache):
    doc = pymupdf.open("/b/goc.pdf")
    if doc.needs_pass:
        raise ValueError("PDF có mật khẩu, không mở được.")
    with open("/b/cache.json", "w", encoding="utf-8") as f:
        f.write(cache or "{}")
    S.update(goc=doc, work=pymupdf.open("/b/goc.pdf"), styles=None, tr=E.Translator("/b/cache.json"), translated=0)
    return json.dumps({"pages": len(doc), "sizes": [[round(p.rect.width), round(p.rect.height)] for p in doc],
                       "scan": sum(len(doc[n].get_text().strip()) for n in range(min(len(doc), 30))) < 200})

def anh(n, vi):
    p = S["work" if vi else "goc"][n]
    return p.get_pixmap(matrix=pymupdf.Matrix(2, 2), alpha=False).tobytes("jpeg", jpg_quality=88)

def dich(n):
    if S["styles"] is None:
        S["styles"] = E.style_languages(S["work"])
    try:
        S["translated"] += E.translate_page(S["work"], n, S["styles"], S["tr"])
        return False
    except RuntimeError:
        raise
    except Exception:
        import traceback; traceback.print_exc()
        S["work"].delete_page(n); S["work"].insert_pdf(S["goc"], from_page=n, to_page=n, start_at=n)
        return True

def luu():
    if not S["translated"]:
        raise ValueError("Không tìm thấy chữ tiếng Anh nào để dịch (sách scan thì chữ là ảnh, tool chưa đọc được).")
    copy = pymupdf.open("pdf", S["work"].tobytes())   # lưu bản sao để trang đang xem không bị đổi số đối tượng
    E.finish(copy, "/b/vi.pdf")
`;
/* Bộ nhớ bản dịch theo sách, để mở lại thì dịch tiếp ngay */
function kho(che,lam){return new Promise(function(ok){try{var o=indexedDB.open('dich-sach',1);o.onupgradeneeded=function(){o.result.createObjectStore('c')};
 o.onerror=function(){ok()};o.onsuccess=function(){var t=o.result.transaction('c',che),r=lam(t.objectStore('c'));t.oncomplete=function(){o.result.close();ok(r.result)};t.onerror=t.onabort=function(){o.result.close();ok()}}}catch(e){ok()}})}
async function nap(){
 postMessage({bao:'Đang tải bộ xử lý PDF (khoảng 30 MB, lần đầu hơi lâu)…'});
 importScripts(PYODIDE+'pyodide.js');
 var p=await loadPyodide({indexURL:PYODIDE});
 await p.loadPackage(MUPDF,{messageCallback:function(){}});
 p.FS.mkdirTree('/e/fonts');p.FS.mkdirTree('/b');
 await Promise.all(['engine.py','thuat-ngu.txt'].concat(FONTS.map(function(f){return 'fonts/'+f})).map(async function(f){
  var r=await fetch(f);if(!r.ok)throw new Error('Thiếu file '+f);p.FS.writeFile('/e/'+f,new Uint8Array(await r.arrayBuffer()))}));
 await p.runPythonAsync(MA);py=p;
}
function goi(ten){var f=py.globals.get(ten);try{return f.apply(null,[].slice.call(arguments,1))}finally{f.destroy()}}
function bytes(x){var b=x.toJs();x.destroy();return b}
var LAM={
 mo:async function(m){
  if(!py)await (khoi=khoi||nap().catch(function(e){khoi=null;throw e}));
  var d=new Uint8Array(await m.file.arrayBuffer());py.FS.writeFile('/b/goc.pdf',d);
  var h=await crypto.subtle.digest('SHA-1',d.subarray(0,4<<20));
  S_key=Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,'0')}).join('')+d.length;
  return JSON.parse(goi('mo',await kho('readonly',function(s){return s.get(S_key)})||''))},
 anh:async function(m){return bytes(goi('anh',m.n,m.vi))},
 dich:async function(m){var loi=goi('dich',m.n);await kho('readwrite',function(s){return s.put(py.FS.readFile('/b/cache.json',{encoding:'utf8'}),S_key)});return {loi:loi,anh:bytes(goi('anh',m.n,true))}},
 luu:async function(){goi('luu');return py.FS.readFile('/b/vi.pdf')}
};
var S_key='',hang=Promise.resolve();
onmessage=function(e){var m=e.data;hang=hang.then(async function(){try{postMessage({id:m.id,ra:await LAM[m.viec](m)})}
 catch(x){var t=String(x&&x.message||x).trim().split('\n').pop();postMessage({id:m.id,loi:t.replace(/^(\w+\.)*\w*(Error|Exception): /,'')})}})};

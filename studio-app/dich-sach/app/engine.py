# -*- coding: utf-8 -*-
"""Dịch chữ tiếng Anh trong PDF sang tiếng Việt, đặt lại đúng chỗ cũ. Hình, nét vẽ, chữ ngôn ngữ khác giữ nguyên."""
import json, os, re, html, time, threading, urllib.request, urllib.parse
from html.parser import HTMLParser
from collections import defaultdict
import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))
LOCK = threading.RLock()                      # PyMuPDF không an toàn đa luồng

EN = set("the of and in is to with that which its are as for from on this by be an at it has was these their into not can where between".split())
ES = set("el la de que en y los las del se con por una un su al es para como más o entre lo sus este esta son".split())
WORD = re.compile(r"[^\W\d_]+")

def lang_score(t):
    w = [x.lower() for x in WORD.findall(t)]
    en = sum(x in EN for x in w)
    es = sum(x in ES for x in w) + len(re.findall(r"[ñ¿¡]|ción\b", t))
    return en, es

# ---------------------------------------------------------------- đọc bố cục
def base_font(f):
    f = f.split("+")[-1]
    return re.sub(r"(-?)(It|Italic|Oblique)$", "", f) or f

def page_segments(page):
    """Mỗi đoạn chữ cùng kiểu trên một dòng."""
    segs = []
    d = page.get_text("rawdict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_MEDIABOX_CLIP)
    for b in d["blocks"]:
        if b["type"]:
            continue
        for l in b["lines"]:
            cur = None
            for s in l["spans"]:
                chars = s["chars"]
                if not chars:
                    continue
                sup = bool(s["flags"] & 1)
                key = (base_font(s["font"]), round(s["size"] * 2) / 2, s["color"])
                if cur and (sup or key == cur["key"] or (not "".join(c["c"] for c in chars).strip())):
                    pass
                else:
                    cur = {"key": key, "chars": [], "dir": tuple(round(v) for v in l["dir"]), "font": s["font"]}
                    segs.append(cur)
                ital = bool(s["flags"] & 2) or bool(re.search(r"It$|Italic|Oblique", s["font"]))
                for c in chars:
                    cur["chars"].append((c["c"], pymupdf.Rect(c["bbox"]), c["origin"], sup, ital))
    out = []
    for s in segs:
        vis = [c for c in s["chars"] if c[0].strip()]
        if not vis:
            continue
        r = pymupdf.Rect(vis[0][1])
        for c in vis[1:]:
            r |= c[1]
        s["bbox"] = r
        main = [c for c in vis if not c[3]] or vis
        s["base"] = main[0][2][1]
        s["size"] = s["key"][1]
        s["text"] = "".join(c[0] for c in s["chars"])
        out.append(s)
    # nối các mảnh cùng kiểu, cùng dòng (chữ canh đều hay bị tách)
    out.sort(key=lambda s: (s["dir"], round(s["base"]), s["bbox"].x0))
    merged = []
    for s in out:
        p = merged[-1] if merged else None
        same = p and s["key"] == p["key"]
        near = p and -2 < s["bbox"].x0 - p["bbox"].x1 < 1.6 * max(s["size"], p["size"])
        punct = p and s["key"][2] == p["key"][2] and (not re.search(r"[A-Za-z]", s["text"]) and not s["text"].strip().isdigit()
                      or not re.search(r"[A-Za-z]", p["text"]) and not p["text"].strip().isdigit())
        caps = p and s["key"][0] == p["key"][0] and s["key"][2] == p["key"][2] and s["size"] != p["size"] \
            and (p["text"] + s["text"]).isupper()
        if p and s["dir"] == (1, 0) == p["dir"] and near and abs(s["base"] - p["base"]) < 1 and (same or punct or caps):
            if caps:
                p["small"] = True
            if (caps and s["size"] > p["size"]) or (punct and not re.search(r"[A-Za-z]", p["text"])):
                p["key"], p["size"], p["font"] = s["key"], s["size"], s["font"]
            if not p["text"].endswith(" ") and s["bbox"].x0 - p["bbox"].x1 > 0.15 * min(s["size"], p["size"]):
                x = p["bbox"].x1
                p["chars"].append((" ", pymupdf.Rect(x, p["bbox"].y0, x, p["bbox"].y1), (x, p["base"]), False, False))
            p["chars"] += s["chars"]
            p["text"] = "".join(c[0] for c in p["chars"])
            p["bbox"] |= s["bbox"]
        else:
            merged.append(s)
    return [s for s in merged if not re.match(r"^\s*\d{1,4}\s*$", s["text"])]

def paragraphs(segs):
    groups = defaultdict(list)
    for s in segs:
        groups[(s["key"], s["dir"])].append(s)
    paras = []
    for (key, d), g in groups.items():
        if d != (1, 0):
            paras += [[s] for s in g]
            continue
        cols = []                              # chia cột theo độ chồng ngang
        for s in sorted(g, key=lambda s: (s["base"], s["bbox"].x0)):
            r = s["bbox"]
            for c in cols:
                ov = min(r.x1, c["x1"]) - max(r.x0, c["x0"])
                if ov > 0.5 * min(r.width, c["x1"] - c["x0"]) and abs(r.x0 - c["x0"]) < 40:
                    c["segs"].append(s); c["x0"] = min(c["x0"], r.x0); c["x1"] = max(c["x1"], r.x1)
                    break
            else:
                cols.append({"x0": r.x0, "x1": r.x1, "segs": [s]})
        for c in cols:
            L = sorted(c["segs"], key=lambda s: s["base"])
            dys = sorted(b["base"] - a["base"] for a, b in zip(L, L[1:]) if b["base"] - a["base"] > 1)
            lead = dys[len(dys) // 4] if dys else key[1] * 1.5
            lead = min(lead, key[1] * 3.5)
            para = [L[0]]
            for a, b in zip(L, L[1:]):
                dy = b["base"] - a["base"]
                indent = b["bbox"].x0 - c["x0"] > 4 and a["bbox"].x0 - c["x0"] <= 4
                short = a["bbox"].x1 < c["x1"] - 0.12 * (c["x1"] - c["x0"]) and re.search(r"[.:!?”\"]\s*\d*\s*$", a["text"])
                note = key[1] <= 6 and re.match(r"\s*\d{1,2}\s*[^\d\s,./)]", b["text"])
                if dy > lead * 1.4 or dy < 1 or indent or short or note:
                    paras.append(para); para = [b]
                else:
                    para.append(b)
            paras.append(para)
    return paras

def plain(p):
    t = ""
    for s in p:
        x = s["text"].strip()
        if t.endswith("-") and x[:1].islower():
            t = t[:-1] + x
        else:
            t += (" " if t else "") + x
    return t

def style_languages(doc, pages=None):
    """Kiểu chữ nào là tiếng Anh, kiểu nào là thứ tiếng khác (sách song ngữ)."""
    tot = defaultdict(lambda: [0, 0])
    with LOCK:
        for i in (pages if pages is not None else range(len(doc))):
            for s in page_segments(doc[i]):
                en, es = lang_score(s["text"])
                t = tot[s["key"]]; t[0] += en; t[1] += es
    for k, (en, es) in list(tot.items()):              # thêm thống kê theo phông (cho cỡ chữ hiếm gặp như tiêu đề)
        t = tot[k[0]]; t[0] += en; t[1] += es
    return {k: ("en" if en > 2 * es else ("es" if es > en else "mix")) for k, (en, es) in tot.items() if en or es}

def is_english(p, styles):
    t = plain(p)
    if not re.search(r"[A-Za-z]{2}", t):
        return False
    en, es = lang_score(t)
    st = styles.get(p[0]["key"]) or styles.get(p[0]["key"][0])
    if en > es:
        return True
    if es > en:
        return False
    return st == "en" and not re.search(r"[ñ¿¡áéíóú]", t.lower())

# ---------------------------------------------------------------- html đánh dấu
def recase(vi, upper, p):
    if upper:
        small = p[0].get("small")
        parts = re.split(r"(<[^>]*>|&\w+;)", vi)
        vi = "".join(x if i % 2 else (x.title() if small else x.upper()) for i, x in enumerate(parts))
    elif plain(p)[:1].isupper() or plain(p).lstrip("/ (“\"'[")[:1].isupper():
        m = re.match(r"^((?:<[^>]*>|[^\w<])*)(\w)", vi)
        if m:
            vi = vi[:m.start(2)] + m.group(2).upper() + vi[m.end(2):]
    return vi

def underline_lines(page):
    return [d["rect"] for d in page.get_drawings() if d["rect"].height < 1.5 and d["rect"].width > 4]

def to_html(p, unders):
    out, state = [], (False, False, False)     # sup, ital, under
    def switch(new):
        nonlocal state
        if new == state:
            return
        if state[2]: out.append("</u>")
        if state[1]: out.append("</i>")
        if state[0]: out.append("</sup>")
        if new[0]: out.append("<sup>")
        if new[1]: out.append("<i>")
        if new[2]: out.append("<u>")
        state = new
    prev = ""
    for s in p:
        chars = s["chars"]
        while chars and not chars[0][0].strip(): chars = chars[1:]
        while chars and not chars[-1][0].strip(): chars = chars[:-1]
        if not chars: continue
        ul = [r for r in unders if -0.5 < r.y0 - s["base"] < 4 and r.x0 < s["bbox"].x1 and r.x1 > s["bbox"].x0]
        if prev:
            if prev.endswith("-") and chars[0][0].islower():
                for i in range(len(out) - 1, -1, -1):
                    if out[i] == "-": del out[i]; break
            else:
                out.append(" ")
        for c, r, o, sup, it in chars:
            u = any(a.x0 - 0.5 <= (r.x0 + r.x1) / 2 <= a.x1 + 0.5 for a in ul)
            switch((sup, it, u and not sup))
            out.append(html.escape(c, quote=False) if c != "-" else "-")
        prev = "".join(c[0] for c in chars)
    switch((False, False, False))
    return "".join(out)

class Words(HTMLParser):
    def __init__(self):
        super().__init__(); self.words = []; self.st = {"sup": 0, "i": 0, "u": 0}; self.glue = False
    def handle_starttag(self, t, a):
        if t in self.st: self.st[t] += 1
    def handle_endtag(self, t):
        if t in self.st: self.st[t] = max(0, self.st[t] - 1)
    def handle_data(self, d):
        for i, part in enumerate(re.split(r"[ \t\r\n]+", d)):
            if i: self.glue = False
            if not part: continue
            fl = (self.st["sup"] > 0, self.st["i"] > 0, self.st["u"] > 0)
            if (self.glue or fl[0]) and self.words:
                self.words[-1].append((part, fl))
            else:
                self.words.append([(part, fl)])
            self.glue = True

# ---------------------------------------------------------------- dịch
class Translator:
    """Google Dịch (bản web miễn phí, không cần tài khoản, không cần khóa). Có bộ nhớ đệm theo sách."""
    URL = "https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=vi&format=html"

    def __init__(self, cache_file=None):
        self.file = cache_file
        self.cache = {}
        if cache_file and os.path.exists(cache_file):
            with open(cache_file, encoding="utf-8") as f:
                self.cache = json.load(f)
        self.captions, self.fixes = load_glossary()

    def _post(self, texts):
        data = urllib.parse.urlencode([("q", t) for t in texts]).encode()
        for k in range(5):
            try:
                req = urllib.request.Request(self.URL, data=data, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=40) as r:
                    res = json.loads(r.read().decode("utf-8"))
                return [x if isinstance(x, str) else x[0] for x in res]
            except Exception as e:
                err = e
                time.sleep(2 * (k + 1) ** 2)
        raise RuntimeError("Không kết nối được Google Dịch (kiểm tra mạng, hoặc đợi vài phút rồi bấm Dịch tiếp). Chi tiết: %s" % err)

    def translate(self, items):
        need = [t for t in dict.fromkeys(items) if t not in self.cache and caption(t, self.captions) is None]
        batch, size = [], 0
        for t in need + [None]:
            if batch and (t is None or size + len(t) > 4000 or len(batch) >= 40):
                for src, vi in zip(batch, self._post(batch)):
                    self.cache[src] = vi
                batch, size = [], 0
            if t is not None:
                batch.append(t); size += len(t)
        if need and self.file:
            tmp = self.file + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.cache, f, ensure_ascii=False)
            os.replace(tmp, self.file)
        out = []
        for t in items:
            c = caption(t, self.captions)
            if c is None:
                c = self.cache[t]
                low = t.lower()
                for en, sai, dung in self.fixes:
                    if re.search(r"\b" + en + r"\b", low):
                        c = re.sub(sai, lambda m: dung[:1].upper() + dung[1:] if m.group(0)[0].isupper() else dung, c, flags=re.I)
            out.append(c)
        return out

def load_glossary():
    cap, fix = {}, []
    path = os.path.join(HERE, "thuat-ngu.txt")
    if os.path.exists(path):
        for line in open(path, encoding="utf-8-sig"):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            a = [x.strip() for x in line.split("|")]
            if len(a) == 2:
                cap[a[0].lower()] = a[1]
            elif len(a) == 3:
                fix.append((a[0].lower(), a[1], a[2]))
    return cap, fix

def caption(t, cap):
    """Nhãn bản vẽ ngắn (Floor plan, Section...) dịch theo bảng thuật ngữ."""
    m = re.match(r"^(\W*)(.*?)(\W*)$", t)
    v = cap.get(m.group(2).lower()) if m else None
    if v is None:
        return None
    if m.group(2).isupper(): v = v.upper()
    return m.group(1) + v + m.group(3)

# ---------------------------------------------------------------- đặt chữ
FONTS = {}
def font(name):
    if name not in FONTS:
        FONTS[name] = pymupdf.Font(fontfile=os.path.join(HERE, "fonts", name))
    return FONTS[name]

def pick_font(orig, ital):
    o = orig.lower()
    bold = bool(re.search(r"bold|-bd|black|heavy", o))
    cond = bool(re.search(r"cond|-cn|narrow", o))
    if not bold and re.search(r"-th|thin|light|-lt", o):
        return font("Roboto-LightItalic.ttf" if ital else "Roboto-Light.ttf")
    st = ("bolditalic" if ital else "bold") if bold else ("italic" if ital else "regular")
    return font("texgyreheros%s-%s.otf" % ("cn" if cond else "", st))

def small_caps(t, small):
    if not small:
        return [(t, 1)]
    return [(c.upper(), 0.78 if c.islower() else 1) for c in t]

def flow(words, slots, size, squeeze, orig, justify, small=False):
    """Xếp từ vào các dòng. Trả về danh sách dòng hoặc None nếu không đủ chỗ."""
    lines, i = [], 0
    space = pick_font(orig, False).text_length(" ", size) * squeeze
    def width(w):
        return sum(pick_font(orig, fl[1]).text_length(piece, size * k * (0.6 if fl[0] else 1))
                   for t, fl in w for piece, k in small_caps(t, small)) * squeeze
    for x0, x1, y in slots:
        cur, used = [], 0
        while i < len(words):
            w = width(words[i])
            if cur and used + space + w > x1 - x0 + 0.5:
                break
            if not cur and w > x1 - x0 + 0.5:
                return None
            used += (space if cur else 0) + w
            cur.append((words[i], w)); i += 1
        gap = space
        if justify and i < len(words) and len(cur) > 1:
            gap = min(space + (x1 - x0 - used) / (len(cur) - 1), space * 3.5)
        lines.append((x0, y, cur, gap))
        if i >= len(words):
            return lines
    return None

def layout(job, scale):
    """Tìm cỡ chữ lớn nhất (<= scale) nhét vừa đoạn."""
    words, size0 = job["words"], job["size"]
    for k in (1, .96, .92, .88, .84, .8, .75, .7, .64, .58, .5):
        if k > scale: continue
        for sq in (1.0, 0.95, 0.9, 0.86):
            r = flow(words, job["slots"](k), size0 * k, sq, job["font"], job["justify"], job.get("small"))
            if r:
                return r, size0 * k, sq, k
    r = None
    k = .5
    while r is None and k > .2:
        k -= .05
        r = flow(words, job["slots"](k), size0 * k, .8, job["font"], False)
    return r or [], size0 * k, .8, k

def make_job(p, paras, images, pagerect):
    size = p[0]["size"]
    box = pymupdf.Rect(p[0]["bbox"])
    for s in p[1:]:
        box |= s["bbox"]
    others = [s["bbox"] for q in paras if q is not p for s in q]
    interleaved = any((o & box).get_area() > 0.3 * o.get_area() for o in others if o.get_area())
    # mép phải: rộng bằng cột; dòng đơn thì được nới sang chỗ trống
    colx1 = box.x1
    for q in paras:
        if q[0]["key"] == p[0]["key"]:
            for s in q:
                if abs(s["bbox"].x0 - box.x0) < 12: colx1 = max(colx1, s["bbox"].x1)
    if len(p) == 1 and colx1 <= box.x1 + 1:
        limit = min([o.x0 - 4 for o in others + images if o.x0 > box.x1 - 1 and o.y0 < box.y1 and o.y1 > box.y0] + [pagerect.x1 - 20])
        colx1 = max(box.x1, min(limit, box.x1 + max(box.width * 0.6, 40)))
    bases = [s["base"] for s in p]
    dys = sorted(b - a for a, b in zip(bases, bases[1:]))
    lead = dys[len(dys) // 2] if dys else size * 1.45
    bottom = min([o.y0 - 1 for o in others + images if o.y0 >= box.y1 - 1 and o.x0 < colx1 and o.x1 > box.x0] + [pagerect.y1 - 30])
    bottom = min(bottom, box.y1 + lead * max(2, len(p) * 0.35))
    xs0 = [s["bbox"].x0 for s in p]
    justify = len(p) >= 3 and all(colx1 - s["bbox"].x1 < 2.5 for s in p[:-1])
    def slots(k):
        if interleaved:
            return [(s["bbox"].x0, colx1, s["base"]) for s in p]
        ld = lead * (1 if k >= .96 else max(k + .03, .8))
        out, y, i = [], bases[0], 0
        desc = size * 0.28
        while i < len(p) or y + desc <= bottom:
            x0 = xs0[0] if i == 0 else (min(xs0[1:]) if len(p) > 1 else xs0[0])
            out.append((x0, colx1, y)); y += ld; i += 1
            if i >= len(p) and y + desc > bottom: break
        return out
    return {"slots": slots, "size": size, "font": p[0]["font"], "justify": justify, "key": p[0]["key"]}

def rgb(c):
    return ((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255)

def translate_page(doc, pno, styles, tr):
    """Sửa trực tiếp trang pno của doc. Trả về số đoạn đã dịch."""
    with LOCK:
        page = doc[pno]
        page.remove_rotation()
        paras = paragraphs(page_segments(page))
        todo = [p for p in paras if is_english(p, styles)]
        if not todo:
            return 0
        unders = underline_lines(page)
        src = [to_html(p, unders) for p in todo]
        images = [pymupdf.Rect(i["bbox"]) for i in page.get_image_info()]
        images = [r for r in images if r.get_area() < 0.8 * page.rect.get_area()]
    upper = [plain(p).isupper() or bool(p[0].get("small")) for p in todo]
    res = tr.translate([h.lower() if u else h for h, u in zip(src, upper)])   # chờ mạng, không giữ khóa
    res = [recase(v, u, p) for v, u, p in zip(res, upper, todo)]
    with LOCK:
        jobs = []
        for p, vi in zip(todo, res):
            w = Words(); w.feed(vi); w.close()
            d = p[0]["dir"]
            if d == (1, 0):
                job = make_job(p, paras, images, page.rect)
            else:                                              # chữ xoay dọc
                s = p[0]; r = s["bbox"]
                job = {"slots": lambda k, L=r.height * 1.25: [(0, L, 0)], "size": s["size"], "font": s["font"],
                       "justify": False, "key": s["key"], "origin": s["chars"][0][2], "dir": d}
            job.update(words=w.words, para=p, small=p[0].get("small"))
            jobs.append(job)
        under_used = []
        for p in todo:
            for s in p:
                r = s["bbox"]; h = s["size"]
                if s["dir"] == (1, 0):                         # một vùng xóa cho mỗi mảnh dòng
                    page.add_redact_annot(pymupdf.Rect(r.x0 + .3, s["base"] - h * .55, r.x1 - .3, s["base"] - h * .1), fill=False)
                else:
                    page.add_redact_annot(pymupdf.Rect(r.x0 + r.width * .3, r.y0 + .3, r.x1 - r.width * .3, r.y1 - .3), fill=False)
                for u in unders:
                    if -0.5 < u.y0 - s["base"] < 4 and u.x0 < s["bbox"].x1 and u.x1 > s["bbox"].x0:
                        under_used.append(u)
        page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
        if under_used:                                         # bỏ gạch chân cũ (vẽ lại dưới chữ Việt)
            for u in under_used:
                page.add_redact_annot(pymupdf.Rect(u.x0 - .5, u.y0 - 1, u.x1 + .5, u.y1 + 1), fill=False)
            page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED,
                                  text=pymupdf.PDF_REDACT_TEXT_NONE)
        # cỡ chữ đồng đều giữa các đoạn cùng kiểu trên trang
        first = [layout(j, 1)[3] for j in jobs]
        common = {}
        for j, k in zip(jobs, first):
            common.setdefault(j["key"], []).append(k)
        common = {key: max(sorted(v)[len(v) // 4], .84) for key, v in common.items()}
        for j in jobs:
            lines, size, sq, _ = layout(j, common[j["key"]])
            col = rgb(j["key"][2])
            writers = pymupdf.TextWriter(page.rect, color=col)
            rules = []
            for x0, y, cur, gap in lines:
                if "dir" in j:
                    x0, y = j["origin"]
                x = 0
                small = j["para"][0].get("small")
                for w, ww in cur:
                    for t, fl in w:
                        f = pick_font(j["font"], fl[1]); fs = size * (0.6 if fl[0] else 1)
                        start = x
                        for piece, k in small_caps(t, small):
                            writers.append((x0 + x, y - (size * 0.36 if fl[0] else 0)), piece, font=f, fontsize=fs * k)
                            x += f.text_length(piece, fs * k)
                        if fl[2]:
                            if rules and abs(rules[-1][2] - (x0 + start)) <= gap / sq + .5:
                                rules[-1] = (rules[-1][0], rules[-1][1], x0 + x)
                            else:
                                rules.append((x0 + start, y + size * 0.17, x0 + x))
                    x += gap / sq
                # nén ngang quanh mép trái của dòng
                m = pymupdf.Matrix(sq, 1)
                if "dir" in j:
                    m = m * pymupdf.Matrix(90 if j["dir"] == (0, -1) else -90)
                writers.write_text(page, morph=(pymupdf.Point(x0, y), m))
                for a, yy, b in rules:
                    page.draw_line((x0 + (a - x0) * sq, yy), (x0 + (b - x0) * sq, yy), color=col, width=0.4)
                rules = []
                writers = pymupdf.TextWriter(page.rect, color=col)
        return len(jobs)

def finish(doc, path):
    with LOCK:
        doc.save(path, garbage=3, deflate=True)

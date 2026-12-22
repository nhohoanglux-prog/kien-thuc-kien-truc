(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== PDF: quét đối tượng, kiểm xref, dựng lại xref/trailer/catalog ===== */
function balanced(s, i) { // s[i..] bắt đầu bằng "<<"; trả vị trí sau ">>" tương ứng
  var d = 0, n = s.length;
  for (var k = i; k < n - 1; k++) {
    var c = s.charCodeAt(k);
    if (c === 40) { var dp = 1; k++; while (k < n && dp > 0) { var ch = s.charCodeAt(k); if (ch === 92) k++; else if (ch === 40) dp++; else if (ch === 41) dp--; k++; } k--; continue; }
    if (c === 60 && s.charCodeAt(k + 1) === 60) { d++; k++; continue; }
    if (c === 62 && s.charCodeAt(k + 1) === 62) { d--; k++; if (d === 0) return k + 1; }
  }
  return -1;
}
function dictOf(s, from) { var i = s.indexOf('<<', from); if (i < 0) return null; var e = balanced(s, i); return e < 0 ? s.substring(i) : s.substring(i, e); }
function getRef(d, key) { var m = new RegExp('/' + key + '\\s+(\\d+)\\s+(\\d+)\\s+R').exec(d); return m ? { num: +m[1], gen: +m[2] } : null; }
function getInt(d, key) { var m = new RegExp('/' + key + '\\s+(-?\\d+)(?!\\s+\\d+\\s+R)').exec(d); return m ? +m[1] : null; }

function scanObjects(b) {
  var s = U.latin1(b), objs = {}, order = [], re = /(?:^|[\s>\]\)])(\d{1,10})[ \t\r\n]+(\d{1,5})[ \t\r\n]+obj\b/g, m, pos = 0, trunc = 0, noEnd = 0;
  var trailers = [], total = s.length;
  while (pos < total) {
    re.lastIndex = pos; m = re.exec(s); if (!m) break;
    var objStart = m.index + (m[0].length - m[0].replace(/^[\s>\]\)]/, '').length); // bỏ ký tự đệm đầu
    var num = +m[1], gen = +m[2], bodyStart = re.lastIndex;
    var ie = s.indexOf('endobj', bodyStart), sm = /(>>|\)|\])[ \t\r\n]*stream(\r\n|\n|\r)/g; sm.lastIndex = bodyStart; var st = sm.exec(s);
    var o = { num: num, gen: gen, start: objStart, bodyStart: bodyStart, isStream: false, partial: false, noEndobj: false };
    // chỗ bắt đầu object kế để phát hiện thiếu endobj
    var nm = /[ \t\r\n](\d{1,10})[ \t\r\n]+\d{1,5}[ \t\r\n]+obj\b/g; nm.lastIndex = bodyStart; var nx = nm.exec(s);
    if (st && (ie < 0 || st.index < ie) && (!nx || st.index < nx.index)) {
      o.isStream = true; o.dict = s.substring(bodyStart, st.index + 1).trim();
      var dstart = st.index + st[0].length; o.dataStart = dstart;
      var dd = dictOf(s, bodyStart) || '', len = getInt(dd, 'Length'), dend = -1;
      if (len !== null && dstart + len <= total && /^[ \t\r\n]*endstream/.test(s.substr(dstart + len, 12))) dend = dstart + len;
      if (dend < 0) { var es = s.indexOf('endstream', dstart); if (es >= 0) { dend = es; if (s.charAt(dend - 1) === '\n') dend--; if (s.charAt(dend - 1) === '\r') dend--; } }
      if (dend < 0) { o.partial = true; o.dataEnd = total; o.end = total; trunc++; }
      else {
        o.dataEnd = dend; var es2 = s.indexOf('endstream', dend), eo = es2 >= 0 ? s.indexOf('endobj', es2) : -1;
        if (eo >= 0) o.end = eo + 6; else { o.end = es2 >= 0 ? es2 + 9 : dend; o.noEndobj = true; noEnd++; }
      }
      o.declLen = len;
    } else if (ie >= 0 && (!nx || ie < nx.index)) { o.end = ie + 6; o.dict = s.substring(bodyStart, ie); }
    else if (nx) { o.end = nx.index + 1; o.dict = s.substring(bodyStart, nx.index); o.noEndobj = true; noEnd++; }
    else { o.end = total; o.dict = s.substring(bodyStart); o.partial = true; o.noEndobj = true; trunc++; }
    if (objs[num]) { var prev = objs[num]; if (prev.start < o.start) { } }
    if (!objs[num]) order.push(num);
    objs[num] = o; pos = o.end > pos ? o.end : bodyStart;
  }
  // trailer (ngoài object)
  var tr = /trailer\s*<</g, tm; while ((tm = tr.exec(s))) { var d = dictOf(s, tm.index + 7); if (d) trailers.push({ pos: tm.index, dict: d }); }
  return { s: s, objs: objs, order: order, trailers: trailers, trunc: trunc, noEnd: noEnd };
}
function parseObjStm(b, o, sc) {
  if (!/\/Type\s*\/ObjStm/.test(o.dict) || !o.isStream || !/FlateDecode|\/Fl\b/.test(o.dict)) return null;
  var N = getInt(o.dict, 'N'), First = getInt(o.dict, 'First'); if (!N || !First) return null;
  var r = KP.inflateZlib(b, o.dataStart); if (!r.out.length) return null;
  var txt = U.latin1(r.out), nums = txt.substring(0, First).trim().split(/\s+/).map(Number), res = [];
  for (var i = 0; i + 1 < nums.length && res.length < N; i += 2) {
    var from = First + nums[i + 1], to = (i + 3 < nums.length) ? First + nums[i + 3] : txt.length;
    res.push({ num: nums[i], idx: res.length, text: txt.substring(from, to) });
  }
  return { items: res, complete: r.complete };
}
/* Đọc chuỗi xref từ startxref: trả { entries: {num:{t,a,b}}, trailer: dictStr, ok, loi } */
function readXref(b, off, sc) {
  var s = sc.s, seen = {}, entries = {}, first = null, errs = [], loops = 0;
  while (off !== null && off >= 0 && off < b.length && !seen[off] && loops++ < 200) {
    seen[off] = 1;
    var head = s.substr(off, 40), dict = null, next = null;
    if (/^\s*xref/.test(head)) {
      var p = s.indexOf('xref', off) + 4, ok = true;
      for (;;) {
        var ms = /^\s*(\d+)\s+(\d+)[ \t]*\r?\n?/.exec(s.substr(p, 40));
        if (!ms) break;
        var st = +ms[1], cnt = +ms[2]; p += ms[0].length;
        for (var k = 0; k < cnt; k++) {
          var me = /^\s*(\d{10})\s(\d{5})\s([nf])/.exec(s.substr(p, 30));
          if (!me) { ok = false; errs.push('bảng xref hỏng ở mục ' + (st + k)); break; }
          var num = st + k; if (!(num in entries)) entries[num] = { t: me[3] === 'n' ? 1 : 0, a: +me[1], b: +me[2] };
          p += me[0].length; p += /^\s*/.exec(s.substr(p, 4))[0].length > 0 ? /^[ \t]*\r?\n?/.exec(s.substr(p, 4))[0].length : 0;
        }
        if (!ok) break;
      }
      var ti = s.indexOf('trailer', p - 5); if (ti < 0 || ti > p + 50) { errs.push('không thấy trailer sau xref'); break; }
      dict = dictOf(s, ti); if (!dict) break;
      var xs = getInt(dict, 'XRefStm'); if (xs !== null) { var r2 = readXref(b, xs, sc); if (r2) Object.keys(r2.entries).forEach(function (n) { if (!(n in entries)) entries[n] = r2.entries[n]; }); }
      next = getInt(dict, 'Prev');
    } else if (/^\s*\d+\s+\d+\s+obj/.test(head)) {
      var objm = /^\s*(\d+)\s+(\d+)\s+obj/.exec(head), o = null;
      Object.keys(sc.objs).some(function (k) { if (sc.objs[k].start === off || sc.objs[k].start === off + (/^\s/.test(head) ? head.length - head.replace(/^\s+/, '').length : 0)) { o = sc.objs[k]; return true; } return false; });
      if (!o) { errs.push('đối tượng xref stream không đọc được'); break; }
      dict = dictOf(s, o.bodyStart); var W = /\/W\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s*\]/.exec(dict); if (!W) { errs.push('xref stream thiếu /W'); break; }
      var rr = KP.inflateZlib(b, o.dataStart); if (!rr.out.length) { errs.push('xref stream không giải nén được'); break; }
      var w0 = +W[1], w1 = +W[2], w2 = +W[3], rec = w0 + w1 + w2, size = getInt(dict, 'Size') || 0, idx = /\/Index\s*\[([^\]]*)\]/.exec(dict), ranges = idx ? idx[1].trim().split(/\s+/).map(Number) : [0, size], q = 0, d = rr.out;
      if (/\/Predictor\s+1[0-5]/.test(dict)) { // PNG predictor (thường 12) – gỡ lọc
        var cols = getInt(dict, 'Columns') || rec, rows = Math.floor(d.length / (cols + 1)), un = new Uint8Array(rows * cols), prev = new Uint8Array(cols);
        for (var r = 0; r < rows; r++) { var f = d[r * (cols + 1)]; for (var c = 0; c < cols; c++) { var x = d[r * (cols + 1) + 1 + c], a = c ? un[r * cols + c - 1] : 0, up = r ? un[(r - 1) * cols + c] : 0; un[r * cols + c] = f === 2 ? (x + up) & 255 : f === 1 ? (x + a) & 255 : x; } }
        d = un;
      }
      function rd(o2, n) { var v = 0; for (var i = 0; i < n; i++) v = v * 256 + d[o2 + i]; return v; }
      for (var ri = 0; ri + 1 < ranges.length; ri += 2) for (var kk = 0; kk < ranges[ri + 1]; kk++) {
        if (q + rec > d.length) break;
        var t = w0 ? rd(q, w0) : 1, a = rd(q + w0, w1), c2 = rd(q + w0 + w1, w2), n2 = ranges[ri] + kk; q += rec;
        if (!(n2 in entries)) entries[n2] = { t: t, a: a, b: c2 };
      }
      next = getInt(dict, 'Prev');
    } else { errs.push('startxref trỏ sai chỗ (không thấy xref/đối tượng)'); break; }
    if (!first) first = dict; off = next;
  }
  return { entries: entries, trailer: first, errs: errs };
}
function findRoot(sc, objsStm) {
  var rootRef = null, info = null, id = null, enc = null;
  var cands = sc.trailers.map(function (t) { return { pos: t.pos, dict: t.dict }; });
  sc.order.forEach(function (n) { var o = sc.objs[n]; if (o.isStream && /\/Type\s*\/XRef/.test(o.dict)) cands.push({ pos: o.start, dict: o.dict }); });
  cands.sort(function (a, c) { return a.pos - c.pos; });
  cands.forEach(function (c) { var r = getRef(c.dict, 'Root'); if (r) rootRef = r; var i = getRef(c.dict, 'Info'); if (i) info = i; var m = /\/ID\s*\[[^\]]*\]/.exec(c.dict); if (m) id = m[0]; var e = /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.exec(c.dict); if (e) enc = c.dict; });
  return { root: rootRef, info: info, id: id, encDict: enc };
}
function pdfSummary(b, o) {
  var sc = scanObjects(b), stm = {}, nStm = 0, comp = {};
  sc.order.forEach(function (n) { var ob = sc.objs[n]; var r = parseObjStm(b, ob, sc); if (r) { nStm++; r.items.forEach(function (it) { if (!comp[it.num]) comp[it.num] = { stm: n, idx: it.idx, text: it.text }; }); } });
  return { sc: sc, comp: comp, nStm: nStm };
}
function objText(S, n) { if (S.sc.objs[n] && !(S.sc.objs[n].isStream && /\/Type\s*\/XRef/.test(S.sc.objs[n].dict))) return S.sc.objs[n].dict; if (S.comp[n]) return S.comp[n].text; return null; }
function pagesInfo(S) {
  var pages = [], pagesNodes = [], all = Object.keys(S.sc.objs).map(Number).concat(Object.keys(S.comp).map(Number));
  var seen = {}; all.forEach(function (n) { if (seen[n]) return; seen[n] = 1; var t = objText(S, n); if (!t) return; if (/\/Type\s*\/Page(?![s\w])/.test(t)) pages.push(n); else if (/\/Type\s*\/Pages\b/.test(t)) pagesNodes.push(n); });
  pages.sort(function (a, c) { return a - c; });
  return { pages: pages, nodes: pagesNodes, catalogs: all.filter(function (n) { var t = objText(S, n); return t && /\/Type\s*\/Catalog\b/.test(t); }) };
}
function a85(b) {
  var out = [], t = [], i = 0, n = b.length;
  for (; i < n; i++) { var c = b[i]; if (c === 126) break; if (c <= 32) continue; if (c === 122 && !t.length) { out.push(0, 0, 0, 0); continue; } if (c < 33 || c > 117) continue; t.push(c - 33); if (t.length === 5) { var v = ((((t[0] * 85 + t[1]) * 85 + t[2]) * 85 + t[3]) * 85 + t[4]) >>> 0; out.push(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); t = []; } }
  if (t.length > 1) { var k = t.length; while (t.length < 5) t.push(84); var v2 = ((((t[0] * 85 + t[1]) * 85 + t[2]) * 85 + t[3]) * 85 + t[4]) >>> 0, by = [v2 >>> 24, (v2 >>> 16) & 255, (v2 >>> 8) & 255, v2 & 255]; for (var j = 0; j < k - 1; j++) out.push(by[j]); }
  return new Uint8Array(out);
}
function ahex(b) { var out = [], h = -1; for (var i = 0; i < b.length; i++) { var c = b[i], v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1; if (c === 62) break; if (v < 0) continue; if (h < 0) h = v; else { out.push(h * 16 + v); h = -1; } } return new Uint8Array(out); }
KP.pdfStreamData = function (bb, o) { // áp bộ lọc ASCII85/ASCIIHex rồi Flate; trả {out, complete}
  var d = bb.subarray(o.dataStart, o.dataEnd), fl = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(o.dict), names = fl ? fl[1].match(/\w+/g) || [] : [];
  for (var i = 0; i < names.length; i++) {
    if (names[i] === 'ASCII85Decode' || names[i] === 'A85') d = a85(d); else if (names[i] === 'ASCIIHexDecode' || names[i] === 'AHx') d = ahex(d);
    else if (names[i] === 'FlateDecode' || names[i] === 'Fl') { var r = KP.inflateZlib(d, 0); return { out: r.out, complete: r.complete }; }
    else return { out: d, complete: true, other: names[i] };
  }
  return { out: d, complete: true };
};
function analyzePdf(b, ctx) {
  var hdr = U.indexOf(b, '%PDF-', 0, Math.min(b.length, 4096)); if (hdr < 0) { ctx.add('loi', 'pdf-dau', 'Không thấy tiêu đề %PDF-'); return; }
  if (hdr > 0) ctx.add('canh-bao', 'pdf-rac-dau', 'Có ' + hdr + ' byte rác trước %PDF- (làm lệch mọi vị trí trong bảng xref)');
  var bb = hdr ? b.subarray(hdr) : b, ver = U.str(bb, 5, 3); ctx.meta.version = ver;
  var S = pdfSummary(bb); ctx.pdf = { S: S, hdr: hdr };
  var sc = S.sc, nobj = sc.order.length + Object.keys(S.comp).length;
  ctx.meta.soDoiTuong = nobj;
  var tail = U.latin1(bb.subarray(Math.max(0, bb.length - 2048))), eof = /%%EOF\s*$/.test(tail) || /%%EOF/.test(tail.slice(-60));
  var sx = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(tail.replace(/\s+$/, '')) || /startxref\s+(\d+)/.exec(tail.slice(tail.lastIndexOf('startxref') >= 0 ? tail.lastIndexOf('startxref') : 0));
  if (!eof) ctx.add('loi', 'pdf-eof', 'Thiếu dấu kết thúc %%EOF ở cuối file', 'File bị cắt cụt (tải/sao chép dở hoặc ghi dở). Phần xref/trailer ở cuối đã mất; công cụ quét toàn bộ đối tượng và dựng lại.');
  var xr = null;
  if (sx) { xr = readXref(bb, +sx[1], sc); }
  if (!sx) ctx.add('loi', 'pdf-startxref', 'Không có startxref ở cuối file', 'Không biết bảng xref nằm đâu; sẽ dựng lại từ đối tượng.');
  else if (!xr || !Object.keys(xr.entries).length || xr.errs.length) ctx.add('loi', 'pdf-xref', 'Bảng xref hỏng/trỏ sai', (xr && xr.errs.join('; ')) || 'Trình đọc PDF phải "sửa" khi mở, hoặc báo lỗi.');
  else {
    var bad = 0, tot = 0, ent = xr.entries;
    Object.keys(ent).forEach(function (n) { var e = ent[n]; if (e.t === 1) { tot++; var m = new RegExp('^\\s*' + n + '\\s+\\d+\\s+obj').test(sc.s.substr(e.a, 30)); if (!m) bad++; } else if (e.t === 2) { tot++; if (!S.comp[n]) bad++; } });
    if (bad) ctx.add('loi', 'pdf-xref-lech', 'Bảng xref sai vị trí ' + bad + '/' + tot + ' mục', 'Thường do file bị chỉnh/sao chép làm lệch byte. Phải dựng lại xref.'); else ctx.add('ok', 'pdf-xref', 'Bảng xref đúng (' + tot + ' mục)');
    ctx.pdf.xrOk = !bad;
  }
  var R = findRoot(sc), P = pagesInfo(S);
  ctx.pdf.R = R; ctx.pdf.P = P;
  ctx.meta.soTrang = P.pages.length;
  if (R.encDict) ctx.add('info', 'pdf-mahoa', 'PDF có mã hóa/mật khẩu', 'Không phải lỗi hỏng; công cụ giữ nguyên, không giải mã.');
  var rootOk = R.root && objText(S, R.root.num) && /\/Type\s*\/Catalog/.test(objText(S, R.root.num));
  if (!rootOk) ctx.add(P.catalogs.length ? 'canh-bao' : 'loi', 'pdf-root', 'Không tìm thấy đối tượng gốc (Catalog) theo trailer', P.catalogs.length ? 'Có Catalog trong file nhưng trailer không trỏ tới.' : 'Mất cả Catalog; công cụ dựng lại cây trang từ các đối tượng Page còn.');
  else ctx.add('ok', 'pdf-root', 'Có Catalog (gốc tài liệu)');
  if (P.pages.length) ctx.add('ok', 'pdf-trang', 'Tìm thấy ' + P.pages.length + ' trang'); else ctx.add('loi', 'pdf-0trang', 'Không thấy trang nào', 'Đối tượng trang đã mất hoặc nằm trong luồng bị hỏng.');
  if (sc.trunc) ctx.add('loi', 'pdf-cut', sc.trunc + ' đối tượng bị cắt cụt giữa chừng (cuối file)', 'Phần cuối của luồng dữ liệu mất; công cụ đóng đối tượng và giữ phần còn lại.');
  if (sc.noEnd - sc.trunc > 0) ctx.add('canh-bao', 'pdf-endobj', (sc.noEnd - sc.trunc) + ' đối tượng thiếu "endobj"');
  var lenBad = 0, lenTot = 0; sc.order.forEach(function (n) { var o = sc.objs[n]; if (o.isStream && !o.partial) { lenTot++; if (o.declLen !== null && o.declLen !== undefined && o.declLen !== o.dataEnd - o.dataStart) lenBad++; } });
  if (lenBad) ctx.add('canh-bao', 'pdf-length', lenBad + '/' + lenTot + ' luồng khai báo /Length sai so với thực tế', 'Sẽ được ghi lại đúng.');
  // luồng nén hỏng
  var flBad = 0, flTot = 0, flAny = 0; sc.order.slice(0, 4000).forEach(function (n) { var o = sc.objs[n]; if (o.isStream && /FlateDecode/.test(o.dict) && !/\/Type\s*\/XRef/.test(o.dict) && !/DCTDecode|JPXDecode/.test(o.dict) && (o.dataEnd - o.dataStart) < 8e6) { flTot++; var r = KP.pdfStreamData(bb, o); if (!r.complete && !o.partial) flBad++; if (!r.complete || o.partial) flAny++; } });
  if (flBad) ctx.add('loi', 'pdf-flate', flBad + '/' + flTot + ' luồng nén (nội dung trang/ảnh) bị hỏng giữa chừng', 'Phần trang tương ứng có thể trắng hoặc thiếu ảnh. Không vá được byte hỏng; có thể trích phần còn đọc được.');
  ctx.meta.flateHong = flBad; ctx.meta.flateFrac = flTot ? flAny / flTot : 0;
  // trang có nội dung?
  var noC = 0; P.pages.forEach(function (n) { var t = objText(S, n), cr = getRef(t, 'Contents'); if (cr) { if (!S.sc.objs[cr.num] && !S.comp[cr.num]) noC++; } else if (!/\/Contents\s*\[/.test(t)) noC++; });
  if (noC) ctx.add('loi', 'pdf-trang-trang', noC + ' trang không còn nội dung (đối tượng /Contents mất) nên hiện TRẮNG');
  if (S.nStm) ctx.meta.objStm = S.nStm;
}
function parseCmap(t) { // ToUnicode: {n: số byte mỗi mã, m: {mã: chuỗi}}
  var map = {}, n = 1, cs = /begincodespacerange\s*<([0-9A-Fa-f]+)>/.exec(t); if (cs) n = Math.max(1, cs[1].length >> 1);
  function u16(h) { var r = ''; for (var i = 0; i + 3 < h.length + 0; i += 4) r += String.fromCharCode(parseInt(h.substr(i, 4), 16)); if (h.length === 2) r = String.fromCharCode(parseInt(h, 16)); return r; }
  var m, re = /beginbfchar([\s\S]*?)endbfchar/g;
  while ((m = re.exec(t))) { var pr = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g, q; while ((q = pr.exec(m[1]))) map[parseInt(q[1], 16)] = u16(q[2]); }
  re = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = re.exec(t))) {
    var rr = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\[[^\]]*\]|<[0-9A-Fa-f]+>)/g, q2;
    while ((q2 = rr.exec(m[1]))) {
      var lo = parseInt(q2[1], 16), hi = parseInt(q2[2], 16), d = q2[3];
      if (hi - lo > 70000) continue;
      if (d[0] === '[') { var hs = d.match(/<([0-9A-Fa-f]+)>/g) || []; for (var i = 0; i <= hi - lo && i < hs.length; i++) map[lo + i] = u16(hs[i].slice(1, -1)); }
      else { var base = d.slice(1, -1), s0 = u16(base), last = s0.charCodeAt(s0.length - 1); for (var k = 0; k <= hi - lo; k++) map[lo + k] = s0.slice(0, -1) + String.fromCharCode(last + k); }
    }
  }
  return { n: n, m: map };
}
function pdfText(S, bb, P) { // trích chữ từng trang, áp bảng ToUnicode của font (nếu đọc được)
  var res = [], tot = 0, cmCache = {};
  function refs(t, re) { var m, r = []; while ((m = re.exec(t))) r.push(+m[1]); return r; }
  function conts(n) { var t = objText(S, n) || '', cr = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(t); return cr ? refs(cr[1], /(\d+)\s+\d+\s+R/g) : []; }
  function fontMap(pn) { // tên font -> cmap
    var out = {}, t = objText(S, pn) || '', rs = /\/Resources\s+(\d+)\s+\d+\s+R/.exec(t); if (rs) t = objText(S, +rs[1]) || t;
    var fi = t.search(/\/Font\b/); if (fi < 0) return out;
    var rest = t.slice(fi + 5), fr = /^\s*(\d+)\s+\d+\s+R/.exec(rest), ft = fr ? (objText(S, +fr[1]) || '') : (dictOf(t, fi) || '');
    var re = /\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g, m;
    while ((m = re.exec(ft))) { var fo = objText(S, +m[2]) || '', tu = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(fo); if (!tu) continue; var k = +tu[1]; if (!(k in cmCache)) { cmCache[k] = null; try { var so = S.sc.objs[k]; if (so && so.isStream) { var r = KP.pdfStreamData(bb, so); if (r && r.out && r.out.length) cmCache[k] = parseCmap(U.latin1(r.out)); } } catch (e) {} } if (cmCache[k]) out[m[1]] = cmCache[k]; }
    return out;
  }
  function decode(bytes, cm) { // bytes: chuỗi latin1 các mã
    if (!cm) return bytes; var n = cm.n, o = '';
    for (var i = 0; i + n <= bytes.length; i += n) { var c = 0; for (var j = 0; j < n; j++) c = c * 256 + bytes.charCodeAt(i + j); o += cm.m[c] !== undefined ? cm.m[c] : (n === 1 ? String.fromCharCode(c) : ''); }
    return o;
  }
  function strs(c, fm) {
    var out = [], i = 0, L = c.length, cur = null;
    while (i < L) {
      var ch = c[i];
      if (ch === '(') { var d = 1, j = i + 1, t = ''; while (j < L && d > 0) { var x = c[j]; if (x === '\\') { var nx = c[j + 1]; if (/[0-7]/.test(nx)) { var o = /^[0-7]{1,3}/.exec(c.substr(j + 1, 3))[0]; t += String.fromCharCode(parseInt(o, 8) & 255); j += 1 + o.length; continue; } t += nx === 'n' ? '\n' : nx === 't' ? ' ' : nx; j += 2; continue; } if (x === '(') d++; else if (x === ')') { d--; if (!d) break; } t += x; j++; } out.push(decode(t, cur)); i = j + 1; }
      else if (ch === '<' && c[i + 1] !== '<') { var e = c.indexOf('>', i); if (e < 0) break; var hx = c.slice(i + 1, e).replace(/\s/g, ''); if (hx.length % 2) hx += '0'; var tt = ''; for (var h = 0; h < hx.length; h += 2) tt += String.fromCharCode(parseInt(hx.substr(h, 2), 16)); out.push(decode(tt, cur)); i = e + 1; }
      else if (ch === '/') { var m2 = /^\/([^\s\/<>\[\]()]+)\s+[-\d.]+\s+Tf\b/.exec(c.substr(i, 80)); if (m2) { cur = fm[m2[1]] || null; i += m2[0].length; } else i++; }
      else if (ch === 'T' && (c[i + 1] === '*' || c[i + 1] === 'd' || c[i + 1] === 'D') || (ch === 'E' && c[i + 1] === 'T' && /\W/.test(c[i + 2] || ' '))) { out.push('\n'); i += 2; }
      else i++;
    }
    return out.join('').replace(/[ \t]+\n/g, '\n');
  }
  P.pages.forEach(function (pn, idx) {
    var txt = '', fm = {}; try { fm = fontMap(pn); } catch (e) {}
    conts(pn).forEach(function (cn) { var o = S.sc.objs[cn]; if (!o || !o.isStream) return; try { var r = KP.pdfStreamData(bb, o); if (r && r.out && r.out.length) txt += U.latin1(r.out) + '\n'; } catch (e) {} });
    var t = strs(txt, fm).replace(/[\x00-\x08\x0B-\x1F]/g, '').trim(); tot += t.length; res.push('--- Trang ' + (idx + 1) + ' ---\n' + t);
  });
  return tot >= 20 ? res.join('\n\n') : '';
}
function repairPdf(b, ctx, out) {
  var hdr = ctx.pdf ? ctx.pdf.hdr : Math.max(0, U.indexOf(b, '%PDF-', 0, 4096)), bb = hdr ? b.subarray(hdr) : b, S = ctx.pdf ? ctx.pdf.S : pdfSummary(bb), sc = S.sc;
  var R = ctx.pdf ? ctx.pdf.R : findRoot(sc), P = ctx.pdf ? ctx.pdf.P : pagesInfo(S), acts = [], parts = [], offsets = {}, nums = sc.order.slice().sort(function (a, c) { return a - c; });
  var ver = /^\d\.\d$/.test(ctx.meta.version || '') ? ctx.meta.version : '1.7', usedXrefStm = false;
  var maxNum = 0; nums.concat(Object.keys(S.comp).map(Number)).forEach(function (n) { if (n > maxNum) maxNum = n; });
  var fixLen = 0, closed = 0, extra = {}; // extra: đối tượng dựng thêm {num: text}
  // dựng lại cây trang nếu cần
  function blankPage(n) { var t = objText(S, n), cr = getRef(t, 'Contents'); if (cr) return !S.sc.objs[cr.num] && !S.comp[cr.num]; return !/\/Contents\s*\[/.test(t); }
  var blankN = P.pages.filter(blankPage).length;
  if (ctx._onlyGood) P = { pages: P.pages.filter(function (n) { return !blankPage(n); }), catalogs: P.catalogs };
  var rootOk = R.root && objText(S, R.root.num) && /\/Type\s*\/Catalog/.test(objText(S, R.root.num));
  var rootRef = R.root;
  var treeOk = !ctx._onlyGood && rootOk && (function () { var t = objText(S, R.root.num), pr = getRef(t, 'Pages'); if (!(pr && objText(S, pr.num) && /\/Type\s*\/Pages/.test(objText(S, pr.num)))) return false; var seenK = {}; function kidsOk(n, dep) { if (dep > 40 || seenK[n]) return dep <= 40; seenK[n] = 1; var tt = objText(S, n) || '', km = /\/Kids\s*\[([^\]]*)\]/.exec(tt); if (!km) return false; if (km[1].replace(/\d+\s+\d+\s+R/g, '').replace(/\s+/g, '') !== '') return false; var rr = /(\d+)\s+\d+\s+R/g, m2; while ((m2 = rr.exec(km[1]))) { var kt = objText(S, +m2[1]); if (!kt) return false; if (/\/Type\s*\/Pages\b/.test(kt)) { if (!kidsOk(+m2[1], dep + 1)) return false; } else if (!/\/Type\s*\/Page(?![s\w])/.test(kt)) return false; } return true; } return kidsOk(pr.num, 0); })();
  var pageEdits = {};
  if (!treeOk && P.pages.length) {
    var pagesRoot = ++maxNum, cat = rootOk ? R.root.num : ++maxNum;
    // nếu có Catalog còn sống, giữ và đổi /Pages
    var kids = P.pages.map(function (n) { return n + ' 0 R'; }).join(' ');
    extra[pagesRoot] = '<< /Type /Pages /Count ' + P.pages.length + ' /Kids [' + kids + '] /MediaBox [0 0 595.28 841.89] >>';
    P.pages.forEach(function (n) { pageEdits[n] = pagesRoot; });
    if (rootOk) { pageEdits.__catalog = { num: cat, pages: pagesRoot }; } else { extra[cat] = '<< /Type /Catalog /Pages ' + pagesRoot + ' 0 R >>'; rootRef = { num: cat, gen: 0 }; }
    acts.push('Dựng lại cây trang: ' + P.pages.length + ' trang gom dưới một nút Pages mới' + (rootOk ? '' : ' và Catalog mới') + ' (khổ giấy mặc định A4 nếu trang không tự khai báo).');
  } else if (!rootOk && P.catalogs.length) { rootRef = { num: P.catalogs[P.catalogs.length - 1], gen: 0 }; acts.push('Chọn Catalog #' + rootRef.num + ' làm gốc tài liệu (trailer cũ không còn).'); }
  if (!rootRef) return null;
  var hasXrefStream = sc.order.some(function (n) { return sc.objs[n].isStream && /\/Type\s*\/XRef/.test(sc.objs[n].dict); });
  var needStm = Object.keys(S.comp).length > 0 || hasXrefStream && S.nStm > 0;
  var header = '%PDF-' + (needStm && +ver < 1.5 ? '1.5' : ver) + '\n%\xE2\xE3\xCF\xD3\n';
  parts.push(U.fromLatin1(header)); var pos = header.length;
  function emit(bytes) { parts.push(bytes); pos += bytes.length; }
  var written = {}, skipped = 0;
  nums.forEach(function (n) {
    var o = sc.objs[n];
    if (o.isStream && /\/Type\s*\/XRef/.test(o.dict)) { skipped++; return; }
    var s = sc.s, head = s.substring(o.start, o.isStream ? o.dataStart : o.end), tailB = null, body = null;
    if (!o.isStream && P.pages.indexOf(n) >= 0 && /[\x00-\x08\x0E-\x1F\x7F-\xFF]/.test(head)) { // dict của trang bị ghi rác giữa chừng: dựng lại bản tối thiểu
      var cm = /\/Contents\s+(\d+\s+\d+\s+R)/.exec(head), mb = /\/MediaBox\s*\[[^\]]*\]/.exec(head), par = pageEdits[n] ? pageEdits[n] + ' 0 R' : ((/\/Parent\s+(\d+\s+\d+\s+R)/.exec(head) || [])[1] || ''), res = '<< >>';
      for (var si = 0; si < P.pages.length; si++) { var sh = P.pages[si] !== n && sc.objs[P.pages[si]] ? sc.s.substring(sc.objs[P.pages[si]].start, sc.objs[P.pages[si]].end) : '', ri = sh.indexOf('/Resources'); if (ri >= 0 && !/[\x00-\x08\x0E-\x1F\x7F-\xFF]/.test(sh)) { var d0 = sh.indexOf('<<', ri), dd = 0, k2 = d0; if (d0 > 0) { for (; k2 < sh.length - 1; k2++) { if (sh.substr(k2, 2) === '<<') { dd++; k2++; } else if (sh.substr(k2, 2) === '>>') { dd--; k2++; if (!dd) { res = sh.substring(d0, k2 + 1); break; } } } } break; } }
      head = n + ' 0 obj\n<< /Type /Page' + (par ? ' /Parent ' + par : '') + (cm ? ' /Contents ' + cm[1] : '') + ' /MediaBox ' + (mb ? mb[0].replace(/^\/MediaBox\s*/, '') : '[0 0 595.28 841.89]') + ' /Resources ' + res + ' >>\n'; pageEdits[n] = 0; acts.push('Trang ' + n + ': phần khai báo trang bị ghi rác, đã dựng lại khai báo tối thiểu (giữ nội dung trang).'); fixLen++;
    }
    if (pageEdits[n]) head = head.replace(/\/Parent\s+\d+\s+\d+\s+R/, '').replace('<<', '<< /Parent ' + pageEdits[n] + ' 0 R ');
    if (pageEdits.__catalog && n === pageEdits.__catalog.num) head = head.replace(/\/Pages\s+\d+\s+\d+\s+R/, '/Pages ' + pageEdits.__catalog.pages + ' 0 R');
    offsets[n] = pos;
    if (o.isStream) {
      var dl = o.dataEnd - o.dataStart;
      if (o.declLen !== dl) { var h2 = head.replace(/\/Length\s+\d+(\s+\d+\s+R)?/, '/Length ' + dl); if (h2 !== head) { head = h2; fixLen++; } }
      emit(U.fromLatin1(head)); emit(bb.subarray(o.dataStart, o.dataEnd)); emit(U.fromLatin1('\nendstream\nendobj\n'));
      if (o.partial) closed++;
    } else { emit(U.fromLatin1(head.replace(/\s*$/, '') .replace(/endobj$/, '') + (/endobj\s*$/.test(head) ? '' : '') )); emit(U.fromLatin1(/endobj\s*$/.test(head) ? '\n' : '\nendobj\n')); if (!/endobj\s*$/.test(head)) closed++; }
    written[n] = 1;
  });
  // đối tượng dựng thêm
  Object.keys(extra).forEach(function (k) { offsets[k] = pos; emit(U.fromLatin1(k + ' 0 obj\n' + extra[k] + '\nendobj\n')); written[k] = 1; });
  // đối tượng trong ObjStm: ghi kèm xref type 2
  var comp = S.comp, cNums = Object.keys(comp).map(Number).filter(function (n) { return !written[n]; });
  var size = maxNum + 1 + (needStm ? 1 : 0);
  var trailerCore = '/Root ' + rootRef.num + ' ' + (rootRef.gen || 0) + ' R' + (R.info && (objText(S, R.info.num)) ? ' /Info ' + R.info.num + ' ' + R.info.gen + ' R' : '') + (R.id ? ' ' + R.id : '');
  if (R.encDict) { var em = /\/Encrypt\s+(\d+\s+\d+\s+R|<<[\s\S]*?>>)/.exec(R.encDict); if (em) trailerCore += ' /Encrypt ' + em[1]; }
  var xrefPos = pos;
  if (needStm) {
    var xn = maxNum + 1, W = [1, 4, 2], rows = new Uint8Array((xn + 1) * 7);
    for (var i = 0; i <= xn; i++) { var q = i * 7, e = null; if (i === xn) { rows[q] = 1; U.wbe32(rows, q + 1, pos); } else if (offsets[i] !== undefined) { rows[q] = 1; U.wbe32(rows, q + 1, offsets[i]); } else if (comp[i] && !written[i]) { rows[q] = 2; U.wbe32(rows, q + 1, comp[i].stm); rows[q + 5] = (comp[i].idx >> 8) & 255; rows[q + 6] = comp[i].idx & 255; } else { rows[q] = 0; if (i === 0) rows[q + 5] = 255, rows[q + 6] = 255; } }
    var xd = '<< /Type /XRef /Size ' + (xn + 1) + ' /W [1 4 2] /Length ' + rows.length + ' ' + trailerCore + ' >>';
    emit(U.fromLatin1(xn + ' 0 obj\n' + xd + '\nstream\n')); emit(rows); emit(U.fromLatin1('\nendstream\nendobj\n'));
    emit(U.fromLatin1('startxref\n' + xrefPos + '\n%%EOF\n'));
  } else {
    var sb = ['xref\n0 ' + (maxNum + 1) + '\n'];
    for (var j = 0; j <= maxNum; j++) sb.push(offsets[j] !== undefined ? ('0000000000' + offsets[j]).slice(-10) + ' 00000 n \n' : (j === 0 ? '0000000000 65535 f \n' : '0000000000 00000 f \n'));
    sb.push('trailer\n<< /Size ' + (maxNum + 1) + ' ' + trailerCore + ' >>\nstartxref\n' + xrefPos + '\n%%EOF\n');
    emit(U.fromLatin1(sb.join('')));
  }
  var bytes = U.concat(parts);
  acts.unshift('Quét ' + nums.length + ' đối tượng' + (cNums.length ? ' (+' + cNums.length + ' trong ObjStm)' : '') + ' và dựng lại ' + (needStm ? 'bảng xref dạng luồng (xref stream)' : 'bảng xref cổ điển') + ' + trailer + %%EOF mới, vị trí đúng từng đối tượng.');
  if (fixLen) acts.push('Sửa lại /Length đúng thực tế cho ' + fixLen + ' luồng.');
  if (closed) acts.push('Đóng lại ' + closed + ' đối tượng bị cắt cụt (giữ phần dữ liệu còn).');
  if (hdr) acts.push('Bỏ ' + hdr + ' byte rác phía trước tiêu đề.');
  if (R.encDict) acts.push('PDF có mã hóa: giữ nguyên /Encrypt và /ID, không giải mã.');
  var conf = 92 - Math.min(60, (ctx.meta.flateHong || 0) * 6 + (sc.trunc ? 12 : 0)); conf -= Math.round(55 * (ctx.meta.flateFrac || 0)); if (P.pages.length && blankN) conf -= Math.round(45 * blankN / P.pages.length); if (!P.pages.length) conf = Math.min(conf, 20);
  var nm = U.stem(ctx.name) + '.khoi-phuc.pdf';
  out.push({ name: nm, bytes: bytes, mota: 'PDF đã dựng lại xref/trailer' + (ctx.meta.flateHong || sc.trunc ? ' (khôi phục một phần)' : ''), tin: Math.max(5, conf) });
  out.actions = (out.actions || []).concat(acts); out.partial = !!(ctx.meta.flateHong || sc.trunc);
  if (!ctx._onlyGood && !ctx._noText && (ctx.meta.flateHong || sc.trunc || blankN > 0)) { try { var tx = pdfText(S, bb, P); if (tx) { out.push({ name: U.stem(ctx.name) + '.van-ban-trich-ra.txt', bytes: U.utf8(tx), mota: 'Chữ trích ra từ các trang đọc được (phòng khi PDF vẫn không mở trọn vẹn); font không có bảng ToUnicode có thể ra ký tự lạ', tin: 60 }); if (KP.themUnicode) KP.themUnicode(out, tx, U.stem(ctx.name), 60); } } catch (e) {} }
  if (!ctx._onlyGood && blankN > 0 && blankN < P.pages.length) { // bản thứ hai: bỏ trang trắng (mất nội dung)
    ctx._onlyGood = true; var o2 = []; try { repairPdf(b, ctx, o2); } finally { ctx._onlyGood = false; }
    if (o2.length) { out.push({ name: U.stem(ctx.name) + '.chi-trang-con-noi-dung.pdf', bytes: o2[0].bytes, mota: 'Chỉ giữ ' + (P.pages.length - blankN) + '/' + P.pages.length + ' trang còn nội dung (bỏ ' + blankN + ' trang trắng; số trang sẽ lệch so với bản gốc)', tin: Math.max(5, conf - 5) }); }
  }
}
KP.formats.pdf = { analyze: analyzePdf, repair: repairPdf };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

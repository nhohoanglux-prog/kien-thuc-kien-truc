(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== IN 3D (STL, OBJ/MTL, 3MF, G-code) và MAP VẬT LIỆU (EXR, HDR, TGA, DDS).
   Nguyên tắc: không sửa mảng đầu vào; không bịa hình học/chuyển động; phần lấp (đen) luôn báo rõ. */
var NUM = /^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/;
var MAXCOORD = 1e6; /* toạ độ quá 1.000.000 mm (1 km) coi là byte hỏng */
var MAXFILL = 600 * 1048576;
var STLMAX = 1e9; /* mô hình quy hoạch hay nằm rất xa gốc toạ độ, không coi đó là hỏng */
function isNum(s) { return NUM.test(s) && isFinite(+s); }
function dv(b) { return new DataView(b.buffer, b.byteOffset, b.byteLength); }
function box() { var B = { mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity] }; B.add = function (x, y, z) { var v = [x, y, z]; for (var i = 0; i < 3; i++) { if (v[i] < B.mn[i]) B.mn[i] = v[i]; if (v[i] > B.mx[i]) B.mx[i] = v[i]; } }; B.size = function () { return B.mx[0] < B.mn[0] ? null : [0, 1, 2].map(function (i) { return +(B.mx[i] - B.mn[i]).toFixed(3); }); }; return B; }
function out1(out, ctx, ext, bytes, mota, tin) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + ext, bytes: bytes, mota: mota, tin: Math.max(5, Math.min(95, Math.round(tin))) }); }
function say(out, s) { (out.actions = out.actions || []).push(s); }
/* chia dòng, giữ vị trí byte; nl=false là dòng cuối không có ký tự xuống dòng */
function lines(b) {
  var s = U.latin1(b), r = [], p = 0;
  while (p < s.length) { var e = s.indexOf('\n', p), nl = e >= 0; if (!nl) e = s.length; r.push({ t: s.substring(p, e).replace(/\r$/, ''), a: p, z: nl ? e + 1 : e, nl: nl }); p = nl ? e + 1 : e; }
  return r;
}
var GARBAGE = /[\x00-\x08\x0B\x0C\x0E-\x1F]/;

/* ---------- STL ---------- */
function stlBox(ctx, B) { var s = B.size(); if (s) { ctx.meta.hopBao = s; ctx.add('info', 'stl-hopbao', 'Kích thước hộp bao: ' + s.join(' × ') + ' mm', 'STL không ghi đơn vị; công cụ GIẢ ĐỊNH là mm.'); } }
function isAsciiStl(b) {
  if (b.length >= 84 && 84 + 50 * U.u32(b, 80) === b.length) return false;
  var head = U.latin1(b.subarray(0, Math.min(b.length, 2048)));
  return /^\s*solid\b/.test(head) && /facet|endsolid|vertex/.test(head);
}
function stlBinary(b, ctx) {
  if (b.length < 84) { ctx.add('loi', 'stl-ngan', 'STL nhị phân ngắn hơn 84 byte: không còn tam giác nào'); return; }
  var D = dv(b), decl = U.u32(b, 80), avail = Math.floor((b.length - 84) / 50), n = Math.min(decl, avail), B = box();
  var dung = decl > 0 && b.length === 84 + 50 * decl; /* độ dài khớp đúng số tam giác: file đúng cấu trúc, giữ nguyên mọi tam giác */
  function check(i) { var o = 84 + i * 50, v = [], k, zero = true; for (k = 3; k < 12; k++) { var f = D.getFloat32(o + 4 * k, true); if (!isFinite(f) || Math.abs(f) > (dung ? 3.5e38 : STLMAX)) return null; if (f !== 0) zero = false; v.push(f); } if (zero && !dung) return null; var nbad = false; for (k = 0; k < 3; k++) { var g = D.getFloat32(o + 4 * k, true); if (!isFinite(g) || Math.abs(g) > 1.5) nbad = true; } return { v: v, nbad: nbad }; }
  if (avail > decl) { /* số trong header nhỏ hơn dữ liệu: chỉ tin phần dư nếu đọc ra tam giác hợp lý */
    var good = 0, m = Math.min(avail - decl, 200); for (var j = 0; j < m; j++) { var c = check(decl + j); if (c && !c.nbad) good++; }
    if ((b.length - 84) % 50 === 0 && good >= m * 0.9) { n = avail; ctx.add('loi', 'stl-sodem', 'Số tam giác trong header (' + decl + ') nhỏ hơn dữ liệu thật (' + avail + ')', 'Phần mềm sẽ bỏ sót tam giác. Công cụ ghi lại số đúng.'); }
    else ctx.add('canh-bao', 'stl-du', 'Có ' + (b.length - 84 - decl * 50) + ' byte dư sau tam giác cuối', 'Bản sửa bỏ phần dư.');
  } else if (decl > avail) ctx.add('loi', 'stl-cut', 'File cụt (hoặc số đếm hỏng): header ghi ' + decl + ' tam giác nhưng chỉ còn ' + avail + ' tam giác trọn vẹn', 'Phần mềm đọc STL sẽ báo lỗi. Công cụ giữ các tam giác trọn và ghi lại số đúng; mô hình có thể bị thủng.');
  var keep = [], lost = 0, nfix = 0;
  for (var i = 0; i < n; i++) { var t = check(i); if (!t) { lost++; continue; } if (t.nbad && !dung) nfix++; keep.push({ i: i, nbad: t.nbad && !dung }); for (var q = 0; q < 9; q += 3) B.add(t.v[q], t.v[q + 1], t.v[q + 2]); }
  if (lost) ctx.add('loi', 'stl-nan', lost + ' tam giác hỏng (toạ độ NaN/vô cực/quá lớn, hoặc toàn số 0) sẽ bị bỏ');
  if (nfix) ctx.add('canh-bao', 'stl-phapvec', nfix + ' pháp vectơ hỏng: đặt về 0 (phần mềm tự tính lại)');
  var missing = Math.max(0, decl - n) + lost;
  ctx.meta.tamGiac = keep.length; ctx.meta.tamGiacMat = missing;
  ctx.add(keep.length ? 'info' : 'loi', 'stl-dem', 'STL nhị phân: giữ ' + keep.length + ' tam giác, mất ' + missing);
  stlBox(ctx, B);
  if (!ctx.findings.some(function (f) { return f.nivel === 'loi' || f.nivel === 'canh-bao'; })) ctx.add('ok', 'stl-ok', 'STL đúng cấu trúc');
  ctx.stl = { keep: keep, decl: decl, n: n, missing: missing, dirty: decl !== n || lost || nfix || b.length !== 84 + 50 * n };
}
function stlAscii(b, ctx) {
  var L = lines(b), solids = [], cur = null, facet = null, lost = 0, junk = 0, noEndFacet = 0, noEndSolid = 0, B = box(), total = 0;
  function solid(name) { cur = { name: name, tris: [] }; solids.push(cur); }
  function close(ended) { if (!facet) return; var ok = facet.v.length === 3 && !facet.bad; if (ok) { if (!ended) noEndFacet++; if (!cur) solid(''); cur.tris.push(facet); total++; facet.v.forEach(function (v) { B.add(+v[0], +v[1], +v[2]); }); } else lost++; facet = null; }
  for (var i = 0; i < L.length; i++) {
    var l = L[i], w = l.t.trim().split(/\s+/), k = w[0];
    if (!l.t.trim()) continue;
    if (k === 'vertex') {
      if (!facet) { facet = { n: ['0', '0', '0'], v: [] }; facet.bad = false; }
      var okv = w.length === 4 && isNum(w[1]) && isNum(w[2]) && isNum(w[3]) && Math.abs(+w[1]) <= STLMAX && Math.abs(+w[2]) <= STLMAX && Math.abs(+w[3]) <= STLMAX;
      if (!okv || !l.nl) facet.bad = true; /* dòng cuối không xuống dòng: số có thể bị cắt giữa chừng */
      facet.v.push([w[1], w[2], w[3]]);
    } else if (k === 'facet') { close(false); facet = { n: w.length >= 5 && isNum(w[2]) && isNum(w[3]) && isNum(w[4]) ? [w[2], w[3], w[4]] : ['0', '0', '0'], v: [] }; }
    else if (k === 'endfacet') close(true);
    else if (k === 'outer' || k === 'endloop') continue;
    else if (k === 'solid') { close(false); if (cur && !cur.ended) noEndSolid++; solid(l.t.trim().slice(5).trim()); }
    else if (k === 'endsolid') { close(false); if (cur) cur.ended = true; }
    else junk++;
  }
  close(false); if (cur && !cur.ended) noEndSolid++;
  if (noEndSolid) ctx.add('loi', 'stl-endsolid', 'Thiếu "endsolid": file bị cắt cụt', 'Công cụ đóng lại.');
  if (noEndFacet) ctx.add('loi', 'stl-endfacet', noEndFacet + ' tam giác đủ 3 đỉnh nhưng thiếu "endfacet": đóng lại');
  if (lost) ctx.add('loi', 'stl-mat', lost + ' tam giác dở/hỏng (thiếu đỉnh, số lỗi) bị bỏ');
  if (junk) ctx.add('loi', 'stl-rac', junk + ' dòng rác bị bỏ');
  ctx.add(total ? 'info' : 'loi', 'stl-dem', 'STL ASCII: giữ ' + total + ' tam giác, mất ' + lost + (noEndSolid ? ' (không biết còn thiếu bao nhiêu phía sau chỗ cụt)' : ''));
  ctx.meta.tamGiac = total; ctx.meta.tamGiacMat = lost;
  stlBox(ctx, B);
  if (!(noEndSolid || noEndFacet || lost || junk)) ctx.add('ok', 'stl-ok', 'STL ASCII đúng cấu trúc');
  ctx.stl = { ascii: true, solids: solids, total: total, lost: lost, cut: noEndSolid, dirty: !!(noEndSolid || noEndFacet || lost || junk) };
}
KP.formats.stl = {
  analyze: function (b, ctx) { if (isAsciiStl(b)) stlAscii(b, ctx); else stlBinary(b, ctx); },
  repair: function (b, ctx, out) {
    var s = ctx.stl; if (!s || !s.dirty) return;
    if (s.ascii) {
      if (!s.total) return; var t = [];
      s.solids.forEach(function (so) { if (!so.tris.length) return; t.push('solid ' + so.name); so.tris.forEach(function (f) { t.push(' facet normal ' + f.n.join(' '), '  outer loop'); f.v.forEach(function (v) { t.push('   vertex ' + v.join(' ')); }); t.push('  endloop', ' endfacet'); }); t.push('endsolid ' + so.name); });
      var tin = 92 * s.total / (s.total + s.lost); if (s.cut) tin = Math.min(tin, 60);
      out1(out, ctx, 'stl', U.fromLatin1(t.join('\n') + '\n'), 'STL ASCII đã đóng lại: ' + s.total + ' tam giác', tin);
    } else {
      if (!s.keep.length) return; var o = new Uint8Array(84 + 50 * s.keep.length);
      o.set(b.subarray(0, 80)); U.w32(o, 80, s.keep.length);
      s.keep.forEach(function (k, j) { var p = 84 + 50 * k.i; o.set(b.subarray(p, p + 50), 84 + 50 * j); if (k.nbad) o.fill(0, 84 + 50 * j, 96 + 50 * j); });
      out1(out, ctx, 'stl', o, 'STL nhị phân: ' + s.keep.length + ' tam giác trọn vẹn, số đếm ghi lại đúng', 92 * s.keep.length / Math.max(1, s.keep.length + s.missing));
    }
    say(out, 'Giữ tam giác trọn vẹn, bỏ phần dở/hỏng. Không tự vá lỗ thủng: kiểm trong slicer.'); out.partial = true;
  }
};

/* ---------- OBJ ---------- */
var OBJKEY = /^(v|vt|vn|vp|f|l|p|o|g|s|mg|usemtl|mtllib|cstype|deg|bmat|step|curv|curv2|surf|parm|trim|hole|scrv|sp|end|con|lod|bevel|c_interp|d_interp|shadow_obj|trace_obj|ctech|stech)$/;
var FTOK = /^(-?\d+)(?:\/(-?\d+)?(?:\/(-?\d+)?)?)?$/;
KP.formats.obj = {
  analyze: function (b, ctx) {
    var L = lines(b), cnt = { v: 0, vt: 0, vn: 0 }, bad = { v: {}, vt: {}, vn: {} }, faces = [], keep = [], junk = 0, badV = 0, tail = false, libs = [], B = box();
    for (var i = 0; i < L.length; i++) {
      var l = L[i], t = l.t.trim();
      if (!t || t.charAt(0) === '#') { if (GARBAGE.test(t)) junk++; else keep.push({ s: l.t }); continue; }
      var w = t.split(/\s+/), k = w[0];
      if (GARBAGE.test(t) || !OBJKEY.test(k)) { junk++; continue; }
      var data = k === 'v' || k === 'vt' || k === 'vn' || k === 'f';
      if (data && !l.nl) { tail = true; continue; }
      if (k === 'v' || k === 'vt' || k === 'vn') {
        var need = k === 'vt' ? 1 : 3, ok = w.length - 1 >= need && w.slice(1).every(isNum) && w.slice(1, 4).every(function (x) { return Math.abs(+x) <= 1e9; });
        cnt[k]++;
        if (ok) { keep.push({ s: l.t }); if (k === 'v') B.add(+w[1], +w[2], +w[3]); }
        else { bad[k][cnt[k]] = 1; badV++; keep.push({ s: k === 'vt' ? 'vt 0 0' : k + ' 0 0 0' }); } /* giữ chỗ để chỉ số sau không lệch */
      } else if (k === 'f') { var rec = { s: l.t, w: w.slice(1), at: { v: cnt.v, vt: cnt.vt, vn: cnt.vn } }; faces.push(rec); keep.push({ f: rec }); }
      else { if (k === 'mtllib') libs.push(U.fromUtf8(U.fromLatin1(t.slice(6).trim()))); keep.push({ s: l.t }); }
    }
    var lostF = 0, stripped = 0;
    faces.forEach(function (f) {
      if (f.w.length < 3) { f.drop = true; lostF++; return; }
      var c = f.w.map(function (x) { return FTOK.exec(x); }), noT = false, noN = false;
      function res(x, k) { var n = +x; if (n < 0) n = f.at[k] + n + 1; return n >= 1 && n <= cnt[k] && !bad[k][n]; }
      for (var j = 0; j < c.length; j++) { if (!c[j] || !res(c[j][1], 'v')) { f.drop = true; lostF++; return; } if (c[j][2] !== undefined && !res(c[j][2], 'vt')) noT = true; if (c[j][3] !== undefined && !res(c[j][3], 'vn')) noN = true; }
      if (noT || noN) { stripped++; f.s = 'f ' + c.map(function (m) { var T = noT ? undefined : m[2], N = noN ? undefined : m[3]; return m[1] + (N !== undefined ? '/' + (T || '') + '/' + N : T !== undefined ? '/' + T : ''); }).join(' '); }
    });
    var nf = faces.length - lostF;
    ctx.meta.dinh = cnt.v; ctx.meta.mat = nf; ctx.meta.matMat = lostF; ctx.meta.mtllib = libs;
    ctx.add(cnt.v && nf ? 'info' : 'loi', 'obj-dem', 'OBJ: ' + cnt.v + ' đỉnh, ' + nf + ' mặt dùng được, bỏ ' + lostF + ' mặt');
    var s = B.size(); if (s) ctx.add('info', 'obj-hopbao', 'Hộp bao: ' + s.join(' × ') + ' (đơn vị theo phần mềm xuất, OBJ không ghi)');
    if (junk) ctx.add('loi', 'obj-rac', junk + ' dòng rác/không nhận ra bị bỏ', 'Nếu dòng bỏ đi vốn là đỉnh bị hỏng chữ đầu thì chỉ số đỉnh phía sau có thể lệch: xem mô hình bằng mắt.');
    if (badV) ctx.add('loi', 'obj-dinh', badV + ' dòng đỉnh/UV/pháp vectơ hỏng: thay bằng giữ chỗ, mặt dùng đỉnh đó bị bỏ');
    if (lostF) ctx.add('loi', 'obj-mat', lostF + ' mặt tham chiếu đỉnh không tồn tại hoặc viết dở');
    if (stripped) ctx.add('canh-bao', 'obj-uv', stripped + ' mặt mất tham chiếu UV/pháp vectơ (giữ hình, bỏ UV của mặt đó)');
    if (tail) ctx.add('canh-bao', 'obj-cut', 'Dòng cuối không kết thúc bằng xuống dòng: có thể file bị cắt giữa số', 'Bản sửa bỏ dòng đó (nếu file thật ra lành thì mất đúng 1 dòng).');
    if (libs.length) ctx.add('info', 'obj-mtl', 'Tham chiếu file vật liệu: ' + libs.join(', '), 'Cần để file .mtl và ảnh map cạnh file .obj.');
    var dirty = !!(junk || badV || lostF || stripped || tail);
    if (!dirty) ctx.add('ok', 'obj-ok', 'OBJ đúng cấu trúc');
    ctx.obj = { keep: keep, dirty: dirty, nf: nf, lost: lostF + junk + badV + (tail ? 1 : 0), cut: tail };
  },
  repair: function (b, ctx, out) {
    var o = ctx.obj; if (!o || !o.dirty || !o.nf) return;
    var t = []; o.keep.forEach(function (k) { if (k.f) { if (!k.f.drop) t.push(k.f.s); } else t.push(k.s); });
    var tin = 92 * o.nf / (o.nf + o.lost); if (o.cut) tin = Math.min(tin, 65);
    out1(out, ctx, 'obj', U.fromLatin1(t.join('\n') + '\n'), 'OBJ đã lọc: ' + o.nf + ' mặt dùng được', tin);
    say(out, 'Bỏ dòng rác/dở và mặt tham chiếu sai; không tự thêm hình.'); out.partial = true;
  }
};

/* ---------- MTL ---------- */
var MTLMAP = /^(map_\w+|bump|disp|decal|refl|norm)$/i;
var MTLKEY = /^(newmtl|Ka|Kd|Ks|Ke|Ns|Ni|d|Tr|Tf|illum|sharpness|Pr|Pm|Ps|Pc|Pcr|aniso|anisor|map_\w+|bump|disp|decal|refl|norm)$/i;
var OPTN = { '-blendu': 1, '-blendv': 1, '-boost': 1, '-mm': 2, '-o': 3, '-s': 3, '-t': 3, '-texres': 1, '-clamp': 1, '-bm': 1, '-imfchan': 1, '-type': 1, '-cc': 1 };
function mapPath(rest) { var w = rest.split(/\s+/), i = 0; while (i < w.length && OPTN[w[i]] !== undefined) { var n = OPTN[w[i]]; i++; for (var j = 0; j < n && i < w.length - 1 && (j === 0 || isNum(w[i])); j++) i++; } return w.slice(i).join(' '); }
KP.formats.mtl = {
  analyze: function (b, ctx) {
    var L = lines(b), keep = [], junk = 0, maps = [], mats = 0, tail = false;
    L.forEach(function (l) {
      var t = l.t.trim();
      if (!t || t.charAt(0) === '#') { if (GARBAGE.test(t)) junk++; else keep.push(l.t); return; }
      var m = /^(\S+)(?:\s+([\s\S]*))?$/.exec(t), k = m[1], rest = m[2] || '';
      if (GARBAGE.test(t) || !MTLKEY.test(k)) { junk++; return; }
      if (MTLMAP.test(k)) { var p = mapPath(rest); if (!l.nl && !/\.\w{2,4}$/.test(p)) { tail = true; return; } maps.push({ loai: k, duong: U.fromUtf8(U.fromLatin1(p)) }); }
      else if (/^(Ka|Kd|Ks|Ke|Ns|Ni|d|Tr)$/.test(k) && !l.nl) { tail = true; return; }
      else if (k.toLowerCase() === 'newmtl') mats++;
      keep.push(l.t);
    });
    ctx.meta.vatLieu = mats; ctx.meta.maps = maps;
    ctx.add(mats ? 'info' : 'loi', 'mtl-dem', 'MTL: ' + mats + ' vật liệu, ' + maps.length + ' map tham chiếu');
    maps.forEach(function (m) { ctx.add('info', 'mtl-map', m.loai + ' → ' + m.duong); });
    var abs = maps.filter(function (m) { return /^([A-Za-z]:|\\\\|\/)/.test(m.duong); });
    if (abs.length) ctx.add('canh-bao', 'mtl-tuyetdoi', abs.length + ' map dùng đường dẫn tuyệt đối: ' + abs.slice(0, 4).map(function (m) { return m.duong; }).join(', '), 'Sang máy khác sẽ mất map. Chép ảnh cạnh file .mtl và đổi thành đường dẫn tương đối.');
    if (maps.some(function (m) { return !m.duong; })) ctx.add('loi', 'mtl-thieu', 'Có dòng map thiếu đường dẫn ảnh');
    if (maps.length) ctx.add('info', 'mtl-kiem', 'Công cụ chỉ đọc file .mtl này, KHÔNG kiểm được ảnh map có còn trên đĩa hay không');
    if (junk) ctx.add('loi', 'mtl-rac', junk + ' dòng rác bị bỏ');
    if (tail) ctx.add('canh-bao', 'mtl-cut', 'Dòng cuối dở (file bị cắt)');
    if (!junk && !tail && mats) ctx.add('ok', 'mtl-ok', 'MTL đúng cấu trúc');
    ctx.mtl = { keep: keep, dirty: !!(junk || tail), mats: mats, lost: junk + (tail ? 1 : 0) };
  },
  repair: function (b, ctx, out) {
    var m = ctx.mtl; if (!m || !m.dirty || !m.mats) return;
    out1(out, ctx, 'mtl', U.fromLatin1(m.keep.join('\n') + '\n'), 'MTL đã bỏ dòng rác/dở', m.lost > 3 ? 50 : 75);
    say(out, 'Bỏ ' + m.lost + ' dòng rác/dở; đường dẫn map giữ nguyên.'); out.partial = true;
  }
};

/* ---------- G-code ---------- */
var GOK = /^\s*($|;|\(|%|[GMT]\d|N\d|[A-Z][A-Z0-9_]+(\s|$)|[XYZEFS]-?[\d.])/;
var HEATOFF = /^\s*(M10[49]\b[^;]*\bS0(\.0*)?\b|M1[49]0\b[^;]*\bS0(\.0*)?\b|M81\b|TURN_OFF_HEATERS|PRINT_END|END_PRINT|M729\b)/i;
KP.formats.gcode = {
  analyze: function (b, ctx) {
    var L = lines(b), drop = {}, junk = 0, odd = 0, moves = 0, layers = 0, declared = 0, lastLayer = -1;
    L.forEach(function (l, i) {
      if (GARBAGE.test(l.t)) { drop[i] = 1; junk++; return; }
      if (!GOK.test(l.t)) odd++;
      if (/^\s*G[0-3]\b/.test(l.t)) moves++;
      var m = /^;\s*(?:LAYER_COUNT|total layer(?:s| number)?(?: count)?)\s*[:=]\s*(\d+)/i.exec(l.t); if (m) declared = +m[1];
      if ((m = /^;\s*LAYER:\s*(-?\d+)/.exec(l.t))) lastLayer = +m[1];
      if (/^;LAYER_CHANGE/.test(l.t)) layers++;
    });
    var last = L.length - 1; while (last >= 0 && (drop[last] || !L[last].t.trim())) last--;
    var heatOff = false; for (var i = Math.max(0, L.length - 400); i < L.length; i++) if (!drop[i] && L[i].nl && HEATOFF.test(L[i].t)) heatOff = true;
    var cutLine = L.length && !L[L.length - 1].nl && !drop[L.length - 1] && !(heatOff && /^\s*;/.test(L[L.length - 1].t));
    if (cutLine) drop[L.length - 1] = 1;
    var soLop = lastLayer >= 0 ? lastLayer + 1 : layers;
    ctx.meta.diChuyen = moves; ctx.meta.lop = soLop; ctx.meta.lopKhaiBao = declared; ctx.meta.tatNhiet = heatOff;
    ctx.add(moves ? 'info' : 'loi', 'gc-dem', 'G-code: ' + moves + ' lệnh di chuyển' + (soLop ? ', ' + soLop + (declared ? '/' + declared : '') + ' lớp' : ''));
    if (cutLine) ctx.add(heatOff ? 'canh-bao' : 'loi', 'gc-cut', 'Dòng cuối viết dở: "' + L[L.length - 1].t.slice(0, 40) + '"', 'File bị cắt cụt. Bản sửa bỏ đúng dòng dở này.');
    if (junk) ctx.add('loi', 'gc-rac', junk + ' dòng chứa byte rác/số 0', 'Bỏ đi thì mất các lệnh trong đó: đường in chỗ ấy có thể sai. NÊN cắt lớp (slice) lại từ mô hình.');
    if (odd) ctx.add('canh-bao', 'gc-la', odd + ' dòng không đúng dạng G-code (giữ nguyên, hãy kiểm tra)');
    if (declared && soLop && soLop < declared) ctx.add('loi', 'gc-thieulop', 'Thiếu lớp: chỉ có ' + soLop + '/' + declared + ' lớp', 'Phần sau đã mất, in ra sẽ thiếu phần trên.');
    if (!heatOff) ctx.add(cutLine || junk ? 'loi' : 'canh-bao', 'gc-nhiet', 'Cuối file KHÔNG thấy lệnh tắt nhiệt đầu in/bàn', 'Máy có thể giữ nhiệt sau khi chạy hết. Công cụ KHÔNG tự thêm lệnh nào: hãy cắt lớp lại, hoặc đứng canh máy và tắt tay.');
    if (!cutLine && !junk && heatOff) ctx.add('ok', 'gc-ok', 'File kết thúc đủ, có lệnh tắt nhiệt');
    ctx.gc = { L: L, drop: drop, dirty: !!(cutLine || junk), heatOff: heatOff, junk: junk, moves: moves, frac: declared && soLop ? Math.min(1, soLop / declared) : null };
  },
  repair: function (b, ctx, out) {
    var g = ctx.gc; if (!g || !g.dirty || !g.moves) return;
    var parts = []; g.L.forEach(function (l, i) { if (!g.drop[i]) parts.push(b.subarray(l.a, l.z)); });
    var tin = g.heatOff ? (g.junk ? 40 : 75) : (g.frac !== null ? 40 * g.frac : 30);
    out1(out, ctx, 'gcode', U.concat(parts), 'G-code đã bỏ dòng dở/rác (KHÔNG thêm lệnh nào). Chưa chắc in được trọn mô hình', tin);
    say(out, 'Chỉ bỏ dòng dở/rác; không sinh thêm chuyển động hay lệnh nhiệt.'); out.partial = true;
  }
};

/* ---------- 3MF ---------- */
var UNIT = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
function attr(tag, n) { var m = new RegExp('\\s' + n + '\\s*=\\s*["\']([^"\']*)["\']').exec(tag); return m ? m[1] : null; }
function fixModel(txt, cut, isRoot) {
  var r = { text: txt, changed: false, tris: 0, lostTris: 0, cut: false, verts: 0, box: box(), ok: true };
  var wellFormed = KP.xml.check(txt).ok;
  if (!wellFormed || cut) {
    var gi = txt.search(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/); if (gi >= 0) txt = txt.slice(0, gi);
    txt = txt.slice(0, txt.lastIndexOf('>') + 1);
    var c = KP.xml.close(txt, true); txt = c.text; r.cut = r.changed = true;
  }
  var unit = UNIT[(/<model\b[^>]*\bunit\s*=\s*["'](\w+)["']/.exec(txt) || [])[1]] || 1;
  txt = txt.replace(/<object\b[\s\S]*?<\/object>/g, function (obj) {
    var nv = 0; var vr = /<vertex\b[^>]*>/g, m;
    while ((m = vr.exec(obj))) { nv++; var x = attr(m[0], 'x'), y = attr(m[0], 'y'), z = attr(m[0], 'z'); if (x !== null && isNum(x) && isNum(y) && isNum(z)) r.box.add(x * unit, y * unit, z * unit); else r.ok = false; }
    r.verts += nv;
    return obj.replace(/<triangle\b[^>]*?(\/>|>\s*<\/triangle>)\s*/g, function (t) {
      var good = ['v1', 'v2', 'v3'].every(function (k) { var v = attr(t, k); return v !== null && /^\d+$/.test(v) && +v < nv; });
      if (good) { r.tris++; return t; } r.lostTris++; r.changed = true; return '';
    });
  });
  if (isRoot && r.cut) { /* mất phần <build>: khai báo lại từ các object còn tam giác */
    var items = [], om = /<object\b([^>]*)>([\s\S]*?)<\/object>/g, o;
    while ((o = om.exec(txt))) if (/<triangle\b|<component\b/.test(o[2]) && attr(o[1] + ' ', 'id') !== null) items.push(attr(o[1], 'id'));
    var used = {}; var cm = /<component\b[^>]*\bobjectid\s*=\s*["'](\d+)["']/g, q; while ((q = cm.exec(txt))) used[q[1]] = 1;
    var have = /<item\b/.test(txt);
    if (!have && items.length) {
      var build = '<build>' + items.filter(function (i) { return !used[i]; }).map(function (i) { return '<item objectid="' + i + '"/>'; }).join('') + '</build>';
      txt = txt.replace(/<build\b[^>]*\/>|<build\b[^>]*>\s*<\/build>/, ''); txt = txt.replace(/<\/model>\s*$/, build + '</model>'); r.rebuilt = true;
    }
  }
  r.text = txt; r.check = KP.xml.check(txt).ok; return r;
}
KP.formats['3mf'] = {
  analyze: function (b, ctx) {
    KP.formats.zip.analyze(b, ctx);
    var z = ctx.zip; if (!z) return;
    var models = z.entries.filter(function (e) { return /\.model$/i.test(e.name); }), res = {}, tris = 0, lost = 0, cut = false, B = box(), rootName = null;
    models.forEach(function (e) { if (/^3D\/[^\/]+\.model$/i.test(e.name) && !rootName) rootName = e.name; });
    models.forEach(function (e) {
      if (!e.data || !e.data.length) return;
      var r = fixModel(U.fromUtf8(e.data), e.status === 'cut' || e.status === 'bad', e.name === rootName);
      res[e.name] = r; tris += r.tris; lost += r.lostTris; cut = cut || r.cut;
      var s = r.box.size(); if (s) { B.add(r.box.mn[0], r.box.mn[1], r.box.mn[2]); B.add(r.box.mx[0], r.box.mx[1], r.box.mx[2]); }
      if (r.cut) ctx.add('loi', '3mf-cut', e.name + ': XML bị cắt/hỏng, cắt tại phần tử trọn cuối cùng rồi đóng thẻ' + (r.rebuilt ? '; khai báo lại <build>' : ''));
      if (r.lostTris) ctx.add('loi', '3mf-tg', e.name + ': bỏ ' + r.lostTris + ' tam giác trỏ tới đỉnh không tồn tại');
      if (!r.check || !r.ok) ctx.add('loi', '3mf-xml', e.name + ': vẫn còn lỗi XML/toạ độ sau khi sửa');
    });
    if (!rootName || !res[rootName]) ctx.add('loi', '3mf-mat', 'Mất phần mô hình chính 3D/3dmodel.model: không còn hình để khôi phục');
    ctx.meta.tamGiac = tris; ctx.meta.tamGiacMat = lost;
    ctx.add(tris ? 'info' : 'loi', '3mf-dem', '3MF: ' + tris + ' tam giác dùng được' + (cut ? ' (phần sau chỗ cắt không đếm được)' : ''));
    var s = B.size(); if (s) { ctx.meta.hopBao = s; ctx.add('info', '3mf-hopbao', 'Hộp bao đỉnh: ' + s.join(' × ') + ' mm (chưa tính phép biến đổi đặt vật)'); }
    ctx.m3 = { res: res, root: rootName, tris: tris, cut: cut, lost: lost };
  },
  repair: function (b, ctx, out) {
    var z = ctx.zip, m = ctx.m3; if (!z || !m || !m.root || !m.res[m.root] || !m.tris) return;
    var items = [], have = {}, droppedE = 0;
    z.entries.forEach(function (e) {
      var r = m.res[e.name];
      if (r) { var d = r.changed ? U.utf8(r.text) : e.data; have[e.name] = 1; items.push({ name: e.name, method: 0, raw: d, usize: d.length, crc: U.crc32(d), time: e.time, date: e.date }); return; }
      if (e.status === 'ok' || e.status === 'la') { have[e.name] = 1; items.push({ name: e.name, method: e.method, raw: e.raw, usize: e.usize, crc: e.status === 'la' ? e.hdrCrc : e.crc, time: e.time, date: e.date }); }
      else droppedE++;
    });
    function add(n, s) { var d = U.utf8(s); items.unshift({ name: n, method: 0, raw: d, usize: d.length, crc: U.crc32(d) }); }
    if (!have['_rels/.rels']) add('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/' + m.root + '"/></Relationships>');
    if (!have['[Content_Types].xml']) add('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="png" ContentType="image/png"/></Types>');
    var tin = m.cut ? 50 : 90 * m.tris / (m.tris + m.lost); if (droppedE) tin = Math.min(tin, 80);
    out1(out, ctx, '3mf', KP.zip.writeZip(items), '3MF dựng lại: ' + m.tris + ' tam giác' + (droppedE ? ', bỏ ' + droppedE + ' mục phụ hỏng' : ''), tin);
    say(out, 'Đóng gói lại 3MF từ phần còn đọc được; không tự thêm hình.'); out.partial = m.cut || droppedE > 0 || m.lost > 0;
  }
};

/* ---------- EXR ---------- */
var EXRC = ['không nén', 'RLE', 'ZIPS', 'ZIP', 'PIZ', 'PXR24', 'B44', 'B44A', 'DWAA', 'DWAB'], EXRL = [1, 1, 1, 16, 32, 16, 32, 32, 32, 256];
function exrHeader(b) {
  if (b.length < 8) return null;
  var p = 8, at = {};
  function cstr() { var e = p; while (e < b.length && b[e] && e - p < 256) e++; if (e >= b.length || b[e]) return null; var s = U.str(b, p, e - p); p = e + 1; return s; }
  for (var g = 0; g < 1000; g++) {
    if (p >= b.length) return null;
    if (!b[p]) { p++; return { at: at, end: p, flags: U.u32(b, 4) >>> 8 }; }
    var n = cstr(), t = n === null ? null : cstr(); if (t === null || p + 4 > b.length) return null;
    var sz = U.u32(b, p); p += 4; if (sz > b.length - p) return null;
    at[n] = { o: p, n: sz, t: t }; p += sz;
  }
  return null;
}
KP.formats.exr = {
  analyze: function (b, ctx) {
    var h = exrHeader(b);
    if (!h || !h.at.dataWindow || !h.at.channels || !h.at.compression) { ctx.add('loi', 'exr-hdr', 'Header EXR hỏng/cụt: không đọc được kích thước và kênh', 'Không dựng lại được; tìm bản gốc.'); return; }
    var CAN = { channels: 'chlist', compression: 'compression', dataWindow: 'box2i', displayWindow: 'box2i', lineOrder: 'lineOrder', pixelAspectRatio: 'float', screenWindowCenter: 'v2f', screenWindowWidth: 'float' };
    var hong = b[4] !== 2 || (h.flags & ~0x1E) || Object.keys(CAN).some(function (k) { return !h.at[k] || h.at[k].t !== CAN[k]; }) || Object.keys(h.at).some(function (k) { return !/^[\x20-\x7E]+$/.test(k) || !/^[\x20-\x7E]+$/.test(h.at[k].t); });
    if (!hong) { var cl = h.at.channels; hong = !/^([\x20-\x7E]+\0[\s\S]{16})+\0$/.test(U.str(b, cl.o, cl.n)); }
    if (hong) { ctx.add('loi', 'exr-hdr', 'Header EXR bị đổi byte (thuộc tính bắt buộc sai tên/kiểu/phiên bản)', 'Công cụ không đoán lại header; tìm bản gốc hoặc xuất lại map.'); return; }
    var D = dv(b), dw = h.at.dataWindow.o, x0 = D.getInt32(dw, true), y0 = D.getInt32(dw + 4, true), W = D.getInt32(dw + 8, true) - x0 + 1, H = D.getInt32(dw + 12, true) - y0 + 1, comp = b[h.at.compression.o];
    if (!(W > 0 && H > 0 && W <= 65536 && H <= 65536) || comp > 9) { ctx.add('loi', 'exr-hdr', 'Header EXR ghi kích thước/kiểu nén vô lý (' + W + '×' + H + ', nén ' + comp + ')'); return; }
    var p = h.at.channels.o, end = p + h.at.channels.n, bpp = 0, nch = 0, sampled = false;
    while (p < end && b[p]) { while (p < end && b[p]) p++; p++; var type = U.u32(b, p); bpp += type === 1 ? 2 : 4; if (U.u32(b, p + 8) !== 1 || U.u32(b, p + 12) !== 1) sampled = true; p += 16; nch++; }
    ctx.meta.kichThuoc = [W, H]; ctx.meta.kenh = nch;
    ctx.add('info', 'exr-info', 'EXR ' + W + '×' + H + ', ' + nch + ' kênh, ' + EXRC[comp]);
    if (h.flags & 0x1A || sampled || !bpp) { ctx.add('info', 'exr-kho', 'EXR dạng ô (tiled)/deep/nhiều phần/lấy mẫu thưa: công cụ chỉ chẩn đoán header, chưa kiểm dữ liệu'); ctx.meta.chiDoc = true; return; }
    var lpc = EXRL[comp], nc = Math.ceil(H / lpc), tableEnd = h.end + 8 * nc;
    if (tableEnd > b.length) { ctx.add('loi', 'exr-cut', 'File cụt ngay trong bảng offset: không còn scanline nào'); return; }
    var good = new Array(nc), ngood = 0, scanned = false;
    function raw(i) { return W * bpp * Math.min(lpc, H - i * lpc); }
    function tryAt(o) {
      if (o < tableEnd || o + 8 > b.length) return -1;
      var y = D.getInt32(o, true), sz = D.getInt32(o + 4, true), i = (y - y0) / lpc;
      if (i !== Math.floor(i) || i < 0 || i >= nc || sz <= 0 || sz > raw(i) || o + 8 + sz > b.length) return -1;
      if (comp === 0 && sz !== raw(i)) return -1;
      if ((comp === 2 || comp === 3) && sz < raw(i)) { var r = KP.inflateZlib(b.subarray(o + 8, o + 8 + sz), 0); if (!r.complete || r.out.length !== raw(i)) return -1; }
      return i;
    }
    for (var i = 0; i < nc; i++) { var lo = U.u32(b, h.end + 8 * i), hi = U.u32(b, h.end + 8 * i + 4); if (!hi && lo && tryAt(lo) === i) { good[i] = lo; ngood++; } }
    if (ngood < nc) { /* bảng offset rỗng/hỏng: đi lần lượt từ sau bảng */
      var o = tableEnd; while (o + 8 <= b.length) { var sz = D.getInt32(o + 4, true), k = tryAt(o); if (k >= 0 && !good[k]) { good[k] = o; ngood++; scanned = true; } if (sz <= 0 || o + 8 + sz > b.length) break; o += 8 + sz; }
    }
    var lines = 0; for (var j = 0; j < nc; j++) if (good[j]) lines += Math.min(lpc, H - j * lpc);
    ctx.meta.scanlineCon = lines; ctx.meta.scanline = H;
    if (ngood < nc) ctx.add('loi', 'exr-cut', 'EXR cụt/hỏng: còn ' + lines + '/' + H + ' scanline đọc được', 'Phần mềm render thường từ chối cả ảnh.');
    else if (scanned) ctx.add('loi', 'exr-bang', 'Bảng offset scanline hỏng (dữ liệu vẫn đủ): dựng lại bảng');
    else ctx.add('ok', 'exr-ok', 'Đủ ' + H + ' scanline, bảng offset khớp' + (comp === 2 || comp === 3 ? ', dữ liệu ZIP giải được' : comp ? ' (dữ liệu nén ' + EXRC[comp] + ' chưa giải kiểm)' : ''));
    ctx.exr = { h: h, good: good, ngood: ngood, nc: nc, raw: raw, y0: y0, lpc: lpc, lines: lines, H: H, dirty: ngood < nc || scanned };
  },
  repair: function (b, ctx, out) {
    var x = ctx.exr; if (!x || !x.dirty || !x.ngood) return;
    var total = x.h.end + 8 * x.nc, i; for (i = 0; i < x.nc; i++) total += 8 + (x.good[i] ? U.u32(b, x.good[i] + 4) : x.raw(i));
    if (total > MAXFILL) { say(out, 'Ảnh quá lớn để dựng lại trong bộ nhớ.'); return; }
    var o = new Uint8Array(total), D = dv(o); o.set(b.subarray(0, x.h.end));
    var lo = x.h.at.lineOrder; if (lo) o[lo.o] = 0;
    var p = x.h.end + 8 * x.nc;
    for (i = 0; i < x.nc; i++) {
      U.w32(o, x.h.end + 8 * i, p >>> 0);
      var s = x.good[i];
      if (s) { var n = 8 + U.u32(b, s + 4); o.set(b.subarray(s, s + n), p); p += n; }
      else { D.setInt32(p, x.y0 + i * x.lpc, true); D.setInt32(p + 4, x.raw(i), true); p += 8 + x.raw(i); } /* khối thô toàn 0 = đen */
    }
    var miss = x.H - x.lines;
    out1(out, ctx, 'exr', o, miss ? 'EXR giữ nguyên kích thước; ' + miss + ' scanline mất được lấp ĐEN' : 'EXR dựng lại bảng offset', miss ? 90 * x.lines / x.H : 92);
    say(out, miss ? 'Giữ ' + x.lines + ' scanline đọc được, lấp đen ' + miss + ' scanline (không phải dữ liệu thật).' : 'Dựng lại bảng offset.'); out.partial = miss > 0;
  }
};

/* ---------- HDR Radiance ---------- */
function hdrLine(b, p, W) { /* trả vị trí sau dòng, hoặc -1 */
  if (W >= 8 && W <= 32767 && b[p] === 2 && b[p + 1] === 2 && !(b[p + 2] & 128)) {
    if (((b[p + 2] << 8) | b[p + 3]) !== W) return -1;
    p += 4;
    for (var c = 0; c < 4; c++) for (var x = 0; x < W;) { if (p >= b.length) return -1; var n = b[p++]; if (n > 128) { n -= 128; p++; } else p += n; if (!n || x + n > W || p > b.length) return -1; x += n; }
    return p;
  }
  return p + 4 * W <= b.length ? p + 4 * W : -1;
}
KP.formats.hdr = {
  analyze: function (b, ctx) {
    var head = U.latin1(b.subarray(0, Math.min(b.length, 4096))), m = /\n\r?\n([-+]Y) (\d+) ([-+]X) (\d+)\n/.exec(head);
    if (!m) { ctx.add('loi', 'hdr-hdr', 'Không đọc được dòng kích thước "-Y cao +X rộng": header hỏng/cụt (hoặc hướng quét lạ)'); return; }
    var H = +m[2], W = +m[4], start = m.index + m[0].length;
    if (!(W > 0 && H > 0 && W <= 65536 && H <= 65536)) { ctx.add('loi', 'hdr-hdr', 'Kích thước vô lý ' + W + '×' + H); return; }
    var rle = b[start] === 2 && b[start + 1] === 2 && W >= 8 && W <= 32767, p = start, n = 0;
    while (n < H) { if (rle && !(b[p] === 2 && b[p + 1] === 2)) break; var q = hdrLine(b, p, W); if (q < 0) break; p = q; n++; }
    ctx.meta.kichThuoc = [W, H]; ctx.meta.scanlineCon = n; ctx.meta.scanline = H;
    ctx.add('info', 'hdr-info', 'Radiance HDR ' + W + '×' + H + (rle ? ', RLE' : ', không nén'));
    if (n < H) ctx.add('loi', 'hdr-cut', 'Chỉ đọc trọn ' + n + '/' + H + ' scanline (cụt hoặc hỏng từ dòng ' + (n + 1) + ')', 'Bản sửa cắt ảnh còn ' + W + '×' + n + '. Dùng làm môi trường HDRI 2:1 sẽ bị lệch tỉ lệ.');
    else if (p < b.length) ctx.add('canh-bao', 'hdr-du', (b.length - p) + ' byte dư sau scanline cuối (có thể một scanline bị hỏng mã hóa)');
    else ctx.add('ok', 'hdr-ok', 'Đủ ' + H + ' scanline');
    var lineStart = m.index + m[0].indexOf(m[1]);
    ctx.hdr = { n: n, H: H, W: W, m: m, start: start, end: p, lineStart: lineStart, dirty: n < H || p < b.length };
  },
  repair: function (b, ctx, out) {
    var h = ctx.hdr; if (!h || !h.dirty || !h.n) return;
    var o = U.concat([b.subarray(0, h.lineStart), U.fromLatin1(h.m[1] + ' ' + h.n + ' ' + h.m[3] + ' ' + h.W + '\n'), b.subarray(h.start, h.end)]);
    out1(out, ctx, 'hdr', o, 'HDR cắt còn ' + h.W + '×' + h.n + ' (scanline trọn)', 90 * h.n / h.H);
    say(out, 'Cắt tại scanline trọn cuối cùng, ghi lại chiều cao ' + h.n + ' (gốc ' + h.H + ').'); out.partial = h.n < h.H;
  }
};

/* ---------- TGA ---------- */
function tgaHead(b) {
  if (b.length < 18) return null;
  var t = { idlen: b[0], cm: b[1], type: b[2], cmlen: U.u16(b, 5), cmbits: b[7], w: U.u16(b, 12), h: U.u16(b, 14), depth: b[16], desc: b[17] };
  if ([1, 2, 3, 9, 10, 11].indexOf(t.type) < 0 || t.cm > 1 || [8, 15, 16, 24, 32].indexOf(t.depth) < 0 || !t.w || !t.h) return null;
  if (t.cm && [15, 16, 24, 32].indexOf(t.cmbits) < 0) return null;
  t.bpp = Math.ceil(t.depth / 8); t.start = 18 + t.idlen + (t.cm ? t.cmlen * Math.ceil(t.cmbits / 8) : 0);
  return t;
}
var TGAFOOT = 'TRUEVISION-XFILE.\0';
KP.formats.tga = {
  analyze: function (b, ctx) {
    var t = tgaHead(b); if (!t) { ctx.add('loi', 'tga-hdr', 'Header TGA (18 byte) hỏng'); return; }
    var foot = b.length >= 26 && U.str(b, b.length - 18, 18) === TGAFOOT, end = foot ? b.length - 26 : b.length, total = t.w * t.h, got = 0, rle = t.type > 8, p = t.start, partial = 0;
    ctx.meta.kichThuoc = [t.w, t.h];
    ctx.add('info', 'tga-info', 'TGA ' + t.w + '×' + t.h + ', ' + t.depth + ' bit, ' + (rle ? 'RLE' : 'không nén'));
    if (t.start > end) { ctx.add('loi', 'tga-cut', 'File cụt trước phần điểm ảnh'); return; }
    if (rle) {
      while (got < total && p < end) { var c = b[p], n = (c & 127) + 1, need = c & 128 ? t.bpp : n * t.bpp; if (p + 1 + need > end) { if (!(c & 128)) partial = Math.min(total - got, Math.floor((end - p - 1) / t.bpp)); break; } got += n; p += 1 + need; }
    } else { got = Math.min(total, Math.floor((end - t.start) / t.bpp)); p = t.start + got * t.bpp; }
    var have = Math.min(total, got + partial);
    ctx.meta.diemAnhCon = have; ctx.meta.diemAnh = total;
    if (have < total) ctx.add('loi', 'tga-cut', 'Thiếu dữ liệu: còn ' + have + '/' + total + ' điểm ảnh', 'Bản sửa giữ kích thước, lấp phần thiếu màu đen (TGA thường lưu từ dưới lên nên chỗ đen nằm phía trên).');
    else if (rle && got > total) ctx.add('loi', 'tga-rle', 'Gói RLE cuối vượt quá kích thước ảnh: dữ liệu RLE hỏng');
    else ctx.add('ok', 'tga-ok', 'Đủ điểm ảnh');
    ctx.tga = { t: t, got: got, partial: partial, p: p, total: total, have: have, rle: rle, dirty: have < total || got > total };
  },
  repair: function (b, ctx, out) {
    var x = ctx.tga; if (!x || !x.dirty) return; var t = x.t;
    if (x.have < x.total * 0.05) { say(out, 'Còn dưới 5% điểm ảnh (hoặc header ghi sai kích thước): không dựng ảnh.'); return; }
    var px = new Uint8Array(t.bpp); if (t.depth === 32) px[3] = 255;
    var miss = x.total - x.have, parts = [b.subarray(0, t.start)];
    if (!x.rle) {
      if (t.start + x.total * t.bpp > MAXFILL) return;
      var fill = new Uint8Array(miss * t.bpp); if (t.depth === 32) for (var i = 3; i < fill.length; i += 4) fill[i] = 255;
      parts.push(b.subarray(t.start, t.start + x.have * t.bpp), fill);
    } else {
      /* chỉ giữ gói trọn; gói cuối vượt ảnh thì bỏ rồi lấp */
      var p = t.start, got = 0;
      while (p < x.p) { var c = b[p], n = (c & 127) + 1; if (got + n > x.total) break; got += n; p += 1 + (c & 128 ? t.bpp : n * t.bpp); }
      parts.push(b.subarray(t.start, p));
      if (x.partial && p === x.p) { parts.push(new Uint8Array([x.partial - 1]), b.subarray(p + 1, p + 1 + x.partial * t.bpp)); got += x.partial; }
      var left = x.total - got, pk = [];
      while (left > 0) { var m = Math.min(128, left, t.w - ((x.total - left) % t.w)) /* gói không vượt qua hàng: Pillow và nhiều phần mềm yêu cầu */, pkt = new Uint8Array(1 + t.bpp); pkt[0] = 128 | (m - 1); pkt.set(px, 1); pk.push(pkt); left -= m; }
      parts.push(U.concat(pk));
    }
    var f = new Uint8Array(26); f.set(U.fromLatin1(TGAFOOT), 8); parts.push(f);
    out1(out, ctx, 'tga', U.concat(parts), 'TGA đủ kích thước ' + t.w + '×' + t.h + (miss ? ', ' + miss + ' điểm ảnh mất được lấp ĐEN' : ''), 90 * x.have / x.total);
    say(out, 'Giữ ' + x.have + '/' + x.total + ' điểm ảnh, lấp phần thiếu màu đen.'); out.partial = true;
  }
};

/* ---------- DDS ---------- */
var DXGI = [[2, 2, 128], [10, 10, 64], [24, 24, 32], [26, 32, 32], [41, 41, 32], [87, 88, 32], [91, 93, 32], [34, 38, 32], [49, 59, 16], [61, 65, 8], [85, 86, 16]];
function ddsInfo(b) {
  if (b.length < 128 || U.str(b, 0, 4) !== 'DDS ' || U.u32(b, 4) !== 124) return null;
  var d = { h: U.u32(b, 12), w: U.u32(b, 16), mips: Math.max(1, U.u32(b, 28)), faces: 1, hdr: 128, block: 0, bits: 0, fmt: '' };
  var pf = U.u32(b, 80), cc = U.str(b, 84, 4), ccn = U.u32(b, 84), caps2 = U.u32(b, 112);
  if (caps2 & 0x200) { d.faces = 0; for (var i = 10; i < 16; i++) if (caps2 & (1 << i)) d.faces++; d.faces = d.faces || 6; d.cube = true; }
  d.volume = !!(caps2 & 0x200000);
  if (pf & 4) {
    d.fmt = cc;
    if (cc === 'DX10') {
      if (b.length < 148) return null; d.hdr = 148; var f = U.u32(b, 128); d.fmt = 'DXGI ' + f; var arr = Math.max(1, U.u32(b, 140)); d.faces = arr * (U.u32(b, 136) & 4 ? 6 : 1); if (U.u32(b, 132) === 4) d.volume = true;
      if ((f >= 70 && f <= 72) || (f >= 79 && f <= 81)) d.block = 8; else if ((f >= 73 && f <= 78) || (f >= 82 && f <= 84) || (f >= 94 && f <= 99)) d.block = 16; else DXGI.forEach(function (r) { if (f >= r[0] && f <= r[1]) d.bits = r[2]; });
    } else if (/^(DXT1|ATI1|BC4U|BC4S)$/.test(cc)) d.block = 8; else if (/^(DXT[2-5]|ATI2|BC5U|BC5S)$/.test(cc)) d.block = 16; else d.bits = { 36: 64, 110: 64, 111: 16, 112: 32, 113: 64, 114: 32, 115: 64, 116: 128 }[ccn] || 0;
  } else { d.bits = U.u32(b, 88); d.fmt = d.bits + ' bit'; }
  return d;
}
function mipSize(d, i) { var w = Math.max(1, Math.floor(d.w / Math.pow(2, i))), h = Math.max(1, Math.floor(d.h / Math.pow(2, i))); return d.block ? Math.ceil(w / 4) * Math.ceil(h / 4) * d.block : Math.ceil(w * d.bits / 8) * h; }
KP.formats.dds = {
  analyze: function (b, ctx) {
    var d = ddsInfo(b); if (!d) { ctx.add('loi', 'dds-hdr', 'Header DDS hỏng/cụt'); return; }
    if (!(d.w > 0 && d.h > 0 && d.w <= 65536 && d.h <= 65536) || d.mips > 17 || d.faces > 2048) { ctx.add('loi', 'dds-hdr', 'Header DDS ghi giá trị vô lý (' + d.w + '×' + d.h + ', ' + d.mips + ' mip)'); return; }
    ctx.meta.kichThuoc = [d.w, d.h];
    ctx.add('info', 'dds-info', 'DDS ' + d.w + '×' + d.h + ', ' + d.fmt + ', ' + d.mips + ' mip' + (d.faces > 1 ? ', ' + d.faces + ' mặt/lát' : ''));
    if (d.volume || (!d.block && !d.bits)) { ctx.add('info', 'dds-kho', 'DDS dạng khối (volume) hoặc định dạng điểm ảnh lạ: chỉ đọc header'); ctx.meta.chiDoc = true; return; }
    var face = 0, i; for (i = 0; i < d.mips; i++) face += mipSize(d, i);
    var total = face * d.faces, have = b.length - d.hdr;
    ctx.meta.mip = d.mips;
    if (have >= total) { if (have > total) ctx.add('canh-bao', 'dds-du', (have - total) + ' byte dư sau mip cuối'); else ctx.add('ok', 'dds-ok', 'Đủ dữ liệu cho mọi mip'); return; }
    var k = 0, used = 0; while (k < d.mips && used + mipSize(d, k) <= have) used += mipSize(d, k++);
    ctx.add('loi', 'dds-cut', 'DDS cụt: cần ' + U.fmtSize(total) + ' dữ liệu, còn ' + U.fmtSize(have) + (d.faces === 1 ? '; còn ' + k + '/' + d.mips + ' mip trọn' : ''));
    ctx.meta.mipCon = d.faces === 1 ? k : null;
    ctx.dds = { d: d, k: k, used: used, total: total, have: have };
  },
  repair: function (b, ctx, out) {
    var x = ctx.dds; if (!x) return; var d = x.d;
    if (d.faces === 1 && x.k >= 1) {
      var o = U.copy(b.subarray(0, d.hdr + x.used)); U.w32(o, 28, x.k);
      out1(out, ctx, 'dds', o, 'DDS giữ ' + x.k + '/' + d.mips + ' mip trọn (mip lớn nhất còn nguyên)', 85);
      say(out, 'Cắt phần mip dở, ghi lại số mip = ' + x.k + '.'); out.partial = true;
    } else {
      if (x.have < x.total * 0.05 || d.hdr + x.total > MAXFILL) { say(out, 'Còn quá ít dữ liệu: không dựng ảnh.'); return; }
      var f = new Uint8Array(d.hdr + x.total); f.set(b);
      out1(out, ctx, 'dds', f, 'DDS đủ kích thước; phần mất lấp số 0 (đen/trong suốt)', 85 * x.have / x.total);
      say(out, 'Không còn mip nào trọn (hoặc ảnh nhiều mặt): lấp phần thiếu bằng số 0.'); out.partial = true;
    }
  }
};
KP.tgaHead = tgaHead;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

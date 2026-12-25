(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== PSD / PSB =====
   Phân tích từng khối (đầu, màu, resources, layer & mask, ảnh gộp) rồi dựng lại PSD hợp lệ từ phần đọc trọn.
   Không bao giờ sửa mảng đầu vào. Bộ ghi/đọc viết theo đặc tả Adobe PSD; CHƯA thử trên Photoshop thật (xem README). */
var MODES = { 0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab' };
var PSD_BLEND = { 'norm': 'Normal', 'pass': 'Pass through', 'diss': 'Dissolve', 'dark': 'Darken', 'mul ': 'Multiply', 'idiv': 'Color Burn', 'lbrn': 'Linear Burn', 'dkCl': 'Darker Color', 'lite': 'Lighten', 'scrn': 'Screen', 'div ': 'Color Dodge', 'lddg': 'Linear Dodge', 'lgCl': 'Lighter Color', 'over': 'Overlay', 'sLit': 'Soft Light', 'hLit': 'Hard Light', 'vLit': 'Vivid Light', 'lLit': 'Linear Light', 'pLit': 'Pin Light', 'hMix': 'Hard Mix', 'diff': 'Difference', 'smud': 'Exclusion', 'fsub': 'Subtract', 'fdiv': 'Divide', 'hue ': 'Hue', 'sat ': 'Saturation', 'colr': 'Color', 'lum ': 'Luminosity' };
var PSD_BIG8 = { LMsk: 1, Lr16: 1, Lr32: 1, Layr: 1, Mt16: 1, Mt32: 1, Mtrn: 1, Alph: 1, FMsk: 1, lnk2: 1, FEid: 1, FXid: 1, PxSD: 1 };
var PSD_ADJ = { brit: 1, levl: 1, curv: 1, expA: 1, vibA: 1, hue2: 1, blnc: 1, blwh: 1, phfl: 1, mixr: 1, clrL: 1, nvrt: 1, post: 1, thrs: 1, grdm: 1, selc: 1, SoCo: 1, GdFl: 1, PtFl: 1, SoLd: 1, PlLd: 1, lfx2: 1, lrFX: 1 };
var PSD_CHDROP = { 1006: 1, 1007: 1, 1045: 1, 1053: 1, 1077: 1 }; // resource nói về kênh alpha: bỏ khi đổi số kênh
function rd64(b, o) { return U.be32(b, o) * 4294967296 + U.be32(b, o + 4); }
function i32(b, o) { return U.be32(b, o) | 0; }
function i16(b, o) { var v = U.be16(b, o); return v > 32767 ? v - 65536 : v; }
function utf16be(b, o, n) { var s = ''; for (var i = 0; i + 1 < n && o + i + 1 < b.length; i += 2) s += String.fromCharCode((b[o + i] << 8) | b[o + i + 1]); return s; }
function rowBytes(w, depth) { return Math.ceil(w * depth / 8); }

/* Giải một kênh (RAW/RLE/ZIP/ZIP+dự đoán) dài len byte tại off (gồm 2 byte kiểu nén).
   Trả { ok, rows (số hàng giải được), px (rb*h byte, các hàng sau `rows` là 0), why, comp }. Chịu cắt cụt: giải phần còn lại. */
function psdDecode(b, off, len, w, h, depth, big, lite) {
  var res = { ok: false, rows: 0, comp: U.be16(b, off), why: '' }, rb = rowBytes(w, depth), data = off + 2, end = off + len, comp = res.comp, cutOff = end > b.length, avail = Math.min(end, b.length);
  if (!w || !h || w < 0 || h < 0) { res.ok = len >= 2 && !cutOff; res.px = new Uint8Array(0); return res; }
  if (rb * h > 1.5e9) { res.ok = !cutOff; res.big = true; return res; }
  var out = new Uint8Array(rb * h), y;
  if (cutOff) res.why = 'bị cắt';
  if (comp === 0) { var rr = Math.max(0, Math.min(h, Math.floor((avail - data) / rb))); out.set(b.subarray(data, data + rr * rb)); res.rows = rr; if (rr < h && !cutOff) res.why = 'dữ liệu thô thiếu ' + U.fmtSize(rb * h - (avail - data)); }
  else if (comp === 1) {
    var cw = big ? 4 : 2, q = data + h * cw; if (q > avail) { res.why = res.why || 'bảng độ dài hàng RLE vượt kênh'; res.px = out; return res; }
    for (y = 0; y < h; y++) {
      var n = cw === 2 ? U.be16(b, data + 2 * y) : U.be32(b, data + 4 * y), e = q + n, o = y * rb, w0 = 0; if (e > avail) { res.why = res.why || ('hàng ' + y + ' RLE vượt kênh'); break; }
      while (q < e && w0 < rb) { var t = b[q++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; if (q + k > e) { res.why = 'hàng ' + y + ' RLE lỗi'; w0 = -1; break; } while (k-- && w0 < rb) out[o + w0++] = b[q++]; } else if (t > -128) { var k2 = 1 - t; if (q >= e) { res.why = 'hàng ' + y + ' RLE lỗi'; w0 = -1; break; } var v = b[q++]; while (k2-- && w0 < rb) out[o + w0++] = v; } }
      if (w0 !== rb) { res.why = res.why || ('hàng ' + y + ' RLE giải thiếu'); for (var zz = o; zz < o + rb; zz++) out[zz] = 0; break; }
      q = e; res.rows = y + 1;
    }
  } else if (comp === 2 || comp === 3) {
    if (depth === 32 && comp === 3) { res.ok = !cutOff; res.big = true; return res; }
    var z = KP.inflateZlib(b.subarray(data, avail), 0), got = Math.min(h, Math.floor(z.out.length / rb)); out.set(z.out.subarray(0, got * rb)); res.rows = got;
    if (!z.complete || got < h) { res.why = res.why || 'luồng ZIP hỏng/thiếu'; }
    if (comp === 3) {
      if (depth === 8) { for (y = 0; y < got; y++) for (var x = 1; x < w; x++) out[y * rb + x] = (out[y * rb + x] + out[y * rb + x - 1]) & 255; }
      else if (depth === 16) { for (y = 0; y < got; y++) for (var x2 = 1; x2 < w; x2++) { var p = y * rb + x2 * 2, v2 = ((out[p] << 8) | out[p + 1]) + ((out[p - 2] << 8) | out[p - 1]); out[p] = (v2 >> 8) & 255; out[p + 1] = v2 & 255; } }
    }
    if (z.complete && got >= h && !cutOff) res.rows = h;
  } else { res.why = 'kiểu nén ' + comp + ' lạ'; return res; }
  res.ok = res.rows === h && !cutOff && !res.why; res.px = out; return res;
}

/* Khối tagged (8BIM/8B64 + khoá + độ dài [8 byte với khoá lớn trong PSB] + dữ liệu) trong b[p..end) */
function psdBlocks(b, p, end, big, align) {
  var L = [];
  while (p + 12 <= end) {
    var sg = U.str(b, p, 4); if (sg !== '8BIM' && sg !== '8B64') break;
    var key = U.str(b, p + 4, 4), w8 = big && PSD_BIG8[key], ln = w8 ? rd64(b, p + 8) : U.be32(b, p + 8), d = p + (w8 ? 16 : 12), e = d + ln;
    if (e > end) { L.push({ key: key, bs: p, off: d, len: ln, be: e, cut: true }); break; }
    var bko = { key: key, bs: p, off: d, len: ln, be: e }; L.push(bko); p = e;
    if (align && !(p + 4 <= end && /^8B(IM|64)$/.test(U.str(b, p, 4)))) { for (var a = 1; a <= 3; a++) if (p + a + 4 <= end && /^8B(IM|64)$/.test(U.str(b, p + a, 4))) { p += a; break; } }
    bko.nx = p;
  }
  L.endPos = p; return L;
}

/* Khối "Layer info" (đếm layer, bản ghi, dữ liệu kênh) bắt đầu tại off */
function psdLayers(b, r, off, big) {
  var n = b.length, L = { off: off, layers: [], count: 0, neg: false, recsOk: true, dataOk: true, dataComplete: true, nGood: 0 };
  if (off + 2 > n) { L.recsOk = false; L.bad = 'không còn chỗ cho số layer'; return L; }
  var cnt = i16(b, off); L.neg = cnt < 0; cnt = Math.abs(cnt); L.count = cnt;
  if (cnt > 20000) { L.recsOk = false; L.bad = 'số layer vô lý (' + cnt + ')'; L.count = 0; return L; }
  var p = off + 2, cw = big ? 8 : 4, i, lay;
  for (i = 0; i < cnt; i++) {
    if (p + 18 > n) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' bị cắt'; break; }
    var nch = U.be16(b, p + 16); lay = { i: i, recOff: p, top: i32(b, p), left: i32(b, p + 4), bottom: i32(b, p + 8), right: i32(b, p + 12), chans: [], blocks: [] };
    if (nch > 64) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' có ' + nch + ' kênh (vô lý)'; break; }
    var q = p + 18; if (q + nch * (2 + cw) + 16 > n) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' bị cắt'; break; }
    for (var c = 0; c < nch; c++) { lay.chans.push({ id: i16(b, q), len: big ? rd64(b, q + 2) : U.be32(b, q + 2) }); q += 2 + cw; }
    if (U.str(b, q, 4) !== '8BIM') { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' sai chữ ký'; break; }
    lay.blend = U.str(b, q + 4, 4); lay.op = b[q + 8]; lay.clip = b[q + 9]; lay.flags = b[q + 10]; lay.vis = !(lay.flags & 2); q += 12;
    var xl = U.be32(b, q); q += 4; lay.extraOff = q; var xEnd = q + xl; if (xEnd > n || xl < 8) { L.recsOk = false; L.bad = 'phần mở rộng layer #' + (i + 1) + ' sai độ dài'; break; }
    var ml = U.be32(b, q); if (q + 4 + ml > xEnd) lay.recBad = 'độ dài mặt nạ layer sai'; else if (ml >= 20) { lay.mask = { t: i32(b, q + 4), l: i32(b, q + 8), b: i32(b, q + 12), r: i32(b, q + 16), def: b[q + 20], flags: b[q + 21] }; } q += 4 + ml;
    var br = q + 4 <= xEnd ? U.be32(b, q) : 0; if (q + 4 + br > xEnd) lay.recBad = lay.recBad || 'độ dài blending ranges sai'; q += 4 + br;
    if (q < xEnd) { var pl = b[q]; lay.pname = U.str(b, q + 1, pl); q += (1 + pl + 3) & ~3; if (q > xEnd) lay.recBad = lay.recBad || 'tên layer vượt bản ghi'; }
    lay.blocks = q < xEnd && !lay.recBad ? psdBlocks(b, q, xEnd, big, true) : [];
    lay.blocks.forEach(function (bk) {
      if (bk.cut) return;
      if (bk.key === 'luni' && bk.len >= 4) lay.uni = utf16be(b, bk.off + 4, Math.min(bk.len - 4, U.be32(b, bk.off) * 2));
      if (bk.key === 'lsct' && bk.len >= 4) lay.lsct = U.be32(b, bk.off);
      if (PSD_ADJ[bk.key]) lay.feat = (lay.feat || []).concat(bk.key);
      if (bk.key === 'vmsk' || bk.key === 'vsms') lay.vmask = true;
    });
    lay.name = lay.uni || lay.pname || ('Layer ' + (i + 1)); lay.recEnd = xEnd; lay.w = lay.right - lay.left; lay.h = lay.bottom - lay.top;
    L.layers.push(lay); p = xEnd;
  }
  if (L.layers.length < cnt) L.recsOk = false;
  L.recsEnd = p;
  if (!L.recsOk) { L.dataOk = false; L.dataComplete = false; L.layers.forEach(function (l) { l.status = 'mat'; l.why = 'dữ liệu điểm ảnh không còn'; }); return L; }
  var cut = false, lite = r.w * r.h > 4e8;
  L.layers.forEach(function (l) {
    var hasBad = false, hasCut = false, why = '', minRows = l.h > 0 ? l.h : 0, maskBad = false, partOk = l.h > 0 && l.w > 0;
    l.chans.forEach(function (ch) {
      ch.off = p; p += ch.len;
      var first = !cut && ch.off + ch.len > n && ch.off + 2 <= n && ch.len >= 2;
      if (cut || ch.off + ch.len > n || ch.len < 2) { var wasCut = cut; cut = true; ch.st = 'cut'; hasCut = true; ch.rows = 0;
        if (!wasCut && first && ch.id >= -1 && l.w > 0 && l.h > 0) { var dp = psdDecode(b, ch.off, ch.len, l.w, l.h, r.depth, big, lite); ch.rows = dp.rows; if (dp.rows < minRows) minRows = dp.rows; } else if (ch.id >= -1) minRows = 0; else if (ch.id === -2) maskBad = true;
        return; }
      ch.comp = U.be16(b, ch.off);
      var cw2 = l.w, ch2 = l.h; if (ch.id === -2) { cw2 = l.mask ? l.mask.r - l.mask.l : 0; ch2 = l.mask ? l.mask.b - l.mask.t : 0; } else if (ch.id < -2) { ch.st = 'ok'; return; }
      if (cw2 < 0 || ch2 < 0 || cw2 > 300000 || ch2 > 300000) { ch.st = 'bad'; hasBad = true; why = why || 'hộp bao vô lý'; if (ch.id >= -1) minRows = 0; return; }
      var d = psdDecode(b, ch.off, ch.len, cw2, ch2, r.depth, big, lite); ch.st = d.ok ? 'ok' : 'bad'; ch.why = d.why; ch.rows = d.rows; if (!d.ok) { hasBad = true; why = why || ('kênh ' + ch.id + ': ' + d.why); if (ch.id >= -1 && d.rows < minRows) minRows = d.rows; else if (ch.id === -2) maskBad = true; }
    });
    if (l.recBad) { hasBad = true; why = l.recBad; partOk = false; }
    l.status = hasCut ? 'cut' : hasBad ? 'hong' : 'tron'; l.why = hasCut ? 'dữ liệu điểm ảnh bị cắt khỏi file' : why; if (l.status === 'tron') L.nGood++;
    else if (partOk && !maskBad && minRows > 0 && minRows < l.h && l.chans.some(function (c) { return c.id >= 0; })) l.partRows = minRows;
  });
  L.dataEnd = p; L.dataComplete = !cut; L.dataOk = !cut;
  return L;
}

/* Kiểm mục ảnh gộp bắt đầu tại pos (2 byte kiểu nén rồi dữ liệu) */
function psdMergedCheck(b, r, pos) {
  var m = { pos: pos, ok: false }, big = r.ver === 2, n = b.length;
  if (pos + 2 > n) { m.cut = true; m.why = 'thiếu mục dữ liệu ảnh gộp'; return m; }
  m.comp = U.be16(b, pos); m.dataStart = pos + 2; var rows = r.h * r.ch, rb = rowBytes(r.w, r.depth); m.have = n - m.dataStart;
  if (m.comp === 0) { m.need = rows * rb; if (m.have < m.need) { m.cut = true; m.why = 'ảnh gộp thiếu ' + U.fmtSize(m.need - m.have); } else { m.ok = true; m.slack = m.have - m.need; } }
  else if (m.comp === 1) {
    var cw = big ? 4 : 2, cs = rows * cw; if (m.dataStart + cs > n) { m.cut = true; m.why = 'bảng độ dài hàng RLE bị cắt'; return m; }
    var tot = 0, bad = 0; for (var i = 0; i < rows; i++) { var c = cw === 2 ? U.be16(b, m.dataStart + 2 * i) : U.be32(b, m.dataStart + 4 * i); tot += c; if (c > rb * 2 + 8) bad++; }
    m.need = cs + tot; if (bad > rows / 4) { m.why = 'bảng độ dài hàng RLE vô lý'; m.insane = true; } else if (m.have < m.need) { m.cut = true; m.why = 'ảnh gộp (RLE) thiếu ' + U.fmtSize(m.need - m.have); } else {
      m.ok = true; m.slack = m.have - m.need; var qq = m.dataStart + cs; // mỗi hàng phải giải đúng rb byte và dùng hết đúng số byte khai báo
      for (var y = 0; y < rows; y++) { var cn = cw === 2 ? U.be16(b, m.dataStart + 2 * y) : U.be32(b, m.dataStart + 4 * y), ee = qq + cn, w0 = 0, z = qq; while (z < ee && w0 < rb) { var t = b[z++]; if (t > 127) t -= 256; if (t >= 0) { z += t + 1; w0 += t + 1; } else if (t > -128) { z++; w0 += 1 - t; } } if (w0 !== rb || z !== ee) { m.ok = false; m.bad = true; m.why = 'hàng ' + y + ' của ảnh gộp RLE hỏng'; break; } qq = ee; }
    }
  } else if (m.comp === 2 || m.comp === 3) {
    var z = rows * rb < 1.5e9 ? KP.inflateZlib(b, m.dataStart) : { complete: false, out: [] };
    if (z.complete && z.out.length >= rows * rb) { m.ok = true; m.need = (z.end || 0) - m.dataStart + 4; m.zip = z.out; } else { m.cut = true; m.why = 'ảnh gộp (ZIP) hỏng/thiếu'; }
  } else { m.why = 'kiểu nén ảnh gộp ' + m.comp + ' không hợp lệ'; m.insane = true; }
  return m;
}

/* Phân tích một giả thiết phiên bản (1 = PSD, 2 = PSB) */
function psdParseV(b, h, ver) {
  var r = { ver: ver, hdrVer: h.hdrVer, ch: h.ch, h: h.h, w: h.w, depth: h.depth, mode: h.mode, errs: [], score: 0 }, big = ver === 2, p = 26, n = b.length;
  var cm = U.be32(b, p); r.cmLen = cm; p += 4 + cm; r.cmEnd = p; if (p > n) { r.errs.push('mục Color Mode Data vượt file'); r.cut = 'cm'; return r; }
  var ir = U.be32(b, p); r.irStart = p + 4; p += 4 + ir; r.irEnd = p; if (p > n) { r.errs.push('mục Image Resources vượt file'); r.cut = 'ir'; r.irEnd = n; psdRes(b, r); return r; }
  psdRes(b, r);
  var lmL = big ? rd64(b, p) : U.be32(b, p); r.lmStart = p + (big ? 8 : 4); r.lmLen = lmL; p = r.lmStart + lmL; r.lmEnd = p;
  r.layerKey = '';
  if (r.lmStart > n) { r.errs.push('thiếu mục Layer and Mask Info'); r.cut = 'lm'; r.lmEnd = n; return r; }
  // khối layer info (nằm trong lm hoặc trong khối Lr16/Lr32/Layr)
  if (lmL > 0) {
    var liLen = big ? rd64(b, r.lmStart) : U.be32(b, r.lmStart), cwid = big ? 8 : 4, limit = Math.min(r.lmEnd, n); r.liLen = liLen; r.liStart = r.lmStart + cwid;
    if (liLen > 0) { r.lay = psdLayers(b, r, r.liStart, big); r.liDeclEnd = r.liStart + liLen; }
    else {
      var gs = r.lmStart + cwid, g = gs + 4 <= limit ? U.be32(b, gs) : 0, bl = psdBlocks(b, gs + 4 + g, limit, big, true); r.tblocks = bl; r.lmSlack = gs + 4 + g > limit ? limit - gs : limit - Math.max(bl.endPos || 0, gs + 4 + g); r.gmask = [gs, gs + 4 + g];
      var lb = bl.filter(function (x) { return x.key === 'Lr16' || x.key === 'Lr32' || x.key === 'Layr'; })[0];
      if (lb) { r.layerKey = lb.key; r.lay = psdLayers(b, r, lb.off, big); r.liStart = lb.off; r.liDeclEnd = lb.off + lb.len; r.liLen = lb.len; }
    }
  }
  if (r.lmEnd > n) { r.errs.push('mục Layer and Mask Info (các LAYER) dài ' + U.fmtSize(r.lmLen) + ' nhưng file chỉ còn ' + U.fmtSize(n - r.lmStart)); r.cut = 'lm'; r.score = 0; return r; }
  r.score += 2;
  r.imgStart = r.lmEnd;
  var m = psdMergedCheck(b, r, r.imgStart); r.merged = m; r.comp = m.comp; r.dataStart = m.dataStart; r.need = m.need; r.have = m.have;
  if (m.ok) r.score += 2;
  return r;
}
function psdRes(b, r) {
  var p = r.irStart, end = Math.min(r.irEnd, b.length), L = []; r.res = L; r.resBad = false;
  while (p + 12 <= end && U.str(b, p, 4) === '8BIM') {
    var id = U.be16(b, p + 4), nl = b[p + 6], np = 7 + nl; if (np % 2) np++;
    if (p + np + 4 > end) { r.resBad = true; break; }
    var sz = U.be32(b, p + np), d = p + np + 4, full = d + sz <= end;
    L.push({ id: id, bs: p, off: d, len: sz, be: d + sz + (sz % 2), full: full }); if (!full) { r.resBad = true; break; }
    p = d + sz + (sz % 2);
  }
  r.resEnd = p; if (!r.resBad && end - p >= 12 && !/^\0*$/.test(U.str(b, p, Math.min(64, end - p)))) r.resBad = true;
}
/* Dò ảnh gộp ngay sau dữ liệu layer khi độ dài khối Layer and Mask ghi sai */
function psdLocate(b, r) {
  var n = b.length, big = r.ver === 2, de = r.lay.dataEnd;
  for (var k = 0; k <= 3; k++) {
    var s = de + k, g = U.be32(b, s), pos, bl, mm;
    if (g < 4e6 && s + 4 + g + 2 <= n) { pos = s + 4 + g; bl = psdBlocks(b, pos, n, big, true); if (bl.length && !bl[bl.length - 1].cut) pos = bl.endPos; mm = psdMergedCheck(b, r, pos); if (mm.ok) return { pos: pos, m: mm }; }
    bl = psdBlocks(b, s, n, big, true); if (bl.length && !bl[bl.length - 1].cut) { mm = psdMergedCheck(b, r, bl.endPos); if (mm.ok) return { pos: bl.endPos, m: mm }; }
    mm = psdMergedCheck(b, r, s); if (mm.ok && mm.comp <= 1) return { pos: s, m: mm };
  }
  return null;
}
function psdParse(b) {
  var h = { hdrVer: U.be16(b, 4), ch: U.be16(b, 12), h: U.be32(b, 14), w: U.be32(b, 18), depth: U.be16(b, 22), mode: U.be16(b, 24) };
  if (b.length < 34) { return { ver: h.hdrVer, hdrVer: h.hdrVer, ch: h.ch, h: h.h, w: h.w, depth: h.depth, mode: h.mode, errs: ['file ngắn hơn phần đầu'], cut: 'cm' }; }
  var first = h.hdrVer === 2 ? 2 : 1, other = first === 2 ? 1 : 2, r = psdParseV(b, h, first), okHdr = h.hdrVer === 1 || h.hdrVer === 2;
  if (!okHdr || r.score < 4) {
    if (h.w && h.h && h.w < 300000 && h.h < 300000) {
      var r2 = psdParseV(b, h, other);
      if (!okHdr ? r2.score > r.score : (r2.score >= 4 && r.score < 4)) { r2.verFix = true; r = r2; } 
    }
  }
  if (!r.lay && r.cut == null && r.lmStart && r.lmStart + 40 < b.length && (r.score < 4 || r.lmSlack > 16 || (r.merged && r.merged.slack > 8192))) { // độ dài khối bị ghi 0/sai nên không thấy layer: thử đọc layer ngay sau trường độ dài
    var t0 = psdLayers(b, r, r.lmStart + (r.ver === 2 ? 8 : 4), r.ver === 2);
    if (t0.count && t0.recsOk && t0.dataComplete && t0.nGood === t0.count) { r.lay = t0; r.liStart = r.lmStart + (r.ver === 2 ? 8 : 4); r.layerKey = ''; r.liDeclEnd = undefined; r.forceLocate = true; r.lenBad = r.liLen === 0 ? 'li0' : 'lm'; }
  }
  var layDone = r.lay && r.lay.recsOk && r.lay.dataComplete && r.lay.dataEnd;
  if ((r.score < 4 || r.forceLocate) && layDone && r.cut !== 'cm' && r.cut !== 'ir') {
    var loc = psdLocate(b, r);
    if (loc) { r.errs = []; r.cut = null; r.lenBad = r.lenBad || 'lm'; r.merged = loc.m; r.imgStart = loc.pos; r.comp = loc.m.comp; r.dataStart = loc.m.dataStart; r.need = loc.m.need; r.have = loc.m.have; r.score = 4; }
  }
  if (r.score < 4 && !r.cut && r.merged && !r.merged.ok) { if (r.merged.cut) { r.cut = 'img'; } r.errs.push(r.merged.why || 'ảnh gộp không đọc được'); }
  if (r.lay && r.lay.dataComplete && r.liDeclEnd && !r.cut && !r.lenBad) {
    var act = r.lay.dataEnd, decl = r.liDeclEnd; if (!(decl >= act && decl - act <= 3)) { r.lenBad = 'li'; }
  }
  if (r.ver !== r.hdrVer) r.verFix = true;
  if (r.cut === 'lm' && r.lay && !r.errs.some(function (e) { return /Layer and Mask/.test(e); })) { }
  r.thumb = psdThumb(b, r);
  r.noReal = (r.res || []).some(function (x) { return x.id === 1057 && x.full && x.len >= 5 && b[x.off + 4] === 0; });
  return r;
}
function psdThumb(b, r) {
  var L = r.res || []; // 1036 (Photoshop 5+) ưu tiên; 1033 là của Photoshop 4.0, màu lưu theo thứ tự BGR
  for (var k = 0; k < 2; k++) for (var i = 0; i < L.length; i++) { var x = L[i]; if (x.id === [1036, 1033][k] && x.full && x.len > 28) { var jp = b.subarray(x.off + 28, x.off + x.len); if (jp[0] === 0xFF && jp[1] === 0xD8) { r.thumbBGR = k === 1; return jp; } } }
  return null;
}

/* Giải ảnh gộp thành các mặt phẳng (mảng Uint8Array mỗi kênh, rb*h byte). Dùng được cả khi cắt: trả số hàng đủ */
function psdMergedPlanes(b, r, mm) {
  mm = mm || r.merged || { comp: r.comp, dataStart: r.dataStart }; var big = r.ver === 2, rb = rowBytes(r.w, r.depth), planes = [], p = mm.dataStart, ch = r.ch, c, y;
  if (r.w * r.h * ch > 6e8) return null;
  if (mm.comp === 0) { for (c = 0; c < ch; c++) { var o = p + c * rb * r.h; if (o + rb * r.h > b.length) return null; planes.push(b.subarray(o, o + rb * r.h)); } return planes; }
  if (mm.comp === 1) {
    var cw = big ? 4 : 2, rows = r.h * ch, cur = p + rows * cw;
    for (c = 0; c < ch; c++) { var pl = new Uint8Array(rb * r.h); for (y = 0; y < r.h; y++) { var cnt = cw === 2 ? U.be16(b, p + 2 * (c * r.h + y)) : U.be32(b, p + 4 * (c * r.h + y)), q = cur, e = cur + cnt, o2 = y * rb, w0 = 0; if (e > b.length) return null; while (q < e && w0 < rb) { var t = b[q++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; while (k-- && w0 < rb) pl[o2 + w0++] = b[q++]; } else if (t > -128) { var k2 = 1 - t, v = b[q++]; while (k2-- && w0 < rb) pl[o2 + w0++] = v; } } cur = e; } planes.push(pl); }
    return planes;
  }
  if (mm.comp === 2 || mm.comp === 3) {
    var z = mm.zip || KP.inflateZlib(b, mm.dataStart).out; if (z.length < rb * r.h * ch) return null; var all = z;
    for (c = 0; c < ch; c++) { var pl2 = new Uint8Array(rb * r.h); pl2.set(all.subarray(c * rb * r.h, (c + 1) * rb * r.h));
      if (mm.comp === 3) { if (r.depth === 8) { for (y = 0; y < r.h; y++) for (var x = 1; x < r.w; x++) pl2[y * rb + x] = (pl2[y * rb + x] + pl2[y * rb + x - 1]) & 255; } else if (r.depth === 16) { for (y = 0; y < r.h; y++) for (var x2 = 1; x2 < r.w; x2++) { var pp = y * rb + x2 * 2, vv = ((pl2[pp] << 8) | pl2[pp + 1]) + ((pl2[pp - 2] << 8) | pl2[pp - 1]); pl2[pp] = (vv >> 8) & 255; pl2[pp + 1] = vv & 255; } } }
      planes.push(pl2); }
    return planes;
  }
  return null;
}
/* Ảnh gộp RLE hỏng/cụt: lấy các hàng đầu còn đủ ở mọi kênh màu → { rows, px (8 bit, nc kênh xen kẽ) } hoặc null */
function psdMergedRleRows(b, r) {
  var m = r.merged, nc = r.mode === 3 ? 3 : r.mode === 1 ? 1 : 0; if (!m || m.comp !== 1 || !nc || r.ch < nc || (r.depth !== 8 && r.depth !== 16) || r.w * r.h > 120e6) return null;
  var cw = r.ver === 2 ? 4 : 2, tot = r.h * r.ch, rb = rowBytes(r.w, r.depth), q = m.dataStart + tot * cw, off = [], len = [], i;
  if (q > b.length) return null;
  for (i = 0; i < tot; i++) { var n = cw === 2 ? U.be16(b, m.dataStart + 2 * i) : U.be32(b, m.dataStart + 4 * i); off.push(q); len.push(n); q += n; }
  var planes = [], goods = [], okRows = r.h, c, y;
  for (c = 0; c < nc; c++) { var pl = new Uint8Array(rb * r.h), good = 0;
    for (y = 0; y < r.h; y++) { var o = off[c * r.h + y], e = o + len[c * r.h + y], w0 = 0, z = o, oo = y * rb; if (e > b.length) break; while (z < e && w0 < rb) { var t = b[z++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; if (z + k > e) { w0 = -1; break; } while (k-- && w0 < rb) pl[oo + w0++] = b[z++]; } else if (t > -128) { var k2 = 1 - t; if (z >= e) { w0 = -1; break; } var v = b[z++]; while (k2-- && w0 < rb) pl[oo + w0++] = v; } } if (w0 !== rb || z !== e) break; good++; }
    goods.push(good); if (good < okRows) okRows = good; planes.push(pl); }
  if (okRows <= 0) { if (nc === 3 && goods[0] > 0) { var g1 = goods[0], gp = new Uint8Array(r.w * g1), s1 = r.depth === 16 ? 2 : 1; for (i = 0; i < r.w * g1; i++) gp[i] = planes[0][i * s1]; return { rows: g1, px: gp, nc: 1, onlyRed: true }; } return null; }
  var s = r.depth === 16 ? 2 : 1, px = new Uint8Array(r.w * okRows * nc);
  for (c = 0; c < nc; c++) for (i = 0; i < r.w * okRows; i++) px[i * nc + c] = planes[c][i * s];
  return { rows: okRows, px: px, nc: nc };
}
/* Ảnh gộp có sẵn trong file → { w,h,ch,px } RGB/xám 8 bit (CMYK đổi gần đúng sang RGB) hoặc null */
function psdComposite(b, r) {
  var ch = r.mode === 3 ? 3 : r.mode === 1 ? 1 : r.mode === 4 ? 4 : 0; if (!ch || r.ch < ch || (r.depth !== 8 && r.depth !== 16) || r.w * r.h > 120e6) return null;
  if (r.merged && !r.merged.ok) return null;
  if (r.noReal) return null;
  var mm = r.merged || { comp: r.comp, dataStart: r.dataStart }; if (!mm.dataStart || (mm.comp !== 0 && mm.comp !== 1 && mm.comp !== 2 && mm.comp !== 3)) return null;
  var planes = psdMergedPlanes(b, r, mm); if (!planes) return null;
  var np = r.w * r.h, px = new Uint8Array(np * (ch === 4 ? 3 : ch)), s = r.depth === 16 ? 2 : 1, k3, i;
  if (ch === 3) for (k3 = 0; k3 < np; k3++) { px[k3 * 3] = planes[0][k3 * s]; px[k3 * 3 + 1] = planes[1][k3 * s]; px[k3 * 3 + 2] = planes[2][k3 * s]; }
  else if (ch === 1) for (k3 = 0; k3 < np; k3++) px[k3] = planes[0][k3 * s];
  else for (i = 0; i < np; i++) { var K = planes[3][i * s]; px[i * 3] = ((255 - planes[0][i * s]) * (255 - K) / 255) | 0; px[i * 3 + 1] = ((255 - planes[1][i * s]) * (255 - K) / 255) | 0; px[i * 3 + 2] = ((255 - planes[2][i * s]) * (255 - K) / 255) | 0; }
  return { w: r.w, h: r.h, ch: ch === 4 ? 3 : ch, px: px };
}
KP._psdComposite = psdComposite;

/* ----- Dựng ảnh gộp từ các layer đọc trọn (Normal + vài chế độ đơn giản, opacity, mặt nạ layer, nhóm ẩn) ----- */
function blendFn(key) {
  switch (key) {
    case 'mul ': return function (cb, cs) { return cb * cs; };
    case 'scrn': return function (cb, cs) { return cb + cs - cb * cs; };
    case 'dark': return function (cb, cs) { return Math.min(cb, cs); };
    case 'lite': return function (cb, cs) { return Math.max(cb, cs); };
    case 'diff': return function (cb, cs) { return Math.abs(cb - cs); };
    case 'smud': return function (cb, cs) { return cb + cs - 2 * cb * cs; };
    case 'lddg': return function (cb, cs) { return Math.min(1, cb + cs); };
    case 'lbrn': return function (cb, cs) { return Math.max(0, cb + cs - 1); };
    case 'over': return function (cb, cs) { return cb <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs); };
    case 'hLit': return function (cb, cs) { return cs <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs); };
  }
  return null;
}
function psdCompose(b, r, lay, warn) {
  var nc = r.mode === 3 ? 3 : r.mode === 1 ? 1 : 0, W = r.w, H = r.h, np = W * H, big = r.ver === 2;
  if (!nc || (r.depth !== 8 && r.depth !== 16)) return null;
  if (np > (r.depth === 8 ? 60e6 : 30e6)) return null;
  var M = r.depth === 8 ? 255 : 65535, Buf = r.depth === 8 ? Uint8Array : Uint16Array, col = new Buf(np * nc), al = new Buf(np), ls = lay.layers, hidden = {}, stack = [], i, c;
  for (i = 0; i < ls.length; i++) { if (ls[i].lsct === 3) stack.push(i); else if (ls[i].lsct === 1 || ls[i].lsct === 2) { var d0 = stack.pop(); if (d0 !== undefined) for (var j = d0; j < i; j++) { if (!ls[i].vis) hidden[j] = 1; if (ls[i].op < 255) ls[j].gop = (ls[j].gop === undefined ? 1 : ls[j].gop) * ls[i].op / 255; } } }
  var skipped = { blend: {}, clip: 0, feat: {}, vmask: 0, group: 0 };
  ls.forEach(function (l, li) {
    if ((l.status !== 'tron' && !l.partRows) || l.lsct === 1 || l.lsct === 2 || l.lsct === 3) return;
    if (l.status !== 'tron') skipped.part = (skipped.part || 0) + 1;
    if (l.feat) l.feat.forEach(function (f) { skipped.feat[f] = 1; });
    if (l.vmask) skipped.vmask++;
    if (!l.vis || hidden[li] || !l.w || !l.h) return;
    var bf = blendFn(l.blend), nm = l.blend === 'norm' || l.blend === 'pass';
    if (!nm && !bf) skipped.blend[PSD_BLEND[l.blend] || l.blend] = 1;
    if (l.clip) skipped.clip++;
    if (l.gop !== undefined) skipped.group++;
    var planes = {}, w = l.w, h = l.status === 'tron' ? l.h : l.partRows, hFull = l.h, mp = null, mw = 0, mh = 0;
    l.chans.forEach(function (ch) {
      if ((ch.st !== 'ok' && (l.status === 'tron' || ch.id < -1 || ch.off + 2 > b.length)) || (ch.id < -2)) return;
      var cw2 = w, ch2 = h; if (ch.id === -2) { if (!l.mask || (l.mask.flags & 2)) return; cw2 = l.mask.r - l.mask.l; ch2 = l.mask.b - l.mask.t; }
      var d = psdDecode(b, ch.off, ch.len, cw2, ch === l.chans[0] || ch.id >= -1 ? hFull : ch2, r.depth, big); if ((d.ok || (ch.id >= -1 && d.rows >= h)) && d.px) { if (ch.id === -2) { mp = d.px; mw = cw2; mh = ch2; } else planes[ch.id] = d.px; }
    });
    for (c = 0; c < nc; c++) if (!planes[c]) { return; }
    var A = planes[-1], mt = 0, ml = 0, mdef = 255, minv = false;
    if (mp) { mt = l.mask.t; ml = l.mask.l; if (l.mask.flags & 1) { mt += l.top; ml += l.left; } mdef = l.mask.def; minv = !!(l.mask.flags & 4); }
    var op = l.op / 255 * (l.gop === undefined ? 1 : l.gop), s16 = r.depth === 16;
    function smp(pl, idx) { return s16 ? ((pl[idx * 2] << 8) | pl[idx * 2 + 1]) / 65535 : pl[idx] / 255; }
    for (var y = 0; y < h; y++) {
      var cy = l.top + y; if (cy < 0 || cy >= H) continue;
      for (var x = 0; x < w; x++) {
        var cx = l.left + x; if (cx < 0 || cx >= W) continue;
        var sa = (A ? smp(A, y * w + x) : 1) * op;
        if (mp) { var my = cy - mt, mx = cx - ml, mv = (my >= 0 && my < mh && mx >= 0 && mx < mw) ? smp(mp, my * mw + mx) : mdef / 255; sa *= minv ? 1 - mv : mv; }
        if (sa <= 0) continue;
        var idx = cy * W + cx, ba = al[idx] / M, ao = sa + ba * (1 - sa);
        for (c = 0; c < nc; c++) {
          var cs = smp(planes[c], y * w + x), cb = col[idx * nc + c] / M, cs2 = cs;
          if (bf && ba > 0) cs2 = (1 - ba) * cs + ba * bf(cb, cs);
          var co = (sa * cs2 + (1 - sa) * ba * cb) / ao; col[idx * nc + c] = Math.round(co * M);
        }
        al[idx] = Math.round(ao * M);
      }
    }
  });
  // thành 8 bit trên nền trắng cho PNG; ảnh gộp PSD (mặt phẳng): trắng nếu không có kênh alpha gộp
  var px = new Uint8Array(np * nc), planesOut = [], hasA = lay.neg;
  for (c = 0; c < nc + (hasA ? 1 : 0); c++) planesOut.push(new Buf(np));
  for (i = 0; i < np; i++) {
    var a = al[i] / M;
    for (c = 0; c < nc; c++) { var v = col[i * nc + c] / M, ov = v * a + (1 - a); px[i * nc + c] = Math.round(ov * 255); planesOut[c][i] = Math.round((hasA ? (a > 0 ? v : 1) : ov) * M); }
    if (hasA) planesOut[nc][i] = al[i];
  }
  var notes = [];
  if (skipped.part) notes.push(skipped.part + ' layer chỉ còn một phần phía trên (phần dưới trong suốt)');
  var kb = Object.keys(skipped.blend); if (kb.length) notes.push('chế độ hòa trộn chưa mô phỏng (dựng như Normal): ' + kb.join(', '));
  if (skipped.clip) notes.push(skipped.clip + ' layer dùng Clipping Mask (chưa áp dụng)');
  var kf = Object.keys(skipped.feat); if (kf.length) notes.push('layer chỉnh màu/hiệu ứng/smart object/fill (' + kf.join(', ') + ') không được mô phỏng');
  if (skipped.vmask) notes.push(skipped.vmask + ' layer có mặt nạ vector (chưa áp dụng)');
  if (skipped.group) notes.push('opacity của nhóm được nhân xấp xỉ vào từng layer con');
  notes.push('Fill opacity, layer style và smart filter không được mô phỏng');
  return { w: W, h: H, ch: nc, px: px, planes: planesOut, depth: r.depth, notes: notes, hasAlpha: hasA, unfaithful: kb.length + skipped.clip + kf.length + skipped.vmask > 0 };
}

/* ----- Ghi PSD ----- */
function be4(v) { var a = new Uint8Array(4); U.wbe32(a, 0, v); return a; }
function be8(v) { var a = new Uint8Array(8); U.wbe32(a, 0, Math.floor(v / 4294967296)); U.wbe32(a, 4, v >>> 0); return a; }
function be2(v) { return new Uint8Array([(v >> 8) & 255, v & 255]); }
function packRow(row) {
  var o = [], i = 0, n = row.length;
  while (i < n) { var j = i; while (j + 1 < n && row[j + 1] === row[i] && j - i < 127) j++; if (j > i) { o.push(257 - (j - i + 1), row[i]); i = j + 1; } else { var k = i; while (k + 1 < n && (k + 2 >= n || row[k + 1] !== row[k + 2]) && k - i < 127) k++; o.push(k - i); for (var t = i; t <= k; t++) o.push(row[t]); i = k + 1; } }
  return new Uint8Array(o);
}
function psdMergedBytes(planes, W, H, depth, big) { // planes: Uint8/16Array theo pixel, RLE
  var rows = [], counts = [], s16 = depth === 16, rowB = new Uint8Array(W * (s16 ? 2 : 1));
  for (var c = 0; c < planes.length; c++) for (var y = 0; y < H; y++) {
    if (s16) { for (var x = 0; x < W; x++) { var v = planes[c][y * W + x]; rowB[2 * x] = v >> 8; rowB[2 * x + 1] = v & 255; } } else { for (var x2 = 0; x2 < W; x2++) rowB[x2] = planes[c][y * W + x2]; }
    var e = packRow(rowB); rows.push(e); counts.push(e.length);
  }
  var tbl = new Uint8Array(counts.length * (big ? 4 : 2)); counts.forEach(function (n, i) { if (big) U.wbe32(tbl, i * 4, n); else { tbl[i * 2] = n >> 8; tbl[i * 2 + 1] = n & 255; } });
  return U.concat([be2(1), tbl].concat(rows));
}
function psdPlaceholder(b, l, big, label) {
  var pn = (label + ' ' + (l.pname || l.name)).replace(/[^\x20-\x7e]/g, '?').slice(0, 250), pb = new Uint8Array((1 + pn.length + 3) & ~3); pb[0] = pn.length; for (var i = 0; i < pn.length; i++) pb[1 + i] = pn.charCodeAt(i);
  var un = label + ' ' + l.name, ub = new Uint8Array(4 + un.length * 2); U.wbe32(ub, 0, un.length); for (i = 0; i < un.length; i++) { ub[4 + 2 * i] = un.charCodeAt(i) >> 8; ub[5 + 2 * i] = un.charCodeAt(i) & 255; }
  var tg = [U.concat([U.ascii('8BIM'), U.ascii('luni'), be4(ub.length + (ub.length % 2)), ub, new Uint8Array(ub.length % 2)])];
  l.blocks.forEach(function (bk) { if (!bk.cut && bk.key !== 'luni' && bk.key !== 'lyid' && bk.key !== 'lfx2' && bk.key !== 'lrFX') tg.push(b.subarray(bk.bs, bk.nx || bk.be)); });
  var extra = U.concat([be4(0), be4(0), pb].concat(tg)), rec = [new Uint8Array(16), be2(l.chans.length)];
  l.chans.forEach(function (ch) { rec.push(be2(ch.id & 0xFFFF), big ? be8(2) : be4(2)); });
  rec.push(U.ascii('8BIM'), U.ascii('norm'), new Uint8Array([l.op, 0, l.flags, 0]), be4(extra.length), extra);
  var chd = []; l.chans.forEach(function () { chd.push(be2(0)); });
  return { rec: U.concat(rec), data: U.concat(chd) };
}

function psdRebuild(b, r, lay, comp, opts) {
  var big = r.ver === 2, parts = [], depth = r.depth, supported = comp && !comp.unfaithfulBlank, i;
  var chOut = comp ? (comp.ch + (comp.hasAlpha ? 1 : 0)) : r.ch, dropRes = chOut !== r.ch;
  var hdr = U.copy(b.subarray(0, 26)); hdr[4] = 0; hdr[5] = big ? 2 : 1; for (i = 6; i < 12; i++) hdr[i] = 0; hdr[12] = chOut >> 8; hdr[13] = chOut & 255; parts.push(hdr);
  parts.push(b.subarray(26, r.cmEnd));
  var resp = []; (r.res || []).forEach(function (x) { if (x.full && !(dropRes && PSD_CHDROP[x.id])) resp.push(b.subarray(x.bs, x.be)); });
  var resB = U.concat(resp); parts.push(be4(resB.length), resB);
  // layer
  var recs = [], datas = [], nKeep = 0; r.salvaged = 0;
  lay.layers.forEach(function (l) {
    if (l.status === 'tron') { recs.push(b.subarray(l.recOff, l.recEnd)); l.chans.forEach(function (ch) { datas.push(b.subarray(ch.off, ch.off + ch.len)); }); nKeep++; }
    else if (l.partRows) { // layer chỉ còn các hàng trên cùng: cắt hộp bao, ghi lại kênh dạng RAW
      var rc = U.copy(b.subarray(l.recOff, l.recEnd)), cwid = big ? 8 : 4, rbp = rowBytes(l.w, depth), dd = []; U.wbe32(rc, 8, (l.top + l.partRows) >>> 0);
      l.chans.forEach(function (ch, k) { var base = 18 + k * (2 + cwid) + 2, data; if (ch.id >= -1) { var dc = psdDecode(b, ch.off, ch.len, l.w, l.h, depth, big); data = U.concat([be2(0), dc.px.subarray(0, l.partRows * rbp)]); } else data = b.subarray(ch.off, ch.off + ch.len); if (big) { U.wbe32(rc, base, Math.floor(data.length / 4294967296)); U.wbe32(rc, base + 4, data.length >>> 0); } else U.wbe32(rc, base, data.length); dd.push(data); });
      recs.push(rc); datas.push.apply(datas, dd); r.salvaged = (r.salvaged || 0) + 1; }
    else { var ph = psdPlaceholder(b, l, big, '[MẤT]'); recs.push(ph.rec); datas.push(ph.data); }
  });
  var cnt = lay.layers.length, body = U.concat([be2((lay.neg ? -cnt : cnt) & 0xFFFF)].concat(recs, datas)); if (body.length % 2) body = U.concat([body, new Uint8Array(1)]);
  var gm = be4(0), rest = [], key = r.layerKey, W8 = function (n) { return big ? be8(n) : be4(n); }, lmB;
  if (opts.keepRest && r.gmask && key) { gm = b.subarray(r.gmask[0], r.gmask[1]); (r.tblocks || []).forEach(function (bk) { if (!bk.cut && bk.key !== 'Lr16' && bk.key !== 'Lr32' && bk.key !== 'Layr') rest.push(b.subarray(bk.bs, bk.nx || bk.be)); }); }
  else if (opts.keepRest && !key && r.liDeclEnd && r.lmEnd >= r.liDeclEnd) rest.push(b.subarray(r.liDeclEnd, r.lmEnd));
  if (key) { var bkLen = body.length, bk2 = U.concat([U.ascii('8BIM'), U.ascii(key), W8(bkLen), body, new Uint8Array((4 - bkLen % 4) % 4)]); lmB = U.concat([W8(0), gm, bk2].concat(rest)); }
  else { lmB = U.concat([W8(body.length), body].concat(rest.length ? rest : [gm])); }
  parts.push(W8(lmB.length), lmB);
  // ảnh gộp
  var mergedB, how;
  if (opts.useOrig && r.merged && r.merged.ok && r.merged.need !== undefined && r.merged.comp <= 1) { mergedB = U.copy(b.subarray(r.merged.pos, r.merged.dataStart + r.merged.need)); how = 'orig'; if (r.merged.pos !== r.imgStart) how = 'orig'; }
  else if (comp) { mergedB = psdMergedBytes(comp.planes, r.w, r.h, depth, big); how = 'layers'; }
  else { var blank = []; for (i = 0; i < chOut; i++) blank.push(new (depth === 16 ? Uint16Array : Uint8Array)(1)); mergedB = null; how = 'blank'; }
  if (how === 'blank') { // ảnh gộp trắng (chỉ khi không dựng được): RLE của hàng toàn 255
    var rb = rowBytes(r.w, depth), row = packRow(new Uint8Array(rb).fill(255)), nrows = r.h * chOut, tbl = new Uint8Array(nrows * (big ? 4 : 2)), rows = [];
    for (i = 0; i < nrows; i++) { if (big) U.wbe32(tbl, i * 4, row.length); else { tbl[i * 2] = row.length >> 8; tbl[i * 2 + 1] = row.length & 255; } rows.push(row); }
    mergedB = U.concat([be2(1), tbl].concat(rows));
  }
  parts.push(mergedB);
  return { bytes: U.concat(parts), nKeep: nKeep, total: cnt, how: how, dropRes: dropRes };
}

function layerDesc(l, r) {
  var chs = l.chans.map(function (c) { return c.id; }).join(','), cp = {}; l.chans.forEach(function (c) { if (c.comp !== undefined) cp[({ 0: 'RAW', 1: 'RLE', 2: 'ZIP', 3: 'ZIP+dự đoán' })[c.comp] || c.comp] = 1; });
  var kind = l.lsct === 3 ? 'điểm kết thúc nhóm' : l.lsct === 1 || l.lsct === 2 ? 'nhóm' : '';
  return (l.i + 1) + '. "' + l.name + '"' + (kind ? ' [' + kind + ']' : '') + ' ' + (l.w > 0 && l.h > 0 ? l.w + '×' + l.h + ' tại (' + l.left + ',' + l.top + ')' : 'rỗng') + ', kênh [' + chs + '] ' + Object.keys(cp).join('/') + ', ' + (PSD_BLEND[l.blend] || l.blend) + ' ' + Math.round(l.op * 100 / 255) + '%' + (l.vis ? '' : ', ẨN') + (l.mask ? ', có mặt nạ' : '') + (l.status === 'tron' ? '' : ' → ' + (l.status === 'cut' ? 'BỊ CẮT' : l.status === 'mat' ? 'MẤT' : 'HỎNG') + (l.why ? ' (' + l.why + ')' : '') + (l.partRows ? ', cứu được ' + l.partRows + '/' + l.h + ' hàng trên cùng' : ''));
}

KP.formats.psd = {
  analyze: function (b, ctx) {
    var r = psdParse(b); ctx.psd = r;
    if (!r.w || !r.h) { if (r.hdrVer !== 1 && r.hdrVer !== 2) { ctx.add('loi', 'psd-ver', 'Số phiên bản PSD sai (' + r.hdrVer + ')'); return; } }
    if (r.hdrVer !== 1 && r.hdrVer !== 2 && !r.verFix) { ctx.add('loi', 'psd-ver', 'Số phiên bản PSD sai (' + r.hdrVer + ')'); return; }
    if (!r.w || !r.h || r.w > 300000 || r.h > 300000 || r.ch < 1 || r.ch > 56 || [1, 8, 16, 32].indexOf(r.depth) < 0) { ctx.add('loi', 'psd-hdr', 'Thông số đầu PSD vô lý (' + r.w + '×' + r.h + ', ' + r.ch + ' kênh, ' + r.depth + ' bit)', 'Đầu file bị ghi đè.'); return; }
    if (r.ver === 1 && (r.w > 30000 || r.h > 30000)) ctx.add('loi', 'psd-hdr', 'Kích thước ' + r.w + '×' + r.h + ' vượt giới hạn PSD (30000), có thể là PSB bị ghi sai số phiên bản');
    if (r.verFix) ctx.add('loi', 'psd-ver', 'Số phiên bản ở đầu file (' + r.hdrVer + ') không khớp cấu trúc: file thật là ' + (r.ver === 2 ? 'PSB (độ dài 8 byte)' : 'PSD (độ dài 4 byte)'), 'Chỉ cần sửa 2 byte phiên bản; các khối sau đọc được khi dùng đúng phiên bản.');
    ctx.add('ok', 'psd-hdr', (r.ver === 2 ? 'PSB' : 'PSD') + ' ' + r.w + '×' + r.h + ', ' + (MODES[r.mode] || 'mode ' + r.mode) + ', ' + r.depth + ' bit, ' + r.ch + ' kênh');
    // khối: Color Mode Data
    if (r.cut === 'cm') ctx.add('loi', 'psd-cut', 'Color Mode Data: cụt (vượt file)', 'File bị cắt rất sớm; từ đây không còn dữ liệu nào.');
    else if (r.cmLen !== undefined) ctx.add(r.mode === 2 && r.cmLen !== 768 ? 'loi' : 'ok', 'psd-cm', 'Color Mode Data: nguyên vẹn (' + r.cmLen + ' byte' + (r.mode === 2 ? ', bảng màu Indexed' : '') + ')');
    // Image resources
    if (r.cut === 'ir') ctx.add('loi', 'psd-cut', 'Image Resources: cụt (mục dài hơn phần file còn lại)', 'Các layer nằm sau mục này nên không còn.');
    else if (r.res) { var ids = r.res.map(function (x) { return x.id; }); ctx.add(r.resBad ? 'loi' : 'ok', 'psd-res', 'Image Resources: ' + (r.resBad ? 'có mục hỏng/cụt, đọc được ' : '') + r.res.length + ' mục (id ' + ids.join(', ') + ')', r.resBad ? 'Cấu trúc resources lệch ở byte ' + r.resEnd + '.' : ''); }
    // Layer and mask
    var lay = r.lay;
    if (lay && lay.count) {
      var n = lay.layers.length, good = lay.nGood, list = lay.layers.map(function (l) { return layerDesc(l, r); });
      if (lay.neg) list.unshift('(số layer âm: ảnh gộp có kênh trong suốt)');
      var detail = list.slice(0, 60).join('\n') + (list.length > 60 ? '\n… (' + (list.length - 60) + ' layer nữa)' : '');
      var allOk = good === lay.count && lay.recsOk && lay.dataComplete;
      if (allOk) ctx.add('ok', 'psd-layer', 'Layer: ' + lay.count + ' layer, tất cả đọc trọn' + (r.layerKey ? ' (trong khối ' + r.layerKey + ')' : ''), detail);
      else ctx.add('loi', 'psd-layer', 'Layer: đọc trọn ' + good + '/' + lay.count + ' layer' + (lay.bad ? ' (' + lay.bad + ')' : ''), 'Layer nằm cuối (trên cùng) mất trước. ' + (n < lay.count ? 'Chỉ còn tên/hộp bao của ' + n + ' layer.' : '') + '\n' + detail);
    } else if (r.lmLen === 0 || (lay && !lay.count)) ctx.add('info', 'psd-layer', 'Không có layer (ảnh phẳng, hoặc layer đã mất)');
    if (r.lenBad === 'li') ctx.add('loi', 'psd-len', 'Độ dài khối Layer Info ghi ' + U.fmtSize(r.liDeclEnd - r.liStart) + ' nhưng dữ liệu layer thực dài ' + U.fmtSize(r.lay.dataEnd - r.liStart), 'Độ dài khối bị ghi sai: Photoshop sẽ đọc lệch và báo lỗi.');
    if (r.lenBad === 'li0') ctx.add('loi', 'psd-len', 'Độ dài khối Layer Info ghi 0 nhưng sau đó còn ' + r.lay.count + ' layer nguyên vẹn', 'Photoshop sẽ coi file không có layer và bỏ qua toàn bộ layer. Công cụ ghi lại độ dài đúng.');
    if (r.lenBad === 'lm') ctx.add('loi', 'psd-len', 'Độ dài mục Layer and Mask Info ghi sai (ảnh gộp thật bắt đầu ở byte ' + r.imgStart + ')', 'Khối đọc đúng sẽ nằm ở vị trí khác với độ dài ghi trong file.');
    r.errs.forEach(function (e) { ctx.add('loi', 'psd-cut', e, r.cut === 'lm' ? (r.lay && r.lay.layers.length ? 'File bị cắt khi lưu; công cụ đọc được ' + r.lay.nGood + ' layer trọn vẹn và sẽ dựng lại PSD từ chúng.' : 'Các layer nằm ở đây: file bị cắt cụt khi lưu nên LAYER mất/thiếu.') : 'Phần ảnh gộp (xem trước đầy đủ) không còn để trích.'); });
    if (!r.errs.length && !r.lenBad && !r.verFix && !(lay && lay.count && !(lay.nGood === lay.count && lay.recsOk && lay.dataComplete))) ctx.add('ok', 'psd-cau-truc', 'Các mục (màu, resources, layer, ảnh gộp) khớp độ dài file');
    if (r.merged && r.merged.ok) ctx.add('ok', 'psd-gop', 'Ảnh gộp (Image Data): nguyên vẹn, ' + ({ 0: 'RAW', 1: 'RLE', 2: 'ZIP', 3: 'ZIP+dự đoán' }[r.merged.comp]));
    var tz = U.zeroRun(b, true); if (tz > 1024) ctx.add('loi', 'psd-0', 'Đuôi ' + U.fmtSize(tz) + ' toàn số 0: lưu bị gián đoạn', 'Photoshop thường chỉ báo "ảnh gộp không hợp lệ"; thử mở bằng Photoshop mới hơn hoặc Affinity/GIMP/Paint.NET để lấy layer.');
    if (r.thumb) ctx.add('ok', 'psd-tn', 'Còn ảnh thu nhỏ nhúng (thumbnail)' + (r.thumbBGR ? ' kiểu Photoshop 4.0: đỏ và lam bị đảo' : ''));
    if (r.noReal) ctx.add('info', 'psd-khong-gop', 'File được lưu KHÔNG kèm ảnh gộp thật (tắt "Maximize Compatibility")', 'Phần mềm chỉ đọc ảnh gộp sẽ thấy trắng; nội dung nằm ở các layer. Mở bằng Photoshop rồi Save As với Maximize Compatibility.');
    if (r.mode !== 3 && r.mode !== 1 && r.mode !== 4) ctx.add('info', 'psd-mode', 'Chế độ màu ' + (MODES[r.mode] || r.mode) + ': công cụ chưa trích được ảnh gộp, dùng thumbnail');
    if (r.depth === 32) ctx.add('info', 'psd-32', 'Ảnh 32 bit/kênh: chưa trích ảnh gộp, dùng thumbnail');
    ctx.meta.chiDoc = !!r.cut;
  },
  repair: function (b, ctx, out) {
    var r = ctx.psd; if (!r || !r.w || [1, 2].indexOf(r.ver) < 0 || [1, 8, 16, 32].indexOf(r.depth) < 0 || r.w > 300000 || r.h > 300000) return; var acts = [], big = r.ver === 2, lay = r.lay, stem = U.stem(ctx.name), notes = [];
    var tailZero = U.zeroRun(b, true) > 1024, layerBad = lay && lay.count && !(lay.nGood === lay.count && lay.recsOk && lay.dataComplete), structBad = !!(r.cut || r.lenBad || r.verFix || layerBad || r.errs.length);
    if (!structBad && !tailZero) return;
    var gopDoc = r.merged && r.merged.ok && !r.cut, mergedOk = gopDoc && !r.noReal, ext = big ? '.psb' : '.psd';
    // (1) ảnh gộp có sẵn nguyên vẹn
    if (mergedOk) { var c = psdComposite(b, r); if (c) { out.push({ name: stem + '.anh-gop.png', bytes: KP.png.encode(c.w, c.h, c.ch, c.px), mota: 'Ảnh gộp (flatten) đọc nguyên từ file, không có layer', tin: 90 }); acts.push('Giải mã ảnh gộp ' + r.w + '×' + r.h + ' (' + ({ 0: 'thô', 1: 'RLE', 2: 'ZIP', 3: 'ZIP' }[r.merged.comp]) + ') ra PNG để xem; PNG này không có layer.'); } }
    // (2) layer đọc được → dựng lại PSD hợp lệ
    var psdDone = false;
    if (lay && lay.count && lay.layers.length) {
      var good = lay.nGood, total = lay.count, comp = null, canComp = (r.mode === 3 || r.mode === 1) && (r.depth === 8 || r.depth === 16);
      if ((good > 0 || lay.layers.some(function (l) { return l.partRows; })) && canComp) { try { comp = psdCompose(b, r, lay); } catch (e) { comp = null; } }
      var useOrig = mergedOk && r.merged.comp <= 1 && !r.cut, keepRest = !r.cut && !r.lenBad && !layerBad;
      var anyPart = lay.layers.some(function (l) { return l.partRows; });
      if (good > 0 || useOrig || anyPart) {
        var rb2 = null; try { rb2 = psdRebuild(b, r, lay, useOrig ? null : comp, { useOrig: useOrig, keepRest: keepRest }); } catch (e2) { acts.push('Dựng lại PSD gặp lỗi: ' + e2.message); }
        if (rb2) {
          var salv = r.salvaged || 0, lost = total - good - salv, frac = total ? (good + salv * 0.5) / total : 1, tin;
          if (rb2.how === 'orig') tin = (lost + salv) ? Math.round(25 + 35 * frac) : 85;
          else if (rb2.how === 'layers') tin = (lost + salv) ? Math.round(15 + 45 * frac) : (comp && comp.unfaithful ? 55 : 70);
          else tin = Math.round(15 + 35 * frac);
          var desc = 'PSD dựng lại: ' + good + '/' + total + ' layer đọc trọn' + (salv ? ', ' + salv + ' layer chỉ cứu được các hàng trên cùng' : '') + (lost ? ', ' + lost + ' layer mất giữ chỗ rỗng "[MẤT]"' : '') + '; ảnh gộp ' + (rb2.how === 'orig' ? 'giữ nguyên từ file' : rb2.how === 'layers' ? 'dựng lại từ các layer' : 'để TRẮNG (không dựng được)');
          out.push({ name: stem + '.khoi-phuc' + ext, bytes: rb2.bytes, mota: desc, tin: tin });
          acts.push(desc + '. Độ dài các khối đã ghi lại khớp; ' + (r.verFix ? 'đã sửa số phiên bản về ' + (big ? 'PSB' : 'PSD') + '. ' : '') + (rb2.dropRes ? 'Đã bỏ các resource tên kênh alpha cũ. ' : '') + (keepRest ? '' : 'Các khối phụ sau layer (mặt nạ toàn cục, pattern…) không giữ được. ') + 'Bản này CHƯA mở thử bằng Photoshop thật.');
          if (lost + salv) acts.push('Layer mất/hỏng (thường nằm cuối danh sách = trên cùng): ' + lay.layers.filter(function (l) { return l.status !== 'tron'; }).map(function (l) { return '"' + l.name + '"' + (l.partRows ? ' (một phần)' : ''); }).join(', ') + '.');
          if (lay.count > lay.layers.length) acts.push('Còn ' + (lay.count - lay.layers.length) + ' layer nữa chỉ biết số lượng, không còn tên (bản ghi cụt).');
          psdDone = true; r.rebuilt = rb2.bytes;
          if (comp && !mergedOk) { out.push({ name: stem + '.anh-gop-dung-lai.png', bytes: KP.png.encode(comp.w, comp.h, comp.ch, comp.px), mota: 'Ảnh phẳng DỰNG LẠI từ ' + good + '/' + total + ' layer (xem nhanh, không phải ảnh gộp gốc)', tin: (lost + salv) ? Math.round(15 + 40 * frac) : (comp.unfaithful ? 50 : 65) }); acts.push('Dựng ảnh phẳng từ ' + good + ' layer đọc trọn' + (salv ? ' + ' + salv + ' layer một phần' : '') + ' (xếp dưới lên trên, nền trắng) ra PNG.'); notes = comp.notes; }
          else if (!comp && !mergedOk) acts.push('Không dựng được ảnh gộp từ layer (chế độ màu ' + (MODES[r.mode] || r.mode) + ' / ' + r.depth + ' bit chưa hỗ trợ): ảnh gộp trong PSD mới để trắng, Photoshop vẫn mở được các layer.');
        }
      }
      if (notes.length) acts.push('Giới hạn khi dựng ảnh gộp: ' + notes.join('; ') + '.');
      acts.push('Danh sách layer:\n' + lay.layers.map(function (l) { return layerDesc(l, r); }).join('\n'));
    }
    // (2b) chỉ sai số phiên bản, không layer
    if (!psdDone && r.verFix && gopDoc) { var fx = U.copy(b); fx[4] = 0; fx[5] = big ? 2 : 1; out.push({ name: stem + '.khoi-phuc' + ext, bytes: fx, mota: 'Bản sao đã vá số phiên bản ' + (big ? 'PSB' : 'PSD'), tin: 80 }); acts.push('Sửa 2 byte phiên bản ở đầu file cho khớp cấu trúc thật.'); }
    // (3) ảnh phẳng cụt như bản cũ
    if (r.cut === 'img' && r.comp === 0 && r.dataStart && r.depth === 8 && (r.mode === 3 || r.mode === 1) && r.ch >= (r.mode === 3 ? 3 : 1) && r.w * r.h <= 120e6 && !(lay && lay.count)) {
      var chn = r.mode === 3 ? 3 : 1, ps0 = r.w * r.h, okRows = Math.max(0, Math.min(r.h, Math.floor((b.length - r.dataStart - (chn - 1) * ps0) / r.w)));
      if (okRows === 0 && chn === 3) { var g0 = Math.min(r.h, Math.floor((b.length - r.dataStart) / r.w)); if (g0 > 0) { out.push({ name: stem + '.chi-kenh-do.png', bytes: KP.png.encode(r.w, g0, 1, U.copy(b.subarray(r.dataStart, r.dataStart + r.w * g0))), mota: 'Chỉ còn kênh màu đầu (đỏ) của ' + g0 + '/' + r.h + ' hàng, hiện thành ảnh xám', tin: Math.round(10 + 25 * g0 / r.h) }); acts.push('PSD thô bị cắt sớm: chỉ cứu được kênh đỏ (ảnh xám).'); } }
      if (okRows > 0) { var px0 = new Uint8Array(r.w * okRows * chn); for (var k0 = 0, np0 = r.w * okRows; k0 < np0; k0++) for (var c0 = 0; c0 < chn; c0++) px0[k0 * chn + c0] = b[r.dataStart + c0 * ps0 + k0]; out.push({ name: stem + '.anh-gop-con-lai.png', bytes: KP.png.encode(r.w, okRows, chn, px0), mota: 'Ảnh gộp PSD còn ' + okRows + '/' + r.h + ' hàng (phần cuối file bị mất), không có layer', tin: Math.round(30 + 60 * okRows / r.h) }); acts.push('PSD thô bị cắt đuôi: giải ảnh gộp được ' + okRows + '/' + r.h + ' hàng đủ cả kênh màu ra PNG.'); }
    }
    if (!(lay && lay.count) && r.comp === 1 && (r.cut === 'img' || (r.merged && r.merged.bad))) { var pr = psdMergedRleRows(b, r); if (pr && (pr.rows < r.h || pr.onlyRed)) { if (pr.onlyRed) { out.push({ name: stem + '.chi-kenh-do.png', bytes: KP.png.encode(r.w, pr.rows, 1, pr.px), mota: 'Chỉ còn kênh màu đầu (đỏ) của ' + pr.rows + '/' + r.h + ' hàng, hiện thành ảnh xám (các kênh xanh lá/lam đã mất)', tin: Math.round(10 + 25 * pr.rows / r.h) }); acts.push('Ảnh gộp RLE: chỉ cứu được kênh đỏ (ảnh xám), kênh xanh lá/lam mất.'); } else { out.push({ name: stem + '.anh-gop-con-lai.png', bytes: KP.png.encode(r.w, pr.rows, pr.nc, pr.px), mota: 'Ảnh gộp PSD (RLE) còn ' + pr.rows + '/' + r.h + ' hàng đầu đọc được, không có layer', tin: Math.round(30 + 60 * pr.rows / r.h) }); acts.push('Ảnh gộp RLE hỏng/cụt: giải được ' + pr.rows + '/' + r.h + ' hàng đầu đủ cả kênh màu ra PNG.'); } } }
    // (4) thumbnail nhúng (chất lượng thấp)
    if (r.thumb && !psdDone || (r.thumb && !mergedOk)) { var tb = U.copy(r.thumb), ta = null, tr = null; try { ta = KP.analyze(tb, 'thu-nho.jpg'); if (ta.suckhoe !== 'tot') { var rr = KP.repair(tb, 'thu-nho.jpg', ta); tr = rr && rr[0]; } } catch (e3) { ta = null; }
      if (ta && ta.suckhoe === 'tot') { out.push({ name: stem + '.thu-nho.jpg', bytes: tb, mota: 'Ảnh thu nhỏ nhúng trong PSD (độ phân giải thấp, chỉ để nhận diện)' + (r.thumbBGR ? '; kiểu Photoshop 4.0 nên đỏ/lam bị đảo' : ''), tin: 40 }); acts.push('Trích thumbnail nhúng (thấp, thường ≤ 256 px).'); }
      else if (tr) { out.push({ name: stem + '.thu-nho.jpg', bytes: tr.bytes, mota: 'Ảnh thu nhỏ nhúng trong PSD (đã sửa phần hỏng)', tin: Math.min(30, tr.tin || 30) }); acts.push('Thumbnail nhúng bị hỏng, đã sửa lại phần đọc được.'); } }
    if (!out.length && r.cut) { var cs = KP.carveJpegs(b, 2, 1); if (cs.length) { out.push({ name: stem + '.anh-nhung.jpg', bytes: cs[0].bytes, mota: 'Ảnh JPEG nhúng lớn nhất', tin: 45 }); acts.push('Tìm thấy ảnh JPEG nhúng và lấy ra.'); } }
    if (out.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
    else if (lay && lay.layers && lay.layers.length) { out.actions = (out.actions || []).concat(['Không dựng lại được file; danh sách layer còn đọc được:\n' + lay.layers.map(function (l) { return layerDesc(l, r); }).join('\n')]); }
  }
};

/* ===== TIFF / RAW ===== */
function tiffIFD(b) {
  var le = b[0] === 0x49, rd16 = function (o) { return le ? U.u16(b, o) : U.be16(b, o); }, rd32 = function (o) { return le ? U.u32(b, o) : U.be32(b, o); };
  var off = rd32(4), tags = {}, n = 0, errs = [];
  if (off + 2 > b.length || off < 8) { errs.push('offset IFD0 (' + off + ') ngoài file'); return { le: le, tags: tags, errs: errs, ifdBad: true }; }
  var cnt = rd16(off); if (cnt > 500 || off + 2 + cnt * 12 > b.length) { errs.push('IFD0 báo ' + cnt + ' thẻ nhưng vượt file'); return { le: le, tags: tags, errs: errs, ifdBad: true }; }
  for (var i = 0; i < cnt; i++) {
    var o = off + 2 + i * 12, tag = rd16(o), type = rd16(o + 2), c = rd32(o + 4), sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 8: 2, 9: 4, 10: 8, 12: 8, 16: 8 }[type] || 1, total = sz * c, vo = total <= 4 ? o + 8 : rd32(o + 8), vals = [];
    if (total > 4 && vo + total > b.length) { tags[tag] = { count: c, trunc: true, off: vo }; continue; }
    if ((type === 3 || type === 4) && c <= 200000) for (var k = 0; k < c; k++) vals.push(type === 3 ? rd16(vo + 2 * k) : rd32(vo + 4 * k));
    tags[tag] = { type: type, count: c, vals: vals, off: vo };
  }
  return { le: le, tags: tags, errs: errs, next: rd32(off + 2 + cnt * 12) };
}
KP.formats.tif = {
  analyze: function (b, ctx) {
    var t = tiffIFD(b); ctx.tif = t; errs(t);
    function errs(t) { t.errs.forEach(function (e) { ctx.add('loi', 'tif-ifd', e, 'Thư mục thẻ TIFF (IFD) hỏng/ngoài file: file bị cắt hoặc đầu bị ghi đè.'); }); }
    if (t.ifdBad) return;
    var g = function (k) { return t.tags[k] && t.tags[k].vals ? t.tags[k].vals[0] : null; }, w = g(256), h = g(257), bps = t.tags[258] && t.tags[258].vals && t.tags[258].vals[0], comp = g(259), so = t.tags[273], bc = t.tags[279];
    t.info = { w: w, h: h, bps: bps, comp: comp, spp: g(277) || 1, photo: g(262), planar: g(284) || 1 };
    if (w && h) ctx.add('ok', 'tif-kt', w + '×' + h + ', ' + (bps || '?') + ' bit, nén ' + ({ 1: 'không', 5: 'LZW', 7: 'JPEG', 8: 'Deflate', 32773: 'PackBits' }[comp] || comp));
    if (so && so.vals && bc && bc.vals) { var maxEnd = 0; so.vals.forEach(function (o, i) { var e = o + (bc.vals[i] || 0); if (e > maxEnd) maxEnd = e; }); t.maxEnd = maxEnd; if (maxEnd > b.length) { var have = 0; so.vals.forEach(function (o, i) { if (o + bc.vals[i] <= b.length) have++; }); t.stripsHave = have; ctx.add('loi', 'tif-cut', 'Dữ liệu ảnh TIFF thiếu ' + U.fmtSize(maxEnd - b.length) + ' (' + have + '/' + so.vals.length + ' dải còn đủ)', 'File bị cắt cụt.'); } else ctx.add('ok', 'tif-strips', 'Các dải dữ liệu nằm trọn trong file'); }
    else if (!so && !t.tags[324]) ctx.add('info', 'tif-ds', 'Không tìm thấy dải/ô dữ liệu thông thường (định dạng đặc biệt/RAW)');
    var pv = KP.carveJpegs(b, 8, 5); ctx.tifPv = pv;
    if (ctx.det.id === 'raw') { var sp = 0, cutJ = 0, tries = 0; while (tries++ < 12 && (sp = U.indexOf(b, [0xFF, 0xD8, 0xFF], sp + 3)) > 0) { var jr = KP.jpegScan(b, sp); if (jr.scans && !jr.eoi && jr.w >= 100 && KP.dauJpegSach(b, sp)) { cutJ++; ctx.meta.rawCutJpeg = jr.w + '×' + jr.h; } } if (cutJ) ctx.add('loi', 'raw-cut', 'Ảnh JPEG nhúng bị cắt cụt giữa chừng (' + ctx.meta.rawCutJpeg + ') → file RAW bị thiếu phần cuối', 'RAW hay chứa ảnh xem trước lớn nhất ở cuối file; phần dữ liệu RAW chính (điểm ảnh thô) thường cũng nằm đây và đã mất.'); } if (pv.length && ctx.det.id === 'raw') ctx.add('ok', 'raw-pv', 'Còn ' + pv.length + ' ảnh JPEG nhúng (xem trước), lớn nhất ' + pv[0].w + '×' + pv[0].h);
    if (ctx.det.id === 'raw') { var mk = t.tags[271]; ctx.add('info', 'raw-note', 'Ảnh RAW: công cụ không giải mã điểm ảnh RAW. Nếu file RAW hỏng, ảnh xem trước JPEG nhúng thường vẫn cứu được.'); }
  },
  repair: function (b, ctx, out) {
    var t = ctx.tif, acts = []; if (!t) return;
    var isRaw = ctx.det.id === 'raw', damaged = ctx.findings.some(function (f) { return f.nivel === 'loi'; });
    if (isRaw && (damaged || true) && ctx.tifPv && ctx.tifPv.length && damaged) { ctx.tifPv.slice(0, 2).forEach(function (p, i) { out.push({ name: U.stem(ctx.name) + '.xem-truoc-' + (i + 1) + '.jpg', bytes: p.bytes, mota: 'Ảnh JPEG nhúng ' + p.w + '×' + p.h, tin: 65 }); }); acts.push('Lấy ảnh JPEG xem trước nhúng trong RAW.'); }
    var i0 = t.info;
    if (!isRaw && damaged && i0 && t.maxEnd > b.length && i0.comp === 1 && i0.bps === 8 && i0.planar === 1 && [1, 3, 4].indexOf(i0.spp) >= 0 && t.tags[273] && t.tags[279]) {
      var spp = i0.spp, rb = i0.w * spp, rows = t.tags[278] ? t.tags[278].vals[0] : i0.h, so = t.tags[273].vals, bc = t.tags[279].vals, px = new Uint8Array(rb * i0.h), got = 0;
      for (var s = 0; s < so.length; s++) { var avail = Math.min(bc[s], Math.max(0, b.length - so[s])); var take = Math.floor(avail / rb) * rb; if (take <= 0) break; px.set(b.subarray(so[s], so[s] + take), s * rows * rb); got += take / rb; if (avail < bc[s]) break; }
      if (got > 0) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.png', bytes: KP.png.encode(i0.w, got, spp, px.subarray(0, got * rb)), mota: 'TIFF còn ' + got + '/' + i0.h + ' hàng, xuất PNG', tin: Math.round(30 + 60 * got / i0.h) }); acts.push('Đọc các dải TIFF không nén còn nguyên (' + got + '/' + i0.h + ' hàng) và xuất PNG.'); }
    }
    if (out.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
  }
};
KP.formats.raw = KP.formats.tif;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

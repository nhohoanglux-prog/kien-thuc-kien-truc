(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== PSD / PSB ===== */
var MODES = { 0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab' };
function psdParse(b) {
  var r = { ver: U.be16(b, 4), ch: U.be16(b, 12), h: U.be32(b, 14), w: U.be32(b, 18), depth: U.be16(b, 22), mode: U.be16(b, 24), errs: [] }, big = r.ver === 2, p = 26;
  if (b.length < 30) { r.errs.push('file ngắn hơn phần đầu'); return r; }
  var cm = U.be32(b, p); p += 4 + cm; r.cmEnd = p; if (p > b.length) { r.errs.push('mục Color Mode Data vượt file'); r.cut = 'cm'; return r; }
  var ir = U.be32(b, p); r.irStart = p + 4; p += 4 + ir; r.irEnd = p; if (p > b.length) { r.errs.push('mục Image Resources vượt file'); r.cut = 'ir'; return r; }
  var lm = big ? U.be32(b, p + 4) : U.be32(b, p), hi = big ? U.be32(b, p) : 0; r.lmStart = p + (big ? 8 : 4); r.lmLen = lm + hi * 4294967296; p = r.lmStart + r.lmLen; r.lmEnd = p;
  if (p > b.length) { r.errs.push('mục Layer and Mask Info (các LAYER) dài ' + U.fmtSize(r.lmLen) + ' nhưng file chỉ còn ' + U.fmtSize(b.length - r.lmStart)); r.cut = 'lm'; return r; }
  r.imgStart = p; if (p + 2 > b.length) { r.errs.push('thiếu mục dữ liệu ảnh gộp'); r.cut = 'img'; return r; }
  r.comp = U.be16(b, p); p += 2; r.dataStart = p;
  var rows = r.h * r.ch, bytesPer = Math.ceil(r.w * r.depth / 8);
  if (r.comp === 0) { r.need = rows * bytesPer; r.have = b.length - p; if (r.have < r.need) { r.cut = 'img'; r.errs.push('ảnh gộp thiếu ' + U.fmtSize(r.need - r.have)); } }
  else if (r.comp === 1) { var cw = big ? 4 : 2, cs = rows * cw; if (p + cs > b.length) { r.cut = 'img'; r.errs.push('bảng độ dài hàng RLE bị cắt'); return r; } var tot = 0; for (var i = 0; i < rows; i++) tot += cw === 2 ? U.be16(b, p + 2 * i) : U.be32(b, p + 4 * i); r.need = cs + tot; r.have = b.length - p; if (r.have < r.need) { r.cut = 'img'; r.errs.push('ảnh gộp (RLE) thiếu ' + U.fmtSize(r.need - r.have)); } }
  else r.errs.push('kiểu nén ảnh gộp ' + r.comp + ' (ZIP) không tự giải được');
  return r;
}
function psdThumb(b, r) {
  var p = r.irStart, end = r.irEnd; if (!p) return null;
  while (p + 12 <= end && U.str(b, p, 4) === '8BIM') { var id = U.be16(b, p + 4), nl = b[p + 6], np = 7 + nl; if (np % 2) np++; var sz = U.be32(b, p + 4 + 2 + np - 2 + 0 - 0 + 0); sz = U.be32(b, p + np); var d = p + np + 4; if ((id === 1036 || id === 1033) && d + 28 < b.length && sz > 28) { var jp = b.subarray(d + 28, Math.min(d + sz, b.length)); if (jp[0] === 0xFF && jp[1] === 0xD8) return jp; } p = d + sz + (sz % 2); }
  return null;
}
function psdComposite(b, r) { // trả { w,h,ch,px } RGB 8-bit hoặc null
  var ch = r.mode === 3 ? 3 : r.mode === 1 ? 1 : r.mode === 4 ? 4 : 0; if (!ch || r.ch < ch || (r.depth !== 8 && r.depth !== 16) || r.w * r.h > 120e6) return null;
  var bytesPer = r.depth === 16 ? 2 : 1, planes = [], p = r.dataStart, big = r.ver === 2;
  if (r.comp === 0) { var ps = r.w * r.h * bytesPer; for (var c = 0; c < ch; c++) { var o = p + c * ps; planes.push(b.subarray(o, o + ps)); } }
  else if (r.comp === 1) {
    var cw = big ? 4 : 2, rows = r.h * r.ch, dp = p + rows * cw, rowBytes = r.w * bytesPer, counts = [];
    for (var i = 0; i < rows; i++) counts.push(cw === 2 ? U.be16(b, p + 2 * i) : U.be32(b, p + 4 * i));
    var cur = dp;
    for (var c2 = 0; c2 < r.ch; c2++) { var pl = new Uint8Array(r.h * rowBytes); for (var y = 0; y < r.h; y++) { var n = counts[c2 * r.h + y], q = cur, e = cur + n, o2 = y * rowBytes, w = 0; while (q < e && w < rowBytes) { var t = b[q++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; while (k-- && w < rowBytes) pl[o2 + w++] = b[q++]; } else if (t > -128) { var k2 = 1 - t, v = b[q++]; while (k2-- && w < rowBytes) pl[o2 + w++] = v; } } cur = e; } if (c2 < ch) planes.push(pl); }
  } else return null;
  var np = r.w * r.h, px = new Uint8Array(np * (ch === 4 ? 3 : ch)), s = bytesPer === 2 ? 2 : 1;
  if (ch === 3) for (var k3 = 0; k3 < np; k3++) { px[k3 * 3] = planes[0][k3 * s]; px[k3 * 3 + 1] = planes[1][k3 * s]; px[k3 * 3 + 2] = planes[2][k3 * s]; }
  else if (ch === 1) for (var k4 = 0; k4 < np; k4++) px[k4] = planes[0][k4 * s];
  else for (var k5 = 0; k5 < np; k5++) { var K = planes[3][k5 * s]; px[k5 * 3] = (planes[0][k5 * s] * K / 255) | 0; px[k5 * 3 + 1] = (planes[1][k5 * s] * K / 255) | 0; px[k5 * 3 + 2] = (planes[2][k5 * s] * K / 255) | 0; }
  return { w: r.w, h: r.h, ch: ch === 4 ? 3 : ch, px: px };
}
KP._psdComposite = psdComposite;
KP.formats.psd = {
  analyze: function (b, ctx) {
    var r = psdParse(b); ctx.psd = r;
    if (r.ver !== 1 && r.ver !== 2) { ctx.add('loi', 'psd-ver', 'Số phiên bản PSD sai (' + r.ver + ')'); return; }
    if (!r.w || !r.h || r.w > 300000 || r.h > 300000 || r.ch < 1 || r.ch > 56 || [1, 8, 16, 32].indexOf(r.depth) < 0) { ctx.add('loi', 'psd-hdr', 'Thông số đầu PSD vô lý (' + r.w + '×' + r.h + ', ' + r.ch + ' kênh, ' + r.depth + ' bit)', 'Đầu file bị ghi đè.'); return; }
    ctx.add('ok', 'psd-hdr', (r.ver === 2 ? 'PSB' : 'PSD') + ' ' + r.w + '×' + r.h + ', ' + (MODES[r.mode] || 'mode ' + r.mode) + ', ' + r.depth + ' bit, ' + r.ch + ' kênh');
    r.errs.forEach(function (e) { ctx.add('loi', 'psd-cut', e, r.cut === 'lm' ? 'Các layer nằm ở đây: file bị cắt cụt khi lưu nên LAYER mất/thiếu. Không dựng lại được layer từ phần còn lại.' : 'Phần ảnh gộp (xem trước đầy đủ) không còn để trích.'); });
    if (!r.errs.length) ctx.add('ok', 'psd-cau-truc', 'Các mục (màu, resources, layer, ảnh gộp) khớp độ dài file');
    var tz = U.zeroRun(b, true); if (tz > 1024) ctx.add('loi', 'psd-0', 'Đuôi ' + U.fmtSize(tz) + ' toàn số 0: lưu bị gián đoạn', 'Photoshop thường chỉ báo "ảnh gộp không hợp lệ"; thử mở bằng Photoshop mới hơn hoặc Affinity/GIMP/Paint.NET để lấy layer.');
    r.thumb = psdThumb(b, r); if (r.thumb) ctx.add('ok', 'psd-tn', 'Còn ảnh thu nhỏ nhúng (thumbnail)');
    if (r.mode !== 3 && r.mode !== 1 && r.mode !== 4) ctx.add('info', 'psd-mode', 'Chế độ màu ' + (MODES[r.mode] || r.mode) + ': công cụ chưa trích được ảnh gộp, dùng thumbnail');
    if (r.depth === 32) ctx.add('info', 'psd-32', 'Ảnh 32 bit/kênh: chưa trích ảnh gộp, dùng thumbnail');
    ctx.meta.chiDoc = !!r.cut;
  },
  repair: function (b, ctx, out) {
    var r = ctx.psd; if (!r || !r.w || (r.ver !== 1 && r.ver !== 2) || [1, 8, 16, 32].indexOf(r.depth) < 0) return; var acts = [];
    if (!r.cut && !(U.zeroRun(b, true) > 1024)) return;
    if (!r.cut || r.cut === 'lm' && false) { }
    if (r.dataStart && !r.cut) { var c = psdComposite(b, r); if (c) { out.push({ name: U.stem(ctx.name) + '.anh-gop.png', bytes: KP.png.encode(c.w, c.h, c.ch, c.px), mota: 'Ảnh gộp (flatten) trích từ PSD, không có layer', tin: 75 }); acts.push('Giải mã ảnh gộp ' + r.w + '×' + r.h + ' (' + (r.comp ? 'RLE' : 'thô') + ') ra PNG; layer không dựng lại được.'); } }
    if (r.cut === 'img' && r.comp === 0 && r.dataStart && r.depth === 8 && (r.mode === 3 || r.mode === 1) && r.ch >= (r.mode === 3 ? 3 : 1) && r.w * r.h <= 120e6) {
      var chn = r.mode === 3 ? 3 : 1, ps0 = r.w * r.h, okRows = Math.max(0, Math.min(r.h, Math.floor((b.length - r.dataStart - (chn - 1) * ps0) / r.w)));
      if (okRows === 0 && chn === 3) { var g0 = Math.min(r.h, Math.floor((b.length - r.dataStart) / r.w)); if (g0 > 0) { out.push({ name: U.stem(ctx.name) + '.chi-kenh-do.png', bytes: KP.png.encode(r.w, g0, 1, U.copy(b.subarray(r.dataStart, r.dataStart + r.w * g0))), mota: 'Chỉ còn kênh màu đầu (đỏ) của ' + g0 + '/' + r.h + ' hàng, hiện thành ảnh xám', tin: Math.round(10 + 25 * g0 / r.h) }); acts.push('PSD thô bị cắt sớm: chỉ cứu được kênh đỏ (ảnh xám).'); } }
      if (okRows > 0) { var px0 = new Uint8Array(r.w * okRows * chn); for (var k0 = 0, np0 = r.w * okRows; k0 < np0; k0++) for (var c0 = 0; c0 < chn; c0++) px0[k0 * chn + c0] = b[r.dataStart + c0 * ps0 + k0]; out.push({ name: U.stem(ctx.name) + '.anh-gop-con-lai.png', bytes: KP.png.encode(r.w, okRows, chn, px0), mota: 'Ảnh gộp PSD còn ' + okRows + '/' + r.h + ' hàng (phần cuối file bị mất), không có layer', tin: Math.round(30 + 60 * okRows / r.h) }); acts.push('PSD thô bị cắt đuôi: giải ảnh gộp được ' + okRows + '/' + r.h + ' hàng đủ cả kênh màu ra PNG.'); }
    }
    if (r.thumb) { var tb = U.copy(r.thumb), ta = null, tr = null; try { ta = KP.analyze(tb, 'thu-nho.jpg'); if (ta.suckhoe !== 'tot') { var rr = KP.repair(tb, 'thu-nho.jpg', ta); tr = rr && rr[0]; } } catch (e) { ta = null; }
      if (ta && ta.suckhoe === 'tot') { out.push({ name: U.stem(ctx.name) + '.thu-nho.jpg', bytes: tb, mota: 'Ảnh thu nhỏ nhúng trong PSD', tin: 60 }); acts.push('Trích thumbnail nhúng.'); }
      else if (tr) { out.push({ name: U.stem(ctx.name) + '.thu-nho.jpg', bytes: tr.bytes, mota: 'Ảnh thu nhỏ nhúng trong PSD (đã sửa phần hỏng)', tin: Math.min(40, tr.tin || 40) }); acts.push('Thumbnail nhúng bị hỏng, đã sửa lại phần đọc được.'); } }
    if (!out.length && r.cut) { var cs = KP.carveJpegs(b, 2, 1); if (cs.length) { out.push({ name: U.stem(ctx.name) + '.anh-nhung.jpg', bytes: cs[0].bytes, mota: 'Ảnh JPEG nhúng lớn nhất', tin: 45 }); acts.push('Tìm thấy ảnh JPEG nhúng và lấy ra.'); } }
    if (out.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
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
    if (ctx.det.id === 'raw') { var sp = 0, cutJ = 0, tries = 0; while (tries++ < 12 && (sp = U.indexOf(b, [0xFF, 0xD8, 0xFF], sp + 3)) > 0) { var jr = KP.jpegScan(b, sp); if (jr.scans && !jr.eoi && jr.w >= 100) { cutJ++; ctx.meta.rawCutJpeg = jr.w + '×' + jr.h; } } if (cutJ) ctx.add('loi', 'raw-cut', 'Ảnh JPEG nhúng bị cắt cụt giữa chừng (' + ctx.meta.rawCutJpeg + ') → file RAW bị thiếu phần cuối', 'RAW hay chứa ảnh xem trước lớn nhất ở cuối file; phần dữ liệu RAW chính (điểm ảnh thô) thường cũng nằm đây và đã mất.'); } if (pv.length && ctx.det.id === 'raw') ctx.add('ok', 'raw-pv', 'Còn ' + pv.length + ' ảnh JPEG nhúng (xem trước), lớn nhất ' + pv[0].w + '×' + pv[0].h);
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

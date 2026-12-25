(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Cắt tìm file bên trong dữ liệu thô (ảnh ổ đĩa .img/.dd, file hỏng đầu, dump). Chỉ đọc.
   Trả mảng { loai, offset, length, uocLuong, ten }. Với uocLuong=true độ dài là ước lượng (tới chữ ký kế). */
/* Ước độ dài file RAW/TIFF tại vị trí i: đi theo chuỗi IFD (và SubIFD), lấy điểm cuối lớn nhất của dải/ô dữ liệu và ảnh JPEG nhúng. Trả null nếu không giống TIFF/RAW thật. */
function tiffSpan(b, i) {
  var n = b.length, le = b[i] === 0x49, g16 = function (o) { return le ? U.u16(b, o) : U.be16(b, o); }, g32 = function (o) { return le ? U.u32(b, o) : U.be32(b, o); };
  if (i + 16 > n) return null; var first = g32(i + 4); if (first < 8 || first > 1048576 || i + first + 2 > n) return null;
  var q = [first], seen = 0, maxEnd = 0, cr = (b[i + 8] === 0x43 && b[i + 9] === 0x52 && b[i + 10] === 2), ok = false;
  function endOf(a, l) { if (a && l) a.forEach(function (x, j) { var e = x + (l[j] || 0); if (e > maxEnd && e < 4e9) maxEnd = e; }); }
  while (q.length && seen++ < 12) {
    var off = q.shift(); if (!off || i + off + 2 > n) continue; var cnt = g16(i + off); if (cnt < 3 || cnt > 300 || i + off + 2 + cnt * 12 + 4 > n) { if (seen === 1) return null; continue; }
    var prevTag = 0, so = null, bc = null, jo = null, jl = null, to = null, tb = null;
    for (var k = 0; k < cnt; k++) {
      var o = i + off + 2 + k * 12, tag = g16(o), ty = g16(o + 2), c = g32(o + 4), sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 8: 2, 9: 4, 10: 8, 12: 8, 16: 8, 13: 4 }[ty];
      if (!sz || tag < prevTag) { if (seen === 1) return null; break; } prevTag = tag;
      var tot = sz * c, vo = tot <= 4 ? o + 8 : i + g32(o + 8); if (tot > 4 && vo + tot > n) continue;
      var vals = (function (ty, c, vo) { var a = []; if ((ty === 3 || ty === 4 || ty === 13) && c <= 100000) for (var j = 0; j < c; j++) a.push(ty === 3 ? g16(vo + 2 * j) : g32(vo + 4 * j)); return a; })(ty, c, vo);
      if (tag === 273) so = vals; else if (tag === 279) bc = vals; else if (tag === 324) to = vals; else if (tag === 325) tb = vals; else if (tag === 513) jo = vals; else if (tag === 514) jl = vals; else if (tag === 330) vals.forEach(function (x) { q.push(x); });
    }
    endOf(so, bc); endOf(to, tb); endOf(jo, jl); ok = true;
    var nx = g32(i + off + 2 + cnt * 12); if (nx) q.push(nx);
  }
  if (!ok || maxEnd > 512e6) return null;
  return { len: maxEnd < 1024 ? 0 : maxEnd, cr2: cr };
}
/* Đoán nửa sau của JPEG bị chen: từ ranh giới 512 sau ảnh chen, lấy cụm không trống, không phải đầu file, mà đọc tiếp như dữ liệu ảnh (chỉ FF00/RSTn) tới một dấu EOI. Chỉ là suy đoán độ tin thấp. */
function ghepDuoi(b, from, n) {
  for (var s0 = from, tries = 0; s0 + 512 < n && tries < 64; s0 += 512, tries++) {
    var z = true; for (var k = s0; k < s0 + 512; k++) if (b[k] !== 0) { z = false; break; } if (z) continue;
    if (b[s0] === 0xFF && b[s0 + 1] === 0xD8) return null;
    var f = s0, lim = Math.min(n, s0 + 16e6);
    while (f < lim) { f = Uint8Array.prototype.indexOf.call(b.subarray(0, lim), 0xFF, f); if (f < 0 || f + 1 >= lim) return null; var m = b[f + 1]; if (m === 0xD9) return f > s0 ? { off: s0, end: f + 2 } : null; if (m === 0x00 || (m >= 0xD0 && m <= 0xD7)) f += 2; else if (m === 0xFF) f += 1; else return null; }
    return null;
  }
  return null;
}
KP.carve = function (b, opt) {
  opt = opt || {}; var res = [], max = opt.max || 5000, minKB = opt.minKB === undefined ? 1 : opt.minKB;
  function add(t, off, len, est, extra) { if (res.length < max) { var r = { loai: t, offset: off, length: len, uocLuong: !!est, ten: 'tim-duoc-' + ('0000' + res.length).slice(-4) + '-' + off.toString(16) }; if (extra) for (var k in extra) r[k] = extra[k]; res.push(r); } }
  var starts = [], sigs = [
    ['jpg', [0xFF, 0xD8, 0xFF]], ['png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]], ['pdf', U.ascii('%PDF-')], ['zip', [0x50, 0x4B, 3, 4]],
    ['gif', U.ascii('GIF89a')], ['gif', U.ascii('GIF87a')], ['psd', U.ascii('8BPS\x00\x01\x00\x00\x00\x00\x00\x00')], ['ole', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]],
    ['skp', [0xFF, 0xFE, 0xFF, 0x0E, 0x53, 0x00, 0x6B, 0x00, 0x65, 0x00]], ['dwg', U.ascii('AC10')], ['bmp', U.ascii('BM')], ['webp', U.ascii('RIFF')], ['raw', [0x49, 0x49, 0x2A, 0x00]], ['raw', [0x4D, 0x4D, 0x00, 0x2A]], ['raf', U.ascii('FUJIFILMCCD-RAW')], ['orf', [0x49, 0x49, 0x52, 0x4F]], ['rw2', [0x49, 0x49, 0x55, 0x00]], ['cr3', U.ascii('ftyp')]
  ];
  // một lượt quét theo byte đầu để nhanh
  var first = {}; sigs.forEach(function (s) { (first[s[1][0]] = first[s[1][0]] || []).push(s); });
  var n = b.length, i = 0, lastEnd = 0;
  while (i < n) {
    var cand = first[b[i]]; if (!cand) { i++; continue; }
    var hit = null;
    for (var k = 0; k < cand.length; k++) { var s = cand[k]; if (U.startsWith(b, s[1], i)) { hit = s; break; } }
    if (!hit) { i++; continue; }
    var t = hit[0], len = 0, est = false, extra = null;
    if (t === 'cr3') { if (i < 4 || i - 4 < lastEnd) { i++; continue; } var csz = U.be32(b, i - 4); if (csz < 16 || csz > 64 || !/^[A-Za-z0-9 ]{4}$/.test(U.str(b, i + 4, 4))) { i++; continue; } i -= 4; var brd = U.str(b, i + 8, 4); t = brd === 'crx ' ? 'cr3' : /^(heic|heix|hevc|mif1|msf1|avif|avis)/.test(brd) ? 'heic' : brd === 'qt  ' ? 'mov' : 'mp4'; }
    if (t === 'jpg' && !KP.dauJpegSach(b, i)) { i++; continue; } // FFD8FF ngẫu nhiên trong dữ liệu khác: không phải ảnh
    if (t === 'jpg') { var r = KP.jpegScan(b, i, Math.min(n, i + 80e6));
      if (r.scans && r.w >= 16 && r.sos) { // phân mảnh: có đầu ảnh JPEG khác nằm đúng ranh giới 512 byte ngay giữa dữ liệu ảnh này -> ảnh này bị file khác chen vào, cắt tại đó
        var endJ = r.eoi ? r.end - 2 : r.lastOk, fr = -1; for (var pj = (Math.floor(r.sos / 512) + 1) * 512; pj + 4 < endJ; pj += 512) { if (b[pj] === 0xFF && b[pj + 1] === 0xD8 && b[pj + 2] === 0xFF && (b[pj + 3] === 0xE0 || b[pj + 3] === 0xE1 || b[pj + 3] === 0xDB || b[pj + 3] === 0xEE)) { var r2 = KP.jpegScan(b, pj, Math.min(n, pj + 80e6)); if (r2.scans && r2.w >= 16) { fr = pj; break; } } }
        if (fr > 0) { len = fr - i; est = true; extra = { cut: true, phanManh: true }; var rb = KP.jpegScan(b, fr, Math.min(n, fr + 80e6)), tg = rb.eoi ? ghepDuoi(b, Math.ceil(rb.end / 512) * 512, n) : null; if (tg) extra.ghep = tg; }
      }
      if (len) { } else if (r.eoi && r.scans && r.w >= 16) len = r.end - i; else if (r.scans && r.w >= 16) { len = r.lastOk - i; est = true; extra = { cut: true }; } }
    else if (t === 'png') { var p = i + 8, ok = false; while (p + 12 <= n) { var l = U.be32(b, p), ty = U.str(b, p + 4, 4); if (!/^[A-Za-z]{4}$/.test(ty) || p + 12 + l > n) break; p += 12 + l; if (ty === 'IEND') { ok = true; break; } } if (U.str(b, i + 12, 4) === 'IHDR') { len = p - i; if (!ok) { est = true; extra = { cut: true }; } } }
    else if (t === 'pdf') { var e = U.indexOf(b, '%%EOF', i + 5), nx = U.indexOf(b, '%PDF-', i + 5), last = -1; if (e >= 0) { var q = e; while (q >= 0 && (nx < 0 || q < nx)) { last = q; q = U.indexOf(b, '%%EOF', q + 5); } } if (last >= 0) len = last + 5 - i; else { len = (nx > 0 ? nx : n) - i; est = true; } if (len < 200) len = 0; }
    else if (t === 'zip') { var ln = U.u16(b, i + 26); var okName = ln > 0 && ln < 300 && U.u16(b, i + 4) <= 100; if (okName) { var ee = U.indexOf(b, [0x50, 0x4B, 5, 6], i); if (ee >= 0 && ee + 22 <= n) { len = ee + 22 + U.u16(b, ee + 20) - i; } else { len = n - i; est = true; extra = { cut: true }; } if (len < 60) len = 0; } }
    else if (t === 'gif') { var w = KP.formats.gif; var gw = (function () { var q = i + 13, fl = b[i + 10]; if (fl & 0x80) q += 3 * (1 << ((fl & 7) + 1)); while (q < n) { var c = b[q]; if (c === 0x3B) return q + 1 - i; if (c === 0x21) { q += 2; while (q < n && b[q]) q += b[q] + 1; q++; } else if (c === 0x2C) { var lf = b[q + 9]; q += 10; if (lf & 0x80) q += 3 * (1 << ((lf & 7) + 1)); q++; while (q < n && b[q]) q += b[q] + 1; q++; } else return 0; } return 0; })(); len = gw; }
    else if (t === 'bmp') { var sz = U.u32(b, i + 2); if (U.u32(b, i + 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(b, i + 14)) >= 0 && sz > 54 && i + sz <= n) len = sz; }
    else if (t === 'webp') { if (U.str(b, i + 8, 4) === 'WEBP') { var rs = U.u32(b, i + 4) + 8; if (i + rs <= n) len = rs; } }
    else if (t === 'dwg') { if (/^AC10\d\d$/.test(U.str(b, i, 6)) && b[i + 6] === 0 && b[i + 7] === 0) { len = 0; est = true; extra = { chuaBietDoDai: true }; } }
    else if (t === 'psd') { var ch = U.be16(b, i + 12), hh = U.be32(b, i + 14), ww = U.be32(b, i + 18), dp = U.be16(b, i + 22); if (ch >= 1 && ch <= 56 && hh > 0 && ww > 0 && hh < 300000 && ww < 300000 && [1, 8, 16, 32].indexOf(dp) >= 0) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'ole') { if (b[i + 28] === 0xFE && b[i + 29] === 0xFF) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'raw') { var sp = tiffSpan(b, i); if (sp) { len = Math.min(sp.len, n - i); extra = { cr2: sp.cr2 }; if (sp.len) { for (var pq = i + 4096; pq + 16 < i + len; pq += 512) { if ((b[pq] === 0x49 && b[pq + 1] === 0x49 && b[pq + 2] === 0x2A && b[pq + 3] === 0) || (b[pq] === 0x4D && b[pq + 1] === 0x4D && b[pq + 2] === 0 && b[pq + 3] === 0x2A)) { var s2 = tiffSpan(b, pq); if (s2 && s2.len) { extra.daBiDe = len - (pq - i); len = pq - i; est = true; extra.cut = true; break; } } } } if (!sp.len) { est = true; extra.chuaBietDoDai = true; } else if (sp.len > n - i) { est = true; extra.cut = true; } } }
    else if (t === 'raf' || t === 'orf' || t === 'rw2') { est = true; len = 0; extra = { chuaBietDoDai: true }; }
    else if (t === 'cr3' || t === 'heic' || t === 'mp4' || t === 'mov') { var bp = i, okb = 0; while (bp + 8 <= n) { var bz = U.be32(b, bp), bt = U.str(b, bp + 4, 4); if (!/^[A-Za-z0-9 ]{4}$/.test(bt)) break; if (bz === 1) { if (bp + 16 > n) break; bz = U.be32(b, bp + 8) * 4294967296 + U.be32(b, bp + 12); } else if (bz === 0) bz = n - bp; if (bz < 8) break; bp += bz; okb++; if (bp >= n) break; } if (okb >= 2) { len = Math.min(bp, n) - i; if (bp > n) { est = true; extra = { cut: true }; } } }
    else if (t === 'skp') { est = true; len = 0; extra = { chuaBietDoDai: true }; }
    if (KP.rawThe && /^(raw|raf|orf|rw2|cr3)$/.test(t)) { var rt = KP.rawThe.soi(b, i, t, len, extra); if (rt) { len = rt.len; est = rt.est; if (extra) for (var ke in extra) if (ke === 'cr2') rt.extra.cr2 = extra.cr2; extra = rt.extra; } }
    if (len > 0 && len >= minKB * 1024 * (t === 'gif' || t === 'bmp' ? 0 : 1) && !(t === 'jpg' && len < 2048 && minKB >= 1)) { add(t, i, len, est, extra); var qua = !(est || t === 'zip') || (extra && extra.nhay); i += qua ? len : 4; lastEnd = i; if (qua) continue; }
    else if (extra && extra.chuaBietDoDai) { add(t, i, 0, true, extra); i += 8; continue; }
    else i++;
  }
  // gán độ dài ước lượng tới offset kế tiếp
  for (var j = 0; j < res.length; j++) if (res[j].chuaBietDoDai) { var nx2 = j + 1 < res.length ? res[j + 1].offset : n; res[j].length = Math.min(nx2 - res[j].offset, 2e9); }
  return res;
};
/* Cắt riêng một kết quả ra bản sao và đặt tên/đuôi theo loại */
KP.carveExtract = function (b, r) {
  var ext = r.duoi || { jpg: 'jpg', png: 'png', pdf: 'pdf', zip: 'zip', gif: 'gif', psd: 'psd', ole: 'ole', skp: 'skp', dwg: 'dwg', bmp: 'bmp', webp: 'webp', raw: r.cr2 ? 'cr2' : 'tif', raf: 'raf', orf: 'orf', rw2: 'rw2', cr3: 'cr3', heic: 'heic', mp4: 'mp4', mov: 'mov' }[r.loai];
  var bytes = U.copy(b.subarray(r.offset, r.offset + r.length)), name = r.ten + '.' + ext;
  if (r.loai === 'jpg' && r.ghep) { var a1 = b.subarray(r.offset, r.offset + r.length), t1 = b.subarray(r.ghep.off, r.ghep.end); bytes = new Uint8Array(a1.length + t1.length); bytes.set(a1, 0); bytes.set(t1, a1.length); name = r.ten + '.ghep-doan.jpg'; }
  if (r.loai === 'zip') { var k = KP.detect(bytes, name); if (k.id === 'docx' || k.id === 'xlsx' || k.id === 'pptx') { name = r.ten + '.' + k.id; r.loai = k.id; } }
  return { name: name, bytes: bytes };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

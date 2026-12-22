(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Cắt tìm file bên trong dữ liệu thô (ảnh ổ đĩa .img/.dd, file hỏng đầu, dump). Chỉ đọc.
   Trả mảng { loai, offset, length, uocLuong, ten }. Với uocLuong=true độ dài là ước lượng (tới chữ ký kế). */
KP.carve = function (b, opt) {
  opt = opt || {}; var res = [], max = opt.max || 5000, minKB = opt.minKB === undefined ? 1 : opt.minKB;
  function add(t, off, len, est, extra) { if (res.length < max) { var r = { loai: t, offset: off, length: len, uocLuong: !!est, ten: 'tim-duoc-' + ('0000' + res.length).slice(-4) + '-' + off.toString(16) }; if (extra) for (var k in extra) r[k] = extra[k]; res.push(r); } }
  var starts = [], sigs = [
    ['jpg', [0xFF, 0xD8, 0xFF]], ['png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]], ['pdf', U.ascii('%PDF-')], ['zip', [0x50, 0x4B, 3, 4]],
    ['gif', U.ascii('GIF89a')], ['gif', U.ascii('GIF87a')], ['psd', U.ascii('8BPS\x00\x01\x00\x00\x00\x00\x00\x00')], ['ole', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]],
    ['skp', [0xFF, 0xFE, 0xFF, 0x0E, 0x53, 0x00, 0x6B, 0x00, 0x65, 0x00]], ['dwg', U.ascii('AC10')], ['bmp', U.ascii('BM')], ['webp', U.ascii('RIFF')]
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
    if (t === 'jpg') { var r = KP.jpegScan(b, i, Math.min(n, i + 80e6)); if (r.eoi && r.scans && r.w >= 16) len = r.end - i; else if (r.scans && r.w >= 16) { len = r.lastOk - i; est = true; extra = { cut: true }; } }
    else if (t === 'png') { var p = i + 8, ok = false; while (p + 12 <= n) { var l = U.be32(b, p), ty = U.str(b, p + 4, 4); if (!/^[A-Za-z]{4}$/.test(ty) || p + 12 + l > n) break; p += 12 + l; if (ty === 'IEND') { ok = true; break; } } if (U.str(b, i + 12, 4) === 'IHDR') { len = p - i; if (!ok) { est = true; extra = { cut: true }; } } }
    else if (t === 'pdf') { var e = U.indexOf(b, '%%EOF', i + 5), nx = U.indexOf(b, '%PDF-', i + 5), last = -1; if (e >= 0) { var q = e; while (q >= 0 && (nx < 0 || q < nx)) { last = q; q = U.indexOf(b, '%%EOF', q + 5); } } if (last >= 0) len = last + 5 - i; else { len = (nx > 0 ? nx : n) - i; est = true; } if (len < 200) len = 0; }
    else if (t === 'zip') { var ln = U.u16(b, i + 26); var okName = ln > 0 && ln < 300 && U.u16(b, i + 4) <= 100; if (okName) { var ee = U.indexOf(b, [0x50, 0x4B, 5, 6], i); if (ee >= 0 && ee + 22 <= n) { len = ee + 22 + U.u16(b, ee + 20) - i; } else { len = n - i; est = true; extra = { cut: true }; } if (len < 60) len = 0; } }
    else if (t === 'gif') { var w = KP.formats.gif; var gw = (function () { var q = i + 13, fl = b[i + 10]; if (fl & 0x80) q += 3 * (1 << ((fl & 7) + 1)); while (q < n) { var c = b[q]; if (c === 0x3B) return q + 1 - i; if (c === 0x21) { q += 2; while (q < n && b[q]) q += b[q] + 1; q++; } else if (c === 0x2C) { var lf = b[q + 9]; q += 10; if (lf & 0x80) q += 3 * (1 << ((lf & 7) + 1)); q++; while (q < n && b[q]) q += b[q] + 1; q++; } else return 0; } return 0; })(); len = gw; }
    else if (t === 'bmp') { var sz = U.u32(b, i + 2); if (U.u32(b, i + 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(b, i + 14)) >= 0 && sz > 54 && i + sz <= n) len = sz; }
    else if (t === 'webp') { if (U.str(b, i + 8, 4) === 'WEBP') { var rs = U.u32(b, i + 4) + 8; if (i + rs <= n) len = rs; } }
    else if (t === 'dwg') { if (/^AC10\d\d$/.test(U.str(b, i, 6)) && b[i + 6] === 0 && b[i + 7] === 0) { len = 0; est = true; extra = { chuaBietDoDai: true }; } }
    else if (t === 'psd') { var ch = U.be16(b, i + 12), hh = U.be32(b, i + 14), ww = U.be32(b, i + 18), dp = U.be16(b, i + 22); if (ch >= 1 && ch <= 56 && hh > 0 && ww > 0 && hh < 300000 && ww < 300000 && [1, 8, 16, 32].indexOf(dp) >= 0) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'ole') { if (b[i + 28] === 0xFE && b[i + 29] === 0xFF) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'skp') { est = true; len = 0; extra = { chuaBietDoDai: true }; }
    if (len > 0 && len >= minKB * 1024 * (t === 'gif' || t === 'bmp' ? 0 : 1) && !(t === 'jpg' && len < 2048 && minKB >= 1)) { add(t, i, len, est, extra); i += (est || t === 'zip' ? 4 : len); lastEnd = i; if (!(est || t === 'zip')) continue; }
    else if (extra && extra.chuaBietDoDai) { add(t, i, 0, true, extra); i += 8; continue; }
    else i++;
  }
  // gán độ dài ước lượng tới offset kế tiếp
  for (var j = 0; j < res.length; j++) if (res[j].chuaBietDoDai) { var nx2 = j + 1 < res.length ? res[j + 1].offset : n; res[j].length = Math.min(nx2 - res[j].offset, 2e9); }
  return res;
};
/* Cắt riêng một kết quả ra bản sao và đặt tên/đuôi theo loại */
KP.carveExtract = function (b, r) {
  var ext = { jpg: 'jpg', png: 'png', pdf: 'pdf', zip: 'zip', gif: 'gif', psd: 'psd', ole: 'ole', skp: 'skp', dwg: 'dwg', bmp: 'bmp', webp: 'webp' }[r.loai];
  var bytes = U.copy(b.subarray(r.offset, r.offset + r.length)), name = r.ten + '.' + ext;
  if (r.loai === 'zip') { var k = KP.detect(bytes, name); if (k.id === 'docx' || k.id === 'xlsx' || k.id === 'pptx') { name = r.ten + '.' + k.id; r.loai = k.id; } }
  return { name: name, bytes: bytes };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

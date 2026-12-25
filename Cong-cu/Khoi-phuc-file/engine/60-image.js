(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ================= JPEG ================= */
function jpegScan(b, st, limit) {
  limit = limit || b.length;
  var p = st + 2, res = { start: st, end: -1, eoi: false, w: 0, h: 0, comps: 0, prog: false, segs: 0, scans: 0, err: null, lastOk: st + 2 };
  if (b[st] !== 0xFF || b[st + 1] !== 0xD8) { res.err = 'không có SOI'; return res; }
  while (p < limit) {
    if (b[p] !== 0xFF) { // rác giữa các đoạn
      var q = p; while (q < limit && b[q] !== 0xFF) q++; if (q >= limit) { res.err = 'dữ liệu rác trong phần đầu'; res.lastOk = p; return res; } p = q; continue;
    }
    while (b[p + 1] === 0xFF && p + 1 < limit) p++;
    var m = b[p + 1];
    if (m === 0xD9) { res.eoi = true; res.end = p + 2; res.lastOk = p + 2; return res; }
    if (m === 0x00 || (m >= 0xD0 && m <= 0xD8) || m === 0x01) { p += 2; continue; }
    if (p + 4 > limit) { res.err = 'bị cắt ở đầu đoạn'; return res; }
    var len = U.be16(b, p + 2);
    if (len < 2 || p + 2 + len > limit) { res.err = 'đoạn 0x' + m.toString(16) + ' dài quá file (cắt cụt hoặc hỏng)'; return res; }
    res.segs++;
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { res.h = U.be16(b, p + 5); res.w = U.be16(b, p + 7); res.comps = b[p + 9]; res.prog = (m === 0xC2 || m === 0xC6 || m === 0xCA || m === 0xCE); res.sof = m; }
    p += 2 + len; res.lastOk = p;
    if (m === 0xDA) { // dữ liệu entropy
      res.scans++; if (!res.sos) res.sos = p;
      while (p < limit) {
        var f = b.indexOf ? -1 : -1; // (Uint8Array.indexOf nhanh hơn vòng lặp)
        f = Uint8Array.prototype.indexOf.call(b.subarray(0, limit), 0xFF, p); if (f < 0) { p = limit; break; }
        var n = b[f + 1]; if (n === undefined) { p = f; break; }
        if (n === 0x00 || (n >= 0xD0 && n <= 0xD7) || n === 0xFF) { p = f + 2; if (n === 0xFF) p = f + 1; continue; }
        p = f; break;
      }
      res.lastOk = p;
      if (p >= limit) { res.err = 'dữ liệu ảnh bị cắt cụt (không thấy EOI)'; return res; }
    }
  }
  res.err = 'file hết trước khi thấy EOI'; return res;
}
KP.jpegScan = jpegScan;
/* Phần đầu JPEG thật đi liền mạch từ FFD8 tới đoạn SOS. Dữ liệu cảm biến RAW là byte gần như ngẫu nhiên nên thỉnh thoảng có FFD8FF giả:
   đo thử trên 40 file NEF giả lập 47 MB thì 7 file bị báo "cắt cụt" oan. */
KP.dauJpegSach = function (b, st) {
  var p = st + 2, coKhung = false;
  for (var i = 0; i < 64 && p + 4 <= b.length; i++) {
    if (b[p] !== 0xFF) return false; var m = b[p + 1];
    if (m === 0xFF) { p++; continue; }
    if (m === 0xDA) return coKhung;
    if (!((m >= 0xE0 && m <= 0xEF) || m === 0xDB || m === 0xC4 || m === 0xC0 || m === 0xC1 || m === 0xC2 || m === 0xDD || m === 0xFE)) return false;
    if (m >= 0xC0 && m <= 0xC2) coKhung = true;
    var len = U.be16(b, p + 2); if (len < 2) return false; p += 2 + len;
  }
  return false;
};
function trimZeros(b, end) { while (end > 2 && b[end - 1] === 0) end--; return end; }
function midZero(b, from, to, min) { var run = 0; for (var i = from; i < to; i++) { if (b[i] === 0) { if (++run >= min) return i - run + 1; } else run = 0; } return -1; }
function analyzeJpeg(b, ctx) {
  var r = jpegScan(b, 0); ctx.jpeg = r; ctx.meta.rong = r.w; ctx.meta.cao = r.h;
  if (r.w) ctx.add('ok', 'jpg-sof', 'Kích thước ảnh ' + r.w + '×' + r.h + ' px' + (r.prog ? ', progressive' : '') + ', ' + r.comps + ' kênh màu'); else ctx.add('loi', 'jpg-sof', 'Không đọc được kích thước ảnh (thiếu đoạn SOF)', 'Phần đầu file hỏng: ảnh không giải mã được.');
  if (r.eoi) {
    ctx.add('ok', 'jpg-eoi', 'Có dấu kết thúc ảnh (EOI)');
    if (r.end < b.length - 2) { var rest = b.length - r.end; if (rest === U.zeroRun(b.subarray(r.end), true) + 0) ctx.add('info', 'jpg-sau', rest + ' byte toàn số 0 sau EOI (vô hại)'); else ctx.add('info', 'jpg-sau', rest + ' byte dữ liệu sau EOI (thường là ảnh thu nhỏ/MPF/dữ liệu máy ảnh, hoặc rác)'); }
    var tz = U.zeroRun(b.subarray(0, r.end - 2), true); if (tz > 64 && r.eoi) ctx.add('loi', 'jpg-0', 'Có ' + tz + ' byte số 0 liền ngay trước EOI', 'Dấu hiệu phần cuối ảnh bị ghi hỏng; ảnh có thể xám/sọc ở phía dưới.');
  } else ctx.add('loi', 'jpg-cut', 'Ảnh bị cắt cụt: ' + (r.err || 'thiếu EOI'), 'Thường hiện nửa trên bình thường, nửa dưới xám/trống. Phần mất không lấy lại được; công cụ thêm EOI để mọi phần mềm mở được phần còn lại.');
  if (r.scans && !(ctx.jpegZero >= 0)) { var zs = midZero(b, r.lastOk - 1 > 0 ? 0 : 0, r.eoi ? r.end - 2 : b.length, 1500); if (zs > 100 && !(r.eoi && zs >= r.end - 2 - 64)) { ctx.jpegZero = zs; ctx.add('canh-bao', 'jpg-0-giua', 'Có ít nhất 1500 byte số 0 liền nhau từ vị trí ' + zs + ' (giữa dữ liệu ảnh)', 'Dấu hiệu vùng ghi hỏng/bị xóa giữa file; ảnh thường bị sọc/xám từ khoảng ' + Math.round(100 * zs / b.length) + '% trở xuống. Ảnh phẳng một màu đôi khi cũng có đoạn 0 hợp lệ. Công cụ tạo bản giữ phần trước vùng này.'); } }
  var sig = U.indexOf(b, [0xFF, 0xD8, 0xFF], 3); if (sig > 0) ctx.meta.nhung = true;
}
function repairJpeg(b, ctx, out) {
  var r = ctx.jpeg || jpegScan(b, 0), bytes, acts = [];
  if (r.eoi && !(U.zeroRun(b.subarray(0, r.end - 2), true) > 64) && !(ctx.jpegZero > 0)) return;
  var end = ctx.jpegZero > 0 ? ctx.jpegZero : r.eoi ? r.end - 2 : Math.min(b.length, Math.max(r.lastOk, 3));
  end = trimZeros(b, end);
  if (r.err && /đoạn/.test(r.err) && !r.scans) { // hỏng ở phần đầu: tìm ảnh nhúng
    var cs = KP.carveJpegs(b, 1); if (cs.length) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.jpg', bytes: cs[0].bytes, mota: 'Ảnh JPEG nhúng lớn nhất (phần đầu file chính hỏng)', tin: 55 }); out.actions = (out.actions || []).concat(['Phần đầu ảnh chính hỏng; lấy ảnh JPEG nhúng (xem trước) lớn nhất.']); out.partial = true; return; }
  }
  bytes = new Uint8Array(end + 2); bytes.set(b.subarray(0, end)); bytes[end] = 0xFF; bytes[end + 1] = 0xD9;
  acts.push('Cắt bỏ phần đuôi hỏng/toàn số 0 và thêm dấu kết thúc EOI (FFD9) trên bản sao; giữ ' + U.fmtSize(end) + ' dữ liệu ảnh tốt.');
  var conf = (r.scans && r.w) ? 60 : r.w ? 15 : 5; out.push({ name: U.stem(ctx.name) + '.khoi-phuc.jpg', bytes: bytes, mota: r.w ? 'JPEG đã đóng đúng cách (phần dưới có thể xám)' : 'JPEG đã đóng dấu kết thúc nhưng phần đầu (bảng/khung ảnh) hỏng nên nhiều khả năng KHÔNG mở được', tin: conf });
  out.actions = (out.actions || []).concat(acts); out.partial = true;
}
/* Tìm tất cả JPEG hợp lệ nhúng trong dữ liệu (RAW, ổ đĩa, PSD…). Trả mảng lớn → nhỏ. */
KP.carveJpegs = function (b, minKB, max) {
  var res = [], p = 0, sig = [0xFF, 0xD8, 0xFF]; max = max || 20;
  while (res.length < max * 5) {
    p = U.indexOf(b, sig, p); if (p < 0) break;
    var r = jpegScan(b, p, Math.min(b.length, p + 60e6));
    if (r.eoi && r.w >= 16 && r.h >= 16 && r.scans && (r.sof === 0xC0 || r.sof === 0xC1 || r.sof === 0xC2) && (r.comps === 1 || r.comps === 3 || r.comps === 4) && r.w * r.h <= 2e8) { /* loại JPEG giả/lossless trong dữ liệu cảm biến RAW: trình duyệt không vẽ được */ var n = r.end - p; if (n >= (minKB || 4) * 1024) res.push({ offset: p, length: n, w: r.w, h: r.h, bytes: U.copy(b.subarray(p, r.end)) }); p = r.end; } else p += 3;
  }
  res.sort(function (a, c) { return c.w * c.h - a.w * a.h; });
  return res.slice(0, max);
};
KP.formats.jpg = { analyze: analyzeJpeg, repair: repairJpeg };

/* ================= PNG ================= */
var PNGSIG = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
function pngChunks(b) {
  var p = 8, list = [], end = false;
  while (p + 8 <= b.length) {
    var len = U.be32(b, p), type = U.str(b, p + 4, 4);
    if (!/^[A-Za-z]{4}$/.test(type) || len > 0x7FFFFFFF) { list.push({ type: '?', off: p, bad: 'tên/độ dài chunk vô lý' }); break; }
    var full = p + 12 + len <= b.length, crcOk = null;
    if (full) crcOk = U.crc32(b, p + 4, p + 8 + len) === U.be32(b, p + 8 + len);
    list.push({ type: type, off: p, len: len, full: full, crcOk: crcOk, dataOff: p + 8 });
    if (!full) break; p += 12 + len; if (type === 'IEND') { end = true; break; }
  }
  return { list: list, iend: end, endPos: p };
}
function pngRowBytes(w, ct, depth) { var ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct]; return Math.ceil(w * ch * depth / 8); }
function analyzePng(b, ctx) {
  var c = pngChunks(b), L = c.list; ctx.png = c;
  var ih = L.filter(function (x) { return x.type === 'IHDR'; })[0];
  if (!ih || !ih.full) { ctx.add('loi', 'png-ihdr', 'Thiếu/hỏng chunk IHDR (thông số ảnh)'); return; }
  var w = U.be32(b, ih.dataOff), h = U.be32(b, ih.dataOff + 4), depth = b[ih.dataOff + 8], ct = b[ih.dataOff + 9], inter = b[ih.dataOff + 12];
  ctx.png.w = w; ctx.png.h = h; ctx.png.depth = depth; ctx.png.ct = ct; ctx.png.inter = inter;
  if (!w || !h || w > 100000 || h > 100000 || [0, 2, 3, 4, 6].indexOf(ct) < 0) ctx.add('loi', 'png-ihdr', 'IHDR có số vô lý (' + w + '×' + h + ', kiểu màu ' + ct + ')'); else ctx.add('ok', 'png-ihdr', 'Kích thước ảnh ' + w + '×' + h + ', ' + depth + ' bit' + (inter ? ', xen kẽ (Adam7)' : ''));
  var badCrc = L.filter(function (x) { return x.crcOk === false; });
  if (badCrc.length) ctx.add('loi', 'png-crc', badCrc.length + ' chunk sai CRC: ' + badCrc.slice(0, 5).map(function (x) { return x.type; }).join(', '), 'Dữ liệu chunk bị đổi bit hoặc bị ghi đè. Chunk IDAT sai CRC thì ảnh có sọc/vỡ từ chỗ đó trở xuống.');
  var bad = L.filter(function (x) { return x.bad; }); if (bad.length) ctx.add('loi', 'png-chunk', 'Cấu trúc chunk bị phá ở vị trí ' + bad[0].off, bad[0].bad);
  var cut = L.filter(function (x) { return x.full === false; }); if (cut.length) ctx.add('loi', 'png-cut', 'Chunk ' + cut[0].type + ' bị cắt cụt (file thiếu ' + (cut[0].off + 12 + cut[0].len - b.length) + ' byte)');
  if (!c.iend) ctx.add('loi', 'png-iend', 'Thiếu chunk kết thúc IEND', 'File bị cắt/ghi dở.'); else ctx.add('ok', 'png-iend', 'Có chunk IEND');
  var idat = L.filter(function (x) { return x.type === 'IDAT'; });
  if (!idat.length) { ctx.add('loi', 'png-idat', 'Không có dữ liệu ảnh (IDAT)'); return; }
  var parts = []; idat.forEach(function (x) { var e = Math.min(b.length, x.dataOff + x.len); parts.push(b.subarray(x.dataOff, e)); });
  var z = U.concat(parts), r = KP.inflateZlib(z, 0); ctx.png.inflate = r; ctx.png.z = z;
  if (!inter && ct in { 0: 1, 2: 1, 3: 1, 4: 1, 6: 1 }) {
    var rb = pngRowBytes(w, ct, depth) + 1, rows = Math.floor(r.out.length / rb); for (var ry = 0; ry < rows; ry++) if (r.out[ry * rb] > 4) { rows = ry; ctx.png.filtBad = true; break; } ctx.png.rows = rows; ctx.png.rb = rb;
    if (r.complete && rows >= h) ctx.add('ok', 'png-pix', 'Dữ liệu điểm ảnh giải nén đủ ' + h + ' hàng');
    else ctx.add('loi', 'png-pix', 'Dữ liệu điểm ảnh chỉ đủ ' + rows + '/' + h + ' hàng (' + Math.round(rows * 100 / h) + '%)', (r.error ? 'Lỗi giải nén: ' + r.error + '. ' : '') + (ctx.png.filtBad ? 'Gặp hàng có bộ lọc sai (dữ liệu bị đổi byte) nên dừng ở đó. ' : '') + 'Phần dưới ảnh mất; công cụ cắt ảnh còn ' + rows + ' hàng đầy đủ.');
  } else if (!r.complete) ctx.add('loi', 'png-pix', 'Luồng điểm ảnh bị cắt/hỏng (' + r.error + ')');
}
function pngChunk(type, data) { var o = new Uint8Array(12 + data.length); U.wbe32(o, 0, data.length); o.set(U.ascii(type), 4); o.set(data, 8); U.wbe32(o, 8 + data.length, U.crc32(o, 4, 8 + data.length)); return o; }
KP.png = {
  chunk: pngChunk,
  /* Tạo PNG từ điểm ảnh thô: channels 1/3/4 (8 bit); rows = Uint8Array w*h*channels */
  encode: function (w, h, channels, px) {
    var ct = { 1: 0, 3: 2, 4: 6 }[channels], rb = w * channels, raw = new Uint8Array(h * (rb + 1));
    for (var y = 0; y < h; y++) { raw[y * (rb + 1)] = 0; raw.set(px.subarray(y * rb, (y + 1) * rb), y * (rb + 1) + 1); }
    var ih = new Uint8Array(13); U.wbe32(ih, 0, w); U.wbe32(ih, 4, h); ih[8] = 8; ih[9] = ct;
    return U.concat([new Uint8Array(PNGSIG), pngChunk('IHDR', ih), pngChunk('IDAT', KP.zlibStore(raw)), pngChunk('IEND', new Uint8Array(0))]);
  }
};
function repairPng(b, ctx, out) {
  var c = ctx.png; if (!c) return; var L = c.list, acts = [], parts = [new Uint8Array(PNGSIG)];
  var needs = ctx.findings.some(function (f) { return f.nivel === 'loi'; }); if (!needs) return;
  var ih = L.filter(function (x) { return x.type === 'IHDR' && x.full; })[0]; if (!ih) return;
  var fixedCrc = 0, keepIdat = [], other = [], idatSeen = false, dropped = 0;
  var ihdr = U.copy(b.subarray(ih.dataOff, ih.dataOff + 13)), h = c.h, newH = h;
  var truncated = c.inflate && (!c.inflate.complete || (c.rows !== undefined && c.rows < h));
  L.forEach(function (x) {
    if (!x.full || x.bad) return;
    if (x.type === 'IHDR' || x.type === 'IEND') return;
    if (x.type === 'IDAT') { idatSeen = true; return; }
    if (x.crcOk === false) { fixedCrc++; }
    if (idatSeen && x.type !== 'IEND') { dropped++; return; }
    other.push(pngChunk(x.type, b.subarray(x.dataOff, x.dataOff + x.len)));
  });
  var z = c.z; var r = c.inflate;
  if (truncated && c.rows !== undefined && !c.inter) {
    newH = Math.max(1, Math.min(c.rows, h)); var rawKeep = r.out.subarray(0, newH * c.rb);
    z = KP.zlibStore(rawKeep); U.wbe32(ihdr, 4, newH);
    acts.push('Giữ ' + newH + '/' + h + ' hàng điểm ảnh đọc được, ghi lại dữ liệu nén hợp lệ và hạ chiều cao ảnh xuống ' + newH + ' px (phần dưới mất).');
  } else if (c.z && c.inflate && c.inflate.complete) acts.push('Luồng điểm ảnh còn nguyên.');
  else if (c.z) acts.push('Giữ nguyên luồng điểm ảnh (ảnh xen kẽ, không cắt được theo hàng); trình xem sẽ hiện phần giải được.');
  if (fixedCrc) acts.push('Tính lại CRC cho ' + fixedCrc + ' chunk phụ.');
  parts.push(pngChunk('IHDR', ihdr)); other.forEach(function (o) { parts.push(o); }); parts.push(pngChunk('IDAT', z)); parts.push(pngChunk('IEND', new Uint8Array(0)));
  var idatBad = L.filter(function (x) { return x.type === 'IDAT' && x.crcOk === false; }).length; if (idatBad) acts.push('Dữ liệu IDAT sai CRC: đã giải nén thử bất chấp CRC, ảnh có thể sọc từ chỗ đổi bit.');
  if (!c.iend) acts.push('Thêm chunk IEND kết thúc.');
  out.push({ name: U.stem(ctx.name) + '.khoi-phuc.png', bytes: U.concat(parts), mota: truncated ? 'PNG cắt còn ' + newH + '/' + h + ' hàng' : 'PNG đã dựng lại chunk', tin: Math.min(truncated ? Math.round(30 + 50 * newH / h) : 85, idatBad ? 50 : 100) });
  out.actions = (out.actions || []).concat(acts); out.partial = truncated;
}
KP.formats.png = { analyze: analyzePng, repair: repairPng };

/* ================= GIF ================= */
function lzwDecode(min, data, max) { // trả {px, ok}: ok=true nếu gặp mã kết thúc đúng và đủ điểm ảnh
  var clear = 1 << min, eoi = clear + 1, size = min + 1, next = eoi + 1, bits = 0, cur = 0, pos = 0, prev = -1;
  var pre = new Int32Array(4096), suf = new Uint8Array(4096), len = new Uint16Array(4096); for (var i = 0; i < clear; i++) { suf[i] = i; len[i] = 1; pre[i] = -1; }
  var out = new Uint8Array(max), op = 0, stack = new Uint8Array(4097), ok = false;
  while (op < max) {
    while (bits < size && pos < data.length) { cur |= data[pos++] << bits; bits += 8; }
    if (bits < size) break; var code = cur & ((1 << size) - 1); cur >>>= size; bits -= size;
    if (code === clear) { size = min + 1; next = eoi + 1; prev = -1; continue; }
    if (code === eoi) { ok = true; break; }
    var c = code, sp = 0, first;
    if (prev === -1) { if (code >= clear) break; out[op++] = code; prev = code; continue; }
    if (code > next || (code === next && next >= 4096)) break;
    if (code === next) { c = prev; } while (c >= clear) { stack[sp++] = suf[c]; c = pre[c]; } first = c; stack[sp++] = c;
    if (code === next) { /* KwKwK */ var tmp = stack.subarray(0, sp).slice(); for (var q = sp - 1; q >= 0; q--) { if (op < max) out[op++] = tmp[q]; } if (op < max) out[op++] = first; }
    else for (var q2 = sp - 1; q2 >= 0; q2--) { if (op < max) out[op++] = stack[q2]; }
    if (next < 4096) { pre[next] = prev; suf[next] = first; next++; if (next === (1 << size) && size < 12) size++; }
    prev = code;
  }
  return { px: out, n: op, ok: ok || op >= max };
}
function lzwStored(min, px) { // mã hóa LZW "không nén": chèn mã xóa đều đặn để độ rộng mã không tăng
  var clear = 1 << min, eoi = clear + 1, size = min + 1, acc = 0, bits = 0, o = [], cnt = 0;
  function put(c) { acc |= c << bits; bits += size; while (bits >= 8) { o.push(acc & 255); acc >>>= 8; bits -= 8; } }
  put(clear);
  for (var i = 0; i < px.length; i++) { put(px[i]); if (++cnt >= clear - 2) { put(clear); cnt = 0; } }
  put(eoi); if (bits > 0) o.push(acc & 255);
  var r = [min]; for (var k = 0; k < o.length; k += 255) { var seg = o.slice(k, k + 255); r.push(seg.length); for (var j = 0; j < seg.length; j++) r.push(seg[j]); } r.push(0);
  return new Uint8Array(r);
}
function gifWalk(b) {
  var p = 13, n = b.length, res = { w: U.u16(b, 6), h: U.u16(b, 8), frames: 0, trailer: false, lastOk: 13, cut: false };
  if (n < 13) { res.cut = true; return res; }
  var flags = b[10]; if (flags & 0x80) p += 3 * (1 << ((flags & 7) + 1)); if (p > n) { res.cut = true; return res; } res.lastOk = p;
  while (p < n) {
    var t = b[p];
    if (t === 0x3B) { res.trailer = true; res.lastOk = p + 1; return res; }
    if (t === 0x21) { p += 2; while (p < n && b[p]) p += b[p] + 1; if (p >= n) { res.cut = true; return res; } p++; res.lastOk = p; continue; }
    if (t === 0x2C) {
      if (p + 10 > n) { res.cut = true; return res; }
      var p0 = p, iw = U.u16(b, p0 + 5), ih = U.u16(b, p0 + 7), lf = b[p0 + 9]; p += 10; if (lf & 0x80) p += 3 * (1 << ((lf & 7) + 1)); var minPos = p; p++; // LZW min
      var good = p, dstart = p; while (p < n && b[p]) { if (p + b[p] + 1 > n) { res.cut = true; res.partialFrame = good; return res; } p += b[p] + 1; good = p; }
      if (p >= n) { res.cut = true; res.partialFrame = good; return res; }
      var dparts = [], q = dstart; while (b[q]) { dparts.push(b.subarray(q + 1, q + 1 + b[q])); q += b[q] + 1; }
      (res.fr = res.fr || []).push({ min: b[minPos], iw: iw, ih: ih, p0: p0, minPos: minPos, dataEnd: p + 1, data: U.concat(dparts) });
      p++; res.frames++; res.lastOk = p; continue;
    }
    res.err = 'khối lạ 0x' + t.toString(16) + ' tại ' + p; return res;
  }
  res.cut = true; return res;
}
KP.formats.gif = {
  analyze: function (b, ctx) {
    var r = gifWalk(b); ctx.gif = r;
    ctx.add('ok', 'gif-kt', 'Kích thước ' + r.w + '×' + r.h + ', ' + r.frames + ' khung hình đầy đủ');
    (r.fr || []).forEach(function (f, i) { if (f.min < 2 || f.min > 8) { f.lzwBad = true; return; } var d = lzwDecode(f.min, f.data, f.iw * f.ih); f.dec = d; if (!d.ok || d.n < f.iw * f.ih) { f.lzwBad = true; r.lzwBad = (r.lzwBad || 0) + 1; ctx.add('loi', 'gif-lzw', 'Khung hình ' + (i + 1) + ': dữ liệu nén LZW hỏng/ngắn (giải được ' + d.n + '/' + (f.iw * f.ih) + ' điểm ảnh)', 'Công cụ ghi lại khung này bằng dữ liệu hợp lệ, phần mất tô chỉ số màu 0.'); } });
    if (r.err) ctx.add('loi', 'gif-khoi', r.err); if (r.cut) ctx.add('loi', 'gif-cut', 'GIF bị cắt cụt giữa dữ liệu ảnh', 'Phần cuối mất; còn ' + r.frames + ' khung nguyên vẹn' + (r.partialFrame ? ' + 1 khung dở' : '') + '.');
    else if (!r.trailer && !r.err) ctx.add('loi', 'gif-trailer', 'Thiếu dấu kết thúc 0x3B');
    else if (r.trailer) ctx.add('ok', 'gif-trailer', 'Có dấu kết thúc');
  },
  repair: function (b, ctx, out) {
    var r = ctx.gif; if (!r) return;
    if (r.lzwBad && !r.cut) { // dựng lại khung hỏng bằng LZW hợp lệ
      var parts = [], at = 0, nfix = 0; r.fr.forEach(function (f) { parts.push(b.subarray(at, f.minPos)); at = f.dataEnd; if (f.lzwBad && f.dec && f.min >= 2 && f.min <= 8) { var px = f.dec.px; parts.push(lzwStored(f.min, px)); nfix++; } else parts.push(b.subarray(f.minPos, f.dataEnd)); });
      if (!r.err) parts.push(b.subarray(at)); var o2 = U.concat(parts); if (o2[o2.length - 1] !== 0x3B) o2 = U.concat([o2, new Uint8Array([0x3B])]);
      out.push({ name: U.stem(ctx.name) + '.khoi-phuc.gif', bytes: o2, mota: 'GIF dựng lại ' + nfix + ' khung hình có dữ liệu nén hỏng (phần mất tô màu chỉ số 0)', tin: 60 });
      out.actions = (out.actions || []).concat(['Giải mã LZW từng khung, ghi lại ' + nfix + ' khung bằng dữ liệu hợp lệ; điểm ảnh mất tô chỉ số màu 0.']); out.partial = true; return;
    }
    if (r.trailer && !r.err) return;
    var end = r.partialFrame || r.lastOk, bytes = new Uint8Array(end + (r.partialFrame ? 2 : 1)); bytes.set(b.subarray(0, end));
    if (r.partialFrame) { bytes[end] = 0; bytes[end + 1] = 0x3B; } else bytes[end] = 0x3B;
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.gif', bytes: bytes, mota: 'GIF cắt đúng chỗ và thêm dấu kết thúc', tin: r.frames ? 80 : 40 });
    out.actions = (out.actions || []).concat(['Cắt tại khối hợp lệ cuối cùng và thêm dấu kết thúc 0x3B' + (r.partialFrame ? ' (kèm khung dở)' : '') + '.']); out.partial = true;
  }
};

/* ================= BMP ================= */
KP.formats.bmp = {
  analyze: function (b, ctx) {
    if (b.length < 54) { ctx.add('loi', 'bmp-ngan', 'File BMP ngắn hơn phần đầu (54 byte)'); return; }
    var off = U.u32(b, 10), dib = U.u32(b, 14), w = U.u32(b, 18) | 0, h = U.u32(b, 22) | 0, bpp = U.u16(b, 28), comp = U.u32(b, 30);
    var ah = Math.abs(h), stride = Math.floor((w * bpp + 31) / 32) * 4, exp = off + stride * ah; ctx.bmp = { off: off, w: w, h: h, bpp: bpp, stride: stride, comp: comp };
    if (!w || !ah || w > 60000 || ah > 60000 || [1, 4, 8, 16, 24, 32].indexOf(bpp) < 0) { ctx.add('loi', 'bmp-hdr', 'Thông số BMP vô lý (' + w + '×' + h + ', ' + bpp + ' bit)'); return; }
    ctx.add('ok', 'bmp-hdr', w + '×' + ah + ' px, ' + bpp + ' bit' + (comp ? ', nén kiểu ' + comp : ''));
    var fs = U.u32(b, 2); if (fs !== b.length) ctx.add('canh-bao', 'bmp-size', 'Kích thước khai trong header (' + fs + ') khác thực tế (' + b.length + ')');
    if (!comp && b.length > exp) { ctx.bmp.thua = b.length - exp; if (fs !== b.length) ctx.add('canh-bao', 'bmp-thua', 'Dư ' + (b.length - exp) + ' byte so với kích thước ảnh', 'Nếu file gốc không có dữ liệu thừa, có thể đã bị chèn byte giữa ảnh: các hàng phía sau sẽ lệch/xiên màu. Công cụ không định vị được chỗ chèn.'); }
    if (!comp && b.length < exp) ctx.add('loi', 'bmp-cut', 'Thiếu dữ liệu điểm ảnh: còn ' + Math.floor((b.length - off) / stride) + '/' + ah + ' hàng', 'File bị cắt. BMP lưu từ dưới lên nên phần còn lại là phần dưới của ảnh.');
  },
  repair: function (b, ctx, out) {
    var m = ctx.bmp; if (!m || m.comp) return; var rows = Math.floor((b.length - m.off) / m.stride), ah = Math.abs(m.h);
    if (rows >= ah && U.u32(b, 2) === b.length) return;
    var keep = Math.min(rows, ah); if (keep < 1) return; var bytes = U.copy(b.subarray(0, m.off + keep * m.stride)); U.w32(bytes, 2, bytes.length);
    if (keep < ah) U.w32(bytes, 22, m.h < 0 ? (-keep) >>> 0 : keep);
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.bmp', bytes: bytes, mota: keep < ah ? 'BMP còn ' + keep + '/' + ah + ' hàng' : 'BMP sửa kích thước header', tin: keep < ah ? Math.round(30 + 60 * keep / ah) : (m.thua > 0 ? 45 : 90) });
    out.actions = (out.actions || []).concat(['Sửa header BMP khớp dữ liệu còn lại' + (keep < ah ? ' (giữ ' + keep + '/' + ah + ' hàng, hạ chiều cao)' : '') + '.']); out.partial = keep < ah;
  }
};

/* ================= WebP / HEIC (kiểm cơ bản) ================= */
KP.formats.webp = {
  analyze: function (b, ctx) {
    var wz = midZero(b, 30, Math.max(30, b.length - 64), 1500); if (wz > 0) ctx.add('canh-bao', 'webp-0-giua', 'Có ít nhất 1500 byte liền toàn số 0 giữa dữ liệu ảnh (từ byte ' + wz + ')', 'WebP không có mã kiểm lỗi từng khối: vùng số 0 làm ảnh sai màu/xám ở phần tương ứng. Công cụ không dựng lại được; dùng bản gốc/ảnh sao lưu.');
    var sz = U.u32(b, 4) + 8; if (sz === b.length) ctx.add('ok', 'webp-size', 'Kích thước RIFF khớp'); else ctx.add('loi', 'webp-size', 'Kích thước RIFF khai ' + sz + ' ≠ thực tế ' + b.length, sz > b.length ? 'File bị cắt cụt.' : 'Có dữ liệu thừa phía sau.');
  },
  repair: function (b, ctx, out) {
    var sz = U.u32(b, 4) + 8; if (sz === b.length) return; var c = U.copy(sz > b.length ? b : b.subarray(0, sz)); U.w32(c, 4, c.length - 8);
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.webp', bytes: c, mota: sz > b.length ? 'WebP đã sửa kích thước RIFF nhưng dữ liệu ảnh bị cắt: phần lớn trình xem sẽ KHÔNG mở được (WebP cắt cụt không dựng lại được ảnh)' : 'WebP đã sửa kích thước RIFF', tin: sz > b.length ? 10 : 90 }); out.actions = (out.actions || []).concat(['Sửa kích thước RIFF cho khớp file.']); out.partial = sz > b.length;
  }
};
KP.formats.heic = {
  analyze: function (b, ctx) {
    var p = 0, n = 0, bad = false; while (p + 8 <= b.length && n < 50) { var s = U.be32(b, p); if (s === 1) s = U.be32(b, p + 12); if (s === 0) { p = b.length; break; } if (s < 8) { bad = true; break; } p += s; n++; }
    if (p > b.length) ctx.add('loi', 'heic-cut', 'File HEIC/AVIF bị cắt cụt (khối cuối khai báo dài hơn thực tế ' + U.fmtSize(p - b.length) + ')', 'Ảnh HEIC thường lưu dữ liệu ảnh ở khối "mdat" cuối file; cắt cụt thường mất ảnh. Không vá được; tìm bản gốc (iCloud, máy ảnh, thùng rác).');
    else if (bad) ctx.add('loi', 'heic-box', 'Cấu trúc khối bị phá'); else ctx.add('ok', 'heic-box', 'Cấu trúc khối HEIF khớp độ dài file');
  }
};
KP.formats.mp4 = {
  analyze: function (b, ctx) {
    var p = 0, n = 0, bad = false, seen = {}, order = []; while (p + 8 <= b.length && n < 200) { var s = U.be32(b, p), t = U.str(b, p + 4, 4); if (!/^[A-Za-z0-9 ]{4}$/.test(t)) { bad = true; break; } if (s === 1) { if (p + 16 > b.length) break; s = U.be32(b, p + 8) * 4294967296 + U.be32(b, p + 12); } else if (s === 0) s = b.length - p; if (s < 8) { bad = true; break; } seen[t] = (seen[t] || 0) + 1; order.push(t); p += s; n++; if (p >= b.length) break; }
    ctx.meta.mp4Hop = order.slice(0, 8).join(',');
    if (bad) ctx.add('loi', 'mp4-box', 'Cấu trúc khối bị phá sau ' + n + ' khối (tên khối không hợp lệ hoặc độ dài sai)', 'Đầu file có thể còn nguyên nhưng giữa/cuối file bị ghi đè.');
    if (p > b.length) ctx.add('loi', 'mp4-cut', 'Video bị cắt cụt: khối cuối khai báo dài hơn file thực tế ' + U.fmtSize(p - b.length), 'Video quay xong mới ghi chỉ mục (moov) ở cuối; mất đuôi nghĩa là mất chỉ mục và không phát được. Công cụ không dựng lại được chỉ mục; thử untrunc (cần một video lành quay cùng máy/cùng cài đặt) hoặc phần mềm cứu video.');
    if (!seen.moov) ctx.add('loi', 'mp4-moov', 'Không có khối "moov" (chỉ mục video)', 'Không có moov thì trình phát không biết cách đọc dữ liệu: video không phát được dù dữ liệu còn. Cần file video lành cùng máy để dựng lại (untrunc).'); else ctx.add('ok', 'mp4-moov', 'Có chỉ mục video (moov)');
    if (!seen.mdat) ctx.add('loi', 'mp4-mdat', 'Không có khối dữ liệu hình/tiếng (mdat)'); else ctx.add('ok', 'mp4-mdat', 'Có khối dữ liệu hình/tiếng (mdat)');
    if (!bad && p === b.length) ctx.add('ok', 'mp4-dai', 'Độ dài các khối khớp độ dài file');
    var mz = midZero(b, 64, Math.max(64, b.length - 64), 1500); if (mz > 0) ctx.add('canh-bao', 'mp4-0-giua', 'Có ít nhất 1500 byte liền toàn số 0 giữa dữ liệu video (từ byte ' + mz + ')', 'Vùng ghi hỏng/bị xóa: video thường giật hình/vỡ khối đoạn đó, đôi khi vẫn phát được.');
    ctx.add('info', 'mp4-note', 'Công cụ kiểm cấu trúc, không giải mã hình/tiếng.');
  }
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

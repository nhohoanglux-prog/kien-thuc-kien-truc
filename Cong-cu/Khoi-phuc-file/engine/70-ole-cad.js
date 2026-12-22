(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== OLE / CFB (DOC, XLS, PPT cũ, Revit RVT/RFA…) ===== */
var ENDC = 0xFFFFFFFE, FREE = 0xFFFFFFFF;
function cfbOpen(b) {
  if (b.length < 512 || !U.startsWith(b, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])) return null;
  var ss = 1 << U.u16(b, 30), ms = 1 << U.u16(b, 32), nfat = U.u32(b, 44), dir0 = U.u32(b, 48), cutoff = U.u32(b, 56), mf0 = U.u32(b, 60), nmf = U.u32(b, 64), dif0 = U.u32(b, 68), ndif = U.u32(b, 72);
  if (ss !== 512 && ss !== 4096) return null;
  var nsect = Math.floor((b.length - 512) / ss), difat = [], i;
  ndif = Math.min(ndif, Math.ceil(nsect / (ss / 4)) + 2); // header hỏng: không cho vòng DIFAT chạy vô hạn
  for (i = 0; i < 109; i++) { var v = U.u32(b, 76 + 4 * i); if (v !== FREE) difat.push(v); }
  var d = dif0, g = 0; while (d !== ENDC && d !== FREE && g++ < ndif + 2) { var o = (d + 1) * ss; if (o + ss > b.length) break; for (i = 0; i < ss / 4 - 1; i++) { var vv = U.u32(b, o + 4 * i); if (vv !== FREE) difat.push(vv); } d = U.u32(b, o + ss - 4); }
  var fat = [], badFat = 0;
  difat.forEach(function (s) { var o = (s + 1) * ss; if (o + ss > b.length) { badFat++; return; } for (var k = 0; k < ss / 4; k++) fat.push(U.u32(b, o + 4 * k)); });
  var cf = { b: b, ss: ss, ms: ms, fat: fat, nsect: nsect, cutoff: cutoff, badFat: badFat, nfat: nfat, entries: [], errs: [] };
  function chain(start) { var out = [], s = start, n = 0; while (s !== ENDC && s !== FREE && n++ < fat.length + 5) { if (s >= fat.length) { out.broken = true; break; } out.push(s); s = fat[s]; } if (s !== ENDC && !out.broken && n >= fat.length) out.broken = true; return out; }
  cf.chain = chain;
  function readSectors(list, size) { var parts = [], got = 0; for (var k = 0; k < list.length; k++) { var o = (list[k] + 1) * ss; if (o >= b.length) { parts.__cut = true; break; } var e = Math.min(b.length, o + ss); parts.push(b.subarray(o, e)); got += e - o; if (e - o < ss) { parts.__cut = true; break; } } var all = U.concat(parts); all.cut = parts.__cut; return size !== undefined ? all.subarray(0, Math.min(size, all.length)) : all; }
  cf.readSectors = readSectors;
  // thư mục
  var dch = chain(dir0); if (dch.broken) cf.errs.push('chuỗi sector thư mục bị đứt');
  var dd = readSectors(dch);
  for (var p = 0; p + 128 <= dd.length; p += 128) {
    var nl = U.u16(dd, p + 64), type = dd[p + 66]; if (!type) continue;
    cf.entries.push({ id: p / 128, name: U.utf16le(dd, p, Math.max(0, nl - 2)), type: type, start: U.u32(dd, p + 116), size: U.u32(dd, p + 120) });
  }
  var rootE = cf.entries.filter(function (e) { return e.type === 5; })[0]; cf.root = rootE;
  var mfat = []; if (mf0 !== ENDC && mf0 !== FREE) { var mc = chain(mf0), md = readSectors(mc); for (i = 0; i + 4 <= md.length; i += 4) mfat.push(U.u32(md, i)); }
  var mini = rootE ? readSectors(chain(rootE.start), rootE.size) : new Uint8Array(0);
  cf.read = function (e) {
    if (e.size < cutoff && e.type === 2) { var out = [], s = e.start, n = 0; while (s !== ENDC && s !== FREE && n++ < 100000) { var o = s * ms; if (s >= mfat.length && !mfat.length) break; if (o + ms > mini.length) { out.cut = true; break; } out.push(mini.subarray(o, o + ms)); s = mfat[s]; } var a = U.concat(out); a.cut = out.cut || a.length < e.size; return a.subarray(0, Math.min(e.size, a.length)); }
    var ch = chain(e.start), data = readSectors(ch, e.size); data.cut = ch.broken || data.length < e.size || data.cut; return data;
  };
  cf.find = function (name) { return cf.entries.filter(function (e) { return e.name === name; })[0]; };
  return cf;
}
KP.cfbOpen = cfbOpen;
KP.oleKind = function (b, name, r) {
  var cf = cfbOpen(b), ext = U.extOf(name); if (!cf) return r('ole', 'OLE không đọc được cấu trúc', false);
  var names = cf.entries.map(function (e) { return e.name; });
  if (names.indexOf('BasicFileInfo') >= 0 && (names.indexOf('Formats') >= 0 || names.indexOf('Global') >= 0 || names.indexOf('Contents') >= 0 || names.indexOf('PartAtom') >= 0 || names.indexOf('RevitPreview4.0') >= 0)) return r('rvt', 'Revit');
  if (names.indexOf('EncryptedPackage') >= 0) { var d = r('ole', 'Office OOXML có MẬT KHẨU (EncryptedPackage), không phải hỏng'); d.mahoaOffice = true; return d; }
  var o = r('ole'); if (names.indexOf('WordDocument') >= 0) { o.hint = 'doc'; o.chiTiet = 'Word cũ (.doc)'; } else if (names.indexOf('Workbook') >= 0 || names.indexOf('Book') >= 0) { o.hint = 'xls'; o.chiTiet = 'Excel cũ (.xls)'; } else if (names.indexOf('PowerPoint Document') >= 0) { o.hint = 'ppt'; o.chiTiet = 'PowerPoint cũ (.ppt)'; }
  return o;
};
function revitInfo(txt) {
  var m = {}, r; if ((r = /Format:\s*(\d{4})/.exec(txt))) m.nam = r[1]; if ((r = /Build:\s*([\d.()\w\- ]+?)(?:\s{2,}|$|\n)/.exec(txt))) m.build = r[1].trim();
  if ((r = /Last Save Path:\s*([^\n\r]+)/i.exec(txt)) || (r = /Central Model Path:\s*([^\n\r]+)/i.exec(txt))) m.duong = r[1].trim();
  m.worksharing = /Worksharing:\s*([^\n\r]+)/.exec(txt) ? /Worksharing:\s*([^\n\r]+)/.exec(txt)[1].trim() : '';
  if (/Autodesk Revit (\d{4})/.test(txt)) m.nam = m.nam || /Autodesk Revit (\d{4})/.exec(txt)[1];
  return m;
}
function analyzeOle(b, ctx) {
  var cf = cfbOpen(b); ctx.cfb = cf;
  if (!cf) { ctx.add('loi', 'ole-hdr', 'Phần đầu OLE (header) hỏng, không đọc được cấu trúc', 'Với DOC/XLS/PPT/RVT, nếu 512 byte đầu hỏng thì thường không cứu được cấu trúc; thử bản sao lưu.'); return; }
  var maxUsed = -1; for (var fi = 0; fi < cf.fat.length; fi++) if (cf.fat[fi] !== FREE) maxUsed = fi;
  if (maxUsed >= cf.nsect) ctx.add('loi', 'ole-cut', 'File OLE bị cắt cụt: bảng FAT tham chiếu tới sector #' + maxUsed + ' nhưng file chỉ có ' + cf.nsect + ' sector (thiếu khoảng ' + U.fmtSize((maxUsed + 1 - cf.nsect) * cf.ss) + ')', 'Với Revit/Office cũ, thư mục và bảng FAT hay nằm cuối file nên cắt cụt thường làm mất toàn bộ cấu trúc.');
  if (!cf.entries.length || !cf.root) ctx.add('loi', 'ole-dir', 'Mất thư mục OLE (danh sách luồng bên trong)', 'Không còn biết file có những phần nào; phần mềm gốc không mở được. Cách cứu: bản sao lưu/backup, hoặc cứu dữ liệu chuyên sâu (carving luồng).');
  if (ctx.det.mahoaOffice) { ctx.add('info', 'ole-matkhau', 'File Office đặt MẬT KHẨU (EncryptedPackage)', 'Không phải lỗi hỏng. Cần mật khẩu để mở; công cụ không bẻ khóa.'); ctx.meta.matKhau = true; }
  var bad = [], total = cf.entries.filter(function (e) { return e.type === 2; }), cut = 0;
  total.forEach(function (e) { var d = cf.read(e); if (d.cut) { bad.push(e.name); } });
  if (cf.errs.length) cf.errs.forEach(function (x) { ctx.add('loi', 'ole-cau-truc', x); });
  if (cf.badFat) ctx.add('loi', 'ole-fat', cf.badFat + ' sector bảng FAT nằm ngoài file', 'File bị cắt cụt.');
  if (bad.length) ctx.add('loi', 'ole-stream', bad.length + '/' + total.length + ' luồng dữ liệu bị cắt/đứt: ' + bad.slice(0, 6).join(', '), 'File OLE thiếu phần cuối thì phần mềm thường báo "file hỏng". Có thể trích các luồng còn đọc được.');
  else if (total.length) ctx.add('ok', 'ole-stream', 'Cả ' + total.length + ' luồng OLE đọc đủ độ dài');
  ctx.meta.oleBad = bad.length;
  if (ctx.det.id === 'rvt') {
    var bi = cf.find('BasicFileInfo'); if (bi) {
      var t = bi.size ? cf.read(bi) : new Uint8Array(0), txt = U.utf16le(t, 0, t.length).replace(/\u0000/g, ' '); if (!/Format|Build|Worksharing/.test(txt)) txt = U.latin1(t);
      var inf = revitInfo(txt); ctx.meta.revit = inf;
      ctx.add('info', 'rvt-ver', 'Lưu bằng Revit ' + (inf.nam || '?') + (inf.build ? ', build ' + inf.build : '') + (inf.worksharing ? ', Worksharing: ' + inf.worksharing : ''), 'Phải mở bằng Revit CÙNG HOẶC MỚI HƠN ' + (inf.nam || 'bản này') + '. Revit bản cũ hơn báo lỗi "không mở được" dù file không hỏng.' + (inf.duong ? ' Đường dẫn lúc lưu: ' + inf.duong : ''));
    } else ctx.add('loi', 'rvt-info', 'Thiếu luồng BasicFileInfo (thông tin phiên bản Revit)', 'Revit không mở được file thiếu mục này.');
    ['Global', 'Latest', 'Formats'].forEach(function (n) { if (!cf.find(n) && !cf.find('Contents')) ctx.meta.rvtThieu = (ctx.meta.rvtThieu || []).concat(n); });
    var pv = cf.find('RevitPreview4.0'); ctx.meta.coPreview = !!pv;
    if (/\.\d{4}\.(rvt|rfa)$/i.test(ctx.name) || /backup/i.test(ctx.name)) ctx.add('info', 'rvt-bak', 'Tên có dạng file sao lưu/tự lưu của Revit (đổi tên bỏ phần .0001 để mở)');
  }
}
function repairOle(b, ctx, out) {
  var cf = ctx.cfb; if (!cf) return; var acts = [];
  if (ctx.det.id === 'rvt') {
    var pv = cf.find('RevitPreview4.0'), bi = cf.find('BasicFileInfo');
    if (pv) { var d = cf.read(pv), p = U.indexOf(d, [0x89, 0x50, 0x4E, 0x47], 0); if (p >= 0) { var e = U.indexOf(d, 'IEND', p); var png = d.subarray(p, e >= 0 ? e + 8 : d.length); out.push({ name: U.stem(ctx.name) + '.xem-truoc.png', bytes: U.copy(png), mota: 'Ảnh xem trước nhúng trong Revit (chứng minh file còn dữ liệu, không phải bản dựng lại)', tin: 70 }); acts.push('Trích ảnh xem trước (RevitPreview4.0) ra PNG.'); } }
    if (bi) { var t = cf.read(bi); var tx = U.utf16le(t, 0, t.length).replace(/\u0000/g, ' '); out.push({ name: U.stem(ctx.name) + '.thong-tin-revit.txt', bytes: U.utf8(tx), mota: 'Thông tin phiên bản/đường dẫn trích từ BasicFileInfo', tin: 90 }); acts.push('Trích BasicFileInfo (phiên bản Revit, đường dẫn).'); }
    out.actions = (out.actions || []).concat(acts); out.partial = true; out.khongVaDuoc = 'Revit không thể dựng lại offline: dùng thư mục backup, Audit/Detach, hoặc bản trung tâm.'; return;
  }
  var usable = cf.entries.filter(function (e) { return e.type === 2; }).map(function (e) { var d = cf.read(e); return { name: 'luong-' + e.id + '-' + e.name.replace(/[^\w.\-]+/g, '_') + '.bin', raw: d, cut: d.cut, usize: d.length, method: 0, crc: U.crc32(d) }; }).filter(function (x) { return x.raw.length; });
  if (!usable.length) return;
  var z = KP.zip.writeZip(usable.map(function (x) { return { name: x.name, method: 0, raw: x.raw, usize: x.usize, crc: x.crc }; }));
  out.push({ name: U.stem(ctx.name) + '.luong-con-doc-duoc.zip', bytes: z, mota: 'Gói các luồng OLE còn đọc được (dùng cho chuyên viên/cứu dữ liệu sâu)', tin: 25 });
  out.actions = (out.actions || []).concat(['Trích ' + usable.length + ' luồng OLE đọc được vào một gói ZIP (không dựng lại được tài liệu hoàn chỉnh).']); out.partial = true;
}
KP.formats.ole = { analyze: analyzeOle, repair: repairOle };
KP.formats.rvt = KP.formats.ole;

/* ===== Dùng chung cho DWG / 3DM / SKP: chuỗi đọc được, ảnh nhúng ===== */
function dibToBmp(dib) {
  if (dib.length < 40) return null; var hs = U.u32(dib, 0); if (hs < 12 || hs > 256) return null;
  var bpp = U.u16(dib, 14), nc = U.u32(dib, 32) || (bpp > 0 && bpp <= 8 ? 1 << bpp : 0), hdr = new Uint8Array(14); hdr[0] = 0x42; hdr[1] = 0x4D; U.w32(hdr, 2, dib.length + 14); U.w32(hdr, 10, 14 + hs + nc * 4);
  return U.concat([hdr, dib]);
}
function okChar(lo, hi) { return (hi === 0 && ((lo >= 0x20 && lo < 0x7F) || lo >= 0xC0)) || (hi === 1 && lo < 0xB8) || (hi === 2 && lo < 0x50) || (hi === 0x1E); }
/* các đoạn UTF-16LE đọc được (cả hai độ lệch chẵn/lẻ) */
function wideRuns(b, from, to, minLen, max) {
  var res = [], i = from, n = Math.min(to, b.length - 1);
  while (i < n && res.length < max) {
    if (b[i] !== 0 || b[i + 1] === 0) { if (okChar(b[i], b[i + 1]) && (i + 3 < n) && okChar(b[i + 2], b[i + 3]) && !(b[i + 1] === 0 && b[i] === 0)) { var j = i, s = ''; while (j + 1 < n && okChar(b[j], b[j + 1])) { s += String.fromCharCode(b[j] | (b[j + 1] << 8)); j += 2; } if (s.length >= minLen) { res.push({ o: i, s: s }); i = j; continue; } } }
    i++;
  }
  return res;
}
function asciiRuns(b, from, to, minLen, max) {
  var res = [], i = from, n = Math.min(to, b.length);
  while (i < n && res.length < max) {
    var c = b[i];
    if ((c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A)) {
      var j = i, ok = 0; while (j < n && b[j] >= 0x20 && b[j] < 0x7F) { var d = b[j]; if ((d >= 0x30 && d <= 0x39) || (d >= 0x41 && d <= 0x5A) || (d >= 0x61 && d <= 0x7A) || d === 0x20 || d === 0x5F || d === 0x2D || d === 0x2E || d === 0x2F || d === 0x5C || d === 0x3A) ok++; j++; }
      var len = j - i; if (len >= minLen && ok >= len * 0.9) res.push({ o: i, s: String.fromCharCode.apply(null, b.subarray(i, j)) });
      i = j + 1; continue;
    }
    i++;
  }
  return res;
}
var EXTREF = /\.(dwg|dxf|dwt|dwf|shx|ttf|otf|pat|lin|ctb|stb|pc3|pmp|jpe?g|png|tiff?|bmp|gif|pdf|3dm|skp|rvt|ifc|las|rcp|xlsx?|docx?)\b/i;
function readableStrings(b, opt) {
  var seen = {}, w = [], a = [], ref = [];
  wideRuns(b, opt.from || 0, opt.to || b.length, 4, 4000).forEach(function (r) { var s = r.s.replace(/\s+$/, ''); if (s.length < 4 || seen[s]) return; if (!/[A-Za-z\u00C0-\u1EFF]{3}/.test(s)) return; seen[s] = 1; w.push(s); if (EXTREF.test(s)) ref.push(s); });
  asciiRuns(b, opt.from || 0, opt.to || b.length, opt.minAscii || 8, 4000).forEach(function (r) { var s = r.s; if (seen[s]) return; if (!/[A-Za-z]{4}/.test(s)) return; seen[s] = 1; a.push(s); if (EXTREF.test(s)) ref.push(s); });
  return { wide: w, ascii: a, ref: ref };
}
function stringsText(title, st) {
  var L = [title, 'Các chuỗi dưới đây đọc thẳng từ byte của file (không phải danh sách đối tượng chính thức); có thể lẫn chuỗi hệ thống.', ''];
  if (st.ref.length) { L.push('== Tham chiếu tới file ngoài (xref, ảnh, font, bảng nét…) =='); st.ref.slice(0, 200).forEach(function (s) { L.push(s); }); L.push(''); }
  L.push('== Chuỗi UTF-16 (' + st.wide.length + ') =='); st.wide.slice(0, 1500).forEach(function (s) { L.push(s); });
  L.push(''); L.push('== Chuỗi ASCII (' + st.ascii.length + ') =='); st.ascii.slice(0, 1500).forEach(function (s) { L.push(s); });
  return U.utf8(L.join('\r\n') + '\r\n');
}
function jpegScan(b, p) {
  if (b[p + 3] < 0xC0 || b[p + 3] === 0xFF) return null;
  var q = p + 2, w = 0, h = 0, n = b.length;
  while (q + 4 <= n) {
    if (b[q] !== 0xFF) return { end: q, complete: false, w: w, h: h };
    while (q < n && b[q] === 0xFF) q++; var m = b[q]; q++;
    if (m === 0xD9) return { end: q, complete: true, w: w, h: h };
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD7) || m === 0) continue;
    if (q + 2 > n) return { end: n, complete: false, w: w, h: h };
    var len = U.be16(b, q); if (len < 2) return null;
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC && q + 7 <= n) { h = U.be16(b, q + 3); w = U.be16(b, q + 5); }
    q += len;
    if (m === 0xDA) { // dữ liệu nén: tới dấu hiệu kế tiếp
      while (q + 1 < n) { if (b[q] === 0xFF && b[q + 1] !== 0 && !(b[q + 1] >= 0xD0 && b[q + 1] <= 0xD7) && b[q + 1] !== 0xFF) break; q++; }
      if (q + 1 >= n) return { end: n, complete: false, w: w, h: h };
    }
  }
  return { end: n, complete: false, w: w, h: h };
}
function pngScan(b, p) {
  if (U.be32(b, p + 8) !== 13 || U.str(b, p + 12, 4) !== 'IHDR') return null;
  var q = p + 8, w = U.be32(b, p + 16), h = U.be32(b, p + 20), n = b.length;
  for (var k = 0; k < 100000; k++) {
    if (q + 12 > n) return { end: Math.min(n, q), complete: false, w: w, h: h };
    var len = U.be32(b, q), t = U.str(b, q + 4, 4); if (!/^[A-Za-z]{4}$/.test(t)) return { end: q, complete: false, w: w, h: h };
    if (q + 12 + len > n) return { end: n, complete: false, w: w, h: h };
    q += 12 + len; if (t === 'IEND') return { end: q, complete: true, w: w, h: h };
  }
  return { end: q, complete: false, w: w, h: h };
}
/* cắt ảnh JPEG/PNG nhúng (carve): trả [{kind, off, end, complete, w, h}] */
function carveImages(b, max) {
  var res = [], i = 0, n = b.length - 12;
  while (i < n && res.length < max) {
    var c = b[i];
    if (c === 0xFF && b[i + 1] === 0xD8 && b[i + 2] === 0xFF) { var r = jpegScan(b, i); if (r && r.end - i >= 600 && (r.complete || r.end - i > 4000)) { res.push({ kind: 'jpg', off: i, end: r.end, complete: r.complete, w: r.w, h: r.h }); i = r.end; continue; } }
    else if (c === 0x89 && b[i + 1] === 0x50 && b[i + 2] === 0x4E && b[i + 3] === 0x47 && b[i + 4] === 0x0D) { var r2 = pngScan(b, i); if (r2 && r2.end - i >= 100) { res.push({ kind: 'png', off: i, end: r2.end, complete: r2.complete, w: r2.w, h: r2.h }); i = r2.end; continue; } }
    i++;
  }
  return res;
}
/* ===== DWG ===== */
var DWGV = { AC1001: 'R2.0', AC1002: 'R2.5', AC1003: 'R2.6', AC1004: 'R9', AC1006: 'R10', AC1009: 'R11/R12', AC1012: 'R13', AC1014: 'R14', AC1015: 'AutoCAD 2000–2002', AC1018: 'AutoCAD 2004–2006', AC1021: 'AutoCAD 2007–2009', AC1024: 'AutoCAD 2010–2012', AC1027: 'AutoCAD 2013–2017', AC1032: 'AutoCAD 2018 trở lên' };
KP.dwgVersion = function (c) { return DWGV[c] ? DWGV[c] + ' (' + c + ')' : 'phiên bản ' + c; };
var DWG_SENT = [0x1F, 0x25, 0x6D, 0x07, 0xD4, 0x36, 0x28, 0x28, 0x9D, 0x57, 0xCA, 0x3F, 0x9D, 0x44, 0x10, 0x2B];
/* tìm đúng đầu ảnh xem trước quanh con trỏ khai báo (vài bản ghi lệch 16 byte tùy bản AutoCAD) */
function dwgFindImg(b, pos, code) {
  for (var d = 0; d <= 64; d = d > 0 ? -d : 1 - d) { var q = pos + d; if (q < 0 || q + 40 > b.length) continue; if (code === 6 ? U.startsWith(b, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], q) : (U.u32(b, q) === 40 && U.u16(b, q + 12) === 1)) return q; }
  return -1;
}
function dwgPreview(b) {
  var ver = U.str(b, 0, 6); if (ver < 'AC1012' || b.length < 40) return null;
  var cu = ver < 'AC1015'; // R13/R14: cùng con trỏ 0x0D (ODA spec), ảnh là tùy chọn nên thiếu mốc thì im lặng
  var seek = U.u32(b, 13); if (!seek) return null;
  var r = { seek: seek, ent: {}, bad: [] };
  if (seek + 21 > b.length) { if (cu) return null; r.beyond = true; return r; }
  if (!U.startsWith(b, DWG_SENT, seek)) { if (cu) return null; r.noSent = true; return r; }
  var cnt = b[seek + 20]; if (cnt > 10) { r.noSent = true; return r; }
  for (var i = 0; i < cnt; i++) {
    var o = seek + 21 + i * 9; if (o + 9 > b.length) { r.beyond = true; break; }
    var code = b[o], pos = U.u32(b, o + 1), len = U.u32(b, o + 5);
    if (!len) continue; if (code !== 6 && code !== 2) { if (pos + len <= b.length) r.ent[code] = { pos: pos, len: len }; continue; }
    var fp = dwgFindImg(b, pos, code); if (fp < 0 || fp + len > b.length + 16) { r.bad.push(code); continue; } r.ent[code] = { pos: fp, len: Math.min(len, b.length - fp), shift: fp - pos };
  }
  return r;
}
function dwgDecryptHdr(b) {
  if (b.length < 0x80 + 0x6C) return null; var out = new Uint8Array(0x6C), seed = 1;
  for (var i = 0; i < 0x6C; i++) { seed = (Math.imul(seed, 0x343FD) + 0x269EC3) >>> 0; out[i] = b[0x80 + i] ^ ((seed >>> 16) & 0xFF); }
  return U.str(out, 0, 11) === 'AcFssFcAJMB' ? out : null;
}
KP.dwgDecryptHdr = dwgDecryptHdr;
KP.formats.dwg = {
  analyze: function (b, ctx) {
    var ver = U.str(b, 0, 6); ctx.meta.dwgVer = ver;
    ctx.add('ok', 'dwg-ver', 'Phiên bản ' + (DWGV[ver] || ver));
    if (!DWGV[ver]) ctx.add('canh-bao', 'dwg-ver-la', 'Mã phiên bản ' + ver + ' lạ (mới hơn công cụ biết?)');
    if (b.length < 4096) ctx.add('loi', 'dwg-ngan', 'File DWG chỉ ' + b.length + ' byte: quá nhỏ cho một bản vẽ, nhiều khả năng bị cắt/ghi dở');
    var tz = U.zeroRun(b, true); if (tz > 512) ctx.add('loi', 'dwg-0', 'Đuôi file có ' + U.fmtSize(tz) + ' toàn số 0', 'DWG ghi dở thường để lại đuôi số 0. AutoCAD sẽ báo lỗi khi mở; thử RECOVER, hoặc tên.bak / .sv$.');
    if (/^AC10(12|14|15)$/.test(ver) && b.length > 0x19) { var nrec = U.u32(b, 0x15), mx = 0; if (nrec > 0 && nrec <= 16 && b.length >= 0x19 + nrec * 9) { for (var ri = 0; ri < nrec; ri++) { var ro = 0x19 + ri * 9, end = U.u32(b, ro + 1) + U.u32(b, ro + 5); if (end > mx) mx = end; } if (mx > b.length) ctx.add('loi', 'dwg-cut', 'Bảng vị trí các phần (section locator) báo file phải dài ít nhất ' + U.fmtSize(mx) + ' nhưng file chỉ ' + U.fmtSize(b.length) + ': mất ' + U.fmtSize(mx - b.length) + ' ở cuối', 'File bị cắt/ghi dở. Thử RECOVER trong AutoCAD, tìm .bak/.sv$ hoặc bản sao lưu.'); else ctx.add('ok', 'dwg-dai', 'Độ dài file khớp bảng vị trí các phần (bản AC1015 trở xuống)'); } }
    if (/^AC10(18|24|27|32)$/.test(ver)) {
      var h = dwgDecryptHdr(b);
      if (h) {
        var lastAddr = U.u32(h, 44) + U.u32(h, 48) * 4294967296, need = lastAddr + 0x100;
        ctx.meta.dwgLast = lastAddr;
        if (lastAddr > 0 && lastAddr < 4e12 && b.length < need) ctx.add('canh-bao', 'dwg-cut', 'Tiêu đề (đã giải mã) khai báo trang dữ liệu cuối kết thúc tại ' + U.fmtSize(need) + ' nhưng file chỉ ' + U.fmtSize(b.length) + ': nhiều khả năng mất ' + U.fmtSize(need - b.length) + ' ở cuối', 'Suy ra từ cấu trúc công khai của DWG 2004+ (OpenDesign), chưa đối chiếu với file thật nên chỉ là cảnh báo. Thử RECOVER/.bak.');
        else if (lastAddr > 0 && lastAddr < 4e12) ctx.add('ok', 'dwg-dai', 'Độ dài file không thấp hơn độ dài tiêu đề DWG 2004+ khai báo');
      } else ctx.add('info', 'dwg-hdr', 'Không giải mã được tiêu đề mã hóa của DWG 2004+ (không thấy chuỗi "AcFssFcAJMB")', 'Có thể phần đầu file (0x80–0xEC) đã bị ghi đè: AutoCAD sẽ không mở được; RECOVER có thể cứu bằng bản sao tiêu đề thứ hai.');
    }
    var pv = dwgPreview(b); ctx.dwgPv = pv;
    if (pv && (pv.ent[2] || pv.ent[6])) ctx.add('ok', 'dwg-pv', 'Còn ảnh xem trước nhúng trong file (đầu file đọc được)');
    else if (pv && pv.beyond) ctx.add('loi', 'dwg-pv-cut', 'Con trỏ ảnh xem trước (0x' + pv.seek.toString(16) + ') nằm ngoài file', 'File bị cắt ngắn hơn cả vùng ảnh xem trước, hoặc con trỏ ở đầu file bị ghi đè.');
    else if (pv && pv.noSent) ctx.add('canh-bao', 'dwg-pv', 'Con trỏ ảnh xem trước không trỏ tới đúng mốc nhận dạng', 'Vùng ảnh xem trước bị lệch/ghi đè.');
    else if (pv && pv.bad.length) ctx.add('canh-bao', 'dwg-pv', 'Ảnh xem trước bị cắt (mã ' + pv.bad.join(',') + ')'); else if (ver >= 'AC1015') ctx.add('info', 'dwg-pv', 'Không đọc được ảnh xem trước nhúng');
    var st = readableStrings(b, ver <= 'AC1015' ? { minAscii: 5 } : {}); ctx.dwgStr = st; // đời cũ lưu chữ ANSI không nén: tên layer ngắn vẫn đọc được ctx.meta.dwgChuoi = st.wide.length + st.ascii.length;
    if (st.wide.length + st.ascii.length) ctx.add('info', 'dwg-chuoi', 'Đọc thẳng được ' + st.wide.length + ' chuỗi UTF-16 và ' + st.ascii.length + ' chuỗi ASCII (tên lớp, chữ, tham chiếu…)' + (st.ref.length ? '; ' + st.ref.length + ' tham chiếu file ngoài (xref/ảnh/font): ' + st.ref.slice(0, 3).join(', ') : ''), ver >= 'AC1018' ? 'DWG 2004+ nén phần thân nên chuỗi thấy được rất ít; không đại diện cho toàn bộ bản vẽ.' : 'Danh sách đầy đủ nằm trong file .chuoi-doc-duoc.txt khi bấm sửa.');
    if (ver >= 'AC1018') ctx.add('info', 'dwg-kt', 'DWG 2004+ mã hóa/nén phần thân; công cụ không kiểm được từng đối tượng bên trong. Chỉ AutoCAD (RECOVER/AUDIT) hoặc ODA/RealDWG xác nhận được toàn vẹn.');
    if (ctx.findings.some(function (f) { return f.nivel === 'loi' || f.nivel === 'canh-bao'; })) ctx.add('info', 'dwg-cuu', 'Cách cứu DWG trong AutoCAD (làm theo thứ tự)', '1) Gõ RECOVER (hoặc RECOVERALL nếu có xref) rồi chọn file; 2) nếu mở được thì chạy AUDIT, chọn Yes để sửa; 3) tìm tên.bak (đổi đuôi thành .dwg), tên.sv$ và file tự lưu (biến SAVEFILEPATH, thường %TEMP%), chỉ để ý file sv$ mới nhất; 4) sau sự cố, bảng Drawing Recovery Manager (lệnh DRAWINGRECOVERY) liệt kê bản tự lưu; 5) Windows: Previous Versions / lịch sử phiên bản đám mây; 6) thử DWG TrueView hoặc phần mềm CAD khác rồi xuất lại. Công cụ này KHÔNG ghi lại DWG vì không kiểm được bên trong.');
    ctx.meta.chiDoc = true;
  },
  repair: function (b, ctx, out) {
    var pv = ctx.dwgPv, acts = [], e;
    if (pv && pv.ent) {
      if ((e = pv.ent[6])) { var d = b.subarray(e.pos, e.pos + e.len); if (U.startsWith(d, [0x89, 0x50, 0x4E, 0x47])) { out.push({ name: U.stem(ctx.name) + '.xem-truoc.png', bytes: U.copy(d), mota: 'Ảnh xem trước nhúng trong DWG', tin: 60 }); acts.push('Trích ảnh xem trước PNG của DWG.'); } }
      if (!out.length && (e = pv.ent[2])) { var bmp = dibToBmp(b.subarray(e.pos, e.pos + e.len)); if (bmp) { out.push({ name: U.stem(ctx.name) + '.xem-truoc.bmp', bytes: bmp, mota: 'Ảnh xem trước nhúng trong DWG', tin: 60 }); acts.push('Trích ảnh xem trước BMP của DWG (thêm tiêu đề BMP).'); } }
    }
    var st = ctx.dwgStr; if (st && st.wide.length + st.ascii.length >= 3) { out.push({ name: U.stem(ctx.name) + '.chuoi-doc-duoc.txt', bytes: stringsText('Chuỗi đọc được trong ' + ctx.name, st), mota: 'Tên lớp/chữ/tham chiếu ngoài đọc thẳng từ byte của DWG (tham khảo)', tin: 20 }); acts.push('Liệt kê chuỗi đọc được (' + (st.wide.length + st.ascii.length) + ') ra file văn bản.'); }
    if (out.length) { out.actions = (out.actions || []).concat(acts).concat(['Không ghi lại DWG: định dạng đóng, không kiểm được bên trong. Dùng RECOVER/.bak/.sv$ (xem phần chẩn đoán).']); out.partial = true; }
  }
};

/* ===== Rhino 3DM (openNURBS): đọc bảng chunk; ghi lại CHỈ khi chuỗi chunk đầu file còn nguyên ===== */
var R3NAME = { 0x10000014: 'properties', 0x10000015: 'settings', 0x10000016: 'bitmap', 0x10000025: 'texture-mapping', 0x10000010: 'material', 0x10000023: 'linetype', 0x10000011: 'layer', 0x10000012: 'light', 0x10000013: 'object', 0x10000018: 'group', 0x10000019: 'font', 0x10000020: 'dimstyle', 0x10000022: 'hatch-pattern', 0x10000021: 'instance-def', 0x10000026: 'user-bảng', 0x10000017: 'history' };
var R3TYPE = { 1: 'point', 2: 'point-cloud', 4: 'curve', 8: 'surface', 16: 'brep', 32: 'mesh', 64: 'layer', 128: 'material', 256: 'light', 512: 'annotation', 1024: 'userdata', 2048: 'instance-def', 4096: 'instance-ref', 8192: 'texture-map', 16384: 'hatch', 32768: 'morph', 65536: 'subd', 131072: 'brep-region', 262144: 'extrusion', 524288: 'clipplane' };
function r3Ver(b) { var s = U.str(b, 24, 8).trim(); return /^\d+$/.test(s) ? parseInt(s, 10) : null; }
function r3Chunk(b, o, L, lim) {
  if (o + 4 + L > lim) return { bad: 'cut-hdr', off: o };
  var tc = U.u32(b, o), sh = (tc & 0x80000000) !== 0, v;
  if (L === 8) { var hi = U.u32(b, o + 8); if (hi >= 0x40000000) return { bad: 'len', off: o, tc: tc }; v = U.u32(b, o + 4) + hi * 4294967296; if (sh && hi) { v = U.u32(b, o + 4); } } else v = sh ? (U.u32(b, o + 4) | 0) : U.u32(b, o + 4);
  var c = { tc: tc, off: o, short: sh, val: v, hdr: 4 + L }; if (sh) { c.end = o + 4 + L; c.dOff = c.end; c.dLen = 0; } else { c.dOff = o + 4 + L; c.dLen = v; c.end = c.dOff + v; if (c.end > lim) c.cut = true; }
  return c;
}
function r3TopOK(tc) { return tc === 1 || tc === 0x7FFF || tc === 0x7FFE || (tc & 0xFFFF0000) === 0x10000000 || (tc & 0xFF000000) === 0x40000000 && false; }
function r3Kids(b, c, L) {
  var o = c.dOff, lim = Math.min(c.end, b.length), kids = [], stop = null;
  while (o + 4 + L <= lim) {
    var k = r3Chunk(b, o, L, lim); if (k.bad) { stop = { off: o, why: k.bad }; break; }
    if (k.cut) { stop = { off: o, why: 'cut', k: k }; break; }
    if (k.tc === 0xFFFFFFFF) { kids.push(k); o = k.end; c.hasEnd = true; break; }
    if (k.tc === 0 || k.dLen < 0) { stop = { off: o, why: 'tc', k: k }; break; }
    kids.push(k); o = k.end;
  }
  if (!stop && !c.hasEnd && lim - o >= 4 + L) stop = { off: o, why: 'tail' };
  return { kids: kids, stop: stop, end: o };
}
function r3Wstr(b, s, e) { // chuỗi wstring (u32 độ dài gồm NUL + UTF-16) đầu tiên hợp lệ trong [s,e)
  for (var i = s; i + 8 <= e; i++) { var n = U.u32(b, i); if (n < 2 || n > 200 || i + 4 + n * 2 > e) continue; if (b[i + 4 + (n - 1) * 2] !== 0 || b[i + 5 + (n - 1) * 2] !== 0) continue; var ok = true, str = ''; for (var k = 0; k < n - 1; k++) { var ch = U.u16(b, i + 4 + k * 2); if (ch < 0x20 || (ch >= 0xD800 && ch < 0xE000) || ch === 0xFFFF) { ok = false; break; } str += String.fromCharCode(ch); } if (ok) return str; }
  return null;
}
function r3Crc(b, k) { var d = b.subarray(k.dOff, k.dOff + k.dLen); return d.length >= 4 && U.u32(d, d.length - 4) === crc32z(d.subarray(0, d.length - 4)); }
function crc32z(d) { return U.crc32(d) >>> 0; }
function r3Parse(b) {
  var ver = r3Ver(b), R = { ver: ver, ok: false, chunks: [], L: ver !== null && ver >= 50 ? 8 : 4, eof: null, cut: null, bad: null, tables: [] };
  if (ver === null || !(ver <= 6 || (ver >= 50 && ver % 10 === 0 && ver <= 200))) return R;
  var o = 32, L = R.L;
  while (o < b.length) {
    var c = r3Chunk(b, o, L, b.length);
    if (c.bad === 'cut-hdr') { R.cut = { off: o, why: 'hdr' }; break; }
    if (c.bad || !r3TopOK(c.tc)) { R.bad = { off: o, why: c.bad || 'typecode', tc: c.tc }; break; }
    if (c.cut) { R.cut = { off: o, why: 'chunk', c: c }; R.last = c; break; }
    R.chunks.push(c); o = c.end; if (c.tc === 0x7FFF) { R.eof = c; break; }
  }
  R.ok = R.chunks.length > 0 && R.chunks[0].tc === 1; R.endOff = o;
  return R;
}
function r3Info(b, R) {
  var L = R.L, info = { layers: [], objs: 0, types: {}, bad: 0, names: [], preview: null, tables: [] };
  function doTable(c) {
    var nm = R3NAME[c.tc] || ('0x' + c.tc.toString(16)); info.tables.push(nm + (c.cut ? ' (cụt)' : ''));
    var kk = r3Kids(b, c, L);
    kk.kids.forEach(function (k) {
      if (c.tc === 0x10000011 && k.tc === 0x20008050) { var s = r3Wstr(b, k.dOff, Math.min(k.end, b.length)); if (s !== null) info.layers.push(s); }
      else if (c.tc === 0x10000013 && k.tc === 0x20008070) {
        info.objs++; var kk2 = r3Kids(b, k, L), badc = false;
        kk2.kids.forEach(function (q) { if (q.tc === 0x82000071) info.types[R3TYPE[q.val] || ('loại ' + q.val)] = (info.types[R3TYPE[q.val] || ('loại ' + q.val)] || 0) + 1; else if (q.tc === 0x02008072) { if (!r3Crc(b, q)) badc = true; var s2 = r3Wstr(b, q.dOff, q.dOff + q.dLen); if (s2 && info.names.length < 40) info.names.push(s2); } else if (q.tc === 0x00027FFA) { var g = r3Kids(b, q, L); g.kids.forEach(function (z) { if (z.tc === 0x0002FFFB && !r3Crc(b, z)) badc = true; }); } });
        if (badc) info.bad++;
      } else if (c.tc === 0x10000014 && (k.tc === 0x20008023 || k.tc === 0x20008025)) info.preview = info.preview || k;
    });
    return kk;
  }
  R.chunks.forEach(function (c) { if ((c.tc & 0xFFFF0000) === 0x10000000) doTable(c); });
  if (R.last && R.cut && (R.last.tc & 0xFFFF0000) === 0x10000000) { var kk = doTable({ tc: R.last.tc, dOff: R.last.dOff, end: b.length, off: R.last.off, cut: true }); info.cutKids = kk; }
  return info;
}
function r3Preview(b, k) { // ảnh xem trước: DIB, PNG hoặc zlib(DIB)
  var d = b.subarray(k.dOff, k.dOff + k.dLen), p = U.indexOf(d, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0);
  if (p >= 0) { var r = pngScan(d, p); if (r && r.complete) return { ext: 'png', bytes: U.copy(d.subarray(p, r.end)), w: r.w, h: r.h }; }
  if (d.length > 44 && U.u32(d, 0) === 40) { var bm = dibToBmp(d); if (bm) return { ext: 'bmp', bytes: bm, w: U.u32(d, 4), h: U.u32(d, 8) }; }
  for (var i = 0; i + 2 < Math.min(d.length, 128); i++) if (d[i] === 0x78 && (d[i + 1] === 0x9C || d[i + 1] === 0xDA || d[i + 1] === 0x01 || d[i + 1] === 0x5E) && KP.inflateZlib) {
    var z = KP.inflateZlib(d, i); if (z && z.complete && z.out.length > 44) { var dd = z.out; if (U.u32(dd, 0) === 40) { var bm2 = dibToBmp(dd); if (bm2) return { ext: 'bmp', bytes: bm2, w: U.u32(dd, 4), h: U.u32(dd, 8) }; } var pp = U.indexOf(dd, [0x89, 0x50, 0x4E, 0x47], 0); if (pp >= 0) { var rr = pngScan(dd, pp); if (rr && rr.complete) return { ext: 'png', bytes: U.copy(dd.subarray(pp, rr.end)), w: rr.w, h: rr.h }; } }
  }
  return null;
}
function r3Rebuild(b, R, info) {
  var L = R.L, parts = [b.subarray(0, 32)], total = 32, kept = 0, notes = [], lostObj = 0, droppedBad = 0;
  function put(x) { parts.push(x); total += x.length; }
  function u32b(v) { var a = new Uint8Array(4); U.w32(a, 0, v); return a; }
  function lenb(v) { var a = new Uint8Array(L); U.w32(a, 0, v >>> 0); if (L === 8) U.w32(a, 4, Math.floor(v / 4294967296)); return a; }
  function endTab() { return U.concat([u32b(0xFFFFFFFF), lenb(0)]); }
  function tableFrom(c, lim, cut) { // dựng lại bảng từ các chunk con nguyên vẹn
    var kk = r3Kids(b, { dOff: c.dOff, end: lim }, L), keep = [], n = 0;
    kk.kids.forEach(function (k) {
      if (k.tc === 0xFFFFFFFF) return;
      if (c.tc === 0x10000013 && k.tc === 0x20008070) { var bad = false, kids2 = r3Kids(b, k, L); kids2.kids.forEach(function (q) { if (q.tc === 0x02008072 && !r3Crc(b, q)) bad = true; if (q.tc === 0x00027FFA) { r3Kids(b, q, L).kids.forEach(function (z) { if (z.tc === 0x0002FFFB && !r3Crc(b, z)) bad = true; }); } }); if (bad || kids2.stop) { droppedBad++; return; } n++; }
      keep.push(b.subarray(k.off, k.end));
    });
    var body = U.concat(keep.concat([endTab()]));
    if (c.tc === 0x10000013) kept = n;
    return U.concat([u32b(c.tc), lenb(body.length), body]);
  }
  var lastEnd = 32;
  R.chunks.forEach(function (c) { if (c.tc === 0x7FFF) return; if (c.tc === 0x10000013) { var b0 = droppedBad; put(tableFrom(c, c.end, false)); if (droppedBad > b0) notes.push('Dựng lại bảng đối tượng: bỏ ' + (droppedBad - b0) + ' bản ghi hỏng (CRC sai/đứt).'); lastEnd = c.end; return; } put(b.subarray(c.off, c.end)); lastEnd = c.end; });
  var have = {}; R.chunks.forEach(function (c) { have[c.tc] = 1; });
  if (R.cut && R.last && (R.last.tc & 0xFFFF0000) === 0x10000000) { if (R.last.tc === 0x10000017) notes.push('Bảng lịch sử (history) bị cụt: bỏ cả bảng.'); else { put(tableFrom(R.last, b.length, true)); have[R.last.tc] = 1; notes.push('Bảng "' + (R3NAME[R.last.tc] || R.last.tc.toString(16)) + '" bị cụt: giữ các bản ghi nguyên vẹn, đóng bảng bằng ENDOFTABLE.'); } }
  // thêm các bảng RỖNG còn thiếu theo thứ tự chuẩn (rhino3dm/openNURBS đòi đủ chuỗi bảng, thiếu bảng user là không đọc được)
  var CANON = [0x10000014, 0x10000015, 0x10000016, 0x10000025, 0x10000010, 0x10000023, 0x10000011, 0x10000018, 0x10000019, 0x10000020, 0x10000012, 0x10000022, 0x10000021, 0x10000013, 0x10000026], lastIdx = -1, addedEmpty = [];
  CANON.forEach(function (t, i) { if (have[t]) lastIdx = i; });
  CANON.forEach(function (t, i) { if (i > lastIdx && !have[t]) { put(U.concat([u32b(t), lenb(4 + L), endTab()])); addedEmpty.push(R3NAME[t] || t.toString(16)); } });
  if (addedEmpty.length) notes.push('Thêm bảng rỗng: ' + addedEmpty.join(', ') + ' (phần này của file đã mất).');
  // chunk kết thúc: TCODE_ENDOFFILE, dữ liệu = độ dài file
  var eof = new Uint8Array(4 + L + L), tot = total + eof.length; U.w32(eof, 0, 0x7FFF); U.w32(eof, 4, L); U.w32(eof, 4 + L, tot >>> 0); if (L === 8) U.w32(eof, 4 + L + 4, Math.floor(tot / 4294967296)); else eof = U.concat([eof]);
  var bytes = U.concat(parts.concat([eof]));
  return { bytes: bytes, notes: notes, droppedBad: droppedBad };
}
KP.r3Parse = r3Parse;
KP.formats.r3dm = {
  analyze: function (b, ctx) {
    var ver = r3Ver(b), vtxt = U.str(b, 24, 8).trim();
    ctx.add('ok', 'r3dm-ver', 'Rhino 3DM, phiên bản tệp ' + vtxt + (ver !== null ? ' (Rhino ' + (ver >= 50 ? ver / 10 : ver) + ')' : ''));
    var tz = U.zeroRun(b, true);
    if (tz > 512) ctx.add('loi', 'r3dm-0', 'Đuôi file có ' + U.fmtSize(tz) + ' toàn số 0', 'Ghi dở/lỗi ổ. Thử mở bằng Rhino (có tự khôi phục), file .3dm.bak hoặc thư mục Autosave.');
    var R = r3Parse(b); ctx.r3 = R;
    if (!R.ok) { ctx.add('canh-bao', 'r3dm-chunk', 'Không đọc được bảng chunk từ đầu file (chunk đầu không đúng chuẩn openNURBS)', 'Tiêu đề 3DM đọc được nhưng phần thân không theo cấu trúc chunk: file hỏng nặng hoặc không phải bản Rhino thật. Công cụ không dựng lại được; xem .3dm.bak, Autosave.'); ctx.meta.chiDoc = true; return; }
    var info = r3Info(b, R); ctx.r3info = info;
    if (R.cut) { var need = R.last ? R.last.end : 0; ctx.add('loi', 'r3dm-cut', 'File bị cắt cụt ' + (R.last ? 'trong bảng "' + (R3NAME[R.last.tc] || '0x' + R.last.tc.toString(16)) + '" (offset ' + R.last.off + '): chunk khai báo dài tới ' + U.fmtSize(need) + ' nhưng file chỉ ' + U.fmtSize(b.length) + ', thiếu ít nhất ' + U.fmtSize(need - b.length) : 'giữa tiêu đề chunk, offset ' + R.cut.off), 'Công cụ giữ các bản ghi nguyên vẹn đầu file và đóng đúng chuẩn; phần cuối bị mất không lấy lại được.'); }
    else if (R.bad) ctx.add('loi', 'r3dm-chunk-hong', 'Tiêu đề chunk hỏng tại offset ' + R.bad.off + (R.bad.tc !== undefined ? ' (mã 0x' + R.bad.tc.toString(16) + ')' : ''), 'Chuỗi chunk bị đứt tại đây; công cụ giữ phần trước chỗ hỏng.');
    else if (!R.eof) ctx.add('loi', 'r3dm-eof', 'Thiếu chunk kết thúc file (TCODE_ENDOFFILE)', 'Có thể ghi dở. Công cụ thêm chunk kết thúc đúng chuẩn.');
    else { var sz = R.L === 8 ? U.u32(b, R.eof.dOff) + U.u32(b, R.eof.dOff + 4) * 4294967296 : U.u32(b, R.eof.dOff); if (R.eof.dLen >= R.L && sz > b.length) ctx.add('loi', 'r3dm-cut', 'Chunk kết thúc khai báo file dài ' + U.fmtSize(sz) + ' nhưng file chỉ ' + U.fmtSize(b.length) + ': mất ' + U.fmtSize(sz - b.length), 'File bị cắt/ghi chép dở.'); else if (R.eof.dLen >= R.L && sz < b.length) ctx.add('canh-bao', 'r3dm-dư', 'Sau chunk kết thúc còn ' + U.fmtSize(b.length - sz) + ' dữ liệu thừa', 'Thường vô hại; Rhino bỏ qua.'); else ctx.add('ok', 'r3dm-eof', 'Có chunk kết thúc file, độ dài khai báo khớp'); }
    ctx.add('info', 'r3dm-bang', 'Các bảng đọc được: ' + (info.tables.join(', ') || 'không có'), 'Đọc theo cấu trúc chunk của openNURBS (suy ra từ định dạng công khai và mẫu do rhino3dm ghi).');
    if (info.layers.length) ctx.add('info', 'r3dm-layer', info.layers.length + ' layer: ' + info.layers.slice(0, 20).join(', ') + (info.layers.length > 20 ? '…' : ''), 'Tên layer đọc theo phỏng đoán vị trí chuỗi trong bản ghi; nên đối chiếu bằng Rhino.');
    if (info.objs) ctx.add('info', 'r3dm-doi-tuong', info.objs + ' bản ghi đối tượng: ' + Object.keys(info.types).map(function (k) { return k + ' ' + info.types[k]; }).join(', ') + (info.names.length ? '; tên đối tượng: ' + info.names.slice(0, 8).join(', ') : ''));
    if (info.bad) ctx.add('loi', 'r3dm-crc', info.bad + ' đối tượng có CRC sai (dữ liệu bị đổi byte)', 'Công cụ bỏ các đối tượng này khi dựng lại; Rhino sẽ báo lỗi ở đúng đối tượng hỏng.');
    if (info.preview) { var pv = r3Preview(b, info.preview); ctx.r3pv = pv; ctx.add(pv ? 'ok' : 'canh-bao', 'r3dm-pv', pv ? 'Còn ảnh xem trước (' + pv.ext.toUpperCase() + ' ' + pv.w + '×' + pv.h + ') nhúng trong file' : 'Có chunk ảnh xem trước nhưng không giải được'); }
    else ctx.add('info', 'r3dm-pv', 'Không thấy ảnh xem trước nhúng (hoặc nằm trong phần bị mất)');
    ctx.add('info', 'r3dm-kt', 'Công cụ chưa kiểm được hình học từng đối tượng trong 3DM', 'Chỉ kiểm khung chunk, CRC của thuộc tính và cắt cụt. Rhino (hoặc openNURBS) mới xác nhận toàn vẹn. Tìm .3dm.bak cạnh file và Autosave của Rhino (lệnh Options > Files > Autosave).');
    if (ctx.findings.some(function (f) { return f.nivel === 'loi'; })) ctx.add('info', 'r3dm-cuu', 'Cách cứu 3DM', '1) Rhino: File > Open rồi chọn Audit/Repair nếu hỏi; lệnh -Audit3dmFile; 2) tìm tên.3dm.bak (đổi thành .3dm) và thư mục Autosave: %AppData%\\McNeel\\Rhinoceros\\<phiên bản>\\AutoSave (Windows); 3) Mac: ~/Library/Application Support/McNeel/Rhinoceros/<phiên bản>/; 4) Insert/Import file hỏng vào một file mới; 5) File > Save Small hoặc Save As bản Rhino cũ hơn sau khi mở được.');
    ctx.meta.chiDoc = true;
  },
  repair: function (b, ctx, out) {
    var R = ctx.r3, info = ctx.r3info; if (!R || !R.ok) return; var acts = [];
    if (ctx.r3pv) { var p = ctx.r3pv; out.push({ name: U.stem(ctx.name) + '.xem-truoc.' + p.ext, bytes: p.bytes, mota: 'Ảnh xem trước nhúng trong 3DM', tin: 65 }); acts.push('Trích ảnh xem trước của 3DM.'); }
    var damaged = R.cut || R.bad || !R.eof || (info && info.bad);
    if (damaged && R.chunks.length >= 2) {
      var rb = r3Rebuild(b, R, info), chk = r3Parse(rb.bytes), ok = chk.ok && !chk.cut && !chk.bad && chk.eof && chk.endOff === rb.bytes.length;
      if (ok) {
        out.push({ name: U.stem(ctx.name) + '.khoi-phuc.3dm', bytes: rb.bytes, mota: '3DM ghi lại từ các chunk nguyên vẹn đầu file, đóng bảng và chunk kết thúc đúng chuẩn', tin: R.cut && R.last ? 70 : 75 });
        acts.push('Giữ ' + R.chunks.length + ' chunk nguyên vẹn đầu file, ' + rb.notes.join(' ') + ' Thêm TCODE_ENDOFFILE đúng độ dài; đọc lại bản mới: khung chunk khép kín.' + (rb.droppedBad ? ' Bỏ ' + rb.droppedBad + ' đối tượng hỏng.' : '') + ' Hình học trong các đối tượng giữ nguyên byte, nhưng CHƯA kiểm bằng Rhino thật trên file thật của bạn: hãy mở thử, nếu lỗi thì dùng .3dm.bak/Autosave.');
        out.partial = true;
      } else acts.push('Dựng lại 3DM không qua được bước tự kiểm nên KHÔNG xuất file ghi lại; chỉ xuất ảnh xem trước.');
    }
    if (acts.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
  }
};

/* ===== IFC (BIM, STEP text) ===== */
function ifcParse(b) {
  var txt = U.latin1(b), di = txt.search(/^DATA;/m), head = di >= 0 ? txt.slice(0, di) : txt, body = di >= 0 ? txt.slice(di + 5) : '';
  var endData = body.search(/^ENDSEC;/m), data = endData >= 0 ? body.slice(0, endData) : body, closedData = endData >= 0, hasEnd = /END-ISO-10303-21;\s*$/.test(txt);
  var stm = data.split(/;\s*\n/), partial = '', last = data.replace(/\s+$/, '');
  if (!/;$/.test(last) && last.length) { partial = stm.pop(); } else if (stm.length && !stm[stm.length - 1].trim()) stm.pop();
  var ids = {}, ents = []; stm.forEach(function (x) { var m = /^\s*#(\d+)\s*=/.exec(x); if (m) { ids[m[1]] = 1; ents.push({ id: m[1], t: x }); } });
  return { head: head, hasHead: /FILE_SCHEMA/.test(head), di: di, closedData: closedData, hasEnd: hasEnd, ents: ents, ids: ids, partial: partial, schema: (/FILE_SCHEMA\s*\(\s*\(\s*'([^']+)'/.exec(head) || [])[1] };
}
function dangling(ents, ids) { var n = 0, bad = {}; ents.forEach(function (e) { var body = e.t.replace(/^\s*#\d+\s*=/, ''), re = /#(\d+)/g, m; while ((m = re.exec(body))) if (!ids[m[1]]) { n++; bad[e.id] = 1; } }); return { n: n, bad: bad }; }
KP.formats.ifc = {
  analyze: function (b, ctx) {
    var p = ifcParse(b); ctx.ifc = p; ctx.meta.soDoiTuong = p.ents.length;
    if (p.schema) ctx.add('ok', 'ifc-schema', 'Lược đồ ' + p.schema + ', ' + p.ents.length + ' đối tượng'); if (!p.hasHead || p.di < 0) ctx.add('loi', 'ifc-dau', 'Thiếu phần HEADER/DATA', 'Phần đầu IFC bị hỏng hoặc đây không phải IFC trọn vẹn.');
    if (p.partial) ctx.add('loi', 'ifc-cut', 'Đối tượng cuối chưa kết thúc dấu ";"', 'File bị cắt cụt giữa chừng (tải/ghi dở).');
    if (!p.closedData || !p.hasEnd) ctx.add('loi', 'ifc-cuoi', 'Thiếu ENDSEC; hoặc END-ISO-10303-21; ở cuối', 'Viewer/IfcOpenShell sẽ từ chối. Công cụ cắt phần dở dang và đóng file đúng chuẩn.');
    var dg = dangling(p.ents, p.ids); if (dg.n) ctx.add('canh-bao', 'ifc-treo', dg.n + ' tham chiếu #n trỏ tới đối tượng không còn', 'Thường do mất đoạn cuối file. Công cụ bỏ các đối tượng bị treo (lặp lại), nên mô hình có thể thiếu một số phần.');
    if (!p.partial && p.closedData && p.hasEnd && !dg.n) ctx.add('ok', 'ifc-ok', 'Cấu trúc IFC khép kín, không tham chiếu treo');
    ctx.meta.chiDoc = false;
  },
  repair: function (b, ctx, out) {
    var p = ctx.ifc; if (!p || p.di < 0 || !p.hasHead) return; var dg = dangling(p.ents, p.ids);
    if (!p.partial && p.closedData && p.hasEnd && !dg.n) return;
    var ents = p.ents.slice(), ids = {}, i = 0; ents.forEach(function (e) { ids[e.id] = 1; }); var removed = 0;
    while (i++ < 6) { var d2 = dangling(ents, ids); if (!d2.n) break; ents = ents.filter(function (e) { if (d2.bad[e.id]) { delete ids[e.id]; removed++; return false; } return true; }); }
    var txt = p.head + 'DATA;\n' + ents.map(function (e) { return e.t.replace(/^\s+/, '') + ';'; }).join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n';
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.ifc', bytes: U.utf8(txt), mota: 'IFC đã đóng đúng chuẩn' + (removed ? ', bỏ ' + removed + ' đối tượng tham chiếu treo' : ''), tin: removed ? 55 : 75 });
    out.actions = (out.actions || []).concat(['Giữ ' + ents.length + ' đối tượng đầy đủ, cắt phần dở dang, đóng ENDSEC;/END-ISO-10303-21;' + (removed ? ', bỏ ' + removed + ' đối tượng có tham chiếu tới phần đã mất' : '') + '.']); out.partial = !!(p.partial || removed);
  }
};

/* ===== DXF (văn bản): đọc theo cặp mã nhóm/giá trị, đếm thực thể, dựng lại bản đúng cấu trúc ===== */
var DXFCANON = ['HEADER', 'CLASSES', 'TABLES', 'BLOCKS', 'ENTITIES', 'OBJECTS'];
function dxfKind(c) {
  if ((c >= 10 && c <= 59) || (c >= 110 && c <= 149) || (c >= 210 && c <= 239) || (c >= 460 && c <= 469) || (c >= 1010 && c <= 1059)) return 'f';
  if (c === 5 || c === 105 || (c >= 320 && c <= 369) || (c >= 390 && c <= 399) || (c >= 480 && c <= 481)) return 'h';
  if ((c >= 60 && c <= 99) || (c >= 160 && c <= 179) || (c >= 270 && c <= 299) || (c >= 370 && c <= 389) || (c >= 400 && c <= 409) || (c >= 420 && c <= 429) || (c >= 440 && c <= 459) || (c >= 1060 && c <= 1071)) return 'i';
  return 's';
}
var RE_F = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/, RE_I = /^\s*[-+]?\d+\s*$/, RE_H = /^\s*[0-9A-Fa-f]{1,16}\s*$/, RE_CODE = /^\s*-?\d{1,4}\s*$/, RE_NAME = /^\s*[A-Za-z0-9_][\w$ ]*\s*$/;
function dxfBadVal(c, v) {
  var k = dxfKind(c);
  if (c === 0) return !RE_NAME.test(v);
  if (k === 'f') return !RE_F.test(v);
  if (k === 'i') return !RE_I.test(v);
  return /[\u0000-\u0008\u000B-\u001F]/.test(v);
}
function dxfParse(b) {
  var txt = U.latin1(b), bom = false;
  if (txt.charCodeAt(0) === 0xEF && txt.charCodeAt(1) === 0xBB && txt.charCodeAt(2) === 0xBF) { txt = txt.slice(3); bom = true; }
  var nul = txt.indexOf('\u0000') >= 0, lines = txt.split(/\r\n|\n|\r/), endsNL = /[\r\n]$/.test(txt); if (endsNL) lines.pop();
  var n = lines.length, taint = null, i;
  if (nul) { taint = new Array(n); for (i = 0; i < n; i++) { if (lines[i].indexOf('\u0000') >= 0) { taint[i] = 1; lines[i] = lines[i].replace(/\u0000/g, ''); } } }
  var pairs = [], junk = 0, junkAt = [], partialTail = false;
  function sane(j) { return j + 1 < n && RE_CODE.test(lines[j]) && !dxfBadVal(parseInt(lines[j], 10), lines[j + 1]) && !(taint && (taint[j] || taint[j + 1])); }
  function score(j) { var s = 0; while (s < 6 && sane(j)) { s++; j += 2; } return s; }
  i = 0;
  while (i < n) {
    if (!RE_CODE.test(lines[i]) || (taint && taint[i])) {
      junk++; if (junkAt.length < 8) junkAt.push(i + 1); if (pairs.length) pairs[pairs.length - 1].d = 1;
      if (i + 1 < n && RE_CODE.test(lines[i + 1]) && !(taint && taint[i + 1])) i += (score(i + 2) >= score(i + 1)) ? 2 : 1; else i += 1;
      continue;
    }
    if (i + 1 >= n) { partialTail = true; break; }
    var c = parseInt(lines[i], 10), v = lines[i + 1], d = (dxfBadVal(c, v) || (taint && taint[i + 1])) ? 1 : 0;
    pairs.push({ c: c, v: v, d: d }); i += 2;
  }
  return { pairs: pairs, junk: junk, junkAt: junkAt, nul: nul, bom: bom, partialTail: partialTail, endsNL: endsNL, nLines: n };
}
function dxfGroups(pairs, hdr) {
  var gs = [], g = null, key = hdr ? 9 : 0;
  for (var i = 0; i < pairs.length; i++) {
    var p = pairs[i];
    if (p.c === key) { g = { t: p.v.trim().toUpperCase(), pairs: [p], d: p.d }; gs.push(g); }
    else if (g) { g.pairs.push(p); if (p.d) g.d = 1; }
    else { g = { t: null, pairs: [p], d: 1 }; gs.push(g); }
  }
  return gs;
}
function dxfModel(b) {
  var P = dxfParse(b), pairs = P.pairs, secs = [], cur = null, expectName = false, eof = false, stray = 0, i;
  for (i = 0; i < pairs.length; i++) {
    var p = pairs[i], isZero = p.c === 0, t = isZero ? p.v.trim().toUpperCase() : '';
    if (isZero && t === 'SECTION') { cur = { name: '?', pairs: [], closed: false }; secs.push(cur); expectName = true; continue; }
    if (expectName) { expectName = false; if (p.c === 2) { cur.name = p.v.trim().toUpperCase(); continue; } }
    if (isZero && t === 'ENDSEC') { if (cur) { cur.closed = true; cur = null; } else stray++; continue; }
    if (isZero && t === 'EOF') { eof = true; break; }
    if (cur) cur.pairs.push(p); else stray++;
  }
  var m = { P: P, secs: secs, eof: eof, stray: stray, counts: {}, bcounts: {}, dmg: {}, layers: {}, nEnt: 0, nDmg: 0, ver: null, maxH: 0, seed: 0, open: [], subclass: false, inserts: {}, blocks: {}, layerDefs: {}, ltUsed: {}, stUsed: {} };
  secs.forEach(function (s) {
    s.groups = dxfGroups(s.pairs, s.name === 'HEADER');
    s.pairs.forEach(function (p) { if ((p.c === 5 || p.c === 105) && !p.d && RE_H.test(p.v)) { var h = parseInt(p.v, 16); if (h > m.maxH && h < 0x7FFFFFFF) m.maxH = h; } if (p.c === 100) m.subclass = true; });
    if (s.name === 'HEADER') s.groups.forEach(function (g) {
      if (g.t === '$ACADVER' && g.pairs[1]) m.ver = g.pairs[1].v.trim();
      if (g.t === '$HANDSEED' && g.pairs[1]) { m.seed = parseInt(g.pairs[1].v, 16) || 0; }
    });
    if (s.name === 'ENTITIES' || s.name === 'BLOCKS') {
      var seq = false;
      s.groups.forEach(function (g) {
        var ch = g.t === 'VERTEX' || g.t === 'ATTRIB' || g.t === 'SEQEND' || g.t === 'ENDBLK';
        if (g.t === 'BLOCK') { g.pairs.forEach(function (p) { if (p.c === 2) m.blocks[p.v.trim().toUpperCase()] = 1; }); }
        if (g.d) { m.nDmg++; m.dmg[g.t || '?'] = (m.dmg[g.t || '?'] || 0) + 1; return; }
        if (g.t === 'POLYLINE' || (g.t === 'INSERT' && g.pairs.some(function (p) { return p.c === 66 && parseInt(p.v, 10) !== 0; }))) seq = true;
        if (g.t === 'SEQEND') seq = false;
        if (g.t === 'BLOCK' || ch) return;
        var cc = s.name === 'ENTITIES' ? m.counts : m.bcounts; cc[g.t] = (cc[g.t] || 0) + 1; if (s.name === 'ENTITIES') m.nEnt++;
        g.pairs.forEach(function (p) {
          if (p.c === 8) m.layers[p.v] = (m.layers[p.v] || 0) + 1;
          else if (p.c === 6) m.ltUsed[p.v] = 1;
          else if (p.c === 7) m.stUsed[p.v] = 1;
          else if (p.c === 2 && g.t === 'INSERT') m.inserts[p.v.trim().toUpperCase()] = 1;
        });
      });
    }
    if (s.name === 'TABLES') s.groups.forEach(function (g) { if (g.t === 'LAYER' && !g.d) g.pairs.forEach(function (p) { if (p.c === 2) m.layerDefs[p.v] = 1; }); });
  });
  m.last = secs.length ? secs[secs.length - 1] : null;
  if (m.last && !m.last.closed && !eof) m.cutInSec = m.last.name;
  m.verDecl = !!m.ver; if (!m.ver) m.ver = m.subclass || m.maxH ? 'AC1015' : 'AC1009';
  return m;
}
function dxfPad(c) { var s = String(c); while (s.length < 3) s = ' ' + s; return s; }
function dxfBuild(m) {
  var ver = m.ver, r13 = ver >= 'AC1012', r2000 = ver >= 'AC1015', hnext = Math.max(m.maxH, m.seed ? m.seed - 1 : 0) + 1, notes = [], lostGroups = {}, addedN = 0;
  function H() { return (hnext++).toString(16).toUpperCase(); }
  function P(c, v) { return { c: c, v: String(v), d: 0 }; }
  function G(t, arr) { return { t: t, pairs: [P(0, t)].concat(arr), d: 0 }; }
  function lost(g) { var k = g.t || '?'; lostGroups[k] = (lostGroups[k] || 0) + 1; }
  function getP(g, c) { for (var i = 0; i < g.pairs.length; i++) if (g.pairs[i].c === c) return g.pairs[i].v; return null; }
  var truncated = !m.eof, bySec = {}, order = [], extras = [];
  m.secs.forEach(function (s, si) {
    var gs = s.groups.filter(function (g) { if (g.d || !g.t) { lost(g); return false; } return true; });
    var isLast = si === m.secs.length - 1, tail = false;
    if (truncated && isLast && !s.closed && gs.length) { var lg = s.groups[s.groups.length - 1]; if (!lg.d && lg.t) { lost(lg); gs.pop(); } tail = true; }
    s.keep = gs; s.tail = tail;
    if (DXFCANON.indexOf(s.name) >= 0) { if (bySec[s.name]) { notes.push('Phần ' + s.name + ' lặp lại, giữ bản đầu.'); return; } bySec[s.name] = s; order.push(s.name); }
    else if (s.name === '?') notes.push('Bỏ một SECTION không tên.'); else if (s.closed || !truncated || !isLast) extras.push(s); else notes.push('Bỏ phần ' + s.name + ' chưa khép (cấu trúc không rõ).');
  });
  // ---- khép chuỗi POLYLINE/INSERT…SEQEND và BLOCK…ENDBLK trong ENTITIES/BLOCKS
  function seqPass(s) {
    var out = [], seq = null, seqStart = -1, blk = null;
    function seqend(layer) { return G('SEQEND', r13 ? [P(5, H()), P(100, 'AcDbEntity'), P(8, layer || '0')] : [P(8, layer || '0')]); }
    function endblk(bg) { var o = bg ? getP(bg, 330) : null; return G('ENDBLK', r13 ? [P(5, H())].concat(o ? [P(330, o)] : []).concat([P(100, 'AcDbEntity'), P(8, '0'), P(100, 'AcDbBlockEnd')]) : [P(8, '0')]); }
    s.keep.forEach(function (g) {
      if (seq && g.t !== 'VERTEX' && g.t !== 'ATTRIB' && g.t !== 'SEQEND') { out.push(seqend(getP(seq, 8))); addedN++; notes.push('Thêm SEQEND còn thiếu.'); seq = null; }
      if (g.t === 'VERTEX' || g.t === 'ATTRIB' || g.t === 'SEQEND') {
        if (!seq) { lost(g); return; }
        if (g.t === 'SEQEND') { seq = null; }
        out.push(g); return;
      }
      if (s.name === 'BLOCKS') {
        if (g.t === 'BLOCK') { if (blk) { out.push(endblk(blk)); addedN++; notes.push('Thêm ENDBLK còn thiếu.'); } blk = g; out.push(g); return; }
        if (g.t === 'ENDBLK') { if (!blk) { lost(g); return; } blk = null; out.push(g); return; }
        if (!blk) { lost(g); return; }
      }
      if (g.t === 'POLYLINE' || (g.t === 'INSERT' && g.pairs.some(function (p) { return p.c === 66 && parseInt(p.v, 10) !== 0; }))) { seq = g; seqStart = out.length; }
      out.push(g);
    });
    if (seq) {
      if (s.tail) { var dropped = out.splice(seqStart); lost(seq); notes.push('Bỏ ' + seq.t + ' dở dang ở cuối file (' + dropped.length + ' nhóm).'); }
      else { out.push(seqend(getP(seq, 8))); addedN++; notes.push('Thêm SEQEND còn thiếu.'); }
    }
    if (blk) { out.push(endblk(blk)); addedN++; notes.push('Thêm ENDBLK còn thiếu.'); }
    s.keep = out;
  }
  ['ENTITIES', 'BLOCKS'].forEach(function (nm) { if (bySec[nm]) seqPass(bySec[nm]); });
  // ---- TABLES: TABLE…ENDTAB
  function tabPass(s) {
    var out = [], open = null;
    s.keep.forEach(function (g) {
      if (g.t === 'TABLE') { if (open) { out.push(G('ENDTAB', [])); addedN++; } open = g; out.push(g); return; }
      if (g.t === 'ENDTAB') { if (!open) { lost(g); return; } open = null; out.push(g); return; }
      if (!open) { lost(g); return; }
      out.push(g);
    });
    if (open) { out.push(G('ENDTAB', [])); addedN++; notes.push('Thêm ENDTAB còn thiếu.'); }
    s.keep = out;
  }
  if (bySec.TABLES) tabPass(bySec.TABLES);
  // ---- phần còn thiếu
  var needFull = truncated || !bySec.HEADER;
  function sec(name, groups) { var s = { name: name, keep: groups, closed: true, built: true }; bySec[name] = s; if (order.indexOf(name) < 0) order.push(name); return s; }
  var modelOwner = '1F', cnt330 = {}, best = 0;
  if (bySec.ENTITIES) bySec.ENTITIES.keep.forEach(function (g) { var o = getP(g, 330); if (o) { cnt330[o] = (cnt330[o] || 0) + 1; if (cnt330[o] > best) { best = cnt330[o]; modelOwner = o; } } });
  if (!bySec.HEADER) { sec('HEADER', [{ t: '$ACADVER', pairs: [P(9, '$ACADVER'), P(1, ver)], d: 0 }, { t: '$HANDSEED', pairs: [P(9, '$HANDSEED'), P(5, 'FFFFFF')], d: 0 }].concat(ver < 'AC1021' ? [{ t: '$DWGCODEPAGE', pairs: [P(9, '$DWGCODEPAGE'), P(3, 'ANSI_1252')], d: 0 }] : [])); notes.push('Dựng lại phần HEADER tối thiểu (phiên bản ' + ver + (m.P && !m.secs.some(function (s) { return s.name === 'HEADER'; }) ? ', suy ra từ nội dung' : '') + ').'); addedN++; }
  var tabs = bySec.TABLES ? bySec.TABLES.keep : null;
  if (!tabs && truncated) { tabs = sec('TABLES', []).keep; notes.push('Dựng lại phần TABLES tối thiểu (lớp, kiểu đường, kiểu chữ' + (r2000 ? ', BLOCK_RECORD' : '') + ').'); addedN++; }
  function tableOf(name) { for (var i = 0; i < tabs.length; i++) if (tabs[i].t === 'TABLE' && getP(tabs[i], 2) && getP(tabs[i], 2).trim().toUpperCase() === name) return i; return -1; }
  function ensureEntries(tname, names, mk) {
    var ti = tableOf(tname), hTab;
    if (ti < 0) { hTab = H(); tabs.push(G('TABLE', [P(2, tname)].concat(r13 ? [P(5, hTab), P(330, '0'), P(100, 'AcDbSymbolTable')] : []).concat([P(70, 0)]))); tabs.push(G('ENDTAB', [])); ti = tabs.length - 2; }
    else hTab = getP(tabs[ti], 5) || '0';
    var ei = ti + 1; while (ei < tabs.length && tabs[ei].t !== 'ENDTAB') ei++;
    var have = {}; for (var k = ti + 1; k < ei; k++) { var nm = getP(tabs[k], 2); if (nm !== null) have[nm.trim().toUpperCase()] = 1; }
    var add = [], k2;
    names.forEach(function (nm) { if (!have[nm.toUpperCase()]) { have[nm.toUpperCase()] = 1; add.push(mk(nm, hTab)); addedN++; } });
    if (add.length) { Array.prototype.splice.apply(tabs, [ei, 0].concat(add)); notes.push('Thêm ' + add.length + ' mục thiếu vào bảng ' + tname + ': ' + names.slice(0, 5).join(', ') + (add.length > 5 ? '…' : '') + '.'); }
    if (tabs[ti].pairs.some(function (p) { return p.c === 70; })) { var cn = 0; for (var q = ti + 1; q < tabs.length && tabs[q].t !== 'ENDTAB'; q++) cn++; tabs[ti].pairs.forEach(function (p) { if (p.c === 70 && !p.d) p.v = String(cn); }); }
    return hTab;
  }
  if (tabs) {
    var usedLayers = Object.keys(m.layers); if (usedLayers.indexOf('0') < 0) usedLayers.unshift('0');
    var mkRec = function (sub, body) { return function (nm, hTab) { return G(sub.t, [].concat(r13 ? [P(5, H()), P(330, hTab), P(100, 'AcDbSymbolTableRecord'), P(100, sub.cls)] : []).concat([P(2, nm), P(70, 0)]).concat(body)); }; };
    var lts = Object.keys(m.ltUsed).filter(function (x) { return !/^(BYLAYER|BYBLOCK|CONTINUOUS)$/i.test(x); });
    ensureEntries('LTYPE', ['ByBlock', 'ByLayer', 'Continuous'].concat(lts), function (nm, hTab) { return mkRec({ t: 'LTYPE', cls: 'AcDbLinetypeTableRecord' }, [P(3, nm === 'ByBlock' ? 'Linetype BYBLOCK' : nm === 'ByLayer' ? 'Linetype BYLAYER' : nm === 'Continuous' ? 'Solid line' : 'Linetype (pattern lost)'), P(72, 65), P(73, 0), P(40, '0.0')])(nm, hTab); });
    ensureEntries('LAYER', usedLayers, mkRec({ t: 'LAYER', cls: 'AcDbLayerTableRecord' }, [P(62, 7), P(6, 'Continuous')]));
    var sts = ['Standard'].concat(Object.keys(m.stUsed).filter(function (x) { return x.toUpperCase() !== 'STANDARD'; }));
    ensureEntries('STYLE', sts, mkRec({ t: 'STYLE', cls: 'AcDbTextStyleTableRecord' }, [P(40, '0.0'), P(41, '1.0'), P(50, '0.0'), P(71, 0), P(42, '2.5'), P(3, 'txt'), P(4, '')]));
    if (r2000) ensureEntries('APPID', ['ACAD'], mkRec({ t: 'APPID', cls: 'AcDbRegAppTableRecord' }, []));
    if (r2000 && tableOf('BLOCK_RECORD') < 0) {
      var hBR = H(), mk2 = function (nm, hh) { return G('BLOCK_RECORD', [P(5, hh), P(330, hBR), P(100, 'AcDbSymbolTableRecord'), P(100, 'AcDbBlockTableRecord'), P(2, nm), P(340, '0')]); };
      var bi = tabs.length; tabs.push(G('TABLE', [P(2, 'BLOCK_RECORD'), P(5, hBR), P(330, '0'), P(100, 'AcDbSymbolTable'), P(70, 2)])); tabs.push(mk2('*Model_Space', modelOwner)); tabs.push(mk2('*Paper_Space', H())); tabs.push(G('ENDTAB', [])); addedN += 2;
      if (hnext <= parseInt(modelOwner, 16)) hnext = parseInt(modelOwner, 16) + 1;
    }
  }
  if (r13 && !bySec.BLOCKS && truncated) {
    var bl = [];['*Model_Space', '*Paper_Space'].forEach(function (nm, i) { var ow = i ? H() : modelOwner; bl.push(G('BLOCK', [P(5, H()), P(330, ow), P(100, 'AcDbEntity'), P(8, '0'), P(100, 'AcDbBlockBegin'), P(2, nm), P(70, 0), P(10, '0.0'), P(20, '0.0'), P(30, '0.0'), P(3, nm), P(1, '')])); bl.push(G('ENDBLK', [P(5, H()), P(330, ow), P(100, 'AcDbEntity'), P(8, '0'), P(100, 'AcDbBlockEnd')])); });
    sec('BLOCKS', bl); notes.push('Dựng lại phần BLOCKS tối thiểu (*Model_Space, *Paper_Space).'); addedN++;
  }
  if (!bySec.ENTITIES && truncated) { sec('ENTITIES', []); notes.push('Thêm phần ENTITIES rỗng.'); addedN++; }
  if (r2000 && !bySec.OBJECTS && truncated) {
    var hr = H(), hg = H(); sec('OBJECTS', [G('DICTIONARY', [P(5, hr), P(330, '0'), P(100, 'AcDbDictionary'), P(281, 1), P(3, 'ACAD_GROUP'), P(350, hg)]), G('DICTIONARY', [P(5, hg), P(330, hr), P(100, 'AcDbDictionary'), P(281, 1)])]);
    notes.push('Thêm phần OBJECTS tối thiểu (từ điển gốc).'); addedN++;
  }
  // $HANDSEED
  if (bySec.HEADER) bySec.HEADER.keep.forEach(function (g) { if (g.t === '$HANDSEED' && g.pairs[1]) { var sv = parseInt(g.pairs[1].v, 16) || 0; if (sv < hnext) g.pairs[1].v = hnext.toString(16).toUpperCase(); } });
  // ---- xuất
  var L = [], names = DXFCANON.filter(function (x) { return bySec[x]; }), kept = 0;
  function emitG(g) { g.pairs.forEach(function (p) { L.push(dxfPad(p.c)); L.push(p.v); }); }
  function emitSec(s) { L.push('  0'); L.push('SECTION'); L.push('  2'); L.push(s.name); s.keep.forEach(function (g) { emitG(g); if (s.name === 'ENTITIES') kept++; }); L.push('  0'); L.push('ENDSEC'); }
  names.forEach(function (nm) { emitSec(bySec[nm]); });
  extras.forEach(function (s) { s.keep = s.groups.filter(function (g) { return !g.d && g.t; }); emitSec(s); });
  L.push('  0'); L.push('EOF');
  return { text: L.join('\r\n') + '\r\n', notes: notes, lost: lostGroups, added: addedN, truncated: truncated, rebuilt: !!(bySec.HEADER && bySec.HEADER.built) || !!(bySec.TABLES && bySec.TABLES.built) };
}
function dxfSummary(m) {
  var ks = Object.keys(m.counts).sort(function (a, b) { return m.counts[b] - m.counts[a]; });
  return ks.map(function (k) { return k + ' ' + m.counts[k]; }).join(', ');
}
KP.dxfModel = dxfModel;
KP.formats.dxf = {
  analyze: function (b, ctx) {
    if (U.startsWith(b, U.ascii('AutoCAD Binary DXF'))) { ctx.add('info', 'dxf-nhi-phan', 'DXF nhị phân: công cụ chỉ kiểm phần đầu', 'Mở bằng AutoCAD/viewer để xác nhận. Chưa dựng lại được DXF nhị phân; nếu mở không được thì thử RECOVER hoặc xuất lại DXF dạng chữ.'); return; }
    var m = dxfModel(b), P = m.P; ctx.dxf = m; ctx.meta.soDoiTuong = m.nEnt; ctx.meta.cacPhan = m.secs.map(function (s) { return s.name; }).join(',');
    ctx.meta.dxfDem = m.counts; ctx.meta.dxfLayers = Object.keys(m.layers);
    var vn = DWGV[m.ver] || m.ver; if (m.verDecl) ctx.add('info', 'dxf-ver', 'Phiên bản ' + vn);
    if (P.bom) ctx.add('canh-bao', 'dxf-bom', 'File DXF có BOM UTF-8 ở đầu', 'AutoCAD không chấp nhận BOM ở đầu DXF; công cụ bỏ BOM trên bản sao.');
    if (P.nul) ctx.add('loi', 'dxf-nul', 'Có byte NUL (0x00) trong file chữ: DXF bị ghi đè/hỏng ổ', 'Phần mềm CAD sẽ dừng ở chỗ này. Công cụ bỏ các thực thể chứa NUL, giữ phần còn lại.');
    if (P.junk) ctx.add('loi', 'dxf-cap', 'Có ' + P.junk + ' dòng không đúng cấu trúc cặp mã/giá trị (đầu tiên tại dòng ' + P.junkAt.slice(0, 3).join(', ') + ')', 'DXF phải là từng cặp (mã nhóm, giá trị). Công cụ bỏ cặp rác và bỏ thực thể bị ảnh hưởng.');
    if (m.nDmg) ctx.add('loi', 'dxf-hong-the', m.nDmg + ' thực thể có giá trị hỏng/lệch cặp (' + Object.keys(m.dmg).map(function (k) { return k + ' ' + m.dmg[k]; }).join(', ') + ')', 'Giá trị số/mã tay cầm sai định dạng thường do đổi byte hoặc ghi dở. Công cụ bỏ các thực thể này (không đoán số liệu).');
    var damagedOther = 0; m.secs.forEach(function (s) { if (s.name !== 'ENTITIES' && s.name !== 'BLOCKS') s.groups.forEach(function (g) { if (g.d) damagedOther++; }); });
    if (damagedOther) ctx.add('loi', 'dxf-hong-bang', damagedOther + ' mục trong HEADER/TABLES/OBJECTS bị hỏng giá trị', 'Công cụ bỏ các mục này; AutoCAD dùng giá trị mặc định cho biến thiếu.');
    var open = m.secs.filter(function (s) { return !s.closed; });
    if (!m.eof) ctx.add('loi', 'dxf-eof', 'Thiếu dòng "0 / EOF" cuối file' + (m.last && !m.last.closed ? ' và phần SECTION ' + m.last.name + ' chưa đóng' : ''), 'File bị cắt cụt. Công cụ bỏ thực thể dở dang cuối cùng, đóng ENDTAB/ENDBLK/SEQEND/ENDSEC còn mở và thêm EOF.');
    else ctx.add('ok', 'dxf-eof', 'Có EOF; ' + m.nEnt + ' thực thể, các phần: ' + m.secs.map(function (s) { return s.name; }).join(', '));
    var openMid = open.filter(function (s) { return s !== m.last || m.eof; });
    if (openMid.length) ctx.add('loi', 'dxf-section', 'Phần ' + openMid.map(function (s) { return s.name; }).join(', ') + ' không có ENDSEC', 'Công cụ đóng đúng cấu trúc trên bản sao.');
    if (m.stray) ctx.add('canh-bao', 'dxf-ngoai', m.stray + ' cặp nằm ngoài mọi SECTION', 'Bị bỏ khi dựng lại.');
    if (m.nEnt || Object.keys(m.counts).length) ctx.add('info', 'dxf-dem', 'Đọc được ' + m.nEnt + ' thực thể ở ENTITIES: ' + dxfSummary(m), 'Số này đếm theo từng loại, chỉ tính thực thể lành. Dùng để so với bản cũ/bản khôi phục.');
    var ln = Object.keys(m.layers); if (ln.length) ctx.add('info', 'dxf-layer', ln.length + ' lớp (layer) được dùng: ' + ln.slice(0, 20).join(', ') + (ln.length > 20 ? '…' : ''));
    var hasTables = m.secs.some(function (s) { return s.name === 'TABLES'; });
    if (hasTables) { var miss = ln.filter(function (x) { return !m.layerDefs[x]; }); if (miss.length) ctx.add('canh-bao', 'dxf-layer-thieu', miss.length + ' lớp dùng ở thực thể nhưng không có trong bảng LAYER: ' + miss.slice(0, 5).join(', '), 'Có thể do bảng LAYER bị mất một phần. Công cụ thêm lại lớp (màu trắng, Continuous).'); }
    var bl = m.secs.some(function (s) { return s.name === 'BLOCKS'; }); if (bl) { var mb = Object.keys(m.inserts).filter(function (x) { return !m.blocks[x]; }); if (mb.length) ctx.add('canh-bao', 'dxf-block-thieu', mb.length + ' INSERT trỏ tới block không có: ' + mb.slice(0, 5).join(', '), 'Block bị mất thì phần hình đó trống; công cụ không dựng lại được hình của block.'); }
    if (m.ver >= 'AC1021') ctx.add('info', 'dxf-utf8', 'DXF từ bản 2007 trở lên mã hóa UTF-8', 'Công cụ giữ nguyên từng byte của chữ nên tiếng Việt trong TEXT/layer không bị đổi.');
    if (m.ver < 'AC1021' && P.nLines) ctx.add('info', 'dxf-ansi', 'DXF trước 2007 dùng bảng mã ANSI (vd. ANSI_1252)', 'Công cụ giữ nguyên byte; chữ có dấu hiển thị theo $DWGCODEPAGE của file.');
    ctx.meta.chiDoc = false;
  },
  repair: function (b, ctx, out) {
    var m = ctx.dxf; if (!m || !m.secs) return;
    var healthy = m.eof && !m.P.junk && !m.P.nul && !m.P.bom && !m.nDmg && m.secs.every(function (s) { return s.closed; }) && !m.secs.some(function (s) { return s.groups.some(function (g) { return g.d; }); });
    if (healthy) return;
    var r = dxfBuild(m), res = dxfModel(U.fromLatin1(r.text));
    var ok = res.eof && !res.P.junk && !res.nDmg && res.secs.every(function (s) { return s.closed; });
    var lostN = 0, lostTxt = Object.keys(r.lost).map(function (k) { lostN += r.lost[k]; return k + ' ' + r.lost[k]; }).join(', ');
    var tin = !ok ? 30 : r.rebuilt ? 55 : lostN ? 70 : 85;
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.dxf', bytes: U.fromLatin1(r.text), mota: 'DXF dựng lại đúng cấu trúc: ' + res.nEnt + '/' + (res.nEnt + lostN) + ' thực thể' + (r.rebuilt ? ', phần đầu (HEADER/TABLES) dựng lại tối thiểu' : ''), tin: tin });
    var acts = ['Đọc theo từng cặp mã nhóm/giá trị; giữ ' + res.nEnt + ' thực thể ở ENTITIES (' + dxfSummary(res) + ').'];
    if (lostN) acts.push('Bỏ ' + lostN + ' mục hỏng/dở dang: ' + lostTxt + '.');
    r.notes.filter(function (x, i, a) { return a.indexOf(x) === i; }).forEach(function (x) { acts.push(x); });
    acts.push('Đóng đúng ENDTAB/ENDBLK/SEQEND/ENDSEC và thêm EOF. ' + (ok ? 'Đã đọc lại bản mới: cấu trúc khép kín, không còn cặp rác.' : 'CHÚ Ý: đọc lại bản mới vẫn còn bất thường, hãy kiểm bằng AutoCAD.') + (r.rebuilt ? ' Phần dựng lại tối thiểu chưa kiểm với AutoCAD thật: nếu AutoCAD báo lỗi thì dùng lệnh RECOVER hoặc mở bằng DWG TrueView/ezdxf.' : ''));
    out.actions = (out.actions || []).concat(acts); out.partial = !!lostN || r.rebuilt;
    out.dxfKetQua = { giu: res.nEnt, mat: lostN, dem: res.counts };
  }
};

/* ===== SKP (SketchUp): định dạng đóng, chỉ nhận diện + cứu ảnh/tên ===== */
var SKPTAG = [['CComponentDefinition', 'Component'], ['CComponentInstance', 'Component'], ['CMaterial', 'Vật liệu'], ['CLayer', 'Tag/Layer'], ['CGroup', 'Nhóm'], ['CScene', 'Scene'], ['CPage', 'Scene'], ['CDib', 'Texture'], ['CSkpImage', 'Ảnh']];
function skpNames(b) {
  var runs = wideRuns(b, 0, b.length, 3, 6000), tags = [], tagCount = {};
  SKPTAG.forEach(function (t) { var wt = t[0], pos = 0, p, n = 0; var w = new Uint8Array(wt.length * 2); for (var i = 0; i < wt.length; i++) w[i * 2] = wt.charCodeAt(i); while ((p = U.indexOf(b, w, pos)) >= 0 && n < 4000) { tags.push({ o: p, k: t[1], n: wt }); n++; pos = p + 2; } var pa = 0; while ((p = U.indexOf(b, wt, pa)) >= 0 && n < 4000) { tags.push({ o: p, k: t[1], n: wt }); n++; pa = p + 1; } if (n) tagCount[wt] = n; });
  tags.sort(function (a, b2) { return a.o - b2.o; });
  var groups = {}, uncls = [], seen = {}, ti = 0;
  runs.forEach(function (r) {
    var s = r.s.replace(/[\s\u0000]+$/, ''); if (s.length < 3 || seen[s] || /^C[A-Z][A-Za-z]+$/.test(s) || /^\{?\d+\.\d+/.test(s) || /^SketchUp Model/.test(s)) return;
    if (!/[A-Za-z\u00C0-\u1EFF]{3}/.test(s)) return; seen[s] = 1;
    while (ti + 1 < tags.length && tags[ti + 1].o < r.o) ti++;
    var tg = tags[ti]; if (tg && tg.o < r.o && r.o - tg.o < 400) { (groups[tg.k] = groups[tg.k] || []).push(s); } else uncls.push(s);
  });
  return { groups: groups, other: uncls, tagCount: tagCount, all: Object.keys(seen) };
}
KP.formats.skp = {
  analyze: function (b, ctx) {
    var head = U.utf16le(b, 4, 120), v = /\{(\d+)\.(\d+)\.(\d+)\}/.exec(head), maj = v ? +v[1] : null;
    ctx.meta.skpVer = v ? v[0] : null;
    if (/SketchUp Model/.test(head)) ctx.add('ok', 'skp-hdr', 'Đầu file SketchUp hợp lệ' + (v ? ', lưu bằng phiên bản ' + v[1] + '.' + v[2] + '.' + v[3] + ' (SketchUp ' + (maj >= 13 ? 2000 + maj : maj) + ')' : '')); else ctx.add('loi', 'skp-hdr', 'Đầu file không có chuỗi "SketchUp Model"');
    if (v) ctx.add('info', 'skp-ver', maj >= 21 ? 'Định dạng SketchUp 2021 trở lên (không theo đời): cần SketchUp 2021+' : 'Phải mở bằng SketchUp ' + (maj >= 13 ? 2000 + maj : maj) + ' trở lên', 'SketchUp bản cũ hơn sẽ báo "không mở được" dù file không hỏng.');
    if (b.length < 3000) ctx.add('loi', 'skp-ngan', 'File chỉ ' + b.length + ' byte: quá nhỏ cho một mô hình');
    var tz = U.zeroRun(b, true); if (tz > 256) ctx.add('loi', 'skp-0', 'Đuôi file ' + U.fmtSize(tz) + ' toàn số 0', 'SketchUp ghi dở (mất điện/ổ lỗi). Tìm .skb cạnh file hoặc AutoSave.');
    var imgs = carveImages(b, 40), tp = null; ctx.skpImgs = imgs;
    var pngs = imgs.filter(function (x) { return x.kind === 'png' && x.complete; });
    if (pngs.length) { tp = { off: pngs[0].off, end: pngs[0].end }; ctx.add('ok', 'skp-tn', 'Còn ảnh xem trước (thumbnail) nhúng trong file' + (pngs[0].w ? ' (' + pngs[0].w + '×' + pngs[0].h + ')' : '')); }
    ctx.skp = { tp: tp };
    if (imgs.length) {
      var nj = imgs.filter(function (x) { return x.kind === 'jpg'; }).length, np = imgs.length - nj, cutImgs = imgs.filter(function (x) { return !x.complete; });
      ctx.add('info', 'skp-anh', 'Tìm thấy ' + imgs.length + ' ảnh nhúng (texture/xem trước): ' + nj + ' JPEG, ' + np + ' PNG', 'Dùng được làm tài liệu đối chiếu/texture dù không mở được mô hình.');
      if (cutImgs.length) ctx.add(imgs[imgs.length - 1].end >= b.length - 16 && !imgs[imgs.length - 1].complete ? 'loi' : 'canh-bao', 'skp-cut-anh', cutImgs.length + ' ảnh nhúng không có điểm kết thúc đúng (JPEG thiếu FFD9 / PNG thiếu IEND)', imgs[imgs.length - 1].end >= b.length - 16 && !imgs[imgs.length - 1].complete ? 'Ảnh cuối chạm hết file: dấu hiệu file bị cắt cụt (suy luận; SKP không khai báo độ dài nên không kiểm được chắc chắn).' : 'Ảnh hỏng nằm giữa file: có thể do đổi byte; SKP khác vẫn có thể mở được.');
    }
    var nm = skpNames(b); ctx.skpNames = nm;
    var parts = Object.keys(nm.groups).map(function (k) { return k + ': ' + nm.groups[k].slice(0, 6).join(', ') + (nm.groups[k].length > 6 ? '… (' + nm.groups[k].length + ')' : ''); });
    if (parts.length) ctx.add('info', 'skp-ten', 'Tên đọc được (phân loại theo thẻ lớp đứng trước, SUY LUẬN): ' + parts.join(' | '), 'Chỉ là chuỗi UTF-16 tìm thấy trong byte; danh sách đầy đủ trong file .ten-doc-duoc.txt khi bấm sửa.');
    else if (nm.all.length) ctx.add('info', 'skp-ten', 'Đọc được ' + nm.all.length + ' chuỗi UTF-16 (chưa phân loại được component/vật liệu/layer): ' + nm.all.slice(0, 8).join(', '), 'SKP dùng khối nén/riêng nên tên chỉ thấy một phần.');
    ctx.add('info', 'skp-dai', 'Kích thước thực ' + U.fmtSize(b.length) + '; SKP không khai báo độ dài/tổng kiểm trong tiêu đề', 'Nên so với bản cũ hoặc file .skb: file nhỏ hơn hẳn thường là bị cắt cụt. Dấu hiệu duy nhất công cụ kiểm được là ảnh nhúng cuối file bị cụt và đuôi số 0.');
    ctx.meta.chiDoc = true;
    if (ctx.findings.some(function (f) { return f.nivel === 'loi'; })) ctx.add('info', 'skp-cuu', 'Cách cứu SKP', '1) Cạnh file tìm tên.skb (SketchUp tự sao lưu bản trước khi lưu): đổi đuôi .skb thành .skp; 2) AutoSave: Window > Preferences > General > Auto-save; thư mục Windows %LocalAppData%\\SketchUp\\SketchUp 20xx\\SketchUp\\Autosave (hoặc file AutoSave_<tên>.skp), Mac ~/Library/Application Support/SketchUp 20xx/SketchUp/; 3) mở bằng SketchUp bản MỚI hơn/ SketchUp Viewer rồi Save As; 4) File > Import hoặc Insert file hỏng vào mô hình trống; 5) bản sao lưu/phiên bản đám mây/Previous Versions của Windows; 6) lấy texture/ảnh xem trước công cụ vừa trích ra để dựng lại bằng tay. Công cụ KHÔNG tự ghi lại SKP.');
  },
  repair: function (b, ctx, out) {
    var acts = [], imgs = ctx.skpImgs || [], t = ctx.skp && ctx.skp.tp, k = 0;
    if (t) { out.push({ name: U.stem(ctx.name) + '.xem-truoc.png', bytes: U.copy(b.subarray(t.off, t.end)), mota: 'Ảnh xem trước nhúng trong SKP', tin: 70 }); acts.push('Trích ảnh xem trước (thumbnail) trong SKP để biết nội dung mô hình.'); }
    imgs.forEach(function (x) { if (k >= 12 || (t && x.off === t.off)) return; k++; out.push({ name: U.stem(ctx.name) + '.anh-nhung-' + (k < 10 ? '0' : '') + k + '.' + x.kind, bytes: U.copy(b.subarray(x.off, x.end)), mota: 'Ảnh ' + x.kind.toUpperCase() + ' nhúng trong SKP' + (x.w ? ' ' + x.w + '×' + x.h : '') + (x.complete ? '' : ' (bị cụt)'), tin: x.complete ? 60 : 25 }); });
    if (k) acts.push('Cắt ' + k + ' ảnh/texture JPEG-PNG nhúng ra file riêng (carve).');
    var nm = ctx.skpNames; if (nm && nm.all.length >= 2) { var L = ['Chuỗi UTF-16 đọc được trong ' + ctx.name, 'Phân loại theo thẻ lớp đứng ngay trước là SUY LUẬN, có thể sai.', '']; Object.keys(nm.groups).forEach(function (g) { L.push('== ' + g + ' (' + nm.groups[g].length + ') =='); nm.groups[g].slice(0, 800).forEach(function (s) { L.push(s); }); L.push(''); }); L.push('== Chưa phân loại (' + nm.other.length + ') =='); nm.other.slice(0, 1500).forEach(function (s) { L.push(s); }); out.push({ name: U.stem(ctx.name) + '.ten-doc-duoc.txt', bytes: U.utf8(L.join('\r\n') + '\r\n'), mota: 'Tên component/vật liệu/layer đọc thẳng từ byte (tham khảo)', tin: 20 }); acts.push('Liệt kê tên đọc được (' + nm.all.length + ') ra file văn bản.'); }
    if (acts.length) { out.actions = (out.actions || []).concat(acts).concat(['Không ghi lại SKP: định dạng đóng, hình học không dựng lại được. Dùng .skb/AutoSave (xem phần chẩn đoán).']); out.partial = true; }
  }
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

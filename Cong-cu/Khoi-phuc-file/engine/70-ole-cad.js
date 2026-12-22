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
  for (i = 0; i < 109; i++) { var v = U.u32(b, 76 + 4 * i); if (v !== FREE) difat.push(v); }
  var d = dif0, g = 0; while (d !== ENDC && d !== FREE && g++ < ndif + 2) { var o = 512 + d * ss; if (o + ss > b.length) break; for (i = 0; i < ss / 4 - 1; i++) { var vv = U.u32(b, o + 4 * i); if (vv !== FREE) difat.push(vv); } d = U.u32(b, o + ss - 4); }
  var fat = [], badFat = 0;
  difat.forEach(function (s) { var o = 512 + s * ss; if (o + ss > b.length) { badFat++; return; } for (var k = 0; k < ss / 4; k++) fat.push(U.u32(b, o + 4 * k)); });
  var cf = { b: b, ss: ss, ms: ms, fat: fat, nsect: nsect, cutoff: cutoff, badFat: badFat, nfat: nfat, entries: [], errs: [] };
  function chain(start) { var out = [], s = start, n = 0; while (s !== ENDC && s !== FREE && n++ < fat.length + 5) { if (s >= fat.length) { out.broken = true; break; } out.push(s); s = fat[s]; } if (s !== ENDC && !out.broken && n >= fat.length) out.broken = true; return out; }
  cf.chain = chain;
  function readSectors(list, size) { var parts = [], got = 0; for (var k = 0; k < list.length; k++) { var o = 512 + list[k] * ss; if (o >= b.length) { parts.__cut = true; break; } var e = Math.min(b.length, o + ss); parts.push(b.subarray(o, e)); got += e - o; if (e - o < ss) { parts.__cut = true; break; } } var all = U.concat(parts); all.cut = parts.__cut; return size !== undefined ? all.subarray(0, Math.min(size, all.length)) : all; }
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

/* ===== DWG ===== */
var DWGV = { AC1006: 'R10', AC1009: 'R11/R12', AC1012: 'R13', AC1014: 'R14', AC1015: 'AutoCAD 2000', AC1018: 'AutoCAD 2004', AC1021: 'AutoCAD 2007', AC1024: 'AutoCAD 2010', AC1027: 'AutoCAD 2013', AC1032: 'AutoCAD 2018 trở lên' };
KP.dwgVersion = function (c) { return DWGV[c] ? DWGV[c] + ' (' + c + ')' : 'phiên bản ' + c; };
function dwgPreview(b) {
  var ver = U.str(b, 0, 6); if (ver < 'AC1015' || b.length < 40) return null;
  var seek = U.u32(b, 13); if (!seek || seek + 30 > b.length) return null;
  var cnt = b[seek + 20]; if (cnt > 10) return null; var res = {};
  for (var i = 0; i < cnt; i++) { var o = seek + 21 + i * 9, code = b[o], pos = U.u32(b, o + 1), len = U.u32(b, o + 5); if (pos + len <= b.length && len > 0) res[code] = { pos: pos, len: len }; }
  return res;
}
KP.formats.dwg = {
  analyze: function (b, ctx) {
    var ver = U.str(b, 0, 6); ctx.meta.dwgVer = ver;
    ctx.add('ok', 'dwg-ver', 'Phiên bản ' + (DWGV[ver] || ver));
    if (!DWGV[ver]) ctx.add('canh-bao', 'dwg-ver-la', 'Mã phiên bản ' + ver + ' lạ (mới hơn công cụ biết?)');
    if (b.length < 4096) ctx.add('loi', 'dwg-ngan', 'File DWG chỉ ' + b.length + ' byte: quá nhỏ cho một bản vẽ, nhiều khả năng bị cắt/ghi dở');
    var tz = U.zeroRun(b, true); if (tz > 512) ctx.add('loi', 'dwg-0', 'Đuôi file có ' + U.fmtSize(tz) + ' toàn số 0', 'DWG ghi dở thường để lại đuôi số 0. AutoCAD sẽ báo lỗi khi mở; thử RECOVER, hoặc tên.bak / .sv$.');
    if (/^AC10(12|14|15)$/.test(ver) && b.length > 0x19) { var nrec = U.u32(b, 0x15), mx = 0; if (nrec > 0 && nrec <= 16 && b.length >= 0x19 + nrec * 9) { for (var ri = 0; ri < nrec; ri++) { var ro = 0x19 + ri * 9, end = U.u32(b, ro + 1) + U.u32(b, ro + 5); if (end > mx) mx = end; } if (mx > b.length) ctx.add('loi', 'dwg-cut', 'Bảng vị trí các phần (section locator) báo file phải dài ít nhất ' + U.fmtSize(mx) + ' nhưng file chỉ ' + U.fmtSize(b.length) + ': mất ' + U.fmtSize(mx - b.length) + ' ở cuối', 'File bị cắt/ghi dở. Thử RECOVER trong AutoCAD, tìm .bak/.sv$ hoặc bản sao lưu.'); else ctx.add('ok', 'dwg-dai', 'Độ dài file khớp bảng vị trí các phần (bản AC1015 trở xuống)'); } }
    var pv = dwgPreview(b); ctx.dwgPv = pv;
    if (pv && (pv[2] || pv[6])) ctx.add('ok', 'dwg-pv', 'Còn ảnh xem trước nhúng trong file (đầu file đọc được)'); else if (ver >= 'AC1015') ctx.add('info', 'dwg-pv', 'Không đọc được ảnh xem trước nhúng');
    if (ver >= 'AC1018') ctx.add('info', 'dwg-kt', 'DWG 2004+ mã hóa/nén phần thân; công cụ không kiểm được từng đối tượng bên trong. Chỉ AutoCAD (RECOVER/AUDIT) hoặc ODA/RealDWG xác nhận được toàn vẹn.');
    ctx.meta.chiDoc = true;
  },
  repair: function (b, ctx, out) {
    var pv = ctx.dwgPv; if (!pv) return;
    if (pv[6]) { var d = b.subarray(pv[6].pos, pv[6].pos + pv[6].len); out.push({ name: U.stem(ctx.name) + '.xem-truoc.png', bytes: U.copy(d), mota: 'Ảnh xem trước nhúng trong DWG', tin: 60 }); }
    else if (pv[2]) { var dib = b.subarray(pv[2].pos, pv[2].pos + pv[2].len), hdr = new Uint8Array(14); hdr[0] = 0x42; hdr[1] = 0x4D; U.w32(hdr, 2, dib.length + 14); var bpp = U.u16(dib, 14), nc = U.u32(dib, 32) || (bpp <= 8 ? 1 << bpp : 0); U.w32(hdr, 10, 14 + U.u32(dib, 0) + nc * 4); out.push({ name: U.stem(ctx.name) + '.xem-truoc.bmp', bytes: U.concat([hdr, dib]), mota: 'Ảnh xem trước nhúng trong DWG', tin: 60 }); }
    if (out.length) { out.actions = (out.actions || []).concat(['Trích ảnh xem trước từ vùng preview của DWG (không sửa bản vẽ).']); out.partial = true; }
  }
};


/* ===== Rhino 3DM: chỉ nhận diện + kiểm đuôi số 0 (cấu trúc chunk kín, không xác nhận được bên trong) ===== */
KP.formats.r3dm = { analyze: function (b, ctx) {
  ctx.add('ok', 'r3dm-ver', 'Rhino 3DM ' + U.str(b, 24, 8).trim()); var tz = U.zeroRun(b, true);
  if (tz > 512) ctx.add('loi', 'r3dm-0', 'Đuôi file có ' + U.fmtSize(tz) + ' toàn số 0', 'Ghi dở/lỗi ổ. Thử mở bằng Rhino (có tự khôi phục), file .3dm.bak hoặc thư mục Autosave.');
  ctx.add('info', 'r3dm-kt', 'Công cụ chưa kiểm được từng đối tượng trong 3DM', 'Chỉ Rhino (hoặc openNURBS) xác nhận được toàn vẹn. Tìm bản .3dm.bak cạnh file.'); ctx.meta.chiDoc = true; } };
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

/* ===== DXF ===== */
KP.formats.dxf = {
  analyze: function (b, ctx) {
    if (U.startsWith(b, U.ascii('AutoCAD Binary DXF'))) { ctx.add('info', 'dxf-nhi-phan', 'DXF nhị phân: công cụ chỉ kiểm phần đầu', 'Mở bằng AutoCAD/viewer để xác nhận.'); return; }
    var txt = U.latin1(b), lines = txt.split(/\r?\n/), n = lines.length, sec = 0, secOpen = null, eof = false, bad = -1, lastEnt = -1, nul = U.indexOf(b, [0], 0) >= 0, ents = 0, sections = [];
    if (lines.length && lines[lines.length - 1] === '') n--;
    for (var i = 0; i + 1 < n; i += 2) {
      var code = lines[i].trim(), val = lines[i + 1].trim();
      if (!/^-?\d{1,4}$/.test(code)) { bad = i; break; }
      if (code === '0') { if (val === 'SECTION') secOpen = true; else if (val === 'ENDSEC') secOpen = false; else if (val === 'EOF') { eof = true; break; } else { lastEnt = i; ents++; } }
      if (code === '2' && secOpen === true && i >= 2 && lines[i - 2].trim() === '0' && lines[i - 1].trim() === 'SECTION') sections.push(val);
    }
    ctx.dxf = { n: n, bad: bad, eof: eof, secOpen: secOpen, lastEnt: lastEnt, lines: lines, nul: nul };
    ctx.meta.soDoiTuong = ents; ctx.meta.cacPhan = sections.join(',');
    var av = /\$ACADVER\s*[\r\n]+\s*1\s*[\r\n]+\s*(AC\d+)/.exec(txt); if (av) ctx.add('info', 'dxf-ver', 'Phiên bản ' + (DWGV[av[1]] || av[1]));
    if (nul) ctx.add('loi', 'dxf-nul', 'Có byte NUL (0x00) trong file chữ: DXF bị ghi đè/hỏng ổ', 'Phần mềm CAD sẽ dừng ở chỗ này.');
    if (bad >= 0) ctx.add('loi', 'dxf-cap', 'Cặp mã/giá trị bị lệch tại dòng ' + (bad + 1) + ': "' + lines[bad].slice(0, 30) + '"', 'Cấu trúc DXF phải là từng cặp (mã nhóm, giá trị). Công cụ cắt trước chỗ lỗi.');
    if (!eof) ctx.add('loi', 'dxf-eof', 'Thiếu dòng "0 / EOF" cuối file' + (secOpen ? ' và phần SECTION chưa đóng' : ''), 'File bị cắt cụt. Công cụ cắt thực thể dở dang và đóng ENDSEC + EOF.'); else ctx.add('ok', 'dxf-eof', 'Có EOF; ' + ents + ' thực thể/đối tượng, các phần: ' + sections.join(', '));
  },
  repair: function (b, ctx, out) {
    var d = ctx.dxf; if (!d || (d.eof && d.bad < 0 && !d.nul)) return;
    var lines = d.lines, end = d.bad >= 0 ? d.bad : d.n - (d.n % 2); var keep = lines.slice(0, end);
    if (!d.eof || d.bad >= 0) { // cắt thực thể dở: lùi tới cặp "0 <loại>" cuối cùng
      var j = keep.length - 2; while (j >= 0 && !(keep[j].trim() === '0' && keep[j + 1] !== undefined)) j -= 2;
      if (j >= 0 && keep[j + 1].trim() !== 'EOF' && keep[j + 1].trim() !== 'ENDSEC' && keep[j + 1].trim() !== 'SECTION') keep = keep.slice(0, j);
    }
    var secOpen = false; for (var i = 0; i + 1 < keep.length; i += 2) if (keep[i].trim() === '0') { var v = keep[i + 1].trim(); if (v === 'SECTION') secOpen = true; else if (v === 'ENDSEC') secOpen = false; else if (v === 'EOF') { keep = keep.slice(0, i); break; } }
    var txt = keep.join('\r\n').replace(/\u0000/g, '') + '\r\n'; if (secOpen) txt += '  0\r\nENDSEC\r\n'; txt += '  0\r\nEOF\r\n';
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.dxf', bytes: U.fromLatin1(txt), mota: 'DXF cắt thực thể dở dang, đóng ENDSEC/EOF', tin: 70 });
    out.actions = (out.actions || []).concat(['Cắt tại thực thể hợp lệ cuối cùng, bỏ byte NUL, thêm ' + (secOpen ? 'ENDSEC và ' : '') + 'EOF; phần phía sau chỗ hỏng bị mất.']); out.partial = true;
  }
};

/* ===== SKP ===== */
KP.formats.skp = {
  analyze: function (b, ctx) {
    var head = U.utf16le(b, 4, 120), v = /\{(\d+)\.(\d+)\.(\d+)\}/.exec(head), maj = v ? +v[1] : null;
    ctx.meta.skpVer = v ? v[0] : null;
    if (/SketchUp Model/.test(head)) ctx.add('ok', 'skp-hdr', 'Đầu file SketchUp hợp lệ' + (v ? ', lưu bằng phiên bản ' + v[1] + '.' + v[2] + '.' + v[3] + ' (SketchUp ' + (maj >= 17 ? (2000 + maj) : (maj >= 8 ? 'ver ' + maj : maj)) + ')' : '')); else ctx.add('loi', 'skp-hdr', 'Đầu file không có chuỗi "SketchUp Model"');
    if (v) ctx.add('info', 'skp-ver', 'Phải mở bằng SketchUp ' + (maj >= 17 ? 2000 + maj : maj) + ' trở lên', 'SketchUp bản cũ hơn sẽ báo "không mở được" dù file không hỏng.');
    if (b.length < 3000) ctx.add('loi', 'skp-ngan', 'File chỉ ' + b.length + ' byte: quá nhỏ cho một mô hình');
    var tz = U.zeroRun(b, true); if (tz > 256) ctx.add('loi', 'skp-0', 'Đuôi file ' + U.fmtSize(tz) + ' toàn số 0', 'SketchUp ghi dở (mất điện/ổ lỗi). Tìm .skb cạnh file hoặc AutoSave.');
    var p = U.indexOf(b, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0), tp = null; if (p >= 0) { var c = pngChunksLite(b, p); if (c) { tp = { off: p, end: c }; ctx.add('ok', 'skp-tn', 'Còn ảnh xem trước (thumbnail) nhúng trong file'); } }
    ctx.skp = { tp: tp }; ctx.meta.chiDoc = true;
    ctx.add('info', 'skp-kt', 'SKP là định dạng đóng: công cụ không dựng lại được hình học. Có thể cứu bằng .skb, AutoSave, hoặc mở bằng SketchUp mới hơn rồi Save as.');
  },
  repair: function (b, ctx, out) {
    var t = ctx.skp && ctx.skp.tp; if (!t) return;
    out.push({ name: U.stem(ctx.name) + '.xem-truoc.png', bytes: U.copy(b.subarray(t.off, t.end)), mota: 'Ảnh xem trước nhúng trong SKP', tin: 70 });
    out.actions = (out.actions || []).concat(['Trích ảnh xem trước (thumbnail) trong SKP để biết nội dung mô hình.']); out.partial = true;
  }
};
function pngChunksLite(b, p) { var q = p + 8; for (var n = 0; n < 200 && q + 12 <= b.length; n++) { var len = U.be32(b, q), t = U.str(b, q + 4, 4); if (!/^[A-Za-z]{4}$/.test(t)) return 0; q += 12 + len; if (t === 'IEND') return q; } return 0; }
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

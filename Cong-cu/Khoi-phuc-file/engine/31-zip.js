(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
var METHODS_OK = { 0: 1, 8: 1, 9: 1, 12: 1, 14: 1, 93: 1, 95: 1, 98: 1, 99: 1 };
function plausibleName(b, o, n) {
  if (n < 1 || n > 512 || o + n > b.length) return false;
  for (var i = 0; i < n; i++) { var c = b[o + i]; if (c < 32 || c === 127) return false; }
  return true;
}
/* Đọc thư mục trung tâm nếu còn nguyên. Trả null nếu hỏng. */
function readCentral(b) {
  var e = U.lastIndexOf(b, [0x50, 0x4B, 5, 6], b.length - 22);
  if (e < 0 || b.length - e < 22) return null;
  var total = U.u16(b, e + 10), cdSize = U.u32(b, e + 12), cdOff = U.u32(b, e + 16);
  if (cdOff + cdSize > e + 1 || cdOff >= b.length) {
    // có thể file bị gắn rác phía trước: thử dịch offset
    var shift = e - cdSize - cdOff; if (shift < 0 || shift > b.length) return null; cdOff += shift; var sh = shift;
  }
  var p = cdOff, list = [];
  var shift2 = (typeof sh !== 'undefined') ? sh : 0;
  for (var i = 0; i < total; i++) {
    if (p + 46 > b.length || U.u32(b, p) !== 0x02014B50) return { list: list, complete: false, eocd: e, total: total };
    var nlen = U.u16(b, p + 28), elen = U.u16(b, p + 30), clen = U.u16(b, p + 32);
    if (!plausibleName(b, p + 46, nlen)) return { list: list, complete: false, eocd: e, total: total };
    list.push({ name: U.fromUtf8(b.subarray(p + 46, p + 46 + nlen)), flags: U.u16(b, p + 8), method: U.u16(b, p + 10), time: U.u16(b, p + 12), date: U.u16(b, p + 14), crc: U.u32(b, p + 16), csize: U.u32(b, p + 20), usize: U.u32(b, p + 24), lh: U.u32(b, p + 42) + shift2, cd: true });
    p += 46 + nlen + elen + clen;
  }
  return { list: list, complete: true, eocd: e, total: total };
}
/* Quét từng tiêu đề cục bộ PK\3\4 (khi thư mục trung tâm mất). */
function scanLocal(b, maxEntries) {
  var out = [], p = 0, sig = [0x50, 0x4B, 3, 4];
  while (out.length < (maxEntries || 100000)) {
    p = U.indexOf(b, sig, p); if (p < 0) break;
    var flags = U.u16(b, p + 6), method = U.u16(b, p + 8), nlen = U.u16(b, p + 26), elen = U.u16(b, p + 28);
    if (p + 30 + nlen > b.length || !plausibleName(b, p + 30, nlen) || !METHODS_OK[method] || U.u16(b, p + 4) > 100) { p++; continue; }
    out.push({ name: U.fromUtf8(b.subarray(p + 30, p + 30 + nlen)), flags: flags, method: method, time: U.u16(b, p + 10), date: U.u16(b, p + 12), crc: U.u32(b, p + 14), csize: U.u32(b, p + 18), usize: U.u32(b, p + 22), lh: p, cd: false });
    p += 30 + nlen + elen;
  }
  return out;
}
/* Với mỗi mục: xác định vùng dữ liệu, giải nén thử, tính CRC thật. */
function inspect(b, e, keep) {
  var lh = e.lh, res = { name: e.name, method: e.method, flags: e.flags, time: e.time, date: e.date, hdrCrc: e.crc, status: 'ok', note: '' };
  if (lh + 30 > b.length || U.u32(b, lh) !== 0x04034B50) { res.status = 'mat'; res.note = 'mất tiêu đề dữ liệu'; return res; }
  var nlen = U.u16(b, lh + 26), elen = U.u16(b, lh + 28), d0 = lh + 30 + nlen + elen;
  res.dataOff = d0; res.declU = e.usize || 0;
  if (d0 > b.length) { res.status = 'mat'; res.note = 'file cụt trước phần dữ liệu'; return res; }
  var dir = /\/$/.test(e.name);
  if (dir) { res.csize = 0; res.usize = 0; res.crc = 0; res.raw = new Uint8Array(0); res.data = res.raw; res.method = 0; return res; }
  var m = e.method, flags = e.flags;
  if (e.flags & 1) { res.status = 'mahoa'; res.note = 'mục có mật khẩu'; res.csize = e.csize; res.crc = e.crc; res.usize = e.usize; res.raw = b.subarray(d0, d0 + e.csize); return res; }
  if (m === 0) {
    var cs = e.csize;
    if (!cs && (flags & 8)) { var nx = d0; var cand = U.indexOf(b, [0x50, 0x4B, 1, 2], d0); var cand2 = U.indexOf(b, [0x50, 0x4B, 3, 4], d0); var cand3 = U.indexOf(b, [0x50, 0x4B, 7, 8], d0); var arr = [cand, cand2, cand3].filter(function (x) { return x >= 0; }); nx = arr.length ? Math.min.apply(null, arr) : b.length; cs = nx - d0; }
    var avail = Math.min(cs, b.length - d0), data = b.subarray(d0, d0 + avail);
    res.csize = avail; res.usize = avail; res.data = data; res.raw = data; res.crc = U.crc32(data);
    if (avail < cs) { res.status = 'cut'; res.note = 'bị cắt, còn ' + avail + '/' + cs + ' byte'; }
    else if (e.crc && !(flags & 8) && e.crc !== res.crc) { res.status = 'badcrc'; res.note = 'CRC không khớp (dữ liệu bị đổi bit)'; }
    return res;
  }
  if (m === 8) {
    var r = KP.inflateRaw(b, d0);
    res.data = r.out; res.usize = r.out.length; res.crc = U.crc32(r.out);
    if (r.complete) {
      res.csize = r.end - d0; res.raw = b.subarray(d0, r.end);
      if (e.cd && e.csize && e.csize !== res.csize && !(flags & 8)) { res.note = 'kích thước nén lệch (header ' + e.csize + ' / thực ' + res.csize + ')'; }
      var want = e.crc; if (!want && (flags & 8)) { var dd = r.end; if (U.u32(b, dd) === 0x08074B50) dd += 4; want = U.u32(b, dd); }
      if (want && want !== res.crc && (!(flags & 8) || U.u32(b, r.end) === 0x08074B50 || true) && e.cd !== false) { if (want !== res.crc) { res.status = 'badcrc'; res.note = (res.note ? res.note + '; ' : '') + 'CRC không khớp (nội dung bị đổi bit)'; } }
      else if (want && want !== res.crc) { res.status = 'badcrc'; res.note = 'CRC không khớp'; }
    } else {
      res.csize = Math.min(e.csize || (b.length - d0), b.length - d0); res.raw = b.subarray(d0, d0 + res.csize);
      res.status = r.out.length ? 'cut' : 'bad'; res.note = (r.error === 'eof' ? 'luồng nén bị cắt cụt' : 'luồng nén hỏng (' + r.error + ')') + ', giải được ' + r.out.length + ' byte';
    }
    if (!keep) { res.dataLen = res.data.length; }
    return res;
  }
  // phương pháp khác (AES, bzip2, lzma...): không kiểm được
  res.csize = e.csize; res.usize = e.usize; res.crc = e.crc; res.raw = b.subarray(d0, Math.min(b.length, d0 + e.csize)); res.status = 'la'; res.note = 'phương pháp nén ' + m + ' (sao chép nguyên, chưa kiểm)';
  return res;
}
function load(b, keep) {
  var cen = readCentral(b), mode, ents, notes = [];
  if (cen && cen.complete) { mode = 'cd'; ents = cen.list; }
  else {
    var loc = scanLocal(b);
    if (cen && cen.list.length >= loc.length) { mode = 'cd-phan'; ents = cen.list; notes.push('thư mục trung tâm đọc được ' + cen.list.length + '/' + cen.total + ' mục'); }
    else { mode = 'local'; ents = loc; notes.push(cen ? 'thư mục trung tâm hỏng, quét tiêu đề cục bộ' : 'mất thư mục trung tâm (EOCD), quét tiêu đề cục bộ'); }
  }
  var out = [];
  for (var i = 0; i < ents.length; i++) out.push(inspect(b, ents[i], keep));
  return { mode: mode, entries: out, notes: notes, eocd: cen ? cen.eocd : -1, cenTotal: cen ? cen.total : 0 };
}
function ooxmlKind(names) {
  var s = names.join('\n');
  if (/^word\//m.test(s)) return 'docx';
  if (/^xl\//m.test(s)) return 'xlsx';
  if (/^ppt\//m.test(s)) return 'pptx';
  return null;
}
KP.zipNames = function (b) {
  var cen = readCentral(b), l = (cen ? cen.list : []);
  if (!l.length) l = scanLocal(b, 400);
  return l.map(function (x) { return x.name; });
};
KP.zipKind = function (b, name, r) {
  var names = KP.zipNames(b), k = ooxmlKind(names), ext = U.extOf(name);
  if (k) return r(k);
  if (names.indexOf('mimetype') >= 0) return r('zip', 'OpenDocument');
  if (!names.length) {
    var kk = KP.extNhom(ext); if (kk && (kk.id === 'docx' || kk.id === 'xlsx' || kk.id === 'pptx')) return r(kk.id, 'Không đọc được tên mục; đoán theo đuôi .' + ext, false);
  }
  return r('zip');
};
/* ---- Ghi ZIP ---- */
function writeZip(items) {
  var parts = [], cd = [], off = 0;
  items.forEach(function (it) {
    var nm = U.utf8(it.name), data = it.raw, nonAscii = nm.length !== it.name.length;
    var lh = new Uint8Array(30 + nm.length);
    U.w32(lh, 0, 0x04034B50); U.w16(lh, 4, 20); U.w16(lh, 6, nonAscii ? 0x0800 : 0); U.w16(lh, 8, it.method);
    U.w16(lh, 10, it.time || 0x6000); U.w16(lh, 12, it.date || 0x5821); U.w32(lh, 14, it.crc); U.w32(lh, 18, data.length); U.w32(lh, 22, it.usize); U.w16(lh, 26, nm.length); U.w16(lh, 28, 0);
    lh.set(nm, 30);
    var c = new Uint8Array(46 + nm.length);
    U.w32(c, 0, 0x02014B50); U.w16(c, 4, 20); U.w16(c, 6, 20); U.w16(c, 8, nonAscii ? 0x0800 : 0); U.w16(c, 10, it.method);
    U.w16(c, 12, it.time || 0x6000); U.w16(c, 14, it.date || 0x5821); U.w32(c, 16, it.crc); U.w32(c, 20, data.length); U.w32(c, 24, it.usize); U.w16(c, 28, nm.length);
    U.w32(c, 42, off); c.set(nm, 46);
    cd.push(c); parts.push(lh, data); off += lh.length + data.length;
  });
  var cdStart = off, cdLen = 0; cd.forEach(function (c) { parts.push(c); cdLen += c.length; });
  var e = new Uint8Array(22); U.w32(e, 0, 0x06054B50); U.w16(e, 8, items.length); U.w16(e, 10, items.length); U.w32(e, 12, cdLen); U.w32(e, 16, cdStart);
  parts.push(e); return U.concat(parts);
}
var CT = {
  docx: { main: '/word/document.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml', rel: 'word/document.xml' },
  xlsx: { main: '/xl/workbook.xml', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml', rel: 'xl/workbook.xml' },
  pptx: { main: '/ppt/presentation.xml', type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml', rel: 'ppt/presentation.xml' }
};
var PART_TYPES = [
  [/^\/word\/styles\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml'],
  [/^\/word\/settings\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml'],
  [/^\/word\/numbering\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml'],
  [/^\/word\/fontTable\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml'],
  [/^\/word\/footnotes\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml'],
  [/^\/word\/header\d*\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml'],
  [/^\/word\/footer\d*\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml'],
  [/^\/word\/theme\/theme\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.theme+xml'],
  [/^\/xl\/worksheets\/sheet\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'],
  [/^\/xl\/sharedStrings\.xml$/, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml'],
  [/^\/xl\/styles\.xml$/, 'application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml'],
  [/^\/xl\/theme\/theme\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.theme+xml'],
  [/^\/ppt\/slides\/slide\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml'],
  [/^\/ppt\/slideMasters\/slideMaster\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml'],
  [/^\/ppt\/slideLayouts\/slideLayout\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml'],
  [/^\/ppt\/theme\/theme\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.theme+xml'],
  [/^\/ppt\/notesSlides\/notesSlide\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml'],
  [/^\/ppt\/notesMasters\/notesMaster\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml'],
  [/^\/ppt\/handoutMasters\/handoutMaster\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.handoutMaster+xml'],
  [/^\/ppt\/presProps\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.presProps+xml'],
  [/^\/ppt\/viewProps\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml'],
  [/^\/ppt\/tableStyles\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml'],
  [/^\/ppt\/comments\/comment\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.presentationml.comments+xml'],
  [/^\/word\/endnotes\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml'],
  [/^\/word\/webSettings\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.webSettings+xml'],
  [/^\/word\/comments\.xml$/, 'application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml'],
  [/^\/xl\/calcChain\.xml$/, 'application/vnd.openxmlformats-officedocument.spreadsheetml.calcChain+xml'],
  [/^\/xl\/drawings\/drawing\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.drawing+xml'],
  [/^\/xl\/charts\/chart\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml'],
  [/^\/xl\/tables\/table\d+\.xml$/, 'application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml'],
  [/^\/docProps\/core\.xml$/, 'application/vnd.openxmlformats-package.core-properties+xml'],
  [/^\/docProps\/app\.xml$/, 'application/vnd.openxmlformats-officedocument.extended-properties+xml']
];
function synthContentTypes(kind, names) {
  var s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="emf" ContentType="image/x-emf"/><Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.oleObject"/>';
  var c = CT[kind]; s += '<Override PartName="' + c.main + '" ContentType="' + c.type + '"/>';
  names.forEach(function (n) { var pn = '/' + n; if (pn === c.main) return; for (var i = 0; i < PART_TYPES.length; i++) if (PART_TYPES[i][0].test(pn)) { s += '<Override PartName="' + pn + '" ContentType="' + PART_TYPES[i][1] + '"/>'; break; } });
  return s + '</Types>';
}
function synthRootRels(kind) {
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="' + CT[kind].rel + '"/></Relationships>';
}
KP.zip = {
  load: load, writeZip: writeZip, readCentral: readCentral, scanLocal: scanLocal, ooxmlKind: ooxmlKind, synthContentTypes: synthContentTypes, synthRootRels: synthRootRels, CT: CT
};
var XMLISH = /\.(xml|rels|vml|svg|html|htm|dae|kml)$/i;
KP.zip.isXml = function (name) { return XMLISH.test(name); };

/* ---- Phân tích + sửa ZIP/Office ---- */
KP.formats = KP.formats || {};
function analyzeZip(b, ctx) {
  var z = load(b, false), ents = z.entries, kind = ctx.det.id;
  ctx.zip = z;
  var bad = ents.filter(function (e) { return e.status === 'cut' || e.status === 'bad' || e.status === 'mat' || e.status === 'badcrc'; });
  var okN = ents.filter(function (e) { return e.status === 'ok' || e.status === 'la'; }).length;
  ctx.meta.soMuc = ents.length; ctx.meta.mucHong = bad.length;
  if (z.mode === 'cd') ctx.add('ok', 'zip-cd', 'Thư mục trung tâm ZIP đọc được (' + ents.length + ' mục)');
  else ctx.add('loi', 'zip-cd', 'Thư mục trung tâm ZIP bị mất/hỏng', z.notes.join('; ') + '. File thường bị cắt cụt (tải/sao chép dở) nên phần cuối mất. Công cụ quét lại từng mục để dựng lại.');
  if (!ents.length) { ctx.add('loi', 'zip-rong', 'Không tìm thấy mục nào trong ZIP', 'Có thể đã bị mã hóa hoặc ghi đè phần đầu.'); return; }
  bad.forEach(function (e) { ctx.add(e.status === 'badcrc' ? 'canh-bao' : 'loi', 'zip-muc', 'Mục "' + e.name + '": ' + e.note); });
  ents.forEach(function (e) { if (e.status === 'mahoa') ctx.add('canh-bao', 'zip-mahoa', 'Mục "' + e.name + '" có mật khẩu'); });
  if (okN === ents.length && z.mode === 'cd') ctx.add('ok', 'zip-noidung', 'Tất cả ' + ents.length + ' mục giải nén được và khớp CRC');
  var names = ents.map(function (e) { return e.name; });
  if (kind === 'docx' || kind === 'xlsx' || kind === 'pptx') {
    var need = { docx: ['[Content_Types].xml', '_rels/.rels', 'word/document.xml'], xlsx: ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml'], pptx: ['[Content_Types].xml', '_rels/.rels', 'ppt/presentation.xml'] }[kind];
    var miss = need.filter(function (n) { return names.indexOf(n) < 0; });
    if (miss.length) ctx.add('loi', 'office-thieu', 'Thiếu phần bắt buộc của ' + KP.types[kind].nhan + ': ' + miss.join(', '), 'Word/Excel/PowerPoint sẽ báo "file hỏng". Công cụ có thể dựng lại [Content_Types].xml và _rels/.rels, nhưng phần nội dung chính mất thì chỉ cứu được phần còn lại.');
    else ctx.add('ok', 'office-bat-buoc', 'Đủ các phần bắt buộc của ' + KP.types[kind].nhan);
    // kiểm XML từng phần
    var xmlBad = [];
    ents.forEach(function (e) {
      if (!XMLISH.test(e.name) || !e.data || (e.status !== 'ok' && e.status !== 'badcrc')) return;
      var chk = KP.xml.check(U.fromUtf8(e.data));
      if (!chk.ok) xmlBad.push(e.name + ' (' + (chk.err ? chk.err.msg : 'thẻ chưa đóng') + ')');
    });
    if (xmlBad.length) ctx.add('loi', 'office-xml', 'XML bị lỗi cấu trúc: ' + xmlBad.slice(0, 5).join('; '), 'Đây là lý do Office báo hỏng dù ZIP còn nguyên. Công cụ cắt phần lỗi và đóng thẻ lại.');
    else if (ents.some(function (e) { return XMLISH.test(e.name); })) ctx.add('ok', 'office-xml', 'Các phần XML đều đúng cấu trúc');
    ctx.meta.xmlLoi = xmlBad.length;
  }
  ctx.zipNames = names;
}
function officeText(parts, kind) { // chữ thuần của Word/Excel/PowerPoint để giữ lại phòng khi file vẫn không mở được
  function dec(t) { return t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
  function xml(n) { return parts[n] && parts[n].data ? U.fromUtf8(parts[n].data) : ''; }
  function grab(x, tag) { var re = new RegExp('<' + tag + '(?:\\s[^>]*)?>([^<]*)</' + tag + '>', 'g'), m, r = []; while ((m = re.exec(x))) r.push(dec(m[1])); return r; }
  var out = [];
  if (kind === 'docx') xml('word/document.xml').split(/<\/w:p>/).forEach(function (pp) { var t = grab(pp, 'w:t').join(''); if (t.trim()) out.push(t); });
  else if (kind === 'xlsx') {
    var ss = grab(xml('xl/sharedStrings.xml'), 't');
    Object.keys(parts).filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort().forEach(function (n) {
      var rows = [], x = xml(n), re = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, m, cur = [], last = '';
      var rr = /<row\b[^>]*>([\s\S]*?)(?:<\/row>|$)/g, rm;
      while ((rm = rr.exec(x))) { cur = []; re.lastIndex = 0; var body = rm[1]; while ((m = re.exec(body))) { var a = m[1], inner = m[2] || '', v = /<v>([^<]*)<\/v>/.exec(inner), it = grab(inner, 't').join(''); var val = it || (v ? (/t="s"/.test(a) ? (ss.length ? (ss[+v[1]] || '') : '[chuỗi #' + v[1] + ']') : dec(v[1])) : ''); cur.push(val); } if (cur.join('').trim()) rows.push(cur.join('\t')); }
      if (rows.length) out.push('--- ' + n.replace(/^xl\/worksheets\//, '') + ' ---\n' + rows.join('\n'));
    });
    if (!out.length) out = ss.filter(function (t) { return t.trim(); });
  }
  else if (kind === 'pptx') Object.keys(parts).filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); }).sort(function (a, c) { return parseInt(a.replace(/\D/g, '')) - parseInt(c.replace(/\D/g, '')); }).forEach(function (n) { var t = grab(xml(n), 'a:t').filter(function (x) { return x.trim(); }); if (t.length) out.push('--- Slide ' + n.replace(/\D/g, '') + ' ---\n' + t.join('\n')); });
  return out.join('\n');
}
function repairZip(b, ctx, out) {
  var z = ctx.zip || load(b, true), ents = z.entries, kind = ctx.det.id, parts = {}, order = [], rep = [], lost = [], partial = [], fixedXml = [], enc = 0;
  ents.forEach(function (e) {
    if (e.status === 'mat' || e.status === 'bad') { lost.push(e.name); return; }
    if (e.status === 'mahoa') enc++;
    var p = { e: e, data: e.data || e.raw, dirty: false, name: e.name };
    var isXml = XMLISH.test(e.name) && e.data;
    if (e.status === 'cut') { partial.push(e.name); p.dirty = true; }
    if (e.status === 'badcrc') { rep.push(e.name); p.dirty = true; }
    if (isXml && (e.status === 'ok' || e.status === 'badcrc' || e.status === 'cut')) {
      var cutG = false, txt = U.fromUtf8(e.data); if (e.status !== 'ok') { var gi = txt.search(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/); if (gi >= 0) { var gl = txt.lastIndexOf('>', gi); txt = txt.slice(0, gl > 0 ? gl + 1 : 0); cutG = true; partial.push(e.name + ' (cắt tại chỗ dữ liệu bắt đầu rác)'); } } if (e.status !== 'ok' && /^xl\/worksheets\/sheet\d+\.xml$/.test(e.name)) { // ô số có giá trị không phải số = dữ liệu nén đã ra rác: cắt từ hàng đó
        var bad = -1, cre = /<c\b([^>]*)>([\s\S]*?)(?:<\/c>|$)/g, cm; while ((cm = cre.exec(txt))) { var cr2 = /\br="([^"]*)"/.exec(cm[1]); if (cr2 && (!/^[A-Z]{1,3}[1-9]\d*$/.test(cr2[1]) || +cr2[1].replace(/^[A-Z]+/, '') > 1048576)) { bad = cm.index; break; } if (/\bt="(s|str|inlineStr|b|e|d)"/.test(cm[1])) continue; var vm = /<v>([^<]*)(<\/v>)?/.exec(cm[2]); if (vm && (vm[1] !== '' || vm[2]) && (!vm[2] && cm[2].length > vm.index + 3 + vm[1].length || vm[1] !== '' && !/^-?\d+(\.\d+)?([eE][-+]?\d+)?$/.test(vm[1]))) { bad = cm.index; break; } }
        var rrx = /<row\b[^>]*\br="([^"]*)"/g, rrm; while ((rrm = rrx.exec(txt))) { if ((!/^[1-9]\d*$/.test(rrm[1]) || +rrm[1] > 1048576) && (bad < 0 || rrm.index < bad)) { bad = rrm.index; break; } }
        if (bad >= 0) { var rp = txt.lastIndexOf('<row', bad); if (rp > 0) { txt = txt.slice(0, rp); partial.push(e.name + ' (cắt từ hàng có giá trị số hỏng)'); } }
      }
      var cl = KP.xml.close(txt, e.status === 'badcrc' && e.method === 8);
      if (e.status !== 'ok') { var fpx = KP.xml.fixPrefix(cl.changed ? cl.text : txt); if (fpx.drops) { cl = { changed: true, text: fpx.text, drops: (cl.drops || 0) + fpx.drops }; } }
      var bodyX = (cl.changed ? cl.text : txt).replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->/g, '').trim(); if (!/^<[A-Za-z_]/.test(bodyX)) { lost.push(e.name + ' (XML hỏng hết, không còn phần tử nào)'); return; }
      if (!cl.changed && cutG) { cl = { changed: true, text: txt, drops: 0 }; }
      if (cl.changed) { p.data = U.utf8(cl.text); p.dirty = true; fixedXml.push(e.name + (cl.drops ? ' (bỏ ' + cl.drops + ' đoạn hỏng)' : '')); }
    }
    if (!(e.name in parts)) order.push(e.name); parts[e.name] = p;
  });
  var names = Object.keys(parts), ok = kind === 'docx' || kind === 'xlsx' || kind === 'pptx', added = [], log = [];
  if (!ok) { var k2 = ooxmlKind(names); if (k2 && /\.(docx|xlsx|pptx)$/i.test(ctx.name)) { ok = true; kind = k2; } }
  if (ok) {
    if (!parts['[Content_Types].xml']) { parts['[Content_Types].xml'] = { data: U.utf8(synthContentTypes(kind, names)), dirty: true }; order.unshift('[Content_Types].xml'); added.push('[Content_Types].xml'); }
    if (!parts['_rels/.rels']) { parts['_rels/.rels'] = { data: U.utf8(synthRootRels(kind)), dirty: true }; order.splice(1, 0, '_rels/.rels'); added.push('_rels/.rels'); }
    if (parts['_rels/.rels'] && parts['_rels/.rels'].data && !/relationships\/officeDocument"/.test(U.fromUtf8(parts['_rels/.rels'].data))) { parts['_rels/.rels'] = { data: U.utf8(synthRootRels(kind)), dirty: true }; log.push('Dựng lại _rels/.rels (bản cũ mất quan hệ tới phần chính nên Office không mở được).'); }
    var declN = 0; try { var dpn = kind === 'pptx' ? 'ppt/presentation.xml' : kind === 'xlsx' ? 'xl/workbook.xml' : null, dpd = dpn && parts[dpn] && parts[dpn].data ? U.fromUtf8(parts[dpn].data) : ''; if (dpd) declN = (dpd.match(kind === 'pptx' ? /<p:sldId\b/g : /<sheet\b/g) || []).length; } catch (e) { declN = 0; }
    var before = Object.keys(parts), fx = KP.officeFix(parts, kind, log);
    Object.keys(parts).forEach(function (n) { if (before.indexOf(n) < 0) order.push(n); });
    try { // [Content_Types].xml đã bị làm sạch có thể mất khai báo của phần chính: bổ sung các Override còn thiếu cho phần đang có
      var ctp = parts['[Content_Types].xml']; if (ctp && ctp.data && (ctp.dirty || (fx && fx.ctBo))) {
        var cur = U.fromUtf8(ctp.data), syn = synthContentTypes(kind, Object.keys(parts)), re2 = /<Override PartName="([^"]+)" ContentType="([^"]+)"\/>/g, m3, addX = '';
        while ((m3 = re2.exec(syn))) if (cur.indexOf('PartName="' + m3[1] + '"') < 0) addX += '<Override PartName="' + m3[1] + '" ContentType="' + m3[2] + '"/>';
        var DEFX = { rels: 'application/vnd.openxmlformats-package.relationships+xml', xml: 'application/xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff', emf: 'image/x-emf', wmf: 'image/x-wmf', bin: 'application/vnd.openxmlformats-officedocument.presentationml.printerSettings', svg: 'image/svg+xml', mp4: 'video/mp4', wav: 'audio/x-wav', mp3: 'audio/mpeg' };
        Object.keys(parts).forEach(function (pn) { var ex = (/\.([A-Za-z0-9]+)$/.exec(pn) || [])[1]; if (!ex || pn === '[Content_Types].xml') return; ex = ex.toLowerCase(); if (!DEFX[ex]) return; if (new RegExp('<Default\\s+Extension="' + ex + '"', 'i').test(cur + addX) || cur.indexOf('PartName="/' + pn + '"') >= 0 || addX.indexOf('PartName="/' + pn + '"') >= 0) return; addX = '<Default Extension="' + ex + '" ContentType="' + DEFX[ex] + '"/>' + addX; });
        if (addX && cur.indexOf('</Types>') >= 0) { ctp.data = U.utf8(cur.replace('</Types>', addX + '</Types>')); ctp.dirty = true; log.push('Bổ sung lại khai báo loại nội dung cho các phần chính bị mất dòng khai báo trong [Content_Types].xml.'); }
      }
    } catch (e3) { }
  }
  var items = [];
  order.forEach(function (n) {
    var p = parts[n]; if (!p) return;
    if (!p.dirty && p.e && (p.e.method === 8 || p.e.method === 0 || p.e.status === 'la')) items.push({ name: n, time: p.e.time, date: p.e.date, method: p.e.method, raw: p.e.raw, usize: p.e.usize, crc: p.e.crc });
    else items.push({ name: n, method: 0, raw: p.data, usize: p.data.length, crc: U.crc32(p.data), time: p.e ? p.e.time : 0, date: p.e ? p.e.date : 0 });
  });
  if (!items.length) return null;
  if (ok) items.sort(function (a, c) { function r(n) { return n === '[Content_Types].xml' ? 0 : n === '_rels/.rels' ? 1 : 2; } return r(a.name) - r(c.name); });
  var bytes = writeZip(items);
  var acts = ['Quét lại ' + ents.length + ' mục (' + (z.mode === 'cd' ? 'theo thư mục trung tâm' : 'theo tiêu đề cục bộ') + ') và dựng lại thư mục trung tâm ZIP mới.'];
  if (rep.length) acts.push('Tính lại CRC cho ' + rep.length + ' mục bị đổi bit: ' + rep.slice(0, 4).join(', ') + ' (các mục này có thể sai vài ký tự).');
  if (partial.length) acts.push('Giữ phần giải được của ' + partial.length + ' mục bị cắt cụt: ' + partial.slice(0, 4).join(', ') + '.');
  if (fixedXml.length) acts.push('Làm sạch XML (bỏ đoạn hỏng, đóng thẻ còn mở) ở: ' + fixedXml.slice(0, 5).join(', ') + '.');
  if (added.length) acts.push('Dựng lại phần mất: ' + added.join(', ') + ' (suy ra từ các phần còn lại).');
  if (ok && fx) {
    if (fx.dung.length) acts.push('Dựng lại phần chính bị mất: ' + fx.dung.join(', ') + '.');
    if (fx.relsBo) acts.push('Bỏ ' + fx.relsBo + ' liên kết trỏ vào phần đã mất' + (fx.thamChieuBo ? ', và ' + fx.thamChieuBo + ' tham chiếu treo trong nội dung' : '') + ' (để Office không báo "file hỏng").');
    if (fx.anhThay) acts.push('Thay ' + fx.anhThay + ' ảnh bị mất bằng ảnh giữ chỗ 1×1 điểm (cần chèn lại ảnh).');
    if (fx.ctBo) acts.push('Bỏ ' + fx.ctBo + ' khai báo loại nội dung của phần đã mất.');
  }
  log.forEach(function (l) { acts.push(l); });
  if (enc) acts.push('Có ' + enc + ' mục đặt mật khẩu: giữ nguyên, không giải mã.');
  if (lost.length) acts.push('Không cứu được ' + lost.length + ' mục: ' + lost.slice(0, 6).join(', ') + (lost.length > 6 ? '…' : '') + '.');
  var conf = 92; conf -= Math.min(55, lost.length * 6 + partial.length * 8 + rep.length * 4);
  var lossB = 0, totB = 0; Object.keys(parts).forEach(function (n) { var q = parts[n]; if (!q.e) return; var got = q.data ? q.data.length : 0, full = q.e.declU || q.e.usize || got; if (q.e.status === 'cut' && !q.e.declU) full = got * 2; /* không biết cỡ gốc: giả định mất ~50% */ totB += full; if (q.e.status === 'cut' || q.e.status === 'badcrc') lossB += Math.max(0, full - got); });
  ents.forEach(function (e) { if ((e.status === 'mat' || e.status === 'bad') && e.usize) { lossB += e.usize; totB += e.usize; } });
  if (totB > 0 && lossB > 0) conf = Math.min(conf, Math.round(92 - 85 * lossB / totB));
  if (z.mode !== 'cd' && !(kind === 'docx' || kind === 'xlsx' || kind === 'pptx') && U.indexOf(b, [0x50, 0x4B, 1, 2], 0) < 0) { conf = Math.min(conf, 60); acts.push('⚠ File không còn thư mục trung tâm (nhiều khả năng bị cắt cụt): chỉ lấy được các mục đầu đọc thấy; số mục phía sau không biết được, nên độ tin cậy bị giới hạn.'); } /* ZIP thường (không phải Office) cụt: không biết còn mất bao nhiêu mục */
  if (!ok && /\.(docx|xlsx|pptx)$/i.test(ctx.name || '')) { conf = Math.min(conf, 8); acts.push('⚠ Không còn phần nội dung chính của file Office (chỉ còn ' + Object.keys(parts).length + ' mục phụ): bản này KHÔNG mở được bằng Word/Excel/PowerPoint. Hãy tìm bản sao lưu/lịch sử phiên bản.'); }
  var cG = 0, cF = 0; Object.keys(parts).forEach(function (n) { var q = parts[n]; if (!q.e || !/^(word\/document\.xml|xl\/worksheets\/sheet\d+\.xml|ppt\/slides\/slide\d+\.xml)$/.test(n)) return; var g = q.data ? q.data.length : 0, f = q.e.declU || q.e.usize || g; if (q.e.status === 'cut' && !q.e.declU && !q.e.usize) f = g * 2; cG += Math.min(g, f) * (q.e.status === 'badcrc' && q.e.method === 8 ? 0.55 : 1); cF += f; /* CRC sai trên luồng nén: phần sau chỗ hỏng có thể là rác lặp lại, chỉ tin ~một nửa */ });
  if (typeof fx !== 'undefined' && fx && fx.dung && fx.dung.some(function (d) { return /^(word\/document\.xml|xl\/workbook\.xml|ppt\/presentation\.xml)/.test(d); })) conf = Math.min(conf, 60); /* phần chính phải dựng lại: không biết còn thiếu sheet/slide nào */
  if (cF > 0 && cG < cF) conf = Math.min(conf, Math.max(5, Math.round(92 * cG / cF))); /* chỉ tính phần nội dung chính (văn bản/bảng/slide), không để styles/ảnh nặng che mất */
  if (lost.some(function (n) { return /(word\/document|xl\/worksheets\/sheet\d|ppt\/slides\/slide\d)/.test(n); })) conf = Math.min(conf, 55);
  if (ok && !parts['word/document.xml'] && kind === 'docx') conf = Math.min(conf, 10);
  if (ok && declN > 0 && (kind === 'pptx' || kind === 'xlsx')) { var rx = kind === 'pptx' ? /^ppt\/slides\/slide\d+\.xml$/ : /^xl\/worksheets\/sheet\d+\.xml$/, recN = Object.keys(parts).filter(function (k) { var q = parts[k]; return rx.test(k) && q && q.e && q.e.status !== 'cut' && q.e.status !== 'mat' && q.e.status !== 'bad'; }).length; if (recN < declN) conf = Math.min(conf, Math.round(92 * recN / declN)); }
  if (ok && kind === 'pptx' && !Object.keys(parts).some(function (k) { return /^ppt\/slides\/slide\d+\.xml$/.test(k); })) conf = Math.min(conf, 10);
  if (ok && kind === 'xlsx' && !Object.keys(parts).some(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); })) conf = Math.min(conf, 10);
  var nm = U.stem(ctx.name) + '.khoi-phuc.' + (ok ? kind : (U.extOf(ctx.name) === 'skp_zip' ? 'zip' : (KP.types[ctx.det.id] && U.extOf(ctx.name)) || 'zip'));
  out.push({ name: nm, bytes: bytes, mota: 'Bản đã dựng lại' + (partial.length || lost.length ? ' (khôi phục một phần)' : ''), tin: Math.max(5, conf) });
  if (ok && (partial.length || lost.length || rep.length)) { try { var ot = officeText(parts, kind); if (ot.length >= 20) { out.push({ name: U.stem(ctx.name) + '.van-ban-trich-ra.txt', bytes: U.utf8(ot), mota: 'Chữ thuần trích từ các phần đọc được (dùng khi bản khôi phục vẫn không mở được)', tin: 70 }); if (KP.themUnicode) KP.themUnicode(out, ot, U.stem(ctx.name), 70); } } catch (e) {} }
  out.actions = (out.actions || []).concat(acts);
  out.partial = partial.length > 0 || lost.length > 0;
}
KP.formats.zip = { analyze: analyzeZip, repair: repairZip };
KP.formats.docx = KP.formats.xlsx = KP.formats.pptx = KP.formats.zip;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

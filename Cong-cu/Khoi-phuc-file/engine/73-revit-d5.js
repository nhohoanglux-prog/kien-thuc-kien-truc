(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Revit (RVT/RFA/RTE/RFT) và D5 Render: CHỈ ĐỌC, không ghi lại RVT, không dựng lại dự án.
   Nguồn đã đối chiếu:
   - Revit là OLE/Compound File; RevitPreview4.0 là PNG hoặc JPG; PartAtom là XML: http://fileformats.archiveteam.org/wiki/Revit
   - Tên các luồng (BasicFileInfo, Contents, Formats/Latest, Global/*, Partitions/N, TransmissionData…): https://github.com/phi-ag/rvt
   - BasicFileInfo có khối chữ UTF-16LE, dòng cách nhau CRLF, có thể không bắt đầu ở byte chẵn:
     https://github.com/pyrevitlabs/pyRevit/blob/master/dev/pyRevitLabs/pyRevitLabs.TargetApps.Revit/RevitModelFile.cs
   - Sao lưu tên.NNNN.rvt: https://help.autodesk.com/cloudhelp/2023/ENU/Revit-GetStarted/files/GUID-E79353E9-CC57-4ECE-93B8-5D12D9B3B135.htm
   - Thư mục "<tên central>_backup": https://help.autodesk.com/cloudhelp/2023/ENU/Revit-Collaborate/files/GUID-473A5A7F-A752-4FE3-945B-354BD32EADAB.htm
   - D5: dự án là CẢ THƯ MỤC chứa .drs: https://docs.d5render.com/user-guide/resource/drs và
     https://support.d5render.com/support/solutions/articles/72000643539 ; Auto Save giữ 3 bản gần nhất:
     https://support.d5render.com/support/solutions/articles/72000643540
   SUY LUẬN (không xác minh được): dữ liệu trong Global/Partitions nén gzip (rvt-rs chỉ nói "truncated-gzip");
   định dạng bên trong .drs/.d5a KHÔNG được công bố; đuôi .d5s không tìm thấy tài liệu. */

var MAXTXT = 200000, MAXGZ = 48e6;
var PNG = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

/* ----- cây thư mục OLE (giữ đúng đường dẫn Global/…, Partitions/…) ----- */
function tree(b, cf) {
  var dd = cf.readSectors(cf.chain(U.u32(b, 48))), byId = {}, seen = {}, out = [], rootId = cf.root ? cf.root.id : 0;
  cf.entries.forEach(function (e) { byId[e.id] = e; });
  function link(id, o) { return U.u32(dd, id * 128 + o); }
  var stack = cf.root ? [[link(rootId, 76), '']] : [];
  while (stack.length) {
    var it = stack.pop(), e = byId[it[0]]; if (!e || seen[e.id] || e.type === 5) continue; seen[e.id] = 1;
    var path = it[1] + e.name;
    stack.push([link(e.id, 68), it[1]], [link(e.id, 72), it[1]]);
    if (e.type === 1) stack.push([link(e.id, 76), path + '/']); else out.push({ path: path, e: e });
  }
  cf.entries.forEach(function (e) { if (e.type === 2 && !seen[e.id]) out.push({ path: '_khong-ro-thu-muc/' + e.name, e: e }); });
  out.forEach(function (s) { s.data = cf.read(s.e); s.cut = !!s.data.cut; });
  return out.sort(function (a, c) { return a.path < c.path ? -1 : a.path > c.path ? 1 : 0; });
}
/* Mất bảng thư mục/header: dò các mục thư mục 128 byte còn sót (chỉ để biết file từng có gì). */
function rawNames(b) {
  var names = [], o, i;
  for (o = 512; o + 128 <= b.length && names.length < 400; o += 128) {
    var nl = U.u16(b, o + 64), t = b[o + 66];
    if ((t !== 1 && t !== 2) || nl < 4 || nl > 64 || (nl & 1) || U.u16(b, o + nl - 2) !== 0 || b[o + 67] > 1) continue;
    for (i = 0; i < nl - 2; i += 2) if (b[o + i] < 32 || b[o + i] > 126 || b[o + i + 1] !== 0) break;
    if (i >= nl - 2) { var n = U.utf16le(b, o, nl - 2); if (names.indexOf(n) < 0) names.push(n); }
  }
  return names;
}
/* ----- BasicFileInfo ----- */
var KEYS = /(Worksharing|Username|Central Model Path|Format|Build|Revit Build|Last Save Path|Open Workset Default|Unique Document GUID)\s*:/g;
function infoText(d) {
  var best = '', n = 0;
  [U.utf16le(d, 0, d.length), U.utf16le(d, 1, d.length - 1), U.latin1(d)].forEach(function (t) { var c = (t.match(KEYS) || []).length; if (c > n) { n = c; best = t; } });
  return best.replace(/\u0000/g, '');
}
function parseInfo(t) {
  function get(k) { var m = new RegExp('(?:^|[\\r\\n])[^\\r\\n]{0,8}?' + k + ':[ \\t]*([^\\r\\n]*)').exec(t); return m ? m[1].replace(/[\x00-\x1F\uFFFD].*$/, '').trim() : ''; }
  var m, o = { worksharing: get('Worksharing'), duong: get('Last Save Path'), central: get('Central Model Path'), build: get('Revit Build') || get('Build'), nguoi: get('Username'), guid: get('Unique Document GUID') };
  o.nam = ((m = /^(\d{4})/.exec(get('Format'))) || (m = /Autodesk Revit[ A-Za-z]{0,30}?(20\d\d)/.exec(t)) || [])[1] || '';
  o.laWorkshared = !!o.worksharing && !/not/i.test(o.worksharing);
  return o;
}
/* Khi mất cấu trúc: tìm chữ "Worksharing:" UTF-16LE ở bất kỳ đâu trong file */
function rawInfo(b) {
  var pat = []; 'Worksharing:'.split('').forEach(function (c) { pat.push(c.charCodeAt(0), 0); });
  var p = U.indexOf(b, pat, 0);
  if (p < 0) { pat = []; 'Revit Build:'.split('').forEach(function (c) { pat.push(c.charCodeAt(0), 0); }); p = U.indexOf(b, pat, 0); } // đời cũ không có dòng Worksharing
  if (p < 0) return '';
  var end = p; while (end + 1 < b.length && end < p + 4096 && (b[end] || b[end + 1])) end += 2;
  return U.utf16le(b, p, end - p);
}
/* ----- ảnh xem trước ----- */
function pngAt(d, p) { // trả độ dài nếu PNG đủ chunk và đúng CRC, ngược lại 0
  var q = p + 8;
  while (q + 12 <= d.length) {
    var l = U.be32(d, q); if (q + 12 + l > d.length) return 0;
    if (U.crc32(d, q + 4, q + 8 + l) !== U.be32(d, q + 8 + l)) return 0;
    var t = U.str(d, q + 4, 4); q += 12 + l; if (t === 'IEND') return q - p;
  }
  return 0;
}
function imageIn(d) {
  var p = U.indexOf(d, PNG, 0), n;
  while (p >= 0) { n = pngAt(d, p); if (n) return { ext: 'png', bytes: U.copy(d.subarray(p, p + n)) }; p = U.indexOf(d, PNG, p + 8); }
  p = U.indexOf(d, [0xFF, 0xD8, 0xFF], 0);
  if (p >= 0 && KP.jpegScan) { var r = KP.jpegScan(d, p, d.length); if (r.eoi && r.scans) return { ext: 'jpg', bytes: U.copy(d.subarray(p, r.end)) }; }
  return null;
}
/* ----- chữ đọc được ----- */
function strings(d, seen, out, st) {
  function push(s) { s = s.trim(); if (s.length >= 4 && st.n < MAXTXT && !seen['$' + s] && /[A-Za-zÀ-ỹ]{3}/.test(s)) { seen['$' + s] = 1; out.push(s); st.n += s.length + 1; } }
  [0, 1].forEach(function (off) {
    var cur = '';
    for (var i = off; i + 1 < d.length && st.n < MAXTXT; i += 2) {
      var c = d[i] | (d[i + 1] << 8);
      if ((c >= 32 && c < 127) || (c >= 0xC0 && c <= 0x1B0) || (c >= 0x1EA0 && c <= 0x1EF9)) cur += String.fromCharCode(c); else { if (cur.length >= 4) push(cur); cur = ''; }
    }
    push(cur);
  });
}
function gzipBlocks(d, st, fn) {
  var p = U.indexOf(d, [0x1F, 0x8B, 8], 0), n = 0;
  while (p >= 0 && n++ < 200 && st.gz < MAXGZ) {
    var fl = d[p + 3], q = p + 10;
    if (!(fl & 0xE0)) {
      if (fl & 4) q += 2 + U.u16(d, q);
      if (fl & 8) { while (q < d.length && d[q]) q++; q++; }
      if (fl & 16) { while (q < d.length && d[q]) q++; q++; }
      if (fl & 2) q += 2;
      var r = KP.inflateRaw(d, q, Math.min(8e6, MAXGZ - st.gz)); if (r.out.length) { st.gz += r.out.length; fn(r.out, r.complete); }
    }
    p = U.indexOf(d, [0x1F, 0x8B, 8], p + 3);
  }
}

/* ===== Revit ===== */
var ole = KP.formats.ole, oleKind = KP.oleKind, RVEXT = /^(rvt|rfa|rte|rft)$/;
KP.oleKind = function (b, name, r) {
  var d = oleKind(b, name, r);
  if (d.id === 'ole' && !d.hint && !d.mahoaOffice && RVEXT.test(U.extOf(name))) return r('rvt', 'đoán theo đuôi: cấu trúc OLE hỏng hoặc thiếu', false);
  return d;
};
var HUONGDAN = 'Cách mở: (1) COPY file ra chỗ khác, mở bản sao; (2) Revit → Open → chọn file, tích "Audit" (file worksharing tích thêm "Detach from Central"); (3) không được thì lấy bản sao lưu "tên.0001.rvt/.rfa" cùng thư mục (số lớn hơn là mới hơn) hoặc thư mục "<tên central>_backup"; (4) mở được thì Save As ra tên mới.';
function analyzeRvt(b, ctx) {
  ole.analyze(b, ctx);
  var cf = ctx.cfb, streams = [], info = '';
  try { if (cf) streams = tree(b, cf); } catch (e) { ctx.add('canh-bao', 'rvt-cay', 'Không đọc hết cây thư mục OLE: ' + e.message); }
  ctx.revit = { streams: streams };
  ctx.meta.revitLuong = streams.map(function (s) { return { ten: s.path, co: s.e.size, doc: s.data.length, cut: s.cut }; });
  if (streams.length) ctx.add('info', 'rvt-luong', streams.length + ' luồng trong file', streams.slice(0, 30).map(function (s) { return s.path + ' (' + U.fmtSize(s.e.size) + (s.cut ? ', CỤT còn ' + U.fmtSize(s.data.length) : '') + ')'; }).join('; ') + (streams.length > 30 ? '; …' : ''));
  else { var rn = rawNames(b); if (rn.length) ctx.add('info', 'rvt-luong-sot', 'Dò được tên ' + rn.length + ' mục còn sót trong file (mất bảng liên kết)', rn.slice(0, 30).join(', ')); }
  var bi = streams.filter(function (s) { return s.e.name === 'BasicFileInfo'; })[0];
  if (bi) info = infoText(bi.data);
  if (!info) info = rawInfo(b);
  ctx.revit.info = info;
  if (info) {
    var o = parseInfo(info); ctx.meta.revit = o;
    ctx.findings = ctx.findings.filter(function (f) { return f.ma !== 'rvt-ver' && !(f.ma === 'rvt-info'); });
    ctx.add('info', 'rvt-ver', 'Lưu bằng Revit ' + (o.nam || '?') + (o.build ? ', build ' + o.build : '') + (o.worksharing ? ', Worksharing: ' + o.worksharing : ''), 'Mở bằng Revit cùng năm hoặc mới hơn ' + (o.nam || 'bản đã lưu') + '.' + (o.duong ? ' Đường dẫn lúc lưu: ' + o.duong : '') + (o.central ? ' Central: ' + o.central : ''));
    if (o.laWorkshared) ctx.add('info', 'rvt-ws', 'File worksharing: ưu tiên lấy bản Central hoặc bản local của người khác trong nhóm', 'Mở với "Detach from Central"; bản sao lưu nằm trong thư mục "<tên central>_backup".');
    if (!bi) ctx.add('info', 'rvt-info-sot', 'Thông tin phiên bản lấy bằng cách dò thô trong file (không qua cấu trúc OLE)');
  }
  ctx.add('info', 'rvt-huong-dan', 'Công cụ không ghi lại file Revit; việc mở/sửa phải làm trong Revit', HUONGDAN);
}
function repairRvt(b, ctx, out) {
  var rv = ctx.revit || { streams: [], info: '' }, stem = U.stem(ctx.name), acts = [];
  function file(suf, bytes, mota, tin) { out.push({ name: stem + suf, bytes: bytes, mota: mota, tin: tin }); }
  var pv = rv.streams.filter(function (s) { return s.e.name === 'RevitPreview4.0'; })[0], img = pv && imageIn(pv.data);
  var raw = false; if (!img) { img = imageIn(b); raw = !!img; }
  if (img) { file('.xem-truoc.' + img.ext, img.bytes, raw ? 'Ảnh tìm được bằng dò thô (có thể không phải ảnh xem trước của mô hình)' : 'Ảnh xem trước nhúng (RevitPreview4.0), không phải bản dựng lại', raw ? 35 : 70); acts.push('Trích ảnh xem trước ra ' + img.ext.toUpperCase() + '.'); }
  if (rv.info) { var o = parseInfo(rv.info); file('.thong-tin-revit.txt', U.utf8('Phiên bản: ' + (o.nam || '?') + '\nBuild: ' + o.build + '\nWorksharing: ' + o.worksharing + '\nLần lưu cuối: ' + o.duong + '\nCentral: ' + o.central + '\n\n--- Nguyên văn BasicFileInfo ---\n' + rv.info), 'Phiên bản, đường dẫn, worksharing (từ BasicFileInfo)', 90); acts.push('Trích BasicFileInfo.'); }
  var pa = rv.streams.filter(function (s) { return s.e.name === 'PartAtom' && s.data.length; })[0];
  if (pa) { file('.part-atom.xml', U.copy(pa.data), 'PartAtom (thông tin family dạng XML)' + (pa.cut ? ', bị cụt' : ''), pa.cut ? 40 : 90); acts.push('Trích PartAtom.'); }
  var seen = {}, txt = [], st = { n: 0, gz: 0 };
  rv.streams.forEach(function (s) {
    if (st.n >= MAXTXT || s.e.name === 'RevitPreview4.0' || s.e.name === 'BasicFileInfo') return;
    var before = txt.length;
    if (/^(TransmissionData|ProjectInformation|PartAtom|Contents)$/.test(s.e.name)) strings(s.data.subarray(0, 2e6), seen, txt, st);
    gzipBlocks(s.data, st, function (d) { strings(d, seen, txt, st); });
    if (txt.length > before) txt.splice(before, 0, '', '=== ' + s.path + ' ===');
  });
  if (txt.length) { file('.chu-doc-duoc.txt', U.utf8(txt.join('\n')), 'Chữ đọc được trong file (tên family, ghi chú, đường dẫn…), lẫn rác, không phải mô hình', 30); acts.push('Liệt kê chữ đọc được (giới hạn ' + U.fmtSize(MAXTXT) + ').'); }
  var live = rv.streams.filter(function (s) { return s.data.length; });
  if (live.length) {
    file('.luong-con-doc-duoc.zip', KP.zip.writeZip(live.map(function (s) { return { name: s.path, method: 0, raw: s.data, usize: s.data.length, crc: U.crc32(s.data) }; })), 'Các luồng OLE còn đọc được, giữ đúng thư mục bên trong (cho chuyên viên; KHÔNG mở bằng Revit)', 20);
    var bad = live.filter(function (s) { return s.cut; }).length;
    acts.push('Đóng gói ' + live.length + ' luồng theo đúng đường dẫn gốc' + (bad ? ' (' + bad + ' luồng bị cụt)' : '') + '.');
  }
  acts.push(HUONGDAN);
  out.actions = (out.actions || []).concat(acts); out.partial = true; out.khongVaDuoc = 'Revit không thể dựng lại offline: dùng thư mục Backup, Audit/Detach, hoặc bản trung tâm.';
}
KP.formats.rvt = { analyze: analyzeRvt, repair: repairRvt };
KP.revit = { tree: tree, parseInfo: parseInfo, infoText: infoText };

/* ===== D5 Render ===== */
var D5DIR = 'Dự án D5 là CẢ THƯ MỤC chứa file .drs (kèm các thư mục con): chép/khôi phục nguyên thư mục, giữ đúng vị trí; chỉ có riêng .drs thì D5 báo hỏng.';
var D5BAK = 'D5: Welcome → Recent → chuột phải dự án → "View history version" (hoặc Menu → File → View History Version). Auto Save chỉ giữ 3 bản gần nhất và chỉ chạy sau khi đã Save tay ít nhất một lần.';
function sqliteShort(b) { var ps = U.be16(b, 16); if (ps === 1) ps = 65536; var n = U.be32(b, 28); return ps >= 512 && n && U.be32(b, 24) === U.be32(b, 92) ? ps * n - b.length : 0; }
KP.formats.d5 = {
  analyze: function (b, ctx) {
    var kind = U.startsWith(b, [0x50, 0x4B, 3, 4]) ? 'zip' : U.startsWith(b, U.ascii('SQLite format 3')) ? 'sqlite' : /^(\xEF\xBB\xBF)?\s*[\{\[]/.test(U.str(b, 0, 64)) ? 'json' : 'khong-ro';
    ctx.d5 = kind; ctx.meta.d5Vo = kind;
    if (kind === 'zip') { ctx.add('info', 'd5-zip', 'Nội dung có cấu trúc ZIP: kiểm và cứu từng mục'); KP.formats.zip.analyze(b, ctx); }
    else if (kind === 'sqlite') { var miss = b.length >= 100 ? sqliteShort(b) : 1; if (miss > 0) ctx.add('loi', 'd5-sqlite-cut', 'Cơ sở dữ liệu SQLite bị cụt (thiếu khoảng ' + U.fmtSize(miss) + ')'); else ctx.add('canh-bao', 'd5-sqlite', 'Nội dung là SQLite; công cụ không kiểm được từng bảng'); }
    else if (kind === 'json') { try { JSON.parse(U.fromUtf8(b).replace(/^\uFEFF/, '')); ctx.add('ok', 'd5-json', 'Nội dung là JSON hợp lệ'); } catch (e) { ctx.add('loi', 'd5-json-loi', 'Nội dung dạng JSON nhưng hỏng/cụt'); } }
    else ctx.add('canh-bao', 'd5-khong-kiem', 'D5 không công bố định dạng: công cụ KHÔNG kiểm được file này lành hay hỏng', 'Chỉ cắt tìm được ảnh/texture nhúng (nếu có). ' + D5BAK);
    ctx.add('info', 'd5-thu-muc', 'Khôi phục D5 theo thư mục', D5DIR);
    ctx.add('info', 'd5-bak', 'Bản tự lưu / lịch sử phiên bản', D5BAK);
  },
  repair: function (b, ctx, out) {
    if (ctx.d5 === 'zip') { KP.formats.zip.repair(b, ctx, out); out.actions = (out.actions || []).concat([D5DIR, D5BAK]); return; }
    var found = KP.carve(b, { max: 2000 }).filter(function (r) { return /^(jpg|png|webp|gif|bmp)$/.test(r.loai) && r.length > 0 && !r.uocLuong; });
    if (found.length) {
      var items = found.map(function (r) { var d = b.subarray(r.offset, r.offset + r.length); return { name: 'vi-tri-' + ('000000000' + r.offset).slice(-10) + '.' + r.loai, method: 0, raw: d, usize: d.length, crc: U.crc32(d) }; });
      out.push({ name: U.stem(ctx.name) + '.anh-nhung.zip', bytes: KP.zip.writeZip(items), mota: found.length + ' ảnh/texture nhúng, đặt tên theo vị trí trong file (không còn tên gốc; không phải dự án D5)', tin: 30 });
      out.partial = true;
    }
    out.actions = (out.actions || []).concat([found.length ? 'Cắt được ' + found.length + ' ảnh nhúng.' : 'Không tìm thấy ảnh nhúng nào cắt ra được.', D5DIR, D5BAK]);
  }
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

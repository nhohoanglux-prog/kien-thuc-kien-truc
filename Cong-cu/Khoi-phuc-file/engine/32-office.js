(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Làm gói Office (docx/xlsx/pptx) NHẤT QUÁN sau khi mất một số phần:
   - bỏ quan hệ (rels) trỏ vào phần đã mất; ảnh mất thì thay ảnh giữ chỗ; bỏ tham chiếu treo;
   - bỏ khai báo Content_Types cho phần không còn; dựng lại workbook.xml / presentation.xml nếu mất. */
var PNG1 = U.fromLatin1(atob64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
var JPG1 = U.fromLatin1(atob64('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA='));
var GIF1 = U.fromLatin1(atob64('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='));
function atob64(s) { return atob(s); }
function dirOf(n) { var i = n.lastIndexOf('/'); return i < 0 ? '' : n.substring(0, i + 1); }
function resolve(baseDir, target) {
  if (target.charAt(0) === '/') return target.substring(1);
  var parts = (baseDir + target).split('/'), out = [];
  parts.forEach(function (p) { if (p === '..') out.pop(); else if (p !== '.' && p !== '') out.push(p); });
  return out.join('/');
}
function relsSource(relsName) { // a/_rels/b.xml.rels -> a/b.xml ; _rels/.rels -> ''
  var m = /^(.*?)_rels\/(.*)\.rels$/.exec(relsName); if (!m) return null;
  return m[2] ? m[1] + m[2] : '';
}
function rels(txt) {
  var list = [], re = /<Relationship\b[^>]*\/?>/g, m;
  while ((m = re.exec(txt))) { var t = m[0], g = function (a) { var r = new RegExp('\\b' + a + '\\s*=\\s*"([^"]*)"').exec(t); return r ? r[1] : null; }; list.push({ tag: t, id: g('Id'), type: g('Type'), target: g('Target'), mode: g('TargetMode') }); }
  return list;
}
function setPart(parts, name, bytes) { parts[name] = { data: bytes, e: null, dirty: true }; }
function getTxt(parts, n) { return parts[n] ? U.fromUtf8(parts[n].data) : null; }
KP.officeFix = function (parts, kind, log) {
  var names = function () { return Object.keys(parts); };
  var fixes = { relsBo: 0, anhThay: 0, thamChieuBo: 0, ctBo: 0, dung: [] };
  // 0) xlsx: styles.xml cụt hoặc mất (thiếu cellXfs/đóng dở, có <fill></fill> rỗng) -> dùng bảng kiểu tối thiểu và bỏ tham chiếu kiểu ô (mất định dạng, giữ dữ liệu)
  if (kind === 'xlsx' && names().some(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); })) {
    var stx = getTxt(parts, 'xl/styles.xml') || '';
    var stDamaged = !!(parts['xl/styles.xml'] && parts['xl/styles.xml'].e && parts['xl/styles.xml'].e.status !== 'ok'), stBad = false;
    if (stDamaged) { // luồng nén hỏng: kiểm số lượng phần tử khớp khai báo và màu hợp lệ, không thì dùng bảng kiểu tối thiểu
      [['fonts', 'font'], ['fills', 'fill'], ['borders', 'border'], ['cellXfs', 'xf']].forEach(function (tg) { var bm = new RegExp('<' + tg[0] + '\\b[^>]*\\bcount="(\\d+)"[^>]*>([\\s\\S]*?)</' + tg[0] + '>').exec(stx); if (!bm) { stBad = true; return; } var cn = (bm[2].match(new RegExp('<' + tg[1] + '(?=[\\s/>])', 'g')) || []).length; if (cn !== +bm[1]) stBad = true; });
      (stx.match(/\brgb="[^"]*"/g) || []).forEach(function (r) { if (!/^rgb="[0-9A-Fa-f]{8}"$/.test(r)) stBad = true; });
    }
    if (parts['xl/styles.xml'] && /<cellStyle\b/.test(stx)) { // thuộc tính lạ do đổi byte trong <cellStyle>/<xf> làm openpyxl/Excel báo hỏng -> bỏ thuộc tính không thuộc lược đồ
      var okA = { cellStyle: ['name', 'xfId', 'builtinId', 'iLevel', 'hidden', 'customBuiltin'], xf: ['numFmtId', 'fontId', 'fillId', 'borderId', 'xfId', 'quotePrefix', 'pivotButton', 'applyNumberFormat', 'applyFont', 'applyFill', 'applyBorder', 'applyAlignment', 'applyProtection'] }, st2 = stx.replace(/<(cellStyle|xf)\b([^<>]*?)(\/?)>/g, function (all, tg, at, sl) { var kept = '', ch = false; at.replace(/\s([A-Za-z_][\w:.\-]*)\s*=\s*("[^"]*"|'[^']*')/g, function (m, nm, v) { if (okA[tg].indexOf(nm) >= 0) kept += ' ' + nm + '=' + v; else ch = true; return m; }); return ch ? '<' + tg + kept + sl + '>' : all; });
      if (/<cellStyle\b(?![^>]*\bxfId=)[^>]*>/.test(st2) || /<cellStyle\b[^>]*[^\/]>/.test(st2)) { var st3 = st2.replace(/<cellStyles\b[\s\S]*?(<\/cellStyles>|(?=<\/styleSheet>)|$)/, ''); if (st3 !== st2) { st2 = st3; fixes.thamChieuBo++; } }
      if (st2 !== stx) { setPart(parts, 'xl/styles.xml', U.utf8(st2)); stx = st2; fixes.thamChieuBo++; }
    }
    if (parts['xl/styles.xml'] && /<colors\b/.test(stx)) { // bảng màu tùy chỉnh có phần tử hỏng (thiếu rgb, thẻ lạ) làm openpyxl báo hỏng -> bỏ cả khối <colors> (Excel dùng bảng màu mặc định)
      var cm = /<colors\b[\s\S]*?(<\/colors>|(?=<\/styleSheet>)|$)/.exec(stx), cbad = false;
      if (cm) { cm[0].replace(/<([A-Za-z:]+)\b([^<>]*)>/g, function (a, tg, at) { if (tg === 'rgbColor' && !/\brgb="[0-9A-Fa-f]{8}"/.test(at)) cbad = true; else if (!/^(colors|indexedColors|rgbColor|mruColors|color)$/.test(tg)) cbad = true; return a; }); if (cbad || !/<\/colors>/.test(cm[0])) { var st4 = stx.replace(cm[0], ''); setPart(parts, 'xl/styles.xml', U.utf8(st4)); stx = st4; fixes.thamChieuBo++; } }
    }
    if (!parts['xl/styles.xml'] || stBad || stx.indexOf('</cellXfs>') < 0 || /<(fill|font|border)><\/\1>/.test(stx) || stx.indexOf('<cellXfs') < 0) {
      setPart(parts, 'xl/styles.xml', U.utf8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'));
      names().filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).forEach(function (n) { var x = getTxt(parts, n); if (x === null) return; var x2 = x.replace(/(<(?:c|row|col)\b[^>]*?)\s(?:s|style)="\d+"/g, '$1'); if (x2 !== x) setPart(parts, n, U.utf8(x2)); });
      fixes.dung.push('xl/styles.xml (bảng kiểu ô bị cụt nên đặt lại kiểu mặc định; mất định dạng màu/viền/cỡ chữ, dữ liệu giữ nguyên)');
    }
  }
  // 1) dựng lại phần chính nếu mất
  if (kind === 'xlsx' && (!parts['xl/workbook.xml'] || !/<sheet\b/.test(getTxt(parts, 'xl/workbook.xml') || ''))) {
    var sheets = names().filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort(function (a, b) { return parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10); });
    if (sheets.length) {
      var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>', rl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
      sheets.forEach(function (s, i) { var num = s.match(/\d+/)[0]; wb += '<sheet name="Sheet' + num + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; rl += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + num + '.xml"/>'; });
      var nx = sheets.length + 1;
      if (parts['xl/styles.xml']) rl += '<Relationship Id="rId' + (nx++) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
      if (parts['xl/sharedStrings.xml']) rl += '<Relationship Id="rId' + (nx++) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>';
      setPart(parts, 'xl/workbook.xml', U.utf8(wb + '</sheets></workbook>')); setPart(parts, 'xl/_rels/workbook.xml.rels', U.utf8(rl + '</Relationships>'));
      fixes.dung.push('xl/workbook.xml (đặt tên Sheet1.. theo số file)', 'xl/_rels/workbook.xml.rels');
      if (!parts['xl/sharedStrings.xml']) log.push('⚠ Mất bảng chuỗi chung (sharedStrings.xml): các ô chữ có thể trống, ô số/công thức vẫn còn.');
    }
  }
  var slPartN = names().filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); }).length, slRelN = kind === 'pptx' ? ((getTxt(parts, 'ppt/_rels/presentation.xml.rels') || '').match(/relationships\/slide"/g) || []).length : 0, slIdN = kind === 'pptx' ? ((getTxt(parts, 'ppt/presentation.xml') || '').match(/<p:sldId /g) || []).length : 0;
  if (kind === 'pptx' && (!parts['ppt/presentation.xml'] || (slPartN > 0 && (slRelN < slPartN || slIdN < slPartN)) || (getTxt(parts, 'ppt/presentation.xml') || '').indexOf('<p:sldId ') < 0 && /^ppt\/slides\/slide\d+\.xml$/.test(names().filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); })[0] || ''))) {
    var sl = names().filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); }).sort(function (a, b) { return parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10); });
    var ms = names().filter(function (n) { return /^ppt\/slideMasters\/slideMaster\d+\.xml$/.test(n); });
    if (sl.length && ms.length) {
      var rid = 1, pr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">', px = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldMasterIdLst>';
      ms.forEach(function (m, i) { px += '<p:sldMasterId id="' + (2147483648 + i) + '" r:id="rId' + rid + '"/>'; pr += '<Relationship Id="rId' + (rid++) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/' + m.split('/').pop() + '"/>'; });
      px += '</p:sldMasterIdLst><p:sldIdLst>';
      sl.forEach(function (s, i) { px += '<p:sldId id="' + (256 + i) + '" r:id="rId' + rid + '"/>'; pr += '<Relationship Id="rId' + (rid++) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/' + s.split('/').pop() + '"/>'; });
      px += '</p:sldIdLst><p:sldSz cx="9144000" cy="6858000" type="screen4x3"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>';
      setPart(parts, 'ppt/presentation.xml', U.utf8(px)); setPart(parts, 'ppt/_rels/presentation.xml.rels', U.utf8(pr + '</Relationships>'));
      fixes.dung.push('ppt/presentation.xml (danh sách slide dựng lại; kích thước đặt mặc định 4:3)', 'ppt/_rels/presentation.xml.rels');
    }
  }
  // 1b) xlsx: workbook còn danh sách sheet nhưng rels bị cắt/mất -> gán lại sheet theo thứ tự số file, thêm quan hệ styles/theme/sharedStrings còn phần
  if (kind === 'xlsx' && parts['xl/workbook.xml']) {
    var wbt = getTxt(parts, 'xl/workbook.xml'), rn0 = 'xl/_rels/workbook.xml.rels', rt0 = parts[rn0] ? getTxt(parts, rn0) : '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    var have = rels(rt0), haveIds = {}, haveTg = {}, maxId = 0, REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    have.forEach(function (r) { haveIds[r.id] = 1; if (r.target) haveTg[resolve('xl/', r.target)] = 1; var n = /^rId(\d+)$/.exec(r.id || ''); if (n && +n[1] > maxId) maxId = +n[1]; });
    var refs = [], rm, rre = /<sheet\b[^>]*\br:id="([^"]+)"/g; while ((rm = rre.exec(wbt))) refs.push(rm[1]);
    var wsFree = names().filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n) && !haveTg[n]; }).sort(function (a, b) { return parseInt(a.match(/\d+/)[0], 10) - parseInt(b.match(/\d+/)[0], 10); });
    var add = '';
    refs.forEach(function (id) { if (haveIds[id] || !wsFree.length) return; var w = wsFree.shift(); add += '<Relationship Id="' + id + '" Type="' + REL + 'worksheet" Target="/' + w + '"/>'; haveIds[id] = 1; });
    [['xl/styles.xml', 'styles'], ['xl/sharedStrings.xml', 'sharedStrings']].forEach(function (x) { if (parts[x[0]] && !haveTg[x[0]]) { add += '<Relationship Id="rId' + (++maxId + 100) + '" Type="' + REL + x[1] + '" Target="/' + x[0] + '"/>'; } });
    names().filter(function (n) { return /^xl\/theme\/theme\d+\.xml$/.test(n) && !haveTg[n]; }).forEach(function (n) { add += '<Relationship Id="rId' + (++maxId + 200) + '" Type="' + REL + 'theme" Target="/' + n + '"/>'; });
    if (add) { rt0 = rt0.indexOf('</Relationships>') >= 0 ? rt0.replace('</Relationships>', add + '</Relationships>') : rt0.replace(/<Relationships([^>]*)\/>/, '<Relationships$1>' + add + '</Relationships>'); setPart(parts, rn0, U.utf8(rt0)); fixes.dung.push('quan hệ sheet/styles/theme trong xl/_rels/workbook.xml.rels (gán lại theo thứ tự file)'); }
  }
  // 2) rels trỏ phần mất
  names().filter(function (n) { return /\.rels$/.test(n); }).forEach(function (rn) {
    var txt = getTxt(parts, rn), src = relsSource(rn); if (txt === null || src === null) return;
    var base = dirOf(src), changed = false, dropped = [];
    if (/<Relationships\b/.test(txt) && txt.indexOf('xmlns="http://schemas.openxmlformats.org/package/2006/relationships"') < 0) { txt = txt.replace(/<Relationships\b[^>]*?(\/?)>/, '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"$1>'); changed = true; }
    rels(txt).forEach(function (r) {
      if (!r.target || !r.id || !r.type) { var bi = txt.indexOf(r.tag), bj = txt.indexOf('</Relationship>', bi), bk = txt.indexOf('<Relationship', bi + 1), cutTo = bi + r.tag.length; if (!/\/>$/.test(r.tag) && bj >= 0 && (bk < 0 || bj < bk)) cutTo = bj + 15; if (bi >= 0) { txt = txt.substring(0, bi) + txt.substring(cutTo); changed = true; fixes.relsBo++; if (r.id) dropped.push(r.id); } return; }
      if (r.mode === 'External') return;
      var t = resolve(base, r.target);
      if (parts[t]) return;
      var ext = (/\.([a-z0-9]+)$/i.exec(t) || [])[1]; ext = ext ? ext.toLowerCase() : '';
      var isImg = /\/image$/.test(r.type || '') || /^media\//.test(t.replace(/^.*?\/media\//, 'media/')) && /\/media\//.test('/' + t);
      if (isImg && (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'gif')) { setPart(parts, t, ext === 'png' ? PNG1 : ext === 'gif' ? GIF1 : JPG1); fixes.anhThay++; return; }
      txt = txt.replace(r.tag, ''); changed = true; fixes.relsBo++; dropped.push(r.id);
    });
    if (changed) { // bỏ thẻ đóng </Relationship> mồ côi (không có thẻ mở) sau khi cắt đoạn hỏng
      var dep = 0, last = 0, o2 = ''; txt.replace(/<Relationship\b[^>]*?(\/?)>|<\/Relationship>/g, function (m, sl, off) { if (m.charAt(1) === '/') { if (dep > 0) dep--; else { o2 += txt.substring(last, off); last = off + m.length; } } else if (!sl) dep++; return m; });
      txt = o2 + txt.substring(last);
      setPart(parts, rn, U.utf8(txt));
    }
    if (dropped.length && src && parts[src] && /\.xml$/.test(src)) {
      var x = getTxt(parts, src), x0 = x;
      dropped.forEach(function (id) { x = x.replace(new RegExp('<[\\w:]+\\b[^<>]*\\br:[A-Za-z]+="' + id + '"[^<>]*/>', 'g'), function () { fixes.thamChieuBo++; return ''; }); });
      if (x !== x0) setPart(parts, src, U.utf8(x));
    }
  });
  // 3) tham chiếu treo tới ảnh/quan hệ không còn trong rels (Rid không tồn tại)
  names().filter(function (n) { return /\.xml$/.test(n) && !/\.rels$/.test(n) && parts[n].data.length < 20e6 && /^(word|xl|ppt)\//.test(n); }).forEach(function (n) {
    var rn = dirOf(n) + '_rels/' + n.split('/').pop() + '.rels', x = getTxt(parts, n), ids = {};
    if (!/\br:[A-Za-z]+="rId/.test(x)) return;
    var rt = getTxt(parts, rn); (rt ? rels(rt) : []).forEach(function (r) { ids[r.id] = 1; });
    var x0 = x;
    x = x.replace(/<[\w:]+\b[^<>]*\br:[A-Za-z]+="(rId\d+)"[^<>]*\/>/g, function (all, id) { if (ids[id]) return all; fixes.thamChieuBo++; return ''; });
    if (x !== x0) setPart(parts, n, U.utf8(x));
  });
  // 3b) pptx: run chữ rỗng (cụt giữa chừng) làm PowerPoint/python-pptx báo hỏng -> bỏ
  if (kind === 'pptx') names().filter(function (n) { return /^ppt\/(slides|slideLayouts|slideMasters|notesSlides)\/[^\/]+\.xml$/.test(n); }).forEach(function (n) {
    var x = getTxt(parts, n), x0 = x; if (x === null || x.indexOf('<a:r>') < 0) return;
    x = x.replace(/<a:r>(?:<a:rPr\b[^>]*\/>|<a:rPr\b[^>]*>(?:(?!<\/a:rPr>)[\s\S])*<\/a:rPr>)?<\/a:r>/g, function () { fixes.thamChieuBo++; return ''; });
    if (x !== x0) setPart(parts, n, U.utf8(x));
  });
  // 4) Content_Types
  var ct = getTxt(parts, '[Content_Types].xml');
  if (ct) {
    var ct0 = ct;
    ct = ct.replace(/<Override\b[^>]*PartName="([^"]*)"[^>]*\/>/g, function (all, pn) { if (parts[pn.replace(/^\//, '')]) return all; fixes.ctBo++; return ''; });
    // phần mới dựng cần khai báo
    fixes.dung.forEach(function (d) { var pn = '/' + d.split(' ')[0]; if (ct.indexOf('PartName="' + pn + '"') < 0 && /\.xml$/.test(pn) && !/\.rels$/.test(pn)) { var c = KP.zip.CT[kind]; if (pn === c.main) ct = ct.replace('</Types>', '<Override PartName="' + pn + '" ContentType="' + c.type + '"/></Types>'); } });
    if (ct !== ct0) setPart(parts, '[Content_Types].xml', U.utf8(ct));
  }
  return fixes;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

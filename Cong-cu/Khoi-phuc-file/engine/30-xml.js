(function (root) {
'use strict';
var KP = root.KP;
/* Bộ kiểm XML nhẹ + đóng thẻ cho XML bị cắt cụt. Không cần DOMParser nên chạy được ở Node. */
function dupAttr(inner) { var re = /\s([A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?)\s*=\s*("[^"<]*"|'[^'<]*')/g, seen = {}, m; while ((m = re.exec(inner))) { if (seen[m[1]]) return true; seen[m[1]] = 1; } return false; }
function badNs(inner) { if (dupAttr(inner)) return true; var m, re = /\sxmlns(?::[\w.\-]+)?\s*=\s*("[^"]*"|'[^']*')/g; while ((m = re.exec(inner))) { if (/[\s\x00-\x1f\x7f<>{}|\\^`]/.test(m[1].slice(1, -1))) return true; } return false; }
function scan(s) {
  var stack = [], i = 0, n = s.length, lastGood = 0, err = null, lastTagEnd = 0, rootDone = false;
  while (i < n) {
    var lt = s.indexOf('<', i);
    if (lt < 0) { if (rootDone && /\S/.test(s.substring(i))) { err = { pos: i, msg: 'còn nội dung thừa sau thẻ gốc' }; break; } lastGood = n; i = n; break; }
    lastGood = lt;
    var txt = s.substring(i, lt);
    if (rootDone && /\S/.test(txt)) { err = { pos: i, msg: 'còn nội dung thừa sau thẻ gốc' }; break; }
    if (txt && (/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/.test(txt) || /&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(txt))) { err = { pos: i, msg: 'ký tự/thực thể không hợp lệ trong nội dung' }; break; }
    if (s.substr(lt, 4) === '<!--') { var e = s.indexOf('-->', lt + 4); if (e < 0) { err = { pos: lt, msg: 'chú thích không đóng' }; break; } i = e + 3; lastGood = i; continue; }
    if (s.substr(lt, 9) === '<![CDATA[') { var e2 = s.indexOf(']]>', lt + 9); if (e2 < 0) { err = { pos: lt, msg: 'CDATA không đóng' }; break; } i = e2 + 3; lastGood = i; continue; }
    if (s.charAt(lt + 1) === '?') { var e3 = s.indexOf('?>', lt + 2); if (e3 < 0) { err = { pos: lt, msg: 'khai báo ?> không đóng' }; break; } i = e3 + 2; lastGood = i; continue; }
    if (s.charAt(lt + 1) === '!') { var e4 = s.indexOf('>', lt + 2); if (e4 < 0) { err = { pos: lt, msg: 'khai báo không đóng' }; break; } i = e4 + 1; lastGood = i; continue; }
    var closing = s.charAt(lt + 1) === '/', j = lt + (closing ? 2 : 1), q = 0, selfClose = false, end = -1;
    var k = j; while (k < n && !/[\s>\/]/.test(s.charAt(k))) k++;
    var name = s.substring(j, k);
    if (!name || !/^[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?$/.test(name)) { err = { pos: lt, msg: 'thẻ có tên sai' }; break; }
    for (; k < n; k++) { var c = s.charAt(k); if (q) { if (c === q) q = 0; } else if (c === '"' || c === "'") q = c; else if (c === '>') { end = k; break; } }
    if (end < 0) { err = { pos: lt, msg: 'thẻ bị cắt giữa chừng', cut: true }; break; }
    var inner = s.substring(j, end).replace(/\/$/, '');
    if (!closing && (badNs(inner) || !/^[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?(\s+[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?\s*=\s*("[^"<]*"|'[^'<]*'))*\s*$/.test(inner))) { err = { pos: lt, msg: 'thẻ <' + name + '> có thuộc tính sai' }; break; }
    if (closing && inner.replace(/\s+$/, '') !== name) { err = { pos: lt, msg: 'thẻ đóng </' + name + '> có ký tự thừa' }; break; }
    selfClose = s.charAt(end - 1) === '/';
    if (closing) {
      if (!stack.length || stack[stack.length - 1] !== name) { err = { pos: lt, msg: 'thẻ đóng </' + name + '> không khớp' + (stack.length ? ' (đang mở <' + stack[stack.length - 1] + '>)' : '') }; break; }
      stack.pop();
    } else { if (rootDone) { err = { pos: lt, msg: 'có thêm thẻ gốc thứ hai' }; break; } if (!selfClose) stack.push(name); else if (!stack.length) rootDone = true; }
    if (closing && !stack.length) rootDone = true;
    i = end + 1; lastGood = i; lastTagEnd = i;
  }
  return { stack: stack, err: err, lastGood: lastGood, ok: !err && stack.length === 0 };
}
function repairXml(s, trunc) {
  var out = [], stack = [], i = 0, n = s.length, drops = 0, cutTail = false;
  function text(t) { if (!t) return; var t2 = t.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '').replace(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;'); if (t2 !== t) drops++; out.push(t2); }
  while (i < n) {
    if (trunc && drops > 0) { cutTail = true; break; }
    var lt = s.indexOf('<', i);
    if (lt < 0) { text(s.substring(i)); i = n; break; }
    text(s.substring(i, lt));
    var rest4 = s.substr(lt, 9);
    if (rest4.indexOf('<!--') === 0) { var e = s.indexOf('-->', lt + 4); if (e < 0) { cutTail = true; break; } out.push(s.substring(lt, e + 3)); i = e + 3; continue; }
    if (rest4 === '<![CDATA[') { var e2 = s.indexOf(']]>', lt + 9); if (e2 < 0) { cutTail = true; break; } out.push(s.substring(lt, e2 + 3)); i = e2 + 3; continue; }
    if (s.charAt(lt + 1) === '?') { var e3 = s.indexOf('?>', lt + 2); if (e3 < 0) { cutTail = true; break; } out.push(s.substring(lt, e3 + 2)); i = e3 + 2; continue; }
    if (s.charAt(lt + 1) === '!') { var e4 = s.indexOf('>', lt + 2); if (e4 < 0) { cutTail = true; break; } out.push(s.substring(lt, e4 + 1)); i = e4 + 1; continue; }
    var closing = s.charAt(lt + 1) === '/', q = 0, end = -1, k = lt + 1;
    for (; k < n; k++) { var c = s.charAt(k); if (q) { if (c === q) q = 0; } else if (c === '"' || c === "'") q = c; else if (c === '>') { end = k; break; } else if (c === '<' && k > lt) break; }
    if (end < 0) { if (k >= n) { cutTail = true; break; } drops++; i = k; continue; } // thẻ dở dang rồi gặp '<' khác: bỏ thẻ
    var tok = s.substring(lt, end + 1), inner = tok.substring(closing ? 2 : 1, tok.length - 1).replace(/\/$/, ''), nm = /^[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?/.exec(inner);
    if (!nm) { drops++; i = end + 1; continue; }
    if (closing && inner.replace(/\s+$/, '') !== nm[0]) { drops++; i = end + 1; continue; }
    if (closing) {
      var idx = stack.lastIndexOf(nm[0]);
      if (idx < 0) { drops++; } else { while (stack.length - 1 > idx) { out.push('</' + stack.pop() + '>'); drops++; } stack.pop(); out.push(tok); if (!stack.length) { if (/\S/.test(s.substring(end + 1))) drops++; i = n; break; } }
    } else {
      if (badNs(inner) || !/^[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?(\s+[A-Za-z_][\w.\-]*(?::[A-Za-z_][\w.\-]*)?\s*=\s*("[^"<]*"|'[^'<]*'))*\s*$/.test(inner)) { drops++; i = end + 1; continue; }
      out.push(tok); if (tok.charAt(tok.length - 2) !== '/') stack.push(nm[0]);
    }
    i = end + 1;
  }
  var closed = stack.length;
  while (stack.length) out.push('</' + stack.pop() + '>');
  return { text: out.join(''), closed: closed, drops: drops, cutTail: cutTail, changed: closed > 0 || drops > 0 || cutTail };
}
KP.xml = {
  check: scan,
  /* Sửa XML hỏng/cụt: bỏ token hỏng, sửa & và ký tự cấm, đóng các thẻ còn mở. */
  close: function (s, trunc) { var r = scan(s); if (r.ok) return { text: s, closed: 0, drops: 0, changed: false }; return repairXml(s, trunc); }
};
/* File XML đứng riêng (.dae Collada, .svg, .kml...): kiểm đủ thẻ; bị cắt thì đóng thẻ, DAE bỏ khối hình dở. HTML bỏ qua vì cho phép thẻ không đóng. */
function chu(b) { return KP.util.fromUtf8(b); }
KP.formats = KP.formats || {};
KP.formats.xml = {
  analyze: function (b, ctx) {
    if (ctx.det.hint === 'html' || b.length > 250e6) { ctx.add('info', 'xml-bo-qua', 'Không kiểm sâu cấu trúc file này'); ctx.meta.chuaKiem = true; return; }
    var s = chu(b), r = scan(s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s);
    if (r.ok) ctx.add('ok', 'xml-ok', 'Cấu trúc thẻ đầy đủ');
    else ctx.add('loi', 'xml-hong', r.err && !r.err.cut ? 'Cấu trúc bị hỏng: ' + r.err.msg : 'File bị cắt cụt: còn ' + r.stack.length + ' thẻ chưa đóng', 'Phần mềm mở sẽ báo lỗi.');
  },
  repair: function (b, ctx, out) {
    if (!ctx.findings.some(function (f) { return f.ma === 'xml-hong'; })) return;
    var s = chu(b), dae = ctx.det.hint === 'dae', bo = 0;
    if (dae) { var mo = s.lastIndexOf('<geometry '); if (mo >= 0 && s.indexOf('</geometry>', mo) < 0) { s = s.slice(0, mo); bo = 1; } }
    var t = repairXml(s, false).text, ids = [], m, re = /<geometry [^>]*id="([^"]+)"/g;
    if (dae) {
      while ((m = re.exec(t))) ids.push(m[1]);
      if (ids.length && t.indexOf('<library_visual_scenes') < 0) t = t.replace(/<\/COLLADA>\s*$/, '<library_visual_scenes><visual_scene id="kp"><node>' + ids.map(function (i) { return '<instance_geometry url="#' + i + '"/>'; }).join('') + '</node></visual_scene></library_visual_scenes><scene><instance_visual_scene url="#kp"/></scene></COLLADA>');
    }
    var mota = dae ? 'Đã đóng thẻ: giữ ' + ids.length + ' khối hình trọn vẹn' + (bo ? ', bỏ 1 khối dở dang' : '') + '; phần sau chỗ cắt đã mất' : 'Đã đóng các thẻ còn mở; phần sau chỗ cắt đã mất';
    out.push({ name: KP.util.stem(ctx.name) + '.khoi-phuc.' + (ctx.det.hint || ctx.ext || 'xml'), bytes: KP.util.utf8(t), mota: mota, tin: dae && !ids.length ? 10 : 50 });
    (out.actions = out.actions || []).push(mota + '.');
    out.partial = true;
  }
};
/* Bỏ phần tử/thuộc tính dùng tiền tố namespace chưa khai báo (tên thẻ bị đổi bit thành tiền tố lạ). Trả {text, drops}. */
KP.xml.fixPrefix = function (t) { // bỏ thuộc tính/phần tử dùng tiền tố chưa khai báo xmlns trong phạm vi (cha/chính nó)
  var out = [], stack = [], i = 0, n = t.length, drops = 0, skip = 0, skipName = '';
  function inScope(pf) { if (pf === 'xml' || pf === 'xmlns') return true; for (var k = stack.length - 1; k >= 0; k--) if (stack[k].d[pf]) return true; return false; }
  while (i < n) {
    var lt = t.indexOf('<', i);
    if (lt < 0) { if (!skip) out.push(t.substring(i)); break; }
    if (!skip) out.push(t.substring(i, lt));
    var c1 = t.charAt(lt + 1);
    if (c1 === '?' || c1 === '!') { var e0 = c1 === '?' ? t.indexOf('?>', lt) : t.indexOf('>', lt); if (e0 < 0) { if (!skip) out.push(t.substring(lt)); break; } e0 += c1 === '?' ? 2 : 1; if (!skip) out.push(t.substring(lt, e0)); i = e0; continue; }
    var q = 0, end = -1; for (var k2 = lt + 1; k2 < n; k2++) { var ch = t.charAt(k2); if (q) { if (ch === q) q = 0; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '>') { end = k2; break; } }
    if (end < 0) { if (!skip) out.push(t.substring(lt)); break; }
    var tok = t.substring(lt, end + 1), closing = c1 === '/', self = /\/>$/.test(tok), nm = /^<\/?([A-Za-z_][\w.:\-]*)/.exec(tok); i = end + 1;
    if (!nm) { if (!skip) out.push(tok); continue; }
    var name = nm[1], pf = name.indexOf(':') > 0 ? name.split(':')[0] : '';
    if (closing) {
      if (skip) { if (name === skipName) { skip--; } continue; }
      stack.pop(); out.push(tok); continue;
    }
    if (skip) { if (!self && name === skipName) skip++; continue; }
    var d = {}, am; var ar = /\sxmlns:([A-Za-z_][\w.\-]*)\s*=/g; while ((am = ar.exec(tok))) d[am[1]] = 1;
    stack.push({ d: d });
    if (pf && !inScope(pf)) { stack.pop(); drops++; if (!self) { skip = 1; skipName = name; } continue; }
    var tok2 = tok.replace(/(\s)([A-Za-z_][\w.\-]*):([\w.\-]+)\s*=\s*("[^"]*"|'[^']*')/g, function (all, sp, apf) { if (apf === 'xmlns' || inScope(apf)) return all; drops++; return ''; });
    out.push(tok2); if (self) stack.pop();
  }
  return { text: out.join(''), drops: drops };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

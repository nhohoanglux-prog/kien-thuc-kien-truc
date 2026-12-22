(function (root) {
'use strict';
var KP = root.KP;
/* Bộ kiểm XML nhẹ + đóng thẻ cho XML bị cắt cụt. Không cần DOMParser nên chạy được ở Node. */
function scan(s) {
  var stack = [], i = 0, n = s.length, lastGood = 0, err = null, lastTagEnd = 0;
  while (i < n) {
    var lt = s.indexOf('<', i);
    if (lt < 0) { lastGood = n; i = n; break; }
    lastGood = lt;
    var txt = s.substring(i, lt);
    if (txt && (/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/.test(txt) || /&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(txt))) { err = { pos: i, msg: 'ký tự/thực thể không hợp lệ trong nội dung' }; break; }
    if (s.substr(lt, 4) === '<!--') { var e = s.indexOf('-->', lt + 4); if (e < 0) { err = { pos: lt, msg: 'chú thích không đóng' }; break; } i = e + 3; lastGood = i; continue; }
    if (s.substr(lt, 9) === '<![CDATA[') { var e2 = s.indexOf(']]>', lt + 9); if (e2 < 0) { err = { pos: lt, msg: 'CDATA không đóng' }; break; } i = e2 + 3; lastGood = i; continue; }
    if (s.charAt(lt + 1) === '?') { var e3 = s.indexOf('?>', lt + 2); if (e3 < 0) { err = { pos: lt, msg: 'khai báo ?> không đóng' }; break; } i = e3 + 2; lastGood = i; continue; }
    if (s.charAt(lt + 1) === '!') { var e4 = s.indexOf('>', lt + 2); if (e4 < 0) { err = { pos: lt, msg: 'khai báo không đóng' }; break; } i = e4 + 1; lastGood = i; continue; }
    var closing = s.charAt(lt + 1) === '/', j = lt + (closing ? 2 : 1), q = 0, selfClose = false, end = -1;
    var k = j; while (k < n && !/[\s>\/]/.test(s.charAt(k))) k++;
    var name = s.substring(j, k);
    if (!name || !/^[A-Za-z_:][\w:.\-]*$/.test(name)) { err = { pos: lt, msg: 'thẻ có tên sai' }; break; }
    for (; k < n; k++) { var c = s.charAt(k); if (q) { if (c === q) q = 0; } else if (c === '"' || c === "'") q = c; else if (c === '>') { end = k; break; } }
    if (end < 0) { err = { pos: lt, msg: 'thẻ bị cắt giữa chừng', cut: true }; break; }
    var inner = s.substring(j, end).replace(/\/$/, '');
    if (!closing && !/^[A-Za-z_:][\w:.\-]*(\s+[A-Za-z_:][\w:.\-]*\s*=\s*("[^"<]*"|'[^'<]*'))*\s*$/.test(inner)) { err = { pos: lt, msg: 'thẻ <' + name + '> có thuộc tính sai' }; break; }
    selfClose = s.charAt(end - 1) === '/';
    if (closing) {
      if (!stack.length || stack[stack.length - 1] !== name) { err = { pos: lt, msg: 'thẻ đóng </' + name + '> không khớp' + (stack.length ? ' (đang mở <' + stack[stack.length - 1] + '>)' : '') }; break; }
      stack.pop();
    } else if (!selfClose) stack.push(name);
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
    var tok = s.substring(lt, end + 1), inner = tok.substring(closing ? 2 : 1, tok.length - 1).replace(/\/$/, ''), nm = /^[A-Za-z_:][\w:.\-]*/.exec(inner);
    if (!nm) { drops++; i = end + 1; continue; }
    if (closing) {
      var idx = stack.lastIndexOf(nm[0]);
      if (idx < 0) { drops++; } else { while (stack.length - 1 > idx) { out.push('</' + stack.pop() + '>'); drops++; } stack.pop(); out.push(tok); }
    } else {
      if (!/^[A-Za-z_:][\w:.\-]*(\s+[A-Za-z_:][\w:.\-]*\s*=\s*("[^"<]*"|'[^'<]*'))*\s*$/.test(inner)) { drops++; i = end + 1; continue; }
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
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

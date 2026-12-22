/* Khóa bảo mật + lịch sử cục bộ. Chỉ lưu trong trình duyệt của máy này (localStorage), MÃ HÓA AES-256-GCM,
   khóa sinh từ mã PIN bằng PBKDF2-SHA256. Mã PIN không lưu ở đâu cả; quên mã = chỉ còn cách xóa lịch sử.
   Giới hạn (nói thẳng): khóa này chặn người lạ xem giao diện + đọc lịch sử đã lưu; nó không phải "két sắt" –
   ai ngồi sẵn trên máy đã đăng nhập vẫn mở được trang web (file gốc của bạn thì tool không giữ). */
(function (root) {
'use strict'; var KP = root.KP, U = KP.util;
var P = 'kp-sec-', MAX = 3, ITER = 250000;
var S = KP.secure = { MAX: MAX, key: null };
function ls() { try { return root.localStorage; } catch (e) { return null; } }
function get(k) { var s = ls(); try { return s ? JSON.parse(s.getItem(P + k)) : null; } catch (e) { return null; } }
function put(k, v) { var s = ls(); if (!s) throw new Error('trình duyệt không cho lưu cục bộ'); s.setItem(P + k, JSON.stringify(v)); }
function del(k) { var s = ls(); if (s) s.removeItem(P + k); }
function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function rnd(n) { return root.crypto.getRandomValues(new Uint8Array(n)); }
function derive(pin, salt, iter) {
  var sub = root.crypto.subtle;
  return sub.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']).then(function (m) { return sub.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); });
}
function enc(key, obj) { var iv = rnd(12); return root.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj))).then(function (ct) { return { iv: b64(iv), ct: b64(new Uint8Array(ct)) }; }); }
function dec(key, o) { return root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct)).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); }); }
S.ok = function () { return !!(root.crypto && root.crypto.subtle && ls()); };
S.hasPin = function () { return !!get('meta'); };
S.unlocked = function () { return !!S.key; };
S.pinOk = function (pin) { return typeof pin === 'string' && pin.length >= 6; };
S.setPin = function (pin) { // đặt mã lần đầu (chưa có mã) – lịch sử cũ nếu có sẽ bị bỏ vì không giải mã được
  if (!S.pinOk(pin)) return Promise.reject(new Error('Mã tối thiểu 6 ký tự'));
  S.clearHistory(); var salt = rnd(16);
  return derive(pin, salt, ITER).then(function (k) { return enc(k, 'kp-ok').then(function (c) { put('meta', { v: 1, salt: b64(salt), iter: ITER, chk: c, fails: 0, until: 0 }); S.key = k; }); });
};
S.unlock = function (pin) {
  var m = get('meta'); if (!m) return Promise.reject(new Error('Chưa đặt mã'));
  var now = Date.now(); if (m.until && now < m.until) return Promise.reject(new Error('Nhập sai nhiều lần. Thử lại sau ' + Math.ceil((m.until - now) / 1000) + ' giây.'));
  return derive(pin, unb64(m.salt), m.iter).then(function (k) {
    return dec(k, m.chk).then(function (v) { if (v !== 'kp-ok') throw 0; m.fails = 0; m.until = 0; put('meta', m); S.key = k; }, function () {
      m.fails = (m.fails || 0) + 1; m.until = m.fails >= 3 ? Date.now() + Math.min(300000, 5000 * Math.pow(2, m.fails - 3)) : 0; put('meta', m); throw new Error('Sai mã' + (m.until ? ' – bị khóa tạm vài giây' : ''));
    });
  });
};
S.lock = function () { S.key = null; };
S.changePin = function (oldPin, newPin) { // giữ lại lịch sử: giải mã bằng khóa cũ, mã hóa lại bằng khóa mới
  if (!S.pinOk(newPin)) return Promise.reject(new Error('Mã mới tối thiểu 6 ký tự'));
  return S.unlock(oldPin).then(function () { return S.list(); }).then(function (rows) {
    var salt = rnd(16); return derive(newPin, salt, ITER).then(function (k) { return enc(k, 'kp-ok').then(function (c) {
      var ents = rows.slice().reverse(); S.key = k; put('meta', { v: 1, salt: b64(salt), iter: ITER, chk: c, fails: 0, until: 0 }); S.clearHistory();
      return ents.reduce(function (p, e) { return p.then(function () { return S.add(e, true); }); }, Promise.resolve());
    }); });
  });
};
S.reset = function () { S.clearHistory(); del('meta'); S.key = null; }; // quên mã: xóa khóa + lịch sử
function ids() { return get('ids') || []; }
S.count = function () { return ids().length; };
S.size = function () { var s = ls(), n = 0; if (!s) return 0; ids().forEach(function (i) { var v = s.getItem(P + 'h-' + i); n += v ? v.length : 0; }); return n; };
S.add = function (entry, keepId) { // entry: object thường; tự giữ tối đa MAX bản mới nhất
  if (!S.key) return Promise.reject(new Error('Chưa mở khóa'));
  var id = keepId && entry.id ? entry.id : String(Date.now()) + Math.random().toString(36).slice(2, 5); entry.id = id; entry.ts = entry.ts || Date.now();
  return enc(S.key, entry).then(function (c) {
    var l = ids().filter(function (x) { return x !== id; }); l.push(id);
    while (l.length > MAX) del('h-' + l.shift());
    put('h-' + id, c); put('ids', l); return id;
  });
};
S.update = function (id, fn) { return S.get(id).then(function (e) { if (!e) return null; fn(e); return S.add(e, true); }); };
S.get = function (id) { if (!S.key) return Promise.reject(new Error('Chưa mở khóa')); var c = get('h-' + id); return c ? dec(S.key, c) : Promise.resolve(null); };
S.list = function () { var l = ids(); return Promise.all(l.map(function (i) { return S.get(i).catch(function () { return null; }); })).then(function (r) { return r.filter(Boolean).sort(function (a, b) { return b.ts - a.ts; }); }); };
S.remove = function (id) { del('h-' + id); put('ids', ids().filter(function (x) { return x !== id; })); };
S.clearHistory = function () { ids().forEach(function (i) { del('h-' + i); }); del('ids'); };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

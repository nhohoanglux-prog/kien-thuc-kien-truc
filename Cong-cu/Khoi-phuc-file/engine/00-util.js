/* Recover File vạn năng – Nho Phúc – lõi dùng chung cho web, app Windows/Mac và dòng lệnh.
   Chỉ ĐỌC dữ liệu vào; mọi hàm sửa trả về bản sao mới, không bao giờ ghi lên file gốc. */
(function (root) {
'use strict';
var KP = root.KP = root.KP || {};
KP.VERSION = '0.2.60';
KP.TEN = 'Recover File vạn năng – Nho Phúc';
KP.CAPNHAT = '15:20 ngày 25/12/2026 (giờ Việt Nam)';   // sửa cùng lúc với VERSION
/* Tìm nhiều tên một lúc (cách nhau dấu phẩy): không kể hoa/thường, dấu tiếng Việt, gạch nối. "7950-7965" = khoảng số ảnh.
   Tên máy ảnh khi xóa bị mất chữ đầu nên từ khóa có số (DSC_7347) còn khớp theo số cuối của tên. Trả null nếu không gõ gì. */
KP.timTen = function (q) {
  var bo = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); };
  var soCuoi = function (s) { var m = s.replace(/\.[a-z0-9]{1,5}$/, '').match(/\d+/g); return m ? +m[m.length - 1] : -1; };
  var tu = String(q || '').split(/[,;\n]+/).map(function (x) { return bo(x.trim()); }).filter(Boolean);
  if (!tu.length) return null;
  return function (ten) {
    var n = bo(ten.replace(/^(\[[^\]]*\] )+/, '')), goc = n.replace(/^.*\//, ''), lien = n.replace(/[\s_\-]+/g, ''), so = soCuoi(goc);
    return tu.some(function (t) {
      var k = /^(\d{2,})\s*-\s*(\d{2,})$/.exec(t); if (k) return so >= +k[1] && so <= +k[2];
      if (t.split(/[\s_\-]+/).filter(Boolean).every(function (w) { return lien.indexOf(w) >= 0; })) return true;
      var d = /\d{3,}(?=(\.[a-z0-9]+)?$)/.exec(t); return !!d && so === +d[0];
    });
  };
};

var U = KP.util = {};
U.u8 = function (a) { return a instanceof Uint8Array ? a : new Uint8Array(a); };
U.u16 = function (b, o) { return b[o] | (b[o + 1] << 8); };
U.u32 = function (b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; };
U.be16 = function (b, o) { return (b[o] << 8) | b[o + 1]; };
U.be32 = function (b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; };
U.w16 = function (b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; };
U.w32 = function (b, o, v) { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; b[o + 2] = (v >>> 16) & 255; b[o + 3] = (v >>> 24) & 255; };
U.wbe32 = function (b, o, v) { b[o] = (v >>> 24) & 255; b[o + 1] = (v >>> 16) & 255; b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255; };
U.str = function (b, o, n) { var s = ''; for (var i = o; i < o + n && i < b.length; i++) s += String.fromCharCode(b[i]); return s; };
U.latin1 = function (b) { var s = '', CH = 8192; for (var i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(b.length, i + CH))); return s; };
U.fromLatin1 = function (s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
U.utf8 = function (s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); return U.fromLatin1(unescape(encodeURIComponent(s))); };
U.fromUtf8 = function (b) { if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b); return decodeURIComponent(escape(U.latin1(b))); };
U.utf16le = function (b, o, n) { var s = ''; for (var i = o; i + 1 < o + n && i + 1 < b.length; i += 2) s += String.fromCharCode(b[i] | (b[i + 1] << 8)); return s; };
U.startsWith = function (b, sig, off) { off = off || 0; if (b.length < off + sig.length) return false; for (var i = 0; i < sig.length; i++) if (b[off + i] !== sig[i]) return false; return true; };
U.ascii = function (s) { var a = []; for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i)); return a; };
U.indexOf = function (b, pat, from, to) {
  if (typeof pat === 'string') pat = U.ascii(pat);
  var n = pat.length, end = Math.min(to === undefined ? b.length : to, b.length) - n, p0 = pat[0];
  for (var i = from || 0; i <= end; i++) { if (b[i] !== p0) continue; var k = 1; while (k < n && b[i + k] === pat[k]) k++; if (k === n) return i; }
  return -1;
};
U.lastIndexOf = function (b, pat, from) {
  if (typeof pat === 'string') pat = U.ascii(pat);
  var n = pat.length;
  for (var i = Math.min(from === undefined ? b.length - n : from, b.length - n); i >= 0; i--) { var k = 0; while (k < n && b[i + k] === pat[k]) k++; if (k === n) return i; }
  return -1;
};
U.concat = function (parts) {
  var n = 0, i; for (i = 0; i < parts.length; i++) n += parts[i].length;
  var out = new Uint8Array(n), o = 0; for (i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; } return out;
};
U.copy = function (b) { var c = new Uint8Array(b.length); c.set(b); return c; };

// CRC-32
var T = null;
U.crc32 = function (b, start, end, crc) {
  if (!T) { T = new Int32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); T[n] = c; } }
  var cc = ~(crc || 0); start = start || 0; end = end === undefined ? b.length : end;
  for (var i = start; i < end; i++) cc = T[(cc ^ b[i]) & 255] ^ (cc >>> 8);
  return (~cc) >>> 0;
};
U.adler32 = function (b) { var a = 1, c = 0; for (var i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; c = (c + a) % 65521; } return ((c << 16) | a) >>> 0; };

// Shannon entropy (bit/byte) trên mẫu đầu + giữa + cuối
U.entropy = function (b) {
  var cnt = new Uint32Array(256), n = 0;
  function add(s, e) { for (var i = s; i < e; i++) cnt[b[i]]++; n += e - s; }
  var W = 65536;
  if (b.length <= W * 3) add(0, b.length); else { add(0, W); var m = (b.length >> 1) - (W >> 1); add(m, m + W); add(b.length - W, b.length); }
  if (!n) return 0;
  var h = 0; for (var i = 0; i < 256; i++) if (cnt[i]) { var p = cnt[i] / n; h -= p * Math.log(p) / Math.LN2; }
  return h;
};
// tỷ lệ byte 0 ở đầu/đuôi
U.zeroRun = function (b, fromEnd) {
  var n = 0;
  if (fromEnd) { for (var i = b.length - 1; i >= 0 && b[i] === 0; i--) n++; } else { for (var j = 0; j < b.length && b[j] === 0; j++) n++; }
  return n;
};
U.allSame = function (b) { if (!b.length) return false; var v = b[0]; for (var i = 1; i < b.length; i++) if (b[i] !== v) return false; return true; };
U.hex = function (b, o, n) { var s = []; for (var i = o; i < o + n && i < b.length; i++) s.push((b[i] < 16 ? '0' : '') + b[i].toString(16)); return s.join(' ').toUpperCase(); };
U.extOf = function (name) { var m = /\.([^.\\\/]+)$/.exec(name || ''); return m ? m[1].toLowerCase() : ''; };
U.baseOf = function (name) { return (name || 'file').replace(/^.*[\\\/]/, ''); };
U.stem = function (name) { return U.baseOf(name).replace(/\.[^.]+$/, ''); };
U.fmtSize = function (n) { if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB'; return (n / 1073741824).toFixed(2) + ' GB'; };

// SHA-256 (đồng bộ, thuần JS) để chứng minh file gốc không đổi
var K256 = null;
U.sha256 = function (b) {
  if (!K256) { K256 = []; var p = [], n = 2; while (K256.length < 64) { var pr = true; for (var j = 0; j < p.length; j++) if (n % p[j] === 0) { pr = false; break; } if (pr) { p.push(n); K256.push((Math.pow(n, 1 / 3) % 1 * 4294967296) | 0); } n++; } }
  var H = [], pp = [], q = 2; while (H.length < 8) { var ok = true; for (var j2 = 0; j2 < pp.length; j2++) if (q % pp[j2] === 0) { ok = false; break; } if (ok) { pp.push(q); H.push((Math.pow(q, 0.5) % 1 * 4294967296) | 0); } q++; }
  var l = b.length, tot = ((l + 9 + 63) >> 6) << 6, w = new Int32Array(64), i, t;
  function blk(buf, off) {
    for (i = 0; i < 16; i++) w[i] = (buf[off + 4 * i] << 24) | (buf[off + 4 * i + 1] << 16) | (buf[off + 4 * i + 2] << 8) | buf[off + 4 * i + 3];
    for (i = 16; i < 64; i++) { var a = w[i - 15], c = w[i - 2]; var s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3), s1 = ((c >>> 17) | (c << 15)) ^ ((c >>> 19) | (c << 13)) ^ (c >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    var A = H[0], B = H[1], C = H[2], D = H[3], E = H[4], F = H[5], G = H[6], Hh = H[7];
    for (i = 0; i < 64; i++) { var S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7)), ch = (E & F) ^ (~E & G), t1 = (Hh + S1 + ch + K256[i] + w[i]) | 0, S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10)), mj = (A & B) ^ (A & C) ^ (B & C), t2 = (S0 + mj) | 0; Hh = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0; }
    H[0] = (H[0] + A) | 0; H[1] = (H[1] + B) | 0; H[2] = (H[2] + C) | 0; H[3] = (H[3] + D) | 0; H[4] = (H[4] + E) | 0; H[5] = (H[5] + F) | 0; H[6] = (H[6] + G) | 0; H[7] = (H[7] + Hh) | 0;
  }
  var full = l - (l % 64);
  for (t = 0; t < full; t += 64) blk(b, t);
  var tail = new Uint8Array(tot - full); tail.set(b.subarray(full)); tail[l - full] = 0x80;
  var bits = l * 8; U.wbe32(tail, tail.length - 4, bits >>> 0); U.wbe32(tail, tail.length - 8, Math.floor(l / 536870912));
  for (t = 0; t < tail.length; t += 64) blk(tail, t);
  var out = ''; for (i = 0; i < 8; i++) out += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
  return out;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

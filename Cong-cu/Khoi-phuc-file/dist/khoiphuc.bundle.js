/* Recover File vạn năng – Nho Phúc v0.2.63 – tạo bởi dong-goi.py, đừng sửa tay (sửa trong engine/ và web/) */
/* Recover File vạn năng – Nho Phúc – lõi dùng chung cho web, app Windows/Mac và dòng lệnh.
   Chỉ ĐỌC dữ liệu vào; mọi hàm sửa trả về bản sao mới, không bao giờ ghi lên file gốc. */
(function (root) {
'use strict';
var KP = root.KP = root.KP || {};
KP.VERSION = '0.2.63';
KP.TEN = 'Recover File vạn năng – Nho Phúc';
KP.CAPNHAT = '20:07 ngày 25/12/2026 (giờ Việt Nam)';   // sửa cùng lúc với VERSION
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

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Inflate thuần JS, chịu lỗi: nếu luồng bị cắt/hỏng vẫn trả phần giải được.
   inflate(b, start, maxOut) -> { out: Uint8Array, complete: bool, end: vị trí byte sau luồng, error: string|null } */
var LBASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
var LEXT = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
var DBASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
var DEXT = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
var CLORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
function build(lens, n) {
  var count = new Uint16Array(16), offs = new Uint16Array(16), syms = new Uint16Array(n), i;
  for (i = 0; i < n; i++) count[lens[i]]++;
  count[0] = 0;
  for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
  for (i = 0; i < n; i++) if (lens[i]) syms[offs[lens[i]]++] = i;
  return { count: count, syms: syms };
}
var fixedL = null, fixedD = null;
function inflate(src, start, maxOut) {
  start = start || 0; maxOut = maxOut || 0x7fffffff;
  var pos = start, bitBuf = 0, bitCnt = 0, out = new Uint8Array(Math.max(1024, Math.min(src.length * 4, 1 << 24))), op = 0, err = null, complete = false;
  var N = src.length;
  function ensure(n) { if (op + n > out.length) { var m = new Uint8Array(Math.min(Math.max(out.length * 2, op + n), maxOut + 300)); m.set(out.subarray(0, op)); out = m; } }
  function bits(n) {
    while (bitCnt < n) { if (pos >= N) throw 'eof'; bitBuf |= src[pos++] << bitCnt; bitCnt += 8; }
    var v = bitBuf & ((1 << n) - 1); bitBuf >>>= n; bitCnt -= n; return v;
  }
  function decode(h) {
    var code = 0, first = 0, index = 0;
    for (var len = 1; len < 16; len++) {
      code |= bits(1); var c = h.count[len];
      if (code - c < first) return h.syms[index + (code - first)];
      index += c; first += c; first <<= 1; code <<= 1;
    }
    throw 'huff';
  }
  try {
    var last;
    do {
      last = bits(1); var type = bits(2);
      if (type === 0) {
        bitBuf = 0; bitCnt = 0;
        if (pos + 4 > N) throw 'eof';
        var len = src[pos] | (src[pos + 1] << 8), nlen = src[pos + 2] | (src[pos + 3] << 8); pos += 4;
        if ((len ^ 0xffff) !== nlen) throw 'stored';
        var take = Math.min(len, N - pos); ensure(take); out.set(src.subarray(pos, pos + take), op); op += take; pos += take;
        if (take < len) throw 'eof';
      } else if (type === 1 || type === 2) {
        var hl, hd;
        if (type === 1) {
          if (!fixedL) { var l = new Uint8Array(288), k; for (k = 0; k < 144; k++) l[k] = 8; for (; k < 256; k++) l[k] = 9; for (; k < 280; k++) l[k] = 7; for (; k < 288; k++) l[k] = 8; fixedL = build(l, 288); var d = new Uint8Array(30); for (k = 0; k < 30; k++) d[k] = 5; fixedD = build(d, 30); }
          hl = fixedL; hd = fixedD;
        } else {
          var nlen2 = bits(5) + 257, ndist = bits(5) + 1, ncode = bits(4) + 4, lens = new Uint8Array(320), i;
          if (nlen2 > 286 || ndist > 30) throw 'counts';
          for (i = 0; i < ncode; i++) lens[CLORD[i]] = bits(3);
          var hc = build(lens.subarray(0, 19), 19); lens = new Uint8Array(320); i = 0;
          while (i < nlen2 + ndist) {
            var sym = decode(hc);
            if (sym < 16) lens[i++] = sym;
            else { var prev = 0, rep; if (sym === 16) { if (!i) throw 'rep'; prev = lens[i - 1]; rep = 3 + bits(2); } else if (sym === 17) rep = 3 + bits(3); else rep = 11 + bits(7); if (i + rep > nlen2 + ndist) throw 'rep'; while (rep--) lens[i++] = prev; }
          }
          hl = build(lens.subarray(0, nlen2), nlen2); hd = build(lens.subarray(nlen2, nlen2 + ndist), ndist);
        }
        for (;;) {
          var s = decode(hl);
          if (s < 256) { ensure(1); out[op++] = s; }
          else if (s === 256) break;
          else {
            s -= 257; if (s >= 29) throw 'len';
            var ln = LBASE[s] + bits(LEXT[s]), ds = decode(hd); if (ds >= 30) throw 'dist';
            var dist = DBASE[ds] + bits(DEXT[ds]);
            if (dist > op) throw 'far';
            ensure(ln); for (var q = 0; q < ln; q++) { out[op] = out[op - dist]; op++; }
          }
          if (op > maxOut) throw 'max';
        }
      } else throw 'type';
      if (op > maxOut) throw 'max';
    } while (!last);
    complete = true;
  } catch (e) { err = typeof e === 'string' ? e : String(e); }
  return { out: out.subarray(0, op), complete: complete, end: pos - (bitCnt >> 3), error: err };
}
KP.inflateRaw = inflate;
/* zlib (có tiêu đề 2 byte + adler32) */
KP.inflateZlib = function (src, start) {
  start = start || 0;
  if (src.length - start < 2 || (src[start] & 15) !== 8 || ((src[start] << 8) | src[start + 1]) % 31) { var r0 = inflate(src, start); r0.error = r0.error || 'zlib-header'; return r0; }
  var r = inflate(src, start + 2);
  if (r.complete && r.end + 4 <= src.length) { // kiểm adler32: dữ liệu nén bị đổi byte vẫn có thể "giải xong" nhưng ra rác
    var a = 1, bsum = 0, o = r.out; for (var i = 0; i < o.length; i++) { a = (a + o[i]) % 65521; bsum = (bsum + a) % 65521; }
    var want = ((src[r.end] << 24) | (src[r.end + 1] << 16) | (src[r.end + 2] << 8) | src[r.end + 3]) >>> 0;
    if ((((bsum << 16) | a) >>> 0) !== want) { r.adlerBad = true; r.complete = false; }
  }
  return r;
};
/* Ghi dạng "stored" (không nén) – hợp lệ ở mọi bộ đọc, không cần máy nén */
KP.zlibStore = function (data) {
  var nb = Math.max(1, Math.ceil(data.length / 65535)), out = new Uint8Array(2 + data.length + nb * 5 + 4), o = 0;
  out[o++] = 0x78; out[o++] = 0x01;
  for (var i = 0; i < nb; i++) {
    var s = i * 65535, n = Math.min(65535, data.length - s);
    out[o++] = i === nb - 1 ? 1 : 0; out[o++] = n & 255; out[o++] = n >> 8; out[o++] = (~n) & 255; out[o++] = ((~n) >> 8) & 255;
    out.set(data.subarray(s, s + n), o); o += n;
  }
  U.wbe32(out, o, U.adler32(data)); return out;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhận diện loại file THẬT theo nội dung (magic bytes), không tin đuôi file. */
var TYPES = KP.types = {
  pdf:  { nhan: 'PDF', ext: ['pdf', 'ai'], nhom: 'pdf' },
  jpg:  { nhan: 'Ảnh JPEG', ext: ['jpg', 'jpeg', 'jpe', 'jfif'], nhom: 'anh' },
  png:  { nhan: 'Ảnh PNG', ext: ['png'], nhom: 'anh' },
  gif:  { nhan: 'Ảnh GIF', ext: ['gif'], nhom: 'anh' },
  bmp:  { nhan: 'Ảnh BMP', ext: ['bmp', 'dib'], nhom: 'anh' },
  tif:  { nhan: 'Ảnh TIFF', ext: ['tif', 'tiff'], nhom: 'anh' },
  webp: { nhan: 'Ảnh WebP', ext: ['webp'], nhom: 'anh' },
  heic: { nhan: 'Ảnh HEIC/AVIF', ext: ['heic', 'heif', 'avif'], nhom: 'anh' },
  raw:  { nhan: 'Ảnh RAW máy ảnh', ext: ['cr2', 'cr3', 'nef', 'nrw', 'arw', 'sr2', 'srf', 'dng', 'raf', 'orf', 'rw2', 'pef', 'raw', '3fr', 'erf', 'kdc', 'mrw'], nhom: 'anh' },
  psd:  { nhan: 'Photoshop (PSD/PSB)', ext: ['psd', 'psb'], nhom: 'psd' },
  docx: { nhan: 'Word (DOCX)', ext: ['docx', 'docm', 'dotx', 'dotm'], nhom: 'zip' },
  xlsx: { nhan: 'Excel (XLSX)', ext: ['xlsx', 'xlsm', 'xltx', 'xltm'], nhom: 'zip' },
  pptx: { nhan: 'PowerPoint (PPTX)', ext: ['pptx', 'pptm', 'potx', 'ppsx'], nhom: 'zip' },
  zip:  { nhan: 'ZIP / gói nén', ext: ['zip', 'rbz', '3mf', 'kmz', 'odt', 'ods', 'odp', 'jar', 'epub', 'apk', 'vsix', 'skp_zip'], nhom: 'zip' },
  ole:  { nhan: 'Tài liệu OLE (DOC/XLS/PPT cũ)', ext: ['doc', 'xls', 'ppt', 'msg', 'pub', 'vsd', 'mpp', 'dot', 'xlt', 'pps'], nhom: 'ole' },
  rvt:  { nhan: 'Revit (RVT/RFA/RTE/RFT)', ext: ['rvt', 'rfa', 'rte', 'rft'], nhom: 'ole' },
  d5:   { nhan: 'D5 Render (.drs/.d5a)', ext: ['drs', 'd5a', 'd5s'], nhom: 'd5' },
  dwg:  { nhan: 'AutoCAD (DWG)', ext: ['dwg'], nhom: 'cad' },
  dxf:  { nhan: 'AutoCAD (DXF)', ext: ['dxf'], nhom: 'cad' },
  skp:  { nhan: 'SketchUp (SKP)', ext: ['skp', 'skb'], nhom: 'skp' },
  r3dm: { nhan: 'Rhino (3DM)', ext: ['3dm'], nhom: 'cad' },
  rtf:  { nhan: 'RTF', ext: ['rtf'], nhom: 'text' },
  z7:   { nhan: '7-Zip', ext: ['7z'], nhom: 'nen' },
  rar:  { nhan: 'RAR', ext: ['rar'], nhom: 'nen' },
  gz:   { nhan: 'GZIP', ext: ['gz', 'tgz'], nhom: 'nen' },
  mp4:  { nhan: 'Video MP4/MOV', ext: ['mp4', 'mov', 'm4v', 'm4a', '3gp'], nhom: 'media' },
  mp3:  { nhan: 'Âm thanh MP3', ext: ['mp3'], nhom: 'media' },
  sqlite: { nhan: 'SQLite', ext: ['db', 'sqlite', 'sqlite3'], nhom: 'db' },
  exe:  { nhan: 'Chương trình Windows (EXE/DLL)', ext: ['exe', 'dll', 'sys', 'msi'], nhom: 'exe' },
  ifc:  { nhan: 'IFC (BIM)', ext: ['ifc'], nhom: 'text' },
  xml:  { nhan: 'XML/HTML/SVG', ext: ['xml', 'svg', 'html', 'htm', 'dae', 'kml', 'gml', 'xaml'], nhom: 'text' },
  txt:  { nhan: 'Văn bản thuần', ext: ['txt', 'csv', 'json', 'md', 'log', 'ini', 'lsp', 'scr', 'obj', 'mtl', 'bat', 'ps1', 'rb', 'py', 'js', 'tsv', 'cfg'], nhom: 'text' },
  zero: { nhan: 'Rỗng / toàn số 0', ext: [], nhom: 'rong' },
  unknown: { nhan: 'Không nhận ra', ext: [], nhom: 'la' }
};
var RAWEXT = TYPES.raw.ext;
function textScore(b) {
  var n = Math.min(b.length, 4096), ok = 0, i;
  if (!n) return 0;
  for (i = 0; i < n; i++) { var c = b[i]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127) || c >= 128) ok++; }
  var nul = 0; for (i = 0; i < n; i++) if (b[i] === 0) nul++;
  if (nul / n > 0.10) return 0;
  return (ok + nul) / n;
}
KP.textScore = textScore;

/* Trả về { id, nhan, nhom, chiTiet, chacChan } */
KP.detect = function (b, name) {
  var ext = U.extOf(name), r = function (id, extra, sure) { var t = TYPES[id]; return { id: id, nhan: t.nhan, nhom: t.nhom, chiTiet: extra || '', chacChan: sure !== false }; };
  if (!b.length) return r('zero', 'File 0 byte');
  if (U.allSame(b.subarray(0, Math.min(b.length, 1 << 16))) && b[0] === 0 && U.zeroRun(b, true) > b.length / 2) return r('zero', 'Toàn số 0 (dữ liệu bị xóa/sạch)');
  var h = b, m;
  // D5 Render: định dạng không công bố nên nhận theo đuôi, trừ khi nội dung rõ là loại khác (ảnh, PDF, OLE, PSD)
  if (TYPES.d5.ext.indexOf(ext) >= 0 && !(U.startsWith(b, [0xFF, 0xD8, 0xFF]) || U.startsWith(b, [0x89, 0x50, 0x4E, 0x47]) || U.startsWith(b, U.ascii('%PDF-')) || U.startsWith(b, U.ascii('8BPS')) || U.startsWith(b, [0xD0, 0xCF, 0x11, 0xE0]))) return r('d5', 'đoán theo đuôi .' + ext, false);
  // tìm %PDF- trong 1 KB đầu (có rác phía trước)
  if (U.startsWith(h, [0x25, 0x50, 0x44, 0x46, 0x2D])) return r('pdf');
  if (U.startsWith(h, [0xFF, 0xD8, 0xFF])) return r('jpg');
  if (U.startsWith(h, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) return r('png');
  if (U.startsWith(h, U.ascii('GIF87a')) || U.startsWith(h, U.ascii('GIF89a'))) return r('gif');
  if (U.startsWith(h, U.ascii('8BPS'))) return r('psd', U.be16(h, 4) === 2 ? 'PSB (file lớn)' : '');
  if (U.startsWith(h, U.ascii('RIFF')) && U.str(h, 8, 4) === 'WEBP') return r('webp');
  if (U.startsWith(h, U.ascii('BM')) && h.length > 14 && U.u32(h, 6) === 0) return r('bmp');
  if (U.startsWith(h, U.ascii('FUJIFILMCCD-RAW'))) return r('raw', 'Fujifilm RAF');
  if (U.str(h, 4, 8) === 'ftypcrx ') return r('raw', 'Canon CR3');
  if (U.str(h, 4, 4) === 'ftyp') { var br = U.str(h, 8, 4); if (/^(heic|heix|hevc|mif1|msf1|avif|avis)/.test(br)) return r('heic', br); return r('mp4', br); }
  if ((h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x2A && h[3] === 0) || (h[0] === 0x4D && h[1] === 0x4D && h[2] === 0 && h[3] === 0x2A) ||
      (h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x52 && h[3] === 0x4F) || (h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x55 && h[3] === 0)) {
    if (RAWEXT.indexOf(ext) >= 0 || U.str(h, 8, 2) === 'CR' || U.str(h, 0, 4) === 'IIRO' || U.str(h, 0, 4) === 'IIU\0') return r('raw', U.str(h, 8, 2) === 'CR' ? 'Canon CR2' : '');
    return r('tif');
  }
  if (U.startsWith(h, [0x50, 0x4B, 3, 4]) || U.startsWith(h, [0x50, 0x4B, 5, 6]) || U.startsWith(h, [0x50, 0x4B, 7, 8])) return KP.zipKind ? KP.zipKind(b, name, r) : r('zip');
  if (U.startsWith(h, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])) return KP.oleKind ? KP.oleKind(b, name, r) : r('ole');
  if (U.startsWith(h, [0xFF, 0xFE, 0xFF, 0x0E]) || (U.startsWith(h, [0xFF, 0xFE]) && U.utf16le(h, 0, 40).indexOf('SketchUp') >= 0)) return r('skp');
  if (U.str(h, 0, 24) === '3D Geometry File Format ') return r('r3dm', 'phiên bản ' + U.str(h, 24, 8).trim());
  if (U.str(h, 0, 2) === 'AC' && /^AC10\d\d$/.test(U.str(h, 0, 6))) return r('dwg', KP.dwgVersion ? KP.dwgVersion(U.str(h, 0, 6)) : U.str(h, 0, 6));
  if (U.startsWith(h, U.ascii('AutoCAD Binary DXF'))) return r('dxf', 'DXF nhị phân');
  if (U.startsWith(h, U.ascii('{\\rtf'))) return r('rtf');
  if (U.startsWith(h, [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C])) return r('z7');
  if (U.startsWith(h, U.ascii('Rar!'))) return r('rar');
  if (U.startsWith(h, [0x1F, 0x8B, 8])) return r('gz');
  if (U.startsWith(h, U.ascii('SQLite format 3'))) return r('sqlite');
  if (U.startsWith(h, U.ascii('MZ')) && h.length > 64) return r('exe');
  if (U.startsWith(h, U.ascii('ID3')) || (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0 && ext === 'mp3')) return r('mp3');
  // PDF có rác phía trước?
  var p = U.indexOf(h, '%PDF-', 0, Math.min(h.length, 4096)); if (p > 0) return r('pdf', 'Có ' + p + ' byte rác trước tiêu đề %PDF-', true);
  // văn bản
  var ts = textScore(b);
  if (ts > 0.97) {
    var head = U.latin1(b.subarray(0, Math.min(b.length, 600)));
    if (/^\s*0\s*[\r\n]+\s*SECTION\s*[\r\n]/.test(head)) return r('dxf', 'DXF dạng chữ');
    if (/^ISO-10303-21/.test(head)) return r('ifc');
    if (/^\uFEFF?(ï»¿)?\s*<\?xml|^\s*<(svg|html|!DOCTYPE|COLLADA|kml)/i.test(head)) {
      var x = r('xml'), dau = U.latin1(b.subarray(0, Math.min(b.length, 4096)));
      if (/<COLLADA[\s>]/.test(dau)) { x.hint = 'dae'; x.nhan = 'Mô hình 3D DAE (Collada)'; } else if (/<svg[\s>]/i.test(dau)) x.hint = 'svg'; else if (/<kml[\s>]/i.test(dau)) x.hint = 'kml'; else if (/<html[\s>]|<!DOCTYPE html/i.test(dau)) x.hint = 'html';
      return x;
    }
    if (/^\s*0\s*[\r\n]+\s*(SECTION|999)/.test(head)) return r('dxf');
    return r('txt', '', false);
  }
  return r('unknown', 'Không có chữ ký quen thuộc', false);
};
/* Đuôi này thường ứng với nhóm nào? */
KP.extNhom = function (ext) {
  for (var k in TYPES) if (TYPES[k].ext.indexOf(ext) >= 0) return { id: k, nhom: TYPES[k].nhom };
  return null;
};
KP.extKhop = function (ext, det) {
  if (!ext) return null;
  var e = KP.extNhom(ext); if (!e) return null; // đuôi lạ: xử riêng
  if (det.id === 'unknown' || det.id === 'zero') return null;
  if (e.id === det.id) return true;
  if (e.nhom === 'cad' && det.nhom === 'cad') return e.id === det.id;
  if (e.nhom === det.nhom && ['zip', 'text', 'ole', 'anh'].indexOf(det.nhom) < 0) return true;
  if (e.nhom === 'zip' && det.nhom === 'zip' && det.id === 'zip' && ['docx', 'xlsx', 'pptx'].indexOf(e.id) >= 0) return false;
  if (e.nhom === 'zip' && det.nhom === 'zip') return !(['docx', 'xlsx', 'pptx'].indexOf(e.id) >= 0 && ['docx', 'xlsx', 'pptx'].indexOf(det.id) >= 0 && e.id !== det.id);
  if (e.id === 'rvt' && det.id === 'ole') return null;
  if (e.nhom === 'ole' && det.nhom === 'ole') return e.id === det.id || (e.id !== 'rvt' && det.id !== 'rvt');
  if (e.nhom === 'text' && det.nhom === 'text') return true;
  if (e.id === 'pdf' && ext === 'ai' && det.id === 'pdf') return true;
  if (e.id === 'tif' && det.id === 'raw') return true;
  if (e.id === 'raw' && det.id === 'tif') return true;
  if (ext === 'skb' && det.id === 'skp') return true;
  return false;
};
/* Đuôi đúng nên dùng */
KP.duoiDung = function (det, ext) {
  var d = det.id;
  if (d === 'raw') return RAWEXT.indexOf(ext) >= 0 ? ext : 'cr2';
  if (d === 'ole') return ['doc', 'xls', 'ppt'].indexOf(ext) >= 0 ? ext : (det.hint || 'doc');
  if (d === 'rvt') return ['rvt', 'rfa', 'rte', 'rft'].indexOf(ext) >= 0 ? ext : 'rvt';
  if (d === 'txt') return ext || 'txt';
  if (d === 'xml') return TYPES.xml.ext.indexOf(ext) >= 0 ? ext : (det.hint || 'xml');
  if (d === 'zip') return ext || 'zip';
  var t = TYPES[d]; return t && t.ext.length ? t.ext[0] : '';
};
/* ===== THÊM (in 3D + map vật liệu): chỉ xen vào khi nhận diện cũ ra "unknown"/"txt" (riêng 3MF: "zip"). ===== */
[['stl', 'STL (in 3D)', ['stl']], ['obj', 'OBJ (mô hình 3D)', ['obj'], 'text'], ['mtl', 'MTL (vật liệu OBJ)', ['mtl'], 'text'],
 ['gcode', 'G-code (máy in 3D/CNC)', ['gcode', 'gco', 'gc'], 'text'], ['3mf', '3MF (in 3D)', ['3mf'], 'zip'],
 ['abc', 'Alembic (mô hình 3D)', ['abc']], ['exr', 'Map EXR', ['exr']], ['hdr', 'Map HDR (Radiance)', ['hdr', 'pic']], ['tga', 'Map TGA', ['tga', 'icb', 'vda', 'vst']], ['dds', 'Map DDS', ['dds']]
].forEach(function (x) { TYPES[x[0]] = { nhan: x[1], ext: x[2], nhom: x[3] || x[0] }; });
var detectCu = KP.detect;
KP.detect = function (b, name) {
  var d = detectCu(b, name), ext = U.extOf(name), id = null;
  var r = function (i) { var t = TYPES[i]; return { id: i, nhan: t.nhan, nhom: t.nhom, chiTiet: '', chacChan: true }; };
  if (d.id === 'zip') {
    if (ext === '3mf' || (KP.zipNames && KP.zipNames(b).some(function (n) { return /^3D\/[^\/]+\.model$/i.test(n); }))) return r('3mf');
    return d;
  }
  if (d.id !== 'unknown' && d.id !== 'txt') return d;
  if (U.str(b, 0, 5) === 'Ogawa') id = 'abc';
  else if (U.startsWith(b, [0x76, 0x2F, 0x31, 0x01])) id = 'exr';
  else if (/^#\?(RADIANCE|RGBE)/.test(U.str(b, 0, 10))) id = 'hdr';
  else if (U.str(b, 0, 4) === 'DDS ' && U.u32(b, 4) === 124) id = 'dds';
  else if (ext === 'stl') id = 'stl';
  else if (ext === 'obj') id = 'obj';
  else if (ext === 'mtl') id = 'mtl';
  else if (ext === 'gcode' || ext === 'gco' || ext === 'gc') id = 'gcode';
  else if ((b.length > 26 && U.str(b, b.length - 18, 17) === 'TRUEVISION-XFILE.') || (TYPES.tga.ext.indexOf(ext) >= 0 && KP.tgaHead && KP.tgaHead(b))) id = 'tga';
  else if (/^\s*solid\b[\s\S]*facet\s+normal/.test(U.str(b, 0, 2048))) id = 'stl';
  else if (d.id === 'unknown' && b.length >= 134 && (b.length - 84) % 50 === 0 && U.u32(b, 80) === (b.length - 84) / 50) id = 'stl';
  return id ? r(id) : d;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhận diện dấu hiệu mã độc tống tiền (ransomware). Chỉ CHẨN ĐOÁN, không giải mã được. */
var EXTS = ['locked', 'lock', 'locky', 'encrypted', 'encrypt', 'crypt', 'crypted', 'crypto', 'cry', 'enc', 'wncry', 'wnry', 'wcry', 'ryk', 'ryuk', 'conti', 'lockbit', 'royal', 'akira', 'blackcat', 'alphv', 'hive', 'babuk', 'zeppelin', 'globeimposter', 'gandcrab', 'crab', 'krab', 'phobos', 'eking', 'eight', 'dharma', 'wallet', 'arena', 'djvu', 'djvuu', 'djvur', 'djvus', 'tro', 'rumba', 'stop', 'mallox', 'tohnichi', 'makop', 'play', 'medusa', 'medusalocker', 'basta', 'cerber', 'zepto', 'odin', 'thor', 'aesir', 'zzzzz', 'kraken', 'darkside', 'revil', 'sodinokibi', 'nefilim', 'maze', 'egregor', 'clop', 'cl0p', 'ccc', 'abc', 'xyz', 'micro', 'vvv', 'ecc', 'ezz', 'exx', 'bleep', 'darkness', 'fucked', 'pay', 'paym', 'payms', 'paymst', 'paymts', 'pzdc', 'xtbl', 'cbf', 'bip', 'blind', 'rapid', 'ransom', 'ransomed', 'kkk', 'lol', 'hacked', 'bitcoin', 'btc', 'rdm', 'mrcr1', 'dcrtr', 'erif', 'rwx', 'sauron', 'avdn', 'rzx', 'dcrtr'];
var NOTES = [/^readme/i, /how[_ \-]?to[_ \-]?(decrypt|recover|restore)/i, /^decrypt/i, /^restore[_ \-]?files/i, /^recover[_ \-]?files/i, /^!+\s*read/i, /^_?readme\.txt$/i, /^@please_read_me@/i, /^files[_ \-]?encrypted/i, /^info\.hta$/i, /^help_decrypt/i, /^your[_ \-]?files/i, /ransom/i, /^restore-my-files/i, /^_how_to_restore/i, /^#decrypt/i];
KP.ransom = {
  extHit: function (name) {
    var base = U.baseOf(name).toLowerCase(), parts = base.split('.'), hits = [];
    if (parts.length < 2) return hits;
    var last = parts[parts.length - 1];
    if (EXTS.indexOf(last) >= 0) hits.push('đuôi ".' + last + '" thuộc nhóm mã hóa/tống tiền hay gặp');
    if (/\.id[\-\[_]/i.test(base) || /\[[^\]]+@[^\]]+\]/.test(base) || /\.[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]+/i.test(base)) hits.push('tên file chứa ID/email liên hệ (kiểu Dharma/Phobos)');
    if (parts.length >= 3 && KP.extNhom(parts[parts.length - 2]) && !KP.extNhom(last) && last.length >= 3 && last.length <= 12) hits.push('đuôi kép: ".' + parts[parts.length - 2] + '.' + last + '" (đuôi lạ gắn thêm sau đuôi thật)');
    return hits;
  },
  noteName: function (name) { var b = U.baseOf(name); for (var i = 0; i < NOTES.length; i++) if (NOTES[i].test(b)) return true; return false; },
  noteText: function (b) {
    if (b.length > 200000 || KP.textScore(b) < 0.9) return false;
    var s = U.latin1(b).toLowerCase();
    var k = 0; ['bitcoin', 'btc', 'decrypt', 'encrypted', 'your files', 'ransom', '.onion', 'tor browser', 'private key', 'unique id', 'tox', 'wallet', 'mã hóa', 'giải mã'].forEach(function (w) { if (s.indexOf(w) >= 0) k++; });
    return k >= 3;
  },
  huongDan: function () {
    return ['CÔ LẬP NGAY: rút dây mạng/tắt Wi‑Fi, KHÔNG tắt nguồn đột ngột nếu máy còn chạy (có thể còn khóa giải mã trong RAM), KHÔNG format, KHÔNG cài lại Windows.',
      'Chụp ảnh thông báo đòi tiền, ghi lại đuôi file và tên file ghi chú; giữ nguyên các file đã mã hóa (có thể giải mã được sau này).',
      'Tra loại mã độc bằng ID Ransomware (id-ransomware.malwarehunterteam.com) và công cụ giải mã miễn phí ở nomoreransom.org; chỉ tải công cụ từ các trang này.',
      'Tìm bản sao còn nguyên: Previous Versions / bản sao bóng (vssadmin list shadows), lịch sử phiên bản OneDrive/Google Drive/Dropbox, ổ sao lưu NAS, USB, email đã gửi.',
      'Trước khi dùng lại máy: quét và làm sạch bằng công cụ chính hãng, đổi mọi mật khẩu từ một máy khác sạch.',
      'Không trả tiền chuộc nếu chưa hỏi chuyên gia: không có gì đảm bảo giải mã được.'];
  }
};
KP.analyzeRansom = function (b, ctx) {
  var hits = KP.ransom.extHit(ctx.name), ent = ctx.entropy, det = ctx.det;
  if (KP.ransom.noteName(ctx.name) && KP.ransom.noteText(b)) { ctx.add('loi', 'ransom-note', 'Đây là TỜ GHI CHÚ ĐÒI TIỀN của mã độc tống tiền', 'Có tên file và nội dung điển hình. Máy/ổ này nhiều khả năng đã bị mã hóa dữ liệu.'); ctx.meta.ransomware = true; }
  var coId = hits.some(function (h) { return /ID\/email/.test(h); });
  if (hits.length && det.id !== 'unknown' && det.id !== 'zero' && det.chacChan && !coId) {
    /* chữ ký file còn nguyên thì không phải file đã bị mã hóa; đuôi lạ (.abc...) thường chỉ là bị đổi tên */
    ctx.add(/\.(abc|xyz)$/i.test(ctx.name) ? 'info' : 'canh-bao', 'ransom-ext', 'Đuôi tên file giống đuôi mã độc hay đặt, nhưng nội dung vẫn đọc được là ' + det.nhan, 'Nhiều khả năng chỉ bị đổi tên. Nếu nhiều file trong máy cùng bị đổi đuôi lạ thì nên quét mã độc.');
  } else if (hits.length && !coId && (/\.(abc|xyz)$/i.test(ctx.name) || (EXTS.indexOf(U.extOf(ctx.name)) < 0 && !(det.id === 'unknown' && ent > 7.5)))) {
    /* .abc/.xyz (và "đuôi kép" trên file không giống dữ liệu mã hóa) thường chỉ do đổi tên hoặc hỏng đầu file: không báo động mã độc */
    ctx.add(det.id === 'unknown' && ent > 7.5 ? 'canh-bao' : 'info', 'ransom-ext', 'Đuôi lạ ".' + U.extOf(ctx.name) + '": nhiều khả năng bị đổi tên hoặc hỏng, chưa đủ dấu hiệu mã độc', 'Chỉ nghi mã độc tống tiền nếu rất nhiều file đột ngột đổi đuôi mà bạn không làm, hoặc có tờ ghi chú đòi tiền.');
  } else if (hits.length) {
    var unknown = det.id === 'unknown' && ent > 7.5;
    ctx.add('loi', 'ransom-ext', 'Nghi ngờ mã độc tống tiền: ' + hits.join('; '), unknown ? 'Nội dung gần như ngẫu nhiên (entropy ' + ent.toFixed(2) + '/8) và không còn chữ ký file: đúng với dữ liệu đã mã hóa.' : 'Nhưng nội dung vẫn nhận ra được là ' + det.nhan + ' nên có thể chỉ bị đổi tên, hoặc mới mã hóa một phần.');
    ctx.meta.ransomware = true;
  } else if (det.id === 'unknown' && ent > 7.9 && b.length > 1024 && ctx.ext && !KP.extNhom(ctx.ext) === false && ['zip', 'rar', 'gz', '7z'].indexOf(ctx.ext) < 0) {
    ctx.add('canh-bao', 'ransom-ent', 'Nội dung gần như ngẫu nhiên (entropy ' + ent.toFixed(2) + '/8) và không nhận ra loại file', 'Đuôi ".' + ctx.ext + '" là loại thường KHÔNG nén mạnh. Có thể bị mã hóa (ransomware hoặc phần mềm khóa), hoặc là file nén/đã mã hóa hợp lệ.');
  }
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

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

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Vá ĐẦU file bị ghi đè/dư rác (trên bản sao): bỏ rác phía trước chữ ký, hoặc khôi phục chữ ký khi phần sau còn đúng. */
var SIGS = [
  ['zip', [0x50, 0x4B, 3, 4]], ['pdf', U.ascii('%PDF-')], ['jpg', [0xFF, 0xD8, 0xFF]], ['png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]],
  ['gif', U.ascii('GIF8')], ['psd', U.ascii('8BPS')], ['ole', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]], ['dwg', U.ascii('AC10')], ['tif', [0x49, 0x49, 0x2A, 0]], ['bmp', U.ascii('BM')], ['skp', [0xFF, 0xFE, 0xFF, 0x0E]]
];
function goodAt(b, id, o) {
  var s = b.subarray(o);
  if (id === 'zip') { var n = U.u16(s, 26); return s.length > 30 + n && U.u16(s, 4) <= 100 && n > 0 && n < 400; }
  if (id === 'jpg') return s.length > 4 && s[3] >= 0xC0;
  if (id === 'png') return U.str(s, 12, 4) === 'IHDR';
  if (id === 'psd') return U.be16(s, 4) === 1 || U.be16(s, 4) === 2;
  if (id === 'bmp') return U.u32(s, 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(s, 14)) >= 0 && U.u32(s, 10) < 4096;
  if (id === 'dwg') return /^AC10\d\d$/.test(U.str(s, 0, 6));
  if (id === 'skp') return U.utf16le(s, 4, 40).indexOf('SketchUp') >= 0;
  return true;
}
/* 8 byte đầu bị ghi số 0: dựng lại theo phần còn lại của file. chac = dựng lại đúng từng byte. */
function dauBiXoa(b, ext) {
  var i; if (b.length < 64) return null;
  for (i = 0; i < 4; i++) if (b[i]) return null;
  var c = null, note, chac = false;
  function va(bytes) { c = U.copy(b); c.set(bytes, 0); }
  var tam8 = true; for (i = 4; i < 8; i++) if (b[i]) tam8 = false;
  if (ext === 'png' && U.str(b, 12, 4) === 'IHDR' && tam8) { va([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); note = 'Đã dựng lại đủ 8 byte chữ ký PNG.'; chac = true; }
  else if ((ext === 'jpg' || ext === 'jpeg') && tam8 && U.str(b, 8, 2) === 'IF') { va([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46]); note = 'Đã dựng lại đầu ảnh JPEG (JFIF).'; chac = true; }
  else if ((ext === 'jpg' || ext === 'jpeg') && tam8 && U.str(b, 8, 2) === 'if') {
    for (i = 12; i < Math.min(b.length - 1, 70000); i++) if (b[i] === 0xFF && (b[i + 1] === 0xDB || b[i + 1] === 0xC0 || b[i + 1] === 0xC4 || b[i + 1] === 0xE2)) break;
    va([0xFF, 0xD8, 0xFF, 0xE1, ((i - 4) >> 8) & 255, (i - 4) & 255, 0x45, 0x78]); note = 'Đã dựng lại đầu ảnh JPEG (Exif).';
  }
  else if ((ext === 'pdf' || ext === 'ai') && tam8 && U.indexOf(b, ' obj', 8, Math.min(b.length, 1 << 16)) > 0) { va(U.ascii('%PDF-1.7')); note = 'Đã dựng lại dòng đầu PDF (số phiên bản ghi là 1.7).'; }
  else if (['dae', 'xml', 'svg', 'kml', 'gml'].indexOf(ext) >= 0 && tam8 && U.str(b, 8, 5) === 'rsion') { va(U.ascii('<?xml ve')); note = 'Đã dựng lại dòng khai báo XML.'; chac = true; }
  else if (ext === 'stl' && tam8 && U.indexOf(b, 'facet normal', 8, Math.min(b.length, 4096)) > 0) { va(U.ascii('solid   ')); note = 'Đã dựng lại chữ "solid" đầu STL dạng chữ (tên khối có thể mất vài ký tự).'; }
  else if ((ext === 'psd' || ext === 'psb') && tam8 && b[12] === 0 && b[13] >= 1 && b[13] <= 56) { va([0x38, 0x42, 0x50, 0x53, 0, ext === 'psb' ? 2 : 1, 0, 0]); note = 'Đã dựng lại chữ ký Photoshop.'; chac = true; }
  return c ? { b: c, ghiChu: note, kieu: 'chu-ky', chac: chac } : null;
}
KP.fixHead = function (b, name, det) {
  var ext = U.extOf(name), e = KP.extNhom(ext);
  if (!b.length) return null;
  var tam = dauBiXoa(b, ext);
  if (tam) return tam;
  if (det.id !== 'unknown' && det.id !== 'txt') return null;
  // (1) rác phía trước
  var best = -1, bid = null, lim = Math.min(b.length, 1 << 17);
  SIGS.forEach(function (s) {
    if (e && ((s[0] === 'zip' && e.nhom !== 'zip') || (s[0] !== 'zip' && s[0] !== e.id && !(e.nhom === 'ole' && s[0] === 'ole') && !(e.id === 'raw' && s[0] === 'tif')))) return;
    var p = 1; while ((p = U.indexOf(b, s[1], p, lim)) > 0) { if (goodAt(b, s[0], p)) { if (best < 0 || p < best) { best = p; bid = s[0]; } break; } p++; }
  });
  if (best > 0) return { b: b.subarray(best), ghiChu: 'Phát hiện ' + best + ' byte rác phía trước chữ ký ' + bid.toUpperCase() + '; đã bỏ phần rác trên bản sao.', kieu: 'rac' };
  // (2) chữ ký bị ghi đè nhưng thân còn
  if (!e) return null;
  var c = U.copy(b), note = null;
  if (e.nhom === 'zip' && !(b[0] === 0x50 && b[1] === 0x4B)) { var n = U.u16(c, 26); if (U.u16(c, 4) <= 100 && n > 0 && n < 400 && c.length > 30 + n && c[30] > 32) { c[0] = 0x50; c[1] = 0x4B; c[2] = 3; c[3] = 4; note = 'PK'; } }
  else if (e.id === 'png' && U.str(c, 12, 4) === 'IHDR') { c.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0); note = 'PNG'; }
  else if (e.id === 'jpg') { var o6 = U.str(c, 6, 4); if (o6 === 'JFIF') { c.set([0xFF, 0xD8, 0xFF, 0xE0], 0); note = 'JPEG'; } else if (o6 === 'Exif') { c.set([0xFF, 0xD8, 0xFF, 0xE1], 0); note = 'JPEG'; } }
  else if (e.id === 'psd' && U.be16(c, 4) === 1 && U.u32(c, 6) === 0) { c.set(U.ascii('8BPS'), 0); note = 'PSD'; }
  else if (e.id === 'gif' && /^[79]a$/.test(U.str(c, 4, 2))) { c.set(U.ascii('GIF8'), 0); note = 'GIF'; }
  else if (e.id === 'pdf' && /^[\d.]/.test(U.str(c, 5, 3))) { c.set(U.ascii('%PDF-'), 0); note = 'PDF'; }
  else if (e.nhom === 'ole' && U.u16(c, 28) === 0xFFFE && (U.u16(c, 26) === 3 || U.u16(c, 26) === 4) && (c[30] === 9 || c[30] === 12)) { c.set([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 0); note = 'OLE'; }
  else if (e.id === 'bmp' && U.u32(c, 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(c, 14)) >= 0) { c.set(U.ascii('BM'), 0); note = 'BMP'; }
  else if (e.id === 'tif' || e.id === 'raw') { var ifdOk = function (le) { var o = le ? U.u32(c, 4) : U.be32(c, 4); if (!(o >= 8 && o + 2 < c.length)) return false; var n = le ? U.u16(c, o) : U.be16(c, o); if (n < 3 || n > 300 || o + 2 + n * 12 > c.length) return false; var prev = 0; for (var i = 0; i < Math.min(n, 6); i++) { var t = le ? U.u16(c, o + 2 + i * 12) : U.be16(c, o + 2 + i * 12); if (t < prev || t === 0) return false; prev = t; } return true; }; if (ifdOk(true)) { c.set([0x49, 0x49, 0x2A, 0], 0); note = 'TIFF/RAW (little-endian)'; } else if (ifdOk(false)) { c.set([0x4D, 0x4D, 0, 0x2A], 0); note = 'TIFF/RAW (big-endian)'; } }
  else if (e.id === 'dwg') return null;
  if (note) return { b: c, ghiChu: 'Chữ ký đầu file (' + note + ') bị ghi đè/mất nhưng phần thân còn; đã khôi phục chữ ký trên bản sao.', kieu: 'chu-ky' };
  return null;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== PDF: quét đối tượng, kiểm xref, dựng lại xref/trailer/catalog ===== */
function balanced(s, i) { // s[i..] bắt đầu bằng "<<"; trả vị trí sau ">>" tương ứng
  var d = 0, n = s.length;
  for (var k = i; k < n - 1; k++) {
    var c = s.charCodeAt(k);
    if (c === 40) { var dp = 1; k++; while (k < n && dp > 0) { var ch = s.charCodeAt(k); if (ch === 92) k++; else if (ch === 40) dp++; else if (ch === 41) dp--; k++; } k--; continue; }
    if (c === 60 && s.charCodeAt(k + 1) === 60) { d++; k++; continue; }
    if (c === 62 && s.charCodeAt(k + 1) === 62) { d--; k++; if (d === 0) return k + 1; }
  }
  return -1;
}
function dictOf(s, from) { var i = s.indexOf('<<', from); if (i < 0) return null; var e = balanced(s, i); return e < 0 ? s.substring(i) : s.substring(i, e); }
function getRef(d, key) { var m = new RegExp('/' + key + '\\s+(\\d+)\\s+(\\d+)\\s+R').exec(d); return m ? { num: +m[1], gen: +m[2] } : null; }
function getInt(d, key) { var m = new RegExp('/' + key + '\\s+(-?\\d+)(?!\\s+\\d+\\s+R)').exec(d); return m ? +m[1] : null; }

function scanObjects(b) {
  var s = U.latin1(b), objs = {}, order = [], re = /(?:^|[\s>\]\)])(\d{1,10})[ \t\r\n]+(\d{1,5})[ \t\r\n]+obj\b/g, m, pos = 0, trunc = 0, noEnd = 0;
  var trailers = [], total = s.length;
  while (pos < total) {
    re.lastIndex = pos; m = re.exec(s); if (!m) break;
    var objStart = m.index + (m[0].length - m[0].replace(/^[\s>\]\)]/, '').length); // bỏ ký tự đệm đầu
    var num = +m[1], gen = +m[2], bodyStart = re.lastIndex;
    var ie = s.indexOf('endobj', bodyStart), sm = /(>>|\)|\])[ \t\r\n]*stream(\r\n|\n|\r)/g; sm.lastIndex = bodyStart; var st = sm.exec(s);
    var o = { num: num, gen: gen, start: objStart, bodyStart: bodyStart, isStream: false, partial: false, noEndobj: false };
    // chỗ bắt đầu object kế để phát hiện thiếu endobj
    var nm = /[ \t\r\n](\d{1,10})[ \t\r\n]+\d{1,5}[ \t\r\n]+obj\b/g; nm.lastIndex = bodyStart; var nx = nm.exec(s);
    if (st && (ie < 0 || st.index < ie) && (!nx || st.index < nx.index)) {
      o.isStream = true; o.dict = s.substring(bodyStart, st.index + 1).trim();
      var dstart = st.index + st[0].length; o.dataStart = dstart;
      var dd = dictOf(s, bodyStart) || '', len = getInt(dd, 'Length'), dend = -1;
      if (len !== null && dstart + len <= total && /^[ \t\r\n]*endstream/.test(s.substr(dstart + len, 12))) dend = dstart + len;
      if (dend < 0) { var es = s.indexOf('endstream', dstart); if (es >= 0) { dend = es; if (s.charAt(dend - 1) === '\n') dend--; if (s.charAt(dend - 1) === '\r') dend--; } }
      if (dend < 0) { o.partial = true; o.dataEnd = total; o.end = total; trunc++; }
      else {
        o.dataEnd = dend; var es2 = s.indexOf('endstream', dend), eo = es2 >= 0 ? s.indexOf('endobj', es2) : -1;
        if (eo >= 0) o.end = eo + 6; else { o.end = es2 >= 0 ? es2 + 9 : dend; o.noEndobj = true; noEnd++; }
      }
      o.declLen = len;
    } else if (ie >= 0 && (!nx || ie < nx.index)) { o.end = ie + 6; o.dict = s.substring(bodyStart, ie); }
    else if (nx) { o.end = nx.index + 1; o.dict = s.substring(bodyStart, nx.index); o.noEndobj = true; noEnd++; }
    else { o.end = total; o.dict = s.substring(bodyStart); o.partial = true; o.noEndobj = true; trunc++; }
    if (objs[num]) { var prev = objs[num]; if (prev.start < o.start) { } }
    if (!objs[num]) order.push(num);
    objs[num] = o; pos = o.end > pos ? o.end : bodyStart;
  }
  // trailer (ngoài object)
  var tr = /trailer\s*<</g, tm; while ((tm = tr.exec(s))) { var d = dictOf(s, tm.index + 7); if (d) trailers.push({ pos: tm.index, dict: d }); }
  return { s: s, objs: objs, order: order, trailers: trailers, trunc: trunc, noEnd: noEnd };
}
function parseObjStm(b, o, sc) {
  if (!/\/Type\s*\/ObjStm/.test(o.dict) || !o.isStream || !/FlateDecode|\/Fl\b/.test(o.dict)) return null;
  var N = getInt(o.dict, 'N'), First = getInt(o.dict, 'First'); if (!N || !First) return null;
  var r = KP.inflateZlib(b, o.dataStart); if (!r.out.length) return null;
  var txt = U.latin1(r.out), nums = txt.substring(0, First).trim().split(/\s+/).map(Number), res = [];
  for (var i = 0; i + 1 < nums.length && res.length < N; i += 2) {
    var from = First + nums[i + 1], to = (i + 3 < nums.length) ? First + nums[i + 3] : txt.length;
    res.push({ num: nums[i], idx: res.length, text: txt.substring(from, to) });
  }
  return { items: res, complete: r.complete };
}
/* Đọc chuỗi xref từ startxref: trả { entries: {num:{t,a,b}}, trailer: dictStr, ok, loi } */
function readXref(b, off, sc) {
  var s = sc.s, seen = {}, entries = {}, first = null, errs = [], loops = 0;
  while (off !== null && off >= 0 && off < b.length && !seen[off] && loops++ < 200) {
    seen[off] = 1;
    var head = s.substr(off, 40), dict = null, next = null;
    if (/^\s*xref/.test(head)) {
      var p = s.indexOf('xref', off) + 4, ok = true;
      for (;;) {
        var ms = /^\s*(\d+)\s+(\d+)[ \t]*\r?\n?/.exec(s.substr(p, 40));
        if (!ms) break;
        var st = +ms[1], cnt = +ms[2]; p += ms[0].length;
        for (var k = 0; k < cnt; k++) {
          var me = /^\s*(\d{10})\s(\d{5})\s([nf])/.exec(s.substr(p, 30));
          if (!me) { ok = false; errs.push('bảng xref hỏng ở mục ' + (st + k)); break; }
          var num = st + k; if (!(num in entries)) entries[num] = { t: me[3] === 'n' ? 1 : 0, a: +me[1], b: +me[2] };
          p += me[0].length; p += /^\s*/.exec(s.substr(p, 4))[0].length > 0 ? /^[ \t]*\r?\n?/.exec(s.substr(p, 4))[0].length : 0;
        }
        if (!ok) break;
      }
      var ti = s.indexOf('trailer', p - 5); if (ti < 0 || ti > p + 50) { errs.push('không thấy trailer sau xref'); break; }
      dict = dictOf(s, ti); if (!dict) break;
      var xs = getInt(dict, 'XRefStm'); if (xs !== null) { var r2 = readXref(b, xs, sc); if (r2) Object.keys(r2.entries).forEach(function (n) { if (!(n in entries)) entries[n] = r2.entries[n]; }); }
      next = getInt(dict, 'Prev');
    } else if (/^\s*\d+\s+\d+\s+obj/.test(head)) {
      var objm = /^\s*(\d+)\s+(\d+)\s+obj/.exec(head), o = null;
      Object.keys(sc.objs).some(function (k) { if (sc.objs[k].start === off || sc.objs[k].start === off + (/^\s/.test(head) ? head.length - head.replace(/^\s+/, '').length : 0)) { o = sc.objs[k]; return true; } return false; });
      if (!o) { errs.push('đối tượng xref stream không đọc được'); break; }
      dict = dictOf(s, o.bodyStart); var W = /\/W\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s*\]/.exec(dict); if (!W) { errs.push('xref stream thiếu /W'); break; }
      var rr = KP.inflateZlib(b, o.dataStart); if (!rr.out.length) { errs.push('xref stream không giải nén được'); break; }
      var w0 = +W[1], w1 = +W[2], w2 = +W[3], rec = w0 + w1 + w2, size = getInt(dict, 'Size') || 0, idx = /\/Index\s*\[([^\]]*)\]/.exec(dict), ranges = idx ? idx[1].trim().split(/\s+/).map(Number) : [0, size], q = 0, d = rr.out;
      if (/\/Predictor\s+1[0-5]/.test(dict)) { // PNG predictor (thường 12) – gỡ lọc
        var cols = getInt(dict, 'Columns') || rec, rows = Math.floor(d.length / (cols + 1)), un = new Uint8Array(rows * cols), prev = new Uint8Array(cols);
        for (var r = 0; r < rows; r++) { var f = d[r * (cols + 1)]; for (var c = 0; c < cols; c++) { var x = d[r * (cols + 1) + 1 + c], a = c ? un[r * cols + c - 1] : 0, up = r ? un[(r - 1) * cols + c] : 0; un[r * cols + c] = f === 2 ? (x + up) & 255 : f === 1 ? (x + a) & 255 : x; } }
        d = un;
      }
      function rd(o2, n) { var v = 0; for (var i = 0; i < n; i++) v = v * 256 + d[o2 + i]; return v; }
      for (var ri = 0; ri + 1 < ranges.length; ri += 2) for (var kk = 0; kk < ranges[ri + 1]; kk++) {
        if (q + rec > d.length) break;
        var t = w0 ? rd(q, w0) : 1, a = rd(q + w0, w1), c2 = rd(q + w0 + w1, w2), n2 = ranges[ri] + kk; q += rec;
        if (!(n2 in entries)) entries[n2] = { t: t, a: a, b: c2 };
      }
      next = getInt(dict, 'Prev');
    } else { errs.push('startxref trỏ sai chỗ (không thấy xref/đối tượng)'); break; }
    if (!first) first = dict; off = next;
  }
  return { entries: entries, trailer: first, errs: errs };
}
function findRoot(sc, objsStm) {
  var rootRef = null, info = null, id = null, enc = null;
  var cands = sc.trailers.map(function (t) { return { pos: t.pos, dict: t.dict }; });
  sc.order.forEach(function (n) { var o = sc.objs[n]; if (o.isStream && /\/Type\s*\/XRef/.test(o.dict)) cands.push({ pos: o.start, dict: o.dict }); });
  cands.sort(function (a, c) { return a.pos - c.pos; });
  cands.forEach(function (c) { var r = getRef(c.dict, 'Root'); if (r) rootRef = r; var i = getRef(c.dict, 'Info'); if (i) info = i; var m = /\/ID\s*\[[^\]]*\]/.exec(c.dict); if (m) id = m[0]; var e = /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.exec(c.dict); if (e) enc = c.dict; });
  return { root: rootRef, info: info, id: id, encDict: enc };
}
function pdfSummary(b, o) {
  var sc = scanObjects(b), stm = {}, nStm = 0, comp = {};
  sc.order.forEach(function (n) { var ob = sc.objs[n]; var r = parseObjStm(b, ob, sc); if (r) { nStm++; r.items.forEach(function (it) { if (!comp[it.num]) comp[it.num] = { stm: n, idx: it.idx, text: it.text }; }); } });
  return { sc: sc, comp: comp, nStm: nStm };
}
function objText(S, n) { if (S.sc.objs[n] && !(S.sc.objs[n].isStream && /\/Type\s*\/XRef/.test(S.sc.objs[n].dict))) return S.sc.objs[n].dict; if (S.comp[n]) return S.comp[n].text; return null; }
function pagesInfo(S) {
  var pages = [], pagesNodes = [], all = Object.keys(S.sc.objs).map(Number).concat(Object.keys(S.comp).map(Number));
  var seen = {}; all.forEach(function (n) { if (seen[n]) return; seen[n] = 1; var t = objText(S, n); if (!t) return; if (/\/Type\s*\/Page(?![s\w])/.test(t)) pages.push(n); else if (/\/Type\s*\/Pages\b/.test(t)) pagesNodes.push(n); });
  pages.sort(function (a, c) { return a - c; });
  return { pages: pages, nodes: pagesNodes, catalogs: all.filter(function (n) { var t = objText(S, n); return t && /\/Type\s*\/Catalog\b/.test(t); }) };
}
function a85(b) {
  var out = [], t = [], i = 0, n = b.length;
  for (; i < n; i++) { var c = b[i]; if (c === 126) break; if (c <= 32) continue; if (c === 122 && !t.length) { out.push(0, 0, 0, 0); continue; } if (c < 33 || c > 117) continue; t.push(c - 33); if (t.length === 5) { var v = ((((t[0] * 85 + t[1]) * 85 + t[2]) * 85 + t[3]) * 85 + t[4]) >>> 0; out.push(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); t = []; } }
  if (t.length > 1) { var k = t.length; while (t.length < 5) t.push(84); var v2 = ((((t[0] * 85 + t[1]) * 85 + t[2]) * 85 + t[3]) * 85 + t[4]) >>> 0, by = [v2 >>> 24, (v2 >>> 16) & 255, (v2 >>> 8) & 255, v2 & 255]; for (var j = 0; j < k - 1; j++) out.push(by[j]); }
  return new Uint8Array(out);
}
function ahex(b) { var out = [], h = -1; for (var i = 0; i < b.length; i++) { var c = b[i], v = c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1; if (c === 62) break; if (v < 0) continue; if (h < 0) h = v; else { out.push(h * 16 + v); h = -1; } } return new Uint8Array(out); }
KP.pdfStreamData = function (bb, o) { // áp bộ lọc ASCII85/ASCIIHex rồi Flate; trả {out, complete}
  var d = bb.subarray(o.dataStart, o.dataEnd), fl = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(o.dict), names = fl ? fl[1].match(/\w+/g) || [] : [];
  for (var i = 0; i < names.length; i++) {
    if (names[i] === 'ASCII85Decode' || names[i] === 'A85') d = a85(d); else if (names[i] === 'ASCIIHexDecode' || names[i] === 'AHx') d = ahex(d);
    else if (names[i] === 'FlateDecode' || names[i] === 'Fl') { var r = KP.inflateZlib(d, 0); return { out: r.out, complete: r.complete }; }
    else return { out: d, complete: true, other: names[i] };
  }
  return { out: d, complete: true };
};
function analyzePdf(b, ctx) {
  var hdr = U.indexOf(b, '%PDF-', 0, Math.min(b.length, 4096)); if (hdr < 0) { ctx.add('loi', 'pdf-dau', 'Không thấy tiêu đề %PDF-'); return; }
  if (hdr > 0) ctx.add('canh-bao', 'pdf-rac-dau', 'Có ' + hdr + ' byte rác trước %PDF- (làm lệch mọi vị trí trong bảng xref)');
  var bb = hdr ? b.subarray(hdr) : b, ver = U.str(bb, 5, 3); ctx.meta.version = ver;
  var S = pdfSummary(bb); ctx.pdf = { S: S, hdr: hdr };
  var sc = S.sc, nobj = sc.order.length + Object.keys(S.comp).length;
  ctx.meta.soDoiTuong = nobj;
  var tail = U.latin1(bb.subarray(Math.max(0, bb.length - 2048))), eof = /%%EOF\s*$/.test(tail) || /%%EOF/.test(tail.slice(-60));
  var sx = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(tail.replace(/\s+$/, '')) || /startxref\s+(\d+)/.exec(tail.slice(tail.lastIndexOf('startxref') >= 0 ? tail.lastIndexOf('startxref') : 0));
  if (!eof) ctx.add('loi', 'pdf-eof', 'Thiếu dấu kết thúc %%EOF ở cuối file', 'File bị cắt cụt (tải/sao chép dở hoặc ghi dở). Phần xref/trailer ở cuối đã mất; công cụ quét toàn bộ đối tượng và dựng lại.');
  var xr = null;
  if (sx) { xr = readXref(bb, +sx[1], sc); }
  if (!sx) ctx.add('loi', 'pdf-startxref', 'Không có startxref ở cuối file', 'Không biết bảng xref nằm đâu; sẽ dựng lại từ đối tượng.');
  else if (!xr || !Object.keys(xr.entries).length || xr.errs.length) ctx.add('loi', 'pdf-xref', 'Bảng xref hỏng/trỏ sai', (xr && xr.errs.join('; ')) || 'Trình đọc PDF phải "sửa" khi mở, hoặc báo lỗi.');
  else {
    var bad = 0, tot = 0, ent = xr.entries;
    Object.keys(ent).forEach(function (n) { var e = ent[n]; if (e.t === 1) { tot++; var m = new RegExp('^\\s*' + n + '\\s+\\d+\\s+obj').test(sc.s.substr(e.a, 30)); if (!m) bad++; } else if (e.t === 2) { tot++; if (!S.comp[n]) bad++; } });
    if (bad) ctx.add('loi', 'pdf-xref-lech', 'Bảng xref sai vị trí ' + bad + '/' + tot + ' mục', 'Thường do file bị chỉnh/sao chép làm lệch byte. Phải dựng lại xref.'); else ctx.add('ok', 'pdf-xref', 'Bảng xref đúng (' + tot + ' mục)');
    ctx.pdf.xrOk = !bad;
  }
  var R = findRoot(sc), P = pagesInfo(S);
  ctx.pdf.R = R; ctx.pdf.P = P;
  ctx.meta.soTrang = P.pages.length;
  if (R.encDict) ctx.add('info', 'pdf-mahoa', 'PDF có mã hóa/mật khẩu', 'Không phải lỗi hỏng; công cụ giữ nguyên, không giải mã.');
  var rootOk = R.root && objText(S, R.root.num) && /\/Type\s*\/Catalog/.test(objText(S, R.root.num));
  if (!rootOk) ctx.add(P.catalogs.length ? 'canh-bao' : 'loi', 'pdf-root', 'Không tìm thấy đối tượng gốc (Catalog) theo trailer', P.catalogs.length ? 'Có Catalog trong file nhưng trailer không trỏ tới.' : 'Mất cả Catalog; công cụ dựng lại cây trang từ các đối tượng Page còn.');
  else ctx.add('ok', 'pdf-root', 'Có Catalog (gốc tài liệu)');
  if (P.pages.length) ctx.add('ok', 'pdf-trang', 'Tìm thấy ' + P.pages.length + ' trang'); else ctx.add('loi', 'pdf-0trang', 'Không thấy trang nào', 'Đối tượng trang đã mất hoặc nằm trong luồng bị hỏng.');
  if (sc.trunc) ctx.add('loi', 'pdf-cut', sc.trunc + ' đối tượng bị cắt cụt giữa chừng (cuối file)', 'Phần cuối của luồng dữ liệu mất; công cụ đóng đối tượng và giữ phần còn lại.');
  if (sc.noEnd - sc.trunc > 0) ctx.add('canh-bao', 'pdf-endobj', (sc.noEnd - sc.trunc) + ' đối tượng thiếu "endobj"');
  var lenBad = 0, lenTot = 0; sc.order.forEach(function (n) { var o = sc.objs[n]; if (o.isStream && !o.partial) { lenTot++; if (o.declLen !== null && o.declLen !== undefined && o.declLen !== o.dataEnd - o.dataStart) lenBad++; } });
  if (lenBad) ctx.add('canh-bao', 'pdf-length', lenBad + '/' + lenTot + ' luồng khai báo /Length sai so với thực tế', 'Sẽ được ghi lại đúng.');
  // luồng nén hỏng
  var flBad = 0, flTot = 0, flAny = 0; sc.order.slice(0, 4000).forEach(function (n) { var o = sc.objs[n]; if (o.isStream && /FlateDecode/.test(o.dict) && !/\/Type\s*\/XRef/.test(o.dict) && !/DCTDecode|JPXDecode/.test(o.dict) && (o.dataEnd - o.dataStart) < 8e6) { flTot++; var r = KP.pdfStreamData(bb, o); if (!r.complete && !o.partial) flBad++; if (!r.complete || o.partial) flAny++; } });
  if (flBad) ctx.add('loi', 'pdf-flate', flBad + '/' + flTot + ' luồng nén (nội dung trang/ảnh) bị hỏng giữa chừng', 'Phần trang tương ứng có thể trắng hoặc thiếu ảnh. Không vá được byte hỏng; có thể trích phần còn đọc được.');
  ctx.meta.flateHong = flBad; ctx.meta.flateFrac = flTot ? flAny / flTot : 0;
  // trang có nội dung?
  var noC = 0; P.pages.forEach(function (n) { var t = objText(S, n), cr = getRef(t, 'Contents'); if (cr) { if (!S.sc.objs[cr.num] && !S.comp[cr.num]) noC++; } else if (!/\/Contents\s*\[/.test(t)) noC++; });
  if (noC) ctx.add('loi', 'pdf-trang-trang', noC + ' trang không còn nội dung (đối tượng /Contents mất) nên hiện TRẮNG');
  if (S.nStm) ctx.meta.objStm = S.nStm;
}
function parseCmap(t) { // ToUnicode: {n: số byte mỗi mã, m: {mã: chuỗi}}
  var map = {}, n = 1, cs = /begincodespacerange\s*<([0-9A-Fa-f]+)>/.exec(t); if (cs) n = Math.max(1, cs[1].length >> 1);
  function u16(h) { var r = ''; for (var i = 0; i + 3 < h.length + 0; i += 4) r += String.fromCharCode(parseInt(h.substr(i, 4), 16)); if (h.length === 2) r = String.fromCharCode(parseInt(h, 16)); return r; }
  var m, re = /beginbfchar([\s\S]*?)endbfchar/g;
  while ((m = re.exec(t))) { var pr = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g, q; while ((q = pr.exec(m[1]))) map[parseInt(q[1], 16)] = u16(q[2]); }
  re = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((m = re.exec(t))) {
    var rr = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\[[^\]]*\]|<[0-9A-Fa-f]+>)/g, q2;
    while ((q2 = rr.exec(m[1]))) {
      var lo = parseInt(q2[1], 16), hi = parseInt(q2[2], 16), d = q2[3];
      if (hi - lo > 70000) continue;
      if (d[0] === '[') { var hs = d.match(/<([0-9A-Fa-f]+)>/g) || []; for (var i = 0; i <= hi - lo && i < hs.length; i++) map[lo + i] = u16(hs[i].slice(1, -1)); }
      else { var base = d.slice(1, -1), s0 = u16(base), last = s0.charCodeAt(s0.length - 1); for (var k = 0; k <= hi - lo; k++) map[lo + k] = s0.slice(0, -1) + String.fromCharCode(last + k); }
    }
  }
  return { n: n, m: map };
}
function pdfText(S, bb, P) { // trích chữ từng trang, áp bảng ToUnicode của font (nếu đọc được)
  var res = [], tot = 0, cmCache = {};
  function refs(t, re) { var m, r = []; while ((m = re.exec(t))) r.push(+m[1]); return r; }
  function conts(n) { var t = objText(S, n) || '', cr = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(t); return cr ? refs(cr[1], /(\d+)\s+\d+\s+R/g) : []; }
  function fontMap(pn) { // tên font -> cmap
    var out = {}, t = objText(S, pn) || '', rs = /\/Resources\s+(\d+)\s+\d+\s+R/.exec(t); if (rs) t = objText(S, +rs[1]) || t;
    var fi = t.search(/\/Font\b/); if (fi < 0) return out;
    var rest = t.slice(fi + 5), fr = /^\s*(\d+)\s+\d+\s+R/.exec(rest), ft = fr ? (objText(S, +fr[1]) || '') : (dictOf(t, fi) || '');
    var re = /\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g, m;
    while ((m = re.exec(ft))) { var fo = objText(S, +m[2]) || '', tu = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(fo); if (!tu) continue; var k = +tu[1]; if (!(k in cmCache)) { cmCache[k] = null; try { var so = S.sc.objs[k]; if (so && so.isStream) { var r = KP.pdfStreamData(bb, so); if (r && r.out && r.out.length) cmCache[k] = parseCmap(U.latin1(r.out)); } } catch (e) {} } if (cmCache[k]) out[m[1]] = cmCache[k]; }
    return out;
  }
  function decode(bytes, cm) { // bytes: chuỗi latin1 các mã
    if (!cm) return bytes; var n = cm.n, o = '';
    for (var i = 0; i + n <= bytes.length; i += n) { var c = 0; for (var j = 0; j < n; j++) c = c * 256 + bytes.charCodeAt(i + j); o += cm.m[c] !== undefined ? cm.m[c] : (n === 1 ? String.fromCharCode(c) : ''); }
    return o;
  }
  function strs(c, fm) {
    var out = [], i = 0, L = c.length, cur = null;
    while (i < L) {
      var ch = c[i];
      if (ch === '(') { var d = 1, j = i + 1, t = ''; while (j < L && d > 0) { var x = c[j]; if (x === '\\') { var nx = c[j + 1]; if (/[0-7]/.test(nx)) { var o = /^[0-7]{1,3}/.exec(c.substr(j + 1, 3))[0]; t += String.fromCharCode(parseInt(o, 8) & 255); j += 1 + o.length; continue; } t += nx === 'n' ? '\n' : nx === 't' ? ' ' : nx; j += 2; continue; } if (x === '(') d++; else if (x === ')') { d--; if (!d) break; } t += x; j++; } out.push(decode(t, cur)); i = j + 1; }
      else if (ch === '<' && c[i + 1] !== '<') { var e = c.indexOf('>', i); if (e < 0) break; var hx = c.slice(i + 1, e).replace(/\s/g, ''); if (hx.length % 2) hx += '0'; var tt = ''; for (var h = 0; h < hx.length; h += 2) tt += String.fromCharCode(parseInt(hx.substr(h, 2), 16)); out.push(decode(tt, cur)); i = e + 1; }
      else if (ch === '/') { var m2 = /^\/([^\s\/<>\[\]()]+)\s+[-\d.]+\s+Tf\b/.exec(c.substr(i, 80)); if (m2) { cur = fm[m2[1]] || null; i += m2[0].length; } else i++; }
      else if (ch === 'T' && (c[i + 1] === '*' || c[i + 1] === 'd' || c[i + 1] === 'D') || (ch === 'E' && c[i + 1] === 'T' && /\W/.test(c[i + 2] || ' '))) { out.push('\n'); i += 2; }
      else i++;
    }
    return out.join('').replace(/[ \t]+\n/g, '\n');
  }
  P.pages.forEach(function (pn, idx) {
    var txt = '', fm = {}; try { fm = fontMap(pn); } catch (e) {}
    conts(pn).forEach(function (cn) { var o = S.sc.objs[cn]; if (!o || !o.isStream) return; try { var r = KP.pdfStreamData(bb, o); if (r && r.out && r.out.length) txt += U.latin1(r.out) + '\n'; } catch (e) {} });
    var t = strs(txt, fm).replace(/[\x00-\x08\x0B-\x1F]/g, '').trim(); tot += t.length; res.push('--- Trang ' + (idx + 1) + ' ---\n' + t);
  });
  return tot >= 20 ? res.join('\n\n') : '';
}
function repairPdf(b, ctx, out) {
  var hdr = ctx.pdf ? ctx.pdf.hdr : Math.max(0, U.indexOf(b, '%PDF-', 0, 4096)), bb = hdr ? b.subarray(hdr) : b, S = ctx.pdf ? ctx.pdf.S : pdfSummary(bb), sc = S.sc;
  var R = ctx.pdf ? ctx.pdf.R : findRoot(sc), P = ctx.pdf ? ctx.pdf.P : pagesInfo(S), acts = [], parts = [], offsets = {}, nums = sc.order.slice().sort(function (a, c) { return a - c; });
  var ver = /^\d\.\d$/.test(ctx.meta.version || '') ? ctx.meta.version : '1.7', usedXrefStm = false;
  var maxNum = 0; nums.concat(Object.keys(S.comp).map(Number)).forEach(function (n) { if (n > maxNum) maxNum = n; });
  var fixLen = 0, closed = 0, extra = {}; // extra: đối tượng dựng thêm {num: text}
  // dựng lại cây trang nếu cần
  function blankPage(n) { var t = objText(S, n), cr = getRef(t, 'Contents'); if (cr) return !S.sc.objs[cr.num] && !S.comp[cr.num]; return !/\/Contents\s*\[/.test(t); }
  var blankN = P.pages.filter(blankPage).length;
  if (ctx._onlyGood) P = { pages: P.pages.filter(function (n) { return !blankPage(n); }), catalogs: P.catalogs };
  var rootOk = R.root && objText(S, R.root.num) && /\/Type\s*\/Catalog/.test(objText(S, R.root.num));
  var rootRef = R.root;
  var treeOk = !ctx._onlyGood && rootOk && (function () { var t = objText(S, R.root.num), pr = getRef(t, 'Pages'); if (!(pr && objText(S, pr.num) && /\/Type\s*\/Pages/.test(objText(S, pr.num)))) return false; var seenK = {}; function kidsOk(n, dep) { if (dep > 40 || seenK[n]) return dep <= 40; seenK[n] = 1; var tt = objText(S, n) || '', km = /\/Kids\s*\[([^\]]*)\]/.exec(tt); if (!km) return false; if (km[1].replace(/\d+\s+\d+\s+R/g, '').replace(/\s+/g, '') !== '') return false; var rr = /(\d+)\s+\d+\s+R/g, m2; while ((m2 = rr.exec(km[1]))) { var kt = objText(S, +m2[1]); if (!kt) return false; if (/\/Type\s*\/Pages\b/.test(kt)) { if (!kidsOk(+m2[1], dep + 1)) return false; } else if (!/\/Type\s*\/Page(?![s\w])/.test(kt)) return false; } return true; } return kidsOk(pr.num, 0); })();
  var pageEdits = {};
  if (!treeOk && P.pages.length) {
    var pagesRoot = ++maxNum, cat = rootOk ? R.root.num : ++maxNum;
    // nếu có Catalog còn sống, giữ và đổi /Pages
    var kids = P.pages.map(function (n) { return n + ' 0 R'; }).join(' ');
    extra[pagesRoot] = '<< /Type /Pages /Count ' + P.pages.length + ' /Kids [' + kids + '] /MediaBox [0 0 595.28 841.89] >>';
    P.pages.forEach(function (n) { pageEdits[n] = pagesRoot; });
    if (rootOk) { pageEdits.__catalog = { num: cat, pages: pagesRoot }; } else { extra[cat] = '<< /Type /Catalog /Pages ' + pagesRoot + ' 0 R >>'; rootRef = { num: cat, gen: 0 }; }
    acts.push('Dựng lại cây trang: ' + P.pages.length + ' trang gom dưới một nút Pages mới' + (rootOk ? '' : ' và Catalog mới') + ' (khổ giấy mặc định A4 nếu trang không tự khai báo).');
  } else if (!rootOk && P.catalogs.length) { rootRef = { num: P.catalogs[P.catalogs.length - 1], gen: 0 }; acts.push('Chọn Catalog #' + rootRef.num + ' làm gốc tài liệu (trailer cũ không còn).'); }
  if (!rootRef) return null;
  var hasXrefStream = sc.order.some(function (n) { return sc.objs[n].isStream && /\/Type\s*\/XRef/.test(sc.objs[n].dict); });
  var needStm = Object.keys(S.comp).length > 0 || hasXrefStream && S.nStm > 0;
  var header = '%PDF-' + (needStm && +ver < 1.5 ? '1.5' : ver) + '\n%\xE2\xE3\xCF\xD3\n';
  parts.push(U.fromLatin1(header)); var pos = header.length;
  function emit(bytes) { parts.push(bytes); pos += bytes.length; }
  var written = {}, skipped = 0;
  nums.forEach(function (n) {
    var o = sc.objs[n];
    if (o.isStream && /\/Type\s*\/XRef/.test(o.dict)) { skipped++; return; }
    var s = sc.s, head = s.substring(o.start, o.isStream ? o.dataStart : o.end), tailB = null, body = null;
    if (!o.isStream && P.pages.indexOf(n) >= 0 && /[\x00-\x08\x0E-\x1F\x7F-\xFF]/.test(head)) { // dict của trang bị ghi rác giữa chừng: dựng lại bản tối thiểu
      var cm = /\/Contents\s+(\d+\s+\d+\s+R)/.exec(head), mb = /\/MediaBox\s*\[[^\]]*\]/.exec(head), par = pageEdits[n] ? pageEdits[n] + ' 0 R' : ((/\/Parent\s+(\d+\s+\d+\s+R)/.exec(head) || [])[1] || ''), res = '<< >>';
      for (var si = 0; si < P.pages.length; si++) { var sh = P.pages[si] !== n && sc.objs[P.pages[si]] ? sc.s.substring(sc.objs[P.pages[si]].start, sc.objs[P.pages[si]].end) : '', ri = sh.indexOf('/Resources'); if (ri >= 0 && !/[\x00-\x08\x0E-\x1F\x7F-\xFF]/.test(sh)) { var d0 = sh.indexOf('<<', ri), dd = 0, k2 = d0; if (d0 > 0) { for (; k2 < sh.length - 1; k2++) { if (sh.substr(k2, 2) === '<<') { dd++; k2++; } else if (sh.substr(k2, 2) === '>>') { dd--; k2++; if (!dd) { res = sh.substring(d0, k2 + 1); break; } } } } break; } }
      head = n + ' 0 obj\n<< /Type /Page' + (par ? ' /Parent ' + par : '') + (cm ? ' /Contents ' + cm[1] : '') + ' /MediaBox ' + (mb ? mb[0].replace(/^\/MediaBox\s*/, '') : '[0 0 595.28 841.89]') + ' /Resources ' + res + ' >>\n'; pageEdits[n] = 0; acts.push('Trang ' + n + ': phần khai báo trang bị ghi rác, đã dựng lại khai báo tối thiểu (giữ nội dung trang).'); fixLen++;
    }
    if (pageEdits[n]) head = head.replace(/\/Parent\s+\d+\s+\d+\s+R/, '').replace('<<', '<< /Parent ' + pageEdits[n] + ' 0 R ');
    if (pageEdits.__catalog && n === pageEdits.__catalog.num) head = head.replace(/\/Pages\s+\d+\s+\d+\s+R/, '/Pages ' + pageEdits.__catalog.pages + ' 0 R');
    offsets[n] = pos;
    if (o.isStream) {
      var dl = o.dataEnd - o.dataStart;
      if (o.declLen !== dl) { var h2 = head.replace(/\/Length\s+\d+(\s+\d+\s+R)?/, '/Length ' + dl); if (h2 !== head) { head = h2; fixLen++; } }
      emit(U.fromLatin1(head)); emit(bb.subarray(o.dataStart, o.dataEnd)); emit(U.fromLatin1('\nendstream\nendobj\n'));
      if (o.partial) closed++;
    } else { emit(U.fromLatin1(head.replace(/\s*$/, '') .replace(/endobj$/, '') + (/endobj\s*$/.test(head) ? '' : '') )); emit(U.fromLatin1(/endobj\s*$/.test(head) ? '\n' : '\nendobj\n')); if (!/endobj\s*$/.test(head)) closed++; }
    written[n] = 1;
  });
  // đối tượng dựng thêm
  Object.keys(extra).forEach(function (k) { offsets[k] = pos; emit(U.fromLatin1(k + ' 0 obj\n' + extra[k] + '\nendobj\n')); written[k] = 1; });
  // đối tượng trong ObjStm: ghi kèm xref type 2
  var comp = S.comp, cNums = Object.keys(comp).map(Number).filter(function (n) { return !written[n]; });
  var size = maxNum + 1 + (needStm ? 1 : 0);
  var trailerCore = '/Root ' + rootRef.num + ' ' + (rootRef.gen || 0) + ' R' + (R.info && (objText(S, R.info.num)) ? ' /Info ' + R.info.num + ' ' + R.info.gen + ' R' : '') + (R.id ? ' ' + R.id : '');
  if (R.encDict) { var em = /\/Encrypt\s+(\d+\s+\d+\s+R|<<[\s\S]*?>>)/.exec(R.encDict); if (em) trailerCore += ' /Encrypt ' + em[1]; }
  var xrefPos = pos;
  if (needStm) {
    var xn = maxNum + 1, W = [1, 4, 2], rows = new Uint8Array((xn + 1) * 7);
    for (var i = 0; i <= xn; i++) { var q = i * 7, e = null; if (i === xn) { rows[q] = 1; U.wbe32(rows, q + 1, pos); } else if (offsets[i] !== undefined) { rows[q] = 1; U.wbe32(rows, q + 1, offsets[i]); } else if (comp[i] && !written[i]) { rows[q] = 2; U.wbe32(rows, q + 1, comp[i].stm); rows[q + 5] = (comp[i].idx >> 8) & 255; rows[q + 6] = comp[i].idx & 255; } else { rows[q] = 0; if (i === 0) rows[q + 5] = 255, rows[q + 6] = 255; } }
    var xd = '<< /Type /XRef /Size ' + (xn + 1) + ' /W [1 4 2] /Length ' + rows.length + ' ' + trailerCore + ' >>';
    emit(U.fromLatin1(xn + ' 0 obj\n' + xd + '\nstream\n')); emit(rows); emit(U.fromLatin1('\nendstream\nendobj\n'));
    emit(U.fromLatin1('startxref\n' + xrefPos + '\n%%EOF\n'));
  } else {
    var sb = ['xref\n0 ' + (maxNum + 1) + '\n'];
    for (var j = 0; j <= maxNum; j++) sb.push(offsets[j] !== undefined ? ('0000000000' + offsets[j]).slice(-10) + ' 00000 n \n' : (j === 0 ? '0000000000 65535 f \n' : '0000000000 00000 f \n'));
    sb.push('trailer\n<< /Size ' + (maxNum + 1) + ' ' + trailerCore + ' >>\nstartxref\n' + xrefPos + '\n%%EOF\n');
    emit(U.fromLatin1(sb.join('')));
  }
  var bytes = U.concat(parts);
  acts.unshift('Quét ' + nums.length + ' đối tượng' + (cNums.length ? ' (+' + cNums.length + ' trong ObjStm)' : '') + ' và dựng lại ' + (needStm ? 'bảng xref dạng luồng (xref stream)' : 'bảng xref cổ điển') + ' + trailer + %%EOF mới, vị trí đúng từng đối tượng.');
  if (fixLen) acts.push('Sửa lại /Length đúng thực tế cho ' + fixLen + ' luồng.');
  if (closed) acts.push('Đóng lại ' + closed + ' đối tượng bị cắt cụt (giữ phần dữ liệu còn).');
  if (hdr) acts.push('Bỏ ' + hdr + ' byte rác phía trước tiêu đề.');
  if (R.encDict) acts.push('PDF có mã hóa: giữ nguyên /Encrypt và /ID, không giải mã.');
  var conf = 92 - Math.min(60, (ctx.meta.flateHong || 0) * 6 + (sc.trunc ? 12 : 0)); conf -= Math.round(55 * (ctx.meta.flateFrac || 0)); if (P.pages.length && blankN) conf -= Math.round(45 * blankN / P.pages.length); if (!P.pages.length) conf = Math.min(conf, 20);
  var nm = U.stem(ctx.name) + '.khoi-phuc.pdf';
  out.push({ name: nm, bytes: bytes, mota: 'PDF đã dựng lại xref/trailer' + (ctx.meta.flateHong || sc.trunc ? ' (khôi phục một phần)' : ''), tin: Math.max(5, conf) });
  out.actions = (out.actions || []).concat(acts); out.partial = !!(ctx.meta.flateHong || sc.trunc);
  if (!ctx._onlyGood && !ctx._noText && (ctx.meta.flateHong || sc.trunc || blankN > 0)) { try { var tx = pdfText(S, bb, P); if (tx) { out.push({ name: U.stem(ctx.name) + '.van-ban-trich-ra.txt', bytes: U.utf8(tx), mota: 'Chữ trích ra từ các trang đọc được (phòng khi PDF vẫn không mở trọn vẹn); font không có bảng ToUnicode có thể ra ký tự lạ', tin: 60 }); if (KP.themUnicode) KP.themUnicode(out, tx, U.stem(ctx.name), 60); } } catch (e) {} }
  if (!ctx._onlyGood && blankN > 0 && blankN < P.pages.length) { // bản thứ hai: bỏ trang trắng (mất nội dung)
    ctx._onlyGood = true; var o2 = []; try { repairPdf(b, ctx, o2); } finally { ctx._onlyGood = false; }
    if (o2.length) { out.push({ name: U.stem(ctx.name) + '.chi-trang-con-noi-dung.pdf', bytes: o2[0].bytes, mota: 'Chỉ giữ ' + (P.pages.length - blankN) + '/' + P.pages.length + ' trang còn nội dung (bỏ ' + blankN + ' trang trắng; số trang sẽ lệch so với bản gốc)', tin: Math.max(5, conf - 5) }); }
  }
}
KP.formats.pdf = { analyze: analyzePdf, repair: repairPdf };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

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

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== IN 3D (STL, OBJ/MTL, 3MF, G-code) và MAP VẬT LIỆU (EXR, HDR, TGA, DDS).
   Nguyên tắc: không sửa mảng đầu vào; không bịa hình học/chuyển động; phần lấp (đen) luôn báo rõ. */
var NUM = /^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/;
var MAXCOORD = 1e6; /* toạ độ quá 1.000.000 mm (1 km) coi là byte hỏng */
var MAXFILL = 600 * 1048576;
var STLMAX = 1e9; /* mô hình quy hoạch hay nằm rất xa gốc toạ độ, không coi đó là hỏng */
function isNum(s) { return NUM.test(s) && isFinite(+s); }
function dv(b) { return new DataView(b.buffer, b.byteOffset, b.byteLength); }
function box() { var B = { mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity] }; B.add = function (x, y, z) { var v = [x, y, z]; for (var i = 0; i < 3; i++) { if (v[i] < B.mn[i]) B.mn[i] = v[i]; if (v[i] > B.mx[i]) B.mx[i] = v[i]; } }; B.size = function () { return B.mx[0] < B.mn[0] ? null : [0, 1, 2].map(function (i) { return +(B.mx[i] - B.mn[i]).toFixed(3); }); }; return B; }
function out1(out, ctx, ext, bytes, mota, tin) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + ext, bytes: bytes, mota: mota, tin: Math.max(5, Math.min(95, Math.round(tin))) }); }
function say(out, s) { (out.actions = out.actions || []).push(s); }
/* chia dòng, giữ vị trí byte; nl=false là dòng cuối không có ký tự xuống dòng */
function lines(b) {
  var s = U.latin1(b), r = [], p = 0;
  while (p < s.length) { var e = s.indexOf('\n', p), nl = e >= 0; if (!nl) e = s.length; r.push({ t: s.substring(p, e).replace(/\r$/, ''), a: p, z: nl ? e + 1 : e, nl: nl }); p = nl ? e + 1 : e; }
  return r;
}
var GARBAGE = /[\x00-\x08\x0B\x0C\x0E-\x1F]/;

/* ---------- STL ---------- */
function stlBox(ctx, B) { var s = B.size(); if (s) { ctx.meta.hopBao = s; ctx.add('info', 'stl-hopbao', 'Kích thước hộp bao: ' + s.join(' × ') + ' mm', 'STL không ghi đơn vị; công cụ GIẢ ĐỊNH là mm.'); } }
function isAsciiStl(b) {
  if (b.length >= 84 && 84 + 50 * U.u32(b, 80) === b.length) return false;
  var head = U.latin1(b.subarray(0, Math.min(b.length, 2048)));
  return /^\s*solid\b/.test(head) && /facet|endsolid|vertex/.test(head);
}
function stlBinary(b, ctx) {
  if (b.length < 84) { ctx.add('loi', 'stl-ngan', 'STL nhị phân ngắn hơn 84 byte: không còn tam giác nào'); return; }
  var D = dv(b), decl = U.u32(b, 80), avail = Math.floor((b.length - 84) / 50), n = Math.min(decl, avail), B = box();
  var dung = decl > 0 && b.length === 84 + 50 * decl; /* độ dài khớp đúng số tam giác: file đúng cấu trúc, giữ nguyên mọi tam giác */
  function check(i) { var o = 84 + i * 50, v = [], k, zero = true; for (k = 3; k < 12; k++) { var f = D.getFloat32(o + 4 * k, true); if (!isFinite(f) || Math.abs(f) > (dung ? 3.5e38 : STLMAX)) return null; if (f !== 0) zero = false; v.push(f); } if (zero && !dung) return null; var nbad = false; for (k = 0; k < 3; k++) { var g = D.getFloat32(o + 4 * k, true); if (!isFinite(g) || Math.abs(g) > 1.5) nbad = true; } return { v: v, nbad: nbad }; }
  if (avail > decl) { /* số trong header nhỏ hơn dữ liệu: chỉ tin phần dư nếu đọc ra tam giác hợp lý */
    var good = 0, m = Math.min(avail - decl, 200); for (var j = 0; j < m; j++) { var c = check(decl + j); if (c && !c.nbad) good++; }
    if ((b.length - 84) % 50 === 0 && good >= m * 0.9) { n = avail; ctx.add('loi', 'stl-sodem', 'Số tam giác trong header (' + decl + ') nhỏ hơn dữ liệu thật (' + avail + ')', 'Phần mềm sẽ bỏ sót tam giác. Công cụ ghi lại số đúng.'); }
    else ctx.add('canh-bao', 'stl-du', 'Có ' + (b.length - 84 - decl * 50) + ' byte dư sau tam giác cuối', 'Bản sửa bỏ phần dư.');
  } else if (decl > avail) ctx.add('loi', 'stl-cut', 'File cụt (hoặc số đếm hỏng): header ghi ' + decl + ' tam giác nhưng chỉ còn ' + avail + ' tam giác trọn vẹn', 'Phần mềm đọc STL sẽ báo lỗi. Công cụ giữ các tam giác trọn và ghi lại số đúng; mô hình có thể bị thủng.');
  var keep = [], lost = 0, nfix = 0;
  for (var i = 0; i < n; i++) { var t = check(i); if (!t) { lost++; continue; } if (t.nbad && !dung) nfix++; keep.push({ i: i, nbad: t.nbad && !dung }); for (var q = 0; q < 9; q += 3) B.add(t.v[q], t.v[q + 1], t.v[q + 2]); }
  if (lost) ctx.add('loi', 'stl-nan', lost + ' tam giác hỏng (toạ độ NaN/vô cực/quá lớn, hoặc toàn số 0) sẽ bị bỏ');
  if (nfix) ctx.add('canh-bao', 'stl-phapvec', nfix + ' pháp vectơ hỏng: đặt về 0 (phần mềm tự tính lại)');
  var missing = Math.max(0, decl - n) + lost;
  ctx.meta.tamGiac = keep.length; ctx.meta.tamGiacMat = missing;
  ctx.add(keep.length ? 'info' : 'loi', 'stl-dem', 'STL nhị phân: giữ ' + keep.length + ' tam giác, mất ' + missing);
  stlBox(ctx, B);
  if (!ctx.findings.some(function (f) { return f.nivel === 'loi' || f.nivel === 'canh-bao'; })) ctx.add('ok', 'stl-ok', 'STL đúng cấu trúc');
  ctx.stl = { keep: keep, decl: decl, n: n, missing: missing, dirty: decl !== n || lost || nfix || b.length !== 84 + 50 * n };
}
function stlAscii(b, ctx) {
  var L = lines(b), solids = [], cur = null, facet = null, lost = 0, junk = 0, noEndFacet = 0, noEndSolid = 0, B = box(), total = 0;
  function solid(name) { cur = { name: name, tris: [] }; solids.push(cur); }
  function close(ended) { if (!facet) return; var ok = facet.v.length === 3 && !facet.bad; if (ok) { if (!ended) noEndFacet++; if (!cur) solid(''); cur.tris.push(facet); total++; facet.v.forEach(function (v) { B.add(+v[0], +v[1], +v[2]); }); } else lost++; facet = null; }
  for (var i = 0; i < L.length; i++) {
    var l = L[i], w = l.t.trim().split(/\s+/), k = w[0];
    if (!l.t.trim()) continue;
    if (k === 'vertex') {
      if (!facet) { facet = { n: ['0', '0', '0'], v: [] }; facet.bad = false; }
      var okv = w.length === 4 && isNum(w[1]) && isNum(w[2]) && isNum(w[3]) && Math.abs(+w[1]) <= STLMAX && Math.abs(+w[2]) <= STLMAX && Math.abs(+w[3]) <= STLMAX;
      if (!okv || !l.nl) facet.bad = true; /* dòng cuối không xuống dòng: số có thể bị cắt giữa chừng */
      facet.v.push([w[1], w[2], w[3]]);
    } else if (k === 'facet') { close(false); facet = { n: w.length >= 5 && isNum(w[2]) && isNum(w[3]) && isNum(w[4]) ? [w[2], w[3], w[4]] : ['0', '0', '0'], v: [] }; }
    else if (k === 'endfacet') close(true);
    else if (k === 'outer' || k === 'endloop') continue;
    else if (k === 'solid') { close(false); if (cur && !cur.ended) noEndSolid++; solid(l.t.trim().slice(5).trim()); }
    else if (k === 'endsolid') { close(false); if (cur) cur.ended = true; }
    else junk++;
  }
  close(false); if (cur && !cur.ended) noEndSolid++;
  if (noEndSolid) ctx.add('loi', 'stl-endsolid', 'Thiếu "endsolid": file bị cắt cụt', 'Công cụ đóng lại.');
  if (noEndFacet) ctx.add('loi', 'stl-endfacet', noEndFacet + ' tam giác đủ 3 đỉnh nhưng thiếu "endfacet": đóng lại');
  if (lost) ctx.add('loi', 'stl-mat', lost + ' tam giác dở/hỏng (thiếu đỉnh, số lỗi) bị bỏ');
  if (junk) ctx.add('loi', 'stl-rac', junk + ' dòng rác bị bỏ');
  ctx.add(total ? 'info' : 'loi', 'stl-dem', 'STL ASCII: giữ ' + total + ' tam giác, mất ' + lost + (noEndSolid ? ' (không biết còn thiếu bao nhiêu phía sau chỗ cụt)' : ''));
  ctx.meta.tamGiac = total; ctx.meta.tamGiacMat = lost;
  stlBox(ctx, B);
  if (!(noEndSolid || noEndFacet || lost || junk)) ctx.add('ok', 'stl-ok', 'STL ASCII đúng cấu trúc');
  ctx.stl = { ascii: true, solids: solids, total: total, lost: lost, cut: noEndSolid, dirty: !!(noEndSolid || noEndFacet || lost || junk) };
}
KP.formats.stl = {
  analyze: function (b, ctx) { if (isAsciiStl(b)) stlAscii(b, ctx); else stlBinary(b, ctx); },
  repair: function (b, ctx, out) {
    var s = ctx.stl; if (!s || !s.dirty) return;
    if (s.ascii) {
      if (!s.total) return; var t = [];
      s.solids.forEach(function (so) { if (!so.tris.length) return; t.push('solid ' + so.name); so.tris.forEach(function (f) { t.push(' facet normal ' + f.n.join(' '), '  outer loop'); f.v.forEach(function (v) { t.push('   vertex ' + v.join(' ')); }); t.push('  endloop', ' endfacet'); }); t.push('endsolid ' + so.name); });
      var tin = 92 * s.total / (s.total + s.lost); if (s.cut) tin = Math.min(tin, 60);
      out1(out, ctx, 'stl', U.fromLatin1(t.join('\n') + '\n'), 'STL ASCII đã đóng lại: ' + s.total + ' tam giác', tin);
    } else {
      if (!s.keep.length) return; var o = new Uint8Array(84 + 50 * s.keep.length);
      o.set(b.subarray(0, 80)); U.w32(o, 80, s.keep.length);
      s.keep.forEach(function (k, j) { var p = 84 + 50 * k.i; o.set(b.subarray(p, p + 50), 84 + 50 * j); if (k.nbad) o.fill(0, 84 + 50 * j, 96 + 50 * j); });
      out1(out, ctx, 'stl', o, 'STL nhị phân: ' + s.keep.length + ' tam giác trọn vẹn, số đếm ghi lại đúng', 92 * s.keep.length / Math.max(1, s.keep.length + s.missing));
    }
    say(out, 'Giữ tam giác trọn vẹn, bỏ phần dở/hỏng. Không tự vá lỗ thủng: kiểm trong slicer.'); out.partial = true;
  }
};

/* ---------- OBJ ---------- */
var OBJKEY = /^(v|vt|vn|vp|f|l|p|o|g|s|mg|usemtl|mtllib|cstype|deg|bmat|step|curv|curv2|surf|parm|trim|hole|scrv|sp|end|con|lod|bevel|c_interp|d_interp|shadow_obj|trace_obj|ctech|stech)$/;
var FTOK = /^(-?\d+)(?:\/(-?\d+)?(?:\/(-?\d+)?)?)?$/;
KP.formats.obj = {
  analyze: function (b, ctx) {
    var L = lines(b), cnt = { v: 0, vt: 0, vn: 0 }, bad = { v: {}, vt: {}, vn: {} }, faces = [], keep = [], junk = 0, badV = 0, tail = false, libs = [], B = box();
    for (var i = 0; i < L.length; i++) {
      var l = L[i], t = l.t.trim();
      if (!t || t.charAt(0) === '#') { if (GARBAGE.test(t)) junk++; else keep.push({ s: l.t }); continue; }
      var w = t.split(/\s+/), k = w[0];
      if (GARBAGE.test(t) || !OBJKEY.test(k)) { junk++; continue; }
      var data = k === 'v' || k === 'vt' || k === 'vn' || k === 'f';
      if (data && !l.nl) { tail = true; continue; }
      if (k === 'v' || k === 'vt' || k === 'vn') {
        var need = k === 'vt' ? 1 : 3, ok = w.length - 1 >= need && w.slice(1).every(isNum) && w.slice(1, 4).every(function (x) { return Math.abs(+x) <= 1e9; });
        cnt[k]++;
        if (ok) { keep.push({ s: l.t }); if (k === 'v') B.add(+w[1], +w[2], +w[3]); }
        else { bad[k][cnt[k]] = 1; badV++; keep.push({ s: k === 'vt' ? 'vt 0 0' : k + ' 0 0 0' }); } /* giữ chỗ để chỉ số sau không lệch */
      } else if (k === 'f') { var rec = { s: l.t, w: w.slice(1), at: { v: cnt.v, vt: cnt.vt, vn: cnt.vn } }; faces.push(rec); keep.push({ f: rec }); }
      else { if (k === 'mtllib') libs.push(U.fromUtf8(U.fromLatin1(t.slice(6).trim()))); keep.push({ s: l.t }); }
    }
    var lostF = 0, stripped = 0;
    faces.forEach(function (f) {
      if (f.w.length < 3) { f.drop = true; lostF++; return; }
      var c = f.w.map(function (x) { return FTOK.exec(x); }), noT = false, noN = false;
      function res(x, k) { var n = +x; if (n < 0) n = f.at[k] + n + 1; return n >= 1 && n <= cnt[k] && !bad[k][n]; }
      for (var j = 0; j < c.length; j++) { if (!c[j] || !res(c[j][1], 'v')) { f.drop = true; lostF++; return; } if (c[j][2] !== undefined && !res(c[j][2], 'vt')) noT = true; if (c[j][3] !== undefined && !res(c[j][3], 'vn')) noN = true; }
      if (noT || noN) { stripped++; f.s = 'f ' + c.map(function (m) { var T = noT ? undefined : m[2], N = noN ? undefined : m[3]; return m[1] + (N !== undefined ? '/' + (T || '') + '/' + N : T !== undefined ? '/' + T : ''); }).join(' '); }
    });
    var nf = faces.length - lostF;
    ctx.meta.dinh = cnt.v; ctx.meta.mat = nf; ctx.meta.matMat = lostF; ctx.meta.mtllib = libs;
    ctx.add(cnt.v && nf ? 'info' : 'loi', 'obj-dem', 'OBJ: ' + cnt.v + ' đỉnh, ' + nf + ' mặt dùng được, bỏ ' + lostF + ' mặt');
    var s = B.size(); if (s) ctx.add('info', 'obj-hopbao', 'Hộp bao: ' + s.join(' × ') + ' (đơn vị theo phần mềm xuất, OBJ không ghi)');
    if (junk) ctx.add('loi', 'obj-rac', junk + ' dòng rác/không nhận ra bị bỏ', 'Nếu dòng bỏ đi vốn là đỉnh bị hỏng chữ đầu thì chỉ số đỉnh phía sau có thể lệch: xem mô hình bằng mắt.');
    if (badV) ctx.add('loi', 'obj-dinh', badV + ' dòng đỉnh/UV/pháp vectơ hỏng: thay bằng giữ chỗ, mặt dùng đỉnh đó bị bỏ');
    if (lostF) ctx.add('loi', 'obj-mat', lostF + ' mặt tham chiếu đỉnh không tồn tại hoặc viết dở');
    if (stripped) ctx.add('canh-bao', 'obj-uv', stripped + ' mặt mất tham chiếu UV/pháp vectơ (giữ hình, bỏ UV của mặt đó)');
    if (tail) ctx.add('canh-bao', 'obj-cut', 'Dòng cuối không kết thúc bằng xuống dòng: có thể file bị cắt giữa số', 'Bản sửa bỏ dòng đó (nếu file thật ra lành thì mất đúng 1 dòng).');
    if (libs.length) ctx.add('info', 'obj-mtl', 'Tham chiếu file vật liệu: ' + libs.join(', '), 'Cần để file .mtl và ảnh map cạnh file .obj.');
    var dirty = !!(junk || badV || lostF || stripped || tail);
    if (!dirty) ctx.add('ok', 'obj-ok', 'OBJ đúng cấu trúc');
    ctx.obj = { keep: keep, dirty: dirty, nf: nf, lost: lostF + junk + badV + (tail ? 1 : 0), cut: tail };
  },
  repair: function (b, ctx, out) {
    var o = ctx.obj; if (!o || !o.dirty || !o.nf) return;
    var t = []; o.keep.forEach(function (k) { if (k.f) { if (!k.f.drop) t.push(k.f.s); } else t.push(k.s); });
    var tin = 92 * o.nf / (o.nf + o.lost); if (o.cut) tin = Math.min(tin, 65);
    out1(out, ctx, 'obj', U.fromLatin1(t.join('\n') + '\n'), 'OBJ đã lọc: ' + o.nf + ' mặt dùng được', tin);
    say(out, 'Bỏ dòng rác/dở và mặt tham chiếu sai; không tự thêm hình.'); out.partial = true;
  }
};

/* ---------- MTL ---------- */
var MTLMAP = /^(map_\w+|bump|disp|decal|refl|norm)$/i;
var MTLKEY = /^(newmtl|Ka|Kd|Ks|Ke|Ns|Ni|d|Tr|Tf|illum|sharpness|Pr|Pm|Ps|Pc|Pcr|aniso|anisor|map_\w+|bump|disp|decal|refl|norm)$/i;
var OPTN = { '-blendu': 1, '-blendv': 1, '-boost': 1, '-mm': 2, '-o': 3, '-s': 3, '-t': 3, '-texres': 1, '-clamp': 1, '-bm': 1, '-imfchan': 1, '-type': 1, '-cc': 1 };
function mapPath(rest) { var w = rest.split(/\s+/), i = 0; while (i < w.length && OPTN[w[i]] !== undefined) { var n = OPTN[w[i]]; i++; for (var j = 0; j < n && i < w.length - 1 && (j === 0 || isNum(w[i])); j++) i++; } return w.slice(i).join(' '); }
KP.formats.mtl = {
  analyze: function (b, ctx) {
    var L = lines(b), keep = [], junk = 0, maps = [], mats = 0, tail = false;
    L.forEach(function (l) {
      var t = l.t.trim();
      if (!t || t.charAt(0) === '#') { if (GARBAGE.test(t)) junk++; else keep.push(l.t); return; }
      var m = /^(\S+)(?:\s+([\s\S]*))?$/.exec(t), k = m[1], rest = m[2] || '';
      if (GARBAGE.test(t) || !MTLKEY.test(k)) { junk++; return; }
      if (MTLMAP.test(k)) { var p = mapPath(rest); if (!l.nl && !/\.\w{2,4}$/.test(p)) { tail = true; return; } maps.push({ loai: k, duong: U.fromUtf8(U.fromLatin1(p)) }); }
      else if (/^(Ka|Kd|Ks|Ke|Ns|Ni|d|Tr)$/.test(k) && !l.nl) { tail = true; return; }
      else if (k.toLowerCase() === 'newmtl') mats++;
      keep.push(l.t);
    });
    ctx.meta.vatLieu = mats; ctx.meta.maps = maps;
    ctx.add(mats ? 'info' : 'loi', 'mtl-dem', 'MTL: ' + mats + ' vật liệu, ' + maps.length + ' map tham chiếu');
    maps.forEach(function (m) { ctx.add('info', 'mtl-map', m.loai + ' → ' + m.duong); });
    var abs = maps.filter(function (m) { return /^([A-Za-z]:|\\\\|\/)/.test(m.duong); });
    if (abs.length) ctx.add('canh-bao', 'mtl-tuyetdoi', abs.length + ' map dùng đường dẫn tuyệt đối: ' + abs.slice(0, 4).map(function (m) { return m.duong; }).join(', '), 'Sang máy khác sẽ mất map. Chép ảnh cạnh file .mtl và đổi thành đường dẫn tương đối.');
    if (maps.some(function (m) { return !m.duong; })) ctx.add('loi', 'mtl-thieu', 'Có dòng map thiếu đường dẫn ảnh');
    if (maps.length) ctx.add('info', 'mtl-kiem', 'Công cụ chỉ đọc file .mtl này, KHÔNG kiểm được ảnh map có còn trên đĩa hay không');
    if (junk) ctx.add('loi', 'mtl-rac', junk + ' dòng rác bị bỏ');
    if (tail) ctx.add('canh-bao', 'mtl-cut', 'Dòng cuối dở (file bị cắt)');
    if (!junk && !tail && mats) ctx.add('ok', 'mtl-ok', 'MTL đúng cấu trúc');
    ctx.mtl = { keep: keep, dirty: !!(junk || tail), mats: mats, lost: junk + (tail ? 1 : 0) };
  },
  repair: function (b, ctx, out) {
    var m = ctx.mtl; if (!m || !m.dirty || !m.mats) return;
    out1(out, ctx, 'mtl', U.fromLatin1(m.keep.join('\n') + '\n'), 'MTL đã bỏ dòng rác/dở', m.lost > 3 ? 50 : 75);
    say(out, 'Bỏ ' + m.lost + ' dòng rác/dở; đường dẫn map giữ nguyên.'); out.partial = true;
  }
};

/* ---------- G-code ---------- */
var GOK = /^\s*($|;|\(|%|[GMT]\d|N\d|[A-Z][A-Z0-9_]+(\s|$)|[XYZEFS]-?[\d.])/;
var HEATOFF = /^\s*(M10[49]\b[^;]*\bS0(\.0*)?\b|M1[49]0\b[^;]*\bS0(\.0*)?\b|M81\b|TURN_OFF_HEATERS|PRINT_END|END_PRINT|M729\b)/i;
KP.formats.gcode = {
  analyze: function (b, ctx) {
    var L = lines(b), drop = {}, junk = 0, odd = 0, moves = 0, layers = 0, declared = 0, lastLayer = -1;
    L.forEach(function (l, i) {
      if (GARBAGE.test(l.t)) { drop[i] = 1; junk++; return; }
      if (!GOK.test(l.t)) odd++;
      if (/^\s*G[0-3]\b/.test(l.t)) moves++;
      var m = /^;\s*(?:LAYER_COUNT|total layer(?:s| number)?(?: count)?)\s*[:=]\s*(\d+)/i.exec(l.t); if (m) declared = +m[1];
      if ((m = /^;\s*LAYER:\s*(-?\d+)/.exec(l.t))) lastLayer = +m[1];
      if (/^;LAYER_CHANGE/.test(l.t)) layers++;
    });
    var last = L.length - 1; while (last >= 0 && (drop[last] || !L[last].t.trim())) last--;
    var heatOff = false; for (var i = Math.max(0, L.length - 400); i < L.length; i++) if (!drop[i] && L[i].nl && HEATOFF.test(L[i].t)) heatOff = true;
    var cutLine = L.length && !L[L.length - 1].nl && !drop[L.length - 1] && !(heatOff && /^\s*;/.test(L[L.length - 1].t));
    if (cutLine) drop[L.length - 1] = 1;
    var soLop = lastLayer >= 0 ? lastLayer + 1 : layers;
    ctx.meta.diChuyen = moves; ctx.meta.lop = soLop; ctx.meta.lopKhaiBao = declared; ctx.meta.tatNhiet = heatOff;
    ctx.add(moves ? 'info' : 'loi', 'gc-dem', 'G-code: ' + moves + ' lệnh di chuyển' + (soLop ? ', ' + soLop + (declared ? '/' + declared : '') + ' lớp' : ''));
    if (cutLine) ctx.add(heatOff ? 'canh-bao' : 'loi', 'gc-cut', 'Dòng cuối viết dở: "' + L[L.length - 1].t.slice(0, 40) + '"', 'File bị cắt cụt. Bản sửa bỏ đúng dòng dở này.');
    if (junk) ctx.add('loi', 'gc-rac', junk + ' dòng chứa byte rác/số 0', 'Bỏ đi thì mất các lệnh trong đó: đường in chỗ ấy có thể sai. NÊN cắt lớp (slice) lại từ mô hình.');
    if (odd) ctx.add('canh-bao', 'gc-la', odd + ' dòng không đúng dạng G-code (giữ nguyên, hãy kiểm tra)');
    if (declared && soLop && soLop < declared) ctx.add('loi', 'gc-thieulop', 'Thiếu lớp: chỉ có ' + soLop + '/' + declared + ' lớp', 'Phần sau đã mất, in ra sẽ thiếu phần trên.');
    if (!heatOff) ctx.add(cutLine || junk ? 'loi' : 'canh-bao', 'gc-nhiet', 'Cuối file KHÔNG thấy lệnh tắt nhiệt đầu in/bàn', 'Máy có thể giữ nhiệt sau khi chạy hết. Công cụ KHÔNG tự thêm lệnh nào: hãy cắt lớp lại, hoặc đứng canh máy và tắt tay.');
    if (!cutLine && !junk && heatOff) ctx.add('ok', 'gc-ok', 'File kết thúc đủ, có lệnh tắt nhiệt');
    ctx.gc = { L: L, drop: drop, dirty: !!(cutLine || junk), heatOff: heatOff, junk: junk, moves: moves, frac: declared && soLop ? Math.min(1, soLop / declared) : null };
  },
  repair: function (b, ctx, out) {
    var g = ctx.gc; if (!g || !g.dirty || !g.moves) return;
    var parts = []; g.L.forEach(function (l, i) { if (!g.drop[i]) parts.push(b.subarray(l.a, l.z)); });
    var tin = g.heatOff ? (g.junk ? 40 : 75) : (g.frac !== null ? 40 * g.frac : 30);
    out1(out, ctx, 'gcode', U.concat(parts), 'G-code đã bỏ dòng dở/rác (KHÔNG thêm lệnh nào). Chưa chắc in được trọn mô hình', tin);
    say(out, 'Chỉ bỏ dòng dở/rác; không sinh thêm chuyển động hay lệnh nhiệt.'); out.partial = true;
  }
};

/* ---------- 3MF ---------- */
var UNIT = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
function attr(tag, n) { var m = new RegExp('\\s' + n + '\\s*=\\s*["\']([^"\']*)["\']').exec(tag); return m ? m[1] : null; }
function fixModel(txt, cut, isRoot) {
  var r = { text: txt, changed: false, tris: 0, lostTris: 0, cut: false, verts: 0, box: box(), ok: true };
  var wellFormed = KP.xml.check(txt).ok;
  if (!wellFormed || cut) {
    var gi = txt.search(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/); if (gi >= 0) txt = txt.slice(0, gi);
    txt = txt.slice(0, txt.lastIndexOf('>') + 1);
    var c = KP.xml.close(txt, true); txt = c.text; r.cut = r.changed = true;
  }
  var unit = UNIT[(/<model\b[^>]*\bunit\s*=\s*["'](\w+)["']/.exec(txt) || [])[1]] || 1;
  txt = txt.replace(/<object\b[\s\S]*?<\/object>/g, function (obj) {
    var nv = 0; var vr = /<vertex\b[^>]*>/g, m;
    while ((m = vr.exec(obj))) { nv++; var x = attr(m[0], 'x'), y = attr(m[0], 'y'), z = attr(m[0], 'z'); if (x !== null && isNum(x) && isNum(y) && isNum(z)) r.box.add(x * unit, y * unit, z * unit); else r.ok = false; }
    r.verts += nv;
    return obj.replace(/<triangle\b[^>]*?(\/>|>\s*<\/triangle>)\s*/g, function (t) {
      var good = ['v1', 'v2', 'v3'].every(function (k) { var v = attr(t, k); return v !== null && /^\d+$/.test(v) && +v < nv; });
      if (good) { r.tris++; return t; } r.lostTris++; r.changed = true; return '';
    });
  });
  if (isRoot && r.cut) { /* mất phần <build>: khai báo lại từ các object còn tam giác */
    var items = [], om = /<object\b([^>]*)>([\s\S]*?)<\/object>/g, o;
    while ((o = om.exec(txt))) if (/<triangle\b|<component\b/.test(o[2]) && attr(o[1] + ' ', 'id') !== null) items.push(attr(o[1], 'id'));
    var used = {}; var cm = /<component\b[^>]*\bobjectid\s*=\s*["'](\d+)["']/g, q; while ((q = cm.exec(txt))) used[q[1]] = 1;
    var have = /<item\b/.test(txt);
    if (!have && items.length) {
      var build = '<build>' + items.filter(function (i) { return !used[i]; }).map(function (i) { return '<item objectid="' + i + '"/>'; }).join('') + '</build>';
      txt = txt.replace(/<build\b[^>]*\/>|<build\b[^>]*>\s*<\/build>/, ''); txt = txt.replace(/<\/model>\s*$/, build + '</model>'); r.rebuilt = true;
    }
  }
  r.text = txt; r.check = KP.xml.check(txt).ok; return r;
}
KP.formats['3mf'] = {
  analyze: function (b, ctx) {
    KP.formats.zip.analyze(b, ctx);
    var z = ctx.zip; if (!z) return;
    var models = z.entries.filter(function (e) { return /\.model$/i.test(e.name); }), res = {}, tris = 0, lost = 0, cut = false, B = box(), rootName = null;
    models.forEach(function (e) { if (/^3D\/[^\/]+\.model$/i.test(e.name) && !rootName) rootName = e.name; });
    models.forEach(function (e) {
      if (!e.data || !e.data.length) return;
      var r = fixModel(U.fromUtf8(e.data), e.status === 'cut' || e.status === 'bad', e.name === rootName);
      res[e.name] = r; tris += r.tris; lost += r.lostTris; cut = cut || r.cut;
      var s = r.box.size(); if (s) { B.add(r.box.mn[0], r.box.mn[1], r.box.mn[2]); B.add(r.box.mx[0], r.box.mx[1], r.box.mx[2]); }
      if (r.cut) ctx.add('loi', '3mf-cut', e.name + ': XML bị cắt/hỏng, cắt tại phần tử trọn cuối cùng rồi đóng thẻ' + (r.rebuilt ? '; khai báo lại <build>' : ''));
      if (r.lostTris) ctx.add('loi', '3mf-tg', e.name + ': bỏ ' + r.lostTris + ' tam giác trỏ tới đỉnh không tồn tại');
      if (!r.check || !r.ok) ctx.add('loi', '3mf-xml', e.name + ': vẫn còn lỗi XML/toạ độ sau khi sửa');
    });
    if (!rootName || !res[rootName]) ctx.add('loi', '3mf-mat', 'Mất phần mô hình chính 3D/3dmodel.model: không còn hình để khôi phục');
    ctx.meta.tamGiac = tris; ctx.meta.tamGiacMat = lost;
    ctx.add(tris ? 'info' : 'loi', '3mf-dem', '3MF: ' + tris + ' tam giác dùng được' + (cut ? ' (phần sau chỗ cắt không đếm được)' : ''));
    var s = B.size(); if (s) { ctx.meta.hopBao = s; ctx.add('info', '3mf-hopbao', 'Hộp bao đỉnh: ' + s.join(' × ') + ' mm (chưa tính phép biến đổi đặt vật)'); }
    ctx.m3 = { res: res, root: rootName, tris: tris, cut: cut, lost: lost };
  },
  repair: function (b, ctx, out) {
    var z = ctx.zip, m = ctx.m3; if (!z || !m || !m.root || !m.res[m.root] || !m.tris) return;
    var items = [], have = {}, droppedE = 0;
    z.entries.forEach(function (e) {
      var r = m.res[e.name];
      if (r) { var d = r.changed ? U.utf8(r.text) : e.data; have[e.name] = 1; items.push({ name: e.name, method: 0, raw: d, usize: d.length, crc: U.crc32(d), time: e.time, date: e.date }); return; }
      if (e.status === 'ok' || e.status === 'la') { have[e.name] = 1; items.push({ name: e.name, method: e.method, raw: e.raw, usize: e.usize, crc: e.status === 'la' ? e.hdrCrc : e.crc, time: e.time, date: e.date }); }
      else droppedE++;
    });
    function add(n, s) { var d = U.utf8(s); items.unshift({ name: n, method: 0, raw: d, usize: d.length, crc: U.crc32(d) }); }
    if (!have['_rels/.rels']) add('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/' + m.root + '"/></Relationships>');
    if (!have['[Content_Types].xml']) add('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="png" ContentType="image/png"/></Types>');
    var tin = m.cut ? 50 : 90 * m.tris / (m.tris + m.lost); if (droppedE) tin = Math.min(tin, 80);
    out1(out, ctx, '3mf', KP.zip.writeZip(items), '3MF dựng lại: ' + m.tris + ' tam giác' + (droppedE ? ', bỏ ' + droppedE + ' mục phụ hỏng' : ''), tin);
    say(out, 'Đóng gói lại 3MF từ phần còn đọc được; không tự thêm hình.'); out.partial = m.cut || droppedE > 0 || m.lost > 0;
  }
};

/* ---------- EXR ---------- */
var EXRC = ['không nén', 'RLE', 'ZIPS', 'ZIP', 'PIZ', 'PXR24', 'B44', 'B44A', 'DWAA', 'DWAB'], EXRL = [1, 1, 1, 16, 32, 16, 32, 32, 32, 256];
function exrHeader(b) {
  if (b.length < 8) return null;
  var p = 8, at = {};
  function cstr() { var e = p; while (e < b.length && b[e] && e - p < 256) e++; if (e >= b.length || b[e]) return null; var s = U.str(b, p, e - p); p = e + 1; return s; }
  for (var g = 0; g < 1000; g++) {
    if (p >= b.length) return null;
    if (!b[p]) { p++; return { at: at, end: p, flags: U.u32(b, 4) >>> 8 }; }
    var n = cstr(), t = n === null ? null : cstr(); if (t === null || p + 4 > b.length) return null;
    var sz = U.u32(b, p); p += 4; if (sz > b.length - p) return null;
    at[n] = { o: p, n: sz, t: t }; p += sz;
  }
  return null;
}
KP.formats.exr = {
  analyze: function (b, ctx) {
    var h = exrHeader(b);
    if (!h || !h.at.dataWindow || !h.at.channels || !h.at.compression) { ctx.add('loi', 'exr-hdr', 'Header EXR hỏng/cụt: không đọc được kích thước và kênh', 'Không dựng lại được; tìm bản gốc.'); return; }
    var CAN = { channels: 'chlist', compression: 'compression', dataWindow: 'box2i', displayWindow: 'box2i', lineOrder: 'lineOrder', pixelAspectRatio: 'float', screenWindowCenter: 'v2f', screenWindowWidth: 'float' };
    var hong = b[4] !== 2 || (h.flags & ~0x1E) || Object.keys(CAN).some(function (k) { return !h.at[k] || h.at[k].t !== CAN[k]; }) || Object.keys(h.at).some(function (k) { return !/^[\x20-\x7E]+$/.test(k) || !/^[\x20-\x7E]+$/.test(h.at[k].t); });
    if (!hong) { var cl = h.at.channels; hong = !/^([\x20-\x7E]+\0[\s\S]{16})+\0$/.test(U.str(b, cl.o, cl.n)); }
    if (hong) { ctx.add('loi', 'exr-hdr', 'Header EXR bị đổi byte (thuộc tính bắt buộc sai tên/kiểu/phiên bản)', 'Công cụ không đoán lại header; tìm bản gốc hoặc xuất lại map.'); return; }
    var D = dv(b), dw = h.at.dataWindow.o, x0 = D.getInt32(dw, true), y0 = D.getInt32(dw + 4, true), W = D.getInt32(dw + 8, true) - x0 + 1, H = D.getInt32(dw + 12, true) - y0 + 1, comp = b[h.at.compression.o];
    if (!(W > 0 && H > 0 && W <= 65536 && H <= 65536) || comp > 9) { ctx.add('loi', 'exr-hdr', 'Header EXR ghi kích thước/kiểu nén vô lý (' + W + '×' + H + ', nén ' + comp + ')'); return; }
    var p = h.at.channels.o, end = p + h.at.channels.n, bpp = 0, nch = 0, sampled = false;
    while (p < end && b[p]) { while (p < end && b[p]) p++; p++; var type = U.u32(b, p); bpp += type === 1 ? 2 : 4; if (U.u32(b, p + 8) !== 1 || U.u32(b, p + 12) !== 1) sampled = true; p += 16; nch++; }
    ctx.meta.kichThuoc = [W, H]; ctx.meta.kenh = nch;
    ctx.add('info', 'exr-info', 'EXR ' + W + '×' + H + ', ' + nch + ' kênh, ' + EXRC[comp]);
    if (h.flags & 0x1A || sampled || !bpp) { ctx.add('info', 'exr-kho', 'EXR dạng ô (tiled)/deep/nhiều phần/lấy mẫu thưa: công cụ chỉ chẩn đoán header, chưa kiểm dữ liệu'); ctx.meta.chiDoc = true; return; }
    var lpc = EXRL[comp], nc = Math.ceil(H / lpc), tableEnd = h.end + 8 * nc;
    if (tableEnd > b.length) { ctx.add('loi', 'exr-cut', 'File cụt ngay trong bảng offset: không còn scanline nào'); return; }
    var good = new Array(nc), ngood = 0, scanned = false;
    function raw(i) { return W * bpp * Math.min(lpc, H - i * lpc); }
    function tryAt(o) {
      if (o < tableEnd || o + 8 > b.length) return -1;
      var y = D.getInt32(o, true), sz = D.getInt32(o + 4, true), i = (y - y0) / lpc;
      if (i !== Math.floor(i) || i < 0 || i >= nc || sz <= 0 || sz > raw(i) || o + 8 + sz > b.length) return -1;
      if (comp === 0 && sz !== raw(i)) return -1;
      if ((comp === 2 || comp === 3) && sz < raw(i)) { var r = KP.inflateZlib(b.subarray(o + 8, o + 8 + sz), 0); if (!r.complete || r.out.length !== raw(i)) return -1; }
      return i;
    }
    for (var i = 0; i < nc; i++) { var lo = U.u32(b, h.end + 8 * i), hi = U.u32(b, h.end + 8 * i + 4); if (!hi && lo && tryAt(lo) === i) { good[i] = lo; ngood++; } }
    if (ngood < nc) { /* bảng offset rỗng/hỏng: đi lần lượt từ sau bảng */
      var o = tableEnd; while (o + 8 <= b.length) { var sz = D.getInt32(o + 4, true), k = tryAt(o); if (k >= 0 && !good[k]) { good[k] = o; ngood++; scanned = true; } if (sz <= 0 || o + 8 + sz > b.length) break; o += 8 + sz; }
    }
    var lines = 0; for (var j = 0; j < nc; j++) if (good[j]) lines += Math.min(lpc, H - j * lpc);
    ctx.meta.scanlineCon = lines; ctx.meta.scanline = H;
    if (ngood < nc) ctx.add('loi', 'exr-cut', 'EXR cụt/hỏng: còn ' + lines + '/' + H + ' scanline đọc được', 'Phần mềm render thường từ chối cả ảnh.');
    else if (scanned) ctx.add('loi', 'exr-bang', 'Bảng offset scanline hỏng (dữ liệu vẫn đủ): dựng lại bảng');
    else ctx.add('ok', 'exr-ok', 'Đủ ' + H + ' scanline, bảng offset khớp' + (comp === 2 || comp === 3 ? ', dữ liệu ZIP giải được' : comp ? ' (dữ liệu nén ' + EXRC[comp] + ' chưa giải kiểm)' : ''));
    ctx.exr = { h: h, good: good, ngood: ngood, nc: nc, raw: raw, y0: y0, lpc: lpc, lines: lines, H: H, dirty: ngood < nc || scanned };
  },
  repair: function (b, ctx, out) {
    var x = ctx.exr; if (!x || !x.dirty || !x.ngood) return;
    var total = x.h.end + 8 * x.nc, i; for (i = 0; i < x.nc; i++) total += 8 + (x.good[i] ? U.u32(b, x.good[i] + 4) : x.raw(i));
    if (total > MAXFILL) { say(out, 'Ảnh quá lớn để dựng lại trong bộ nhớ.'); return; }
    var o = new Uint8Array(total), D = dv(o); o.set(b.subarray(0, x.h.end));
    var lo = x.h.at.lineOrder; if (lo) o[lo.o] = 0;
    var p = x.h.end + 8 * x.nc;
    for (i = 0; i < x.nc; i++) {
      U.w32(o, x.h.end + 8 * i, p >>> 0);
      var s = x.good[i];
      if (s) { var n = 8 + U.u32(b, s + 4); o.set(b.subarray(s, s + n), p); p += n; }
      else { D.setInt32(p, x.y0 + i * x.lpc, true); D.setInt32(p + 4, x.raw(i), true); p += 8 + x.raw(i); } /* khối thô toàn 0 = đen */
    }
    var miss = x.H - x.lines;
    out1(out, ctx, 'exr', o, miss ? 'EXR giữ nguyên kích thước; ' + miss + ' scanline mất được lấp ĐEN' : 'EXR dựng lại bảng offset', miss ? 90 * x.lines / x.H : 92);
    say(out, miss ? 'Giữ ' + x.lines + ' scanline đọc được, lấp đen ' + miss + ' scanline (không phải dữ liệu thật).' : 'Dựng lại bảng offset.'); out.partial = miss > 0;
  }
};

/* ---------- HDR Radiance ---------- */
function hdrLine(b, p, W) { /* trả vị trí sau dòng, hoặc -1 */
  if (W >= 8 && W <= 32767 && b[p] === 2 && b[p + 1] === 2 && !(b[p + 2] & 128)) {
    if (((b[p + 2] << 8) | b[p + 3]) !== W) return -1;
    p += 4;
    for (var c = 0; c < 4; c++) for (var x = 0; x < W;) { if (p >= b.length) return -1; var n = b[p++]; if (n > 128) { n -= 128; p++; } else p += n; if (!n || x + n > W || p > b.length) return -1; x += n; }
    return p;
  }
  return p + 4 * W <= b.length ? p + 4 * W : -1;
}
KP.formats.hdr = {
  analyze: function (b, ctx) {
    var head = U.latin1(b.subarray(0, Math.min(b.length, 4096))), m = /\n\r?\n([-+]Y) (\d+) ([-+]X) (\d+)\n/.exec(head);
    if (!m) { ctx.add('loi', 'hdr-hdr', 'Không đọc được dòng kích thước "-Y cao +X rộng": header hỏng/cụt (hoặc hướng quét lạ)'); return; }
    var H = +m[2], W = +m[4], start = m.index + m[0].length;
    if (!(W > 0 && H > 0 && W <= 65536 && H <= 65536)) { ctx.add('loi', 'hdr-hdr', 'Kích thước vô lý ' + W + '×' + H); return; }
    var rle = b[start] === 2 && b[start + 1] === 2 && W >= 8 && W <= 32767, p = start, n = 0;
    while (n < H) { if (rle && !(b[p] === 2 && b[p + 1] === 2)) break; var q = hdrLine(b, p, W); if (q < 0) break; p = q; n++; }
    ctx.meta.kichThuoc = [W, H]; ctx.meta.scanlineCon = n; ctx.meta.scanline = H;
    ctx.add('info', 'hdr-info', 'Radiance HDR ' + W + '×' + H + (rle ? ', RLE' : ', không nén'));
    if (n < H) ctx.add('loi', 'hdr-cut', 'Chỉ đọc trọn ' + n + '/' + H + ' scanline (cụt hoặc hỏng từ dòng ' + (n + 1) + ')', 'Bản sửa cắt ảnh còn ' + W + '×' + n + '. Dùng làm môi trường HDRI 2:1 sẽ bị lệch tỉ lệ.');
    else if (p < b.length) ctx.add('canh-bao', 'hdr-du', (b.length - p) + ' byte dư sau scanline cuối (có thể một scanline bị hỏng mã hóa)');
    else ctx.add('ok', 'hdr-ok', 'Đủ ' + H + ' scanline');
    var lineStart = m.index + m[0].indexOf(m[1]);
    ctx.hdr = { n: n, H: H, W: W, m: m, start: start, end: p, lineStart: lineStart, dirty: n < H || p < b.length };
  },
  repair: function (b, ctx, out) {
    var h = ctx.hdr; if (!h || !h.dirty || !h.n) return;
    var o = U.concat([b.subarray(0, h.lineStart), U.fromLatin1(h.m[1] + ' ' + h.n + ' ' + h.m[3] + ' ' + h.W + '\n'), b.subarray(h.start, h.end)]);
    out1(out, ctx, 'hdr', o, 'HDR cắt còn ' + h.W + '×' + h.n + ' (scanline trọn)', 90 * h.n / h.H);
    say(out, 'Cắt tại scanline trọn cuối cùng, ghi lại chiều cao ' + h.n + ' (gốc ' + h.H + ').'); out.partial = h.n < h.H;
  }
};

/* ---------- TGA ---------- */
function tgaHead(b) {
  if (b.length < 18) return null;
  var t = { idlen: b[0], cm: b[1], type: b[2], cmlen: U.u16(b, 5), cmbits: b[7], w: U.u16(b, 12), h: U.u16(b, 14), depth: b[16], desc: b[17] };
  if ([1, 2, 3, 9, 10, 11].indexOf(t.type) < 0 || t.cm > 1 || [8, 15, 16, 24, 32].indexOf(t.depth) < 0 || !t.w || !t.h) return null;
  if (t.cm && [15, 16, 24, 32].indexOf(t.cmbits) < 0) return null;
  t.bpp = Math.ceil(t.depth / 8); t.start = 18 + t.idlen + (t.cm ? t.cmlen * Math.ceil(t.cmbits / 8) : 0);
  return t;
}
var TGAFOOT = 'TRUEVISION-XFILE.\0';
KP.formats.tga = {
  analyze: function (b, ctx) {
    var t = tgaHead(b); if (!t) { ctx.add('loi', 'tga-hdr', 'Header TGA (18 byte) hỏng'); return; }
    var foot = b.length >= 26 && U.str(b, b.length - 18, 18) === TGAFOOT, end = foot ? b.length - 26 : b.length, total = t.w * t.h, got = 0, rle = t.type > 8, p = t.start, partial = 0;
    ctx.meta.kichThuoc = [t.w, t.h];
    ctx.add('info', 'tga-info', 'TGA ' + t.w + '×' + t.h + ', ' + t.depth + ' bit, ' + (rle ? 'RLE' : 'không nén'));
    if (t.start > end) { ctx.add('loi', 'tga-cut', 'File cụt trước phần điểm ảnh'); return; }
    if (rle) {
      while (got < total && p < end) { var c = b[p], n = (c & 127) + 1, need = c & 128 ? t.bpp : n * t.bpp; if (p + 1 + need > end) { if (!(c & 128)) partial = Math.min(total - got, Math.floor((end - p - 1) / t.bpp)); break; } got += n; p += 1 + need; }
    } else { got = Math.min(total, Math.floor((end - t.start) / t.bpp)); p = t.start + got * t.bpp; }
    var have = Math.min(total, got + partial);
    ctx.meta.diemAnhCon = have; ctx.meta.diemAnh = total;
    if (have < total) ctx.add('loi', 'tga-cut', 'Thiếu dữ liệu: còn ' + have + '/' + total + ' điểm ảnh', 'Bản sửa giữ kích thước, lấp phần thiếu màu đen (TGA thường lưu từ dưới lên nên chỗ đen nằm phía trên).');
    else if (rle && got > total) ctx.add('loi', 'tga-rle', 'Gói RLE cuối vượt quá kích thước ảnh: dữ liệu RLE hỏng');
    else ctx.add('ok', 'tga-ok', 'Đủ điểm ảnh');
    ctx.tga = { t: t, got: got, partial: partial, p: p, total: total, have: have, rle: rle, dirty: have < total || got > total };
  },
  repair: function (b, ctx, out) {
    var x = ctx.tga; if (!x || !x.dirty) return; var t = x.t;
    if (x.have < x.total * 0.05) { say(out, 'Còn dưới 5% điểm ảnh (hoặc header ghi sai kích thước): không dựng ảnh.'); return; }
    var px = new Uint8Array(t.bpp); if (t.depth === 32) px[3] = 255;
    var miss = x.total - x.have, parts = [b.subarray(0, t.start)];
    if (!x.rle) {
      if (t.start + x.total * t.bpp > MAXFILL) return;
      var fill = new Uint8Array(miss * t.bpp); if (t.depth === 32) for (var i = 3; i < fill.length; i += 4) fill[i] = 255;
      parts.push(b.subarray(t.start, t.start + x.have * t.bpp), fill);
    } else {
      /* chỉ giữ gói trọn; gói cuối vượt ảnh thì bỏ rồi lấp */
      var p = t.start, got = 0;
      while (p < x.p) { var c = b[p], n = (c & 127) + 1; if (got + n > x.total) break; got += n; p += 1 + (c & 128 ? t.bpp : n * t.bpp); }
      parts.push(b.subarray(t.start, p));
      if (x.partial && p === x.p) { parts.push(new Uint8Array([x.partial - 1]), b.subarray(p + 1, p + 1 + x.partial * t.bpp)); got += x.partial; }
      var left = x.total - got, pk = [];
      while (left > 0) { var m = Math.min(128, left, t.w - ((x.total - left) % t.w)) /* gói không vượt qua hàng: Pillow và nhiều phần mềm yêu cầu */, pkt = new Uint8Array(1 + t.bpp); pkt[0] = 128 | (m - 1); pkt.set(px, 1); pk.push(pkt); left -= m; }
      parts.push(U.concat(pk));
    }
    var f = new Uint8Array(26); f.set(U.fromLatin1(TGAFOOT), 8); parts.push(f);
    out1(out, ctx, 'tga', U.concat(parts), 'TGA đủ kích thước ' + t.w + '×' + t.h + (miss ? ', ' + miss + ' điểm ảnh mất được lấp ĐEN' : ''), 90 * x.have / x.total);
    say(out, 'Giữ ' + x.have + '/' + x.total + ' điểm ảnh, lấp phần thiếu màu đen.'); out.partial = true;
  }
};

/* ---------- DDS ---------- */
var DXGI = [[2, 2, 128], [10, 10, 64], [24, 24, 32], [26, 32, 32], [41, 41, 32], [87, 88, 32], [91, 93, 32], [34, 38, 32], [49, 59, 16], [61, 65, 8], [85, 86, 16]];
function ddsInfo(b) {
  if (b.length < 128 || U.str(b, 0, 4) !== 'DDS ' || U.u32(b, 4) !== 124) return null;
  var d = { h: U.u32(b, 12), w: U.u32(b, 16), mips: Math.max(1, U.u32(b, 28)), faces: 1, hdr: 128, block: 0, bits: 0, fmt: '' };
  var pf = U.u32(b, 80), cc = U.str(b, 84, 4), ccn = U.u32(b, 84), caps2 = U.u32(b, 112);
  if (caps2 & 0x200) { d.faces = 0; for (var i = 10; i < 16; i++) if (caps2 & (1 << i)) d.faces++; d.faces = d.faces || 6; d.cube = true; }
  d.volume = !!(caps2 & 0x200000);
  if (pf & 4) {
    d.fmt = cc;
    if (cc === 'DX10') {
      if (b.length < 148) return null; d.hdr = 148; var f = U.u32(b, 128); d.fmt = 'DXGI ' + f; var arr = Math.max(1, U.u32(b, 140)); d.faces = arr * (U.u32(b, 136) & 4 ? 6 : 1); if (U.u32(b, 132) === 4) d.volume = true;
      if ((f >= 70 && f <= 72) || (f >= 79 && f <= 81)) d.block = 8; else if ((f >= 73 && f <= 78) || (f >= 82 && f <= 84) || (f >= 94 && f <= 99)) d.block = 16; else DXGI.forEach(function (r) { if (f >= r[0] && f <= r[1]) d.bits = r[2]; });
    } else if (/^(DXT1|ATI1|BC4U|BC4S)$/.test(cc)) d.block = 8; else if (/^(DXT[2-5]|ATI2|BC5U|BC5S)$/.test(cc)) d.block = 16; else d.bits = { 36: 64, 110: 64, 111: 16, 112: 32, 113: 64, 114: 32, 115: 64, 116: 128 }[ccn] || 0;
  } else { d.bits = U.u32(b, 88); d.fmt = d.bits + ' bit'; }
  return d;
}
function mipSize(d, i) { var w = Math.max(1, Math.floor(d.w / Math.pow(2, i))), h = Math.max(1, Math.floor(d.h / Math.pow(2, i))); return d.block ? Math.ceil(w / 4) * Math.ceil(h / 4) * d.block : Math.ceil(w * d.bits / 8) * h; }
KP.formats.dds = {
  analyze: function (b, ctx) {
    var d = ddsInfo(b); if (!d) { ctx.add('loi', 'dds-hdr', 'Header DDS hỏng/cụt'); return; }
    if (!(d.w > 0 && d.h > 0 && d.w <= 65536 && d.h <= 65536) || d.mips > 17 || d.faces > 2048) { ctx.add('loi', 'dds-hdr', 'Header DDS ghi giá trị vô lý (' + d.w + '×' + d.h + ', ' + d.mips + ' mip)'); return; }
    ctx.meta.kichThuoc = [d.w, d.h];
    ctx.add('info', 'dds-info', 'DDS ' + d.w + '×' + d.h + ', ' + d.fmt + ', ' + d.mips + ' mip' + (d.faces > 1 ? ', ' + d.faces + ' mặt/lát' : ''));
    if (d.volume || (!d.block && !d.bits)) { ctx.add('info', 'dds-kho', 'DDS dạng khối (volume) hoặc định dạng điểm ảnh lạ: chỉ đọc header'); ctx.meta.chiDoc = true; return; }
    var face = 0, i; for (i = 0; i < d.mips; i++) face += mipSize(d, i);
    var total = face * d.faces, have = b.length - d.hdr;
    ctx.meta.mip = d.mips;
    if (have >= total) { if (have > total) ctx.add('canh-bao', 'dds-du', (have - total) + ' byte dư sau mip cuối'); else ctx.add('ok', 'dds-ok', 'Đủ dữ liệu cho mọi mip'); return; }
    var k = 0, used = 0; while (k < d.mips && used + mipSize(d, k) <= have) used += mipSize(d, k++);
    ctx.add('loi', 'dds-cut', 'DDS cụt: cần ' + U.fmtSize(total) + ' dữ liệu, còn ' + U.fmtSize(have) + (d.faces === 1 ? '; còn ' + k + '/' + d.mips + ' mip trọn' : ''));
    ctx.meta.mipCon = d.faces === 1 ? k : null;
    ctx.dds = { d: d, k: k, used: used, total: total, have: have };
  },
  repair: function (b, ctx, out) {
    var x = ctx.dds; if (!x) return; var d = x.d;
    if (d.faces === 1 && x.k >= 1) {
      var o = U.copy(b.subarray(0, d.hdr + x.used)); U.w32(o, 28, x.k);
      out1(out, ctx, 'dds', o, 'DDS giữ ' + x.k + '/' + d.mips + ' mip trọn (mip lớn nhất còn nguyên)', 85);
      say(out, 'Cắt phần mip dở, ghi lại số mip = ' + x.k + '.'); out.partial = true;
    } else {
      if (x.have < x.total * 0.05 || d.hdr + x.total > MAXFILL) { say(out, 'Còn quá ít dữ liệu: không dựng ảnh.'); return; }
      var f = new Uint8Array(d.hdr + x.total); f.set(b);
      out1(out, ctx, 'dds', f, 'DDS đủ kích thước; phần mất lấp số 0 (đen/trong suốt)', 85 * x.have / x.total);
      say(out, 'Không còn mip nào trọn (hoặc ảnh nhiều mặt): lấp phần thiếu bằng số 0.'); out.partial = true;
    }
  }
};
KP.tgaHead = tgaHead;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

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

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Office đời 97–2003 (.doc/.xls/.ppt): trích CHỮ, bảng tính (CSV) và ảnh nhúng. KHÔNG ghi lại .doc/.xls/.ppt.
   Đặc tả: [MS-CFB], [MS-DOC] (FIB, CLX/PlcPcd), [MS-XLS] (BIFF8), [MS-PPT] (TextCharsAtom…), [MS-ODRAW] (blip).
   Bảng VNI/TCVN3: đối chiếu với https://github.com/BambooEngine/bamboo-core/blob/master/charset_def.go
   (phần chữ thường TCVN3 đối chiếu thêm với iconv TCVN5712-1).
   shortcut: không giữ định dạng, công thức, biểu đồ; chữ hoa TCVN3 kiểu font ".VnTimeH" không phân biệt được (ra chữ thường). */

/* ===== Bảng mã ===== */
var C1 = '\u20AC\x81\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\x8D\u017D\x8F\x90\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\x9D\u017E\u0178';
function cp1252(b) { var s = U.latin1(b); return s.replace(/[\x80-\x9F]/g, function (c) { return C1[c.charCodeAt(0) - 128]; }); }

var VNI = {}, TCVN = {};
(function () {
  function add(uni, codes) { codes = codes.split(' '); for (var i = 0; i < codes.length; i++) { var u = uni[i], c = codes[i]; VNI[c] = u; VNI[c.toUpperCase()] = u.toUpperCase(); if (c.length === 2) VNI[c[0].toUpperCase() + c[1]] = u.toUpperCase(); } }
  var TONE = 'ù ø û õ ï'.split(' '), HAT = 'á à å ã ä'.split(' '), BR = 'é è ú ü ë'.split(' ');
  function fam(base, mark) { return mark.map(function (m) { return base + m; }).join(' '); }
  add('áàảãạ', fam('a', TONE)); add('éèẻẽẹ', fam('e', TONE)); add('óòỏõọ', fam('o', TONE)); add('úùủũụ', fam('u', TONE));
  add('ýỳỷỹ', fam('y', TONE.slice(0, 4)));
  add('âấầẩẫậ', 'aâ ' + fam('a', HAT)); add('ăắằẳẵặ', 'aê ' + fam('a', BR));
  add('êếềểễệ', 'eâ ' + fam('e', HAT)); add('ôốồổỗộ', 'oâ ' + fam('o', HAT));
  add('ơớờởỡợ', 'ô ' + fam('ô', TONE)); add('ưứừửữự', 'ö ' + fam('ö', TONE));
  add('íìỉĩịỵđ', 'í ì æ ó ò î ñ');
  var T = 'àảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵĂÂÊÔƠƯĐăâêôơưđ';
  var codes = [0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBB, 0xBC, 0xBD, 0xBE, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xCB, 0xCC, 0xCE, 0xCF, 0xD0, 0xD1, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xDC, 0xDD, 0xDE, 0xDF, 0xE1, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xEB, 0xEC, 0xED, 0xEE, 0xEF, 0xF1, 0xF2, 0xF3, 0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFB, 0xFC, 0xFD, 0xFE, 0xA1, 0xA2, 0xA3, 0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xAB, 0xAC, 0xAD, 0xAE];
  codes.forEach(function (c, i) { TCVN[String.fromCharCode(c)] = T[i]; });
})();

/* Chữ Việt chỉ có trong Unicode (ă đ ĩ ũ ơ ư và khối 1EA0–1EF9): có thì KHÔNG được chuyển mã */
var UNI = /[\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01A0\u01A1\u01AF\u01B0\u1EA0-\u1EF9]/;
/* Cặp đặc trưng của VNI: nguyên âm + dấu rời, gần như không có trong chữ Latin thường */
var VNIMANH = /[aA][ùøûïâêáàåãäéèúüë]|[eE][ùøûïâáàåãä]|[oO][ùøûïâáàåã]|[uUyY][øûï]|[ôÔöÖ][ùøûõï]|[aAeEoOuU][ÙØÛÏÂÊÁÀÅÃÄÉÈÚÜË](?![a-z])/g;
/* TCVN3: ký hiệu đứng sau phụ âm trong một từ (Latin thường không viết vậy) */
var TCMANH = /[bcdfghklmnpqrstvxBCDFGHKLMNPQRSTVX®§][\xA8-\xAC\xAD\xAE\xB5-\xB9\xBB-\xBE]/g;
function diem(t) {
  if (UNI.test(t)) return { uni: true, vni: 0, tc: 0, na: 0 };
  return { vni: (t.match(VNIMANH) || []).length, tc: (t.match(TCMANH) || []).length, na: (t.match(/[\x80-\uFFFF]/g) || []).length };
}
/* Chỉ kết luận khi chắc: đủ số dấu hiệu VÀ dấu hiệu chiếm phần đáng kể trong số ký tự ngoài ASCII */
function doanMa(texts) {
  var v = 0, t = 0, na = 0, uni = 0;
  texts.forEach(function (s) { var d = diem(s); if (d.uni) { uni += s.length; return; } v += d.vni; t += d.tc; na += d.na; });
  if (v >= 3 && v > t * 2 && v >= na * 0.3) return 'vni';
  if (t >= 3 && t > v * 2 && t >= na * 0.3) return 'tcvn3';
  return null;
}
function chuyen(s, ma) {
  if (ma === 'tcvn3') return s.replace(/[\xA1-\xFE]/g, function (c) { return TCVN[c] || c; });
  if (ma !== 'vni') return s;
  var o = '';
  for (var i = 0; i < s.length; i++) { var p = s.substr(i, 2); if (p.length === 2 && VNI[p]) { o += VNI[p]; i++; } else o += VNI[s[i]] || s[i]; }
  return o;
}
/* Chuyển từng dòng: dòng đã là Unicode giữ nguyên; dòng có dấu hiệu riêng thì theo dấu hiệu đó (tài liệu lẫn 2 bảng mã) */
function chuyenVanBan(text, chung) {
  return text.split('\n').map(function (d) {
    var k = diem(d); if (k.uni) return d;
    var ma = k.vni >= 2 && !k.tc ? 'vni' : k.tc >= 2 && !k.vni ? 'tcvn3' : chung;
    return chuyen(d, ma);
  }).join('\n');
}

/* ===== Đọc luồng OLE chịu hỏng ===== */
function moOle(b) {
  var cf = null; try { cf = KP.cfbOpen(b); } catch (e) { /* header hỏng nặng: dò thô */ }
  var ss = cf ? cf.ss : 512, ents = cf ? cf.entries.filter(function (e) { return e.type === 2; }) : [];
  var sot = false;
  if (!cf || !cf.root || !ents.length) { // mất thư mục: dò mục 128 byte còn sót
    for (var o = 512; o + 128 <= b.length && ents.length < 300; o += 128) {
      var nl = U.u16(b, o + 64); if (b[o + 66] !== 2 || nl < 4 || nl > 64 || (nl & 1) || U.u16(b, o + nl - 2)) continue;
      var n = U.utf16le(b, o, nl - 2); if (!/^[\x01-\x7E]+$/.test(n)) continue;
      ents.push({ name: n, type: 2, start: U.u32(b, o + 116), size: U.u32(b, o + 120) }); sot = true;
    }
  }
  return {
    cf: cf, sot: sot, names: ents.map(function (e) { return e.name; }),
    get: function (name) {
      var e = ents.filter(function (x) { return x.name === name; })[0]; if (!e || !e.size) return null;
      var d = null; if (cf && !sot) { try { d = cf.read(e); } catch (x) { d = null; } }
      var cut = !d || !!d.cut || d.length < e.size;
      if (cut && e.size >= 4096 && e.start < 0x1000000) { // chuỗi FAT đứt: giả định luồng nằm liền nhau
        var at = (e.start + 1) * ss, lt = at < b.length ? b.subarray(at, Math.min(b.length, at + e.size)) : null;
        if (lt && (!d || lt.length > d.length)) return { b: lt, size: e.size, cut: lt.length < e.size, doan: true };
      }
      return d && d.length ? { b: d, size: e.size, cut: cut } : null;
    }
  };
}
/* Tìm đầu luồng ở ranh sector khi không còn thư mục */
function doDau(b, test) { for (var o = 512; o + 512 <= b.length; o += 512) if (test(o)) return o; return -1; }
function toanSo0(d, min) { var n = 0; for (var i = 0; i < d.length; i++) { if (d[i]) n = 0; else if (++n >= min) return true; } return false; }

/* ===== Quét chữ thô ===== */
function chuUni(c) { return c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127) || (c >= 0xA0 && c <= 0x1B0) || (c >= 0x1EA0 && c <= 0x1EF9) || (c >= 0x2010 && c <= 0x2026) || c === 0x20AC; }
function raDoan(s, out, min) {
  s = s.replace(/[\x07]/g, '\t').replace(/\r|\x0B|\x0C/g, '\n');
  if (s.trim().length < min) return;
  var chu = (s.match(/[A-Za-z\u00C0-\u024F\u1EA0-\u1EF9 0-9.,:;()\n\t-]/g) || []).length;
  if (chu < s.length * 0.7 || (s.length >= 16 && !/[ \n\t]/.test(s)) || /(.)\1{7,}/.test(s.replace(/[ \t\n.\-_=]/g, ''))) return;
  out.push(s.replace(/\n{3,}/g, '\n\n').trim());
}
function quetTho(d) {
  var out = [], i = 0, dau = new Uint8Array(d.length);
  [0, 1].forEach(function (off) { // UTF-16LE
    var s = '', tu = 0;
    function xong(k) { if (s.length >= 4 && /[A-Za-z\u00C0-\u1EF9]{2}/.test(s)) { var truoc = out.length; raDoan(s, out, 4); if (out.length > truoc) for (var j = tu; j < k; j++) dau[j] = 1; } s = ''; }
    for (i = off; i + 1 < d.length; i += 2) { var c = d[i] | (d[i + 1] << 8); if (!dau[i] && chuUni(c)) { if (!s) tu = i; s += String.fromCharCode(c); } else xong(i); }
    xong(d.length);
  });
  var st = -1; // 8 bit (cp1252/VNI/TCVN3)
  for (i = 0; i <= d.length; i++) {
    var c = d[i], ok = i < d.length && !dau[i] && (c === 9 || c === 13 || c === 7 || c === 11 || (c >= 32 && c !== 127));
    if (ok) { if (st < 0) st = i; } else if (st >= 0) {
      if (i - st >= 6) { var t = cp1252(d.subarray(st, i)); if ((t.match(/[\x80-\uFFFF]/g) || []).length <= t.length * 0.45 && /[A-Za-z]{2}/.test(t) && (t.length >= 12 || / /.test(t))) raDoan(t, out, 6); }
      st = -1;
    }
  }
  return out;
}

/* ===== Word ===== */
function sachDoc(s) {
  var o = '', sau = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c === 0x13) sau.push(1); else if (c === 0x14) { if (sau.length) sau[sau.length - 1] = 0; } else if (c === 0x15) sau.pop();
    else if (sau.indexOf(1) >= 0) continue; // mã lệnh trường (HYPERLINK, PAGE…)
    else if (c === 13 || c === 11 || c === 12 || c === 14) o += '\n'; else if (c === 7) o += '\t'; else if (c === 0x1E) o += '-'; else if (c === 0x1F) o += '\xAD';
    else if (c >= 32 || c === 9 || c === 10) o += s[i];
  }
  return o;
}
function docTu(b, w, ole) {
  var d = w.b, flags = U.u16(d, 10), ident = U.u16(d, 0);
  if (flags & 0x100) return { matKhau: true };
  var ccp = U.u32(d, 0x4C), res;
  if (ident === 0xA5EC && d.length > 0x1AA) {
    var tb = ole.get((flags & 0x200) ? '1Table' : '0Table');
    var fc = U.u32(d, 0x1A2), lcb = U.u32(d, 0x1A6);
    if (tb && lcb && fc + lcb <= tb.b.length) {
      var t = tb.b.subarray(fc, fc + lcb), p = 0;
      while (p + 3 <= t.length && t[p] === 1) p += 3 + U.u16(t, p + 1);
      if (t[p] === 2) {
        var len = U.u32(t, p + 1), n = Math.floor((len - 4) / 12), base = p + 5, txt = '', can = 0, mat = 0;
        if (n > 0 && base + len <= t.length) {
          for (var i = 0; i < n; i++) {
            var cn = U.u32(t, base + 4 * (i + 1)) - U.u32(t, base + 4 * i), f = U.u32(t, base + 4 * (n + 1) + 8 * i + 2);
            if (cn <= 0 || cn > 5e7) continue;
            var nen = !!(f & 0x40000000), at = nen ? (f & 0x3FFFFFFF) >>> 1 : f & 0x3FFFFFFF, by = nen ? cn : cn * 2;
            var seg = d.subarray(Math.min(at, d.length), Math.min(at + by, d.length));
            can += by; mat += by - seg.length;
            if (toanSo0(seg, 64)) mat += Math.min(seg.length, (U.latin1(seg).match(/\0{64,}/g) || []).join('').length);
            txt += nen ? cp1252(seg) : U.utf16le(seg, 0, seg.length);
          }
          res = { chinh: txt.slice(0, ccp || txt.length), phu: ccp ? txt.slice(ccp) : '', du: can ? 1 - mat / can : 0, cach: 'bảng mảnh (piece table)' };
        }
      }
    }
  }
  if (!res && (ident === 0xA5EC || ident === 0xA5DC || ident === 0xA5DB) && ccp > 0 && ccp < 5e7) { // không có bảng mảnh: đọc liền từ fcMin
    var min = U.u32(d, 0x18); if (min >= 68 && min < d.length) {
      var z = 0, k; for (k = min + 1; k < Math.min(d.length, min + 400); k += 2) if (d[k] === 0 || d[k] === 1 || d[k] === 0x1E || d[k] === 0x20) z++;
      var u16 = ident === 0xA5EC && z > Math.min(d.length - min, 400) * 0.35, need = u16 ? ccp * 2 : ccp, sg = d.subarray(min, Math.min(d.length, min + need));
      res = { chinh: u16 ? U.utf16le(sg, 0, sg.length) : cp1252(sg), phu: '', du: sg.length / need * (toanSo0(sg, 64) ? 0.6 : 1), cach: 'đầu FIB, không còn bảng mảnh (thứ tự đoạn đã sửa nhiều lần có thể lệch)', yeu: true };
    }
  }
  return res;
}
function xuLyDoc(b, ole) {
  var w = ole.get('WordDocument');
  if (!w) { var at = doDau(b, function (o) { var id = U.u16(b, o); return (id === 0xA5EC || id === 0xA5DC) && U.u16(b, o + 2) >= 0x60 && U.u16(b, o + 2) < 0x140; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var r = w && w.b.length > 0x50 ? docTu(b, w, ole) : null;
  if (r && r.matKhau) return { matKhau: true };
  if (r) {
    var c = sachDoc(r.chinh), ph = sachDoc(r.phu).trim();
    if (c.trim()) return { text: c + (ph ? '\n\n--- Chú thích, đầu trang, chân trang ---\n' + ph : ''), du: r.du, cach: r.cach, tin: Math.round((r.yeu ? 65 : 88) * r.du) };
  }
  var tho = quetTho(w ? w.b : b.subarray(Math.min(512, b.length)));
  return tho.length ? { text: tho.join('\n'), cach: 'quét thô (FIB hỏng): lẫn rác, thiếu hoặc lệch thứ tự', tin: 35, tho: true } : null;
}

/* ===== Excel (BIFF5/BIFF8) ===== */
function records(d) {
  var o = 0, out = [], dong = 0, hong = 0;
  function oDung(p) { if (p + 4 > d.length) return false; var id = U.u16(d, p), l = U.u16(d, p + 2); return ((id === 0xFD && l === 10) || (id === 0x203 && l === 14) || (id === 0x27E && l === 10) || (id === 0x201 && l === 6)) && U.u16(d, p + 6) < 256; }
  while (o + 4 <= d.length) {
    var id = U.u16(d, o), l = U.u16(d, o + 2);
    if (id === 0 || l > 8224 || id > 0x1100 && id < 0x2000) { // mất đồng bộ: tìm 2 bản ghi ô liên tiếp hoặc BOF
      var p = o + 1; while (p + 4 <= d.length && !(oDung(p) && oDung(p + 4 + U.u16(d, p + 2))) && !(U.u16(d, p) === 0x809 && U.u16(d, p + 2) === 16)) p++;
      if (p + 4 > d.length) break; o = p; hong++; continue;
    }
    if (o + 4 + l > d.length) { dong = 1; }
    out.push({ id: id, o: o, d: d.subarray(o + 4, Math.min(d.length, o + 4 + l)) }); o += 4 + l;
  }
  return { list: out, cut: !!dong, hong: hong };
}
/* chuỗi BIFF8 có thể vắt qua CONTINUE: mỗi đoạn mới bắt đầu bằng 1 byte cờ rộng/hẹp */
function chuoiSeg(segs, st, cch) {
  var flags = u8(); var rich = flags & 8 ? u16() : 0, ext = flags & 4 ? u16() + u16() * 65536 : 0, wide = flags & 1, s = '';
  function het() { return st.i >= segs.length; }
  function sang() { while (!het() && st.p >= segs[st.i].length) { st.i++; st.p = 0; } }
  function u8() { while (st.i < segs.length && st.p >= segs[st.i].length) { st.i++; st.p = 0; } return st.i < segs.length ? segs[st.i][st.p++] : 0; }
  function u16() { var a = u8(); return a | (u8() << 8); }
  for (var k = 0; k < cch; k++) {
    if (st.p >= segs[st.i < segs.length ? st.i : 0].length) { sang(); if (het()) return null; wide = segs[st.i][st.p++] & 1; }
    if (het()) return null;
    s += String.fromCharCode(wide ? u16() : u8());
  }
  var skip = rich * 4 + ext; while (skip > 0 && !het()) { var an = Math.min(skip, segs[st.i].length - st.p); st.p += an; skip -= an; if (skip) sang(); }
  return s;
}
function chuoiNgan(d, p, cch, biff8) { return biff8 ? chuoiSeg([d.subarray(p)], { i: 0, p: 0 }, cch) || '' : cp1252(d.subarray(p, p + cch)); }
function f64(d, p) { return new DataView(d.buffer, d.byteOffset + p, 8).getFloat64(0, true); }
function rk(v) { var n; if (v & 2) n = v >> 2; else { var a = new DataView(new ArrayBuffer(8)); a.setUint32(4, (v & 0xFFFFFFFC) >>> 0, true); n = a.getFloat64(0, true); } return v & 1 ? n / 100 : n; }
function soThanhChu(n) { return String(parseFloat(n.toPrecision(15))); }
function ngay(n, m1904) {
  var ms = Math.round(((m1904 ? n + 1462 : n) - 25569) * 86400000), s = new Date(ms).toISOString();
  return n < 1 ? s.slice(11, 19) : n % 1 ? s.slice(0, 19).replace('T', ' ') : s.slice(0, 10);
}
var LOI = { 0: '#NULL!', 7: '#DIV/0!', 15: '#VALUE!', 23: '#REF!', 29: '#NAME?', 36: '#NUM!', 42: '#N/A' };
function docXls(d) {
  var rc = records(d), L = rc.list, sst = [], sstN = 0, ten = [], xf = [], fmt = {}, m1904 = false, biff8 = true, sheets = [], cur = null, cho = null, mat = 0, i, sau = 0;
  if (!L.some(function (z) { return z.id === 0xFC; })) { // bản ghi trước đó hỏng làm lạc nhịp: dò riêng bảng chữ SST
    for (var q = 0; q + 12 <= d.length; q++) {
      if (d[q] !== 0xFC || d[q + 1] || U.u16(d, q + 2) <= 8 || U.u16(d, q + 2) > 8224) continue;
      var tg = U.u32(d, q + 4), rieng = U.u32(d, q + 8); if (!rieng || rieng > tg || tg > 1e6 || d[q + 14] > 1) continue;
      var khoi = [], them = records(d.subarray(q)).list;
      for (var t = 0; t < them.length && (t === 0 || them[t].id === 0x3C || them[t].id === 0xFF); t++) { them[t].o += q; khoi.push(them[t]); }
      L = khoi.concat(L); break;
    }
  }
  for (i = 0; i < L.length; i++) {
    var r = L[i], x = r.d, id = r.id;
    if (id === 0x2F) return { matKhau: true };
    if (id === 0x809 && x.length >= 4) {
      var loai = U.u16(x, 2); if (U.u16(x, 0) === 0x500) biff8 = false;
      if (loai === 0x10) { var bs = ten.filter(function (t) { return t.o === r.o; })[0]; cur = { ten: bs ? bs.ten : (ten[sheets.length] ? ten[sheets.length].ten : 'Sheet' + (sheets.length + 1)), o: {}, n: 0 }; sheets.push(cur); }
      else if (cur && loai !== 5) sau++; // biểu đồ nhúng nằm trong sheet
      continue;
    }
    if (id === 0x0A) { if (sau) sau--; else cur = null; continue; }
    if (id === 0x22 && x.length >= 2) m1904 = U.u16(x, 0) === 1;
    else if (id === 0x85 && x.length > 7) ten.push({ o: U.u32(x, 0), ten: chuoiNgan(x, 7, x[6], biff8) });
    else if (id === 0x41E && x.length > 3) fmt[U.u16(x, 0)] = biff8 ? chuoiNgan(x, 4, U.u16(x, 2), true) : chuoiNgan(x, 3, x[2], false);
    else if (id === 0xE0 && x.length >= 4) xf.push(U.u16(x, 2));
    else if (id === 0xFC && x.length >= 8) {
      var segs = [x.subarray(8)], goc = [r.o + 12]; while (i + 1 < L.length && L[i + 1].id === 0x3C) { segs.push(L[++i].d); goc.push(L[i].o + 4); }
      // EXTSST ghi vị trí của mỗi chuỗi thứ (k × dsst): dùng để bắt lại nhịp mà KHÔNG lệch chỉ số
      var ex = L.filter(function (z) { return z.id === 0xFF && z.d.length >= 10; })[0], dsst = ex ? U.u16(ex.d, 0) : 0;
      var moc = function (k) { if (!dsst || 2 + (k / dsst) * 8 + 4 > ex.d.length) return null; var ib = U.u32(ex.d, 2 + (k / dsst) * 8); for (var q = 0; q < segs.length; q++) if (ib >= goc[q] && ib < goc[q] + segs[q].length) return { i: q, p: ib - goc[q] }; return null; };
      sstN = U.u32(x, 4); var st = { i: 0, p: 0 };
      for (var k = 0; k < sstN && k < 2e6; k++) {
        if (dsst && k && k % dsst === 0) st = moc(k) || st;
        while (st.i < segs.length && st.p >= segs[st.i].length) { st.i++; st.p = 0; }
        var str = null;
        if (st.i < segs.length) {
          var a = segs[st.i][st.p++]; if (st.p >= segs[st.i].length) { st.i++; st.p = 0; }
          if (st.i < segs.length) { var bb = segs[st.i][st.p++], cch = a | (bb << 8), co = st.p < segs[st.i].length ? segs[st.i][st.p] : 0; if (!(co & 0xF2) && cch <= 32767) str = chuoiSeg(segs, st, cch); }
        }
        if (str === null || /[\x00-\x08]{2}/.test(str)) { // chuỗi hỏng: bỏ đến mốc kế tiếp, không đoán
          if (!dsst) break;
          var toi = k - k % dsst + dsst, m = toi < sstN ? moc(toi) : null; if (!m) break;
          while (k < toi) sst[k++] = '#MAT-CHU'; k--; st = m; mat++; continue;
        }
        sst[k] = str;
      }
    } else {
      var v = null, so = null, row, col;
      if (x.length >= 6) { row = U.u16(x, 0); col = U.u16(x, 2); }
      if (id === 0xFD && x.length >= 10) { var ix = U.u32(x, 6); v = sst[ix]; if (v === undefined) { v = '#MAT-CHU'; mat++; } }
      else if (id === 0x203 && x.length >= 14) so = f64(x, 6);
      else if (id === 0x27E && x.length >= 10) so = rk(U.u32(x, 6));
      else if (id === 0xBD && x.length >= 12) { for (var c2 = 0; 4 + 6 * c2 + 6 <= x.length - 2; c2++) dat(row, col + c2, so2(rk(U.u32(x, 6 + 6 * c2)), U.u16(x, 4 + 6 * c2))); continue; }
      else if ((id === 0x204 || id === 0xD6) && x.length >= 8) v = chuoiNgan(x, 8, U.u16(x, 6), biff8);
      else if (id === 0x205 && x.length >= 8) v = x[7] ? (LOI[x[6]] || '#LOI') : (x[6] ? 'TRUE' : 'FALSE');
      else if (id === 0x006 && x.length >= 14) {
        if (x[12] === 0xFF && x[13] === 0xFF) { if (x[6] === 0) cho = [row, col]; else if (x[6] === 1) v = x[8] ? 'TRUE' : 'FALSE'; else if (x[6] === 2) v = LOI[x[8]] || '#LOI'; } else so = f64(x, 6);
      } else if (id === 0x207 && cho && x.length >= 3) { row = cho[0]; col = cho[1]; cho = null; v = biff8 ? chuoiNgan(x, 2, U.u16(x, 0), true) : chuoiNgan(x, 2, U.u16(x, 0), false); }
      else continue;
      if (so !== null) v = so2(so, U.u16(x, 4));
      if (v !== null && v !== undefined && col < 256) dat(row, col, v);
    }
  }
  function so2(n, ixf) {
    if (!isFinite(n)) return '#LOI';
    var f = xf[ixf], code = fmt[f], laNgay = (f >= 14 && f <= 22) || (f >= 45 && f <= 47) || (code && /[dmyhs]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) && !/[#0?]/.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')));
    return laNgay && n >= 0 && n < 2958466 ? ngay(n, m1904) : soThanhChu(n);
  }
  function dat(row, col, v) {
    if (!cur) { cur = { ten: 'Sheet' + (sheets.length + 1), o: {}, n: 0 }; sheets.push(cur); }
    (cur.o[row] = cur.o[row] || [])[col] = v; cur.n++;
  }
  return { sheets: sheets, sst: sst, sstN: sstN, cut: rc.cut, hong: rc.hong, mat: mat, biff8: biff8, ketThuc: L.length && L[L.length - 1].id === 0x0A, soSheet: ten.length };
}
function csv(sh, conv) {
  var rows = Object.keys(sh.o).map(Number).sort(function (a, b) { return a - b; }), out = [], prev = -1, maxC = 0;
  rows.forEach(function (r) { maxC = Math.max(maxC, sh.o[r].length); });
  rows.forEach(function (r) {
    while (++prev < r && out.length < 70000) out.push(new Array(maxC).join(','));
    var line = []; for (var c = 0; c < maxC; c++) { var v = sh.o[r][c]; v = v === undefined ? '' : conv(String(v)); line.push(/[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v); }
    out.push(line.join(',')); prev = r;
  });
  return '\uFEFF' + out.join('\r\n') + '\r\n';
}
function xuLyXls(b, ole) {
  var w = ole.get('Workbook') || ole.get('Book');
  if (!w) { var at = doDau(b, function (o) { return U.u16(b, o) === 0x809 && (U.u16(b, o + 2) === 16 || U.u16(b, o + 2) === 8) && U.u16(b, o + 6) === 5; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var r = w ? docXls(w.b) : null;
  if (r && r.matKhau) return r;
  if (r && (r.sheets.some(function (s) { return s.n; }) || r.sst.length)) {
    var tin = 88;
    if (w.cut || r.cut || !r.ketThuc) tin = 55;
    if (r.hong) tin = Math.min(tin, 45);
    if (r.mat) tin = Math.min(tin, 40);
    r.tin = tin; r.thieu = w.cut || r.cut || r.hong || r.mat || !r.ketThuc; return r;
  }
  var tho = quetTho(w ? w.b : b.subarray(Math.min(512, b.length)));
  return tho.length ? { sheets: [], sst: tho, tin: 30, thieu: true, tho: true } : null;
}

/* ===== PowerPoint ===== */
function pptText(rec, d) {
  var x = d.subarray(rec.o + 8, rec.o + 8 + rec.l);
  var s = rec.t === 0xFA0 ? U.utf16le(x, 0, x.length) : U.latin1(x); // TextBytesAtom = byte thấp của UTF-16
  return s.replace(/[\r\x0B]/g, '\n').replace(/[\x00-\x08\x0E-\x1F]/g, '').trim();
}
function pptRec(d, o) { return o + 8 <= d.length ? { o: o, ver: d[o] & 15, inst: U.u16(d, o) >> 4, t: U.u16(d, o + 2), l: U.u32(d, o + 4) } : null; }
function pptDi(d, from, to, fn, sau) {
  var o = from;
  while (o + 8 <= to) {
    var r = pptRec(d, o); if (!r) return;
    var end = Math.min(to, o + 8 + r.l);
    if (fn(r) !== false && r.ver === 15 && (sau || 0) < 24) pptDi(d, o + 8, end, fn, (sau || 0) + 1);
    o += 8 + r.l;
  }
}
function xuLyPpt(b, ole) {
  var w = ole.get('PowerPoint Document');
  if (!w) { var at = doDau(b, function (o) { return U.u16(b, o) === 0x000F && U.u16(b, o + 2) === 0x3E8; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var d = w ? w.b : b.subarray(Math.min(512, b.length));
  var offs = {}, slwt = [], conts = [], notes = [], masters = [];
  pptDi(d, 0, d.length, function (r) {
    var than = r.o + 8, end = Math.min(d.length, than + r.l);
    if (r.t === 0x1772) { for (var p = than; p + 4 <= end;) { var v = U.u32(d, p), id = v & 0xFFFFF, n = v >>> 20; p += 4; for (var k = 0; k < n && p + 4 <= end; k++, p += 4) offs[id + k] = U.u32(d, p); } return false; }
    if (r.t === 0x3F8) return false; // slide mẫu: chữ "Click to edit…" không phải nội dung
    if (r.t === 0xFF0) {
      if (r.inst === 0) { var cur = null; pptDi(d, than, end, function (c) { if (c.t === 0x3F3) { cur = { ref: U.u32(d, c.o + 8), t: [] }; slwt.push(cur); } else if ((c.t === 0xFA0 || c.t === 0xFA8) && cur) cur.t.push(pptText(c, d)); }); }
      return false;
    }
    if (r.t === 0x3EE || r.t === 0x3F0) {
      var t = []; pptDi(d, than, end, function (c) { if (c.t === 0xFA0 || c.t === 0xFA8) t.push(pptText(c, d)); });
      (r.t === 0x3EE ? conts : notes).push({ o: r.o, t: t.filter(Boolean), cut: than + r.l > d.length }); return false;
    }
  });
  var slides = [], dung = {};
  slwt.forEach(function (s) { var c = conts.filter(function (x) { return x.o === offs[s.ref]; })[0]; if (c) dung[c.o] = 1; slides.push(s.t.filter(Boolean).concat(c ? c.t : [])); });
  var theoThuTu = !slwt.length || conts.some(function (c) { return !dung[c.o]; }) && !Object.keys(dung).length;
  if (theoThuTu) { // mất thư mục persist: theo thứ tự nằm trong file
    slides = conts.map(function (c, i) { return ((slwt[i] && slwt[i].t) || []).filter(Boolean).concat(c.t); });
    for (var i = conts.length; i < slwt.length; i++) slides.push(slwt[i].t.filter(Boolean));
  }
  var co = slides.some(function (s) { return s.length; });
  if (!co) { // cấu trúc hỏng: dò đầu bản ghi chữ ở bất kỳ đâu
    var tho = [];
    for (var o = 0; o + 8 <= d.length; o++) {
      var r = pptRec(d, o);
      if (r.ver === 0 && !r.inst && (r.t === 0xFA0 || r.t === 0xFA8) && r.l > 0 && r.l < 65536 && o + 8 + r.l <= d.length && !(r.t === 0xFA0 && r.l & 1)) { var s = pptText(r, d); if (s && !/^Click to edit|^\*$/.test(s)) tho.push(s); o += 7 + r.l; }
    }
    if (!tho.length) tho = quetTho(d);
    return tho.length ? { text: tho.join('\n'), tin: 40, cach: 'dò thô bản ghi chữ (không chia được theo slide)', tho: true } : null;
  }
  var txt = slides.map(function (s, i) { return '=== Slide ' + (i + 1) + ' ===\n' + s.join('\n'); }).join('\n\n');
  var gc = notes.filter(function (n) { return n.t.length && !(n.t.length === 1 && /^\*?$/.test(n.t[0])); }).map(function (n) { return n.t.join('\n'); });
  if (gc.length) txt += '\n\n--- Ghi chú người trình bày ---\n' + gc.join('\n\n');
  var thieu = !w || w.cut || (ole.sot) || toanSo0(d, 2048);
  return { text: txt, soSlide: slides.length, tin: thieu || theoThuTu ? 55 : 85, cach: theoThuTu ? 'theo thứ tự trong file' : 'theo danh sách slide' };
}

/* ===== Ảnh nhúng ===== */
var PNGS = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
function anhTrong(d, them) {
  var p, i;
  // blip OfficeArt EMF/WMF (nén zlib)
  for (i = 0; i + 8 + 50 <= d.length; i++) {
    var t = U.u16(d, i + 2); if (t !== 0xF01A && t !== 0xF01B) continue;
    var inst = U.u16(d, i) >> 4, base = t === 0xF01A ? 0x3D4 : 0x216; if (inst !== base && inst !== base + 1) continue;
    var h = i + 8 + (inst === base ? 16 : 32), cb = U.u32(d, h), save = U.u32(d, h + 28), nen = d[h + 32], at = h + 34;
    if (!save || at + save > d.length || cb > 64e6) continue;
    var data = null; if (nen === 0xFE) data = d.subarray(at, at + save); else if (nen === 0) { var r = KP.inflateRaw(d, at + 2, cb); if (r.complete) data = r.out; }
    if (data) them(t === 0xF01A ? 'emf' : 'wmf', data);
    i = at + save - 1;
  }
  p = U.indexOf(d, PNGS, 0);
  while (p >= 0) {
    var q = p + 8, len = 0;
    while (q + 12 <= d.length) { var l = U.be32(d, q); if (q + 12 + l > d.length || U.crc32(d, q + 4, q + 8 + l) !== U.be32(d, q + 8 + l)) break; var ty = U.str(d, q + 4, 4); q += 12 + l; if (ty === 'IEND') { len = q - p; break; } }
    if (len) them('png', d.subarray(p, p + len));
    p = U.indexOf(d, PNGS, p + (len || 8));
  }
  p = U.indexOf(d, [0xFF, 0xD8, 0xFF], 0);
  while (p >= 0) { var j = KP.jpegScan(d, p, d.length), next = p + 3; if (j.eoi && j.scans) { them('jpg', d.subarray(p, j.end)); next = j.end; } p = U.indexOf(d, [0xFF, 0xD8, 0xFF], next); }
  p = U.indexOf(d, [0xD7, 0xCD, 0xC6, 0x9A], 0); // WMF có phần đầu "placeable"
  while (p >= 0) { if (p + 40 <= d.length && U.u16(d, p + 24) === 9) { var sz = 22 + U.u32(d, p + 28) * 2; if (sz > 40 && p + sz <= d.length) them('wmf', d.subarray(p, p + sz)); } p = U.indexOf(d, [0xD7, 0xCD, 0xC6, 0x9A], p + 4); }
}
function layAnh(b, ole, loai) {
  var seen = {}, out = [];
  function them(ext, x) { var k = x.length + ':' + U.crc32(x); if (x.length > 60 && !seen[k] && out.length < 500) { seen[k] = 1; out.push({ ext: ext, b: U.copy(x) }); } }
  var co = false;
  ole.names.forEach(function (n) {
    if (/SummaryInformation|CompObj|Table$/.test(n)) return;
    var s = ole.get(n); if (!s) return; co = true;
    if (loai === 'xls' && /^(Workbook|Book)$/.test(n)) { // ảnh bị chia qua MSODRAWINGGROUP + CONTINUE
      var parts = [], on = false; records(s.b).list.forEach(function (r) { if (r.id === 0xEB) on = true; else if (r.id !== 0x3C) on = false; if (on) parts.push(r.d); });
      if (parts.length) anhTrong(U.concat(parts), them);
    } else anhTrong(s.b, them);
  });
  if (!co) anhTrong(b, them);
  return out;
}

/* ===== Gộp kết quả ===== */
var LOAI = { doc: 'doc', dot: 'doc', wps: 'doc', xls: 'xls', xlt: 'xls', ppt: 'ppt', pps: 'ppt', pot: 'ppt' };
function loaiOffice(b, ctx, ole) {
  if (ctx.det.id === 'rvt' || ctx.det.mahoaOffice) return null;
  if (ole.names.indexOf('WordDocument') >= 0) return 'doc';
  if (ole.names.indexOf('Workbook') >= 0 || ole.names.indexOf('Book') >= 0) return 'xls';
  if (ole.names.indexOf('PowerPoint Document') >= 0) return 'ppt';
  return LOAI[ctx.ext] || null;
}
function trich(b, ctx) {
  if (ctx.officeCu !== undefined) return ctx.officeCu;
  var ole = moOle(b), loai = loaiOffice(b, ctx, ole), kq = null;
  if (loai) {
    var r = loai === 'doc' ? xuLyDoc(b, ole) : loai === 'xls' ? xuLyXls(b, ole) : xuLyPpt(b, ole);
    var texts = [];
    if (r && !r.matKhau) {
      if (r.text !== undefined) texts = r.text.split('\n');
      else { texts = r.sst.slice(); r.sheets.forEach(function (s) { Object.keys(s.o).forEach(function (k) { s.o[k].forEach(function (v) { if (v !== undefined) texts.push(String(v)); }); }); }); }
    }
    kq = { loai: loai, r: r, ma: doanMa(texts), anh: r && r.matKhau ? [] : layAnh(b, ole, loai) };
  }
  ctx.officeCu = kq; return kq;
}
var TENMA = { vni: 'VNI-Windows', tcvn3: 'TCVN3 (ABC)' };
function xuat(b, ctx, out) {
  var kq = trich(b, ctx); if (!kq) return;
  var stem = U.stem(ctx.name), r = kq.r, ma = kq.ma, acts = [], truoc = out.length;
  var cauTrucLoi = (ctx.findings || []).some(function (f) { return f.nivel === 'loi' && /^ole-/.test(f.ma); });
  function file(suf, bytes, mota, tin) { out.push({ name: stem + suf, bytes: bytes, mota: mota, tin: cauTrucLoi ? Math.min(tin, 75) : tin }); }
  function nghi(s) { var n = (s.match(/[^\t\n\r\x20-\u024F\u0300-\u036F\u1E00-\u1EFF\u2000-\u22FF\uF000-\uF0FF]/g) || []).length; return n > 0 && n < s.length * 0.05; }
  function conv(s) { return ma ? chuyenVanBan(s, ma) : s; }
  if (r && r.matKhau) acts.push('File có mật khẩu: không đọc được chữ (công cụ không bẻ khóa).');
  else if (r) {
    var ghi = ma ? ', đã chuyển từ ' + TENMA[ma] + ' sang Unicode' : '';
    if (nghi(r.text !== undefined ? r.text : r.sst.join('\n'))) { r.tin = Math.min(r.tin, 70); acts.push('Có ký tự lạ lẫn trong chữ: nhiều khả năng vài byte đã bị đổi, hãy đọc soát lại.'); }
    if (r.text !== undefined) {
      file('.chu.txt', U.utf8('\uFEFF' + conv(r.text)), 'Chữ trích từ file ' + kq.loai.toUpperCase() + ' (' + r.cach + ')' + ghi + '; không giữ định dạng', r.tin);
      if (ma) file('.chu-goc.txt', U.utf8('\uFEFF' + r.text), 'Bản thô chưa chuyển mã (để đối chiếu)', r.tin);
      acts.push('Trích chữ (' + r.cach + ')' + ghi + '.');
    } else {
      var names = {};
      r.sheets.forEach(function (s, i) {
        if (!s.n) return;
        var n = conv(s.ten).replace(/[\\\/:*?"<>|\x00-\x1F]+/g, '_') || 'Sheet' + (i + 1); while (names[n]) n += '_'; names[n] = 1;
        file('.' + n + '.csv', U.utf8(csv(s, conv)), 'Bảng tính "' + conv(s.ten) + '": ' + s.n + ' ô (giá trị, không có công thức/định dạng)' + ghi + (r.thieu ? '; CÓ THỂ THIẾU Ô' : ''), r.tin);
        if (ma) file('.' + n + '.goc.csv', U.utf8(csv(s, function (x) { return x; })), 'Bản thô chưa chuyển mã', r.tin);
      });
      if (out.length === truoc && r.sst.length) {
        file('.chu.txt', U.utf8('\uFEFF' + r.sst.map(conv).join('\n')), 'Chỉ còn chữ (mất vị trí ô)' + ghi, Math.min(r.tin, 40));
        if (ma) file('.chu-goc.txt', U.utf8('\uFEFF' + r.sst.join('\n')), 'Bản thô chưa chuyển mã', Math.min(r.tin, 40));
      }
      acts.push('Xuất ' + (out.length - truoc) + ' file CSV/chữ từ bảng tính' + ghi + (r.hong ? '; ' + r.hong + ' đoạn hỏng phải bỏ qua' : '') + '.');
    }
  } else acts.push('Không tìm được chữ nào đọc được.');
  kq.anh.forEach(function (a, i) { file('.hinh-' + (i + 1) + '.' + a.ext, a.b, 'Ảnh nhúng trong tài liệu', 60); });
  if (kq.anh.length) acts.push('Rút ' + kq.anh.length + ' ảnh nhúng.');
  if (out.length > truoc) { out.partial = true; acts.push('Không tạo lại file .' + kq.loai + ': chỉ cứu nội dung. Byte bị đổi lặt vặt bên trong chữ thì không phát hiện được, hãy đọc lại.'); }
  out.actions = (out.actions || []).concat(acts);
}

var ole = KP.formats.ole, a0 = ole.analyze, r0 = ole.repair;
ole.analyze = function (b, ctx) {
  a0(b, ctx);
  if (ctx.det.id !== 'ole' || ctx.det.mahoaOffice) return;
  var kq = trich(b, ctx);
  var r = kq && kq.r;
  if (r && !r.matKhau && (r.du < 0.95 || r.tho || r.thieu || (kq.loai === 'ppt' && r.tin < 80))) ctx.add('loi', 'office-noi-dung', 'Nội dung ' + kq.loai.toUpperCase() + ' bị thiếu hoặc hỏng cấu trúc', 'Chỉ cứu được phần còn đọc được (chữ, bảng, ảnh).');
  if (kq && kq.ma) ctx.add('canh-bao', 'bang-ma-cu', 'Chữ dùng bảng mã cũ ' + TENMA[kq.ma] + ': máy thiếu font cũ sẽ thấy sai dấu', 'Bản .txt/.csv xuất ra đã chuyển sang Unicode, kèm bản thô để đối chiếu. Nhận diện theo thống kê chữ (suy luận).');
};
ole.repair = function (b, ctx, out) {
  if (ctx.det.id === 'rvt') return r0(b, ctx, out);
  xuat(b, ctx, out);
  r0(b, ctx, out);
};
/* Header OLE mất hẳn (fixHead không vá được) nhưng thân còn dấu vết OLE/Office: vẫn coi là Office cũ để quét.
   Đòi entropy thấp để không che dấu hiệu mã hóa tống tiền. (KP.repair bị 90-core định nghĩa sau nên móc ở bước nhận diện.) */
var detect0 = KP.detect;
var GOC = [0x52, 0, 0x6F, 0, 0x6F, 0, 0x74, 0, 0x20, 0, 0x45, 0, 0x6E, 0, 0x74, 0, 0x72, 0, 0x79, 0];
function conDauVet(b) {
  return U.indexOf(b, GOC, 512) >= 0 || doDau(b, function (o) { var x = U.u16(b, o), y = U.u16(b, o + 2); return (x === 0xA5EC && y >= 0x60 && y < 0x140) || (x === 0x809 && y === 16 && U.u16(b, o + 4) === 0x600) || (x === 0x000F && y === 0x3E8); }) >= 0;
}
KP.detect = function (b, name) {
  var d = detect0(b, name);
  if (d.id !== 'unknown' || !LOAI[U.extOf(name)] || b.length < 1024 || U.u16(b, 28) === 0xFFFE) return d;
  if (U.indexOf(b, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 0, 1 << 17) >= 0 || U.entropy(b) > 7.5 || !conDauVet(b)) return d;
  return { id: 'ole', nhan: KP.types.ole.nhan, nhom: 'ole', chiTiet: 'phần đầu OLE hỏng, đoán theo đuôi và nội dung', chacChan: false };
};
/* chữ VNI/TCVN3 lấy từ docx/xlsx/pptx/pdf: thêm bản đã chuyển sang Unicode, giữ nguyên bản thô */
KP.themUnicode = function (out, text, stem, tin) {
  var ma = doanMa(text.split('\n'));
  if (ma) out.push({ name: stem + '.van-ban-unicode.txt', bytes: U.utf8('\uFEFF' + chuyenVanBan(text, ma)), mota: 'Chữ đã chuyển từ ' + TENMA[ma] + ' sang Unicode (nhận diện theo thống kê, hãy đối chiếu bản thô)', tin: tin });
};
/* dùng cho kiểm thử/dòng lệnh: trích cả khi file đang lành */
KP.officeCu = { trich: function (b, name) { var out = [], ctx = { name: name, ext: U.extOf(name), det: KP.detect(b, name), meta: {} }; xuat(U.u8(b), ctx, out); return out; }, docXls: docXls, csv: csv, doanMa: doanMa, chuyen: chuyen, chuyenVanBan: chuyenVanBan, VNI: VNI, TCVN: TCVN, moOle: moOle };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
KP.formats = KP.formats || {};
/* ===== PSD / PSB =====
   Phân tích từng khối (đầu, màu, resources, layer & mask, ảnh gộp) rồi dựng lại PSD hợp lệ từ phần đọc trọn.
   Không bao giờ sửa mảng đầu vào. Bộ ghi/đọc viết theo đặc tả Adobe PSD; CHƯA thử trên Photoshop thật (xem README). */
var MODES = { 0: 'Bitmap', 1: 'Grayscale', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'Multichannel', 8: 'Duotone', 9: 'Lab' };
var PSD_BLEND = { 'norm': 'Normal', 'pass': 'Pass through', 'diss': 'Dissolve', 'dark': 'Darken', 'mul ': 'Multiply', 'idiv': 'Color Burn', 'lbrn': 'Linear Burn', 'dkCl': 'Darker Color', 'lite': 'Lighten', 'scrn': 'Screen', 'div ': 'Color Dodge', 'lddg': 'Linear Dodge', 'lgCl': 'Lighter Color', 'over': 'Overlay', 'sLit': 'Soft Light', 'hLit': 'Hard Light', 'vLit': 'Vivid Light', 'lLit': 'Linear Light', 'pLit': 'Pin Light', 'hMix': 'Hard Mix', 'diff': 'Difference', 'smud': 'Exclusion', 'fsub': 'Subtract', 'fdiv': 'Divide', 'hue ': 'Hue', 'sat ': 'Saturation', 'colr': 'Color', 'lum ': 'Luminosity' };
var PSD_BIG8 = { LMsk: 1, Lr16: 1, Lr32: 1, Layr: 1, Mt16: 1, Mt32: 1, Mtrn: 1, Alph: 1, FMsk: 1, lnk2: 1, FEid: 1, FXid: 1, PxSD: 1 };
var PSD_ADJ = { brit: 1, levl: 1, curv: 1, expA: 1, vibA: 1, hue2: 1, blnc: 1, blwh: 1, phfl: 1, mixr: 1, clrL: 1, nvrt: 1, post: 1, thrs: 1, grdm: 1, selc: 1, SoCo: 1, GdFl: 1, PtFl: 1, SoLd: 1, PlLd: 1, lfx2: 1, lrFX: 1 };
var PSD_CHDROP = { 1006: 1, 1007: 1, 1045: 1, 1053: 1, 1077: 1 }; // resource nói về kênh alpha: bỏ khi đổi số kênh
function rd64(b, o) { return U.be32(b, o) * 4294967296 + U.be32(b, o + 4); }
function i32(b, o) { return U.be32(b, o) | 0; }
function i16(b, o) { var v = U.be16(b, o); return v > 32767 ? v - 65536 : v; }
function utf16be(b, o, n) { var s = ''; for (var i = 0; i + 1 < n && o + i + 1 < b.length; i += 2) s += String.fromCharCode((b[o + i] << 8) | b[o + i + 1]); return s; }
function rowBytes(w, depth) { return Math.ceil(w * depth / 8); }

/* Giải một kênh (RAW/RLE/ZIP/ZIP+dự đoán) dài len byte tại off (gồm 2 byte kiểu nén).
   Trả { ok, rows (số hàng giải được), px (rb*h byte, các hàng sau `rows` là 0), why, comp }. Chịu cắt cụt: giải phần còn lại. */
function psdDecode(b, off, len, w, h, depth, big, lite) {
  var res = { ok: false, rows: 0, comp: U.be16(b, off), why: '' }, rb = rowBytes(w, depth), data = off + 2, end = off + len, comp = res.comp, cutOff = end > b.length, avail = Math.min(end, b.length);
  if (!w || !h || w < 0 || h < 0) { res.ok = len >= 2 && !cutOff; res.px = new Uint8Array(0); return res; }
  if (rb * h > 1.5e9) { res.ok = !cutOff; res.big = true; return res; }
  var out = new Uint8Array(rb * h), y;
  if (cutOff) res.why = 'bị cắt';
  if (comp === 0) { var rr = Math.max(0, Math.min(h, Math.floor((avail - data) / rb))); out.set(b.subarray(data, data + rr * rb)); res.rows = rr; if (rr < h && !cutOff) res.why = 'dữ liệu thô thiếu ' + U.fmtSize(rb * h - (avail - data)); }
  else if (comp === 1) {
    var cw = big ? 4 : 2, q = data + h * cw; if (q > avail) { res.why = res.why || 'bảng độ dài hàng RLE vượt kênh'; res.px = out; return res; }
    for (y = 0; y < h; y++) {
      var n = cw === 2 ? U.be16(b, data + 2 * y) : U.be32(b, data + 4 * y), e = q + n, o = y * rb, w0 = 0; if (e > avail) { res.why = res.why || ('hàng ' + y + ' RLE vượt kênh'); break; }
      while (q < e && w0 < rb) { var t = b[q++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; if (q + k > e) { res.why = 'hàng ' + y + ' RLE lỗi'; w0 = -1; break; } while (k-- && w0 < rb) out[o + w0++] = b[q++]; } else if (t > -128) { var k2 = 1 - t; if (q >= e) { res.why = 'hàng ' + y + ' RLE lỗi'; w0 = -1; break; } var v = b[q++]; while (k2-- && w0 < rb) out[o + w0++] = v; } }
      if (w0 !== rb) { res.why = res.why || ('hàng ' + y + ' RLE giải thiếu'); for (var zz = o; zz < o + rb; zz++) out[zz] = 0; break; }
      q = e; res.rows = y + 1;
    }
  } else if (comp === 2 || comp === 3) {
    if (depth === 32 && comp === 3) { res.ok = !cutOff; res.big = true; return res; }
    var z = KP.inflateZlib(b.subarray(data, avail), 0), got = Math.min(h, Math.floor(z.out.length / rb)); out.set(z.out.subarray(0, got * rb)); res.rows = got;
    if (!z.complete || got < h) { res.why = res.why || 'luồng ZIP hỏng/thiếu'; }
    if (comp === 3) {
      if (depth === 8) { for (y = 0; y < got; y++) for (var x = 1; x < w; x++) out[y * rb + x] = (out[y * rb + x] + out[y * rb + x - 1]) & 255; }
      else if (depth === 16) { for (y = 0; y < got; y++) for (var x2 = 1; x2 < w; x2++) { var p = y * rb + x2 * 2, v2 = ((out[p] << 8) | out[p + 1]) + ((out[p - 2] << 8) | out[p - 1]); out[p] = (v2 >> 8) & 255; out[p + 1] = v2 & 255; } }
    }
    if (z.complete && got >= h && !cutOff) res.rows = h;
  } else { res.why = 'kiểu nén ' + comp + ' lạ'; return res; }
  res.ok = res.rows === h && !cutOff && !res.why; res.px = out; return res;
}

/* Khối tagged (8BIM/8B64 + khoá + độ dài [8 byte với khoá lớn trong PSB] + dữ liệu) trong b[p..end) */
function psdBlocks(b, p, end, big, align) {
  var L = [];
  while (p + 12 <= end) {
    var sg = U.str(b, p, 4); if (sg !== '8BIM' && sg !== '8B64') break;
    var key = U.str(b, p + 4, 4), w8 = big && PSD_BIG8[key], ln = w8 ? rd64(b, p + 8) : U.be32(b, p + 8), d = p + (w8 ? 16 : 12), e = d + ln;
    if (e > end) { L.push({ key: key, bs: p, off: d, len: ln, be: e, cut: true }); break; }
    var bko = { key: key, bs: p, off: d, len: ln, be: e }; L.push(bko); p = e;
    if (align && !(p + 4 <= end && /^8B(IM|64)$/.test(U.str(b, p, 4)))) { for (var a = 1; a <= 3; a++) if (p + a + 4 <= end && /^8B(IM|64)$/.test(U.str(b, p + a, 4))) { p += a; break; } }
    bko.nx = p;
  }
  L.endPos = p; return L;
}

/* Khối "Layer info" (đếm layer, bản ghi, dữ liệu kênh) bắt đầu tại off */
function psdLayers(b, r, off, big) {
  var n = b.length, L = { off: off, layers: [], count: 0, neg: false, recsOk: true, dataOk: true, dataComplete: true, nGood: 0 };
  if (off + 2 > n) { L.recsOk = false; L.bad = 'không còn chỗ cho số layer'; return L; }
  var cnt = i16(b, off); L.neg = cnt < 0; cnt = Math.abs(cnt); L.count = cnt;
  if (cnt > 20000) { L.recsOk = false; L.bad = 'số layer vô lý (' + cnt + ')'; L.count = 0; return L; }
  var p = off + 2, cw = big ? 8 : 4, i, lay;
  for (i = 0; i < cnt; i++) {
    if (p + 18 > n) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' bị cắt'; break; }
    var nch = U.be16(b, p + 16); lay = { i: i, recOff: p, top: i32(b, p), left: i32(b, p + 4), bottom: i32(b, p + 8), right: i32(b, p + 12), chans: [], blocks: [] };
    if (nch > 64) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' có ' + nch + ' kênh (vô lý)'; break; }
    var q = p + 18; if (q + nch * (2 + cw) + 16 > n) { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' bị cắt'; break; }
    for (var c = 0; c < nch; c++) { lay.chans.push({ id: i16(b, q), len: big ? rd64(b, q + 2) : U.be32(b, q + 2) }); q += 2 + cw; }
    if (U.str(b, q, 4) !== '8BIM') { L.recsOk = false; L.bad = 'bản ghi layer #' + (i + 1) + ' sai chữ ký'; break; }
    lay.blend = U.str(b, q + 4, 4); lay.op = b[q + 8]; lay.clip = b[q + 9]; lay.flags = b[q + 10]; lay.vis = !(lay.flags & 2); q += 12;
    var xl = U.be32(b, q); q += 4; lay.extraOff = q; var xEnd = q + xl; if (xEnd > n || xl < 8) { L.recsOk = false; L.bad = 'phần mở rộng layer #' + (i + 1) + ' sai độ dài'; break; }
    var ml = U.be32(b, q); if (q + 4 + ml > xEnd) lay.recBad = 'độ dài mặt nạ layer sai'; else if (ml >= 20) { lay.mask = { t: i32(b, q + 4), l: i32(b, q + 8), b: i32(b, q + 12), r: i32(b, q + 16), def: b[q + 20], flags: b[q + 21] }; } q += 4 + ml;
    var br = q + 4 <= xEnd ? U.be32(b, q) : 0; if (q + 4 + br > xEnd) lay.recBad = lay.recBad || 'độ dài blending ranges sai'; q += 4 + br;
    if (q < xEnd) { var pl = b[q]; lay.pname = U.str(b, q + 1, pl); q += (1 + pl + 3) & ~3; if (q > xEnd) lay.recBad = lay.recBad || 'tên layer vượt bản ghi'; }
    lay.blocks = q < xEnd && !lay.recBad ? psdBlocks(b, q, xEnd, big, true) : [];
    lay.blocks.forEach(function (bk) {
      if (bk.cut) return;
      if (bk.key === 'luni' && bk.len >= 4) lay.uni = utf16be(b, bk.off + 4, Math.min(bk.len - 4, U.be32(b, bk.off) * 2));
      if (bk.key === 'lsct' && bk.len >= 4) lay.lsct = U.be32(b, bk.off);
      if (PSD_ADJ[bk.key]) lay.feat = (lay.feat || []).concat(bk.key);
      if (bk.key === 'vmsk' || bk.key === 'vsms') lay.vmask = true;
    });
    lay.name = lay.uni || lay.pname || ('Layer ' + (i + 1)); lay.recEnd = xEnd; lay.w = lay.right - lay.left; lay.h = lay.bottom - lay.top;
    L.layers.push(lay); p = xEnd;
  }
  if (L.layers.length < cnt) L.recsOk = false;
  L.recsEnd = p;
  if (!L.recsOk) { L.dataOk = false; L.dataComplete = false; L.layers.forEach(function (l) { l.status = 'mat'; l.why = 'dữ liệu điểm ảnh không còn'; }); return L; }
  var cut = false, lite = r.w * r.h > 4e8;
  L.layers.forEach(function (l) {
    var hasBad = false, hasCut = false, why = '', minRows = l.h > 0 ? l.h : 0, maskBad = false, partOk = l.h > 0 && l.w > 0;
    l.chans.forEach(function (ch) {
      ch.off = p; p += ch.len;
      var first = !cut && ch.off + ch.len > n && ch.off + 2 <= n && ch.len >= 2;
      if (cut || ch.off + ch.len > n || ch.len < 2) { var wasCut = cut; cut = true; ch.st = 'cut'; hasCut = true; ch.rows = 0;
        if (!wasCut && first && ch.id >= -1 && l.w > 0 && l.h > 0) { var dp = psdDecode(b, ch.off, ch.len, l.w, l.h, r.depth, big, lite); ch.rows = dp.rows; if (dp.rows < minRows) minRows = dp.rows; } else if (ch.id >= -1) minRows = 0; else if (ch.id === -2) maskBad = true;
        return; }
      ch.comp = U.be16(b, ch.off);
      var cw2 = l.w, ch2 = l.h; if (ch.id === -2) { cw2 = l.mask ? l.mask.r - l.mask.l : 0; ch2 = l.mask ? l.mask.b - l.mask.t : 0; } else if (ch.id < -2) { ch.st = 'ok'; return; }
      if (cw2 < 0 || ch2 < 0 || cw2 > 300000 || ch2 > 300000) { ch.st = 'bad'; hasBad = true; why = why || 'hộp bao vô lý'; if (ch.id >= -1) minRows = 0; return; }
      var d = psdDecode(b, ch.off, ch.len, cw2, ch2, r.depth, big, lite); ch.st = d.ok ? 'ok' : 'bad'; ch.why = d.why; ch.rows = d.rows; if (!d.ok) { hasBad = true; why = why || ('kênh ' + ch.id + ': ' + d.why); if (ch.id >= -1 && d.rows < minRows) minRows = d.rows; else if (ch.id === -2) maskBad = true; }
    });
    if (l.recBad) { hasBad = true; why = l.recBad; partOk = false; }
    l.status = hasCut ? 'cut' : hasBad ? 'hong' : 'tron'; l.why = hasCut ? 'dữ liệu điểm ảnh bị cắt khỏi file' : why; if (l.status === 'tron') L.nGood++;
    else if (partOk && !maskBad && minRows > 0 && minRows < l.h && l.chans.some(function (c) { return c.id >= 0; })) l.partRows = minRows;
  });
  L.dataEnd = p; L.dataComplete = !cut; L.dataOk = !cut;
  return L;
}

/* Kiểm mục ảnh gộp bắt đầu tại pos (2 byte kiểu nén rồi dữ liệu) */
function psdMergedCheck(b, r, pos) {
  var m = { pos: pos, ok: false }, big = r.ver === 2, n = b.length;
  if (pos + 2 > n) { m.cut = true; m.why = 'thiếu mục dữ liệu ảnh gộp'; return m; }
  m.comp = U.be16(b, pos); m.dataStart = pos + 2; var rows = r.h * r.ch, rb = rowBytes(r.w, r.depth); m.have = n - m.dataStart;
  if (m.comp === 0) { m.need = rows * rb; if (m.have < m.need) { m.cut = true; m.why = 'ảnh gộp thiếu ' + U.fmtSize(m.need - m.have); } else { m.ok = true; m.slack = m.have - m.need; } }
  else if (m.comp === 1) {
    var cw = big ? 4 : 2, cs = rows * cw; if (m.dataStart + cs > n) { m.cut = true; m.why = 'bảng độ dài hàng RLE bị cắt'; return m; }
    var tot = 0, bad = 0; for (var i = 0; i < rows; i++) { var c = cw === 2 ? U.be16(b, m.dataStart + 2 * i) : U.be32(b, m.dataStart + 4 * i); tot += c; if (c > rb * 2 + 8) bad++; }
    m.need = cs + tot; if (bad > rows / 4) { m.why = 'bảng độ dài hàng RLE vô lý'; m.insane = true; } else if (m.have < m.need) { m.cut = true; m.why = 'ảnh gộp (RLE) thiếu ' + U.fmtSize(m.need - m.have); } else {
      m.ok = true; m.slack = m.have - m.need; var qq = m.dataStart + cs; // mỗi hàng phải giải đúng rb byte và dùng hết đúng số byte khai báo
      for (var y = 0; y < rows; y++) { var cn = cw === 2 ? U.be16(b, m.dataStart + 2 * y) : U.be32(b, m.dataStart + 4 * y), ee = qq + cn, w0 = 0, z = qq; while (z < ee && w0 < rb) { var t = b[z++]; if (t > 127) t -= 256; if (t >= 0) { z += t + 1; w0 += t + 1; } else if (t > -128) { z++; w0 += 1 - t; } } if (w0 !== rb || z !== ee) { m.ok = false; m.bad = true; m.why = 'hàng ' + y + ' của ảnh gộp RLE hỏng'; break; } qq = ee; }
    }
  } else if (m.comp === 2 || m.comp === 3) {
    var z = rows * rb < 1.5e9 ? KP.inflateZlib(b, m.dataStart) : { complete: false, out: [] };
    if (z.complete && z.out.length >= rows * rb) { m.ok = true; m.need = (z.end || 0) - m.dataStart + 4; m.zip = z.out; } else { m.cut = true; m.why = 'ảnh gộp (ZIP) hỏng/thiếu'; }
  } else { m.why = 'kiểu nén ảnh gộp ' + m.comp + ' không hợp lệ'; m.insane = true; }
  return m;
}

/* Phân tích một giả thiết phiên bản (1 = PSD, 2 = PSB) */
function psdParseV(b, h, ver) {
  var r = { ver: ver, hdrVer: h.hdrVer, ch: h.ch, h: h.h, w: h.w, depth: h.depth, mode: h.mode, errs: [], score: 0 }, big = ver === 2, p = 26, n = b.length;
  var cm = U.be32(b, p); r.cmLen = cm; p += 4 + cm; r.cmEnd = p; if (p > n) { r.errs.push('mục Color Mode Data vượt file'); r.cut = 'cm'; return r; }
  var ir = U.be32(b, p); r.irStart = p + 4; p += 4 + ir; r.irEnd = p; if (p > n) { r.errs.push('mục Image Resources vượt file'); r.cut = 'ir'; r.irEnd = n; psdRes(b, r); return r; }
  psdRes(b, r);
  var lmL = big ? rd64(b, p) : U.be32(b, p); r.lmStart = p + (big ? 8 : 4); r.lmLen = lmL; p = r.lmStart + lmL; r.lmEnd = p;
  r.layerKey = '';
  if (r.lmStart > n) { r.errs.push('thiếu mục Layer and Mask Info'); r.cut = 'lm'; r.lmEnd = n; return r; }
  // khối layer info (nằm trong lm hoặc trong khối Lr16/Lr32/Layr)
  if (lmL > 0) {
    var liLen = big ? rd64(b, r.lmStart) : U.be32(b, r.lmStart), cwid = big ? 8 : 4, limit = Math.min(r.lmEnd, n); r.liLen = liLen; r.liStart = r.lmStart + cwid;
    if (liLen > 0) { r.lay = psdLayers(b, r, r.liStart, big); r.liDeclEnd = r.liStart + liLen; }
    else {
      var gs = r.lmStart + cwid, g = gs + 4 <= limit ? U.be32(b, gs) : 0, bl = psdBlocks(b, gs + 4 + g, limit, big, true); r.tblocks = bl; r.lmSlack = gs + 4 + g > limit ? limit - gs : limit - Math.max(bl.endPos || 0, gs + 4 + g); r.gmask = [gs, gs + 4 + g];
      var lb = bl.filter(function (x) { return x.key === 'Lr16' || x.key === 'Lr32' || x.key === 'Layr'; })[0];
      if (lb) { r.layerKey = lb.key; r.lay = psdLayers(b, r, lb.off, big); r.liStart = lb.off; r.liDeclEnd = lb.off + lb.len; r.liLen = lb.len; }
    }
  }
  if (r.lmEnd > n) { r.errs.push('mục Layer and Mask Info (các LAYER) dài ' + U.fmtSize(r.lmLen) + ' nhưng file chỉ còn ' + U.fmtSize(n - r.lmStart)); r.cut = 'lm'; r.score = 0; return r; }
  r.score += 2;
  r.imgStart = r.lmEnd;
  var m = psdMergedCheck(b, r, r.imgStart); r.merged = m; r.comp = m.comp; r.dataStart = m.dataStart; r.need = m.need; r.have = m.have;
  if (m.ok) r.score += 2;
  return r;
}
function psdRes(b, r) {
  var p = r.irStart, end = Math.min(r.irEnd, b.length), L = []; r.res = L; r.resBad = false;
  while (p + 12 <= end && U.str(b, p, 4) === '8BIM') {
    var id = U.be16(b, p + 4), nl = b[p + 6], np = 7 + nl; if (np % 2) np++;
    if (p + np + 4 > end) { r.resBad = true; break; }
    var sz = U.be32(b, p + np), d = p + np + 4, full = d + sz <= end;
    L.push({ id: id, bs: p, off: d, len: sz, be: d + sz + (sz % 2), full: full }); if (!full) { r.resBad = true; break; }
    p = d + sz + (sz % 2);
  }
  r.resEnd = p; if (!r.resBad && end - p >= 12 && !/^\0*$/.test(U.str(b, p, Math.min(64, end - p)))) r.resBad = true;
}
/* Dò ảnh gộp ngay sau dữ liệu layer khi độ dài khối Layer and Mask ghi sai */
function psdLocate(b, r) {
  var n = b.length, big = r.ver === 2, de = r.lay.dataEnd;
  for (var k = 0; k <= 3; k++) {
    var s = de + k, g = U.be32(b, s), pos, bl, mm;
    if (g < 4e6 && s + 4 + g + 2 <= n) { pos = s + 4 + g; bl = psdBlocks(b, pos, n, big, true); if (bl.length && !bl[bl.length - 1].cut) pos = bl.endPos; mm = psdMergedCheck(b, r, pos); if (mm.ok) return { pos: pos, m: mm }; }
    bl = psdBlocks(b, s, n, big, true); if (bl.length && !bl[bl.length - 1].cut) { mm = psdMergedCheck(b, r, bl.endPos); if (mm.ok) return { pos: bl.endPos, m: mm }; }
    mm = psdMergedCheck(b, r, s); if (mm.ok && mm.comp <= 1) return { pos: s, m: mm };
  }
  return null;
}
function psdParse(b) {
  var h = { hdrVer: U.be16(b, 4), ch: U.be16(b, 12), h: U.be32(b, 14), w: U.be32(b, 18), depth: U.be16(b, 22), mode: U.be16(b, 24) };
  if (b.length < 34) { return { ver: h.hdrVer, hdrVer: h.hdrVer, ch: h.ch, h: h.h, w: h.w, depth: h.depth, mode: h.mode, errs: ['file ngắn hơn phần đầu'], cut: 'cm' }; }
  var first = h.hdrVer === 2 ? 2 : 1, other = first === 2 ? 1 : 2, r = psdParseV(b, h, first), okHdr = h.hdrVer === 1 || h.hdrVer === 2;
  if (!okHdr || r.score < 4) {
    if (h.w && h.h && h.w < 300000 && h.h < 300000) {
      var r2 = psdParseV(b, h, other);
      if (!okHdr ? r2.score > r.score : (r2.score >= 4 && r.score < 4)) { r2.verFix = true; r = r2; } 
    }
  }
  if (!r.lay && r.cut == null && r.lmStart && r.lmStart + 40 < b.length && (r.score < 4 || r.lmSlack > 16 || (r.merged && r.merged.slack > 8192))) { // độ dài khối bị ghi 0/sai nên không thấy layer: thử đọc layer ngay sau trường độ dài
    var t0 = psdLayers(b, r, r.lmStart + (r.ver === 2 ? 8 : 4), r.ver === 2);
    if (t0.count && t0.recsOk && t0.dataComplete && t0.nGood === t0.count) { r.lay = t0; r.liStart = r.lmStart + (r.ver === 2 ? 8 : 4); r.layerKey = ''; r.liDeclEnd = undefined; r.forceLocate = true; r.lenBad = r.liLen === 0 ? 'li0' : 'lm'; }
  }
  var layDone = r.lay && r.lay.recsOk && r.lay.dataComplete && r.lay.dataEnd;
  if ((r.score < 4 || r.forceLocate) && layDone && r.cut !== 'cm' && r.cut !== 'ir') {
    var loc = psdLocate(b, r);
    if (loc) { r.errs = []; r.cut = null; r.lenBad = r.lenBad || 'lm'; r.merged = loc.m; r.imgStart = loc.pos; r.comp = loc.m.comp; r.dataStart = loc.m.dataStart; r.need = loc.m.need; r.have = loc.m.have; r.score = 4; }
  }
  if (r.score < 4 && !r.cut && r.merged && !r.merged.ok) { if (r.merged.cut) { r.cut = 'img'; } r.errs.push(r.merged.why || 'ảnh gộp không đọc được'); }
  if (r.lay && r.lay.dataComplete && r.liDeclEnd && !r.cut && !r.lenBad) {
    var act = r.lay.dataEnd, decl = r.liDeclEnd; if (!(decl >= act && decl - act <= 3)) { r.lenBad = 'li'; }
  }
  if (r.ver !== r.hdrVer) r.verFix = true;
  if (r.cut === 'lm' && r.lay && !r.errs.some(function (e) { return /Layer and Mask/.test(e); })) { }
  r.thumb = psdThumb(b, r);
  r.noReal = (r.res || []).some(function (x) { return x.id === 1057 && x.full && x.len >= 5 && b[x.off + 4] === 0; });
  return r;
}
function psdThumb(b, r) {
  var L = r.res || []; // 1036 (Photoshop 5+) ưu tiên; 1033 là của Photoshop 4.0, màu lưu theo thứ tự BGR
  for (var k = 0; k < 2; k++) for (var i = 0; i < L.length; i++) { var x = L[i]; if (x.id === [1036, 1033][k] && x.full && x.len > 28) { var jp = b.subarray(x.off + 28, x.off + x.len); if (jp[0] === 0xFF && jp[1] === 0xD8) { r.thumbBGR = k === 1; return jp; } } }
  return null;
}

/* Giải ảnh gộp thành các mặt phẳng (mảng Uint8Array mỗi kênh, rb*h byte). Dùng được cả khi cắt: trả số hàng đủ */
function psdMergedPlanes(b, r, mm) {
  mm = mm || r.merged || { comp: r.comp, dataStart: r.dataStart }; var big = r.ver === 2, rb = rowBytes(r.w, r.depth), planes = [], p = mm.dataStart, ch = r.ch, c, y;
  if (r.w * r.h * ch > 6e8) return null;
  if (mm.comp === 0) { for (c = 0; c < ch; c++) { var o = p + c * rb * r.h; if (o + rb * r.h > b.length) return null; planes.push(b.subarray(o, o + rb * r.h)); } return planes; }
  if (mm.comp === 1) {
    var cw = big ? 4 : 2, rows = r.h * ch, cur = p + rows * cw;
    for (c = 0; c < ch; c++) { var pl = new Uint8Array(rb * r.h); for (y = 0; y < r.h; y++) { var cnt = cw === 2 ? U.be16(b, p + 2 * (c * r.h + y)) : U.be32(b, p + 4 * (c * r.h + y)), q = cur, e = cur + cnt, o2 = y * rb, w0 = 0; if (e > b.length) return null; while (q < e && w0 < rb) { var t = b[q++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; while (k-- && w0 < rb) pl[o2 + w0++] = b[q++]; } else if (t > -128) { var k2 = 1 - t, v = b[q++]; while (k2-- && w0 < rb) pl[o2 + w0++] = v; } } cur = e; } planes.push(pl); }
    return planes;
  }
  if (mm.comp === 2 || mm.comp === 3) {
    var z = mm.zip || KP.inflateZlib(b, mm.dataStart).out; if (z.length < rb * r.h * ch) return null; var all = z;
    for (c = 0; c < ch; c++) { var pl2 = new Uint8Array(rb * r.h); pl2.set(all.subarray(c * rb * r.h, (c + 1) * rb * r.h));
      if (mm.comp === 3) { if (r.depth === 8) { for (y = 0; y < r.h; y++) for (var x = 1; x < r.w; x++) pl2[y * rb + x] = (pl2[y * rb + x] + pl2[y * rb + x - 1]) & 255; } else if (r.depth === 16) { for (y = 0; y < r.h; y++) for (var x2 = 1; x2 < r.w; x2++) { var pp = y * rb + x2 * 2, vv = ((pl2[pp] << 8) | pl2[pp + 1]) + ((pl2[pp - 2] << 8) | pl2[pp - 1]); pl2[pp] = (vv >> 8) & 255; pl2[pp + 1] = vv & 255; } } }
      planes.push(pl2); }
    return planes;
  }
  return null;
}
/* Ảnh gộp RLE hỏng/cụt: lấy các hàng đầu còn đủ ở mọi kênh màu → { rows, px (8 bit, nc kênh xen kẽ) } hoặc null */
function psdMergedRleRows(b, r) {
  var m = r.merged, nc = r.mode === 3 ? 3 : r.mode === 1 ? 1 : 0; if (!m || m.comp !== 1 || !nc || r.ch < nc || (r.depth !== 8 && r.depth !== 16) || r.w * r.h > 120e6) return null;
  var cw = r.ver === 2 ? 4 : 2, tot = r.h * r.ch, rb = rowBytes(r.w, r.depth), q = m.dataStart + tot * cw, off = [], len = [], i;
  if (q > b.length) return null;
  for (i = 0; i < tot; i++) { var n = cw === 2 ? U.be16(b, m.dataStart + 2 * i) : U.be32(b, m.dataStart + 4 * i); off.push(q); len.push(n); q += n; }
  var planes = [], goods = [], okRows = r.h, c, y;
  for (c = 0; c < nc; c++) { var pl = new Uint8Array(rb * r.h), good = 0;
    for (y = 0; y < r.h; y++) { var o = off[c * r.h + y], e = o + len[c * r.h + y], w0 = 0, z = o, oo = y * rb; if (e > b.length) break; while (z < e && w0 < rb) { var t = b[z++]; if (t > 127) t -= 256; if (t >= 0) { var k = t + 1; if (z + k > e) { w0 = -1; break; } while (k-- && w0 < rb) pl[oo + w0++] = b[z++]; } else if (t > -128) { var k2 = 1 - t; if (z >= e) { w0 = -1; break; } var v = b[z++]; while (k2-- && w0 < rb) pl[oo + w0++] = v; } } if (w0 !== rb || z !== e) break; good++; }
    goods.push(good); if (good < okRows) okRows = good; planes.push(pl); }
  if (okRows <= 0) { if (nc === 3 && goods[0] > 0) { var g1 = goods[0], gp = new Uint8Array(r.w * g1), s1 = r.depth === 16 ? 2 : 1; for (i = 0; i < r.w * g1; i++) gp[i] = planes[0][i * s1]; return { rows: g1, px: gp, nc: 1, onlyRed: true }; } return null; }
  var s = r.depth === 16 ? 2 : 1, px = new Uint8Array(r.w * okRows * nc);
  for (c = 0; c < nc; c++) for (i = 0; i < r.w * okRows; i++) px[i * nc + c] = planes[c][i * s];
  return { rows: okRows, px: px, nc: nc };
}
/* Ảnh gộp có sẵn trong file → { w,h,ch,px } RGB/xám 8 bit (CMYK đổi gần đúng sang RGB) hoặc null */
function psdComposite(b, r) {
  var ch = r.mode === 3 ? 3 : r.mode === 1 ? 1 : r.mode === 4 ? 4 : 0; if (!ch || r.ch < ch || (r.depth !== 8 && r.depth !== 16) || r.w * r.h > 120e6) return null;
  if (r.merged && !r.merged.ok) return null;
  if (r.noReal) return null;
  var mm = r.merged || { comp: r.comp, dataStart: r.dataStart }; if (!mm.dataStart || (mm.comp !== 0 && mm.comp !== 1 && mm.comp !== 2 && mm.comp !== 3)) return null;
  var planes = psdMergedPlanes(b, r, mm); if (!planes) return null;
  var np = r.w * r.h, px = new Uint8Array(np * (ch === 4 ? 3 : ch)), s = r.depth === 16 ? 2 : 1, k3, i;
  if (ch === 3) for (k3 = 0; k3 < np; k3++) { px[k3 * 3] = planes[0][k3 * s]; px[k3 * 3 + 1] = planes[1][k3 * s]; px[k3 * 3 + 2] = planes[2][k3 * s]; }
  else if (ch === 1) for (k3 = 0; k3 < np; k3++) px[k3] = planes[0][k3 * s];
  else for (i = 0; i < np; i++) { var K = planes[3][i * s]; px[i * 3] = ((255 - planes[0][i * s]) * (255 - K) / 255) | 0; px[i * 3 + 1] = ((255 - planes[1][i * s]) * (255 - K) / 255) | 0; px[i * 3 + 2] = ((255 - planes[2][i * s]) * (255 - K) / 255) | 0; }
  return { w: r.w, h: r.h, ch: ch === 4 ? 3 : ch, px: px };
}
KP._psdComposite = psdComposite;

/* ----- Dựng ảnh gộp từ các layer đọc trọn (Normal + vài chế độ đơn giản, opacity, mặt nạ layer, nhóm ẩn) ----- */
function blendFn(key) {
  switch (key) {
    case 'mul ': return function (cb, cs) { return cb * cs; };
    case 'scrn': return function (cb, cs) { return cb + cs - cb * cs; };
    case 'dark': return function (cb, cs) { return Math.min(cb, cs); };
    case 'lite': return function (cb, cs) { return Math.max(cb, cs); };
    case 'diff': return function (cb, cs) { return Math.abs(cb - cs); };
    case 'smud': return function (cb, cs) { return cb + cs - 2 * cb * cs; };
    case 'lddg': return function (cb, cs) { return Math.min(1, cb + cs); };
    case 'lbrn': return function (cb, cs) { return Math.max(0, cb + cs - 1); };
    case 'over': return function (cb, cs) { return cb <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs); };
    case 'hLit': return function (cb, cs) { return cs <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs); };
  }
  return null;
}
function psdCompose(b, r, lay, warn) {
  var nc = r.mode === 3 ? 3 : r.mode === 1 ? 1 : 0, W = r.w, H = r.h, np = W * H, big = r.ver === 2;
  if (!nc || (r.depth !== 8 && r.depth !== 16)) return null;
  if (np > (r.depth === 8 ? 60e6 : 30e6)) return null;
  var M = r.depth === 8 ? 255 : 65535, Buf = r.depth === 8 ? Uint8Array : Uint16Array, col = new Buf(np * nc), al = new Buf(np), ls = lay.layers, hidden = {}, stack = [], i, c;
  for (i = 0; i < ls.length; i++) { if (ls[i].lsct === 3) stack.push(i); else if (ls[i].lsct === 1 || ls[i].lsct === 2) { var d0 = stack.pop(); if (d0 !== undefined) for (var j = d0; j < i; j++) { if (!ls[i].vis) hidden[j] = 1; if (ls[i].op < 255) ls[j].gop = (ls[j].gop === undefined ? 1 : ls[j].gop) * ls[i].op / 255; } } }
  var skipped = { blend: {}, clip: 0, feat: {}, vmask: 0, group: 0 };
  ls.forEach(function (l, li) {
    if ((l.status !== 'tron' && !l.partRows) || l.lsct === 1 || l.lsct === 2 || l.lsct === 3) return;
    if (l.status !== 'tron') skipped.part = (skipped.part || 0) + 1;
    if (l.feat) l.feat.forEach(function (f) { skipped.feat[f] = 1; });
    if (l.vmask) skipped.vmask++;
    if (!l.vis || hidden[li] || !l.w || !l.h) return;
    var bf = blendFn(l.blend), nm = l.blend === 'norm' || l.blend === 'pass';
    if (!nm && !bf) skipped.blend[PSD_BLEND[l.blend] || l.blend] = 1;
    if (l.clip) skipped.clip++;
    if (l.gop !== undefined) skipped.group++;
    var planes = {}, w = l.w, h = l.status === 'tron' ? l.h : l.partRows, hFull = l.h, mp = null, mw = 0, mh = 0;
    l.chans.forEach(function (ch) {
      if ((ch.st !== 'ok' && (l.status === 'tron' || ch.id < -1 || ch.off + 2 > b.length)) || (ch.id < -2)) return;
      var cw2 = w, ch2 = h; if (ch.id === -2) { if (!l.mask || (l.mask.flags & 2)) return; cw2 = l.mask.r - l.mask.l; ch2 = l.mask.b - l.mask.t; }
      var d = psdDecode(b, ch.off, ch.len, cw2, ch === l.chans[0] || ch.id >= -1 ? hFull : ch2, r.depth, big); if ((d.ok || (ch.id >= -1 && d.rows >= h)) && d.px) { if (ch.id === -2) { mp = d.px; mw = cw2; mh = ch2; } else planes[ch.id] = d.px; }
    });
    for (c = 0; c < nc; c++) if (!planes[c]) { return; }
    var A = planes[-1], mt = 0, ml = 0, mdef = 255, minv = false;
    if (mp) { mt = l.mask.t; ml = l.mask.l; if (l.mask.flags & 1) { mt += l.top; ml += l.left; } mdef = l.mask.def; minv = !!(l.mask.flags & 4); }
    var op = l.op / 255 * (l.gop === undefined ? 1 : l.gop), s16 = r.depth === 16;
    function smp(pl, idx) { return s16 ? ((pl[idx * 2] << 8) | pl[idx * 2 + 1]) / 65535 : pl[idx] / 255; }
    for (var y = 0; y < h; y++) {
      var cy = l.top + y; if (cy < 0 || cy >= H) continue;
      for (var x = 0; x < w; x++) {
        var cx = l.left + x; if (cx < 0 || cx >= W) continue;
        var sa = (A ? smp(A, y * w + x) : 1) * op;
        if (mp) { var my = cy - mt, mx = cx - ml, mv = (my >= 0 && my < mh && mx >= 0 && mx < mw) ? smp(mp, my * mw + mx) : mdef / 255; sa *= minv ? 1 - mv : mv; }
        if (sa <= 0) continue;
        var idx = cy * W + cx, ba = al[idx] / M, ao = sa + ba * (1 - sa);
        for (c = 0; c < nc; c++) {
          var cs = smp(planes[c], y * w + x), cb = col[idx * nc + c] / M, cs2 = cs;
          if (bf && ba > 0) cs2 = (1 - ba) * cs + ba * bf(cb, cs);
          var co = (sa * cs2 + (1 - sa) * ba * cb) / ao; col[idx * nc + c] = Math.round(co * M);
        }
        al[idx] = Math.round(ao * M);
      }
    }
  });
  // thành 8 bit trên nền trắng cho PNG; ảnh gộp PSD (mặt phẳng): trắng nếu không có kênh alpha gộp
  var px = new Uint8Array(np * nc), planesOut = [], hasA = lay.neg;
  for (c = 0; c < nc + (hasA ? 1 : 0); c++) planesOut.push(new Buf(np));
  for (i = 0; i < np; i++) {
    var a = al[i] / M;
    for (c = 0; c < nc; c++) { var v = col[i * nc + c] / M, ov = v * a + (1 - a); px[i * nc + c] = Math.round(ov * 255); planesOut[c][i] = Math.round((hasA ? (a > 0 ? v : 1) : ov) * M); }
    if (hasA) planesOut[nc][i] = al[i];
  }
  var notes = [];
  if (skipped.part) notes.push(skipped.part + ' layer chỉ còn một phần phía trên (phần dưới trong suốt)');
  var kb = Object.keys(skipped.blend); if (kb.length) notes.push('chế độ hòa trộn chưa mô phỏng (dựng như Normal): ' + kb.join(', '));
  if (skipped.clip) notes.push(skipped.clip + ' layer dùng Clipping Mask (chưa áp dụng)');
  var kf = Object.keys(skipped.feat); if (kf.length) notes.push('layer chỉnh màu/hiệu ứng/smart object/fill (' + kf.join(', ') + ') không được mô phỏng');
  if (skipped.vmask) notes.push(skipped.vmask + ' layer có mặt nạ vector (chưa áp dụng)');
  if (skipped.group) notes.push('opacity của nhóm được nhân xấp xỉ vào từng layer con');
  notes.push('Fill opacity, layer style và smart filter không được mô phỏng');
  return { w: W, h: H, ch: nc, px: px, planes: planesOut, depth: r.depth, notes: notes, hasAlpha: hasA, unfaithful: kb.length + skipped.clip + kf.length + skipped.vmask > 0 };
}

/* ----- Ghi PSD ----- */
function be4(v) { var a = new Uint8Array(4); U.wbe32(a, 0, v); return a; }
function be8(v) { var a = new Uint8Array(8); U.wbe32(a, 0, Math.floor(v / 4294967296)); U.wbe32(a, 4, v >>> 0); return a; }
function be2(v) { return new Uint8Array([(v >> 8) & 255, v & 255]); }
function packRow(row) {
  var o = [], i = 0, n = row.length;
  while (i < n) { var j = i; while (j + 1 < n && row[j + 1] === row[i] && j - i < 127) j++; if (j > i) { o.push(257 - (j - i + 1), row[i]); i = j + 1; } else { var k = i; while (k + 1 < n && (k + 2 >= n || row[k + 1] !== row[k + 2]) && k - i < 127) k++; o.push(k - i); for (var t = i; t <= k; t++) o.push(row[t]); i = k + 1; } }
  return new Uint8Array(o);
}
function psdMergedBytes(planes, W, H, depth, big) { // planes: Uint8/16Array theo pixel, RLE
  var rows = [], counts = [], s16 = depth === 16, rowB = new Uint8Array(W * (s16 ? 2 : 1));
  for (var c = 0; c < planes.length; c++) for (var y = 0; y < H; y++) {
    if (s16) { for (var x = 0; x < W; x++) { var v = planes[c][y * W + x]; rowB[2 * x] = v >> 8; rowB[2 * x + 1] = v & 255; } } else { for (var x2 = 0; x2 < W; x2++) rowB[x2] = planes[c][y * W + x2]; }
    var e = packRow(rowB); rows.push(e); counts.push(e.length);
  }
  var tbl = new Uint8Array(counts.length * (big ? 4 : 2)); counts.forEach(function (n, i) { if (big) U.wbe32(tbl, i * 4, n); else { tbl[i * 2] = n >> 8; tbl[i * 2 + 1] = n & 255; } });
  return U.concat([be2(1), tbl].concat(rows));
}
function psdPlaceholder(b, l, big, label) {
  var pn = (label + ' ' + (l.pname || l.name)).replace(/[^\x20-\x7e]/g, '?').slice(0, 250), pb = new Uint8Array((1 + pn.length + 3) & ~3); pb[0] = pn.length; for (var i = 0; i < pn.length; i++) pb[1 + i] = pn.charCodeAt(i);
  var un = label + ' ' + l.name, ub = new Uint8Array(4 + un.length * 2); U.wbe32(ub, 0, un.length); for (i = 0; i < un.length; i++) { ub[4 + 2 * i] = un.charCodeAt(i) >> 8; ub[5 + 2 * i] = un.charCodeAt(i) & 255; }
  var tg = [U.concat([U.ascii('8BIM'), U.ascii('luni'), be4(ub.length + (ub.length % 2)), ub, new Uint8Array(ub.length % 2)])];
  l.blocks.forEach(function (bk) { if (!bk.cut && bk.key !== 'luni' && bk.key !== 'lyid' && bk.key !== 'lfx2' && bk.key !== 'lrFX') tg.push(b.subarray(bk.bs, bk.nx || bk.be)); });
  var extra = U.concat([be4(0), be4(0), pb].concat(tg)), rec = [new Uint8Array(16), be2(l.chans.length)];
  l.chans.forEach(function (ch) { rec.push(be2(ch.id & 0xFFFF), big ? be8(2) : be4(2)); });
  rec.push(U.ascii('8BIM'), U.ascii('norm'), new Uint8Array([l.op, 0, l.flags, 0]), be4(extra.length), extra);
  var chd = []; l.chans.forEach(function () { chd.push(be2(0)); });
  return { rec: U.concat(rec), data: U.concat(chd) };
}

function psdRebuild(b, r, lay, comp, opts) {
  var big = r.ver === 2, parts = [], depth = r.depth, supported = comp && !comp.unfaithfulBlank, i;
  var chOut = comp ? (comp.ch + (comp.hasAlpha ? 1 : 0)) : r.ch, dropRes = chOut !== r.ch;
  var hdr = U.copy(b.subarray(0, 26)); hdr[4] = 0; hdr[5] = big ? 2 : 1; for (i = 6; i < 12; i++) hdr[i] = 0; hdr[12] = chOut >> 8; hdr[13] = chOut & 255; parts.push(hdr);
  parts.push(b.subarray(26, r.cmEnd));
  var resp = []; (r.res || []).forEach(function (x) { if (x.full && !(dropRes && PSD_CHDROP[x.id])) resp.push(b.subarray(x.bs, x.be)); });
  var resB = U.concat(resp); parts.push(be4(resB.length), resB);
  // layer
  var recs = [], datas = [], nKeep = 0; r.salvaged = 0;
  lay.layers.forEach(function (l) {
    if (l.status === 'tron') { recs.push(b.subarray(l.recOff, l.recEnd)); l.chans.forEach(function (ch) { datas.push(b.subarray(ch.off, ch.off + ch.len)); }); nKeep++; }
    else if (l.partRows) { // layer chỉ còn các hàng trên cùng: cắt hộp bao, ghi lại kênh dạng RAW
      var rc = U.copy(b.subarray(l.recOff, l.recEnd)), cwid = big ? 8 : 4, rbp = rowBytes(l.w, depth), dd = []; U.wbe32(rc, 8, (l.top + l.partRows) >>> 0);
      l.chans.forEach(function (ch, k) { var base = 18 + k * (2 + cwid) + 2, data; if (ch.id >= -1) { var dc = psdDecode(b, ch.off, ch.len, l.w, l.h, depth, big); data = U.concat([be2(0), dc.px.subarray(0, l.partRows * rbp)]); } else data = b.subarray(ch.off, ch.off + ch.len); if (big) { U.wbe32(rc, base, Math.floor(data.length / 4294967296)); U.wbe32(rc, base + 4, data.length >>> 0); } else U.wbe32(rc, base, data.length); dd.push(data); });
      recs.push(rc); datas.push.apply(datas, dd); r.salvaged = (r.salvaged || 0) + 1; }
    else { var ph = psdPlaceholder(b, l, big, '[MẤT]'); recs.push(ph.rec); datas.push(ph.data); }
  });
  var cnt = lay.layers.length, body = U.concat([be2((lay.neg ? -cnt : cnt) & 0xFFFF)].concat(recs, datas)); if (body.length % 2) body = U.concat([body, new Uint8Array(1)]);
  var gm = be4(0), rest = [], key = r.layerKey, W8 = function (n) { return big ? be8(n) : be4(n); }, lmB;
  if (opts.keepRest && r.gmask && key) { gm = b.subarray(r.gmask[0], r.gmask[1]); (r.tblocks || []).forEach(function (bk) { if (!bk.cut && bk.key !== 'Lr16' && bk.key !== 'Lr32' && bk.key !== 'Layr') rest.push(b.subarray(bk.bs, bk.nx || bk.be)); }); }
  else if (opts.keepRest && !key && r.liDeclEnd && r.lmEnd >= r.liDeclEnd) rest.push(b.subarray(r.liDeclEnd, r.lmEnd));
  if (key) { var bkLen = body.length, bk2 = U.concat([U.ascii('8BIM'), U.ascii(key), W8(bkLen), body, new Uint8Array((4 - bkLen % 4) % 4)]); lmB = U.concat([W8(0), gm, bk2].concat(rest)); }
  else { lmB = U.concat([W8(body.length), body].concat(rest.length ? rest : [gm])); }
  parts.push(W8(lmB.length), lmB);
  // ảnh gộp
  var mergedB, how;
  if (opts.useOrig && r.merged && r.merged.ok && r.merged.need !== undefined && r.merged.comp <= 1) { mergedB = U.copy(b.subarray(r.merged.pos, r.merged.dataStart + r.merged.need)); how = 'orig'; if (r.merged.pos !== r.imgStart) how = 'orig'; }
  else if (comp) { mergedB = psdMergedBytes(comp.planes, r.w, r.h, depth, big); how = 'layers'; }
  else { var blank = []; for (i = 0; i < chOut; i++) blank.push(new (depth === 16 ? Uint16Array : Uint8Array)(1)); mergedB = null; how = 'blank'; }
  if (how === 'blank') { // ảnh gộp trắng (chỉ khi không dựng được): RLE của hàng toàn 255
    var rb = rowBytes(r.w, depth), row = packRow(new Uint8Array(rb).fill(255)), nrows = r.h * chOut, tbl = new Uint8Array(nrows * (big ? 4 : 2)), rows = [];
    for (i = 0; i < nrows; i++) { if (big) U.wbe32(tbl, i * 4, row.length); else { tbl[i * 2] = row.length >> 8; tbl[i * 2 + 1] = row.length & 255; } rows.push(row); }
    mergedB = U.concat([be2(1), tbl].concat(rows));
  }
  parts.push(mergedB);
  return { bytes: U.concat(parts), nKeep: nKeep, total: cnt, how: how, dropRes: dropRes };
}

function layerDesc(l, r) {
  var chs = l.chans.map(function (c) { return c.id; }).join(','), cp = {}; l.chans.forEach(function (c) { if (c.comp !== undefined) cp[({ 0: 'RAW', 1: 'RLE', 2: 'ZIP', 3: 'ZIP+dự đoán' })[c.comp] || c.comp] = 1; });
  var kind = l.lsct === 3 ? 'điểm kết thúc nhóm' : l.lsct === 1 || l.lsct === 2 ? 'nhóm' : '';
  return (l.i + 1) + '. "' + l.name + '"' + (kind ? ' [' + kind + ']' : '') + ' ' + (l.w > 0 && l.h > 0 ? l.w + '×' + l.h + ' tại (' + l.left + ',' + l.top + ')' : 'rỗng') + ', kênh [' + chs + '] ' + Object.keys(cp).join('/') + ', ' + (PSD_BLEND[l.blend] || l.blend) + ' ' + Math.round(l.op * 100 / 255) + '%' + (l.vis ? '' : ', ẨN') + (l.mask ? ', có mặt nạ' : '') + (l.status === 'tron' ? '' : ' → ' + (l.status === 'cut' ? 'BỊ CẮT' : l.status === 'mat' ? 'MẤT' : 'HỎNG') + (l.why ? ' (' + l.why + ')' : '') + (l.partRows ? ', cứu được ' + l.partRows + '/' + l.h + ' hàng trên cùng' : ''));
}

KP.formats.psd = {
  analyze: function (b, ctx) {
    var r = psdParse(b); ctx.psd = r;
    if (!r.w || !r.h) { if (r.hdrVer !== 1 && r.hdrVer !== 2) { ctx.add('loi', 'psd-ver', 'Số phiên bản PSD sai (' + r.hdrVer + ')'); return; } }
    if (r.hdrVer !== 1 && r.hdrVer !== 2 && !r.verFix) { ctx.add('loi', 'psd-ver', 'Số phiên bản PSD sai (' + r.hdrVer + ')'); return; }
    if (!r.w || !r.h || r.w > 300000 || r.h > 300000 || r.ch < 1 || r.ch > 56 || [1, 8, 16, 32].indexOf(r.depth) < 0) { ctx.add('loi', 'psd-hdr', 'Thông số đầu PSD vô lý (' + r.w + '×' + r.h + ', ' + r.ch + ' kênh, ' + r.depth + ' bit)', 'Đầu file bị ghi đè.'); return; }
    if (r.ver === 1 && (r.w > 30000 || r.h > 30000)) ctx.add('loi', 'psd-hdr', 'Kích thước ' + r.w + '×' + r.h + ' vượt giới hạn PSD (30000), có thể là PSB bị ghi sai số phiên bản');
    if (r.verFix) ctx.add('loi', 'psd-ver', 'Số phiên bản ở đầu file (' + r.hdrVer + ') không khớp cấu trúc: file thật là ' + (r.ver === 2 ? 'PSB (độ dài 8 byte)' : 'PSD (độ dài 4 byte)'), 'Chỉ cần sửa 2 byte phiên bản; các khối sau đọc được khi dùng đúng phiên bản.');
    ctx.add('ok', 'psd-hdr', (r.ver === 2 ? 'PSB' : 'PSD') + ' ' + r.w + '×' + r.h + ', ' + (MODES[r.mode] || 'mode ' + r.mode) + ', ' + r.depth + ' bit, ' + r.ch + ' kênh');
    // khối: Color Mode Data
    if (r.cut === 'cm') ctx.add('loi', 'psd-cut', 'Color Mode Data: cụt (vượt file)', 'File bị cắt rất sớm; từ đây không còn dữ liệu nào.');
    else if (r.cmLen !== undefined) ctx.add(r.mode === 2 && r.cmLen !== 768 ? 'loi' : 'ok', 'psd-cm', 'Color Mode Data: nguyên vẹn (' + r.cmLen + ' byte' + (r.mode === 2 ? ', bảng màu Indexed' : '') + ')');
    // Image resources
    if (r.cut === 'ir') ctx.add('loi', 'psd-cut', 'Image Resources: cụt (mục dài hơn phần file còn lại)', 'Các layer nằm sau mục này nên không còn.');
    else if (r.res) { var ids = r.res.map(function (x) { return x.id; }); ctx.add(r.resBad ? 'loi' : 'ok', 'psd-res', 'Image Resources: ' + (r.resBad ? 'có mục hỏng/cụt, đọc được ' : '') + r.res.length + ' mục (id ' + ids.join(', ') + ')', r.resBad ? 'Cấu trúc resources lệch ở byte ' + r.resEnd + '.' : ''); }
    // Layer and mask
    var lay = r.lay;
    if (lay && lay.count) {
      var n = lay.layers.length, good = lay.nGood, list = lay.layers.map(function (l) { return layerDesc(l, r); });
      if (lay.neg) list.unshift('(số layer âm: ảnh gộp có kênh trong suốt)');
      var detail = list.slice(0, 60).join('\n') + (list.length > 60 ? '\n… (' + (list.length - 60) + ' layer nữa)' : '');
      var allOk = good === lay.count && lay.recsOk && lay.dataComplete;
      if (allOk) ctx.add('ok', 'psd-layer', 'Layer: ' + lay.count + ' layer, tất cả đọc trọn' + (r.layerKey ? ' (trong khối ' + r.layerKey + ')' : ''), detail);
      else ctx.add('loi', 'psd-layer', 'Layer: đọc trọn ' + good + '/' + lay.count + ' layer' + (lay.bad ? ' (' + lay.bad + ')' : ''), 'Layer nằm cuối (trên cùng) mất trước. ' + (n < lay.count ? 'Chỉ còn tên/hộp bao của ' + n + ' layer.' : '') + '\n' + detail);
    } else if (r.lmLen === 0 || (lay && !lay.count)) ctx.add('info', 'psd-layer', 'Không có layer (ảnh phẳng, hoặc layer đã mất)');
    if (r.lenBad === 'li') ctx.add('loi', 'psd-len', 'Độ dài khối Layer Info ghi ' + U.fmtSize(r.liDeclEnd - r.liStart) + ' nhưng dữ liệu layer thực dài ' + U.fmtSize(r.lay.dataEnd - r.liStart), 'Độ dài khối bị ghi sai: Photoshop sẽ đọc lệch và báo lỗi.');
    if (r.lenBad === 'li0') ctx.add('loi', 'psd-len', 'Độ dài khối Layer Info ghi 0 nhưng sau đó còn ' + r.lay.count + ' layer nguyên vẹn', 'Photoshop sẽ coi file không có layer và bỏ qua toàn bộ layer. Công cụ ghi lại độ dài đúng.');
    if (r.lenBad === 'lm') ctx.add('loi', 'psd-len', 'Độ dài mục Layer and Mask Info ghi sai (ảnh gộp thật bắt đầu ở byte ' + r.imgStart + ')', 'Khối đọc đúng sẽ nằm ở vị trí khác với độ dài ghi trong file.');
    r.errs.forEach(function (e) { ctx.add('loi', 'psd-cut', e, r.cut === 'lm' ? (r.lay && r.lay.layers.length ? 'File bị cắt khi lưu; công cụ đọc được ' + r.lay.nGood + ' layer trọn vẹn và sẽ dựng lại PSD từ chúng.' : 'Các layer nằm ở đây: file bị cắt cụt khi lưu nên LAYER mất/thiếu.') : 'Phần ảnh gộp (xem trước đầy đủ) không còn để trích.'); });
    if (!r.errs.length && !r.lenBad && !r.verFix && !(lay && lay.count && !(lay.nGood === lay.count && lay.recsOk && lay.dataComplete))) ctx.add('ok', 'psd-cau-truc', 'Các mục (màu, resources, layer, ảnh gộp) khớp độ dài file');
    if (r.merged && r.merged.ok) ctx.add('ok', 'psd-gop', 'Ảnh gộp (Image Data): nguyên vẹn, ' + ({ 0: 'RAW', 1: 'RLE', 2: 'ZIP', 3: 'ZIP+dự đoán' }[r.merged.comp]));
    var tz = U.zeroRun(b, true); if (tz > 1024) ctx.add('loi', 'psd-0', 'Đuôi ' + U.fmtSize(tz) + ' toàn số 0: lưu bị gián đoạn', 'Photoshop thường chỉ báo "ảnh gộp không hợp lệ"; thử mở bằng Photoshop mới hơn hoặc Affinity/GIMP/Paint.NET để lấy layer.');
    if (r.thumb) ctx.add('ok', 'psd-tn', 'Còn ảnh thu nhỏ nhúng (thumbnail)' + (r.thumbBGR ? ' kiểu Photoshop 4.0: đỏ và lam bị đảo' : ''));
    if (r.noReal) ctx.add('info', 'psd-khong-gop', 'File được lưu KHÔNG kèm ảnh gộp thật (tắt "Maximize Compatibility")', 'Phần mềm chỉ đọc ảnh gộp sẽ thấy trắng; nội dung nằm ở các layer. Mở bằng Photoshop rồi Save As với Maximize Compatibility.');
    if (r.mode !== 3 && r.mode !== 1 && r.mode !== 4) ctx.add('info', 'psd-mode', 'Chế độ màu ' + (MODES[r.mode] || r.mode) + ': công cụ chưa trích được ảnh gộp, dùng thumbnail');
    if (r.depth === 32) ctx.add('info', 'psd-32', 'Ảnh 32 bit/kênh: chưa trích ảnh gộp, dùng thumbnail');
    ctx.meta.chiDoc = !!r.cut;
  },
  repair: function (b, ctx, out) {
    var r = ctx.psd; if (!r || !r.w || [1, 2].indexOf(r.ver) < 0 || [1, 8, 16, 32].indexOf(r.depth) < 0 || r.w > 300000 || r.h > 300000) return; var acts = [], big = r.ver === 2, lay = r.lay, stem = U.stem(ctx.name), notes = [];
    var tailZero = U.zeroRun(b, true) > 1024, layerBad = lay && lay.count && !(lay.nGood === lay.count && lay.recsOk && lay.dataComplete), structBad = !!(r.cut || r.lenBad || r.verFix || layerBad || r.errs.length);
    if (!structBad && !tailZero) return;
    var gopDoc = r.merged && r.merged.ok && !r.cut, mergedOk = gopDoc && !r.noReal, ext = big ? '.psb' : '.psd';
    // (1) ảnh gộp có sẵn nguyên vẹn
    if (mergedOk) { var c = psdComposite(b, r); if (c) { out.push({ name: stem + '.anh-gop.png', bytes: KP.png.encode(c.w, c.h, c.ch, c.px), mota: 'Ảnh gộp (flatten) đọc nguyên từ file, không có layer', tin: 90 }); acts.push('Giải mã ảnh gộp ' + r.w + '×' + r.h + ' (' + ({ 0: 'thô', 1: 'RLE', 2: 'ZIP', 3: 'ZIP' }[r.merged.comp]) + ') ra PNG để xem; PNG này không có layer.'); } }
    // (2) layer đọc được → dựng lại PSD hợp lệ
    var psdDone = false;
    if (lay && lay.count && lay.layers.length) {
      var good = lay.nGood, total = lay.count, comp = null, canComp = (r.mode === 3 || r.mode === 1) && (r.depth === 8 || r.depth === 16);
      if ((good > 0 || lay.layers.some(function (l) { return l.partRows; })) && canComp) { try { comp = psdCompose(b, r, lay); } catch (e) { comp = null; } }
      var useOrig = mergedOk && r.merged.comp <= 1 && !r.cut, keepRest = !r.cut && !r.lenBad && !layerBad;
      var anyPart = lay.layers.some(function (l) { return l.partRows; });
      if (good > 0 || useOrig || anyPart) {
        var rb2 = null; try { rb2 = psdRebuild(b, r, lay, useOrig ? null : comp, { useOrig: useOrig, keepRest: keepRest }); } catch (e2) { acts.push('Dựng lại PSD gặp lỗi: ' + e2.message); }
        if (rb2) {
          var salv = r.salvaged || 0, lost = total - good - salv, frac = total ? (good + salv * 0.5) / total : 1, tin;
          if (rb2.how === 'orig') tin = (lost + salv) ? Math.round(25 + 35 * frac) : 85;
          else if (rb2.how === 'layers') tin = (lost + salv) ? Math.round(15 + 45 * frac) : (comp && comp.unfaithful ? 55 : 70);
          else tin = Math.round(15 + 35 * frac);
          var desc = 'PSD dựng lại: ' + good + '/' + total + ' layer đọc trọn' + (salv ? ', ' + salv + ' layer chỉ cứu được các hàng trên cùng' : '') + (lost ? ', ' + lost + ' layer mất giữ chỗ rỗng "[MẤT]"' : '') + '; ảnh gộp ' + (rb2.how === 'orig' ? 'giữ nguyên từ file' : rb2.how === 'layers' ? 'dựng lại từ các layer' : 'để TRẮNG (không dựng được)');
          out.push({ name: stem + '.khoi-phuc' + ext, bytes: rb2.bytes, mota: desc, tin: tin });
          acts.push(desc + '. Độ dài các khối đã ghi lại khớp; ' + (r.verFix ? 'đã sửa số phiên bản về ' + (big ? 'PSB' : 'PSD') + '. ' : '') + (rb2.dropRes ? 'Đã bỏ các resource tên kênh alpha cũ. ' : '') + (keepRest ? '' : 'Các khối phụ sau layer (mặt nạ toàn cục, pattern…) không giữ được. ') + 'Bản này CHƯA mở thử bằng Photoshop thật.');
          if (lost + salv) acts.push('Layer mất/hỏng (thường nằm cuối danh sách = trên cùng): ' + lay.layers.filter(function (l) { return l.status !== 'tron'; }).map(function (l) { return '"' + l.name + '"' + (l.partRows ? ' (một phần)' : ''); }).join(', ') + '.');
          if (lay.count > lay.layers.length) acts.push('Còn ' + (lay.count - lay.layers.length) + ' layer nữa chỉ biết số lượng, không còn tên (bản ghi cụt).');
          psdDone = true; r.rebuilt = rb2.bytes;
          if (comp && !mergedOk) { out.push({ name: stem + '.anh-gop-dung-lai.png', bytes: KP.png.encode(comp.w, comp.h, comp.ch, comp.px), mota: 'Ảnh phẳng DỰNG LẠI từ ' + good + '/' + total + ' layer (xem nhanh, không phải ảnh gộp gốc)', tin: (lost + salv) ? Math.round(15 + 40 * frac) : (comp.unfaithful ? 50 : 65) }); acts.push('Dựng ảnh phẳng từ ' + good + ' layer đọc trọn' + (salv ? ' + ' + salv + ' layer một phần' : '') + ' (xếp dưới lên trên, nền trắng) ra PNG.'); notes = comp.notes; }
          else if (!comp && !mergedOk) acts.push('Không dựng được ảnh gộp từ layer (chế độ màu ' + (MODES[r.mode] || r.mode) + ' / ' + r.depth + ' bit chưa hỗ trợ): ảnh gộp trong PSD mới để trắng, Photoshop vẫn mở được các layer.');
        }
      }
      if (notes.length) acts.push('Giới hạn khi dựng ảnh gộp: ' + notes.join('; ') + '.');
      acts.push('Danh sách layer:\n' + lay.layers.map(function (l) { return layerDesc(l, r); }).join('\n'));
    }
    // (2b) chỉ sai số phiên bản, không layer
    if (!psdDone && r.verFix && gopDoc) { var fx = U.copy(b); fx[4] = 0; fx[5] = big ? 2 : 1; out.push({ name: stem + '.khoi-phuc' + ext, bytes: fx, mota: 'Bản sao đã vá số phiên bản ' + (big ? 'PSB' : 'PSD'), tin: 80 }); acts.push('Sửa 2 byte phiên bản ở đầu file cho khớp cấu trúc thật.'); }
    // (3) ảnh phẳng cụt như bản cũ
    if (r.cut === 'img' && r.comp === 0 && r.dataStart && r.depth === 8 && (r.mode === 3 || r.mode === 1) && r.ch >= (r.mode === 3 ? 3 : 1) && r.w * r.h <= 120e6 && !(lay && lay.count)) {
      var chn = r.mode === 3 ? 3 : 1, ps0 = r.w * r.h, okRows = Math.max(0, Math.min(r.h, Math.floor((b.length - r.dataStart - (chn - 1) * ps0) / r.w)));
      if (okRows === 0 && chn === 3) { var g0 = Math.min(r.h, Math.floor((b.length - r.dataStart) / r.w)); if (g0 > 0) { out.push({ name: stem + '.chi-kenh-do.png', bytes: KP.png.encode(r.w, g0, 1, U.copy(b.subarray(r.dataStart, r.dataStart + r.w * g0))), mota: 'Chỉ còn kênh màu đầu (đỏ) của ' + g0 + '/' + r.h + ' hàng, hiện thành ảnh xám', tin: Math.round(10 + 25 * g0 / r.h) }); acts.push('PSD thô bị cắt sớm: chỉ cứu được kênh đỏ (ảnh xám).'); } }
      if (okRows > 0) { var px0 = new Uint8Array(r.w * okRows * chn); for (var k0 = 0, np0 = r.w * okRows; k0 < np0; k0++) for (var c0 = 0; c0 < chn; c0++) px0[k0 * chn + c0] = b[r.dataStart + c0 * ps0 + k0]; out.push({ name: stem + '.anh-gop-con-lai.png', bytes: KP.png.encode(r.w, okRows, chn, px0), mota: 'Ảnh gộp PSD còn ' + okRows + '/' + r.h + ' hàng (phần cuối file bị mất), không có layer', tin: Math.round(30 + 60 * okRows / r.h) }); acts.push('PSD thô bị cắt đuôi: giải ảnh gộp được ' + okRows + '/' + r.h + ' hàng đủ cả kênh màu ra PNG.'); }
    }
    if (!(lay && lay.count) && r.comp === 1 && (r.cut === 'img' || (r.merged && r.merged.bad))) { var pr = psdMergedRleRows(b, r); if (pr && (pr.rows < r.h || pr.onlyRed)) { if (pr.onlyRed) { out.push({ name: stem + '.chi-kenh-do.png', bytes: KP.png.encode(r.w, pr.rows, 1, pr.px), mota: 'Chỉ còn kênh màu đầu (đỏ) của ' + pr.rows + '/' + r.h + ' hàng, hiện thành ảnh xám (các kênh xanh lá/lam đã mất)', tin: Math.round(10 + 25 * pr.rows / r.h) }); acts.push('Ảnh gộp RLE: chỉ cứu được kênh đỏ (ảnh xám), kênh xanh lá/lam mất.'); } else { out.push({ name: stem + '.anh-gop-con-lai.png', bytes: KP.png.encode(r.w, pr.rows, pr.nc, pr.px), mota: 'Ảnh gộp PSD (RLE) còn ' + pr.rows + '/' + r.h + ' hàng đầu đọc được, không có layer', tin: Math.round(30 + 60 * pr.rows / r.h) }); acts.push('Ảnh gộp RLE hỏng/cụt: giải được ' + pr.rows + '/' + r.h + ' hàng đầu đủ cả kênh màu ra PNG.'); } } }
    // (4) thumbnail nhúng (chất lượng thấp)
    if (r.thumb && !psdDone || (r.thumb && !mergedOk)) { var tb = U.copy(r.thumb), ta = null, tr = null; try { ta = KP.analyze(tb, 'thu-nho.jpg'); if (ta.suckhoe !== 'tot') { var rr = KP.repair(tb, 'thu-nho.jpg', ta); tr = rr && rr[0]; } } catch (e3) { ta = null; }
      if (ta && ta.suckhoe === 'tot') { out.push({ name: stem + '.thu-nho.jpg', bytes: tb, mota: 'Ảnh thu nhỏ nhúng trong PSD (độ phân giải thấp, chỉ để nhận diện)' + (r.thumbBGR ? '; kiểu Photoshop 4.0 nên đỏ/lam bị đảo' : ''), tin: 40 }); acts.push('Trích thumbnail nhúng (thấp, thường ≤ 256 px).'); }
      else if (tr) { out.push({ name: stem + '.thu-nho.jpg', bytes: tr.bytes, mota: 'Ảnh thu nhỏ nhúng trong PSD (đã sửa phần hỏng)', tin: Math.min(30, tr.tin || 30) }); acts.push('Thumbnail nhúng bị hỏng, đã sửa lại phần đọc được.'); } }
    if (!out.length && r.cut) { var cs = KP.carveJpegs(b, 2, 1); if (cs.length) { out.push({ name: stem + '.anh-nhung.jpg', bytes: cs[0].bytes, mota: 'Ảnh JPEG nhúng lớn nhất', tin: 45 }); acts.push('Tìm thấy ảnh JPEG nhúng và lấy ra.'); } }
    if (out.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
    else if (lay && lay.layers && lay.layers.length) { out.actions = (out.actions || []).concat(['Không dựng lại được file; danh sách layer còn đọc được:\n' + lay.layers.map(function (l) { return layerDesc(l, r); }).join('\n')]); }
  }
};

/* ===== TIFF / RAW ===== */
function tiffIFD(b) {
  var le = b[0] === 0x49, rd16 = function (o) { return le ? U.u16(b, o) : U.be16(b, o); }, rd32 = function (o) { return le ? U.u32(b, o) : U.be32(b, o); };
  var off = rd32(4), tags = {}, n = 0, errs = [];
  if (off + 2 > b.length || off < 8) { errs.push('offset IFD0 (' + off + ') ngoài file'); return { le: le, tags: tags, errs: errs, ifdBad: true }; }
  var cnt = rd16(off); if (cnt > 500 || off + 2 + cnt * 12 > b.length) { errs.push('IFD0 báo ' + cnt + ' thẻ nhưng vượt file'); return { le: le, tags: tags, errs: errs, ifdBad: true }; }
  for (var i = 0; i < cnt; i++) {
    var o = off + 2 + i * 12, tag = rd16(o), type = rd16(o + 2), c = rd32(o + 4), sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 8: 2, 9: 4, 10: 8, 12: 8, 16: 8 }[type] || 1, total = sz * c, vo = total <= 4 ? o + 8 : rd32(o + 8), vals = [];
    if (total > 4 && vo + total > b.length) { tags[tag] = { count: c, trunc: true, off: vo }; continue; }
    if ((type === 3 || type === 4) && c <= 200000) for (var k = 0; k < c; k++) vals.push(type === 3 ? rd16(vo + 2 * k) : rd32(vo + 4 * k));
    tags[tag] = { type: type, count: c, vals: vals, off: vo };
  }
  return { le: le, tags: tags, errs: errs, next: rd32(off + 2 + cnt * 12) };
}
KP.formats.tif = {
  analyze: function (b, ctx) {
    var t = tiffIFD(b); ctx.tif = t; errs(t);
    function errs(t) { t.errs.forEach(function (e) { ctx.add('loi', 'tif-ifd', e, 'Thư mục thẻ TIFF (IFD) hỏng/ngoài file: file bị cắt hoặc đầu bị ghi đè.'); }); }
    if (t.ifdBad) return;
    var g = function (k) { return t.tags[k] && t.tags[k].vals ? t.tags[k].vals[0] : null; }, w = g(256), h = g(257), bps = t.tags[258] && t.tags[258].vals && t.tags[258].vals[0], comp = g(259), so = t.tags[273], bc = t.tags[279];
    t.info = { w: w, h: h, bps: bps, comp: comp, spp: g(277) || 1, photo: g(262), planar: g(284) || 1 };
    if (w && h) ctx.add('ok', 'tif-kt', w + '×' + h + ', ' + (bps || '?') + ' bit, nén ' + ({ 1: 'không', 5: 'LZW', 7: 'JPEG', 8: 'Deflate', 32773: 'PackBits' }[comp] || comp));
    if (so && so.vals && bc && bc.vals) { var maxEnd = 0; so.vals.forEach(function (o, i) { var e = o + (bc.vals[i] || 0); if (e > maxEnd) maxEnd = e; }); t.maxEnd = maxEnd; if (maxEnd > b.length) { var have = 0; so.vals.forEach(function (o, i) { if (o + bc.vals[i] <= b.length) have++; }); t.stripsHave = have; ctx.add('loi', 'tif-cut', 'Dữ liệu ảnh TIFF thiếu ' + U.fmtSize(maxEnd - b.length) + ' (' + have + '/' + so.vals.length + ' dải còn đủ)', 'File bị cắt cụt.'); } else ctx.add('ok', 'tif-strips', 'Các dải dữ liệu nằm trọn trong file'); }
    else if (!so && !t.tags[324]) ctx.add('info', 'tif-ds', 'Không tìm thấy dải/ô dữ liệu thông thường (định dạng đặc biệt/RAW)');
    var pv = KP.carveJpegs(b, 8, 5); ctx.tifPv = pv;
    if (ctx.det.id === 'raw') { var sp = 0, cutJ = 0, tries = 0; while (tries++ < 12 && (sp = U.indexOf(b, [0xFF, 0xD8, 0xFF], sp + 3)) > 0) { var jr = KP.jpegScan(b, sp); if (jr.scans && !jr.eoi && jr.w >= 100 && KP.dauJpegSach(b, sp)) { cutJ++; ctx.meta.rawCutJpeg = jr.w + '×' + jr.h; } } if (cutJ) ctx.add('loi', 'raw-cut', 'Ảnh JPEG nhúng bị cắt cụt giữa chừng (' + ctx.meta.rawCutJpeg + ') → file RAW bị thiếu phần cuối', 'RAW hay chứa ảnh xem trước lớn nhất ở cuối file; phần dữ liệu RAW chính (điểm ảnh thô) thường cũng nằm đây và đã mất.'); } if (pv.length && ctx.det.id === 'raw') ctx.add('ok', 'raw-pv', 'Còn ' + pv.length + ' ảnh JPEG nhúng (xem trước), lớn nhất ' + pv[0].w + '×' + pv[0].h);
    if (ctx.det.id === 'raw') { var mk = t.tags[271]; ctx.add('info', 'raw-note', 'Ảnh RAW: công cụ không giải mã điểm ảnh RAW. Nếu file RAW hỏng, ảnh xem trước JPEG nhúng thường vẫn cứu được.'); }
  },
  repair: function (b, ctx, out) {
    var t = ctx.tif, acts = []; if (!t) return;
    var isRaw = ctx.det.id === 'raw', damaged = ctx.findings.some(function (f) { return f.nivel === 'loi'; });
    if (isRaw && (damaged || true) && ctx.tifPv && ctx.tifPv.length && damaged) { ctx.tifPv.slice(0, 2).forEach(function (p, i) { out.push({ name: U.stem(ctx.name) + '.xem-truoc-' + (i + 1) + '.jpg', bytes: p.bytes, mota: 'Ảnh JPEG nhúng ' + p.w + '×' + p.h, tin: 65 }); }); acts.push('Lấy ảnh JPEG xem trước nhúng trong RAW.'); }
    var i0 = t.info;
    if (!isRaw && damaged && i0 && t.maxEnd > b.length && i0.comp === 1 && i0.bps === 8 && i0.planar === 1 && [1, 3, 4].indexOf(i0.spp) >= 0 && t.tags[273] && t.tags[279]) {
      var spp = i0.spp, rb = i0.w * spp, rows = t.tags[278] ? t.tags[278].vals[0] : i0.h, so = t.tags[273].vals, bc = t.tags[279].vals, px = new Uint8Array(rb * i0.h), got = 0;
      for (var s = 0; s < so.length; s++) { var avail = Math.min(bc[s], Math.max(0, b.length - so[s])); var take = Math.floor(avail / rb) * rb; if (take <= 0) break; px.set(b.subarray(so[s], so[s] + take), s * rows * rb); got += take / rb; if (avail < bc[s]) break; }
      if (got > 0) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.png', bytes: KP.png.encode(i0.w, got, spp, px.subarray(0, got * rb)), mota: 'TIFF còn ' + got + '/' + i0.h + ' hàng, xuất PNG', tin: Math.round(30 + 60 * got / i0.h) }); acts.push('Đọc các dải TIFF không nén còn nguyên (' + got + '/' + i0.h + ' hàng) và xuất PNG.'); }
    }
    if (out.length) { out.actions = (out.actions || []).concat(acts); out.partial = true; }
  }
};
KP.formats.raw = KP.formats.tif;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* "File này do phần mềm nào, đời nào ghi ra, mở bằng gì" – CHỈ ĐỌC, chỉ thêm một dòng thông tin vào kết quả phân tích.
   Nguồn (tra 22.12.2026):
   - Mã DWG/DXF: https://en.wikipedia.org/wiki/AutoCAD_version_history ;
     https://help.autodesk.com/cloudhelp/2021/CHS/AutoCAD-DXF/files/GUID-A85E8E67-27CD-4C59-BE61-4DC9FADBE74A.htm
   - DWG TrueView (miễn phí, đổi đời DWG): https://www.autodesk.com/products/dwg-trueview/overview
   - ODA File Converter: https://www.opendesign.com/guestfiles/oda_file_converter
   - SKP: đầu file FF FE FF + chuỗi {chính.phụ.build}; từ 2021 là gói ZIP: https://github.com/hew3d/openskp ,
     https://dev.to/erechnung-ki/a-skp-file-wont-open-check-the-version-header-before-you-downgrade-or-export-4lb ;
     năm của bản 6/7/8: https://en.wikipedia.org/wiki/SketchUp ; định dạng không theo đời:
     https://help.sketchup.com/en/sketchup/saving-model ; Viewer desktop đã ngừng:
     https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop
   - PSD resource 1033/1036/1057: https://www.adobe.com/devnet-apps/photoshop/fileformatashtml/index.html ;
     năm phát hành: https://gist.github.com/msikma/04bfae8670300a12c55937c3b61d670a
   - Revit không lưu lùi: https://autodesk.com/support/technical/article/Backwards-compatibility-of-Revit-with-earlier-releases-of-the-software ;
     nâng cấp: https://forums.autodesk.com/t5/community-blog-aec-english/how-to-safely-update-revit-files-from-previous-versions/ba-p/13419132 ;
     Autodesk Viewer chỉ nhận RVT 2015+: https://www.autodesk.com/viewers
   - Số đời 3DM (1..5, 50): https://developer.rhino3d.com/api/rhinocommon/rhino.fileio.binaryarchivereader/archive3dmversion ;
     mở/lưu đời cũ: https://docs.mcneel.com/rhino/8/help/en-us/fileio/rhino_3dm_import_export.htm ;
     bản thử 90 ngày: https://www.rhino3d.com/download/
   SUY LUẬN (không tìm được nguồn chính thức): năm phát hành Rhino; SKP 13..20 = 2013..2020; phần mềm đời mới mở file đời cũ
   của SketchUp/Photoshop/AutoCAD; DXF thiếu $ACADVER là R12 trở xuống. */

var COPY = 'Luôn làm trên BẢN SAO; giữ nguyên file gốc.';
var L = {
  trueview: { ten: 'DWG TrueView (Autodesk, miễn phí)', url: 'https://www.autodesk.com/products/dwg-trueview/overview' },
  oda: { ten: 'ODA File Converter (miễn phí)', url: 'https://www.opendesign.com/guestfiles/oda_file_converter' },
  skpSave: { ten: 'SketchUp Help: lưu mô hình', url: 'https://help.sketchup.com/en/sketchup/saving-model' },
  skpViewer: { ten: 'SketchUp Viewer desktop đã ngừng', url: 'https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop' },
  rvtLui: { ten: 'Autodesk: Revit không lưu lùi đời', url: 'https://autodesk.com/support/technical/article/Backwards-compatibility-of-Revit-with-earlier-releases-of-the-software' },
  adViewers: { ten: 'Autodesk Viewers', url: 'https://www.autodesk.com/viewers' },
  rhinoTai: { ten: 'Rhino (thử 90 ngày)', url: 'https://www.rhino3d.com/download/' },
  rhinoMo: { ten: 'McNeel: mở/lưu 3DM đời cũ', url: 'https://docs.mcneel.com/rhino/8/help/en-us/fileio/rhino_3dm_import_export.htm' }
};

var CAD = {
  AC1002: ['AutoCAD R2.5'], AC1003: ['AutoCAD R2.6'], AC1004: ['AutoCAD R9'], AC1006: ['AutoCAD R10'], AC1009: ['AutoCAD R11/R12'],
  AC1012: ['AutoCAD R13'], AC1014: ['AutoCAD R14', '1997'], AC1015: ['AutoCAD 2000/2000i/2002', '1999–2001'],
  AC1018: ['AutoCAD 2004/2005/2006', '2003–2005'], AC1021: ['AutoCAD 2007/2008/2009', '2006–2008'],
  AC1024: ['AutoCAD 2010/2011/2012', '2009–2011'], AC1027: ['AutoCAD 2013–2017', '2012–2016'], AC1032: ['AutoCAD 2018 trở lên', '2017 trở đi']
};
function cad(ma, loai) {
  var v = CAD[ma]; if (!v) return null;
  return { phanMem: v[0], phienBan: ma, nam: v[1] || '', motChieu: false,
    ghiChu: 'Đây là đời của ĐỊNH DẠNG ' + loai + '; phần mềm CAD khác cũng có thể đã ghi ra đời này.',
    cachMo: 'AutoCAD đời hiện tại mở được file đời cũ (suy luận). Không có AutoCAD: dùng DWG TrueView để xem/đổi đời, hoặc ODA File Converter để đổi DWG/DXF hàng loạt. ' + COPY,
    lienKet: [L.trueview, L.oda] };
}

function skp(b, ctx) {
  var v = /\{(\d+)\.(\d+)\.(\d+)\}/.exec(U.utf16le(b, 0, 160)); if (!v) return null;
  var m = +v[1], nam = { 6: 2007, 7: 2008, 8: 2010 }[m] || (m >= 13 ? 2000 + m : '');
  return { phanMem: 'SketchUp ' + (m >= 13 ? 2000 + m : m), phienBan: v[1] + '.' + v[2] + '.' + v[3], nam: String(nam), motChieu: m < 21,
    ghiChu: ctx.ext === 'skb' ? 'Đuôi .skb là bản sao lưu SketchUp tự tạo: chép ra và đổi đuôi bản sao thành .skp.' : '',
    cachMo: (m >= 21 ? 'Định dạng từ 2021 không theo đời: các bản SketchUp còn được hỗ trợ mở lẫn nhau. Bản 2020 trở về trước không mở được.'
      : 'SketchUp đời hiện tại mở được mô hình đời cũ (suy luận). Lưu đè bằng bản mới sẽ chuyển sang định dạng mới, máy còn bản cũ có thể không mở lại được: Save As ra tên khác.') +
      ' Phần mềm SketchUp Viewer cho máy tính đã ngừng phát hành từ 22/04/2025. ' + COPY,
    lienKet: [L.skpSave, L.skpViewer] };
}

/* Photoshop: resource 1057 (tên phần mềm đọc/ghi) và 1060 (XMP: CreatorTool, ngày) */
var PSNAM = [[/CS6/, 2012], [/CS5\.1/, 2011], [/CS5/, 2010], [/CS4/, 2008], [/CS3/, 2007], [/CS2/, 2005], [/CS(?![0-9])/, 2003], [/Photoshop 7\.0/, 2002], [/(20[0-3]\d)/, 0], [/CC(?![0-9])/, 2013]];
function psNam(s) { for (var i = 0; i < PSNAM.length; i++) { var m = PSNAM[i][0].exec(s); if (m) return PSNAM[i][1] || +m[1]; } return ''; }
function uni(b, o, end) { // chuỗi Unicode kiểu PSD: 4 byte số ký tự + UTF-16BE
  if (o + 4 > end) return null; var n = U.be32(b, o), s = ''; o += 4; if (n > 4096 || o + 2 * n > end) return null;
  for (var i = 0; i < n; i++) { var c = (b[o + 2 * i] << 8) | b[o + 2 * i + 1]; if (c) s += String.fromCharCode(c); }
  return { s: s, o: o + 2 * n };
}
function psd(b, ctx) {
  var r = ctx.psd; if (!r) return null;
  var ghi = '', doc = '', tool = '', tao = '', sua = '';
  (r.res || []).forEach(function (x) {
    if (!x.full) return;
    if (x.id === 1057 && x.len > 9) { var w = uni(b, x.off + 5, x.off + x.len); if (w) { ghi = w.s; var d = uni(b, w.o, x.off + x.len); if (d) doc = d.s; } }
    if (x.id === 1060) {
      var t = U.latin1(b.subarray(x.off, x.off + Math.min(x.len, 200000)));
      function lay(k) { var m = new RegExp(k + '(?:="|>)([^"<]{1,80})').exec(t); return m ? m[1] : ''; }
      tool = lay('CreatorTool'); tao = lay('CreateDate').slice(0, 10); sua = lay('ModifyDate').slice(0, 10);
    }
  });
  var luu = doc || ghi, ten = luu || tool;
  var khung = (r.ver === 2 ? 'PSB' : 'PSD') + ' ' + r.depth + ' bit';
  var chung = { phienBan: khung, motChieu: false, lienKet: [],
    cachMo: 'Photoshop đời hiện tại mở được PSD/PSB đời cũ (suy luận). Font và plugin đời cũ có thể thiếu; khi Photoshop hỏi cập nhật lớp chữ, hãy Save As ra tên khác. ' + COPY };
  if (!ten) {
    chung.phanMem = 'Photoshop hoặc phần mềm ghi PSD khác (file không ghi tên)'; chung.nam = '';
    chung.ghiChu = 'Không có thông tin phiên bản (resource 1057/XMP): có thể là Photoshop rất cũ hoặc phần mềm khác (suy luận).';
    return chung;
  }
  chung.phanMem = ten; chung.nam = String(psNam(ten) || '');
  chung.ghiChu = [tool && tool !== ten ? 'Tạo ban đầu bằng ' + tool + '.' : '', tao ? 'Ngày tạo ' + tao + '.' : '', sua ? 'Sửa lần cuối ' + sua + '.' : ''].filter(Boolean).join(' ');
  return chung;
}

function rvt(b, ctx) {
  var o = ctx.meta.revit; if (!o || !o.nam) return null;
  var cu = +o.nam < 2015;
  return { phanMem: 'Revit ' + o.nam, phienBan: o.build || '', nam: String(o.nam), motChieu: true, ghiChu: '',
    cachMo: 'Mở bằng Revit ' + o.nam + ' hoặc mới hơn. CẢNH BÁO: Revit bản mới sẽ NÂNG CẤP file và KHÔNG lưu lùi được: chỉ mở BẢN SAO, tích "Audit". Nên nâng qua từng đời trung gian nếu có. ' +
      (cu ? 'Autodesk Viewer trên web chỉ nhận RVT từ 2015 nên không xem được file này.' : 'Có thể xem (không sửa) bằng Autodesk Viewer trên web; chỉ tải lên khi được phép chia sẻ file.'),
    lienKet: [L.rvtLui, L.adViewers] };
}

function r3dm(b) {
  if (U.str(b, 0, 24) !== '3D Geometry File Format ') return null;
  var v = parseInt(U.str(b, 24, 8), 10); if (!(v > 0)) return null;
  var doi = v >= 50 ? v / 10 : v, nam = { 1: 1998, 2: 2001, 3: 2002, 4: 2007, 5: 2012, 6: 2018, 7: 2020, 8: 2023 }[doi] || '';
  return { phanMem: 'Rhino ' + doi, phienBan: 'định dạng ' + v, nam: String(nam), motChieu: false, ghiChu: nam ? 'Năm phát hành là suy luận.' : '',
    cachMo: 'Rhino đời hiện tại mở được mọi 3DM đời trước và lưu lùi được (trừ đời 1.x), nhưng lưu lùi có thể mất dữ liệu đời mới. ' + COPY,
    lienKet: [L.rhinoMo, L.rhinoTai] };
}

/* Trả { phanMem, phienBan, nam, cachMo, motChieu, ghiChu, lienKet } hoặc null nếu không biết */
KP.phienBan = function (b, loai, ctx) {
  if (loai === 'dwg') return cad(U.str(b, 0, 6), 'DWG');
  if (loai === 'dxf') {
    var m = /\$ACADVER[\s\S]{0,12}?(AC10\d\d)/.exec(U.latin1(b.subarray(0, 8192)));
    return m ? cad(m[1], 'DXF') : null;
  }
  if (loai === 'skp') return skp(b, ctx);
  if (loai === 'psd') return psd(b, ctx);
  if (loai === 'rvt') return rvt(b, ctx);
  if (loai === 'r3dm') return r3dm(b);
  return null;
};

function boc(cu) {
  return function (b, name, opts) {
    var res = cu(b, name, opts);
    try {
      var p = KP.phienBan(res.ctx.work, res.loai, res.ctx);
      if (p) {
        res.phienBan = res.meta.phienBan = p;
        res.findings.push({ nivel: 'info', ma: 'phien-ban', tieuDe: 'Tạo/lưu bằng: ' + p.phanMem + (p.nam ? ' (' + p.nam + ')' : '') + (p.phienBan ? ' – ' + p.phienBan : ''),
          chiTiet: (p.ghiChu ? p.ghiChu + ' ' : '') + 'Cách mở: ' + p.cachMo + (p.lienKet.length ? ' Link chính thức: ' + p.lienKet.map(function (l) { return l.ten + ' ' + l.url; }).join(' ; ') : '') });
        res.dem.info = (res.dem.info || 0) + 1;
      }
    } catch (e) { } // thông tin phụ: lỗi ở đây không được làm hỏng phân tích
    return res;
  };
}
/* KP.analyze được khai ở 90-core.js (nạp SAU file này) nên bọc ngay lúc nó được gán */
var hienTai = KP.analyze && boc(KP.analyze);
Object.defineProperty(KP, 'analyze', { configurable: true, enumerable: true, get: function () { return hienTai; }, set: function (f) { hienTai = boc(f); } });
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* CỨU HÌNH HỌC từ DWG hỏng → DXF MỚI (AC1021, UTF-8). Chỉ ĐỌC đầu vào. Không ghi lại DWG.
   Đời làm được: AC1015 (R2000), AC1018 (R2004), AC1024, AC1027, AC1032. KHÔNG làm AC1021 (R2007) và R14 trở xuống.
   Cấu trúc theo tài liệu công khai "OpenDesign Specification for .dwg files"
   (https://opendesign.com/files/guestdownloads/OpenDesign_Specification_for_.dwg_files.pdf), tự viết, không chép mã GPL;
   đã đối chiếu với file mẫu thật (kiem-thu/kiem-dwg-sau.js).
   Luật chống bịa: một đối tượng chỉ được nhận khi (1) CRC đúng VÀ (2) giải các trường xong dừng ĐÚNG ranh giới
   dữ liệu / luồng chữ của đối tượng. Sai một trong hai thì bỏ, không đoán. */

var TEN = { 1: 'TEXT', 7: 'INSERT', 17: 'ARC', 18: 'CIRCLE', 19: 'LINE', 44: 'MTEXT', 77: 'LWPOLYLINE', 49: 'BLOCK_HEADER', 51: 'LAYER' };
var KHAC = { 3: 'ATTDEF', 8: 'MINSERT', 28: '3DFACE', 29: 'PFACE', 30: 'MESH', 32: 'TRACE', 34: 'VIEWPORT', 37: 'REGION', 38: '3DSOLID', 39: 'BODY', 40: 'RAY', 41: 'XLINE', 45: 'LEADER', 46: 'TOLERANCE', 47: 'MLINE' };
TEN[2] = 'ATTRIB'; TEN[10] = TEN[11] = 'VERTEX'; TEN[15] = TEN[16] = 'POLYLINE'; TEN[27] = 'POINT'; TEN[31] = 'SOLID'; TEN[35] = 'ELLIPSE'; TEN[36] = 'SPLINE'; TEN[78] = 'HATCH';
[20, 21, 22, 23, 24, 25, 26].forEach(function (t) { TEN[t] = 'DIMENSION'; });
var VER = { AC1015: 2000, AC1018: 2004, AC1024: 2010, AC1027: 2013, AC1032: 2018 };

var CRCT = null;
function crc16(b, from, to) {
  if (!CRCT) { CRCT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; CRCT.push(c); } }
  var cc = 0xC0C1; for (var i = from; i < to; i++) cc = (cc >>> 8) ^ CRCT[(cc ^ b[i]) & 255];
  return cc;
}

/* ---- đọc bit ---- */
var F64 = new DataView(new ArrayBuffer(8));
function Bits(d, pos) { this.d = d; this.p = pos || 0; this.end = d.length * 8; }
var P = Bits.prototype;
P.B = function () { if (this.p >= this.end) throw new Error('het'); var v = (this.d[this.p >> 3] >> (7 - (this.p & 7))) & 1; this.p++; return v; };
P.BB = function () { var a = this.B(); return (a << 1) | this.B(); };
P.RC = function () { if (this.p + 8 > this.end) throw new Error('het'); var i = this.p >> 3, s = this.p & 7; this.p += 8; return s ? ((this.d[i] << s) | (this.d[i + 1] >> (8 - s))) & 255 : this.d[i]; };
P.RS = function () { var a = this.RC(); return a | (this.RC() << 8); };
P.RL = function () { var a = this.RS(); return (a | (this.RS() << 16)) >>> 0; };
P.RD = function () { for (var i = 0; i < 8; i++) F64.setUint8(i, this.RC()); return F64.getFloat64(0, true); };
P.BS = function () { var c = this.BB(); return c === 0 ? this.RS() : c === 1 ? this.RC() : c === 2 ? 0 : 256; };
P.BL = function () { var c = this.BB(); if (c === 0) return this.RL(); if (c === 1) return this.RC(); if (c === 2) return 0; throw new Error('BL'); };
P.BD = function () { var c = this.BB(); if (c === 0) return this.RD(); if (c === 1) return 1; if (c === 2) return 0; throw new Error('BD'); };
P.DD = function (def) {
  var c = this.BB(), i; if (c === 0) return def; if (c === 3) return this.RD();
  F64.setFloat64(0, def, true);
  if (c === 2) { F64.setUint8(4, this.RC()); F64.setUint8(5, this.RC()); }
  for (i = 0; i < 4; i++) F64.setUint8(i, this.RC());
  return F64.getFloat64(0, true);
};
P.d3 = function () { var x = this.BD(), y = this.BD(); return [x, y, this.BD()]; };
P.r2 = function () { var x = this.RD(); return [x, this.RD()]; };
P.BT = function (v) { return this.B() ? 0 : this.BD(); };
P.BE = function () { return this.B() ? [0, 0, 1] : this.d3(); };
P.H = function () { var c = this.RC(), n = c & 15, v = 0; if (n > 6) throw new Error('H'); for (var i = 0; i < n; i++) v = v * 256 + this.RC(); return { code: c >> 4, v: v }; };
P.skip = function (n) { if (n < 0 || this.p + n > this.end) throw new Error('het'); this.p += n; };
function refOf(h, self) { var c = h.code; return c === 6 ? self + 1 : c === 8 ? self - 1 : c === 10 ? self + h.v : c === 12 ? self - h.v : h.v; }

/* ---- bảng mã chữ đời R2000/R2004 ---- */
var CP = { 28: 'windows-1250', 29: 'windows-1251', 30: 'windows-1252', 31: 'windows-1253', 32: 'windows-1254', 33: 'windows-1255', 34: 'windows-1256', 35: 'windows-1257', 36: 'windows-874' };
function decode8(a, cp) {
  for (var i = 0; i < a.length && a[i] < 128; i++);
  if (i === a.length) return U.latin1(a);
  try { return new TextDecoder(CP[cp] || 'windows-1252').decode(a); } catch (e) { return U.latin1(a); }
}

/* ---- giải một đối tượng (d = bytes dữ liệu của đối tượng) ----
   v: 2000/2004/2010/2013/2018; hbits: số bit luồng handle (R2010+). Ném lỗi nếu không khớp. */
function readObject(d, v, hbits, cp, only) {
  var r = new Bits(d), o = {};
  if (v >= 2010) { var oc = r.BB(); o.type = oc === 0 ? r.RC() : oc === 1 ? r.RC() + 0x1F0 : r.RS(); } else o.type = r.BS();
  if (only && !TEN[o.type]) return null;
  var bitsize = v >= 2010 ? d.length * 8 - hbits : r.RL();
  if (bitsize > d.length * 8 || bitsize < r.p) throw new Error('bitsize');
  var h = r.H(); if (h.code !== 0 || !h.v) throw new Error('handle'); o.h = h.v;
  if (!TEN[o.type]) return o;
  var isEnt = o.type !== 49 && o.type !== 51;
  for (var es = r.BS(), g = 0; es; es = r.BS()) { if (g++ > 200) throw new Error('eed'); r.H(); r.skip(es * 8); }
  var mode = 0, nre = 0, xmiss = 0, nolinks = 1, cflag = 0, vs = 0;
  if (isEnt) {
    if (r.B()) {
      var gs; if (v >= 2010) { var nb = (r.BB() << 1) | r.B(); gs = 0; for (var k = 0; k < nb; k++) gs += r.RC() * Math.pow(256, k); } else gs = r.RL();
      r.skip(gs * 8);
    }
    mode = r.BB(); nre = r.BL();
    if (v >= 2004) xmiss = r.B();
    if (v >= 2013) r.B();
    if (v < 2004) nolinks = r.B();
    var col = r.BS();
    if (v >= 2004) {
      cflag = col & 0xFF00; o.color = col & 0x1FF;
      if (cflag & 0x8000) { var rgb = r.RL === undefined ? 0 : r.BL(); if ((rgb >>> 24) === 0xC2) o.rgb = rgb & 0xFFFFFF; }
      if (cflag & 0x2000) r.BL();
    } else o.color = col;
    o.ltscale = r.BD();
    var lt = r.BB(), ps = r.BB(), mat = 0;
    if (v >= 2010) { mat = r.BB(); r.RC(); vs = r.B() + r.B() + r.B(); }
    o.invisible = r.BS() & 1; r.RC();
  } else {
    nre = r.BL();
    if (v >= 2004) xmiss = r.B();
    if (v >= 2013) r.B();
  }
  if (nre > 5000) throw new Error('reactors');
  // luồng chữ riêng (R2007+)
  var dataEnd = bitsize, str = null, strEnd = 0;
  if (v >= 2007) {
    var s = new Bits(d, bitsize - 1); dataEnd = bitsize - 1;
    if (s.B()) {
      var p = bitsize - 17; s.p = p; var len = s.RS();
      if (len & 0x8000) { p -= 16; s.p = p; len = (len & 0x7FFF) | (s.RS() << 15); }
      if (p - len < r.p) throw new Error('chuoi');
      str = new Bits(d, p - len); strEnd = p; dataEnd = p - len;
    }
  }
  function TV() {
    if (v >= 2007) {
      if (!str) return '';
      var n = str.BS(), t = ''; if (str.p + n * 16 > strEnd) throw new Error('chuoi');
      for (var i = 0; i < n; i++) { var c = str.RS(); if (c) t += String.fromCharCode(c); }
      return t;
    }
    var m = r.BS(); if (r.p + m * 8 > bitsize) throw new Error('chuoi');
    var a = new Uint8Array(m), z = m; for (var j = 0; j < m; j++) a[j] = r.RC();
    while (z && !a[z - 1]) z--;
    return decode8(a.subarray(0, z), cp);
  }
  function CMC() {
    var idx = r.BS(); if (v < 2004) return { color: idx };
    var rgb = r.BL(), fl = r.RC(); if (fl & 1) TV(); if (fl & 2) TV();
    var mt = rgb >>> 24;
    return mt === 0xC2 ? { color: 7, rgb: rgb & 0xFFFFFF } : mt === 0xC0 ? { color: 7 } : { color: rgb & 0xFF };
  }
  var t = o.type, f, i, n;
  function dem() { var k = r.BL(); if (k > d.length * 8) throw new Error('dem'); return k; } // số phần tử không thể quá số bit
  function arr(k, fn) { var a = []; while (k-- > 0) a.push(fn()); return a; }
  function P2() { return r.r2(); }
  function D() { return r.BD(); }
  function P3() { return r.d3(); }
  if (t === 19) {
    var zz = r.B(), x1 = r.RD(), x2 = r.DD(x1), y1 = r.RD(), y2 = r.DD(y1), z1 = 0, z2 = 0;
    if (!zz) { z1 = r.RD(); z2 = r.DD(z1); }
    o.a = [x1, y1, z1]; o.b = [x2, y2, z2]; o.th = r.BT(); o.ex = r.BE();
  } else if (t === 18 || t === 17) {
    o.c = r.d3(); o.r = r.BD(); o.th = r.BT(); o.ex = r.BE();
    if (t === 17) { o.a0 = r.BD(); o.a1 = r.BD(); }
    if (!(o.r > 0)) throw new Error('r');
  } else if (t === 1 || t === 2) {
    f = r.RC(); o.z = f & 1 ? 0 : r.RD(); o.ins = r.r2();
    if (!(f & 2)) o.al = [r.DD(o.ins[0]), r.DD(o.ins[1])];
    o.ex = r.BE(); o.th = r.BT();
    if (!(f & 4)) o.obl = r.RD();
    o.rot = f & 8 ? 0 : r.RD(); o.hgt = r.RD(); o.wf = f & 16 ? 1 : r.RD();
    o.text = TV();
    o.gen = f & 32 ? 0 : r.BS(); o.ha = f & 64 ? 0 : r.BS(); o.va = f & 128 ? 0 : r.BS();
    if (t === 2) {
      o.aver = v >= 2010 ? r.RC() : 0;
      if (v >= 2018 && r.RC() !== 1) throw new Error('attrib nhieu dong'); // chưa có mẫu: không đoán
      o.tag = TV(); o.flen = r.BS(); o.aflag = r.RC(); o.lock = v >= 2007 ? r.B() : 0;
    }
  } else if (t === 27) {
    o.c = r.d3(); o.th = r.BT(); o.ex = r.BE(); o.ang = r.BD();
  } else if (t === 31) {
    o.th = r.BT(); o.z = r.BD(); o.pts = arr(4, P2); o.ex = r.BE();
  } else if (t === 35) {
    o.c = r.d3(); o.maj = r.d3(); o.ex = r.d3(); o.ratio = r.BD(); o.a0 = r.BD(); o.a1 = r.BD();
    if (!(o.ratio > 0 && o.ratio <= 1 + 1e-9)) throw new Error('ratio');
  } else if (t === 36) {
    var sc = r.BL();
    if (v >= 2013) { var f1 = r.BL(), kp = r.BL(); if (f1 & 1) sc = 2; if (kp === 15) sc = 1; }
    o.deg = r.BL(); o.flag = 0; o.knots = []; o.ctrl = []; o.wts = []; o.fit = [];
    if (sc === 2) { o.ftol = r.BD(); o.t0 = r.d3(); o.t1 = r.d3(); o.fit = arr(dem(), P3); if (!o.fit.length) throw new Error('fit'); }
    else if (sc === 1) {
      var rat = r.B(); o.flag = (r.B() ? 1 : 0) | 0; o.flag |= (r.B() ? 2 : 0) | (rat ? 4 : 0);
      o.ktol = r.BD(); o.ctol = r.BD(); var nk = dem(), nc = dem(), wt = r.B();
      o.knots = arr(nk, D);
      for (i = 0; i < nc; i++) { o.ctrl.push(r.d3()); if (wt) o.wts.push(r.BD()); }
      if (!nc || nk !== nc + o.deg + 1) throw new Error('nut');
    } else throw new Error('spline');
    if (!(o.deg >= 1 && o.deg <= 25)) throw new Error('bac');
  } else if (t === 15) {
    o.flag = r.BS(); o.curve = r.BS(); o.w0 = r.BD(); o.w1 = r.BD(); o.th = r.BT(); o.z = r.BD(); o.ex = r.BE();
    if (v >= 2004) o.nv = dem();
  } else if (t === 16) {
    var c1 = r.RC(), c2 = r.RC(); o.curve = c1 & 1 ? 5 : c1 & 2 ? 6 : 0; o.flag = 8 | (c2 & 1) | (c1 & 3 ? 4 : 0);
    if (v >= 2004) o.nv = dem();
  } else if (t === 10) {
    o.flag = r.RC(); o.c = r.d3(); o.w0 = r.BD(); if (o.w0 < 0) { o.w0 = -o.w0; o.w1 = o.w0; } else o.w1 = r.BD();
    o.bul = r.BD(); if (v >= 2010) r.BL(); o.tan = r.BD();
  } else if (t === 11) {
    o.flag = r.RC(); o.c = r.d3();
  } else if (t >= 20 && t <= 26) {
    if (v >= 2010) r.RC();
    o.ex = r.d3(); var mid = r.r2(); o.z = r.BD(); o.mid = [mid[0], mid[1], o.z];
    o.fl = r.RC(); o.text = TV(); o.trot = r.BD(); o.hdir = r.BD(); r.d3(); r.BD();
    o.att = r.BS(); o.lss = r.BS(); o.lsf = r.BD(); o.meas = r.BD();
    if (v >= 2007) { r.B(); r.B(); r.B(); }
    var c12 = r.r2(); o.p12 = [c12[0], c12[1], o.z];
    if (t === 20) { o.p10 = r.d3(); o.p13 = r.d3(); o.p14 = r.d3(); o.fl2 = r.RC(); }
    else if (t === 21 || t === 22) { o.p13 = r.d3(); o.p14 = r.d3(); o.p10 = r.d3(); o.obl = r.BD(); if (t === 21) o.drot = r.BD(); }
    else if (t === 23) { o.p10 = r.d3(); o.p13 = r.d3(); o.p14 = r.d3(); o.p15 = r.d3(); }
    else if (t === 24) { var p16 = r.r2(); o.p16 = [p16[0], p16[1], o.z]; o.p13 = r.d3(); o.p14 = r.d3(); o.p15 = r.d3(); o.p10 = r.d3(); }
    else if (t === 25) { o.p10 = r.d3(); o.p15 = r.d3(); o.llen = r.BD(); }
    else { o.p15 = r.d3(); o.p10 = r.d3(); o.llen = r.BD(); }
  } else if (t === 78) {
    if (v >= 2004) {
      o.grad = r.BL(); r.BL(); r.BD(); r.BD(); r.BL(); r.BD(); n = dem();
      for (i = 0; i < n; i++) { r.BD(); r.BS(); r.BL(); r.RC(); }
      TV();
    }
    o.z = r.BD(); o.ex = r.d3(); o.name = TV(); o.solid = r.B(); o.assoc = r.B();
    var np = dem(), derived = 0, nref = 0;
    if (np > 10000) throw new Error('bien');
    o.paths = arr(np, function () {
      var p = { flag: r.BL() };
      if (p.flag & 4) derived = 1;
      if (!(p.flag & 2)) p.edges = arr(dem(), function () {
        var e = { k: r.RC() };
        if (e.k === 1) { e.a = r.r2(); e.b = r.r2(); }
        else if (e.k === 2) { e.c = r.r2(); e.r = r.BD(); e.a0 = r.BD(); e.a1 = r.BD(); e.ccw = r.B(); }
        else if (e.k === 3) { e.c = r.r2(); e.maj = r.r2(); e.r = r.BD(); e.a0 = r.BD(); e.a1 = r.BD(); e.ccw = r.B(); }
        else if (e.k === 4) {
          e.deg = r.BL(); e.rat = r.B(); e.per = r.B(); var nk = dem(), nc = dem();
          e.knots = arr(nk, D); e.ctrl = arr(nc, function () { var q = r.r2(); if (e.rat) q.push(r.BD()); return q; });
          if (v >= 2010) { var nf = dem(); if (nf) { arr(nf, P2); r.r2(); r.r2(); } }
        } else throw new Error('canh');
        return e;
      });
      else {
        p.bulge = r.B(); p.closed = r.B();
        p.pts = arr(dem(), function () { var q = r.r2(); if (p.bulge) q.push(r.BD()); return q; });
      }
      nref += dem();
      return p;
    });
    o.style = r.BS(); o.ptype = r.BS();
    if (!o.solid) {
      o.ang = r.BD(); o.scale = r.BD(); o.dbl = r.B();
      o.lines = arr(r.BS(), function () { var a = r.BD(), bx = r.BD(), by = r.BD(), ox = r.BD(), oy = r.BD(); return { a: a, base: [bx, by], off: [ox, oy], dash: arr(r.BS(), D) }; });
    }
    if (derived) r.BD();
    o.seeds = arr(dem(), P2);
  } else if (t === 44) {
    o.ins = r.d3(); o.ex = r.d3(); o.xd = r.d3(); o.w = r.BD(); if (v >= 2007) r.BD();
    o.hgt = r.BD(); o.att = r.BS(); r.BS(); r.BD(); r.BD(); o.text = TV(); r.BS(); r.BD(); r.B();
    if (v >= 2004) {
      var bg = r.BL();
      if (bg & (v >= 2018 ? 0x11 : 1)) { r.BD(); CMC(); r.BL(); }
    }
    if (v >= 2018 && r.B()) { // không chú thích (not annotative): khối dữ liệu thêm của R2018
      r.BS(); r.B(); r.BL(); r.d3(); r.d3(); r.BD(); r.BD(); r.BD(); r.BD();
      var ct = r.BS();
      if (ct) { n = r.BL(); r.BD(); r.BD(); var auto = r.B(); r.B(); if (!auto && ct === 2) { if (n > 1000) throw new Error('cot'); for (i = 0; i < n; i++) r.BD(); } }
    }
  } else if (t === 77) {
    f = r.BS(); o.closed = !!(f & 512); o.plgen = !!(f & 256);
    o.cw = f & 4 ? r.BD() : 0; o.z = f & 8 ? r.BD() : 0; o.th = f & 2 ? r.BD() : 0; o.ex = f & 1 ? r.d3() : [0, 0, 1];
    n = r.BL(); var nbu = f & 16 ? r.BL() : 0, nid = (v >= 2010 && f & 1024) ? r.BL() : 0, nw = f & 32 ? r.BL() : 0;
    if (n < 1 || n > d.length * 4 || nbu > n || nid > n || nw > n) throw new Error('dinh');
    o.pts = [r.r2()];
    for (i = 1; i < n; i++) { var q = o.pts[i - 1]; o.pts.push([r.DD(q[0]), r.DD(q[1])]); }
    o.bul = []; for (i = 0; i < nbu; i++) o.bul.push(r.BD());
    for (i = 0; i < nid; i++) r.BL();
    o.wid = []; for (i = 0; i < nw; i++) { var w0 = r.BD(); o.wid.push([w0, r.BD()]); }
  } else if (t === 7) {
    o.ins = r.d3();
    var sf = r.BB(), sx = 1, sy = 1, sz = 1;
    if (sf === 0) { sx = r.RD(); sy = r.DD(sx); sz = r.DD(sx); } else if (sf === 1) { sy = r.DD(1); sz = r.DD(1); } else if (sf === 2) { sx = sy = sz = r.RD(); }
    o.s = [sx, sy, sz]; o.rot = r.BD(); o.ex = r.d3(); o.attr = r.B();
    if (v >= 2004 && o.attr) o.nown = r.BL();
  } else if (t === 51 || t === 49) {
    o.name = TV();
    if (v >= 2007) r.BS(); else { r.B(); r.BS(); r.B(); }
    if (t === 51) { f = r.BS(); o.frozen = f & 1; o.off = f & 2; o.locked = f & 8; var cm = CMC(); o.color = cm.color; o.rgb = cm.rgb; }
    else {
      var anon = r.B(); r.B(); var xr = r.B(), ov = r.B(); r.B();
      if (v >= 2004 && !xr && !ov) r.BL();
      o.base = r.d3(); o.xref = !!(xr || ov); o.anon = !!anon; TV();
      for (i = 0; r.RC(); i++) if (i > 100000) throw new Error('ins');
      TV(); n = r.BL(); if (n > d.length) throw new Error('pv'); r.skip(n * 8);
      if (v >= 2007) { r.BS(); r.B(); r.RC(); }
    }
    if (!o.name) throw new Error('ten');
  }
  // ---- kiểm ranh giới: chống bịa ----
  if (r.p !== dataEnd) throw new Error('lech ' + (r.p - dataEnd));
  if (str && str.p !== strEnd) throw new Error('lech chuoi');
  if (!finite(o)) throw new Error('so');
  // ---- luồng handle ----
  if (isEnt) {
    var hs = new Bits(d, bitsize), self = o.h;
    if (mode === 0) o.owner = refOf(hs.H(), self);
    o.mode = mode;
    for (i = 0; i < nre; i++) hs.H();
    if (!xmiss) hs.H();
    if (v < 2004 && !nolinks) { o.prev = refOf(hs.H(), self); o.next = refOf(hs.H(), self); }
    else if (v < 2004) { o.prev = self - 1; o.next = self + 1; }
    if (cflag & 0x4000) hs.H();
    o.layer = refOf(hs.H(), self);
    if (lt === 3) hs.H();
    if (v >= 2010 && mat === 3) hs.H();
    if (ps === 3) hs.H();
    for (i = 0; i < vs; i++) hs.H(); // R2010+: handle visual style chỉ có khi cờ bật
    if (t === 7) o.block = refOf(hs.H(), self);
    else if (t >= 20 && t <= 26) { hs.H(); o.block = refOf(hs.H(), self); }
    else if (t === 15 || t === 16) { // danh sách đỉnh: để ghép đúng thứ tự và biết có thiếu đỉnh không
      if (v >= 2004) { o.kids = []; for (i = 0; i < o.nv; i++) o.kids.push(refOf(hs.H(), self)); }
      else { o.first = refOf(hs.H(), self); o.last = refOf(hs.H(), self); }
    }
  }
  return o;
}
function finite(x) {
  if (typeof x === 'number') return x === x && Math.abs(x) < 1e30;
  if (x && typeof x === 'object') for (var k in x) if (!finite(x[k])) return false;
  return true;
}

/* đối tượng tại vị trí `at` của bộ đệm: kiểm CRC rồi trả {d, hbits, end} hoặc null */
function frame(b, at, v) {
  var p = at, size = 0, sh = 0, w;
  do { if (p + 2 > b.length || sh > 15) return null; w = b[p] | (b[p + 1] << 8); p += 2; size += (w & 0x7FFF) * Math.pow(2, sh); sh += 15; } while (w & 0x8000);
  if (size < 4 || size > 4e6) return null;
  var hbits = 0, k = 0, c;
  if (v >= 2010) { do { if (p >= b.length || k > 28) return null; c = b[p++]; hbits += (c & 0x7F) * Math.pow(2, k); k += 7; } while (c & 0x80); if (hbits > size * 8) return null; }
  if (p + size + 2 > b.length) return null;
  return { d: b.subarray(p, p + size), hbits: hbits, at: at, crcAt: p + size, end: p + size + 2 };
}
function crcOk(b, f) { return crc16(b, f.at, f.crcAt) === (b[f.crcAt] | (b[f.crcAt + 1] << 8)); }

/* ---- bảng handle (object map) ---- */
function readMap(m) {
  var p = 0, list = [], bad = 0, done = false;
  function mc(signed, lim) {
    var v = 0, sh = 0, c, neg = false;
    do { if (p >= lim || sh > 42) throw new Error('mc'); c = m[p++]; if (signed && !(c & 0x80)) { neg = !!(c & 0x40); v += (c & 0x3F) * Math.pow(2, sh); } else v += (c & 0x7F) * Math.pow(2, sh); sh += 7; } while (c & 0x80);
    return neg ? -v : v;
  }
  while (p + 2 <= m.length) {
    var s = p, sz = (m[p] << 8) | m[p + 1];
    if (sz < 2 || sz > 2040 || s + sz + 2 > m.length) break;
    if (crc16(m, s, s + sz) !== ((m[s + sz] << 8) | m[s + sz + 1])) { bad++; p = s + sz + 2; continue; }
    if (sz === 2) { done = true; break; }
    p = s + 2; var h = 0, o = 0;
    try { while (p < s + sz) { h += mc(false, s + sz); o += mc(true, s + sz); list.push([h, o]); } } catch (e) { bad++; }
    p = s + sz + 2;
  }
  return { list: list, bad: bad, done: done && !bad };
}

/* quét tuần tự một bộ đệm tìm đối tượng hợp lệ (CRC + đúng ranh giới) */
function scanObjects(b, v, cp, emit) {
  var n = 0;
  for (var i = 0; i + 8 < b.length; i++) {
    var f = frame(b, i, v); if (!f) continue;
    var o;
    try {
      // lọc rẻ trước khi tính CRC
      var r = new Bits(f.d), t; if (v >= 2010) { var oc = r.BB(); if (oc > 1) continue; t = oc === 0 ? r.RC() : -1; } else t = r.BS();
      if (!TEN[t]) continue;
      if (!crcOk(b, f)) continue;
      o = readObject(f.d, v, f.hbits, cp, true);
    } catch (e) { continue; }
    if (o) { emit(o); n++; i = f.end - 1; }
  }
  return n;
}

/* ---- R2004+: trang dữ liệu ---- */
function lz77(src, outMax) {
  var out = new Uint8Array(outMax), n = 0, p = 0;
  function rb() { if (p >= src.length) throw 0; return src[p++]; }
  function long(base) { var t = 0, c = rb(); if (!c) { t = base; while (!(c = rb())) t += 255; } return t + c; }
  function lits(k) { while (k--) { if (n >= outMax) throw 0; out[n++] = rb(); } }
  // đọc độ dài đoạn nguyên văn; trả opcode kế tiếp
  function litRun() { var c = rb(), t = 0; if (c & 0xF0) return c; if (!c) { t = 15; while (!(c = rb())) t += 255; } lits(t + c + 3); return rb(); }
  var ok = false;
  try {
    var op = litRun();
    for (;;) {
      var cnt, off, lit, a, c2;
      if (op >= 0x40) { cnt = ((op & 0xF0) >> 4) - 1; c2 = rb(); off = (c2 << 2) | ((op & 0x0C) >> 2); lit = op & 3; }
      else if (op >= 0x10) {
        if (op === 0x11) { ok = true; break; }
        if (op > 0x20) cnt = op - 0x1E; else if (op === 0x20) cnt = long(255) + 0x21; else if (op === 0x10) cnt = long(255) + 9; else cnt = (op & 0x0F) + 2;
        a = rb(); off = (a >> 2) | (rb() << 6); lit = a & 3; if (op < 0x20) off += 0x3FFF;
      } else break;
      var from = n - off - 1; if (from < 0 || n + cnt > outMax) break;
      while (cnt--) out[n++] = out[from++];
      if (lit) { lits(lit); op = rb(); } else op = litRun();
    }
  } catch (e) { /* cụt: giữ phần đã giải */ }
  return { b: out.subarray(0, n), ok: ok };
}
var TAG = 0x4163043B, K = 0x4164536B;
/* quét mọi trang dữ liệu; chịu được việc mất/thừa vài KB ở đầu (mặt nạ suy từ chính trang) */
function dataPages(b) {
  var res = [], magic = (TAG ^ K) >>> 0;
  for (var p = 0; p + 32 <= b.length; p++) {
    var off = (U.u32(b, p) ^ magic) >>> 0;
    if ((off & 31) || off < 0x100 || Math.abs(off - p) > 0x10000) continue;
    var m = (K ^ off) >>> 0, h = []; for (var i = 0; i < 8; i++) h.push((U.u32(b, p + 4 * i) ^ m) >>> 0);
    var sec = h[1], csize = h[2], psize = h[3], start = h[4];
    if (!csize || csize > 0x100000 || psize > 0x100000 || start > 0x40000000) continue;
    res.push({ at: p, off: off, sec: sec, csize: csize, psize: psize, start: start, cut: p + 32 + csize > b.length });
  }
  return res;
}
function sysPage(b, at, type) {
  if (at + 20 > b.length || U.u32(b, at) !== type) return null;
  var dn = U.u32(b, at + 4), cn = U.u32(b, at + 8);
  if (dn > 0x1000000 || at + 20 + cn > b.length) return null;
  var r = lz77(b.subarray(at + 20, at + 20 + cn), dn + 64);
  return r.b.length >= dn ? r.b.subarray(0, dn) : null;
}
/* section map chính quy → { tên: {size, pages:[{at,start}], packed} } */
function sectionMap(b) {
  var h = KP.dwgDecryptHdr(b); if (!h) return null;
  var mapAt = U.u32(h, 0x54) + U.u32(h, 0x58) * 4294967296 + 0x100, mapId = U.u32(h, 0x5C);
  var pm = sysPage(b, mapAt, 0x41630E3B); if (!pm) return null;
  var addr = {}, a = 0x100;
  for (var p = 0; p + 8 <= pm.length; p += 8) { var num = U.u32(pm, p) | 0, sz = U.u32(pm, p + 4); if (num > 0) addr[num] = a; else p += 16; a += sz; }
  var sm = addr[mapId] !== undefined && sysPage(b, addr[mapId], 0x4163003B); if (!sm) return null;
  var out = {}, n = U.u32(sm, 0); p = 20;
  for (var i = 0; i < n && p + 96 <= sm.length; i++) {
    var size = U.u32(sm, p), pc = U.u32(sm, p + 8), max = U.u32(sm, p + 12), comp = U.u32(sm, p + 20), name = U.str(sm, p + 32, 64).replace(/\0[\s\S]*$/, ''), pages = [];
    p += 96;
    for (var k = 0; k < pc && p + 16 <= sm.length; k++, p += 16) pages.push({ at: addr[U.u32(sm, p)], size: U.u32(sm, p + 4), start: U.u32(sm, p + 8) });
    out[name] = { size: size, max: max, comp: comp, pages: pages };
  }
  return out;
}
function pageData(b, pg, st) {
  var raw = b.subarray(pg.at + 32, Math.min(b.length, pg.at + 32 + pg.csize));
  var r = lz77(raw, Math.max(pg.psize, 0x7400));
  if (!r.ok) st.trangHong++;
  return r.b;
}
/* ghép các trang của một section theo vị trí bắt đầu; chỗ thiếu để 0 */
function join(parts, size) {
  var n = size || 0; parts.forEach(function (x) { n = Math.max(n, x.start + x.d.length); });
  if (n > 0x20000000) return null;
  var out = new Uint8Array(n); parts.forEach(function (x) { if (x.start < n) out.set(x.d.subarray(0, n - x.start), x.start); });
  return size ? out.subarray(0, size) : out;
}
function namedSection(b, sm, name, st) {
  var s = sm && sm[name]; if (!s || !s.pages.length || s.size > 0x20000000) return null;
  var parts = [];
  s.pages.forEach(function (pg) {
    if (pg.at === undefined || pg.at + 32 > b.length) { st.trangHong++; return; }
    var m = (K ^ pg.at) >>> 0; if (((U.u32(b, pg.at) ^ m) >>> 0) !== TAG) { st.trangHong++; return; }
    var h = { at: pg.at, csize: (U.u32(b, pg.at + 8) ^ m) >>> 0, psize: (U.u32(b, pg.at + 12) ^ m) >>> 0 };
    parts.push({ start: pg.start, d: s.comp === 2 ? pageData(b, h, st) : b.subarray(pg.at + 32, pg.at + 32 + h.csize) });
  });
  return join(parts, s.size);
}

/* ---- thu thập ---- */
function Kho() { return { m: new Map(), trung: new Set() }; }
function them(kho, o) {
  if (kho.trung.has(o.h)) return;
  var old = kho.m.get(o.h);
  if (!old) kho.m.set(o.h, o);
  else if (JSON.stringify(old) !== JSON.stringify(o)) { kho.m.delete(o.h); kho.trung.add(o.h); } // hai bản khác nhau: không đoán bản nào đúng
}
/* đọc theo bảng handle; trả false nếu không có bảng */
function byMap(buf, map, v, cp, kho, st) {
  if (!map || !map.list.length) return false;
  map.list.forEach(function (e) {
    var f = e[1] >= 0 && e[1] < buf.length ? frame(buf, e[1], v) : null;
    if (!f || !crcOk(buf, f)) { st.saiCrc++; return; }
    try {
      var o = readObject(f.d, v, f.hbits, cp, false);
      if (o.h !== e[0]) { st.saiCrc++; return; }
      st.tong++;
      if (TEN[o.type]) them(kho, o); else if (KHAC[o.type]) st.khac[KHAC[o.type]] = (st.khac[KHAC[o.type]] || 0) + 1; else if (o.type >= 500) st.lop++;
    } catch (er) { st.khongGiai++; var t = typeOf(f.d, v); st.loiLoai[TEN[t] || t] = (st.loiLoai[TEN[t] || t] || 0) + 1; }
  });
  st.mapDu = map.done;
  return true;
}
function typeOf(d, v) { try { var r = new Bits(d); if (v >= 2010) { var c = r.BB(); return c === 0 ? r.RC() : c === 1 ? r.RC() + 0x1F0 : r.RS(); } return r.BS(); } catch (e) { return -1; } }
function moiSt() { return { saiCrc: 0, khongGiai: 0, tong: 0, trangHong: 0, khac: {}, lop: 0, loiLoai: {}, mapDu: false }; }

function r2000(b, cp) {
  var st = moiSt(), kho = Kho(), map = null;
  if (U.str(b, 0, 6) === 'AC1015' && b.length > 0x19) {
    var nr = U.u32(b, 0x15);
    if (nr <= 16) for (var i = 0; i < nr && 0x19 + i * 9 + 9 <= b.length; i++) {
      var o = 0x19 + i * 9; if (b[o] === 2) { var at = U.u32(b, o + 1), len = U.u32(b, o + 5); if (at < b.length) map = readMap(b.subarray(at, Math.min(b.length, at + len))); }
    }
  }
  var had = byMap(b, map, 2000, cp, kho, st);
  if (!had || !st.mapDu || st.saiCrc) { // thiếu bảng: quét thêm (có thể thấy cả đối tượng đã xóa)
    var k2 = Kho(); scanObjects(b, 2000, cp, function (x) { them(k2, x); });
    var them2 = 0; k2.m.forEach(function (x, h) { if (!kho.m.has(h) && !(map && st.mapDu)) { kho.m.set(h, x); them2++; } });
    if (them2) st.quet = them2;
  }
  return { kho: kho, st: st, v: 2000 };
}
function r2004(b, ver, cp) {
  var st = moiSt(), kho = Kho(), sm = null;
  try { sm = sectionMap(b); } catch (e) { sm = null; }
  var objs = sm && namedSection(b, sm, 'AcDb:AcDbObjects', st), hnd = sm && namedSection(b, sm, 'AcDb:Handles', st);
  var vers = ver ? [ver] : [2004, 2010, 2013, 2018];
  if (objs && hnd) {
    var map = readMap(hnd);
    if (map.list.length) {
      if (!ver) vers = vers.map(function (v) { var k = Kho(), s = moiSt(); byMap(objs, map, v, cp, k, s); return [k.m.size, v]; }).sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; });
      byMap(objs, map, vers[0], cp, kho, st);
      if (st.mapDu && !st.saiCrc) return { kho: kho, st: st, v: vers[0] };
    }
  }
  // quét: không cần header / section map
  var pages = dataPages(b), groups = new Map(), seen = 0;
  pages.forEach(function (pg) {
    var g = groups.get(pg.sec); if (!g) groups.set(pg.sec, g = []);
    var tmp = { trangHong: 0 }, d = pageData(b, pg, tmp); st.trangHong += tmp.trangHong;
    if (d.length) g.push({ start: pg.start, d: d });
  });
  var bufs = [];
  if (objs) bufs.push(objs);
  groups.forEach(function (g) {
    // cùng section cùng vị trí có thể có bản cũ: tách thành nhiều lớp, quét từng lớp
    while (g.length) { var layer = [], rest = [], used = new Set(); g.forEach(function (x) { if (used.has(x.start)) rest.push(x); else { used.add(x.start); layer.push(x); } }); var j = join(layer); if (j) bufs.push(j); g = rest; }
  });
  var best = null;
  vers.forEach(function (v) {
    var k = Kho(); bufs.forEach(function (x) { seen += scanObjects(x, v, cp, function (o) { them(k, o); }); });
    if (!best || k.m.size > best.k.m.size) best = { k: k, v: v };
  });
  var add = 0; best.k.m.forEach(function (x, h) { if (!kho.m.has(h) && !kho.trung.has(h)) { kho.m.set(h, x); add++; } });
  best.k.trung.forEach(function (h) { kho.trung.add(h); kho.m.delete(h); });
  if (add) st.quet = add;
  st.trang = pages.length;
  return { kho: kho, st: st, v: best.v };
}
function cuu(b) {
  var ver = U.str(b, 0, 6), cp = ver.slice(0, 2) === 'AC' && b.length > 0x15 ? U.u16(b, 0x13) : 30;
  if (ver === 'AC1015') return r2000(b, cp);
  if (VER[ver]) return r2004(b, VER[ver], cp);
  if (/^(AC|MC)\d/.test(ver)) return null; // đời không hỗ trợ
  var a = r2004(b, 0, 30);
  if (a.kho.m.size) return a;
  return r2000(b, 30);
}

/* ---- dựng mô hình và ghi DXF ---- */
function hex(n) { return n.toString(16).toUpperCase(); }
function model(res) {
  var layers = new Map(), blocks = new Map(), ents = [], rep = { dem: {}, boLoi: {}, lopMat: 0, thieuAtt: 0 };
  function bo(why) { rep.boLoi[why] = (rep.boLoi[why] || 0) + 1; }
  res.kho.m.forEach(function (o) { if (o.type === 51) layers.set(o.h, o); else if (o.type === 49) blocks.set(o.h, o); });
  var names = new Set(), lnames = new Set(['0']);
  function sach(s) { return s.replace(/[\x00-\x1F<>\/\\":;?*|,=`]/g, '_'); }
  layers.forEach(function (l) { l.ten = sach(l.name) || '_'; lnames.add(l.ten); });
  var sorted = Array.from(blocks.values()).sort(function (a, b) { return a.h - b.h; });
  sorted.forEach(function (bk) {
    var u = bk.name.toUpperCase();
    if (u === '*MODEL_SPACE') { bk.space = 2; return; }
    if (u === '*PAPER_SPACE') { bk.space = 1; return; }
    if (/^\*PAPER_SPACE/.test(u)) { bk.space = -1; return; }
    var nm = (bk.name.charAt(0) === '*' ? '*' : '') + sach(bk.name.replace(/^\*/, ''));
    if (nm.charAt(0) === '*' && (/^\*[A-Z]$/i.test(nm) || names.has(nm.toUpperCase()))) nm += hex(bk.h);
    while (names.has(nm.toUpperCase())) nm += '_' + hex(bk.h);
    names.add(nm.toUpperCase()); bk.ten = nm; bk.ents = [];
  });
  var all = Array.from(res.kho.m.values()).filter(function (o) { return o.type !== 49 && o.type !== 51; }).sort(function (a, b) { return a.h - b.h; });
  var list = all.filter(function (o) { return o.type !== 2 && o.type !== 10 && o.type !== 11; }); // đỉnh và ATTRIB đi theo đối tượng cha
  function layer(e) {
    var l = layers.get(e.layer);
    if (l) e.lay = l.ten; else { e.lay = 'MAT_LOP_' + hex(e.layer); lnames.add(e.lay); rep.lopMat++; }
  }
  /* đỉnh của polyline theo đúng danh sách trong file; thiếu một đỉnh là trả null (không nối tắt) */
  function dinh(e) {
    var want = e.type === 16 ? 11 : 10, out = [], seen = new Set(), h, k;
    function lay(x) { var q = res.kho.m.get(x); if (!q || q.type !== want || q.mode !== 0 || q.owner !== e.h || seen.has(x)) return null; seen.add(x); return q; }
    if (e.kids) { for (k = 0; k < e.kids.length; k++) { var q = lay(e.kids[k]); if (!q) return null; out.push(q); } }
    else for (h = e.first; ;) { var p = lay(h); if (!p) return null; out.push(p); if (h === e.last) break; h = p.next; }
    return out.length ? out : null;
  }
  list.forEach(function (e) {
    layer(e);
    var dest = null;
    if (e.mode === 2) e.space = 0; else if (e.mode === 1) e.space = 1;
    else if (e.mode === 0) {
      var ow = blocks.get(e.owner);
      if (!ow) return bo('không rõ thuộc block nào (mất định nghĩa block, hoặc là thuộc tính của INSERT)');
      if (ow.space === 2) e.space = 0; else if (ow.space === 1) e.space = 1; else if (ow.space) return bo('nằm ở layout giấy phụ'); else if (ow.xref) return bo('thuộc xref'); else dest = ow;
    } else return bo('chế độ lạ');
    if (e.type === 7) { var tg = blocks.get(e.block); if (!tg || !tg.ten) return bo('INSERT mất định nghĩa block'); e.ref = tg; e.atts = []; }
    else if (e.type >= 20 && e.type <= 26) { var db = blocks.get(e.block); if (!db || !db.ten || !/^\*D/i.test(db.name)) return bo('DIMENSION không có block hình (*D): mất block, hoặc là kích thước ràng buộc không vẽ ra'); e.ref = db; }
    else if (e.type === 15 || e.type === 16) { var vx = dinh(e); if (!vx) return bo('POLYLINE thiếu đỉnh'); vx.forEach(layer); e.vx = vx; }
    // những biến thể dưới đây chưa có file mẫu để đối chiếu: không xuất
    else if (e.type === 78 && e.grad) return bo('HATCH tô chuyển màu (gradient) chưa làm');
    else if (e.type === 78 && e.paths.some(function (p) { return p.edges && p.edges.some(function (c) { return c.k > 2 || (c.k === 2 && !c.ccw); }); })) return bo('HATCH có biên elip, spline hoặc cung ngược chiều (chưa kiểm được)');
    else if (e.type === 36 && e.wts.length) return bo('SPLINE có trọng số (chưa kiểm được)');
    if ((e.type === 15 || e.type === 16) && e.flag & 6) return bo('POLYLINE làm trơn cong / spline (chưa kiểm được)');
    e.dest = dest; ents.push(e);
  });
  // chống vòng lặp block tự chèn chính nó
  var state = new Map();
  function cyc(bk) {
    if (state.get(bk) === 1) return true; if (state.get(bk) === 2) return false;
    state.set(bk, 1);
    ents.forEach(function (e) { if (e.dest === bk && e.ref && !e.bo && cyc(e.ref)) { e.bo = true; bo('INSERT vòng lặp'); } });
    state.set(bk, 2); return false;
  }
  sorted.forEach(function (bk) { if (bk.ten) cyc(bk); });
  ents = ents.filter(function (e) { return !e.bo; });
  var chen = new Map(); ents.forEach(function (e) { if (e.type === 7) chen.set(e.h, e); });
  all.forEach(function (a) {
    if (a.type !== 2) return;
    var ins = a.mode === 0 && chen.get(a.owner);
    if (!ins) return bo('ATTRIB mất INSERT chứa nó');
    layer(a); a.space = ins.space; ins.atts.push(a); rep.dem.ATTRIB = (rep.dem.ATTRIB || 0) + 1;
  });
  chen.forEach(function (e) { if (e.nown > e.atts.length) rep.thieuAtt += e.nown - e.atts.length; });
  ents.forEach(function (e) { rep.dem[TEN[e.type]] = (rep.dem[TEN[e.type]] || 0) + 1; });
  return { layers: layers, lnames: Array.from(lnames), blocks: sorted.filter(function (b) { return b.ten; }), ents: ents, rep: rep };
}
function writeDxf(m) {
  var L = [], seed = 0x100;
  function g(c, v) { L.push(c, v); }
  function nh() { return hex(seed++); }
  function pt(c, p) { g(c, p[0]); g(c + 10, p[1]); if (p.length > 2) g(c + 20, p[2]); }
  function ex(e) { if (e.ex && (e.ex[0] || e.ex[1] || e.ex[2] !== 1)) pt(210, e.ex); }
  function esc(s) { return String(s).replace(/\r\n|\r|\n/g, '^J').replace(/[\x00-\x1F]/g, ' '); }
  function table(name, n, body) { var h = nh(); g(0, 'TABLE'); g(2, name); g(5, h); g(330, '0'); g(100, 'AcDbSymbolTable'); g(70, n); if (name === 'DIMSTYLE') g(100, 'AcDbDimStyleTable'); body(h); g(0, 'ENDTAB'); }
  function rec(type, owner, sub, h) { g(0, type); g(type === 'DIMSTYLE' ? 105 : 5, h || nh()); g(330, owner); g(100, 'AcDbSymbolTableRecord'); g(100, sub); }
  var rootD = nh(), groupD = nh(), recH = new Map(), msRec = nh(), psRec = nh();
  m.blocks.forEach(function (b) { recH.set(b, nh()); });
  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1021'); g(9, '$HANDSEED'); var seedAt = L.length + 1; g(5, '0'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'CLASSES'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  table('VPORT', 0, function () {});
  table('LTYPE', 3, function (o) { ['ByBlock', 'ByLayer', 'Continuous'].forEach(function (n) { rec('LTYPE', o, 'AcDbLinetypeTableRecord'); g(2, n); g(70, 0); g(3, ''); g(72, 65); g(73, 0); g(40, 0); }); });
  var byName = {}; m.layers.forEach(function (l) { byName[l.ten] = l; });
  table('LAYER', m.lnames.length, function (o) {
    m.lnames.forEach(function (n) {
      var l = byName[n] || { color: 7 }, c = l.color > 0 && l.color < 256 ? l.color : 7;
      rec('LAYER', o, 'AcDbLayerTableRecord'); g(2, n); g(70, (l.frozen ? 1 : 0) | (l.locked ? 4 : 0)); g(62, l.off ? -c : c); if (l.rgb !== undefined) g(420, l.rgb); g(6, 'Continuous');
    });
  });
  table('STYLE', 1, function (o) { rec('STYLE', o, 'AcDbTextStyleTableRecord'); g(2, 'Standard'); g(70, 0); g(40, 0); g(41, 1); g(50, 0); g(71, 0); g(42, 2.5); g(3, 'arial.ttf'); g(4, ''); });
  table('VIEW', 0, function () {}); table('UCS', 0, function () {});
  table('APPID', 1, function (o) { rec('APPID', o, 'AcDbRegAppTableRecord'); g(2, 'ACAD'); g(70, 0); });
  table('DIMSTYLE', 1, function (o) { rec('DIMSTYLE', o, 'AcDbDimStyleTableRecord'); g(2, 'Standard'); g(70, 0); });
  table('BLOCK_RECORD', m.blocks.length + 2, function (o) {
    rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', msRec); g(2, '*Model_Space');
    rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', psRec); g(2, '*Paper_Space');
    m.blocks.forEach(function (b) { rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', recH.get(b)); g(2, b.ten); });
  });
  g(0, 'ENDSEC');
  var DEG = 180 / Math.PI;
  function head(type, e, owner, space) {
    var h = nh(); g(0, type); g(5, h); g(330, owner); g(100, 'AcDbEntity'); if (space === 1) g(67, 1); g(8, e.lay);
    if (e.color !== 256) g(62, e.color > 255 ? 256 : e.color); if (e.rgb !== undefined) g(420, e.rgb); if (e.invisible) g(60, 1);
    return h;
  }
  function seqend(e, owner, space) { g(0, 'SEQEND'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space === 1) g(67, 1); g(8, e.lay); }
  function text(e) { // phần chung TEXT / ATTRIB
    g(100, 'AcDbText'); if (e.th) g(39, e.th); pt(10, [e.ins[0], e.ins[1], e.z]); g(40, e.hgt); g(1, esc(e.text)); if (e.rot) g(50, e.rot * DEG); if (e.wf !== 1) g(41, e.wf); if (e.obl) g(51, e.obl * DEG); g(7, 'Standard');
    if (e.gen) g(71, e.gen); if (e.ha) g(72, e.ha); if (e.al && (e.ha || e.va)) pt(11, [e.al[0], e.al[1], e.z]); ex(e);
  }
  function dim(e) {
    var t = e.type, kieu = { 20: 6, 21: 0, 22: 1, 23: 5, 24: 2, 25: 4, 26: 3 }[t];
    g(100, 'AcDbDimension'); g(2, e.ref.ten); pt(10, e.p10); pt(11, e.mid);
    g(70, kieu + 32 + (e.fl & 1 ? 0 : 128) + (t === 20 && (e.fl2 & 1) ? 64 : 0)); g(71, e.att); g(72, e.lss); g(41, e.lsf); g(42, e.meas);
    if (e.text) g(1, esc(e.text)); if (e.trot) g(53, e.trot * DEG); if (e.hdir) g(51, e.hdir * DEG); g(3, 'Standard'); ex(e);
    if (t === 21 || t === 22) { g(100, 'AcDbAlignedDimension'); if (e.p12[0] || e.p12[1]) pt(12, e.p12); pt(13, e.p13); pt(14, e.p14); if (t === 21) g(50, e.drot * DEG); if (e.obl) g(52, e.obl * DEG); if (t === 21) g(100, 'AcDbRotatedDimension'); }
    else if (t === 25 || t === 26) { g(100, t === 25 ? 'AcDbRadialDimension' : 'AcDbDiametricDimension'); pt(15, e.p15); g(40, e.llen); }
    else if (t === 20) { g(100, 'AcDbOrdinateDimension'); pt(13, e.p13); pt(14, e.p14); }
    else { g(100, t === 23 ? 'AcDb3PointAngularDimension' : 'AcDb2LineAngularDimension'); pt(13, e.p13); pt(14, e.p14); pt(15, e.p15); if (t === 24) pt(16, e.p16); }
  }
  function hatch(e) {
    g(100, 'AcDbHatch'); pt(10, [0, 0, e.z]); pt(210, e.ex); g(2, esc(e.name)); g(70, e.solid ? 1 : 0); g(71, 0); g(91, e.paths.length);
    e.paths.forEach(function (p) {
      g(92, p.flag);
      if (p.pts) { g(72, p.bulge ? 1 : 0); g(73, p.closed ? 1 : 0); g(93, p.pts.length); p.pts.forEach(function (q) { pt(10, [q[0], q[1]]); if (p.bulge) g(42, q[2]); }); }
      else {
        g(93, p.edges.length);
        p.edges.forEach(function (c) {
          g(72, c.k);
          if (c.k === 1) { pt(10, c.a); pt(11, c.b); }
          else if (c.k === 4) { g(94, c.deg); g(73, c.rat ? 1 : 0); g(74, c.per ? 1 : 0); g(95, c.knots.length); g(96, c.ctrl.length); c.knots.forEach(function (k) { g(40, k); }); c.ctrl.forEach(function (q) { pt(10, [q[0], q[1]]); if (c.rat) g(42, q[2]); }); }
          else { pt(10, c.c); if (c.k === 3) pt(11, c.maj); g(40, c.r); g(50, c.a0 * DEG); g(51, c.a1 * DEG); g(73, c.ccw ? 1 : 0); }
        });
      }
      g(97, 0); // không ghi liên kết tới đối tượng biên (chỉ giữ hình biên)
    });
    g(75, e.style); g(76, e.ptype);
    if (!e.solid) {
      g(52, e.ang * DEG); g(41, e.scale); g(77, e.dbl ? 1 : 0); g(78, e.lines.length);
      e.lines.forEach(function (l) { g(53, l.a * DEG); g(43, l.base[0]); g(44, l.base[1]); g(45, l.off[0]); g(46, l.off[1]); g(79, l.dash.length); l.dash.forEach(function (x) { g(49, x); }); });
    }
    g(98, e.seeds.length); e.seeds.forEach(function (q) { pt(10, q); });
  }
  function ent(e, owner) {
    var type = TEN[e.type];
    var self = head(type, e, owner, e.space);
    if (e.type === 19) { g(100, 'AcDbLine'); if (e.th) g(39, e.th); pt(10, e.a); pt(11, e.b); ex(e); }
    else if (e.type === 18 || e.type === 17) { g(100, 'AcDbCircle'); if (e.th) g(39, e.th); pt(10, e.c); g(40, e.r); ex(e); if (e.type === 17) { g(100, 'AcDbArc'); g(50, e.a0 * 180 / Math.PI); g(51, e.a1 * 180 / Math.PI); } }
    else if (e.type === 77) {
      g(100, 'AcDbPolyline'); g(90, e.pts.length); g(70, (e.closed ? 1 : 0) | (e.plgen ? 128 : 0)); if (e.cw) g(43, e.cw); if (e.z) g(38, e.z); if (e.th) g(39, e.th);
      e.pts.forEach(function (p, i) { pt(10, p); if (e.wid[i]) { g(40, e.wid[i][0]); g(41, e.wid[i][1]); } if (e.bul[i]) g(42, e.bul[i]); }); ex(e);
    } else if (e.type === 1) {
      text(e); g(100, 'AcDbText'); if (e.va) g(73, e.va);
    } else if (e.type === 44) {
      g(100, 'AcDbMText'); pt(10, e.ins); g(40, e.hgt); g(41, e.w); g(71, e.att >= 1 && e.att <= 9 ? e.att : 1); g(72, 5);
      var s = esc(e.text); while (s.length > 250) { g(3, s.slice(0, 250)); s = s.slice(250); } g(1, s); g(7, 'Standard'); ex(e); pt(11, e.xd);
    } else if (e.type === 7) { g(100, 'AcDbBlockReference'); g(2, e.ref.ten); pt(10, e.ins); g(41, e.s[0]); g(42, e.s[1]); g(43, e.s[2]); g(50, e.rot * 180 / Math.PI); if (e.atts.length) g(66, 1); ex(e);
      if (e.atts.length) {
        e.atts.forEach(function (a) {
          head('ATTRIB', a, self, a.space); text(a);
          g(100, 'AcDbAttribute'); g(280, 0); g(2, esc(a.tag)); g(70, a.aflag); if (a.flen) g(73, a.flen); if (a.va) g(74, a.va); if (a.lock) g(280, 1);
        });
        seqend(e, self, e.space);
      }
    } else if (e.type === 27) { g(100, 'AcDbPoint'); pt(10, e.c); if (e.th) g(39, e.th); ex(e); if (e.ang) g(50, e.ang * DEG); }
    else if (e.type === 31) { g(100, 'AcDbTrace'); e.pts.forEach(function (p, i) { pt(10 + i, [p[0], p[1], e.z]); }); if (e.th) g(39, e.th); ex(e); }
    else if (e.type === 35) { g(100, 'AcDbEllipse'); pt(10, e.c); pt(11, e.maj); ex(e); g(40, e.ratio); g(41, e.a0); g(42, e.a1); }
    else if (e.type === 36) {
      g(100, 'AcDbSpline'); g(70, e.flag); g(71, e.deg); g(72, e.knots.length); g(73, e.ctrl.length); g(74, e.fit.length);
      if (e.ctrl.length) { g(42, e.ktol); g(43, e.ctol); } else { g(44, e.ftol); if (e.t0.some(Number)) pt(12, e.t0); if (e.t1.some(Number)) pt(13, e.t1); }
      e.knots.forEach(function (k) { g(40, k); }); e.ctrl.forEach(function (p, i) { if (e.wts.length) g(41, e.wts[i]); pt(10, p); }); e.fit.forEach(function (p) { pt(11, p); });
    } else if (e.type === 15 || e.type === 16) {
      var d3 = e.type === 16;
      g(100, d3 ? 'AcDb3dPolyline' : 'AcDb2dPolyline'); g(66, 1); pt(10, [0, 0, d3 ? 0 : e.z]); if (e.th) g(39, e.th); g(70, e.flag);
      if (e.w0) g(40, e.w0); if (e.w1) g(41, e.w1); if (e.curve) g(75, e.curve); if (!d3) ex(e);
      e.vx.forEach(function (q) {
        head('VERTEX', q, self, e.space); g(100, 'AcDbVertex'); g(100, d3 ? 'AcDb3dPolylineVertex' : 'AcDb2dVertex'); pt(10, q.c);
        if (!d3) { if (q.w0 || e.w0 || e.w1) { g(40, q.w0); g(41, q.w1); } if (q.bul) g(42, q.bul); if (q.tan) g(50, q.tan * DEG); }
        g(70, d3 ? q.flag | 32 : q.flag);
      });
      seqend(e, self, e.space);
    } else if (e.type >= 20 && e.type <= 26) dim(e);
    else if (e.type === 78) hatch(e);
  }
  function blk(name, owner, base, space, list) {
    g(0, 'BLOCK'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space) g(67, 1); g(8, '0'); g(100, 'AcDbBlockBegin'); g(2, name); g(70, name.charAt(0) === '*' && !space && !/_Space$/.test(name) ? 1 : 0); pt(10, base); g(3, name); g(1, '');
    list.forEach(function (e) { ent(e, owner); });
    g(0, 'ENDBLK'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space) g(67, 1); g(8, '0'); g(100, 'AcDbBlockEnd');
  }
  var inBlock = new Map(); m.ents.forEach(function (e) { if (e.dest) { if (!inBlock.has(e.dest)) inBlock.set(e.dest, []); inBlock.get(e.dest).push(e); } });
  g(0, 'SECTION'); g(2, 'BLOCKS');
  blk('*Model_Space', msRec, [0, 0, 0], 0, []); blk('*Paper_Space', psRec, [0, 0, 0], 1, []);
  m.blocks.forEach(function (b) { blk(b.ten, recH.get(b), b.base, 0, inBlock.get(b) || []); });
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES'); m.ents.forEach(function (e) { if (!e.dest) ent(e, e.space === 1 ? psRec : msRec); }); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'OBJECTS'); g(0, 'DICTIONARY'); g(5, rootD); g(330, '0'); g(100, 'AcDbDictionary'); g(281, 1); g(3, 'ACAD_GROUP'); g(350, groupD); g(0, 'DICTIONARY'); g(5, groupD); g(330, rootD); g(100, 'AcDbDictionary'); g(281, 1); g(0, 'ENDSEC');
  g(0, 'EOF');
  L[seedAt] = hex(seed);
  return U.utf8(L.join('\r\n') + '\r\n');
}

function phanTich(b) {
  var res = cuu(b); if (!res) return null;
  res.m = model(res);
  return res;
}
KP.dwgSau = { cuu: phanTich, dxf: function (res) { return writeDxf(res.m); } };

function moTa(dem) { return Object.keys(dem).map(function (k) { return dem[k] + ' ' + k; }).join(', '); }
function laDwg(b, ctx) { return ctx.ext === 'dwg' || ctx.ext === 'sv$' || /^AC10/.test(U.str(b, 0, 4)); }
function soi(b, ctx) {
  if (b.length < 512 || b.length > 300e6 || !laDwg(b, ctx)) return;
  var ver = U.str(b, 0, 6), coDau = /^(AC|MC)\d/.test(ver);
  if (coDau && !VER[ver]) { ctx.add('info', 'dwg-sau-doi', 'Chưa cứu được hình học cho đời ' + ver + ' (chỉ làm AC1015, AC1018, AC1024, AC1027, AC1032)'); return; }
  var res;
  try { res = phanTich(b); } catch (e) { ctx.add('info', 'dwg-sau-loi', 'Bộ cứu hình học gặp lỗi: ' + e.message); return; }
  var st = res.st, m = res.m, n = m.ents.length;
  // không đọc được đối tượng nào thì không có bằng chứng mới: để chẩn đoán cũ (file 70) quyết định
  if (!res.kho.m.size && !st.tong) return;
  var hong = !coDau || st.saiCrc > 0 || st.trangHong > 0 || !st.mapDu;
  ctx.dwgSau = res;
  if (hong) ctx.add('loi', 'dwg-sau-hong', 'Cấu trúc bên trong DWG bị hỏng' + (st.saiCrc ? ': ' + st.saiCrc + ' đối tượng sai CRC/mất' : '') + (st.trangHong ? ', ' + st.trangHong + ' trang dữ liệu hỏng' : '') + (!st.mapDu ? ', bảng vị trí đối tượng mất hoặc không đủ' : ''));
  if (n) ctx.add('info', 'dwg-sau', (hong ? 'Cứu được hình học: ' : 'Đọc kiểm được hình học: ') + moTa(m.rep.dem), hong ? 'Bấm sửa để xuất DXF mới.' : '');
  else if (hong) ctx.add('info', 'dwg-sau-0', 'Không cứu được thực thể hình học nào');
}
function ghi(b, ctx, out) {
  var res = ctx.dwgSau; if (!res || !res.m.ents.length) return;
  var st = res.st, m = res.m, khac = moTa(st.khac), loi = moTa(st.loiLoai), boq = m.rep.boLoi;
  out.push({ name: U.stem(ctx.name) + '.cuu-hinh-hoc.dxf', bytes: writeDxf(m), mota: 'Hình học cứu từ DWG (' + moTa(m.rep.dem) + ') – DXF mới, mở bằng AutoCAD rồi Save As DWG', tin: st.saiCrc || st.quet || st.trangHong ? 55 : 75 });
  var a = ['Xuất DXF mới: ' + moTa(m.rep.dem) + '. Mỗi đối tượng đã qua kiểm CRC và khớp độ dài.',
    'KHÔNG có trong DXF: kiểu nét, độ dày nét, kiểu chữ (font), kiểu dim, định nghĩa thuộc tính (ATTDEF), đường dẫn chú thích (leader), khối 3D, lưới, layout giấy phụ. HATCH chỉ giữ biên và mẫu (không liên kết với đối tượng biên).' + (khac ? ' Trong bản vẽ có: ' + khac + '.' : '') + (st.lop ? ' Đối tượng lớp riêng/proxy: ' + st.lop + '.' : '')];
  if (st.saiCrc) a.push('Bỏ ' + st.saiCrc + ' đối tượng sai CRC hoặc ngoài file (không đoán).');
  if (loi) a.push('Không giải được (bỏ): ' + loi + '.');
  if (res.kho.trung.size) a.push('Bỏ ' + res.kho.trung.size + ' đối tượng có hai bản khác nhau.');
  Object.keys(boq).forEach(function (k) { a.push('Bỏ ' + boq[k] + ' thực thể: ' + k + '.'); });
  if (m.rep.thieuAtt) a.push('Thiếu ' + m.rep.thieuAtt + ' thuộc tính (ATTRIB) của block không đọc được.');
  if (m.rep.lopMat) a.push(m.rep.lopMat + ' thực thể mất tên layer, đặt vào layer "MAT_LOP_…".');
  if (st.quet) a.push('CHÚ Ý: ' + st.quet + ' đối tượng tìm bằng cách quét (mất bảng vị trí): có thể lẫn đối tượng đã bị xóa trước khi lưu. Hãy kiểm tra bằng mắt.');
  out.actions = (out.actions || []).concat(a); out.partial = true;
}
['dwg', 'unknown'].forEach(function (id) { // 'unknown': DWG mất đầu file
  var cu = KP.formats[id];
  KP.formats[id] = {
    analyze: function (b, ctx) { if (cu && cu.analyze) cu.analyze(b, ctx); soi(b, ctx); },
    repair: function (b, ctx, out, opts) { if (cu && cu.repair) cu.repair(b, ctx, out, opts); ghi(b, ctx, out); }
  };
});
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Dựng lại 512 byte header của file OLE/CFB (DOC, XLS, PPT cũ, RVT/RFA, MAX) khi header bị xóa/ghi rác mà THÂN còn.
   Theo [MS-CFB]: sector n nằm ở (n+1)*ss; FAT tự đánh dấu sector của mình bằng FFFFFFFD (DIFAT: FFFFFFFC).
   Chỉ xuất file khi mọi chuỗi luồng nhất quán; KHÔNG kiểm được nội dung bên trong (OLE không có tổng kiểm). */
var ENDC = 0xFFFFFFFE, FREE = 0xFFFFFFFF, FATS = 0xFFFFFFFD, DIFS = 0xFFFFFFFC, CUTOFF = 4096;
var SIG = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];
var ROOTNAME = (function () { var a = []; 'Root Entry'.split('').forEach(function (c) { a.push(c.charCodeAt(0), 0); }); a.push(0, 0); return a; })();

function thu(b, ss) {
  var E = ss / 4, nsect = Math.floor(b.length / ss) - 1, s, p, i;
  if (nsect < 2) return null;
  var roots = [];
  for (s = 0; s < nsect; s++) { var o = (s + 1) * ss; if (U.startsWith(b, ROOTNAME, o) && b[o + 66] === 5) roots.push(s); }
  if (!roots.length) return null;
  function ent(s, p) { return U.u32(b, (s + 1) * ss + 4 * p); }
  // sector "trông như FAT/DIFAT/miniFAT": mọi giá trị hợp lệ và không trùng nhau
  var cand = new Uint8Array(nsect), stamp = new Int32Array(nsect), markers = [];
  for (s = 0; s < nsect; s++) {
    var co = false, ok = true, thuc = 0;
    for (p = 0; p < E; p++) {
      var v = ent(s, p);
      if (v === FREE) continue;
      thuc++;
      if (v === ENDC || v === DIFS) continue;
      if (v === FATS) { co = true; continue; }
      if (v >= nsect || stamp[v] === s + 1) { ok = false; break; }
      stamp[v] = s + 1;
    }
    if (ok && thuc) { cand[s] = 1; if (co) markers.push(s); }
  }
  if (!markers.length) return { loi: 'thấy thư mục "Root Entry" nhưng không còn sector bảng FAT nào' };
  function vote(s) { // FAT thứ k: mục p thường trỏ tới sector kế tiếp kE+p+1
    var c = {}, best = -1, n = 0;
    for (var p = 0; p < E; p++) { var v = ent(s, p); if (v < nsect && (v - p - 1) >= 0 && (v - p - 1) % E === 0) { var k = (v - p - 1) / E; c[k] = (c[k] || 0) + 1; if (c[k] > n) { n = c[k]; best = k; } } }
    return best;
  }
  var F = {}, D = {}, q = markers.slice(), seen = {};
  function hopLe(m, k) { for (var p = 0; p < E; p++) { var v = ent(m, p); if ((v === FATS || v === DIFS) && !(k * E + p < nsect && cand[k * E + p])) return false; } return true; }
  while (q.length) {
    var m = q.shift(); if (seen[m]) continue; seen[m] = 1;
    var ks = [vote(m)]; if (ent(m, m % E) === FATS) ks.push(Math.floor(m / E));
    for (i = 0; i * E < nsect; i++) ks.push(i);
    var k = -1; for (i = 0; i < ks.length; i++) if (ks[i] >= 0 && hopLe(m, ks[i])) { k = ks[i]; break; }
    if (k < 0) continue;
    for (p = 0; p < E; p++) { var w = ent(m, p); if (w === FATS) { F[k * E + p] = 1; q.push(k * E + p); } else if (w === DIFS) D[k * E + p] = 1; }
  }
  var fats = Object.keys(F).map(Number).sort(function (a, c) { return a - c; }), difs = Object.keys(D).map(Number);
  if (!fats.length) return { loi: 'không xác định được sector bảng FAT' };
  // DIFAT mở rộng còn nguyên trong thân: cho đúng thứ tự FAT từ số 109 trở đi
  var known = {}, dif0 = ENDC;
  if (difs.length) {
    var tro = {}; difs.forEach(function (d) { var nx = ent(d, E - 1); if (nx !== ENDC && nx !== FREE) tro[nx] = 1; });
    var heads = difs.filter(function (d) { return !tro[d]; });
    if (heads.length !== 1) return { loi: 'chuỗi DIFAT không còn liền mạch' };
    dif0 = heads[0];
    var idx = 109, d = dif0, g = {};
    while (D[d] && !g[d]) { g[d] = 1; for (p = 0; p < E - 1; p++) { var x = ent(d, p); if (x !== FREE && x < nsect) known[idx + p] = x; } idx += E - 1; d = ent(d, E - 1); }
  }
  var n = fats.length, daBiet = {}; Object.keys(known).forEach(function (k) { daBiet[known[k]] = 1; });
  function xep(theoVote) {
    var a = new Array(n), used = {}, i;
    for (i in known) { if (+i >= n || !F[known[i]]) return null; a[i] = known[i]; used[known[i]] = 1; }
    if (theoVote) fats.forEach(function (s) { var k = vote(s); if (!used[s] && k >= 0 && k < n && a[k] === undefined) { a[k] = s; used[s] = 1; } });
    var rest = fats.filter(function (s) { return !used[s]; }), j = 0;
    for (i = 0; i < n; i++) if (a[i] === undefined) a[i] = rest[j++];
    return a;
  }
  var lyDo = 'chuỗi luồng không nhất quán';
  for (var way = 0; way < 2; way++) {
    var order = xep(way === 1); if (!order) continue;
    var fat = new Uint32Array(n * E), bad = false, nF = 0, nD = 0;
    for (i = 0; i < n; i++) for (p = 0; p < E; p++) fat[i * E + p] = ent(order[i], p);
    for (i = 0; i < fat.length; i++) { if (fat[i] === FATS) { nF++; if (!F[i]) bad = true; } else if (fat[i] === DIFS) { nD++; if (!D[i]) bad = true; } }
    if (bad || nF !== n || nD !== difs.length) { lyDo = 'bảng FAT ghép lại không tự khớp (mất sector FAT hoặc file bị cắt)'; continue; }
    for (var r = 0; r < roots.length; r++) {
      var res = kiem(b, ss, nsect, fat, roots[r], order, difs);
      if (res.ok) { res.ss = ss; res.fats = order; res.dif0 = dif0; res.ndif = difs.length; res.dir0 = roots[r]; return res; }
      lyDo = res.loi;
    }
  }
  return { loi: lyDo };
}

function kiem(b, ss, nsect, fat, dir0, fats, difs) {
  var E = ss / 4, used = new Uint8Array(nsect), i;
  fats.concat(difs).forEach(function (s) { used[s] = 1; });
  function chain(start, mark) {
    var out = [], s = start, local = {};
    while (s !== ENDC) { if (s >= nsect || s >= fat.length || used[s] || local[s]) return null; local[s] = 1; out.push(s); s = fat[s]; }
    if (mark) out.forEach(function (x) { used[x] = 1; });
    return out;
  }
  var dch = chain(dir0, true); if (!dch) return { loi: 'chuỗi thư mục bị đứt' };
  var dd = U.concat(dch.map(function (s) { return b.subarray((s + 1) * ss, (s + 2) * ss); })), ne = dd.length / 128;
  function e(id) { var o = id * 128; return { type: dd[o + 66], nl: U.u16(dd, o + 64), name: U.utf16le(dd, o, Math.max(0, U.u16(dd, o + 64) - 2)), l: U.u32(dd, o + 68), r: U.u32(dd, o + 72), c: U.u32(dd, o + 76), start: U.u32(dd, o + 116), size: U.u32(dd, o + 120) }; }
  var rt = e(0), streams = [], vis = {}, st = [rt.c];
  while (st.length) {
    var id = st.pop(); if (id === FREE) continue;
    if (id >= ne || vis[id] || !id) return { loi: 'cây thư mục hỏng' }; vis[id] = 1;
    var x = e(id); if ((x.type !== 1 && x.type !== 2) || x.nl < 2 || x.nl > 64) return { loi: 'mục thư mục hỏng' };
    st.push(x.l, x.r); if (x.type === 1) st.push(x.c); else streams.push(x);
  }
  if (!streams.length) return { loi: 'thư mục không có luồng dữ liệu nào' };
  if (rt.size) { var mc = chain(rt.start, true); if (!mc || mc.length !== Math.ceil(rt.size / ss)) return { loi: 'chuỗi miniStream không khớp độ dài' }; }
  var small = [];
  for (i = 0; i < streams.length; i++) {
    var t = streams[i]; if (!t.size) continue;
    if (t.size < CUTOFF) { small.push(t); continue; }
    var c = chain(t.start, true); if (!c || c.length !== Math.ceil(t.size / ss)) return { loi: 'luồng "' + t.name + '" đứt hoặc sai độ dài' };
  }
  var mf0 = ENDC, nmf = 0, dapAn = 0;
  if (small.length) {
    var nmini = Math.floor(rt.size / 64), pointed = new Uint8Array(nsect);
    for (i = 0; i < nsect && i < fat.length; i++) if (!used[i] && fat[i] < nsect) pointed[fat[i]] = 1;
    for (i = 0; i < nsect && i < fat.length; i++) {
      if (used[i] || pointed[i] || fat[i] === FREE) continue;
      var h = chain(i, false); if (!h || h.length * E < nmini) continue;
      var mfat = []; h.forEach(function (s) { for (var p = 0; p < E; p++) mfat.push(U.u32(b, (s + 1) * ss + 4 * p)); });
      var mu = {}, good = small.every(function (t) {
        var s = t.start, need = Math.ceil(t.size / 64);
        for (var k = 0; k < need; k++) { if (s >= nmini || mu[s]) return false; mu[s] = 1; s = mfat[s]; }
        return s === ENDC;
      });
      if (good) { if (!dapAn) { mf0 = i; nmf = h.length; } dapAn++; }
    }
    if (!dapAn) return { loi: 'không tìm được miniFAT khớp các luồng nhỏ' };
  }
  return { ok: true, mf0: mf0, nmf: nmf, ndir: dch.length, ten: streams.map(function (s) { return s.name; }), nhieuMiniFat: dapAn > 1 };
}

/* Trả {ok, bytes, ss, ten, tin} | {ok:false, loi} | null (không có dấu hiệu thân OLE). KHÔNG sửa b. */
function dungLai(b) {
  if (b.length < 1536) return null;
  var fail = null;
  var sizes = [512, 4096];
  for (var i = 0; i < 2; i++) {
    var r = thu(b, sizes[i]);
    if (!r) continue;
    if (!r.ok) { fail = fail || { ok: false, loi: r.loi }; continue; }
    var out = U.copy(b), ss = r.ss, k;
    out.fill(0, 0, ss === 4096 ? 4096 : 512); // v4: header chiếm trọn sector đầu, phần dư là số 0
    out.set(SIG, 0); U.w16(out, 24, 0x3E); U.w16(out, 26, ss === 512 ? 3 : 4); U.w16(out, 28, 0xFFFE); U.w16(out, 30, ss === 512 ? 9 : 12); U.w16(out, 32, 6);
    U.w32(out, 40, ss === 512 ? 0 : r.ndir); U.w32(out, 44, r.fats.length); U.w32(out, 48, r.dir0); U.w32(out, 56, CUTOFF);
    U.w32(out, 60, r.mf0); U.w32(out, 64, r.nmf); U.w32(out, 68, r.dif0); U.w32(out, 72, r.ndif);
    for (k = 0; k < 109; k++) U.w32(out, 76 + 4 * k, k < r.fats.length ? r.fats[k] : FREE);
    return { ok: true, bytes: out, ss: ss, ten: r.ten, nFat: r.fats.length, ndif: r.ndif, tin: r.nhieuMiniFat ? 55 : 85 };
  }
  return fail;
}
KP.oleDau = { dungLai: dungLai };

function headerDung(b) {
  if (!U.startsWith(b, SIG)) return false;
  if (U.u16(b, 30) === 12) { // v4: KP.cfbOpen (70) tính sai vị trí sector 4096, nên tự kiểm header ở đây
    if (!U.startsWith(b, ROOTNAME, (U.u32(b, 48) + 1) * 4096)) return false;
    var nf = U.u32(b, 44); if (!nf) return false;
    for (var i = 0; i < Math.min(nf, 109); i++) { var f = U.u32(b, 76 + 4 * i), mk = Math.floor(f / 1024); if (mk < Math.min(nf, 109) && U.u32(b, (U.u32(b, 76 + 4 * mk) + 1) * 4096 + 4 * (f % 1024)) !== FATS) return false; } // FAT số 109+ nằm trong DIFAT: không kiểm ở đây
    return true;
  }
  var cf = KP.cfbOpen(b); if (!cf || !cf.root || cf.badFat || cf.errs.length) return false;
  return cf.entries.every(function (e) { return e.type !== 2 || !cf.read(e).cut; });
}
var BO = { 'ole-hdr': 1, 'dau-hong': 1, 'khong-nhan': 1, 'sai-duoi': 1, 'duoi-la': 1, 'duoi': 1, 'ole-dir': 1, 'ole-stream': 1, 'ole-cau-truc': 1, 'ole-cut': 1, 'ole-fat': 1, 'rvt-info': 1, 'loi-phan-tich': 1 };
function tinhLai(res) {
  var n = { loi: 0, 'canh-bao': 0, ok: 0, info: 0 };
  res.findings.forEach(function (f) { n[f.nivel] = (n[f.nivel] || 0) + 1; });
  res.dem = n;
  res.suckhoe = n.loi ? (res.meta.coHuongKhac || res.meta.ransomware ? 'khong-cuu' : 'hong') : n['canh-bao'] ? 'nhe' : 'tot';
}
function bocA(cu) {
  return function (b, name, opts) {
    var res = cu(b, name, opts);
    try {
      var goc = U.u8(b);
      if (!/^(unknown|zero|txt|ole|rvt)$/.test(res.loai) || res.meta.ransomware || headerDung(goc)) return res;
      var r = dungLai(goc); if (!r) return res;
      var ctx = res.ctx, coSig = U.startsWith(goc, SIG);
      if (!r.ok) {
        if (!coSig) { ctx.add('loi', 'ole-dau-khong', 'Thân file còn dấu vết OLE nhưng KHÔNG dựng lại được header', 'Lý do: ' + r.loi + '. Không tạo file để tránh đưa ra bản sai.'); tinhLai(res); }
        return res;
      }
      var det = KP.detect(r.bytes, name);
      res.findings = ctx.findings = res.findings.filter(function (f) { return !BO[f.ma]; });
      ctx.add('loi', 'ole-dau-mat', 'Phần đầu OLE (header) bị mất hoặc ghi rác: phần mềm không mở được', 'Thân file còn đủ để dựng lại header.');
      ctx.add('info', 'ole-dau-dung-lai', 'Dựng lại được header (sector ' + r.ss + ' byte, ' + r.nFat + ' sector FAT): ' + r.ten.length + ' luồng có chuỗi nhất quán', 'Luồng: ' + r.ten.slice(0, 40).join(', ') + (r.ten.length > 40 ? '…' : '') + '. Bấm sửa để lấy bản sao. Độ dài/chuỗi đã kiểm; nội dung bên trong không có tổng kiểm, cần mở bằng phần mềm gốc để xác nhận.');
      ctx.oleDau = r; res.meta.oleDau = { ss: r.ss, luong: r.ten };
      res.loai = det.id; res.nhan = det.nhan; res.chiTietLoai = det.chiTiet; res.chacChan = det.chacChan; ctx.det = det;
      res.cheDo = 'sua-duoc'; tinhLai(res); res.huongKhac = KP.goiY(res, ctx);
    } catch (e) { res.findings.push({ nivel: 'info', ma: 'ole-dau-loi', tieuDe: 'Bước dựng lại header OLE gặp lỗi', chiTiet: e.message }); }
    return res;
  };
}
function bocR(cu) {
  return function (b, name, analysis, opts) {
    analysis = analysis || KP.analyze(b, name, opts);
    var r = analysis.ctx.oleDau;
    if (!r) return cu(b, name, analysis, opts);
    var det = analysis.ctx.det, ext = U.extOf(name), duoi = /^(rvt|rfa|rte|rft|max|doc|xls|ppt|msg|vsd|pub|mpp|dot|xlt|pps)$/.test(ext) ? ext : (det.hint || KP.duoiDung(det, ext) || 'doc');
    var out = [{ name: U.stem(name) + '.khoi-phuc.' + duoi, bytes: r.bytes, mota: 'Bản sao đã dựng lại header OLE (' + r.ten.length + ' luồng): mở bằng phần mềm gốc để kiểm tra', tin: r.tin }];
    out.actions = ['Dựng lại 512 byte header + DIFAT từ bảng FAT còn trong thân file, trên bản sao.'];
    if (KP.officeCu && det.id === 'ole') { // cho xem ngay chữ/bảng trích được
      try { var them = KP.officeCu.trich(r.bytes, out[0].name); (them || []).forEach(function (o) { out.push(o); }); if (them && them.actions) out.actions = out.actions.concat(them.actions); } catch (e) { }
    }
    return out;
  };
}
/* KP.analyze / KP.repair khai ở 90-core.js (nạp sau): bọc lúc được gán, nối tiếp móc đã có (76) */
function moc(ten, boc) {
  var d = Object.getOwnPropertyDescriptor(KP, ten), cur;
  if (d && d.set) { Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: d.get, set: function (f) { d.set(boc(f)); } }); return; }
  cur = KP[ten] && boc(KP[ten]);
  Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: function () { return cur; }, set: function (f) { cur = boc(f); } });
}
moc('analyze', bocA); moc('repair', bocR);
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* SketchUp 2021+: sau phần đầu là một gói ZIP (model.dat, vật liệu XML, ảnh texture). Cứu từng mục kể cả mất thư mục trung tâm.
   Nguồn (như 76-phien-ban.js): https://github.com/hew3d/openskp (mới khảo sát bản 26.x; 2021–2025 là SUY LUẬN cùng kiểu),
   https://dev.to/erechnung-ki/a-skp-file-wont-open-check-the-version-header-before-you-downgrade-or-export-4lb
   Tên mục ảnh thu nhỏ KHÔNG được nguồn nào nêu: chỉ gọi là thu nhỏ khi tên có "thumb"/"preview". CHỈ ĐỌC. */
var ANH = /\.(png|jpe?g|bmp|tiff?|gif|webp)$/i, MAX = 60;
function goi(b) {
  var dau = KP.zip.scanLocal(b, 1); if (!dau.length) return null;
  var v = /\{(\d+)\./.exec(U.utf16le(b, 0, 160));
  if (v && +v[1] < 21) return null;
  var z = KP.zip.load(b.subarray(dau[0].lh), true);
  if (!z.entries.some(function (e) { return /(^|\/)model\.dat$|material|\.xml$/i.test(e.name) || ANH.test(e.name); })) return null;
  var r = { mode: z.mode, start: dau[0].lh, muc: z.entries.filter(function (e) { return !/\/$/.test(e.name); }) };
  r.hong = r.muc.filter(function (e) { return e.status !== 'ok' && e.status !== 'la'; });
  r.anh = r.muc.filter(function (e) { return ANH.test(e.name); });
  r.vatLieu = r.muc.filter(function (e) { return /\.xml$/i.test(e.name) && /material/i.test(e.name); });
  r.model = r.muc.filter(function (e) { return /(^|\/)model\.dat$/i.test(e.name); })[0];
  return r;
}
KP.skpGoi = goi;
function sach(n) { return n.split(/[\\\/]+/).filter(function (p) { return p && p !== '.' && p !== '..'; }).join('/').replace(/[\x00-\x1F<>:"|?*]/g, '_') || 'muc'; }
function tinhLai(res) {
  var n = { loi: 0, 'canh-bao': 0, ok: 0, info: 0 };
  res.findings.forEach(function (f) { n[f.nivel] = (n[f.nivel] || 0) + 1; });
  res.dem = n;
  res.suckhoe = n.loi ? (res.meta.coHuongKhac || res.meta.ransomware ? 'khong-cuu' : 'hong') : n['canh-bao'] ? 'nhe' : 'tot';
}
function bocA(cu) {
  return function (b, name, opts) {
    var res = cu(b, name, opts);
    try {
      if (!(res.loai === 'skp' || /^(skp|skb)$/.test(U.extOf(name))) || res.meta.ransomware) return res;
      var g = goi(U.u8(b)); if (!g) return res;
      var ctx = res.ctx; ctx.skpGoi = g;
      var ds = g.anh.map(function (e) { return e.name + (e.status === 'ok' ? '' : ' (hỏng/cụt)'); });
      res.meta.skpGoi = { muc: g.muc.length, anh: g.anh.length, vatLieu: g.vatLieu.length, hong: g.hong.length, cheDo: g.mode, coModel: !!g.model };
      res.findings = ctx.findings = res.findings.filter(function (f) { return f.ma !== 'skp-dai'; });
      ctx.add('info', 'skp-goi', 'Gói SketchUp 2021+: đọc được ' + g.muc.length + ' mục, ' + g.anh.length + ' ảnh/texture, ' + g.vatLieu.length + ' file vật liệu', ds.slice(0, 30).join(', ') + (ds.length > 30 ? '…' : ''));
      if (g.mode !== 'cd') ctx.add('loi', 'skp-goi-cut', 'Gói ZIP bên trong mất/hỏng mục lục cuối file: file bị cắt cụt hoặc ghi dở', 'Đọc lại được bằng cách quét từng mục; các mục nằm sau chỗ cắt đã mất, không biết có bao nhiêu.');
      if (g.hong.length) ctx.add('loi', 'skp-goi-hong', g.hong.length + ' mục trong gói bị hỏng/cụt: ' + g.hong.slice(0, 6).map(function (e) { return e.name; }).join(', '));
      if (g.mode === 'cd' && !g.hong.length) ctx.add('ok', 'skp-goi-ok', 'Mọi mục trong gói đọc đủ, CRC khớp (chưa kiểm được cấu trúc mô hình bên trong model.dat)');
      if (!g.model) ctx.add('canh-bao', 'skp-goi-model', 'Không thấy model.dat (phần hình học): chỉ còn texture/vật liệu');
      res.cheDo = 'sua-duoc'; tinhLai(res); res.huongKhac = KP.goiY(res, ctx);
    } catch (e) { res.findings.push({ nivel: 'info', ma: 'skp-goi-loi', tieuDe: 'Đọc gói SKP 2021+ gặp lỗi', chiTiet: e.message }); }
    return res;
  };
}
function bocR(cu) {
  return function (b, name, analysis, opts) {
    analysis = analysis || KP.analyze(b, name, opts);
    var out = cu(b, name, analysis, opts), g = analysis.ctx.skpGoi;
    if (!g || analysis.suckhoe === 'tot') return out;
    var stem = U.stem(name), goiLai = [], moi = [], dem = {}, k = 0, nAnh = 0;
    g.muc.forEach(function (e) {
      var d = e.data || e.raw; if (!d || !d.length || e.status === 'mahoa' || e.status === 'la') return;
      var thumb = ANH.test(e.name) && /thumb|preview/i.test(e.name), anh = ANH.test(e.name), du = e.status === 'ok';
      if (!anh && !/\.xml$/i.test(e.name)) return;
      var ten = sach(e.name);
      goiLai.push({ name: (du ? '' : 'bi-cut/') + ten, method: 0, raw: d, usize: d.length, crc: U.crc32(d) });
      if (!anh) return;
      nAnh++; dem[d.length + ':' + e.crc] = 1; dem[d.length + ':' + U.crc32(d)] = 1;
      if (k >= MAX) return; k++;
      var goc = ten.split('/').pop(), duoi = goc.slice(goc.lastIndexOf('.'));
      moi.push({ name: stem + (thumb ? '.thu-nho' : '.texture-' + (k < 10 ? '0' : '') + k) + '.' + (thumb ? duoi.slice(1) : goc), bytes: U.copy(d), mota: (thumb ? 'Ảnh thu nhỏ' : 'Texture') + ' "' + e.name + '" trong gói SKP' + (du ? ', đọc đủ' : ', BỊ CỤT/HỎNG'), tin: du ? (thumb ? 70 : 90) : 25 });
    });
    if (!goiLai.length) return out;
    moi.push({ name: stem + '.vat-lieu-texture.zip', bytes: KP.zip.writeZip(goiLai), mota: nAnh + ' ảnh và ' + (goiLai.length - nAnh) + ' file XML cứu từ gói SKP, giữ đường dẫn gốc (mục cụt nằm trong bi-cut/). Không phải mô hình.', tin: 60 });
    // bỏ ảnh cắt thô trùng với mục đã lấy có tên
    var kq = moi.concat(out.filter(function (o) { return !(/\.(anh-nhung-\d+|xem-truoc)\./.test(o.name) && dem[o.bytes.length + ':' + U.crc32(o.bytes)]); }));
    kq.actions = (out.actions || []).concat(['Mở gói ZIP bên trong SKP 2021+: lấy ' + nAnh + ' ảnh/texture và vật liệu XML (không ghi lại SKP).']);
    kq.partial = true; kq.khongVaDuoc = out.khongVaDuoc;
    return kq;
  };
}
function moc(ten, boc) {
  var d = Object.getOwnPropertyDescriptor(KP, ten), cur;
  if (d && d.set) { Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: d.get, set: function (f) { d.set(boc(f)); } }); return; }
  cur = KP[ten] && boc(KP[ten]);
  Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: function () { return cur; }, set: function (f) { cur = boc(f); } });
}
moc('analyze', bocA); moc('repair', bocR);
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Cắt tìm file bên trong dữ liệu thô (ảnh ổ đĩa .img/.dd, file hỏng đầu, dump). Chỉ đọc.
   Trả mảng { loai, offset, length, uocLuong, ten }. Với uocLuong=true độ dài là ước lượng (tới chữ ký kế). */
/* Ước độ dài file RAW/TIFF tại vị trí i: đi theo chuỗi IFD (và SubIFD), lấy điểm cuối lớn nhất của dải/ô dữ liệu và ảnh JPEG nhúng. Trả null nếu không giống TIFF/RAW thật. */
function tiffSpan(b, i) {
  var n = b.length, le = b[i] === 0x49, g16 = function (o) { return le ? U.u16(b, o) : U.be16(b, o); }, g32 = function (o) { return le ? U.u32(b, o) : U.be32(b, o); };
  if (i + 16 > n) return null; var first = g32(i + 4); if (first < 8 || first > 1048576 || i + first + 2 > n) return null;
  var q = [first], seen = 0, maxEnd = 0, cr = (b[i + 8] === 0x43 && b[i + 9] === 0x52 && b[i + 10] === 2), ok = false;
  function endOf(a, l) { if (a && l) a.forEach(function (x, j) { var e = x + (l[j] || 0); if (e > maxEnd && e < 4e9) maxEnd = e; }); }
  while (q.length && seen++ < 12) {
    var off = q.shift(); if (!off || i + off + 2 > n) continue; var cnt = g16(i + off); if (cnt < 3 || cnt > 300 || i + off + 2 + cnt * 12 + 4 > n) { if (seen === 1) return null; continue; }
    var prevTag = 0, so = null, bc = null, jo = null, jl = null, to = null, tb = null;
    for (var k = 0; k < cnt; k++) {
      var o = i + off + 2 + k * 12, tag = g16(o), ty = g16(o + 2), c = g32(o + 4), sz = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 8: 2, 9: 4, 10: 8, 12: 8, 16: 8, 13: 4 }[ty];
      if (!sz || tag < prevTag) { if (seen === 1) return null; break; } prevTag = tag;
      var tot = sz * c, vo = tot <= 4 ? o + 8 : i + g32(o + 8); if (tot > 4 && vo + tot > n) continue;
      var vals = (function (ty, c, vo) { var a = []; if ((ty === 3 || ty === 4 || ty === 13) && c <= 100000) for (var j = 0; j < c; j++) a.push(ty === 3 ? g16(vo + 2 * j) : g32(vo + 4 * j)); return a; })(ty, c, vo);
      if (tag === 273) so = vals; else if (tag === 279) bc = vals; else if (tag === 324) to = vals; else if (tag === 325) tb = vals; else if (tag === 513) jo = vals; else if (tag === 514) jl = vals; else if (tag === 330) vals.forEach(function (x) { q.push(x); });
    }
    endOf(so, bc); endOf(to, tb); endOf(jo, jl); ok = true;
    var nx = g32(i + off + 2 + cnt * 12); if (nx) q.push(nx);
  }
  if (!ok || maxEnd > 512e6) return null;
  return { len: maxEnd < 1024 ? 0 : maxEnd, cr2: cr };
}
/* Đoán nửa sau của JPEG bị chen: từ ranh giới 512 sau ảnh chen, lấy cụm không trống, không phải đầu file, mà đọc tiếp như dữ liệu ảnh (chỉ FF00/RSTn) tới một dấu EOI. Chỉ là suy đoán độ tin thấp. */
function ghepDuoi(b, from, n) {
  for (var s0 = from, tries = 0; s0 + 512 < n && tries < 64; s0 += 512, tries++) {
    var z = true; for (var k = s0; k < s0 + 512; k++) if (b[k] !== 0) { z = false; break; } if (z) continue;
    if (b[s0] === 0xFF && b[s0 + 1] === 0xD8) return null;
    var f = s0, lim = Math.min(n, s0 + 16e6);
    while (f < lim) { f = Uint8Array.prototype.indexOf.call(b.subarray(0, lim), 0xFF, f); if (f < 0 || f + 1 >= lim) return null; var m = b[f + 1]; if (m === 0xD9) return f > s0 ? { off: s0, end: f + 2 } : null; if (m === 0x00 || (m >= 0xD0 && m <= 0xD7)) f += 2; else if (m === 0xFF) f += 1; else return null; }
    return null;
  }
  return null;
}
KP.carve = function (b, opt) {
  opt = opt || {}; var res = [], max = opt.max || 5000, minKB = opt.minKB === undefined ? 1 : opt.minKB;
  function add(t, off, len, est, extra) { if (res.length < max) { var r = { loai: t, offset: off, length: len, uocLuong: !!est, ten: 'tim-duoc-' + ('0000' + res.length).slice(-4) + '-' + off.toString(16) }; if (extra) for (var k in extra) r[k] = extra[k]; res.push(r); } }
  var starts = [], sigs = [
    ['jpg', [0xFF, 0xD8, 0xFF]], ['png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]], ['pdf', U.ascii('%PDF-')], ['zip', [0x50, 0x4B, 3, 4]],
    ['gif', U.ascii('GIF89a')], ['gif', U.ascii('GIF87a')], ['psd', U.ascii('8BPS\x00\x01\x00\x00\x00\x00\x00\x00')], ['ole', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]],
    ['skp', [0xFF, 0xFE, 0xFF, 0x0E, 0x53, 0x00, 0x6B, 0x00, 0x65, 0x00]], ['dwg', U.ascii('AC10')], ['bmp', U.ascii('BM')], ['webp', U.ascii('RIFF')], ['raw', [0x49, 0x49, 0x2A, 0x00]], ['raw', [0x4D, 0x4D, 0x00, 0x2A]], ['raf', U.ascii('FUJIFILMCCD-RAW')], ['orf', [0x49, 0x49, 0x52, 0x4F]], ['rw2', [0x49, 0x49, 0x55, 0x00]], ['cr3', U.ascii('ftyp')]
  ];
  // một lượt quét theo byte đầu để nhanh
  var first = {}; sigs.forEach(function (s) { (first[s[1][0]] = first[s[1][0]] || []).push(s); });
  var n = b.length, i = 0, lastEnd = 0;
  while (i < n) {
    var cand = first[b[i]]; if (!cand) { i++; continue; }
    var hit = null;
    for (var k = 0; k < cand.length; k++) { var s = cand[k]; if (U.startsWith(b, s[1], i)) { hit = s; break; } }
    if (!hit) { i++; continue; }
    var t = hit[0], len = 0, est = false, extra = null;
    if (t === 'cr3') { if (i < 4 || i - 4 < lastEnd) { i++; continue; } var csz = U.be32(b, i - 4); if (csz < 16 || csz > 64 || !/^[A-Za-z0-9 ]{4}$/.test(U.str(b, i + 4, 4))) { i++; continue; } i -= 4; var brd = U.str(b, i + 8, 4); t = brd === 'crx ' ? 'cr3' : /^(heic|heix|hevc|mif1|msf1|avif|avis)/.test(brd) ? 'heic' : brd === 'qt  ' ? 'mov' : 'mp4'; }
    if (t === 'jpg' && !KP.dauJpegSach(b, i)) { i++; continue; } // FFD8FF ngẫu nhiên trong dữ liệu khác: không phải ảnh
    if (t === 'jpg') { var r = KP.jpegScan(b, i, Math.min(n, i + 80e6));
      if (r.scans && r.w >= 16 && r.sos) { // phân mảnh: có đầu ảnh JPEG khác nằm đúng ranh giới 512 byte ngay giữa dữ liệu ảnh này -> ảnh này bị file khác chen vào, cắt tại đó
        var endJ = r.eoi ? r.end - 2 : r.lastOk, fr = -1; for (var pj = (Math.floor(r.sos / 512) + 1) * 512; pj + 4 < endJ; pj += 512) { if (b[pj] === 0xFF && b[pj + 1] === 0xD8 && b[pj + 2] === 0xFF && (b[pj + 3] === 0xE0 || b[pj + 3] === 0xE1 || b[pj + 3] === 0xDB || b[pj + 3] === 0xEE)) { var r2 = KP.jpegScan(b, pj, Math.min(n, pj + 80e6)); if (r2.scans && r2.w >= 16) { fr = pj; break; } } }
        if (fr > 0) { len = fr - i; est = true; extra = { cut: true, phanManh: true }; var rb = KP.jpegScan(b, fr, Math.min(n, fr + 80e6)), tg = rb.eoi ? ghepDuoi(b, Math.ceil(rb.end / 512) * 512, n) : null; if (tg) extra.ghep = tg; }
      }
      if (len) { } else if (r.eoi && r.scans && r.w >= 16) len = r.end - i; else if (r.scans && r.w >= 16) { len = r.lastOk - i; est = true; extra = { cut: true }; } }
    else if (t === 'png') { var p = i + 8, ok = false; while (p + 12 <= n) { var l = U.be32(b, p), ty = U.str(b, p + 4, 4); if (!/^[A-Za-z]{4}$/.test(ty) || p + 12 + l > n) break; p += 12 + l; if (ty === 'IEND') { ok = true; break; } } if (U.str(b, i + 12, 4) === 'IHDR') { len = p - i; if (!ok) { est = true; extra = { cut: true }; } } }
    else if (t === 'pdf') { var e = U.indexOf(b, '%%EOF', i + 5), nx = U.indexOf(b, '%PDF-', i + 5), last = -1; if (e >= 0) { var q = e; while (q >= 0 && (nx < 0 || q < nx)) { last = q; q = U.indexOf(b, '%%EOF', q + 5); } } if (last >= 0) len = last + 5 - i; else { len = (nx > 0 ? nx : n) - i; est = true; } if (len < 200) len = 0; }
    else if (t === 'zip') { var ln = U.u16(b, i + 26); var okName = ln > 0 && ln < 300 && U.u16(b, i + 4) <= 100; if (okName) { var ee = U.indexOf(b, [0x50, 0x4B, 5, 6], i); if (ee >= 0 && ee + 22 <= n) { len = ee + 22 + U.u16(b, ee + 20) - i; } else { len = n - i; est = true; extra = { cut: true }; } if (len < 60) len = 0; } }
    else if (t === 'gif') { var w = KP.formats.gif; var gw = (function () { var q = i + 13, fl = b[i + 10]; if (fl & 0x80) q += 3 * (1 << ((fl & 7) + 1)); while (q < n) { var c = b[q]; if (c === 0x3B) return q + 1 - i; if (c === 0x21) { q += 2; while (q < n && b[q]) q += b[q] + 1; q++; } else if (c === 0x2C) { var lf = b[q + 9]; q += 10; if (lf & 0x80) q += 3 * (1 << ((lf & 7) + 1)); q++; while (q < n && b[q]) q += b[q] + 1; q++; } else return 0; } return 0; })(); len = gw; }
    else if (t === 'bmp') { var sz = U.u32(b, i + 2); if (U.u32(b, i + 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(b, i + 14)) >= 0 && sz > 54 && i + sz <= n) len = sz; }
    else if (t === 'webp') { if (U.str(b, i + 8, 4) === 'WEBP') { var rs = U.u32(b, i + 4) + 8; if (i + rs <= n) len = rs; } }
    else if (t === 'dwg') { if (/^AC10\d\d$/.test(U.str(b, i, 6)) && b[i + 6] === 0 && b[i + 7] === 0) { len = 0; est = true; extra = { chuaBietDoDai: true }; } }
    else if (t === 'psd') { var ch = U.be16(b, i + 12), hh = U.be32(b, i + 14), ww = U.be32(b, i + 18), dp = U.be16(b, i + 22); if (ch >= 1 && ch <= 56 && hh > 0 && ww > 0 && hh < 300000 && ww < 300000 && [1, 8, 16, 32].indexOf(dp) >= 0) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'ole') { if (b[i + 28] === 0xFE && b[i + 29] === 0xFF) { est = true; len = 0; extra = { chuaBietDoDai: true }; } }
    else if (t === 'raw') { var sp = tiffSpan(b, i); if (sp) { len = Math.min(sp.len, n - i); extra = { cr2: sp.cr2 }; if (sp.len) { for (var pq = i + 4096; pq + 16 < i + len; pq += 512) { if ((b[pq] === 0x49 && b[pq + 1] === 0x49 && b[pq + 2] === 0x2A && b[pq + 3] === 0) || (b[pq] === 0x4D && b[pq + 1] === 0x4D && b[pq + 2] === 0 && b[pq + 3] === 0x2A)) { var s2 = tiffSpan(b, pq); if (s2 && s2.len) { extra.daBiDe = len - (pq - i); len = pq - i; est = true; extra.cut = true; break; } } } } if (!sp.len) { est = true; extra.chuaBietDoDai = true; } else if (sp.len > n - i) { est = true; extra.cut = true; } } }
    else if (t === 'raf' || t === 'orf' || t === 'rw2') { est = true; len = 0; extra = { chuaBietDoDai: true }; }
    else if (t === 'cr3' || t === 'heic' || t === 'mp4' || t === 'mov') { var bp = i, okb = 0; while (bp + 8 <= n) { var bz = U.be32(b, bp), bt = U.str(b, bp + 4, 4); if (!/^[A-Za-z0-9 ]{4}$/.test(bt)) break; if (bz === 1) { if (bp + 16 > n) break; bz = U.be32(b, bp + 8) * 4294967296 + U.be32(b, bp + 12); } else if (bz === 0) bz = n - bp; if (bz < 8) break; bp += bz; okb++; if (bp >= n) break; } if (okb >= 2) { len = Math.min(bp, n) - i; if (bp > n) { est = true; extra = { cut: true }; } } }
    else if (t === 'skp') { est = true; len = 0; extra = { chuaBietDoDai: true }; }
    if (KP.rawThe && /^(raw|raf|orf|rw2|cr3)$/.test(t)) { var rt = KP.rawThe.soi(b, i, t, len, extra); if (rt) { len = rt.len; est = rt.est; if (extra) for (var ke in extra) if (ke === 'cr2') rt.extra.cr2 = extra.cr2; extra = rt.extra; } }
    if (len > 0 && len >= minKB * 1024 * (t === 'gif' || t === 'bmp' ? 0 : 1) && !(t === 'jpg' && len < 2048 && minKB >= 1)) { add(t, i, len, est, extra); var qua = !(est || t === 'zip') || (extra && extra.nhay); i += qua ? len : 4; lastEnd = i; if (qua) continue; }
    else if (extra && extra.chuaBietDoDai) { add(t, i, 0, true, extra); i += 8; continue; }
    else i++;
  }
  // gán độ dài ước lượng tới offset kế tiếp
  for (var j = 0; j < res.length; j++) if (res[j].chuaBietDoDai) { var nx2 = j + 1 < res.length ? res[j + 1].offset : n; res[j].length = Math.min(nx2 - res[j].offset, 2e9); }
  return res;
};
/* Cắt riêng một kết quả ra bản sao và đặt tên/đuôi theo loại */
KP.carveExtract = function (b, r) {
  var ext = r.duoi || { jpg: 'jpg', png: 'png', pdf: 'pdf', zip: 'zip', gif: 'gif', psd: 'psd', ole: 'ole', skp: 'skp', dwg: 'dwg', bmp: 'bmp', webp: 'webp', raw: r.cr2 ? 'cr2' : 'tif', raf: 'raf', orf: 'orf', rw2: 'rw2', cr3: 'cr3', heic: 'heic', mp4: 'mp4', mov: 'mov' }[r.loai];
  var bytes = U.copy(b.subarray(r.offset, r.offset + r.length)), name = r.ten + '.' + ext;
  if (r.loai === 'jpg' && r.ghep) { var a1 = b.subarray(r.offset, r.offset + r.length), t1 = b.subarray(r.ghep.off, r.ghep.end); bytes = new Uint8Array(a1.length + t1.length); bytes.set(a1, 0); bytes.set(t1, a1.length); name = r.ten + '.ghep-doan.jpg'; }
  if (r.loai === 'zip') { var k = KP.detect(bytes, name); if (k.id === 'docx' || k.id === 'xlsx' || k.id === 'pptx') { name = r.ten + '.' + k.id; r.loai = k.id; } }
  return { name: name, bytes: bytes };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Ghép file PHÂN MẢNH trong ảnh ổ. CHỈ trả kết quả khi tổng kiểm đúng (PNG: CRC mọi chunk + adler32;
   ZIP/DOCX/XLSX/PPTX/3MF/SKP mới: CRC32 mọi mục + tiêu đề khớp thư mục trung tâm). Chỉ đọc mảng vào.
   Giả định: các mảnh nằm đúng thứ tự, đi tới (khoảng hở dương), khoảng hở là bội của cluster tính từ đầu file.
   Chưa làm 3DM (CRC chunk của openNURBS không phủ hình học) và DWG (chưa có file thật để kiểm tổng kiểm trang). */

/* ---- ghép CRC32 (cách của zlib) ---- */
function mul(a, b) { var m = 0x80000000, p = 0; for (;;) { if (a & m) { p ^= b; if (!(a & (m - 1))) break; } m >>>= 1; b = b & 1 ? (b >>> 1) ^ 0xEDB88320 : b >>> 1; } return p >>> 0; }
var X2N = [0x40000000]; for (var q = 1; q < 32; q++) X2N[q] = mul(X2N[q - 1], X2N[q - 1]);
function crcNoi(c1, c2, len2) { var p = 0x80000000, k = 3, n = len2; while (n) { if (n % 2) p = mul(X2N[k & 31], p); n = Math.floor(n / 2); k++; } return (mul(p, c1) ^ c2) >>> 0; }

/* cắt đoạn logic [a, a+len) thành các mảnh vật lý, cuts = [[vị trí logic bắt đầu áp dụng, độ dịch]] tăng dần; độ dịch = vật lý - logic */
function manh(a, len, cuts) {
  var out = [], end = a + len, p = a;
  for (var i = 0; i < cuts.length && p < end; i++) {
    var hi = i + 1 < cuts.length ? Math.min(cuts[i + 1][0], end) : end;
    if (hi <= p) continue;
    out.push([p + cuts[i][1], hi - p]); p = hi;
  }
  return out;
}
function lay(b, parts) { // nối các mảnh thành bản sao; null nếu vượt mảng
  var n = 0, i; for (i = 0; i < parts.length; i++) { if (parts[i][0] < 0 || parts[i][0] + parts[i][1] > b.length) return null; n += parts[i][1]; }
  var o = new Uint8Array(n), k = 0; for (i = 0; i < parts.length; i++) { o.set(b.subarray(parts[i][0], parts[i][0] + parts[i][1]), k); k += parts[i][1]; } return o;
}
function gop(parts) { var o = []; parts.forEach(function (x) { var l = o[o.length - 1]; if (l && l[0] + l[1] === x[0]) l[1] += x[1]; else if (x[1]) o.push([x[0], x[1]]); }); return o; }
/* các ranh giới cluster (tính từ đầu file, toạ độ logic) trong (lo, hi] */
function ranhGioi(f0, lo, hi, c) { var a = []; for (var s = f0 + (Math.floor((lo - f0) / c) + 1) * c; s <= hi; s += c) a.push(s); return a; }

/* ================= PNG ================= */
var PNGSIG = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
function chu(x) { return (x >= 65 && x <= 90) || (x >= 97 && x <= 122); }
function dauChunk(h) { return h && U.be32(h, 0) < 0x4000000 && chu(h[4]) && chu(h[5]) && chu(h[6]) && chu(h[7]); }
function* giaiPng(b, i, o, stat) {
  var c = o.cluster, P = i + 8, g0 = 0, cuts = [[i, 0]], idat = [], nGap = 0, tick = 0, cache = new Map();
  if (i + 33 > b.length || U.str(b, i + 12, 4) !== 'IHDR') return null;
  function crcKhoi(phys, len) { // CRC khối đúng một cluster được nhớ lại giữa các độ hở
    if (len !== c) return U.crc32(b, phys, phys + len);
    var v = cache.get(phys); if (v === undefined) { v = U.crc32(b, phys, phys + len); cache.set(phys, v); } return v;
  }
  function thu(Pl, cs) { // chunk tại logic Pl với bảng dịch cs: trả {len, type} nếu CRC đúng
    var h = lay(b, manh(Pl, 8, cs)); if (!dauChunk(h)) return null;
    var L = U.be32(h, 0), d = lay(b, manh(Pl + 4, L + 8, cs)); if (!d) return null;
    return U.crc32(d, 0, L + 4) === U.be32(d, L + 4) ? { len: L, type: U.str(h, 4, 4), data: d } : null;
  }
  while (true) {
    var cur = [[i, 0]].concat(cuts.slice(1));
    var r = thu(P, cur), tiep = null;
    if (r) tiep = r;
    else {
      if (nGap >= o.toiDaKhoang) return null;
      var G = Math.min(o.hoToiDa - g0, b.length), hdr = lay(b, manh(P, 8, cur));
      // A) điểm cắt nằm trong 8 byte đầu chunk (hoặc ngay trước chunk)
      var sA = ranhGioi(i, P - 1, P + 7, c);
      for (var a = 0; a < sA.length && !tiep; a++) for (var g = c; g <= G && !tiep; g += c) {
        var cs = cur.concat([[sA[a], g0 + g]]), rr = thu(P, cs);
        if (rr) { tiep = rr; cuts.push([sA[a], g0 + g]); g0 += g; nGap++; }
        if (++tick % 256 === 0) yield;
      }
      // B) tiêu đề còn nguyên, điểm cắt nằm trong dữ liệu/CRC của chunk
      if (!tiep && dauChunk(hdr)) {
        var L = U.be32(hdr, 0), type = U.str(hdr, 4, 4), end = P + 12 + L, B = ranhGioi(i, P + 7, end - 1, c), d0 = P + 4, dE = end - 4;
        if (B.length && end + g0 <= b.length + o.hoToiDa) {
          var pre = [], acc = 0, last = d0;
          for (var k = 0; k < B.length && B[k] <= dE; k++) { acc = U.crc32(b, last + g0, B[k] + g0, acc); pre.push(acc); last = B[k]; if (++tick % 64 === 0) yield; }
          for (g = c; g <= G && !tiep; g += c) {
            var D = g0 + g; if (end + D > b.length) break;
            if (type !== 'IEND') { // lọc nhanh: ngay sau chunk phải là tiêu đề chunk kế (trừ khi tiêu đề đó lại bị cắt ngang)
              var off = (end - i) % c;
              if (off <= c - 8 && !(end + D + 8 <= b.length && dauChunk(b.subarray(end + D, end + D + 8)))) continue;
            }
            var suf = 0, sufLen = 0, hi = dE;
            for (k = B.length - 1; k >= 0 && !tiep; k--) {
              var s = B[k];
              if (s > dE) { // cắt ngang 4 byte CRC
                var t = thu(P, cur.concat([[s, D]])); if (t) { tiep = t; cuts.push([s, D]); }
                continue;
              }
              var n = hi - s; if (n) { suf = crcNoi(crcKhoi(s + D, n), suf, sufLen); sufLen += n; } hi = s;
              var want = U.be32(b, dE + D);
              if (crcNoi(pre[k], suf, sufLen) === want) { t = thu(P, cur.concat([[s, D]])); if (t) { tiep = t; cuts.push([s, D]); } }
              if (++tick % 512 === 0) yield;
            }
            if (tiep) { g0 = D; nGap++; }
            yield;
          }
        }
        // C) hai khoảng hở trong cùng một chunk (chỉ khi chunk nhỏ đủ để thử hết)
        if (!tiep && nGap + 2 <= o.toiDaKhoang && B.length >= 2 && B.length <= 24) {
          var cost = 0;
          for (var g2 = 2 * c; g2 <= G && !tiep; g2 += c) {
            var e2 = end + g0 + g2; if (e2 > b.length) break;
            if (type !== 'IEND' && !(e2 + 8 <= b.length && dauChunk(b.subarray(e2, e2 + 8)))) continue;
            for (var x = 0; x < B.length && !tiep; x++) for (var y = x + 1; y < B.length && !tiep; y++) for (var g1 = c; g1 < g2 && !tiep; g1 += c) {
              cost += L; if (cost > 3e8) { x = y = B.length; break; }
              cs = cur.concat([[B[x], g0 + g1], [B[y], g0 + g2]]); t = thu(P, cs);
              if (t) { tiep = t; cuts.push([B[x], g0 + g1], [B[y], g0 + g2]); g0 += g2; nGap += 2; }
              if (++tick % 16 === 0) yield;
            }
          }
        }
      }
    }
    if (!tiep) return null;
    if (tiep.type === 'IDAT') idat.push(tiep.data.subarray(4, 4 + tiep.len));
    P += 12 + tiep.len;
    if (tiep.type === 'IEND') break;
    if (++tick % 8 === 0) yield;
  }
  if (!nGap) return null; // liền mạch: để bộ cắt thường lo
  var z = KP.inflateZlib(U.concat(idat)); if (!z.complete || z.adlerBad) return null;
  return { loai: 'png', offset: i, length: P - i, parts: gop(manh(i, P - i, cuts)) };
}

/* ================= ZIP ================= */
function docCD(b, E) { // thư mục trung tâm liền ngay trước EOCD
  var n = U.u16(b, E + 10), size = U.u32(b, E + 12), off = U.u32(b, E + 16), p = E - size, list = [];
  if (!n || n === 0xFFFF || off === 0xFFFFFFFF || p < 0) return null;
  var cd = p;
  for (var k = 0; k < n; k++) {
    if (p + 46 > E || U.u32(b, p) !== 0x02014B50) return null;
    var nl = U.u16(b, p + 28), e = { flags: U.u16(b, p + 8), method: U.u16(b, p + 10), crc: U.u32(b, p + 16), csize: U.u32(b, p + 20), usize: U.u32(b, p + 24), lh: U.u32(b, p + 42), name: b.subarray(p + 46, p + 46 + nl) };
    if ((e.flags & 1) || (e.method !== 0 && e.method !== 8) || e.csize === 0xFFFFFFFF || e.usize > 512e6) return null; // không kiểm được thì không ghép
    list.push(e); p += 46 + nl + U.u16(b, p + 30) + U.u16(b, p + 32);
  }
  if (p !== E) return null;
  list.sort(function (x, y) { return x.lh - y.lh; });
  return { list: list, cd: cd, off: off };
}
function bang(a, b) { if (!a || a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
function kiemMuc(u, e, stat) { // u = đoạn logic [lh, lh kế) đã ghép
  if (!u || u.length < 30 || U.u32(u, 0) !== 0x04034B50 || U.u16(u, 8) !== e.method) return false;
  var nl = U.u16(u, 26), d0 = 30 + nl + U.u16(u, 28), dE = d0 + e.csize;
  if (dE > u.length || !bang(u.subarray(30, 30 + nl), e.name)) return false;
  if (e.flags & 8) { var p = dE; if (p + 12 > u.length) return false; if (U.u32(u, p) === 0x08074B50) p += 4; if (p + 12 > u.length || U.u32(u, p) !== e.crc || U.u32(u, p + 4) !== e.csize || U.u32(u, p + 8) !== e.usize) return false; }
  else if (U.u32(u, 14) !== e.crc || U.u32(u, 18) !== e.csize || U.u32(u, 22) !== e.usize) return false;
  if (e.method === 0) return e.csize === e.usize && U.crc32(u, d0, dE) === e.crc;
  var r = KP.inflateRaw(u.subarray(0, dE), d0, e.usize + 1);
  stat.loiTai = r.end;
  return r.complete && r.end === dE && r.out.length === e.usize && U.crc32(r.out) === e.crc;
}
function* giaiZip(b, f0, z, E, cd, o) {
  var c = o.cluster, ents = cd.list, base = z - ents[0].lh, G = cd.cd - base - cd.off, cuts = [[f0, 0]], g0 = 0, nGap = 0, tick = 0, stat = {};
  for (var k = 0; k < ents.length; k++) {
    var e = ents[k], nx = ents[k + 1], a = base + e.lh, end = nx ? base + nx.lh : base + cd.off, len = end - a;
    if (len <= 0 || len > 600e6) return null;
    var neo = function (D) { // đầu mục kế (hoặc thư mục trung tâm) phải nằm đúng chỗ với độ dịch D
      if (!nx) return D === G;
      var p = end + D; if ((end - f0) % c > c - 30 - nx.name.length) return true;
      return U.u32(b, p) === 0x04034B50 && bang(b.subarray(p + 30, p + 30 + nx.name.length), nx.name);
    };
    var ok = false;
    stat.loiTai = 0;
    if (kiemMuc(lay(b, manh(a, len, cuts)), e, stat) && neo(g0)) ok = true;
    if (!ok) {
      if (nGap >= o.toiDaKhoang || g0 >= G) return null;
      var S = ranhGioi(f0, a - 1, end, c);
      // thử trước các điểm cắt gần chỗ giải nén bị lỗi
      var hong = a + (stat.loiTai || len);
      S.sort(function (x, y) { return (x > hong) - (y > hong) || (x > hong ? x - y : y - x); });
      for (var g = c; g0 + g <= G && !ok; g += c) {
        if (!neo(g0 + g)) continue;
        for (var j = 0; j < S.length && !ok; j++) {
          var cs = cuts.concat([[S[j], g0 + g]]);
          if (kiemMuc(lay(b, manh(a, len, cs)), e, stat)) { ok = true; cuts = cs; g0 += g; nGap++; }
          if (len > 65536 || ++tick % 16 === 0) yield;
        }
        yield;
      }
      if (!ok && nGap + 2 <= o.toiDaKhoang && S.length >= 2 && S.length <= 24) {
        S.sort(function (x, y) { return x - y; });
        var cost = 0;
        for (var g2 = 2 * c; g0 + g2 <= G && !ok; g2 += c) {
          if (!neo(g0 + g2)) continue;
          for (var x = 0; x < S.length && !ok; x++) for (var y = x + 1; y < S.length && !ok; y++) for (var g1 = c; g1 < g2 && !ok; g1 += c) {
            cost += len; if (cost > 3e8) { x = y = S.length; break; }
            cs = cuts.concat([[S[x], g0 + g1], [S[y], g0 + g2]]);
            if (kiemMuc(lay(b, manh(a, len, cs)), e, stat)) { ok = true; cuts = cs; g0 += g2; nGap += 2; }
            if (++tick % 8 === 0) yield;
          }
        }
      }
      if (!ok) return null;
    }
    if (++tick % 8 === 0) yield;
  }
  if (g0 !== G) return null;
  var fin = E + 22 + U.u16(b, E + 20) - G; // độ dài logic tính từ f0 (cả phần đầu SKP nếu có)
  if (E + 22 + U.u16(b, E + 20) > b.length) return null;
  var parts = gop(manh(f0, fin - f0, cuts));
  return parts.length > 1 ? { loai: 'zip', offset: f0, length: fin - f0, parts: parts } : null;
}

/* ================= điều phối ================= */
function* timTat(b, sig, loc) { // quét theo khúc 16 MB để trang không bị đứng
  var out = [], CH = 16 * 1048576;
  for (var s = 0; s < b.length; s += CH) { var v = b.subarray(s, s + CH), p = 0; while ((p = v.indexOf(sig[0], p)) >= 0) { var at = s + p; if ((!loc || loc(at)) && U.startsWith(b, sig, at)) out.push(at); p++; } yield; }
  return out;
}
var SKP = [0xFF, 0xFE, 0xFF, 0x0E, 0x53, 0x00, 0x6B, 0x00, 0x65, 0x00];
function* chay(b, o, viec) {
  var le = function (p) { return p % o.canLe === 0; };
  var png = yield* timTat(b, PNGSIG, le);
  var dau = [];
  (yield* timTat(b, [0x50, 0x4B, 3, 4], le)).forEach(function (z) { dau.push({ f: z, z: z }); });
  (yield* timTat(b, SKP, le)).forEach(function (f) { var z = U.indexOf(b, [0x50, 0x4B, 3, 4], f, f + 4096); if (z > f) dau.push({ f: f, z: z }); });
  dau.sort(function (x, y) { return x.f - y.f; }); yield;
  var eocd = yield* timTat(b, [0x50, 0x4B, 5, 6]);
  function* mot(gen, lim) { var t = 0; while (true) { var t0 = Date.now(), r = gen.next(); t += Date.now() - t0; if (r.done) return r.value; if (t > lim) { viec.hetGio++; return null; } yield; } }
  function them(r) {
    r.ghepManh = r.parts; delete r.parts; r.uocLuong = false;
    r.ten = 'ghep-manh-' + ('000' + viec.ketQua.length).slice(-4) + '-' + r.offset.toString(16);
    viec.ketQua.push(r);
  }
  for (var i = 0; i < png.length; i++) {
    var r = yield* mot(giaiPng(b, png[i], o), o.moiFile); if (r) them(r);
    yield;
  }
  var xong = {};
  for (var j = 0; j < eocd.length; j++) {
    var E = eocd[j]; if (E + 22 > b.length) continue;
    var cd = docCD(b, E); if (!cd) continue;
    for (var k = 0; k < dau.length && dau[k].z < E; k++) {
      var d = dau[k]; if (xong[d.f]) continue;
      var G = cd.cd - (d.z - cd.list[0].lh) - cd.off;
      if (G < o.cluster || G > o.hoToiDa || G % o.cluster || d.z - cd.list[0].lh > d.f + 4096 || d.z - cd.list[0].lh < d.f) continue;
      var nm = cd.list[0].name; if (!bang(b.subarray(d.z + 30, d.z + 30 + nm.length), nm)) continue;
      var rz = yield* mot(giaiZip(b, d.f, d.z, E, cd, o), o.moiFile);
      if (rz) { if (d.f !== d.z) rz.loai = 'skp'; them(rz); xong[d.f] = 1; break; }
      yield;
    }
    yield;
  }
}
KP.ghepManh = {
  /* Trả việc chạy từng phần: gọi buoc(ms) lặp lại tới khi trả true; kết quả trong .ketQua */
  taoViec: function (b, opt) {
    opt = opt || {};
    var o = { cluster: opt.cluster || 4096, hoToiDa: opt.hoToiDa || 16 * 1048576, toiDaKhoang: opt.toiDaKhoang || 8, thoiGian: opt.thoiGian || 60000, moiFile: opt.moiFile || 15000, canLe: opt.canLe || 512 };
    var viec = { ketQua: [], hetGio: 0, xong: false }, gen = chay(b, o, viec), dung = 0;
    viec.buoc = function (ms) {
      if (viec.xong) return true;
      var t0 = Date.now();
      do {
        if (gen.next().done) { viec.xong = true; break; }
        if (dung + (Date.now() - t0) > o.thoiGian) { viec.xong = true; viec.hetGio++; break; }
      } while (Date.now() - t0 < (ms || 50));
      dung += Date.now() - t0; return viec.xong;
    };
    return viec;
  },
  lay: lay
};

var carveGoc = KP.carve, extractGoc = KP.carveExtract;
/* opt.ghepManh = true | {cluster, hoToiDa, thoiGian…}: chạy đồng bộ, thêm kết quả ghép vào cuối. Không đặt thì như cũ. */
KP.carve = function (b, opt) {
  var res = carveGoc(b, opt);
  if (opt && opt.ghepManh) { var v = KP.ghepManh.taoViec(b, opt.ghepManh === true ? {} : opt.ghepManh); while (!v.buoc(1000)) { } res = res.concat(v.ketQua); }
  return res;
};
KP.carveExtract = function (b, r) {
  if (!r.ghepManh) return extractGoc(b, r);
  var bytes = lay(b, r.ghepManh), name = r.ten + '.' + r.loai;
  if (r.loai === 'zip') { var k = KP.detect(bytes, name); if (k.id === 'docx' || k.id === 'xlsx' || k.id === 'pptx') { name = r.ten + '.' + k.id; r.loai = k.id; } }
  return { name: name, bytes: bytes };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

/* RAW máy ảnh trên thẻ nhớ (CR2/CR3/NEF/ARW/DNG/PEF/ORF/RW2/RAF): đúng đuôi theo Make/thẻ TIFF, độ dài theo IFD/SubIFD,
   ngày chụp + máy, ảnh JPEG xem trước lớn nhất, phát hiện bị file khác ghi đè, đánh dấu file đã xóa có cụm bị chiếm.
   Chỉ ĐỌC mảng vào. Móc từ 80-carve.js (KP.rawThe.soi) và 85-disk.js (KP.rawThe.danhDau).
   shortcut: dấu hiệu ghi đè chỉ dò ở ranh giới 512 byte và chỉ nhận đầu file máy ảnh/phổ biến; bị đè bằng dữ liệu không có đầu file (đuôi video…) thì không thấy. */
(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
var SZ = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];

/* Đi hết các IFD của một TIFF bắt đầu tại s. Trả null nếu không phải TIFF. Offset trong kết quả tính từ s. */
function tiff(b, s) {
  var n = b.length; if (s + 8 > n) return null;
  var le = b[s] === 0x49; if (!le && b[s] !== 0x4D) return null; if (b[s + 1] !== b[s]) return null;
  var g16 = function (o) { return le ? U.u16(b, o) : U.be16(b, o); }, g32 = function (o) { return le ? U.u32(b, o) : U.be32(b, o); };
  var magic = g16(s + 2); if (magic !== 42 && magic !== 0x4F52 && magic !== 0x5352 && magic !== 0x55) return null;
  var r = { magic: magic, end: 0, make: '', model: '', date: '', khai: [], khoi: [], cfa: false, dng: false, rawOff: 0, soThe: 0 };
  var q = [g32(s + 4)], seen = {}, so = 0;
  function cuoi(e) { if (e > r.end && e < 512e6) r.end = e; }
  while (q.length && so < 24) {
    var off = q.shift(); if (off < 8 || seen[off] || s + off + 2 > n) continue; seen[off] = 1; so++;
    var cnt = g16(s + off); if (cnt < 1 || cnt > 500 || s + off + 2 + cnt * 12 > n) { if (so === 1) return null; continue; }
    var t = {};
    for (var k = 0; k < cnt; k++) {
      var o = s + off + 2 + k * 12, tag = g16(o), ty = g16(o + 2), c = g32(o + 4), sz = SZ[ty]; if (!sz) continue;
      var tot = sz * c, rel = tot <= 4 ? o + 8 - s : g32(o + 8); if (tot > 4) cuoi(rel + tot);
      var vo = s + rel; if (vo + tot > n) continue;
      if ((ty === 3 || ty === 4 || ty === 13) && c <= 100000) { var a = []; for (var j = 0; j < c; j++) a.push(ty === 3 ? g16(vo + 2 * j) : g32(vo + 4 * j)); t[tag] = a; }
      else if (ty === 2 && c < 128) t[tag] = U.str(b, vo, c).replace(/\0[\s\S]*$/, '').trim();
      if (tag === 0xC612) r.dng = true;
      if (tag === 0x2E && tot > 4) r.khai.push(rel); // JpgFromRaw của Panasonic
    }
    if (so === 1) r.soThe = cnt;
    cuoi(off + 6 + cnt * 12);
    if (typeof t[271] === 'string' && !r.make) r.make = t[271];
    if (typeof t[272] === 'string' && !r.model) r.model = t[272];
    var d = t[0x9003] || (so === 1 ? t[306] : ''); if (typeof d === 'string' && /^(19|20)\d\d:\d\d:\d\d \d\d:\d\d:\d\d/.test(d) && (t[0x9003] || !r.date)) r.date = d;
    [[273, 279], [324, 325], [513, 514]].forEach(function (p) {
      var x = t[p[0]], l = t[p[1]]; if (!x || !x.length) return; var tong = 0, dau = Infinity, het = 0;
      x.forEach(function (v, j) { r.khai.push(v); var L = l && l[j]; if (!L || v === 0xFFFFFFFF) return; cuoi(v + L); tong += L; dau = Math.min(dau, v); het = Math.max(het, v + L); });
      if (tong) r.khoi.push({ dau: dau, het: het, tong: tong, cam: !!(t[262] && (t[262][0] === 32803 || t[262][0] === 34892)) });
    });
    if (t[262] && (t[262][0] === 32803 || t[262][0] === 34892)) r.cfa = true;
    if (t[0x118] && magic === 0x55) r.rawOff = t[0x118][0];
    [330, 34665, 34853].forEach(function (x) { if (Array.isArray(t[x])) t[x].forEach(function (v) { q.push(v); }); });
    var nx = s + off + 2 + cnt * 12; if (nx + 4 <= n && g32(nx)) q.push(g32(nx));
  }
  return so ? r : null;
}
function duoiCua(t, b, s) {
  var m = t.make.toUpperCase();
  if (t.dng) return 'dng';
  if (b[s + 8] === 0x43 && b[s + 9] === 0x52 && b[s + 10] === 2) return 'cr2';
  if (t.magic === 0x4F52 || t.magic === 0x5352) return 'orf';
  if (t.magic === 0x55) return 'rw2';
  if (!t.cfa) return null; // không có bằng chứng dữ liệu cảm biến: giữ .tif
  return /^NIKON/.test(m) ? 'nef' : /^SONY/.test(m) ? 'arw' : /^(PENTAX|RICOH)/.test(m) ? 'pef' : /^SAMSUNG/.test(m) ? 'srw' : /^(OLYMPUS|OM )/.test(m) ? 'orf' : /^PANASONIC/.test(m) ? 'rw2' : /^HASSELBLAD/.test(m) ? '3fr' : null;
}
/* p có phải đầu một file KHÁC (ghi đè lên file đang xét) không */
function dauFile(b, p) {
  if (b[p] === 0xFF && b[p + 1] === 0xD8 && b[p + 2] === 0xFF) return (b[p + 3] === 0xE1 && U.str(b, p + 6, 4) === 'Exif') || (b[p + 3] === 0xE0 && U.str(b, p + 6, 4) === 'JFIF');
  if ((b[p] === 0x49 && b[p + 1] === 0x49) || (b[p] === 0x4D && b[p + 1] === 0x4D)) { var t = tiff(b, p); return !!(t && (t.magic !== 42 || t.make)); }
  if (b[p + 4] === 0x66 && U.str(b, p + 4, 4) === 'ftyp') { var z = U.be32(b, p); return z >= 8 && z <= 64 && /^(crx |isom|mp4|avc1|qt  |hei|mif1|XAVC|M4)/.test(U.str(b, p + 8, 4)); }
  if (b[p] === 0x46) return U.str(b, p, 15) === 'FUJIFILMCCD-RAW';
  if (b[p] === 0x25) return U.str(b, p, 5) === '%PDF-';
  return b[p] === 0x50 && b[p + 1] === 0x4B && b[p + 2] === 3 && b[p + 3] === 4;
}
/* JPEG ảnh thường (không lấy JPEG lossless của dữ liệu cảm biến) lớn nhất, trọn vẹn trong [tu, den) */
function jpegLon(b, tu, den) {
  var best = null, p = tu, sub = b.subarray(0, den);
  while (p < den) {
    p = sub.indexOf(0xFF, p); if (p < 0) break;
    if (b[p + 1] !== 0xD8 || b[p + 2] !== 0xFF) { p++; continue; }
    var r = KP.jpegScan(b, p, den);
    if (r.eoi && r.scans && r.w >= 120 && r.h >= 90 && (r.sof === 0xC0 || r.sof === 0xC1 || r.sof === 0xC2)) { if (!best || r.w * r.h > best.w * best.h) best = { off: p, len: r.end - p, w: r.w, h: r.h }; p = r.end; }
    else p += 3;
  }
  return best;
}
function cmt(b, i, end, info) { // CR3: CMT1 (Make/Model), CMT2 (ngày chụp) là các TIFF nhỏ trong moov
  var lim = Math.min(end, i + 2e6);
  ['CMT1', 'CMT2'].forEach(function (ten) { var p = U.indexOf(b, ten, i, lim); if (p < 0) return; var t = tiff(b, p + 4); if (!t) return; info.make = info.make || t.make; info.model = info.model || t.model; info.date = t.date || info.date; });
}
/* Móc trong KP.carve: trả {len, est, extra} hoặc null (để nguyên cách cũ) */
function soi(b, i, t, len, extra) {
  var n = b.length, info = { make: '', model: '', date: '' }, duoi = t, full = 0, khai = [], cam = null, xemTu = i + 4;
  if (t === 'raw' || t === 'orf' || t === 'rw2') {
    var x = tiff(b, i); if (!x || x.soThe < 3) return null;
    duoi = duoiCua(x, b, i); if (!duoi) return null;
    info = x; khai = x.khai;
    if (duoi === 'rw2') { full = 0; cam = x.rawOff ? { dau: x.rawOff, het: Infinity } : null; }
    else { full = Math.max(x.end, extra && extra.daBiDe ? len + extra.daBiDe : len); x.khoi.forEach(function (k) { if (!cam || k.cam > cam.cam || (k.cam === cam.cam && k.tong > cam.tong)) cam = k; }); /* ưu tiên khối CFA, rồi khối lớn nhất */ }
  } else if (t === 'raf') {
    if (i + 108 > n) return null;
    var jo = U.be32(b, i + 84), jl = U.be32(b, i + 88), co = U.be32(b, i + 100), cl = U.be32(b, i + 104);
    full = Math.max(jo + jl, U.be32(b, i + 92) + U.be32(b, i + 96), co + cl); if (full < 108 || full > 512e6 || !jo || b[i + jo] !== 0xFF || b[i + jo + 1] !== 0xD8) return null; // đầu RAF không trỏ tới JPEG: để cách cũ
    khai = [jo, U.be32(b, i + 92), co]; cam = { dau: co, het: co + cl };
    info.make = 'FUJIFILM'; info.model = U.str(b, i + 28, 32).replace(/\0[\s\S]*$/, '').trim();
  } else if (t === 'cr3') {
    if (!len) return null; duoi = 'cr3';
    var bp = i, md = null; while (bp + 16 <= n) { var z = U.be32(b, bp), ten = U.str(b, bp + 4, 4); if (!/^[A-Za-z0-9 ]{4}$/.test(ten)) break; if (z === 1) z = U.be32(b, bp + 8) * 4294967296 + U.be32(b, bp + 12); if (z < 8) break; if (ten === 'mdat') md = { dau: bp - i + 8, het: bp - i + z }; bp += z; }
    full = bp - i; cam = md; cmt(b, i, i + len, info);
  } else return null;

  var den = Math.min(n, i + (full || 128 * 1048576)), bo = {}, de = 0;
  khai.forEach(function (v) { bo[v] = 1; });
  for (var p = i + 512; p + 16 <= den; p += 512) if (!bo[p - i] && dauFile(b, p)) { de = p; break; }
  if (extra && extra.daBiDe && (!de || i + len < de)) de = i + len; // 80-carve đã thấy TIFF khác đè vào
  var L = (de || den) - i, o = { nhay: true, duoi: duoi }, thieu = !de && full > n - i, est = false;
  if (de) { est = true; o.cut = true; o.daBiDe = full ? full - L : 0; o.biDe = !cam || L < Math.min(cam.het, full || Infinity); if (cam && cam.het === Infinity) o.biDe = false; } // RW2 không ghi độ dài nên không biết có mất đuôi hay không
  else if (thieu) { est = true; o.cut = true; }
  if (!full) est = true; // RW2 không ghi độ dài: lấy tới file kế tiếp
  if (!de && cam) { // vùng cảm biến bị xóa trắng (toàn số 0)
    var hetCam = Math.min(cam.het, L);
    for (var q = Math.ceil(cam.dau / 4096) * 4096; q + 32768 <= hetCam; q += 32768) { var j = i + q; while (j < i + q + 32768 && b[j] === 0) j++; if (j === i + q + 32768) { o.biDe = o.vungTrong = true; break; } }
  }
  var xem = jpegLon(b, xemTu, i + L);
  if (xem && (!info.date || !info.model)) { var ex = U.indexOf(b, 'Exif\0\0', xem.off, Math.min(xem.off + 4096, i + L)), et = ex > 0 ? tiff(b, ex + 6) : null; if (et) { info.date = info.date || et.date; info.model = info.model || et.model; info.make = info.make || et.make; } }
  var ng = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(info.date || ''), may = (info.model || info.make || '').replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  if (ng) o.ngay = ng[1] + ng[2] + ng[3] + '-' + ng[4] + ng[5] + ng[6];
  o.may = may;
  o.tenMay = 'tim-duoc' + (o.ngay ? '-' + o.ngay : '') + (may ? '-' + may : '') + (o.biDe ? '-RAW-bi-de' : thieu ? '-thieu-duoi' : '');
  o.ten = o.tenMay + '-' + i.toString(16);
  o.ghiChu = o.biDe ? 'RAW hỏng: dữ liệu cảm biến đã bị ghi đè' + (xem ? ', chỉ còn ảnh JPEG nhúng ' + xem.w + '×' + xem.h : ', không còn ảnh JPEG nhúng') : de ? 'Phần cuối file bị file khác ghi đè (dữ liệu cảm biến còn)' : thieu ? 'Thiếu phần cuối' : !full ? 'Độ dài ước lượng (RW2 không ghi độ dài, không biết được có bị đè đuôi hay không)' : '';
  if (xem) o.xem = { off: xem.off, len: xem.len, w: xem.w, h: xem.h, ten: o.tenMay + (o.biDe ? '-chi-con-JPEG' : '-xem-truoc') };
  return { len: L, est: est, extra: o };
}

/* ---- đã xóa trên FAT32/FAT16/exFAT: cụm đã bị file mới chiếm chưa ---- */
function bangCum(rd, base, boot) {
  var ex = U.str(boot, 3, 8) === 'EXFAT   ';
  if (ex) {
    var bps = 1 << boot[108], cb = bps << boot[109], heap = base + U.u32(boot, 88) * bps, count = U.u32(boot, 92), root0 = U.u32(boot, 96);
    return rd(heap + (root0 - 2) * cb, cb).then(function (dir) {
      for (var o = 0; o + 32 <= dir.length; o += 32) if (dir[o] === 0x81 && !(dir[o + 1] & 1)) return rd(heap + (U.u32(dir, o + 20) - 2) * cb, Math.ceil(count / 8)).then(function (bm) { return { cb: cb, heap: heap, dung: function (c) { return !!(bm[(c - 2) >> 3] & (1 << ((c - 2) & 7))); } }; });
      return null;
    });
  }
  var s = U.u16(boot, 11), spc = boot[13], rsv = U.u16(boot, 14), fsz = U.u16(boot, 22) || U.u32(boot, 36), rootSec = Math.ceil(U.u16(boot, 17) * 32 / s), dataSec = rsv + boot[16] * fsz + rootSec,
    clusters = Math.floor(((U.u16(boot, 19) || U.u32(boot, 32)) - dataSec) / spc), f32 = clusters >= 65525 || !U.u16(boot, 22), w = f32 ? 4 : 2;
  return rd(base + rsv * s, Math.min(fsz * s, (clusters + 2) * w)).then(function (fat) {
    return { cb: s * spc, heap: base + dataSec * s, f32: f32, so: clusters, dung: function (c) { var o = c * w; return o + w <= fat.length && (f32 ? (U.u32(fat, o) & 0x0FFFFFFF) : U.u16(fat, o)) !== 0; } };
  });
}
var DUOI_KIEM = /\.(cr2|cr3|nef|nrw|arw|dng|raf|orf|rw2|pef|srw|jpe?g)$/i;
/* Ngày giờ máy ảnh ghi trong đầu file (Exif/TIFF), đổi ra mili giây giờ địa phương */
function ngayTrong(h) { var m = /((?:19|20)\d\d):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(U.latin1(h)); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0; }
/* FAT32: nhiều máy khi xóa file làm mất NỬA CAO của số cụm đầu, nên vị trí tính ra sai (đúng ở 65536, 131072… cụm sau đó).
   Thử từng vị trí có thể; chỉ nhận khi đầu file đúng loại VÀ ngày giờ trong ảnh khớp mục thư mục. Video không có ngày: nhận khi cùng nửa cao
   với file trước trong thư mục, hoặc chỉ có đúng một chỗ hợp lệ. shortcut: vẫn đọc liền khối; file bị phân mảnh thì không khớp được. */
function timViTri(rd, bc, ents) {
  if (!bc.f32 || bc.so <= 65536) return Promise.resolve(0);
  var truoc = {}, dem = 0;
  return ents.reduce(function (pr, e) {
    var c0 = (e.off - bc.heap) / bc.cb + 2;
    if (e.inuse || c0 >= 65536 || !(DUOI_KIEM.test(e.name) || /\.(mov|mp4)$/i.test(e.name))) return pr;
    return pr.then(function () {
      var ks = [], top = Math.floor((bc.so + 1 - c0) / 65536), k0 = truoc[e.dirCl], hop = [];
      for (var k = 0; k <= top; k++) ks.push(k);
      if (k0 > 0 && k0 <= top) { ks.splice(ks.indexOf(k0), 1); ks.unshift(k0); }
      function nhan(k) { truoc[e.dirCl] = k; if (k) { e.off += k * 65536 * bc.cb; e.timLai = true; dem++; } }
      var i = 0; return (function nx() {
        if (i >= ks.length) { if (hop.length === 1) nhan(hop[0]); return; }
        var k = ks[i++];
        return rd(e.off + k * 65536 * bc.cb, 4096).then(function (h) {
          if (h.length < 16 || !dauFile(h, 0)) return nx();
          var t = ngayTrong(h);
          if (t) { if ([e.ctime, e.mtime].some(function (x) { return x && Math.abs(x - t) <= 180000; })) return nhan(k); return nx(); }
          if (k === k0) return nhan(k);
          hop.push(k); return nx();
        });
      })();
    });
  }, Promise.resolve()).then(function () { return dem; });
}
function danhDau(rd, rep) {
  var nhom = [];
  rep.ents.forEach(function (e) { if (e.kind !== 'fat' || !e.phan) return; var g = nhom.filter(function (x) { return x.p === e.phan; })[0]; if (!g) nhom.push(g = { p: e.phan, ents: [] }); g.ents.push(e); });
  var tong = 0;
  return nhom.reduce(function (pr, g) {
    return pr.then(function () { return rd(g.p.start, 512); }).then(function (boot) { return bangCum(rd, g.p.start, boot); }).then(function (bc) {
      if (!bc) return;
      return timViTri(rd, bc, g.ents).then(function (dem) {
      if (dem) rep.ghi.push('✔ Tìm lại đúng vị trí cho ' + dem + ' file đã xóa (máy đã xóa mất một nửa số thứ tự cụm).');
      var dau = g.ents.map(function (e) { return e.off; }).sort(function (x, y) { return x - y; });
      var conSong = {}; g.ents.forEach(function (e) { if (e.inuse) conSong[e.off + '/' + e.size] = 1; });
      return g.ents.reduce(function (p2, e) {
        if (e.inuse || conSong[e.off + '/' + e.size]) return p2;
        var c0 = (e.off - bc.heap) / bc.cb + 2, so = Math.ceil(e.size / bc.cb), chiem = 0;
        for (var k = 0; k < so; k++) if (bc.dung(c0 + k)) chiem++;
        if (chiem) { e.cumBiChiem = chiem; e.ghiChu = 'cụm bị file mới chiếm ' + chiem + '/' + so; tong++; return p2; }
        if (!DUOI_KIEM.test(e.name)) return p2;
        return p2.then(function () { return rd(e.off, 64); }).then(function (h) {
          if (!(h.length >= 16 && (dauFile(h, 0) || (h[0] === 0xFF && h[1] === 0xD8) || /^(II|MM)/.test(U.str(h, 0, 2))))) { e.ghiChu = 'đầu file không còn khớp: đã bị ghi đè hoặc sai vị trí'; tong++; return; }
          // file (cũng đã xóa) khác bắt đầu bên trong phạm vi này: phần sau đã bị nó ghi lên
          var lo = 0, hi = dau.length; while (lo < hi) { var m = (lo + hi) >> 1; if (dau[m] <= e.off) lo = m + 1; else hi = m; }
          var j = lo;
          return (function nx() {
            if (j >= dau.length || dau[j] >= e.off + e.size) return; var at = dau[j++];
            return rd(at, 4096).then(function (h2) { if (h2.length >= 16 && dauFile(h2, 0)) { e.ghiChu = 'bị file khác ghi đè từ byte ' + (at - e.off); tong++; return; } return nx(); });
          })();
        });
      }, Promise.resolve());
      });
    });
  }, Promise.resolve()).then(function () { if (tong) rep.ghi.push('⚠ ' + tong + ' file đã xóa có dấu hiệu bị ghi đè (xem nhãn trong tên); nội dung đọc liền khối nên có thể hỏng.'); return rep; });
}
KP.rawThe = { soi: soi, tiff: tiff, danhDau: danhDau };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

/* Ổ/ảnh ổ đã format hoặc file đã xóa: đọc bảng phân vùng, nhận biết hệ tệp, tìm lại TÊN + nội dung file cũ.
   NTFS: quét bản ghi $MFT còn sót (kể cả sau format nhanh). FAT16/32: quét thư mục cũ (mục đã xóa 0xE5, có tên dài).
   Chỉ ĐỌC (rd(offset,len) → Promise<Uint8Array>). Sau format nhanh dữ liệu thường còn nguyên nhưng danh sách file mới đã mất;
   file có tên nằm ở phần MFT/thư mục cũ chưa bị ghi đè. Không đảm bảo: nơi đã ghi đè thì không còn. */
(function (root) {
'use strict'; var KP = root.KP, U = KP.util;
var D = KP.disk = {};
function u64(b, o) { return U.u32(b, o) + U.u32(b, o + 4) * 4294967296; }
function i8(v) { return v > 127 ? v - 256 : v; }
function dosNgay(d, t) { return d ? new Date(1980 + (d >> 9), ((d >> 5) & 15) - 1, d & 31, t >> 11, (t >> 5) & 63, (t & 31) * 2).getTime() : 0; }
function u48(b, o) { return U.u32(b, o) + U.u16(b, o + 4) * 4294967296; }
var PT = { 0x07: 'NTFS/exFAT', 0x0B: 'FAT32', 0x0C: 'FAT32 (LBA)', 0x0E: 'FAT16 (LBA)', 0x06: 'FAT16', 0x83: 'Linux', 0xEE: 'GPT bảo vệ', 0xAF: 'APFS/HFS+', 0x05: 'mở rộng', 0x0F: 'mở rộng (LBA)' };
D.fsAt = function (b) { // b: ≥ 2 KB đầu của phân vùng
  if (b.length < 512) return null;
  var s3 = U.str(b, 3, 8);
  if (s3 === '-FVE-FS-') return 'bitlocker';
  if (s3 === 'NTFS    ') return 'ntfs'; if (s3 === 'EXFAT   ') return 'exfat';
  if (b.length >= 1082 && U.u16(b, 1080) === 0xEF53) return 'ext';
  if (U.str(b, 32, 4) === 'NXSB') return 'apfs';
  if (b.length >= 1026 && (U.str(b, 1024, 2) === 'H+' || U.str(b, 1024, 2) === 'HX')) return 'hfs';
  if (U.u16(b, 510) === 0xAA55 || U.u16(b, 510) === 0x55AA) { if (U.str(b, 82, 5) === 'FAT32') return 'fat32'; if (U.str(b, 54, 3) === 'FAT') return 'fat16'; }
  return null;
};
D.parts = function (b) { // b: ≥ 34 sector đầu
  var out = [], gpt = b.length >= 1024 && U.str(b, 512, 8) === 'EFI PART';
  if (gpt) {
    var ent = u64(b, 512 + 72), n = U.u32(b, 512 + 80), sz = U.u32(b, 512 + 84);
    for (var i = 0; i < Math.min(n, 128); i++) { var o = ent * 512 + i * sz; if (o + 48 > b.length) break; var z = true; for (var k = 0; k < 16; k++) if (b[o + k]) z = false; if (z) continue; out.push({ tbl: 'GPT', start: u64(b, o + 32) * 512, size: (u64(b, o + 40) - u64(b, o + 32) + 1) * 512, loai: 'GPT' }); }
    return { kieu: 'GPT', parts: out };
  }
  if (b.length >= 512 && U.u16(b, 510) === 0xAA55 || (b.length >= 512 && b[510] === 0x55 && b[511] === 0xAA)) {
    for (var j = 0; j < 4; j++) { var q = 446 + j * 16, t = b[q + 4], st = U.u32(b, q + 8) * 512, ln = U.u32(b, q + 12) * 512; if (t && ln) out.push({ tbl: 'MBR', start: st, size: ln, loai: PT[t] || ('0x' + t.toString(16)), type: t }); }
  }
  return { kieu: out.length ? 'MBR' : null, parts: out };
};
function fixups(r, bps) { // áp dụng update sequence; trả false nếu sai
  var uo = U.u16(r, 4), uc = U.u16(r, 6); if (uo < 42 || uc < 2 || uo + uc * 2 > r.length) return false;
  for (var i = 1; i < uc; i++) { var e = i * (bps || 512) - 2; if (e + 2 > r.length) break; if (r[e] !== r[uo] || r[e + 1] !== r[uo + 1]) return false; r[e] = r[uo + 2 * i]; r[e + 1] = r[uo + 2 * i + 1]; }
  return true;
}
function runs(b, o, end) {
  var out = [], lcn = 0;
  while (o < end && b[o]) { var ls = b[o] & 15, os = b[o] >> 4; o++; var len = 0, off = 0, i; for (i = 0; i < ls; i++) len += b[o + i] * Math.pow(256, i); o += ls; if (os) { for (i = 0; i < os; i++) off += b[o + i] * Math.pow(256, i); if (b[o + os - 1] & 0x80) off -= Math.pow(256, os); o += os; lcn += off; out.push({ lcn: lcn, len: len }); } else out.push({ lcn: -1, len: len }); }
  return out;
}
function ntfsRecord(r, bps) {
  if (U.str(r, 0, 4) !== 'FILE' || !fixups(r, bps)) return null;
  var flags = U.u16(r, 22), ao = U.u16(r, 20), rec = { inuse: !!(flags & 1), dir: !!(flags & 2), no: U.u32(r, 44), name: null, parent: -1, size: -1, runs: null, res: null, ns: 9 };
  var guard = 0;
  while (ao + 8 < r.length && guard++ < 40) {
    var t = U.u32(r, ao), l = U.u32(r, ao + 4); if (t === 0xFFFFFFFF || l < 16 || ao + l > r.length) break;
    if (t === 0x10 && !r[ao + 8]) { var si = ao + U.u16(r, ao + 20); if (si + 16 <= r.length) rec.mtime = Math.max(0, u64(r, si + 8) / 10000 - 11644473600000); }
    if (t === 0x30 && !r[ao + 8]) { var c = ao + U.u16(r, ao + 20), ns = r[c + 65]; if (ns !== 2 && (rec.ns === 9 || ns === 1 || (ns === 3) || rec.ns === 2)) { rec.name = U.utf16le(r, c + 66, r[c + 64] * 2); rec.parent = u48(r, c); rec.ns = ns; } else if (rec.name === null) { rec.name = U.utf16le(r, c + 66, r[c + 64] * 2); rec.parent = u48(r, c); rec.ns = ns; } }
    if (t === 0x80 && r[ao + 9] === 0) { // $DATA không tên
      if (!r[ao + 8]) { var cl = U.u32(r, ao + 16), co = ao + U.u16(r, ao + 20); rec.size = cl; rec.res = r.subarray(co, co + cl); }
      else { rec.size = u64(r, ao + 48); rec.runs = runs(r, ao + U.u16(r, ao + 32), ao + l); }
    }
    ao += l;
  }
  return rec;
}
function readAll(rd, off, len) { var CH = 8 * 1048576, parts = [], p = 0; return (function nx() { if (p >= len) { var o = new Uint8Array(len), q = 0; parts.forEach(function (x) { o.set(x, q); q += x.length; }); return Promise.resolve(o); } var n = Math.min(CH, len - p); return rd(off + p, n).then(function (x) { parts.push(x); p += n; return nx(); }); })(); }
D.extract = function (rd, e) {
  if (e.res) return Promise.resolve(U.copy(e.res));
  if (e.kind === 'ntfs') { var out = new Uint8Array(Math.min(e.size, 2e9)), pos = 0, i = 0; return (function nx() { if (i >= e.runs.length || pos >= out.length) return Promise.resolve(out); var r = e.runs[i++], bytes = Math.min(r.len * e.cb, out.length - pos); if (r.lcn < 0) { pos += bytes; return nx(); } return readAll(rd, e.base + r.lcn * e.cb, bytes).then(function (x) { out.set(x, pos); pos += bytes; return nx(); }); })(); }
  if (e.kind === 'ext') { var o2 = new Uint8Array(Math.min(e.size, 2e9)), ri = 0; return (function nx() { if (ri >= e.runs.length) return Promise.resolve(o2); var r = e.runs[ri++], at = r.l * e.bs; if (at >= o2.length) return nx(); var by = Math.min(r.n * e.bs, o2.length - at); return readAll(rd, e.base + r.p * e.bs, by).then(function (x) { o2.set(x, at); return nx(); }); })(); }
  if (e.kind === 'fat') return readAll(rd, e.off, Math.min(e.size, 2e9)); // giả định liền khối
  return Promise.reject(new Error('không rõ cách đọc'));
};
/* ---- NTFS ---- */
function scanNtfs(rd, base, size, boot, onP, st) {
  var bps = U.u16(boot, 11), spc = boot[13], cb = bps * spc, mft = u64(boot, 0x30), cpr = i8(boot[0x40]), rs = cpr > 0 ? cpr * cb : (1 << -cpr);
  if (!bps || !spc || !rs || rs > 4096 || mft <= 0) return Promise.resolve({ loi: 'tham số NTFS không hợp lý' });
  var from = base + mft * cb, span = Math.min(size - (from), 1 << 30), CH = 8 * 1048576, ents = {}, all = [], pos = 0, seen = 0, miss = 0;
  return (function nx() {
    if (pos >= span || (st.stop && st.stop())) return Promise.resolve({ ents: all, cb: cb, rs: rs, mft: from });
    var n = Math.min(CH, span - pos); onP && onP((base + pos) / size, 'Quét MFT NTFS… ' + Math.round(100 * pos / span) + '%');
    return rd(from + pos, n).then(function (buf) {
      var any = 0;
      for (var o = 0; o + rs <= buf.length; o += rs) {
        if (buf[o] !== 0x46 || buf[o + 1] !== 0x49 || buf[o + 2] !== 0x4C || buf[o + 3] !== 0x45) continue;
        var rec = ntfsRecord(U.copy(buf.subarray(o, o + rs)), 512); if (!rec) continue; any++;
        if (rec.name && rec.no >= 16 && rec.name.charAt(0) !== '$') { rec.kind = 'ntfs'; rec.cb = cb; rec.base = base; ents[rec.no] = rec; all.push(rec); }
        else if (rec.no === 5) ents[5] = rec;
      }
      seen += any; miss = any ? 0 : miss + 1; pos += n; if (miss >= 16 && seen > 0) pos = span; // 128 MB liên tiếp không còn bản ghi
      return nx();
    });
  })().then(function (r) {
    if (!r.ents) return r;
    r.ents.forEach(function (e) { var p = [], cur = e, g = 0; while (cur && g++ < 30) { p.unshift(cur.name); cur = ents[cur.parent]; if (cur && cur.no === 5) break; } e.path = p.join('/'); e.ok = e.parent >= 0; });
    return r;
  });
}
/* ---- FAT ---- */
function lfnChars(e) { var s = ''; [[1, 5], [14, 6], [28, 2]].forEach(function (g) { for (var i = 0; i < g[1]; i++) { var c = U.u16(e, g[0] + i * 2); if (c === 0 || c === 0xFFFF) return; s += String.fromCharCode(c); } }); return s; }
function scanFat(rd, base, size, boot, kind, onP, st) {
  var bps = U.u16(boot, 11), spc = boot[13], rsv = U.u16(boot, 14), nf = boot[16], rootEnt = U.u16(boot, 17), ts = U.u16(boot, 19) || U.u32(boot, 32), fsz = U.u16(boot, 22) || U.u32(boot, 36);
  if (!bps || !spc || !nf || !ts) return Promise.resolve({ loi: 'tham số FAT không hợp lý' });
  var cb = bps * spc, rootSec = Math.ceil(rootEnt * 32 / bps), dataSec = rsv + nf * fsz + rootSec, clusters = Math.floor((ts - dataSec) / spc), dataOff = base + dataSec * bps, ents = [];
  var limit = Math.min(clusters * cb, size - (dataOff - base), 4 * 1073741824), CH = Math.max(cb, Math.floor(8 * 1048576 / cb) * cb), pos = 0;
  var dirs = {}; // cụm thư mục -> {name, parent}: dựng lại đường dẫn thư mục cho file còn thấy tên
  function dirEntries(buf, curCl, isRootFixed) {
    var lfn = [], lfnSum = -1;
    for (var o = 0; o + 32 <= buf.length; o += 32) {
      var e = buf.subarray(o, o + 32), f = e[0]; if (f === 0 && !lfn.length) continue;
      var at = e[11]; if (at === 0x0F) { lfn.unshift(lfnChars(e)); lfnSum = e[13]; continue; }
      if (f === 0 || (at & 0x08) || (e[0] === 0x2E)) { lfn = []; continue; }
      var del = f === 0xE5, nm = U.str(e, 0, 8).replace(/\s+$/, ''), ex = U.str(e, 8, 3).replace(/\s+$/, ''); if (del) nm = '_' + nm.slice(1);
      var okc = /^[\x20-\x7E\u0080-\u00FF]{1,8}$/.test(nm.replace(/_/g, 'a')) && /^[\x20-\x7E]{0,3}$/.test(ex);
      var cl = (U.u16(e, 20) << 16) | U.u16(e, 26), sz = U.u32(e, 28), isDir = !!(at & 0x10), long = lfn.join('');
      var sum = 0; for (var q = 0; q < 11; q++) sum = (((sum & 1) << 7) + (sum >> 1) + e[q]) & 255; if (long && del) { var okc2 = false; for (var cc = 0x20; cc < 0x7F && !okc2; cc++) { var s2 = 0; for (var q2 = 0; q2 < 11; q2++) s2 = (((s2 & 1) << 7) + (s2 >> 1) + (q2 ? e[q2] : cc)) & 255; if (s2 === lfnSum) { okc2 = true; if (!/\.\w{1,4}$/.test(long)) long = long; } } if (!okc2) long = ''; } else if (long && sum !== lfnSum) long = '';
      lfn = [];
      if (isDir && okc && cl >= 2 && cl < clusters + 2 && curCl >= 2 && !dirs[cl]) dirs[cl] = { name: long || (nm + (ex ? '.' + ex : '')), parent: curCl };
      if (!okc || cl < 2 || cl >= clusters + 2 || isDir) continue; if (!isDir && (sz === 0 || sz > (clusters - cl + 2) * cb)) continue;
      ents.push({ kind: 'fat', name: long || (nm + (ex ? '.' + ex : '')), path: long || (nm + (ex ? '.' + ex : '')), dirCl: curCl, size: sz, inuse: !del, off: dataOff + (cl - 2) * cb, ok: !!long || !del, kyTu: !long, mtime: dosNgay(U.u16(e, 24), U.u16(e, 22)), ctime: dosNgay(U.u16(e, 16), U.u16(e, 14)) });
    }
  }
  function looksDir(cl) {
    var good = 0, lim = Math.min(cl.length, 8 * 32);
    for (var q = 0; q < lim; q += 32) {
      var f = cl[q], at = cl[q + 11]; if (f === 0 && at === 0) continue;
      if ((at & 0xC0) || (at !== 0x0F && f !== 0xE5 && f < 0x20 && f !== 0x05) || (at === 0x0F && f !== 0xE5 && (f & 0x3F) > 0x14 || (at === 0x0F && f === 0))) return false;
      if (at === 0x0F) { if (cl[q + 12] !== 0 || cl[q + 26] || cl[q + 27]) return false; good++; continue; }
      var okn = true; for (var k = 0; k < 11; k++) { var ch = cl[q + k]; if (ch < 0x20 && !(k === 0 && (f === 0x05)) || ch === 0x7F || ch === 0x22 || ch === 0x2A || ch === 0x2F || ch === 0x3A || ch === 0x3C || ch === 0x3E || ch === 0x3F || ch === 0x5C || ch === 0x7C) okn = false; }
      if (!okn) return false;
      var cl2 = (U.u16(cl, q + 20) << 16) | U.u16(cl, q + 26); if (!(cl2 === 0 || cl2 >= 2 && cl2 < clusters + 2) || U.u32(cl, q + 28) > 4294967000) return false; good++;
    }
    return good >= 2;
  }
  return (function nx() {
    if (pos >= limit || (st.stop && st.stop())) { ents.forEach(function (en) { var a = [], cur = en.dirCl, g = 0; while (cur && dirs[cur] && g++ < 24) { a.unshift(dirs[cur].name); cur = dirs[cur].parent; } if (a.length) en.path = a.join('/') + '/' + en.name; }); return Promise.resolve({ ents: ents, cb: cb }); }
    var n = Math.min(CH, limit - pos); onP && onP((base + pos) / size, 'Quét thư mục FAT cũ… ' + Math.round(100 * pos / limit) + '%');
    return rd(dataOff + pos, n).then(function (buf) {
      for (var c = 0; c + cb <= buf.length; c += cb) { if (looksDir(buf.subarray(c, c + cb))) dirEntries(buf.subarray(c, c + cb), (pos + c) / cb + 2); }
      pos += n; return nx();
    });
  })();
}
/* ---- exFAT ---- */
function scanExfat(rd, base, size, boot, onP, st) {
  var bps = 1 << boot[108], cb = bps * (1 << boot[109]), heap = U.u32(boot, 88), count = U.u32(boot, 92);
  if (boot[108] < 9 || boot[108] > 12 || boot[109] > 25 || !heap || !count) return Promise.resolve({ loi: 'tham số exFAT không hợp lý' });
  var heapOff = base + heap * bps, limit = Math.min(count * cb, size - (heapOff - base), 8 * 1073741824), CH = Math.max(cb, Math.floor(8 * 1048576 / cb) * cb), pos = 0, ents = [], dirs = {};
  return (function nx() {
    if (pos >= limit || (st.stop && st.stop())) { ents.forEach(function (en) { var a = [], cur = en.dirCl, g = 0; while (cur && dirs[cur] && g++ < 24) { a.unshift(dirs[cur].name); cur = dirs[cur].parent; } if (a.length) en.path = a.join('/') + '/' + en.name; }); return Promise.resolve({ ents: ents, cb: cb }); }
    var n = Math.min(CH, limit - pos); onP && onP((base + pos) / size, 'Quét thư mục exFAT cũ… ' + Math.round(100 * pos / limit) + '%');
    return rd(heapOff + pos, n).then(function (buf) {
      for (var o = 0; o + 64 <= buf.length; o += 32) {
        var t = buf[o]; if (t !== 0x85 && t !== 0x05) continue; var sec = buf[o + 1]; if (sec < 2 || sec > 18 || (buf[o + 32] !== 0xC0 && buf[o + 32] !== 0x40)) continue;
        var isD = !!(U.u16(buf, o + 4) & 0x10), curCl = Math.floor((pos + o) / cb) + 2;
        var nl = buf[o + 32 + 3], fl = buf[o + 32 + 1], cl = U.u32(buf, o + 32 + 20), dl = u64(buf, o + 32 + 24), vdl = u64(buf, o + 32 + 8);
        if (!nl || cl < 2 || cl >= count + 2 || !dl || dl > (count - cl + 2) * cb || vdl > dl) continue;
        var nm = ''; for (var k = 2; k <= sec && o + 32 * (k + 1) <= buf.length; k++) { var q = o + 32 * k, tt = buf[q]; if (tt !== 0xC1 && tt !== 0x41) break; for (var c = 0; c < 15; c++) { var ch = U.u16(buf, q + 2 + c * 2); if (!ch) break; nm += String.fromCharCode(ch); } }
        nm = nm.slice(0, nl); if (nm.length < 1 || /[\x00-\x1F]/.test(nm)) continue;
        if (isD) { if (!dirs[cl]) dirs[cl] = { name: nm, parent: curCl }; continue; }
        ents.push({ kind: 'fat', name: nm, path: nm, dirCl: curCl, size: vdl || dl, inuse: t === 0x85, off: heapOff + (cl - 2) * cb, ok: true, mtime: dosNgay(U.u16(buf, o + 14), U.u16(buf, o + 12)) });
      }
      pos += n; return nx();
    });
  })();
}
/* ---- ext2/3/4 (chỉ đọc; file còn nguyên inode + extent; file đã xóa thường mất extent nên không khôi phục được qua tên) ---- */
function extRuns(rd, blk, bs, base, ib, depth) { // đọc cây extent (độ sâu <= 3), trả về mảng {l, n, p}
  if (U.u16(blk, 0) !== 0xF30A) return Promise.resolve(null);
  var ne = U.u16(blk, 2), dp = U.u16(blk, 6), runs = [], i = 0;
  if (dp === 0) { for (var k = 0; k < ne; k++) { var q = 12 + k * 12, ln = U.u16(blk, q + 4); if (ln > 32768) ln -= 32768; runs.push({ l: U.u32(blk, q), n: ln, p: U.u16(blk, q + 6) * 4294967296 + U.u32(blk, q + 8) }); } return Promise.resolve(runs); }
  if (depth > 3) return Promise.resolve(null);
  var kids = []; for (var j = 0; j < ne; j++) kids.push(U.u16(blk, 12 + j * 12 + 8) * 4294967296 + U.u32(blk, 12 + j * 12 + 4));
  return (function nx() { if (i >= kids.length) return Promise.resolve(runs); return rd(base + kids[i++] * bs, bs).then(function (nb) { return extRuns(rd, nb, bs, base, ib, depth + 1); }).then(function (r) { if (!r) return null; r.forEach(function (x) { runs.push(x); }); return nx(); }); })();
}
function scanExt(rd, base, size, boot, onP, st) {
  return rd(base + 1024, 1024).then(function (sb) {
    var bs = 1024 * Math.pow(2, U.u32(sb, 24)), ipg = U.u32(sb, 40), isz = U.u16(sb, 88) || 128, fdb = U.u32(sb, 20), nb = U.u32(sb, 4), incompat = U.u32(sb, 96), bpg = U.u32(sb, 32), gds = (incompat & 0x80) ? (U.u16(sb, 254) || 64) : 32;
    if (U.u32(sb, 24) > 6 || !ipg || ipg > 262144 || isz < 128 || isz > 1024 || !bpg || (incompat & 0x80) === 0 && false) return { loi: 'tham số ext không hợp lý' };
    var ng = Math.ceil((nb - fdb) / bpg); if (ng < 1 || ng > 65536) return { loi: 'tham số ext không hợp lý' };
    return rd(base + (fdb + 1) * bs, ng * gds).then(function (gd) {
      var inodes = {}, g = 0, dirs = [], total = 0;
      return (function nxg() {
        if (g >= ng || (st.stop && st.stop())) return Promise.resolve();
        var o = g * gds, it = U.u32(gd, o + 8) + ((gds >= 64) ? U.u32(gd, o + 0x28) * 4294967296 : 0); g++;
        onP && onP((base + (it * bs || 0)) / size, 'Quét bảng inode ext… ' + Math.round(100 * g / ng) + '%');
        if (!it || (base + it * bs + ipg * isz) > base + size) return nxg();
        return readAll(rd, base + it * bs, ipg * isz).then(function (tb) {
          var gi = (g - 1) * ipg;
          for (var k = 0; k < ipg; k++) { var q = k * isz, mode = U.u16(tb, q); if (!mode) continue; var no = gi + k + 1, ty = mode & 0xF000;
            if (ty !== 0x8000 && ty !== 0x4000) continue;
            var rec = { no: no, dir: ty === 0x4000, size: U.u32(tb, q + 4) + (ty === 0x8000 ? U.u32(tb, q + 0x6C) * 4294967296 : 0), links: U.u16(tb, q + 0x1A), dtime: U.u32(tb, q + 0x14), ext: (U.u32(tb, q + 0x20) & 0x80000) !== 0, blk: U.copy(tb.subarray(q + 0x28, q + 0x28 + 60)) };
            inodes[no] = rec; if (rec.dir && rec.ext && !rec.dtime) dirs.push(rec); total++; }
          return nxg();
        });
      })().then(function () {
        var names = {}, di = 0; // inode → {name,parent}
        return (function nxd() {
          if (di >= dirs.length || (st.stop && st.stop())) return Promise.resolve();
          var d = dirs[di++]; return extRuns(rd, d.blk, bs, base, 0, 0).then(function (runs) {
            if (!runs) return; var j = 0;
            return (function nr() { if (j >= runs.length) return Promise.resolve(); var r = runs[j++]; if (r.n * bs > 64 * 1048576) return nr(); return rd(base + r.p * bs, r.n * bs).then(function (db) {
              for (var o = 0; o + 8 <= db.length;) { var ino = U.u32(db, o), rl = U.u16(db, o + 4), nl = db[o + 6]; if (rl < 8 || o + rl > db.length) break;
                if (ino && nl) { var nm = U.fromUtf8(db.subarray(o + 8, o + 8 + nl)); if (nm !== '.' && nm !== '..' && !names[ino]) names[ino] = { name: nm, parent: d.no }; }
                o += rl; }
              return nr(); }); })();
          }).then(nxd);
        })().then(function () {
          function pth(no) { var a = [], n = no, c = 0; while (names[n] && c++ < 40) { a.unshift(names[n].name); n = names[n].parent; } return a.join('/'); }
          var ents = [], ks = Object.keys(inodes), ki = 0; 
          return (function nxf() {
            if (ki >= ks.length) return Promise.resolve({ ents: ents, cb: bs });
            var r = inodes[ks[ki++]]; if (r.dir || !r.size || !r.ext || !names[r.no]) return nxf();
            return extRuns(rd, r.blk, bs, base, 0, 0).then(function (runs) {
              if (!runs || !runs.length) return; var ok = runs.every(function (x) { return x.n > 0 && base + (x.p + x.n) * bs <= base + size; }); if (!ok) return;
              ents.push({ kind: 'ext', name: names[r.no].name, path: pth(r.no), size: r.size, inuse: !r.dtime, ok: true, runs: runs, bs: bs, base: base });
            }).then(nxf);
          })();
        });
      });
    });
  });
}
/* ---- tổng hợp ---- */
D.survey = function (rd, size, opts) {
  opts = opts || {}; var st = { stop: opts.stop }, rep = { size: size, parts: [], ghi: [], ents: [], fsTen: {} };
  return rd(0, Math.min(size, 65536)).then(function (head) {
    var P = D.parts(head), cands = [];
    var fs0 = D.fsAt(head); if (fs0 && !P.parts.length) cands.push({ start: 0, size: size, loai: 'không có bảng phân vùng (cả ổ là 1 hệ tệp)' });
    else if (fs0 && P.kieu !== 'GPT') { /* bảng MBR trống nhưng đầu có hệ tệp */ cands.push({ start: 0, size: size, loai: 'đầu ổ có hệ tệp' }); }
    P.parts.forEach(function (p) { if (p.type !== 0xEE && p.type !== 0x05 && p.type !== 0x0F) cands.push(p); });
    rep.kieuBang = P.kieu;
    var probe = cands.length ? Promise.resolve() : (function () { // bảng phân vùng mất: dò chữ ký hệ tệp ở các mốc thường gặp (63 sector, mỗi 1 MiB)
      var offs = [63 * 512], top = Math.min(size, 4 * 1073741824); for (var o = 1048576; o < top; o += 1048576) offs.push(o);
      var i = 0; return (function nx() { if (i >= offs.length || (st.stop && st.stop())) return Promise.resolve(); var o2 = offs[i++]; if (opts.onProg && i % 64 === 0) opts.onProg(o2 / size, 'Dò phân vùng bị mất… ' + U.fmtSize(o2)); return rd(o2, 4096).then(function (bb) { var f = D.fsAt(bb); if (f && f !== 'ext') cands.push({ start: o2, size: size - o2, loai: 'dò lại từ chữ ký (bảng phân vùng đã mất)' }); return nx(); }); })();
    })();
    return probe.then(function () { return finish(); });
    function finish() {
    if (!cands.length) { rep.ghi.push('Không thấy bảng phân vùng hay hệ tệp hợp lệ ở đầu ổ: có thể bị xóa/ghi đè (format sang kiểu khác, xóa phân vùng) hoặc đây không phải ảnh ổ. Dùng chế độ "Cắt tìm theo nội dung" (carving) để tìm file; hoặc TestDisk/DiskGenius để dò lại phân vùng.'); return rep; }
    return cands.reduce(function (pr, p) { return pr.then(function () {
      return rd(p.start, 4096).then(function (bb) {
        var fs = D.fsAt(bb); p.fs = fs; rep.parts.push(p);
        if (!fs) { rep.ghi.push('Phân vùng tại ' + U.fmtSize(p.start) + ' (' + p.loai + ') không có chữ ký hệ tệp: đã bị format kiểu khác hoặc ghi đè phần đầu.'); return; }
        rep.ghi.push('Phân vùng tại ' + U.fmtSize(p.start) + ': hệ tệp ' + fs.toUpperCase() + ', ' + U.fmtSize(p.size) + '.');
        if (fs === 'bitlocker') { rep.ghi.push('⚠ Phân vùng này được MÃ HÓA BẰNG BITLOCKER: không đọc được tên/nội dung file nếu chưa mở khóa. "Cắt tìm theo nội dung" cũng vô ích trên dữ liệu đã mã hóa. Việc nên làm: mở khóa trong Windows (mật khẩu hoặc khóa khôi phục 48 chữ số, thường lưu ở tài khoản Microsoft/ở nơi in hoặc lưu lúc bật BitLocker), rồi quét lại ổ đã mở khóa. Không có khóa thì không ai (kể cả công cụ này) lấy lại được dữ liệu.'); return; }
        var job = fs === 'ntfs' ? scanNtfs(rd, p.start, size, bb, opts.onProg, st) : (fs === 'fat32' || fs === 'fat16') ? scanFat(rd, p.start, size, bb, fs, opts.onProg, st) : fs === 'exfat' ? scanExfat(rd, p.start, size, bb, opts.onProg, st) : fs === 'ext' ? scanExt(rd, p.start, size, bb, opts.onProg, st) : null;
        if (!job) { rep.ghi.push('Hệ tệp ' + fs.toUpperCase() + ': chưa đọc tên file đã xóa, chỉ dùng được "Cắt tìm theo nội dung".'); return; }
        return job.then(function (r) { if (r.loi) { rep.ghi.push(r.loi); return; } r.ents.forEach(function (e) { e.phan = p; rep.ents.push(e); }); rep.ghi.push('  → thấy ' + r.ents.length + ' file có tên ở phần ' + (fs === 'ntfs' ? 'MFT' : 'thư mục') + (fs === 'ext' ? ' (chỉ file còn nguyên; ext xóa file là xóa luôn bảng vị trí dữ liệu nên file đã xóa phải dùng "Cắt tìm theo nội dung")' : ' cũ (kể cả đã xóa/đã bị format).')); });
      });
    }); }, Promise.resolve()).then(function () { return KP.rawThe ? KP.rawThe.danhDau(rd, rep) : rep; }).then(function () {
      rep.ents = rep.ents.filter(function (e) { return !e.dir && e.size > 0; }); var live = rep.ents.filter(function (e) { return e.inuse; }).length; rep.dem = { tong: rep.ents.length, daXoa: rep.ents.length - live, conGhi: live };
      return rep;
    });
    }
  });
};
D.nodeReader = function (buf) { return function (o, n) { return Promise.resolve(new Uint8Array(buf.buffer, buf.byteOffset + Math.min(o, buf.length), Math.max(0, Math.min(n, buf.length - o)))); }; };
D.fileReader = function (f) { return function (o, n) { return f.slice(o, o + n).arrayBuffer().then(function (x) { return new Uint8Array(x); }); }; };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

/* Dự phòng theo ĐUÔI tên file: gợi ý nơi có thể còn bản tốt (bản tự lưu, file tạm, bản sao lưu, thư mục AutoSave...).
   Chỉ đọc TÊN file, không mở file, không ghi gì. Nguồn: kinh nghiệm chung về các phần mềm (suy luận của Claude,
   đường dẫn có thể khác theo phiên bản và cài đặt; cần kiểm trên máy khách thật).
   shortcut: không kiểm xem bản dự phòng có thật trên máy hay không; chỉ nêu nơi nên tìm. */
(function (root) {
'use strict';
var KP = root.KP = root.KP || {};

/* Gợi ý chung cho mọi loại (Windows và Mac), luôn đặt sau gợi ý riêng của đuôi */
var CHUNG = [
  'Windows: chuột phải thư mục chứa file → Properties → Previous Versions (nếu đã bật Protection), hoặc File History nếu đã bật.',
  'Thùng rác; lịch sử phiên bản đám mây (OneDrive / Google Drive / Dropbox: "Version history"). Mac: Time Machine hoặc tính năng Versions của macOS.'
];

/* Mỗi nhóm: danh sách đuôi và hàm sinh gợi ý (nhận tên đầy đủ, phần gốc không đuôi, đuôi viết thường) */
var NHOM = [
  { duoi: ['docx', 'doc', 'docm', 'dotx', 'dot'], goiY: function (ten) {
    return ['Word: file ẩn "~$' + ten + '" cùng thư mục (thường chỉ là file khóa, không phải bản sao; thử mở nếu vẫn có nội dung).',
      'Word: bản tự khôi phục .asd / .wbk trong %AppData%\\Microsoft\\Word (Tệp → Thông tin → Quản lý tài liệu → Khôi phục tài liệu chưa lưu).'];
  } },
  { duoi: ['xlsx', 'xls', 'xlsm', 'xlsb'], goiY: function (ten) {
    return ['Excel: bản tự khôi phục .xar và file tạm .tmp trong %AppData%\\Microsoft\\Excel hoặc thư mục AutoRecover (Tệp → Thông tin → Quản lý sổ làm việc → Khôi phục sổ làm việc chưa lưu).',
      'Excel: tìm file "~$' + ten + '" cùng thư mục (thường chỉ là file khóa).'];
  } },
  { duoi: ['pptx', 'ppt', 'pptm', 'potx'], goiY: function (ten) {
    return ['PowerPoint: file tạm .tmp và thư mục AutoRecover trong %AppData%\\Microsoft\\PowerPoint (Tệp → Thông tin → Quản lý bản trình bày → Khôi phục bản chưa lưu).',
      'PowerPoint: tìm file "~$' + ten + '" cùng thư mục (thường chỉ là file khóa).'];
  } },
  { duoi: ['dwg', 'dxf', 'dwt'], goiY: function (ten, stem) {
    return ['AutoCAD: "' + stem + '.bak" (đổi đuôi thành .dwg) và "' + stem + '.sv$" (tự lưu, đổi thành .dwg) cùng thư mục, hoặc "' + stem + '.ac$" nếu có.',
      'AutoCAD: thư mục tự lưu AutoSave (Tùy chọn → Tệp → Vị trí tệp tự lưu tự động); thử lệnh RECOVER trong AutoCAD.'];
  } },
  { duoi: ['skp'], goiY: function (ten, stem) {
    return ['SketchUp: file "' + stem + '.skb" cùng thư mục (đổi đuôi thành .skp), là bản sao lưu tự động của SketchUp.',
      'SketchUp: thư mục AutoSave (file AutoSave_*.skp) trong thư mục dữ liệu SketchUp của máy (%LocalAppData%\\SketchUp).'];
  } },
  { duoi: ['drs', 'd5a', 'd5s'], goiY: function () {
    return ['D5: phải khôi phục NGUYÊN THƯ MỤC dự án chứa file .drs (kèm thư mục con), không chỉ riêng file .drs.',
      'D5: Welcome → Recent → chuột phải dự án → "View history version"; Auto Save giữ 3 bản gần nhất (cần đã Save tay ít nhất một lần).'];
  } },
  { duoi: ['rvt', 'rfa', 'rte', 'rft'], goiY: function (ten, stem, duoi) {
    return ['Revit: thư mục "Backup" cùng thư mục file, chứa "' + stem + '.0001.' + duoi + '" (số tăng dần 0002, 0003… là bản lưu sau hơn).',
      'Revit: nếu là file worksharing thì bản trung tâm (Central) nằm trên máy chủ; thử Audit khi mở.'];
  } },
  { duoi: ['psd', 'psb'], goiY: function (ten) {
    return ['Photoshop: thư mục tự khôi phục PSAutoRecover (Chỉnh sửa → Tùy chọn → Xử lý tệp → Tự động khôi phục); file tạm "Photoshop Temp" ở ổ đĩa đệm (scratch).'];
  } },
  { duoi: ['pdf'], goiY: function (ten) {
    return ['PDF: nếu còn file nguồn (bản gốc của phần mềm đã tạo ra PDF này) thì xuất lại PDF từ file nguồn.',
      'PDF: bản đã gửi qua email, tải về, hoặc bản đồng bộ trên đám mây.'];
  } },
  { duoi: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'tif', 'tiff', 'heic'], goiY: function (ten) {
    return ['Ảnh: bản xem trước nhỏ còn trong bộ nhớ đệm Windows (%LocalAppData%\\Microsoft\\Windows\\Explorer\\thumbcache_*.db); chỉ là ảnh nhỏ, không phải ảnh gốc.',
      'Ảnh: bản đã gửi qua email, chat, điện thoại hoặc đám mây; với thẻ nhớ thì ngừng ghi và thử phần mềm khôi phục ảnh.'];
  } },
  { duoi: ['cr2', 'cr3', 'nef', 'arw', 'dng', 'raf', 'orf', 'rw2'], goiY: function (ten) {
    return ['Ảnh RAW: ảnh xem trước JPEG nhúng sẵn trong file RAW (công cụ có thể cắt ra được); nếu máy chụp RAW+JPEG thì tìm file JPG cùng lúc.',
      'Ảnh RAW: bản xem trước trong thư viện ảnh (catalog/cache của phần mềm chỉnh ảnh) nếu đã từng mở.'];
  } }
];

/* Trả mảng chuỗi tiếng Việt: gợi ý riêng theo đuôi (nếu có) rồi gợi ý chung. Đuôi lạ → chỉ gợi ý chung. */
KP.timBanDuPhong = function (tenFile) {
  var ten = String(tenFile == null ? '' : tenFile);
  var m = /\.([^.\\\/]+)$/.exec(ten);
  var duoi = m ? m[1].toLowerCase() : '';
  var stem = duoi ? ten.slice(0, ten.length - m[0].length) : ten;
  var out = [], i, nhom = null;
  for (i = 0; i < NHOM.length; i++) if (duoi && NHOM[i].duoi.indexOf(duoi) >= 0) { nhom = NHOM[i]; break; }
  if (nhom) out = nhom.goiY(ten, stem, duoi);
  return out.concat(CHUNG);
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

/* Tự ghép file HỎNG với bản dự phòng NGUYÊN VẸN có sẵn trong cùng lô file (vd .bak, .sv$, .skb, .3dmbak, Revit .0001.rvt, bản "(1)"/"- Copy", cùng tên ở thư mục khác).
   items: [{name (đường dẫn tương đối), loai, suckhoe, mtime, size}]. Trả {chỉSốHỏng: [{i, tin, lyDo}]} đã xếp tốt nhất trước. Chỉ so tên + loại nội dung, KHÔNG đọc file. */
(function (root) {
'use strict';
var KP = root.KP = root.KP || {};
var LOAI = { dwg: 'dwg', dwt: 'dwg', dxf: 'dxf', skp: 'skp', rvt: 'rvt', rfa: 'rvt', rte: 'rvt', psd: 'psd', psb: 'psd', pdf: 'pdf', docx: 'docx', xlsx: 'xlsx', pptx: 'pptx', doc: 'ole', xls: 'ole', ppt: 'ole', jpg: 'jpg', jpeg: 'jpg', png: 'png', zip: 'zip', '3dm': 'r3dm', tif: 'tif', tiff: 'tif', mp4: 'mp4' };
function cat(n) { var s = String(n).replace(/\\/g, '/'), i = s.lastIndexOf('/'), base = s.slice(i + 1), d = i < 0 ? '' : s.slice(0, i), m = /^(.*)\.([^.]*)$/.exec(base); return { dir: d.toLowerCase(), base: base.toLowerCase(), stem: (m ? m[1] : base).toLowerCase(), ext: m ? m[2].toLowerCase() : '' }; }
function hopLoai(mong, co) { return mong === co || (mong === 'ole' && co === 'rvt') || (mong === 'rvt' && co === 'ole') || (mong === 'ole' && /^(doc|xls|ppt)$/.test(co)); }
/* File hỏng có phải là chính file "tot" bị cắt cụt hoặc bị ghi đè 8 byte đầu không (so từng byte từ byte thứ 8) */
KP.cungNoiDung = function (hong, tot) {
  if (hong.length < 4096 || tot.length < hong.length) return false;
  for (var i = 8; i < hong.length; i++) if (hong[i] !== tot[i]) return false;
  return true;
};
KP.ghepBanDuPhong = function (items) {
  var tot = [], out = {}, i;
  for (i = 0; i < items.length; i++) { var x = items[i]; if (x.size > 0 && (x.suckhoe === 'tot' || x.suckhoe === 'nhe') && x.loai && x.loai !== 'zero' && x.loai !== 'unknown') tot.push({ i: i, p: cat(x.name), x: x }); }
  for (i = 0; i < items.length; i++) {
    var h = items[i]; if (h.suckhoe !== 'hong' && h.suckhoe !== 'khong-cuu') continue;
    var p = cat(h.name), mong = LOAI[p.ext]; if (!mong) continue;
    var ds = [];
    tot.forEach(function (c) {
      if (c.i === i || !hopLoai(mong, c.x.loai)) return;
      var q = c.p, cung = q.dir === p.dir, con = q.dir === (p.dir ? p.dir + '/backup' : 'backup'), tin = 0, ly = '', so = 0, m;
      if (cung && ((q.stem === p.stem && /^(bak|sv\$|ac\$|skb|3dmbak|wbk)$/.test(q.ext)) || q.base === p.base + '.bak' || q.stem === 'backup of ' + p.stem)) { tin = 90; ly = 'bản sao lưu tự động cùng thư mục'; }
      else if ((cung || con) && q.ext === p.ext && (m = /^(.*)\.(\d{4})$/.exec(q.stem)) && m[1] === p.stem) { tin = 88; so = +m[2]; ly = 'bản sao lưu Revit số ' + so; }
      else if (cung && q.ext === p.ext && q.stem !== p.stem && (q.stem.indexOf(p.stem) === 0 && /^[ _\-]*(\(\d+\)|- ?copy|- ?sao ch[eé]p|copy|bản sao)(\s*\(\d+\))?$/.test(q.stem.slice(p.stem.length)))) { tin = 75; ly = 'bản chép cùng thư mục'; }
      else if (!cung && q.base === p.base) { tin = 65; ly = 'file cùng tên ở thư mục khác (có thể là bản cũ hoặc file khác)'; }
      if (tin) ds.push({ i: c.i, tin: tin, lyDo: ly, so: so, mtime: c.x.mtime || 0 });
    });
    ds.sort(function (a, b) { return b.tin - a.tin || b.so - a.so || b.mtime - a.mtime; });
    if (ds.length) out[i] = ds.slice(0, 3);
  }
  return out;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
function mk(b, name, opts) {
  var ctx = { name: name || 'file', ext: U.extOf(name), size: b.length, findings: [], meta: {}, opts: opts || {} };
  ctx.add = function (nivel, ma, tieuDe, chiTiet) { ctx.findings.push({ nivel: nivel, ma: ma, tieuDe: tieuDe, chiTiet: chiTiet || '' }); };
  return ctx;
}
/* PHÂN TÍCH: chỉ đọc. */
KP.analyze = function (b, name, opts) {
  b = U.u8(b); opts = opts || {};
  var ctx = mk(b, name, opts);
  var det = ctx.det = KP.detect(b, name), ext = ctx.ext;
  var orig = b, head = KP.fixHead(b, name, det);
  if (head) { b = head.b; ctx.head = head; var d2 = KP.detect(b, name); if (d2.id !== 'unknown') { det = ctx.det = d2; } else ctx.head = null; }
  ctx.work = b;
  var res = { name: ctx.name, size: orig.length, ext: ext, loai: det.id, nhan: det.nhan, chiTietLoai: det.chiTiet, chacChan: det.chacChan };
  if (!opts.boQuaHash && orig.length < 600e6) res.sha256 = U.sha256(orig);
  ctx.entropy = U.entropy(orig); res.entropy = ctx.entropy;
  if (ctx.head) ctx.add('loi', 'dau-hong', ctx.head.kieu === 'rac' ? 'Đầu file có rác/dư dữ liệu phía trước' : 'Chữ ký đầu file bị ghi đè', ctx.head.ghiChu + ' Đây là lý do phần mềm không nhận ra file.');
  // ----- chung -----
  if (!b.length) {
    ctx.add('loi', 'rong', 'File 0 KB: không còn dữ liệu nào', 'Thường do lưu hỏng giữa chừng, ổ lỗi, hoặc là bản "giữ chỗ" của OneDrive/Google Drive chưa tải về. Công cụ không tạo ra dữ liệu từ hư không; hướng cứu: bản sao bóng (Previous Versions), thùng rác, file tạm/tự lưu (xem gợi ý), lịch sử phiên bản đám mây, sao lưu.');
    ctx.meta.coHuongKhac = true;
  } else if (det.id === 'zero') {
    ctx.add('loi', 'toan-0', 'Toàn bộ nội dung là số 0 (dữ liệu bị xóa sạch hoặc chưa ghi)', 'Hay gặp sau sự cố mất điện/rút ổ khi đang lưu, hoặc file thưa (sparse) chưa ghi. Không còn gì để vá; tìm bản khác (xem gợi ý).');
    ctx.meta.coHuongKhac = true;
  }
  if (b.length && det.id !== 'zero') {
    var tz = U.zeroRun(b, true);
    if (tz >= 4096 && tz > b.length * 0.02) ctx.add('canh-bao', 'duoi-0', 'Phần đuôi ' + U.fmtSize(tz) + ' toàn số 0', 'Dấu hiệu file bị ghi dở hoặc sao chép dở (hệ thống đã cấp chỗ nhưng chưa ghi nội dung). Phần mất khó cứu; công cụ giữ phần còn tốt.');
    ctx.meta.zeroDuoi = tz;
  }
  KP.analyzeRansom(orig, ctx);
  // ----- đuôi file -----
  if (b.length && det.id !== 'zero') {
    var kh = KP.extKhop(ext, det);
    if (!ext) ctx.add('canh-bao', 'khong-duoi', 'File không có đuôi', 'Nội dung nhận ra là ' + det.nhan + '. Nên đặt đuôi ".' + KP.duoiDung(det, ext) + '" trên bản sao.');
    else if (kh === false && det.id !== 'unknown') { ctx.meta.saiDuoi = true; ctx.add('loi', 'sai-duoi', 'Sai đuôi: đuôi ".' + ext + '" nhưng nội dung là ' + det.nhan, 'Phần mềm mở theo đuôi nên báo lỗi/mở trắng. Cách sửa: dùng bản sao đổi đuôi thành ".' + KP.duoiDung(det, ext) + '".'); }
    else if (kh === true) ctx.add('ok', 'duoi', 'Đuôi ".' + ext + '" khớp nội dung (' + det.nhan + (det.chiTiet ? ' – ' + det.chiTiet : '') + ')');
    else if (kh === null && ext && !KP.extNhom(ext) && det.id !== 'unknown') { ctx.meta.saiDuoi = true; ctx.add('canh-bao', 'duoi-la', 'Đuôi ".' + ext + '" lạ, nội dung là ' + det.nhan, 'Nếu không phải loại file chuyên dụng, nên dùng đuôi ".' + KP.duoiDung(det, ext) + '".'); }
  }
  // ----- theo định dạng -----
  var fmt = KP.formats[det.id] || KP.formats[det.nhom];
  if (fmt && fmt.analyze && b.length) { try { fmt.analyze(b, ctx); } catch (e) { ctx.add('canh-bao', 'loi-phan-tich', 'Phân tích sâu gặp lỗi: ' + e.message, 'Kết quả chỉ dựa trên kiểm tra bề ngoài.'); } }
  if (det.id === 'unknown' && b.length && !ctx.meta.ransomware) ctx.add('info', 'khong-nhan', 'Không nhận ra loại file', 'Đầu file (hex): ' + U.hex(b, 0, 16) + '. Có thể là định dạng riêng, dữ liệu bị ghi đè đầu file, hoặc đã mã hóa. Thử "Cắt tìm file bên trong" (carving) để tìm file nhúng.');
  if (det.id === 'unknown' && b.length && !ctx.meta.ransomware) { var eg = KP.extNhom(ctx.ext); if (eg && eg.nhom !== 'txt' && eg.nhom !== 'la' && eg.id && KP.types[eg.id]) { ctx.add('loi', 'dau-hong', 'Đuôi ".' + ctx.ext + '" cho biết đây là ' + KP.types[eg.id].nhan + ' nhưng đầu file không còn đúng chữ ký', 'Đầu file có thể bị ghi đè/hỏng (đầu ' + U.hex(b, 0, 12) + '). Công cụ đã thử vá chữ ký/bỏ rác phía trước; nếu không được thì dùng chức năng Recover/Open and Repair của chính phần mềm, bản sao lưu (.bak/.skb/Backup) hoặc Cắt tìm file (carving).'); } }
  /* File nguyên vẹn = định dạng này kiểm được sâu và ngoài chuyện tên/đầu file ra không thấy lỗi nào */
  var LE = { 'sai-duoi': 1, 'duoi-la': 1, 'khong-duoi': 1, 'dau-hong': 1, 'ransom-ext': 1 };
  ctx.meta.nguyenVen = !!(fmt && fmt.analyze && det.id !== 'unknown' && !ctx.meta.chuaKiem && b.length && det.id !== 'zero' && !ctx.meta.ransomware && !ctx.findings.some(function (f) { return (f.nivel === 'loi' || f.nivel === 'canh-bao') && !LE[f.ma]; }));
  if (ctx.meta.nguyenVen && !ctx.head) {
    ctx.findings.forEach(function (f) { if (LE[f.ma]) f.nivel = 'info'; });
    if (!ext) ctx.meta.saiDuoi = true; // thiếu đuôi: vẫn phải trả bản sao có đuôi đúng
    if (ctx.meta.saiDuoi) ctx.add('ok', 'nguyen-ven', 'Nội dung nguyên vẹn, chỉ sai đuôi tên file', 'Bản sao đúng đuôi giống file gốc từng byte.');
  }
  res.findings = ctx.findings; res.meta = ctx.meta; res.ctx = ctx;
  var n = { loi: 0, 'canh-bao': 0, ok: 0, info: 0 };
  ctx.findings.forEach(function (f) { n[f.nivel] = (n[f.nivel] || 0) + 1; });
  res.dem = n;
  res.suckhoe = n.loi ? (ctx.meta.coHuongKhac || ctx.meta.ransomware ? 'khong-cuu' : 'hong') : n['canh-bao'] ? 'nhe' : 'tot';
  res.cheDo = fmt && fmt.repair ? 'sua-duoc' : 'chi-chan-doan';
  res.huongKhac = KP.goiY(res, ctx);
  return res;
};
/* SỬA: trả về các BẢN SAO mới, không đụng bản gốc. */
KP.repair = function (b, name, analysis, opts) {
  b = U.u8(b); opts = opts || {};
  analysis = analysis || KP.analyze(b, name, opts);
  var ctx = analysis.ctx, out = [], det = ctx.det;
  if (ctx.work) b = ctx.work;
  if (analysis.suckhoe === 'tot' && !ctx.meta.saiDuoi) { out.actions = ['File đang tốt, không cần sửa.']; return out; }
  out.actions = [];
  if (ctx.meta.nguyenVen && (ctx.head ? ctx.head.chac !== undefined : ctx.meta.saiDuoi)) { // vá chữ ký kiểu đoán (không có .chac) thì để đường sửa thường, không báo 99%
    var duoi = KP.duoiDung(det, ctx.ext) || ctx.ext, chac = !ctx.head || ctx.head.chac;
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + duoi, bytes: U.copy(b), tin: chac ? 100 : 99, mota: ctx.head ? 'Đã dựng lại đầu file, phần còn lại nguyên vẹn' : 'Nội dung nguyên vẹn, trả lại đúng đuôi .' + duoi });
    out.actions.push(ctx.head ? ctx.head.ghiChu : 'Sao chép nguyên nội dung sang đuôi đúng .' + duoi + '.');
    return out;
  }
  var fmt = KP.formats[det.id] || KP.formats[det.nhom];
  var before = out.length;
  if (fmt && fmt.repair && b.length) { try { fmt.repair(b, ctx, out, opts); } catch (e) { out.actions.push('Bước sửa gặp lỗi: ' + e.message); } }
  var hasFix = out.length > before;
  if (!hasFix && ctx.head && b.length && det.id !== 'unknown') { var dd = KP.duoiDung(det, ctx.ext) || ctx.ext; out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + dd, bytes: U.copy(b), mota: 'Bản sao đã vá đầu file', tin: 85 }); out.actions.push(ctx.head.ghiChu); }
  if (!hasFix && ctx.meta.saiDuoi && b.length && det.id !== 'unknown') {
    var d = KP.duoiDung(det, ctx.ext);
    var otherLoi = (analysis.findings || []).filter(function (f) { return f.nivel === 'loi' && !/Sai đuôi/.test(f.tieuDe || ''); }).length;
    if (d) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + d, bytes: U.copy(b), mota: otherLoi ? 'Bản sao đổi đúng đuôi (nội dung vẫn còn lỗi khác, nhiều khả năng chưa mở được)' : 'Bản sao đổi đúng đuôi', tin: otherLoi ? 10 : 85 }); out.actions.push('Sao chép nguyên nội dung sang đuôi đúng .' + d + '.'); }
  } else if (hasFix && ctx.meta.saiDuoi) out.actions.push('Đã đặt đuôi đúng cho bản khôi phục.');
  return out;
};
/* Gợi ý ngoài file: nơi tìm bản khác */
KP.goiY = function (res, ctx) {
  var g = [], id = res.loai, l = [];
  if (res.suckhoe === 'tot') return g;
  g.push('Bản sao bóng của Windows: chuột phải thư mục chứa file → Properties → Previous Versions (nếu đã bật Protection).');
  g.push('Thùng rác, thư mục tạm (%TEMP%), và lịch sử phiên bản đám mây (OneDrive / Google Drive / Dropbox: "Version history").');
  if (id === 'docx' || id === 'xlsx' || id === 'pptx' || id === 'ole' || id === 'zip') g.push('Office: File → Info → Manage Document → Recover Unsaved; file tự lưu .asd/.wbk/.xar ở %AppData%\\Microsoft\\<Word|Excel|PowerPoint>; tệp ẩn "~$tên" cạnh file chỉ là khóa, không phải bản sao.');
  if (id === 'dwg' || id === 'dxf') g.push('AutoCAD: tìm tên.bak (đổi đuôi thành .dwg), tên.sv$ (tự lưu, đổi thành .dwg) ở thư mục file và %TEMP%; lệnh RECOVER / RECOVERALL / AUDIT; thử mở bằng DWG TrueView hoặc nhập lại bằng phần mềm khác.');
  if (id === 'rvt') g.push('Revit: thư mục "tên_backup" cạnh file; file trung tâm worksharing (Central) trên máy chủ; mở bằng "Audit" + "Detach from Central"; tự lưu ở %LocalAppData%\\Autodesk\\Revit\\Autodesk Revit 20xx\\ . Mở bằng bản Revit cũ hơn bản đã lưu sẽ báo lỗi, không phải hỏng.');
  if (id === 'skp') g.push('SketchUp: file .skb cạnh file (đổi đuôi thành .skp), AutoSave_*.skp ở %LocalAppData%\\SketchUp\\SketchUp 20xx\\SketchUp\\ hoặc thư mục Autosave; cũng thử mở bằng SketchUp bản mới hơn.');
  if (id === 'psd') g.push('Photoshop: Edit → Preferences → File Handling → Recovery (PSAutoRecover) ở %AppData%\\Adobe\\Adobe Photoshop 20xx\\AutoRecover; file tạm "Photoshop Temp*" ở ổ đĩa đệm (scratch).');
  g.push('Ổ đĩa lỗi: ngừng ghi lên ổ, nhân bản cả ổ ra file ảnh (ddrescue/DiskGenius) rồi mới tìm file trên bản sao; ổ kêu lạ thì đưa đơn vị cứu dữ liệu.');
  return g;
};
/* BÁO CÁO markdown */
KP.report = function (a, rep, extra) {
  extra = extra || {};
  var L = [], now = extra.gio || new Date().toISOString().replace('T', ' ').slice(0, 19);
  var ICON = { loi: '❌', 'canh-bao': '⚠️', ok: '✅', info: 'ℹ️' };
  L.push('# Báo cáo khôi phục file');
  L.push('');
  L.push('- Thời điểm: ' + now + ' (công cụ Khôi phục file ' + KP.VERSION + ')');
  L.push('- File gốc: `' + a.name + '` (' + U.fmtSize(a.size) + ')' + (a.sha256 ? ', SHA-256 `' + a.sha256 + '`' : ''));
  L.push('- Loại thật theo nội dung: **' + a.nhan + '**' + (a.chiTietLoai ? ' (' + a.chiTietLoai + ')' : '') + (a.chacChan ? '' : ' – đoán, chưa chắc'));
  L.push('- Tình trạng: **' + ({ tot: 'Tốt', nhe: 'Có điểm cần lưu ý', hong: 'Hỏng', 'khong-cuu': 'Khó/không cứu từ file này' }[a.suckhoe]) + '**');
  L.push('- Nguyên tắc: file gốc **không bị ghi/sửa**; mọi thao tác chạy trên bản sao trong bộ nhớ, kết quả lưu thành file mới có đuôi `.khoi-phuc`.');
  L.push('');
  L.push('## Tóm tắt dễ hiểu');
  KP.tomTatDeHieu(a, rep).forEach(function (t) { L.push(t); });
  L.push('');
  L.push('## 1. Chẩn đoán');
  a.findings.forEach(function (f) { L.push('- ' + ICON[f.nivel] + ' **' + f.tieuDe + '**' + (f.chiTiet ? ' – ' + f.chiTiet : '')); });
  if (a.meta && a.meta.ransomware) { L.push(''); L.push('### ⚠️ Nghi mã độc tống tiền – làm theo thứ tự'); KP.ransom.huongDan().forEach(function (s, i) { L.push((i + 1) + '. ' + s); }); }
  L.push('');
  L.push('## 2. Đã làm gì');
  if (rep && rep.actions && rep.actions.length) rep.actions.forEach(function (s) { L.push('- ' + s); });
  else L.push('- Chưa có thao tác sửa (' + (a.cheDo === 'chi-chan-doan' ? 'định dạng này hiện chỉ chẩn đoán' : 'file không cần sửa hoặc không có gì để sửa') + ').');
  L.push('');
  L.push('## 3. Kết quả');
  if (rep && rep.length) rep.forEach(function (o) { L.push('- **[' + KP.nhanKetQua(o) + ']** `' + o.name + '` (' + U.fmtSize(o.bytes.length) + ') – ' + o.mota + ' – độ tin cậy ' + o.tin + '%' + (o.sha256 ? ', SHA-256 `' + o.sha256 + '`' : '')); });
  else L.push('- Không tạo file mới.');
  if (rep && rep.partial) L.push('- Lưu ý: kết quả là KHÔI PHỤC MỘT PHẦN; hãy mở kiểm tra bằng mắt trước khi dùng thay file gốc.');
  if (a.huongKhac && a.huongKhac.length) { L.push(''); L.push('## 4. Nơi khác có thể còn bản tốt'); a.huongKhac.forEach(function (s) { L.push('- ' + s); }); }
  L.push('');
  L.push('---');
  L.push('Độ tin cậy là ước lượng của công cụ (suy luận), không phải bảo đảm. Giữ file gốc cho đến khi đã kiểm tra bản khôi phục.');
  return L.join('\n');
};
/* NGƯỠNG KHẢ NĂNG CỨU (Phúc đặt 22.12): từ 95% Tốt, 80–94 Khả quan, 50–79 Được một phần, dưới 50 Khó cứu. Dùng chung cho nhãn, màu, bộ lọc, thẻ trình chiếu. */
KP.NGUONG = [{ tu: 95, id: 'tot', ten: 'Tốt', khoang: 'từ 95%' }, { tu: 80, id: 'kq', ten: 'Khả quan', khoang: '80–94%' }, { tu: 50, id: 'mp', ten: 'Được một phần', khoang: '50–79%' }, { tu: 0, id: 'kc', ten: 'Khó cứu', khoang: 'dưới 50%' }];
KP.bac = function (pct) { for (var i = 0; i < KP.NGUONG.length; i++) if ((pct || 0) >= KP.NGUONG[i].tu) return KP.NGUONG[i]; return KP.NGUONG[KP.NGUONG.length - 1]; };
/* Nhãn dễ hiểu cho từng file kết quả theo độ tin cậy (suy luận của công cụ) */
KP.nhanKetQua = function (o) {
  if (/\.(xem-truoc|thu-nho|anh-nhung)/.test(o.name || '')) return 'Chỉ ảnh xem trước';
  return KP.bac(o.tin).ten;
};
/* Tóm tắt bằng lời thường cho người không rành kỹ thuật: tình trạng, kết quả, việc nên làm tiếp */
KP.tomTatDeHieu = function (a, rep) {
  var o = [], best = null; (rep || []).forEach(function (x) { if (!best || x.tin > best.tin) best = x; });
  if (a.meta && a.meta.ransomware) { o.push('- **Nhiều khả năng file đã bị mã hóa bởi mã độc tống tiền.** Việc nên làm: NGỪNG dùng máy/ổ này, ngắt mạng, không trả tiền, làm theo các bước ở mục 1 và nhờ người có chuyên môn.'); return o; }
  if (a.suckhoe === 'tot' && a.meta && a.meta.saiDuoi) { o.push('- Nội dung file **nguyên vẹn**, chỉ sai đuôi tên. Dùng bản sao đúng đuôi là mở được.'); return o; }
  if (a.suckhoe === 'tot') { o.push('- File này **bình thường**, công cụ không thấy lỗi. Không cần làm gì thêm.'); return o; }
  if (a.suckhoe === 'nhe') { o.push('- File **mở được nhưng có vài điểm đáng lưu ý** (xem mục 1). Nên mở thử và xem lại nội dung quan trọng trước khi gửi hoặc nộp.'); return o; }
  if (best) {
    var pvOnly = /\.(xem-truoc|thu-nho|anh-nhung)/.test(best.name);
    var q = pvOnly ? 'chỉ còn ẢNH XEM TRƯỚC nhúng trong file (nhỏ hơn và kém chất lượng hơn ảnh gốc, nhưng dùng được để biết ảnh chụp gì)' : best.tin >= 95 ? 'nhiều khả năng dùng được bình thường' : best.tin >= 80 ? 'khả quan, nên mở ra kiểm tra lại' : best.tin >= 50 ? 'dùng được một phần, có thể thiếu nội dung' : 'chỉ cứu được một phần nhỏ (ví dụ ảnh xem trước hoặc vài trang đầu)';
    o.push('- File gốc **bị hỏng**. Công cụ đã tạo bản sao đã sửa `' + best.name + '`: ' + q + ' (ước lượng ' + best.tin + '%).');
    o.push('- Việc nên làm: mở bản sao bằng phần mềm quen dùng và kiểm tra bằng mắt; **giữ nguyên file gốc** đến khi chắc chắn bản sao đủ dùng.');
  } else {
    o.push('- File **bị hỏng và công cụ chưa sửa được** bản nào dùng được' + (a.cheDo === 'chi-chan-doan' ? ' (loại file này hiện chỉ chẩn đoán)' : '') + '.');
    o.push('- Việc nên làm: xem mục 4 (nơi khác có thể còn bản tốt: bản sao lưu, thùng rác, lịch sử phiên bản). Nếu file quan trọng, đừng sửa gì lên file gốc, gửi nguyên bản sao cho người hỗ trợ.');
  }
  return o;
};
KP.tomTat = function (a) {
  return a.name + ': ' + a.nhan + ', ' + U.fmtSize(a.size) + ', ' + ({ tot: 'tốt', nhe: 'lưu ý', hong: 'hỏng', 'khong-cuu': 'khó cứu' }[a.suckhoe]) + ' (' + a.dem.loi + ' lỗi, ' + a.dem['canh-bao'] + ' cảnh báo)';
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhóm hiển thị trong giao diện */
KP.CATS = [
  { id: 'anh', ten: 'Ảnh', loai: ['jpg', 'png', 'gif', 'bmp', 'tif', 'webp', 'heic', 'raw'] },
  { id: 'tailieu', ten: 'Tài liệu (PDF, Office)', loai: ['pdf', 'docx', 'xlsx', 'pptx', 'ole', 'rtf', 'txt', 'xml', 'ifc'] },
  { id: 'cad', ten: 'CAD, BIM, mô hình', loai: ['dwg', 'dxf', 'rvt', 'skp', 'r3dm', 'ifc', 'd5'] },
  { id: 'thietke', ten: 'Thiết kế (Photoshop)', loai: ['psd'] },
  { id: 'in3d', ten: 'In 3D (STL, OBJ, 3MF, G-code)', loai: ['stl', 'obj', 'mtl', '3mf', 'gcode'] },
  { id: 'map', ten: 'Map vật liệu (EXR, HDR, TGA, DDS)', loai: ['exr', 'hdr', 'tga', 'dds'] },
  { id: 'luutru', ten: 'Lưu trữ, nén', loai: ['zip', 'z7', 'rar', 'gz'] },
  { id: 'media', ten: 'Video, âm thanh', loai: ['mp4', 'mp3'] },
  { id: 'rong', ten: 'Rỗng / toàn số 0', loai: ['zero'] },
  { id: 'khac', ten: 'Khác / không nhận ra', loai: ['unknown', 'exe', 'sqlite'] }
];
KP.catOf = function (id) { for (var i = 0; i < KP.CATS.length; i++) if (KP.CATS[i].loai.indexOf(id) >= 0) return KP.CATS[i].id; return 'khac'; };

function zipEntry(b, name) { try { var z = KP.zip.load(b, true); for (var i = 0; i < z.entries.length; i++) if (z.entries[i].name === name && z.entries[i].data && z.entries[i].data.length) return z.entries[i].data; } catch (e) { } return null; }
/* Ảnh xem trước (thumbnail) cho giao diện. Trả { mime, bytes, ghiChu } hoặc null. */
KP.preview = function (b, a) {
  b = U.u8(b); var ctx = a && a.ctx, w = (ctx && ctx.work) || b, id = a ? a.loai : KP.detect(b, '').id;
  try {
    if (id === 'jpg') { var r = ctx && ctx.jpeg; return { mime: 'image/jpeg', bytes: w }; }
    if (id === 'png') return { mime: 'image/png', bytes: w };
    if (id === 'gif') return { mime: 'image/gif', bytes: w };
    if (id === 'bmp') return { mime: 'image/bmp', bytes: w };
    if (id === 'webp') return { mime: 'image/webp', bytes: w };
    if (id === 'pdf') return { mime: 'application/pdf', bytes: w, nhung: true };
    if (id === 'raw' || id === 'tif') {
      var pv = (ctx && ctx.tifPv) || KP.carveJpegs(w, 8, 3); if (pv.length) return { mime: 'image/jpeg', bytes: pv[0].bytes, ghiChu: 'ảnh JPEG nhúng ' + pv[0].w + '×' + pv[0].h };
      var t = ctx && ctx.tif, i0 = t && t.info; if (i0 && i0.comp === 1 && i0.bps === 8 && i0.planar === 1 && [1, 3, 4].indexOf(i0.spp) >= 0 && t.tags[273] && t.tags[279] && i0.w * i0.h < 40e6 && (!t.maxEnd || t.maxEnd <= w.length)) {
        var spp = i0.spp, rb = i0.w * spp, rows = t.tags[278] ? t.tags[278].vals[0] : i0.h, so = t.tags[273].vals, bc = t.tags[279].vals, px = new Uint8Array(rb * i0.h);
        for (var s = 0; s < so.length; s++) { var take = Math.min(bc[s], px.length - s * rows * rb); px.set(w.subarray(so[s], so[s] + take), s * rows * rb); }
        return { mime: 'image/png', bytes: KP.png.encode(i0.w, i0.h, spp, px), ghiChu: 'đã chuyển TIFF sang PNG để xem' };
      }
      return null;
    }
    if (id === 'psd') { var p = ctx && ctx.psd; if (p && !p.cut && p.dataStart) { var c = psdCompositeSafe(w, p); if (c) return { mime: 'image/png', bytes: KP.png.encode(c.w, c.h, c.ch, c.px), ghiChu: 'ảnh gộp (không có layer)' }; } if (p && p.thumb) return { mime: 'image/jpeg', bytes: p.thumb, ghiChu: 'ảnh thu nhỏ nhúng' }; return null; }
    if (id === 'dwg') { var o = [], f = KP.formats.dwg; var d = ctx && ctx.dwgPv; if (d) { f.repair(w, ctx, o); if (o.length) return { mime: /\.png$/.test(o[0].name) ? 'image/png' : 'image/bmp', bytes: o[0].bytes, ghiChu: 'ảnh xem trước nhúng trong DWG' }; } return null; }
    if (id === 'skp') { var tp = ctx && ctx.skp && ctx.skp.tp; if (tp) return { mime: 'image/png', bytes: w.subarray(tp.off, tp.end), ghiChu: 'thumbnail nhúng trong SKP' }; return null; }
    if (id === 'rvt') { var o2 = []; KP.formats.ole.repair(w, ctx, o2); var pn = o2.filter(function (x) { return /\.png$/.test(x.name); })[0]; return pn ? { mime: 'image/png', bytes: pn.bytes, ghiChu: 'ảnh xem trước nhúng trong Revit' } : null; }
    if (id === 'docx' || id === 'xlsx' || id === 'pptx') { var th = zipEntry(w, 'docProps/thumbnail.jpeg') || zipEntry(w, 'docProps/thumbnail.png'); if (th) return { mime: th[0] === 0x89 ? 'image/png' : 'image/jpeg', bytes: th, ghiChu: 'ảnh bìa nhúng trong file Office' }; return null; }
  } catch (e) { }
  return null;
};
function psdCompositeSafe(b, r) { try { var o = []; var ctxf = { psd: r }; KP.formats.psd.repair.__comp = true; return KP._psdComposite ? KP._psdComposite(b, r) : null; } catch (e) { return null; } }
/* Văn bản xem trước (cho txt/dxf/xml) */
KP.textPreview = function (b, n) { return U.fromUtf8(b.subarray(0, Math.min(b.length, n || 4000))); };
/* Hex dump */
KP.hexdump = function (b, off, len) {
  off = off || 0; len = Math.min(len || 512, b.length - off); var L = [];
  for (var i = 0; i < len; i += 16) { var hx = [], tx = ''; for (var j = 0; j < 16; j++) { if (i + j < len) { var v = b[off + i + j]; hx.push((v < 16 ? '0' : '') + v.toString(16).toUpperCase()); tx += v >= 32 && v < 127 ? String.fromCharCode(v) : '.'; } else hx.push('  '); } L.push(('00000000' + (off + i).toString(16).toUpperCase()).slice(-8) + '  ' + hx.slice(0, 8).join(' ') + '  ' + hx.slice(8).join(' ') + '  ' + tx); }
  return L.join('\n');
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

/* Độ khó của một ca cứu và MÔ PHỎNG chi phí nếu giao cho AI làm tay. Công cụ này chạy trong trình duyệt, không tốn token nào.
   Giá token: https://platform.claude.com/docs/en/about-claude/pricing (xem 22.12.2026). Số token là GIẢ ĐỊNH (suy luận), không phải số đo cho từng file. */
(function (root) {
'use strict';
var KP = root.KP;
var GIA = { fable: { ten: 'Claude Fable 5', vao: 10, ra: 50 }, opus: { ten: 'Claude Opus 5.6', vao: 4, ra: 20 }, sonnet: { ten: 'Claude Sonnet 5.6', vao: 2, ra: 10 }, haiku: { ten: 'Claude Haiku 5.5', vao: 0.5, ra: 2.5 } }; // USD / 1 triệu token; Haiku lấy giá prompt >100.000 token
var TY_GIA = 26340; // đồng/USD, giá bán Vietcombank 22.12.2026 (doanhnghiepkinhtexanh.vn)
var MUC = [{ tu: 0, ten: 'Vừa phải', tok: 40000 }, { tu: 35, ten: 'Khó', tok: 120000 }, { tu: 55, ten: 'Rất khó', tok: 250000 }, { tu: 75, ten: 'Cực khó', tok: 400000 }];
var LOP = { zip: [10, 'gói nén nhiều lớp'], docx: [15, 'Word: gói nén chứa XML'], xlsx: [15, 'Excel: gói nén chứa XML'], pptx: [15, 'PowerPoint: gói nén chứa XML'], ole: [20, 'định dạng Office đời cũ, có bảng cấp phát riêng'], pdf: [15, 'PDF: nhiều đối tượng trỏ lẫn nhau'], psd: [20, 'Photoshop: nhiều lớp ảnh'], psb: [20, 'Photoshop cỡ lớn'], rvt: [30, 'Revit: định dạng đóng, không công bố'], dwg: [30, 'AutoCAD DWG: định dạng đóng'], skp: [25, 'SketchUp: định dạng đóng'], '3dm': [20, 'Rhino'], raw: [20, 'ảnh RAW của máy cơ'], tif: [15, 'TIFF'], mp4: [20, 'video'], mov: [20, 'video'] };
function doKho(a, them) {
  them = them || {}; var d = 0, ly = [];
  function cong(n, s) { d += n; ly.push(s); }
  if (a.suckhoe === 'khong-cuu') cong(45, 'file gần như không còn cấu trúc'); else if (a.suckhoe === 'hong') cong(30, 'file hỏng, mở không được'); else if (a.suckhoe === 'nhe') cong(10, 'file có lỗi nhẹ');
  var l = LOP[a.loai]; if (l) cong(l[0], l[1]);
  var loi = (a.findings || []).filter(function (f) { return f.nivel === 'loi'; }).length; if (loi > 1) cong(Math.min(15, loi * 5), loi + ' lỗi chồng lên nhau');
  if (them.matByte) cong(20, 'thiết bị có đoạn hỏng, mất hẳn một phần dữ liệu');
  if (them.daXoa) cong(20, 'file đã bị xóa hoặc mất tên, phải dò theo nội dung');
  d = Math.min(100, d);
  var m = MUC[0]; MUC.forEach(function (x) { if (d >= x.tu) m = x; });
  return { diem: d, ten: m.ten, lyDo: ly, tok: m.tok };
}
/* ca: [{kho (kết quả doKho), vao (byte file gốc), ra (byte bản cứu được lớn nhất)}] */
function chiPhi(ca, model, tyGia) {
  var g = GIA[model] || GIA.fable, t = tyGia > 0 ? tyGia : TY_GIA;
  function tien(vao, ra) { var usd = (vao * g.vao + ra * g.ra) / 1e6; return { vao: vao, ra: ra, tong: vao + ra, usd: usd, vnd: Math.round(usd * t) }; }
  var tac = 0, dv = 0, dr = 0;
  ca.forEach(function (c) { tac += c.kho.tok; dv += c.vao; dr += c.ra; });
  return { model: g.ten, tyGia: t, vietMa: tien(Math.round(tac * 0.9), Math.round(tac * 0.1)), docByte: tien(dv, dr) };
}
/* Mức quan trọng ĐOÁN theo loại file (suy luận của công cụ, người dùng mới biết chắc) */
var QT = [{ muc: 'Rất cao', ly: 'file gốc thiết kế hoặc ảnh gốc máy ảnh, làm lại rất tốn công', re: /^(dwg|skp|skb|rvt|rfa|rte|3dm|psd|psb|ai|indd|max|blend|pln|drs|cr2|cr3|nef|nrw|arw|dng|raf|orf|rw2|pef|srw)$/ },
  { muc: 'Cao', ly: 'tài liệu, ảnh hoặc video khó làm lại', re: /^(doc|docx|xls|xlsx|ppt|pptx|pdf|odt|ods|odp|rtf|jpg|jpeg|heic|mp4|mov|avi|dxf|ifc)$/ },
  { muc: 'Vừa', ly: 'thường là bản xuất hoặc file phụ, tạo lại được từ file gốc', re: /./ }];
function quanTrong(ext) { ext = String(ext || '').toLowerCase(); for (var i = 0; i < QT.length; i++) if (QT[i].re.test(ext)) return { bac: QT.length - i, muc: QT[i].muc, ly: QT[i].ly }; return { bac: 2, muc: 'Cao', ly: 'không rõ loại nên xếp mức cao cho chắc' }; }
KP.moPhong = { quanTrong: quanTrong, GIA: GIA, TY_GIA: TY_GIA, doKho: doKho, chiPhi: chiPhi };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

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

/* Giao diện "Recover File vạn năng – Nho Phúc" (kiểu bảng kết quả quét: nhóm loại, lọc, lưới thumbnail, xem trước, hex).
   Mọi thứ chạy trong trình duyệt/app; file không gửi đi đâu. KP.mountUI(el, {app:false}) */
(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
var CSS = /* chặn CSS của trang chứa (vd. trang Kiến thức kiến trúc cũng có lớp .kp, .bar, img...) */
'div.kp{font-style:normal;font-size:inherit;border:0;padding:0;margin:0;white-space:normal}'
+ '.kp .btn{white-space:normal}.kp .bar{height:auto;max-width:none;margin:0}.kp .bar i{display:inline;height:auto;background:none}.kp .nm small{display:inline;margin:0}'
+ '.kp img{width:auto;max-width:100%;aspect-ratio:auto;object-fit:contain;background:none;display:inline-block}.kp table{min-width:0;margin:0}'
+ '.kp h3{text-transform:none;letter-spacing:normal;margin:0 0 4px;font-size:1.1em}.kp section{border:0;margin:0;padding:0}.kp figure{margin:0}'
+ '.kp{--kbg:var(--bg,#eef0ee);--kcard:var(--card,#fff);--kink:var(--ink,#1d2421);--kmut:var(--mut,#5d6762);--kline:var(--line,#d7dcd8);--kacc:var(--acc,#1f5c46);--kacc2:var(--acc2,#e6f0eb);--kwarn:var(--warn,#a9560f);--kwb:var(--warnbg,#fbeedd);--kbad:#b3261e;--kok:var(--ok,#1f7a4c);font:400 14px/1.5 var(--f,system-ui,"Segoe UI",Roboto,Arial,sans-serif);color:var(--kink)}'
+ '.kp .phienban{font-weight:700;font-size:13px;color:var(--kacc);margin:0 0 8px}.kp .goi,.kp .traloi{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.kp .goi{background:var(--kbg);color:var(--kink);border-radius:8px;padding:10px;max-height:40vh;overflow:auto}.kp .traloi{font-size:14px;margin:6px 0}.kp *{box-sizing:border-box}.kp button{font:inherit;cursor:pointer}.kp .btn{border:1px solid var(--kline);background:var(--kcard);color:var(--kink);border-radius:8px;padding:7px 12px;font-weight:600;font-size:13.5px}.kp .btn:hover{border-color:var(--kacc)}.kp .btn.pri{background:var(--kacc);border-color:var(--kacc);color:#fff}.kp .btn.pri:disabled,.kp .btn:disabled{opacity:.45;cursor:default}'
+ '.kp .safe{background:var(--kacc2);border:1px solid var(--kline);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13.5px}.kp .safe b{color:var(--kacc)}'
+ '.kp .drop{border:2px dashed var(--kline);border-radius:12px;background:var(--kcard);padding:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;text-align:center}.kp .drop.on{border-color:var(--kacc);background:var(--kacc2)}.kp .drop p{margin:0;width:100%;color:var(--kmut)}'
+ '.kp .main{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:12px;margin-top:12px;align-items:start}@media(max-width:760px){.kp .main{grid-template-columns:1fr}}'
+ '.kp .side{min-width:220px;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px}.kp .side h4{margin:8px 8px 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--kmut)}.kp .cat{display:flex;justify-content:space-between;align-items:center;white-space:nowrap;gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 10px;border-radius:8px;color:var(--kink)}.kp .cat:hover{background:var(--kacc2)}.kp .cat.on{background:var(--kacc2);font-weight:700;color:var(--kacc)}.kp .cat i{flex:none;line-height:20px;font-style:normal;background:var(--kbg);border-radius:99px;padding:0 8px;font-size:12px;min-width:26px;text-align:center}'
+ '.kp .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px}.kp .bar input[type=search],.kp .bar select{border:1px solid var(--kline);border-radius:8px;padding:6px 8px;font:inherit;background:var(--kcard);color:var(--kink)}.kp .bar input[type=search]{flex:1;min-width:140px}.kp .seg{display:inline-flex;border:1px solid var(--kline);border-radius:8px;overflow:hidden}.kp .seg button{border:0;background:var(--kcard);padding:6px 10px;color:var(--kink)}.kp .seg button.on{background:var(--kacc);color:#fff}'
+ '.kp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}.kp .grid.list{grid-template-columns:1fr;gap:6px}'
+ '.kp .it{position:relative;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px;min-width:0}.kp .it:hover{border-color:var(--kacc)}.kp .it.cur{outline:2px solid var(--kacc)}'
+ '.kp .th{height:110px;border-radius:8px;background:var(--kbg);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}.kp .th img{max-width:100%;max-height:100%;object-fit:contain}.kp .th .ty{font-weight:800;font-size:22px;letter-spacing:.03em;color:var(--kacc);opacity:.85}'
+ '.kp .grid.list .it{flex-direction:row;align-items:center}.kp .grid.list .th{height:44px;width:60px;flex:none}.kp .grid.list .th .ty{font-size:14px}.kp .grid.list .nm{flex:1}'
+ '.kp .nm{font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kp .meta{font-size:12px;color:var(--kmut);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}'
+ '.kp .chk{position:absolute;top:10px;left:10px;width:18px;height:18px;accent-color:var(--kacc);z-index:2}.kp .grid.list .chk{position:static;flex:none}'
+ '.kp .bd{display:inline-block;border-radius:99px;padding:0 8px;font-size:11.5px;font-weight:700;line-height:18px;border:1px solid transparent}.kp .bd.tot{background:#e3f3ea;color:#17613a}.kp .bd.nhe{background:#fff3d6;color:#7a5200}.kp .bd.hong{background:var(--kwb);color:var(--kwarn)}.kp .bd.kc{background:#fbe3e1;color:var(--kbad)}.kp .bd.kq{background:#dde9fb;color:#1b4f9c}.kp .bd.mp{background:#ffe6cc;color:#94490a}.kp .bd.cho{background:var(--kbg);color:var(--kmut)}'
+ '.kp .detail{background:var(--kcard);border:1px solid var(--kline);border-radius:12px;margin-top:12px;padding:14px;display:none}.kp .detail.on{display:block}.kp .detail h3{margin:0 0 4px;font-size:17px;word-break:break-all}.kp .tabs{display:flex;gap:4px;border-bottom:1px solid var(--kline);margin:10px 0}.kp .tabs button{border:0;background:none;padding:7px 12px;border-bottom:2px solid transparent;color:var(--kmut);font-weight:600}.kp .tabs button.on{color:var(--kacc);border-color:var(--kacc)}'
+ '.kp .verdict{border-radius:10px;padding:10px 12px;font-weight:600;margin:8px 0}.kp .verdict.tot{background:#e3f3ea}.kp .verdict.kq{background:#dde9fb}.kp .verdict.mp{background:#ffe6cc}.kp .verdict.nhe{background:#fff3d6}.kp .verdict.hong{background:var(--kwb)}.kp .verdict.kc{background:#fbe3e1}'
+ '.kp .fd{display:grid;gap:6px;margin:8px 0;padding:0;list-style:none}.kp .fd li{display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border-radius:8px;background:var(--kbg)}.kp .fd .ic{flex:none;width:18px;text-align:center;font-weight:800}.kp .fd .loi .ic{color:var(--kbad)}.kp .fd .canh-bao .ic{color:var(--kwarn)}.kp .fd .ok .ic{color:var(--kok)}.kp .fd small{display:block;color:var(--kmut)}'
+ '.kp .pv{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.kp .pv figure{margin:0;background:var(--kbg);border-radius:10px;padding:8px;text-align:center}.kp .pv img,.kp .pv embed{max-width:100%;max-height:360px;border-radius:6px}.kp .pv embed{width:100%;height:360px}.kp .pv figcaption{font-size:12px;color:var(--kmut);margin-top:6px}'
+ '.kp pre{background:#14201b;color:#d6efe3;border-radius:8px;padding:10px;overflow:auto;max-height:340px;font:12px/1.5 ui-monospace,Consolas,monospace;margin:0;white-space:pre}.kp .rep{white-space:pre-wrap;font:12.5px/1.55 ui-monospace,Consolas,monospace;background:var(--kbg);border-radius:8px;padding:10px;max-height:360px;overflow:auto}'
+ '.kp .foot{position:sticky;bottom:0;margin-top:12px;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;box-shadow:0 -4px 14px rgba(0,0,0,.06)}.kp .foot .sp{flex:1}'
+ '.kp .prog{height:6px;border-radius:99px;background:var(--kbg);overflow:hidden;margin-top:8px}.kp .prog i{display:block;height:100%;background:var(--kacc);width:0;transition:width .15s}.kp .note{font-size:12.5px;color:var(--kmut)}.kp .empty{padding:40px 10px;text-align:center;color:var(--kmut)}'
+ '.kp .lockbox{background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:18px;margin-bottom:12px}.kp .lockbox input{border:1px solid var(--kline);border-radius:8px;padding:8px;font:inherit}.kp .secbar{margin-bottom:12px}.kp .app{display:none;margin-bottom:12px}.kp .app.on{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--kcard);border:1px solid var(--kline);border-radius:10px;padding:8px 12px}'
+ '.kp{-webkit-text-size-adjust:100%;text-size-adjust:100%}'
+ '.kp .cuu{margin-bottom:14px;padding:10px;border:2px solid var(--kacc);border-radius:12px}.kp .cuu h4{margin:0 0 8px}.kp .cuu .it{cursor:pointer}.kp .th .dong{font:9px/1.3 ui-monospace,Consolas,monospace;padding:6px;white-space:pre-wrap;word-break:break-all;overflow:hidden;align-self:stretch;width:100%}'
+ '.kp .xem>img,.kp .xem>video{max-width:100%;max-height:60vh;display:block;margin:0 auto;border-radius:6px}.kp .xem>embed{width:100%;height:60vh}.kp .xem>audio{width:100%}.kp .xem .van{white-space:pre-wrap;word-break:break-word}'
+ '.kp .the .khoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kp .the .o{background:var(--kbg);border-radius:10px;padding:10px;text-align:center}.kp .the .o b{display:block;font-size:24px;color:var(--kacc)}.kp .the .o span{font-size:12px;color:var(--kmut)}.kp .the .dong1{border-left:3px solid var(--kacc);padding:4px 10px;margin:8px 0;word-break:break-word}.kp .the .tbl td:first-child{white-space:normal}'
+ '.kp .the .quy{margin-top:10px;border-radius:14px;padding:18px 14px;text-align:center;color:#fff;background:linear-gradient(135deg,#0d2b20,#1f5c46 60%,#8a6a1f);border:1px solid #d9b65a}.kp .the .quy>*{display:block}.kp .the .quy small{letter-spacing:.08em;color:#f1d58a;font-weight:700}.kp .the .quy b{font-size:34px;line-height:1.3;color:#ffe9a8}.kp .the .quy span{font-size:13px;margin-top:2px}.kp .the .quy em{font-size:11.5px;opacity:.75;margin-top:8px}'
+ '.kp .tbl{overflow:auto;max-height:360px}.kp .tbl table{border-collapse:collapse;font-size:12.5px}.kp .tbl td{border:1px solid var(--kline);padding:2px 8px;white-space:nowrap}'
+ '.kp .modal{position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}.kp .modal .khung{background:var(--kcard);border-radius:12px;padding:14px;width:min(900px,100%);max-height:90vh;overflow:auto}.kp .modal .dau{display:flex;gap:8px;align-items:center;margin-bottom:8px}.kp .modal .dau b{flex:1;min-width:0;word-break:break-all}'
+ '.kp .tom{background:var(--kcard);border:2px solid var(--kacc);border-radius:12px;padding:10px 12px;margin:0 0 10px}.kp .tom p{margin:4px 0}.kp .tom .khoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}.kp .tom .o{background:var(--kacc2);border-radius:8px;padding:8px}.kp .tom .o span{display:block;font-size:12px;color:var(--kmut)}.kp .tom .o b{display:block;font-size:17px;color:var(--kacc)}.kp .meta .gt{flex:1 1 100%;white-space:pre-line;font-weight:600;color:var(--kacc)}'
+ '.kp .grid .duong{grid-column:1/-1;width:100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.kp .duong .btn{padding:4px 10px}.kp .it.thu .th{display:flex;align-items:center;justify-content:center}.kp .bia{display:block;width:64px;height:44px;background:#e9b949;border-radius:3px 6px 6px 6px;position:relative}.kp .bia:before{content:"";position:absolute;left:0;top:-8px;width:28px;height:8px;background:#e9b949;border-radius:5px 5px 0 0}'
+ '.kp .m-tot{--m:#1f8a4c}.kp .m-kq{--m:#2a6fd1}.kp .m-mp{--m:#e07b16}.kp .m-kc{--m:#c62f26}.kp .m-can-sua{--m:#7b4bc4}.kp .cat .dot,.kp .giai .dot{display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--m);flex:none}.kp .cat .dot{margin-right:-2px}.kp .cat span:nth-child(2){margin-right:auto}.kp .giai{flex-basis:100%;display:grid;gap:3px;margin:4px 8px;font-size:13px}.kp .giai div{display:flex;gap:8px;align-items:baseline}.kp .it.m-tot,.kp .it.m-kq,.kp .it.m-mp,.kp .it.m-kc{border-top:5px solid var(--m)}.kp .grid.list .it.m-tot,.kp .grid.list .it.m-kq,.kp .grid.list .it.m-mp,.kp .grid.list .it.m-kc{border-top-width:1px;border-left:6px solid var(--m)}'
+ '.kp .detail.noi{position:fixed;top:0;right:0;bottom:0;width:min(640px,100%);margin:0;overflow:auto;overscroll-behavior:contain;z-index:900;border-radius:12px 0 0 12px;box-shadow:-8px 0 30px rgba(0,0,0,.25)}.kp .tien.chay{position:sticky;top:0;z-index:5;background:var(--kcard);border:1px solid var(--kline);border-radius:10px;padding:4px 10px 8px;box-shadow:0 4px 12px rgba(0,0,0,.08)}'
+ '.kp .main{display:block}.kp .side{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-bottom:10px}.kp .side h4{flex-basis:100%;margin:4px 8px 0}.kp .side .cat{width:auto}.kp .side .note{flex-basis:100%;margin:2px 8px}'
+ 'div.kp.laapp .drop{background:transparent;border:2px solid transparent;padding:4px 0}div.kp.laapp .drop.on{border-color:var(--kacc);border-style:dashed}div.kp.laapp .kph{font-size:26px}div.kp.laapp .kpo{background:var(--kcard);box-shadow:0 8px 24px rgba(20,60,45,.14)}div.kp.nha .kpo{padding:22px;min-height:230px}div.kp.nha .kpo>b{font-size:18px;margin-bottom:6px}div.kp.nha .kpo .btn{font-size:15px;padding:10px 16px}div.kp.nha>div>.main,div.kp.nha .foot{display:none}div.kp.nha .drop{margin-top:18px}'
+ 'div.kp .drop>.kph{display:block;width:100%;margin:0 0 8px;font-size:18px}div.kp .drop>.kpc{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;width:100%;margin:0;text-align:left}.kp .kpo{border:1px solid var(--kline);border-radius:10px;padding:12px;min-width:0;overflow-wrap:anywhere}.kp .kpo>b{display:block}.kp .drop .kpo p{display:block;margin:4px 0 8px;font-size:13.5px;width:auto}.kp .kpo .btn{margin:0 8px 8px 0}.kp .kpd{display:flex;gap:8px;align-items:center;margin:4px 0}.kp .kpd .btn{margin:0;flex:none}.kp .kpd span{min-width:0}@media(max-width:760px){.kp .bar,.kp .foot,.kp .app.on,.kp .drop{display:block}.kp .bar>*,.kp .foot>*,.kp .app.on>*,.kp .drop>*{display:inline-block;vertical-align:middle;margin:0 8px 8px 0;max-width:100%;box-sizing:border-box}.kp .bar>.seg{display:inline-flex}.kp .bar input[type=search]{display:block;width:100%;margin-right:0}.kp .secbar .note,.kp .foot .note,.kp .drop p{display:block;width:100%;margin-right:0}.kp .foot .sp{display:none}.kp .foot{position:static}.kp .drop{text-align:center}.kp .drop p{margin:6px 0 0}.kp .grid.list .it{flex-wrap:wrap}.kp .grid.list .nm{flex:1 1 calc(100% - 110px);min-width:0;white-space:normal;word-break:break-all}.kp .grid.list .meta{flex:1 1 100%}.kp .grid.list .th{width:48px}}';
function h(tag, at, ch) { var e = document.createElement(tag); if (at) for (var k in at) { if (k === 'text') e.textContent = at[k]; else if (k === 'html') e.innerHTML = at[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), at[k]); else if (at[k] !== false && at[k] !== null && at[k] !== undefined) e.setAttribute(k, at[k] === true ? '' : at[k]); } (ch || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
var LABEL = { tot: 'Tốt', nhe: 'Lưu ý', hong: 'Hỏng', 'khong-cuu': 'Khó cứu', cho: 'Đang chờ' };
var CLS = { tot: 'tot', nhe: 'nhe', hong: 'hong', 'khong-cuu': 'kc', cho: 'cho' };
function nhanBac(it) { return it.status === 'loi' ? 'Lỗi đọc' : it.a && it.score !== undefined ? KP.bac(it.score).ten : it.a ? 'Chưa tính' : LABEL.cho; }
function lop(it) { return it.status === 'loi' ? 'kc' : it.a && it.score !== undefined ? KP.bac(it.score).id : 'cho'; }
function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
function readFile(f) { return f.arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
function ty(it) { var e = (it.a && it.a.loai && it.a.loai !== 'unknown' && it.a.loai !== 'zero') ? (KP.types[it.a.loai].ext.indexOf(U.extOf(it.name)) >= 0 ? U.extOf(it.name) : KP.types[it.a.loai].ext[0] || it.a.loai) : (U.extOf(it.name) || '?'); return e.toUpperCase().slice(0, 5); }

/* Ổ/USB/thẻ có đoạn hỏng: đọc cả file sẽ lỗi. Đọc từng đoạn, đoạn lỗi chia nhỏ dần rồi lấp 0, giữ phần còn đọc được. Chỉ đọc.
   Trả về {b, mat (số byte mất)}; không đọc được byte nào thì báo lỗi như thường. */
KP.docTungDoan = function (f) {
  var out = new Uint8Array(f.size), mat = 0, loiLien = 0, q = [];
  for (var o = 0; o < f.size; o += 1048576) q.push([o, Math.min(f.size, o + 1048576)]);
  function mot() {
    var d = q.shift(); if (!d) return mat >= f.size ? Promise.reject(new Error('không đọc được byte nào')) : Promise.resolve({ b: out, mat: mat });
    return f.slice(d[0], d[1]).arrayBuffer().then(function (x) { out.set(new Uint8Array(x), d[0]); loiLien = 0; }, function () {
      var n = d[1] - d[0];
      if (n > 4096 && loiLien < 24) { loiLien++; var k = Math.max(4096, Math.ceil(n / 16 / 4096) * 4096), c = []; for (var p = d[0]; p < d[1]; p += k) c.push([p, Math.min(d[1], p + k)]); q = c.concat(q); }
      else mat += n; // lỗi liên tiếp quá nhiều: thôi chia nhỏ, tránh ép ổ hỏng đọc lại mãi
    }).then(mot);
  }
  return mot();
};
KP.mountUI = function (el, opts) {
  opts = opts || {};
  var st = { items: [], cat: 'all', health: 'all', q: '', sort: 'cuu', view: 'grid', thumb: true, cur: null, tab: 'chan-doan', busy: false, stop: false, nid: 1, sel: {}, tong: 0, xong: 0, repaired: 0 };
  try { var sv = JSON.parse(localStorage.getItem('kp-ui') || '{}'); if (sv.thumb === false) st.thumb = false; if (sv.view) st.view = sv.view; if (sv.chu === true) st.chu = true; } catch (e) { }
  function save() { try { localStorage.setItem('kp-ui', JSON.stringify({ thumb: st.thumb, view: st.view, chu: !!st.chu })); } catch (e) { } }
  if (!document.getElementById('kp-css')) { var s = document.createElement('style'); s.id = 'kp-css'; s.textContent = CSS; document.head.appendChild(s); }
  el.innerHTML = ''; var root = h('div', { 'class': 'kp' }); el.appendChild(root);
  // trên trang web không có thanh tiêu đề riêng nên ghi tên, bản và giờ cập nhật ngay đầu công cụ (app đã có ở tiêu đề)
  if (!(opts && opts.app)) root.appendChild(h('div', { 'class': 'phienban', text: KP.TEN + ' · bản ' + KP.VERSION + ' · cập nhật ' + KP.CAPNHAT }));

  // ---- khung ----
  var appBar = h('div', { 'class': 'app' });
  var safe = h('div', { 'class': 'safe', html: '<b>An toàn:</b> file chạy ngay trên máy bạn, không tải lên mạng. Công cụ <b>chỉ đọc</b> file gốc; lưu ra là <b>file mới</b> đúng tên, đúng đuôi trong thư mục khôi phục riêng, không đè lên file gốc.' });
  var inFile = h('input', { type: 'file', multiple: true, style: 'display:none' }), inDir = h('input', { type: 'file', webkitdirectory: true, multiple: true, style: 'display:none' }), inImg = h('input', { type: 'file', style: 'display:none' });
  // "Bạn bị gì?": ba tình huống, mỗi ô chỉ có đúng nút của tình huống đó
  var quet = h('div', { 'class': 'kpq' }, [h('p', { 'class': 'note', html: 'Trang web <b>không đọc được ổ đĩa thật</b>. Hãy mở <b>app Windows</b> (KhoiPhucFile-Windows.zip), ô này sẽ có nút quét ổ. Máy không chạy được app: tạo file ảnh ổ rồi dùng ô 3.' })]);
  function oChon(tieuDe, moTa, noiDung) { return h('div', { 'class': 'kpo' }, [h('b', { text: tieuDe }), h('p', { text: moTa })].concat(noiDung)); }
  var drop = h('div', { 'class': 'drop' }, [
    h('h3', { 'class': 'kph', text: 'Bạn bị gì?' }),
    h('div', { 'class': 'kpc' }, [
      oChon('1. File vẫn còn, nhưng mở bị lỗi', 'Chọn file hoặc cả thư mục, hoặc kéo thả vào khung này.', [h('button', { 'class': 'btn pri', text: 'Chọn file…', onclick: function () { inFile.click(); } }), h('button', { 'class': 'btn pri', text: 'Chọn cả thư mục…', onclick: function () { inDir.click(); } })]),
      oChon('2. Lỡ xóa file, hoặc lỡ format ổ / thẻ nhớ', 'Ngừng chép thêm vào ổ hoặc thẻ đó ngay. Không chọn thư mục: file đã xóa không còn nằm trong đó.', [quet]),
      oChon('3. Đã có file ảnh ổ (.img .dd .bin)', 'Ảnh ổ tạo bằng Win32 Disk Imager, ddrescue hoặc DiskGenius (hợp khi ổ đang hỏng).', [h('button', { 'class': 'btn', text: 'Nạp ảnh ổ…', onclick: function () { inImg.click(); } })])]),
    inFile, inDir, inImg]);
  var side = h('div', { 'class': 'side' }), bar = h('div', { 'class': 'bar' }), grid = h('div', { 'class': 'grid' }), progWrap = h('div', { 'class': 'prog', style: 'display:none' }, [h('i')]), status = h('div', { 'class': 'note' });
  var cuuEl = h('div', { 'class': 'cuu', style: 'display:none' }), cuaSo = h('div');
  var tien = h('div', { 'class': 'tien' }, [progWrap, status]), detail = h('div', { 'class': 'detail noi' }), foot = h('div', { 'class': 'foot' });
  var tomEl = h('div', { 'class': 'tom', style: 'display:none' });
  var warnEl = h('div', { 'class': 'verdict kc', style: 'display:none' }), diskEl = h('div', { 'class': 'verdict nhe', style: 'display:none' }), main = h('div', { 'class': 'main' }, [side, h('div', null, [tomEl, bar, tien, warnEl, diskEl, cuuEl, grid, detail])]);
  var SEC = KP.secure, bodyEl = h('div'), lockEl = h('div', { 'class': 'lockbox', style: 'display:none' }), secBar = h('div', { 'class': 'bar secbar' }), histEl = h('div', { 'class': 'detail' }), idleT = null;
  [appBar, safe, drop, main, foot].forEach(function (x) { bodyEl.appendChild(x); }); root.appendChild(secBar); root.appendChild(lockEl); root.appendChild(histEl); root.appendChild(bodyEl); bodyEl.appendChild(cuaSo);

  // ---- khóa bảo mật + lịch sử (cục bộ, mã hóa) ----
  function fmtT(t) { return new Date(t).toLocaleString('vi-VN'); }
  function secRender() {
    secBar.innerHTML = ''; var locked = SEC.ok() && SEC.hasPin() && !SEC.unlocked();
    bodyEl.style.display = locked ? 'none' : ''; secBar.style.display = locked ? 'none' : ''; lockEl.style.display = locked ? 'block' : 'none'; if (locked) { histEl.className = 'detail'; showLock('mo'); return; }
    if (!SEC.ok()) { secBar.appendChild(h('span', { 'class': 'note', text: 'Trình duyệt này không cho lưu cục bộ (hoặc đang mở file trực tiếp) nên chưa dùng được khóa và lịch sử.' })); return; }
    if (!SEC.hasPin()) { secBar.appendChild(h('span', { html: '<b>Khóa bảo mật:</b> chưa đặt. Đặt mã (≥ 6 ký tự) để khóa công cụ và bật lịch sử ' + SEC.MAX + ' lần gần nhất (lưu mã hóa trên máy này).' })); secBar.appendChild(h('button', { 'class': 'btn pri', text: 'Đặt mã khóa', onclick: function () { showLock('dat'); lockEl.style.display = 'block'; } })); return; }
    secBar.appendChild(h('span', { html: '<b>Đã mở khóa</b> · lịch sử ' + SEC.count() + '/' + SEC.MAX + ' lần (' + Math.ceil(SEC.size() / 1024) + ' KB, mã hóa)' }));
    secBar.appendChild(h('button', { 'class': 'btn', text: 'Lịch sử', onclick: showHist })); secBar.appendChild(h('button', { 'class': 'btn', text: 'Đổi mã', onclick: function () { showLock('doi'); lockEl.style.display = 'block'; } })); secBar.appendChild(h('button', { 'class': 'btn pri', text: 'Khóa ngay', onclick: lockNow }));
  }
  function showLock(mode) {
    lockEl.innerHTML = ''; var msg = h('div', { 'class': 'note', style: 'min-height:18px' }), a = h('input', { type: 'password', placeholder: mode === 'doi' ? 'Mã hiện tại' : mode === 'dat' ? 'Mã mới (≥ 6 ký tự)' : 'Nhập mã khóa', autocomplete: 'off' }), b = h('input', { type: 'password', placeholder: mode === 'doi' ? 'Mã mới (≥ 6 ký tự)' : 'Nhập lại mã', autocomplete: 'off', style: mode === 'mo' ? 'display:none' : '' });
    function fail(e) { msg.textContent = (e && e.message) || String(e); }
    function go() {
      if (mode === 'mo') SEC.unlock(a.value).then(function () { a.value = ''; secRender(); armIdle(); }, fail);
      else if (mode === 'dat') { if (a.value !== b.value) return fail('Hai lần nhập chưa giống nhau'); SEC.setPin(a.value).then(function () { secRender(); armIdle(); }, fail); }
      else SEC.changePin(a.value, b.value).then(function () { lockEl.style.display = 'none'; secRender(); }, fail);
    }
    [a, b].forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); });
    lockEl.appendChild(h('h3', { text: mode === 'mo' ? 'Công cụ đang khóa' : mode === 'dat' ? 'Đặt mã khóa' : 'Đổi mã khóa' }));
    lockEl.appendChild(h('p', { 'class': 'note', text: mode === 'mo' ? 'Nhập mã để xem công cụ và lịch sử đã lưu. Không có mã thì không xem được lịch sử.' : 'Mã không lưu ở đâu cả; quên mã thì chỉ còn cách xóa khóa và lịch sử.' }));
    lockEl.appendChild(h('div', { style: 'display:grid;gap:8px;max-width:320px' }, [a, b, h('button', { 'class': 'btn pri', text: mode === 'mo' ? 'Mở khóa' : 'Lưu', onclick: go }), msg]));
    if (mode === 'mo') { var armed = false; lockEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:12px', text: 'Quên mã (xóa khóa + toàn bộ lịch sử)', onclick: function () { if (!armed) { armed = true; this.textContent = 'Bấm lần nữa để xác nhận xóa'; return; } SEC.reset(); secRender(); } })); }
    else lockEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:12px', text: 'Hủy', onclick: function () { lockEl.style.display = 'none'; secRender(); } }));
    setTimeout(function () { a.focus(); }, 0);
  }
  function lockNow() { SEC.lock(); histEl.className = 'detail'; histEl.innerHTML = ''; st.items = []; st.sel = {}; st.cur = null; st.histId = null; st.xong = 0; st.repaired = 0; bytesCache = { id: -1 }; clearTimeout(idleT); render(); secRender(); }
  function armIdle() { clearTimeout(idleT); if (SEC.unlocked()) idleT = setTimeout(lockNow, 10 * 60 * 1000); }
  ['pointerdown', 'keydown'].forEach(function (ev) { root.addEventListener(ev, armIdle, true); });
  function autoSave() {
    if (!SEC.unlocked() || !st.items.length) return; var c = { tot: 0, nhe: 0, hong: 0, kc: 0 };
    st.items.forEach(function (i) { if (i.a) c[i.a.suckhoe === 'khong-cuu' ? 'kc' : i.a.suckhoe]++; });
    var e = { id: st.histId, ts: Date.now(), n: st.items.length, c: c, kp: 0, ver: KP.VERSION, rows: st.items.slice(0, 1500).map(function (i) { return { n: i.name, z: i.size, l: i.a ? i.a.nhan : '?', s: i.a ? i.a.suckhoe : '?', sc: i.score, r: (i.rep || []).map(function (o) { return o.name; }) }; }), md: summaryMd().slice(0, 150000) };
    if (st.histId) { SEC.get(st.histId).then(function (old) { if (old) e.kp = old.kp || 0; return SEC.add(e, true); }).then(secRender, function () { }); } else SEC.add(e).then(function (id) { st.histId = id; secRender(); }, function () { });
  }
  function markRec(l) { if (!SEC.unlocked() || !st.histId || !l.length) return; SEC.update(st.histId, function (e) { e.kp = (e.kp || 0) + l.length; e.kpTen = (e.kpTen || []).concat(l.map(function (i) { return i.name; })).slice(-300); }).then(secRender, function () { }); }
  function showHist() {
    histEl.className = 'detail on'; histEl.innerHTML = ''; histEl.appendChild(h('div', { style: 'display:flex;justify-content:space-between;gap:8px' }, [h('h3', { text: 'Lịch sử quét/khôi phục (tối đa ' + SEC.MAX + ' lần gần nhất)' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { histEl.className = 'detail'; } })]));
    histEl.appendChild(h('p', { 'class': 'note', text: 'Chỉ lưu tên file, chẩn đoán và báo cáo (mã hóa, trên máy này). KHÔNG lưu nội dung file của bạn và không đưa lên mạng. Lần thứ ' + (SEC.MAX + 1) + ' sẽ tự xóa lần cũ nhất; quá tải thì bấm Xóa.' }));
    SEC.list().then(function (rows) {
      if (!rows.length) histEl.appendChild(h('p', { text: 'Chưa có lần nào. Quét xong một lô file là tự lưu.' }));
      rows.forEach(function (e) {
        var rep = h('div', { 'class': 'rep', style: 'display:none', text: e.md || '' });
        histEl.appendChild(h('div', { 'class': 'it', style: 'cursor:default;margin-bottom:8px' }, [h('div', { 'class': 'nm', text: fmtT(e.ts) + ' · ' + e.n + ' file' }), h('div', { 'class': 'meta', text: e.c.tot + ' tốt · ' + e.c.nhe + ' lưu ý · ' + e.c.hong + ' hỏng · ' + e.c.kc + ' khó cứu · đã lưu khôi phục ' + (e.kp || 0) + ' file' }),
          h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [h('button', { 'class': 'btn', text: 'Xem báo cáo', onclick: function () { rep.style.display = rep.style.display === 'none' ? 'block' : 'none'; } }), h('button', { 'class': 'btn', text: 'Tải báo cáo (.md)', onclick: function () { download('lich-su-' + e.ts + '.md', U.utf8(e.md || '')); } }), h('button', { 'class': 'btn', text: 'Xóa lần này', onclick: function () { SEC.remove(e.id); secRender(); showHist(); } })]), rep]));
      });
      if (rows.length) histEl.appendChild(h('button', { 'class': 'btn', text: 'Xóa toàn bộ lịch sử', onclick: function () { SEC.clearHistory(); secRender(); showHist(); } }));
    });
  }

  // ---- nhận file ----
  function addFiles(list) {
    var arr = Array.prototype.slice.call(list).filter(function (f) { return f && f.name && !/^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(f.name); });
    arr.forEach(function (f) { st.items.push({ id: st.nid++, name: f.webkitRelativePath || f.name, size: f.size, read: function () { return readFile(f); }, file: f, status: 'cho', cat: 'khac', mtime: f.lastModified || 0 }); });
    st.tong = st.items.length; render(); run();
  }
  inFile.onchange = function () { addFiles(inFile.files); inFile.value = ''; };
  inDir.onchange = function () { addFiles(inDir.files); inDir.value = ''; };
  inImg.onchange = function () { if (inImg.files[0]) diskFirst(inImg.files[0]); inImg.value = ''; };
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('on'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('on'); }); });
  drop.addEventListener('drop', function (e) {
    var its = e.dataTransfer.items, files = [], pend = 0;
    function walk(en, path) { if (en.isFile) { pend++; en.file(function (f) { try { Object.defineProperty(f, 'webkitRelativePath', { value: path + f.name }); } catch (x) { } files.push(f); if (--pend === 0) addFiles(files); }); } else if (en.isDirectory) { var rd = en.createReader(); (function more() { pend++; rd.readEntries(function (es) { if (es.length) { es.forEach(function (x) { walk(x, path + en.name + '/'); }); more(); } if (--pend === 0 && files.length) addFiles(files); }); })(); } }
    if (its && its.length && its[0].webkitGetAsEntry) { for (var i = 0; i < its.length; i++) { var en = its[i].webkitGetAsEntry(); if (en) walk(en, ''); } if (!pend && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); } else addFiles(e.dataTransfer.files);
  });

  // ---- cắt tìm file trong ảnh ổ ----
  function diskFirst(f) {
    st.busy = true; st.stop = false; var rd = KP.disk.fileReader(f);
    diskEl.style.display = 'block'; nha(); diskEl.textContent = 'Đang đọc bảng phân vùng và hệ tệp của ' + f.name + '…';
    KP.disk.survey(rd, f.size, { stop: function () { return st.stop; }, onProg: function (p, m) { showProg(p, m); } }).then(function (rep) {
      var L = ['<b>Phân tích ổ/ảnh ổ (chỉ đọc)</b>', '<ul style="margin:6px 0 0 18px">'].concat(rep.ghi.map(function (x) { return '<li>' + esc(x) + '</li>'; }));
      if (rep.dem) L.push('<li><b>' + rep.dem.tong + ' file còn thấy được tên</b> (' + rep.dem.daXoa + ' đã xóa, ' + rep.dem.conGhi + ' còn trong bảng cũ/đã bị format). Tên đầy đủ có thể mất nếu chỉ còn mục tên ngắn.</li>');
      L.push('<li>Sau đó công cụ cắt tìm theo nội dung để lấy thêm file không còn tên (tên sẽ là tim-duoc-xxxxx).</li></ul><p class="note">Format nhanh chỉ xóa danh sách file, dữ liệu thường còn nếu CHƯA ghi gì mới lên ổ. Đã ghi nhiều vào ổ thì khả năng cứu giảm.</p>');
      diskEl.innerHTML = L.join('');
      rep.ents.slice(0, 20000).forEach(function (e) { st.items.push({ id: st.nid++, ghiDe: /ghi đè|bị file mới chiếm/.test(e.ghiChu || '') ? e.ghiChu : '', name: (e.inuse ? '' : '[đã xóa] ') + (e.ghiChu ? '[' + e.ghiChu + '] ' : '') + e.path, size: e.size, mtime: e.mtime || 0, status: 'cho', cat: 'khac', carved: true, dis: true, conTrenThe: !!e.inuse, vung: e.kind === 'fat' ? [e.off, e.off + e.size] : null, read: function () { return KP.disk.extract(rd, e); } }); });
      st.tong = st.items.length; st.sauPhanTich = function () { carveImage(f); }; render(); run();
    }, function (err) { diskEl.textContent = 'Không phân tích được hệ tệp (' + err + '); chuyển sang cắt tìm theo nội dung.'; carveImage(f); });
  }
  function carveImage(f) {
    st.busy = true; st.stop = false; var CH = 128 * 1048576, OV = 24 * 1048576, off = 0, found = 0, seen = {}, covered = 0, gioQuet = 0;
    var EXT = { jpg: 'jpg', png: 'png', pdf: 'pdf', zip: 'zip', gif: 'gif', psd: 'psd', ole: 'ole', skp: 'skp', dwg: 'dwg', bmp: 'bmp', webp: 'webp', raf: 'raf', orf: 'orf', rw2: 'rw2', cr3: 'cr3', heic: 'heic', mp4: 'mp4', mov: 'mov' };
    showProg(0, 'Đang cắt tìm file trong ảnh ổ ' + f.name + '… (xong đoạn đầu sẽ hiện thời gian còn lại)');
    function addItem(r, go) {
      seen[go] = 1; if (r.length < 512) return; if (go < covered) return; if (!r.uocLuong) covered = Math.max(covered, go + r.length); found++;
      var nm = (r.tenMay || 'tim-duoc-' + ('00000' + found).slice(-5)) + '@' + go.toString(16) + '.' + (r.duoi || (r.loai === 'raw' ? (r.cr2 ? 'cr2' : 'tif') : (EXT[r.loai] || 'bin'))), L = Math.min(r.length, 2e9);
      if (r.xem) { var x0 = go - r.offset + r.xem.off, x1 = x0 + r.xem.len; found++; st.items.push({ id: st.nid++, viTri: x0, name: r.xem.ten + '@' + x0.toString(16) + '.jpg', size: r.xem.len, status: 'cho', cat: 'khac', carved: true, read: function () { return f.slice(x0, x1).arrayBuffer().then(function (x) { return new Uint8Array(x); }); } }); } // ảnh JPEG nhúng: xem được ngay, kể cả khi RAW hỏng
      st.items.push({ id: st.nid++, viTri: go, name: nm, size: L, status: 'cho', cat: 'khac', carved: true, read: function () { return f.slice(go, go + L).arrayBuffer().then(function (x) { return new Uint8Array(x); }); } });
      if (r.ghep && r.loai === 'jpg') { var g0 = go - r.offset + r.ghep.off, g1 = go - r.offset + r.ghep.end; st.items.push({ id: st.nid++, viTri: go, name: nm.replace(/\.jpg$/, '') + '.ghep-doan.jpg', size: L + g1 - g0, status: 'cho', cat: 'khac', carved: true, read: function () { return Promise.all([f.slice(go, go + L).arrayBuffer(), f.slice(g0, g1).arrayBuffer()]).then(function (x) { var o = new Uint8Array(x[0].byteLength + x[1].byteLength); o.set(new Uint8Array(x[0]), 0); o.set(new Uint8Array(x[1]), x[0].byteLength); return o; }); } }); }
    }
    (function step() {
      if (st.dangLuu) return setTimeout(step, 300);
      if (st.stop || off >= f.size) { st.busy = false; showProg(null); status.textContent = (st.stop ? 'Đã dừng. ' : 'Xong. ') + 'Tìm thấy ' + found + ' file trong ảnh ổ (mục "Tìm thấy theo chữ ký").'; render(); run(); return; }
      var t0 = Date.now();
      f.slice(off, Math.min(f.size, off + CH + OV)).arrayBuffer().then(function (ab) {
        var b = new Uint8Array(ab), res = KP.carve(b, { minKB: 1, max: 20000 }), more = off + CH + OV < f.size, p = Promise.resolve();
        res.forEach(function (r) {
          var go = off + r.offset; if (seen[go]) return; if (r.offset >= CH && off + CH < f.size) return;
          p = p.then(function () { // file chạm mép cửa sổ đọc: đọc lại từ đầu file với cửa sổ lớn hơn để biết độ dài thật
            if (more && r.cut && r.offset + r.length >= b.length - 8) return f.slice(go, Math.min(f.size, go + 192 * 1048576)).arrayBuffer().then(function (x2) { var r2 = KP.carve(new Uint8Array(x2), { minKB: 1, max: 4 }).filter(function (q) { return q.offset === 0; })[0]; if (r2) r = r2; });
          }).then(function () { addItem(r, go); });
        });
        if (KP.ghepManh) p = p.then(function () { // ghép file phân mảnh (chỉ nhận khi tổng kiểm đúng), chạy từng phần 50 ms
          var v = KP.ghepManh.taoViec(b);
          status.textContent = 'Đang thử ghép file bị phân mảnh…';
          return new Promise(function (xong) { (function lat() { if (st.stop || v.buoc(50)) return xong(); setTimeout(lat, 0); })(); }).then(function () {
            v.ketQua.forEach(function (r) {
              if (r.offset >= CH && off + CH < f.size) return; // cửa sổ sau sẽ lo
              var manh = r.ghepManh.map(function (m) { return [off + m[0], off + m[0] + m[1]]; }), x = KP.carveExtract(b, r); found++;
              st.items.push({ id: st.nid++, name: 'ghep-manh-' + ('00000' + found).slice(-5) + '@' + (off + r.offset).toString(16) + '.' + x.name.split('.').pop(), size: r.length, status: 'cho', cat: 'khac', carved: true, read: function () { return Promise.all(manh.map(function (m) { return f.slice(m[0], m[1]).arrayBuffer(); })).then(function (a) { return U.concat(a.map(function (y) { return new Uint8Array(y); })); }); } });
            });
          });
        });
        return p;
      }).then(function () {
        off += CH; gioQuet += Date.now() - t0; showProg(Math.min(1, off / f.size), 'Đã quét ' + U.fmtSize(Math.min(off, f.size)) + ' / ' + U.fmtSize(f.size) + ' – tìm thấy ' + found + ' file' + (off < f.size ? ' · ' + conLai(gioQuet / off * (f.size - off)) + ' (' + U.fmtSize(off / Math.max(1, gioQuet) * 1000) + '/giây), sau đó còn bước phân tích file' : '')); st.tong = st.items.length; setTimeout(step, 0);
      }).catch(function (e) { st.busy = false; showProg(null); render(); run(); status.textContent = 'Cắt tìm dừng ở ' + U.fmtSize(off) + ' vì không đọc được (' + (e && e.message || e) + '). Tìm thấy ' + found + ' file trước đó.'; });
    })();
  }
  function showProg(p, msg) { tien.classList.toggle('chay', p !== null); if (p === null) { progWrap.style.display = 'none'; return; } progWrap.style.display = 'block'; progWrap.firstChild.style.width = Math.round(p * 100) + '%'; if (msg) status.textContent = msg; }

  /* Sau khi phân tích xong: file hỏng có bản dự phòng nguyên vẹn trong lô (.bak, .sv$, .skb, Revit .0001…) thì đính kèm làm bản khôi phục */
  /* File đã xóa có tên nhưng đầu file không còn: cùng tấm ảnh đó có thể đã được cắt tìm ra ở chỗ khác (tim-duoc-…).
     Chỉ nhận khi giờ chụp lệch <= 2 giây, cỡ lệch <= 64 KB và CHỈ MỘT file khớp. */
  function ghepTheoGioChup() {
    var tim = st.items.filter(function (x) { return /^tim-duoc-/.test(x.name) && x.a && x.a.suckhoe === 'tot' && x.mtime && !x.daNhan; });
    st.items.forEach(function (it) {
      if (!it.dis || it.nguon || !it.mtime || !it.a || (it.rep || []).length || !(khongLuu(it) || it.a.suckhoe === 'hong')) return;
      var duoi = U.extOf(it.name), ung = tim.filter(function (x) { return !x.daNhan && U.extOf(x.name) === duoi && Math.abs(x.mtime - it.mtime) <= 2000 && Math.abs(x.size - it.size) <= 65536; });
      if (ung.length !== 1) return;
      var src = ung[0]; src.daNhan = it.nguon = src; it.khongMo = false; it.read = src.read; it.url = src.url; it.pv = src.pv; it.score = 85;
      it.a = Object.assign({}, src.a, { name: it.a.name, suckhoe: 'nhe', findings: [{ nivel: 'canh-bao', ma: 'tim-lai', tieuDe: 'Đã tìm lại được ảnh này ở chỗ khác trên thẻ: ' + src.name, chiTiet: 'Khớp giờ chụp và cỡ file. Hãy mở xem đúng tấm chưa.' }].concat(src.a.findings) });
    });
  }
  function ghepDuPhong() {
    ghepTheoGioChup();
    var list = st.items.map(function (x) { return { name: x.name.replace(/^\[đã xóa\] /, ''), loai: x.a && x.a.loai, suckhoe: x.a && x.a.suckhoe, mtime: x.mtime, size: x.size }; });
    var map = KP.ghepBanDuPhong(list), q = Promise.resolve();
    st.items.forEach(function (it) {
      if (it.daSoByte || !it.a || it.a.suckhoe === 'tot' || it.size > 400 * 1048576) return; it.daSoByte = true;
      var ung = st.items.filter(function (x) { return x !== it && x.a && x.a.suckhoe === 'tot' && x.a.loai === it.a.loai && x.size >= it.size && x.size <= 400 * 1048576; }).sort(function (x, y) { return (x.a.ctx.meta.saiDuoi ? 1 : 0) - (y.a.ctx.meta.saiDuoi ? 1 : 0); }).slice(0, 4);
      ung.forEach(function (src) {
        q = q.then(function () {
          if (it.coBanGoc) return;
          return Promise.all([it.read(), src.read()]).then(function (hai) {
            if (!KP.cungNoiDung(hai[0], hai[1])) return;
            var ten = U.baseOf(src.name.replace(/^\[đã xóa\] /, '')); if (src.a.ctx.meta.saiDuoi) ten = U.stem(ten) + '.' + KP.duoiDung(src.a.ctx.det, U.extOf(ten));
            it.coBanGoc = src.name;
            (it.rep = it.rep || []).unshift({ name: ten, bytes: hai[1], tin: 100, mota: 'BẢN NGUYÊN VẸN có sẵn trong cùng lô: ' + src.name + ' (mọi byte còn lại của file hỏng đều trùng)' });
            (it.actions = it.actions || []).push('Tìm thấy bản nguyên vẹn của chính file này: ' + src.name + '.');
          }, function () { });
        });
      });
    });
    Object.keys(map).forEach(function (k) {
      var it = st.items[+k]; if (it.daGhep) return; it.daGhep = true;
      map[k].slice(0, 2).forEach(function (m) {
        var src = st.items[m.i]; if (src.size > 400 * 1048576) return;
        q = q.then(function () { return src.read().then(function (b) {
          var ten = U.baseOf(it.name.replace(/^\[đã xóa\] /, '')), ngay = src.mtime ? ', sửa lần cuối ' + new Date(src.mtime).toLocaleString('vi-VN') : '';
          (it.rep = it.rep || []).push({ name: ten, bytes: b, tin: m.tin, mota: 'BẢN DỰ PHÒNG còn nguyên: ' + src.name + ' (' + m.lyDo + ngay + '). Có thể cũ hơn file hỏng, hãy mở kiểm tra.' });
          (it.actions = it.actions || []).push('Tìm thấy bản dự phòng nguyên vẹn: ' + src.name + ' (' + m.lyDo + ').');
        }, function () { }); });
      });
    });
    return q;
  }

  var GIU = KP.GIU === undefined ? 300 * 1048576 : KP.GIU, dangGiu = 0;
  /* Chỉ giữ lại phần nhỏ sau khi phân tích: a.ctx giữ NGUYÊN nội dung file, quét thẻ vài GB là hết bộ nhớ và mọi file sau đó đều "Lỗi đọc". */
  function gonBoNho(it, b) {
    var c = it.a.ctx; it.a.ctx = { meta: c.meta, det: c.det };
    (it.rep || []).forEach(function (o) { if (o.bytes.byteLength * 2 < o.bytes.buffer.byteLength) o.bytes = U.copy(o.bytes); });
    if (!it.mtime) it.mtime = ngayTrongFile(b);
    var co = (it.rep || []).reduce(function (t, o) { return t + o.bytes.length; }, it.pv && it.pv.bytes ? it.pv.bytes.length : 0);
    if (it.file || !it.read || dangGiu + co <= GIU) { dangGiu += co; return; }
    // đã giữ đủ nhiều: chỉ nhớ tên + cỡ, khi xem hoặc lưu thì đọc lại từ thẻ
    (it.rep || []).forEach(function (o) { o.bytes = { length: o.bytes.length, nhe: true }; });
    if (it.pv) it.pv.bytes = null; // ảnh thu nhỏ (it.url) giữ lại
  }
  function ngayTrongFile(b) { var m = /((?:19|20)\d\d):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(U.latin1(b.subarray(0, 65536))); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0; }
  function canDocLai(it) { return (it.rep || []).some(function (o) { return o.bytes.nhe; }); }
  function dungLai(it) { // trả về danh sách bản khôi phục có đủ nội dung (không giữ lại trong bộ nhớ)
    if (!canDocLai(it)) return Promise.resolve(it.rep || []);
    return it.read().then(function (b) { var a = KP.analyze(b, it.name.replace(/^.*[\\\/]/, ''), { boQuaHash: true }), moi = KP.repair(b, it.name, a);
      return it.rep.map(function (o) { if (!o.bytes.nhe) return o; var m = moi.filter(function (x) { return x.name === o.name; })[0]; return { name: o.name, bytes: m ? m.bytes : b, mota: o.mota, tin: o.tin }; }); });
  }
  /* Đọc ổ/thẻ lỗi: thử lại một lần; lỗi 4 file liền thì DỪNG (không đánh dấu hỏng cả trăm file), cho bấm đọc tiếp */
  var loiLien = 0;
  function loiO(it, e, next) {
    var ly = String(e && e.message || e);
    if (!it.thuLai) { it.thuLai = 1; it.status = 'cho'; return setTimeout(next, 500); }
    it.status = 'loi'; it.err = 'Không đọc được từ thẻ/ổ: ' + ly; st.xong++;
    if (++loiLien < 4) return setTimeout(next, 0);
    loiLien = 0; running = false; st.busy = false; showProg(null); render(); status.textContent = 'Đã tạm dừng ở ' + st.xong + '/' + st.items.length + ' file.';
    var o = h('div', { 'class': 'verdict kc' }, [h('b', { text: 'Đã tạm dừng: 4 file liền không đọc được. ' }), h('span', { text: 'Lỗi báo về: ' + ly + '. Rút thẻ ra cắm lại (đừng format), rồi bấm Đọc tiếp. Vẫn lỗi thì đóng app, mở lại và quét lại.' }),
      h('button', { 'class': 'btn pri', text: 'Đọc tiếp', onclick: function () { o.remove(); st.items.forEach(function (x) { if (x.status === 'loi' && !x.file) { x.status = 'cho'; x.thuLai = 0; st.xong--; } }); run(); } })]);
    diskEl.parentNode.insertBefore(o, diskEl); o.scrollIntoView({ block: 'nearest' });
  }

  // ---- ảnh thu nhỏ cho lưới: vài chục KB mỗi file nên giữ được cả nghìn ảnh ----
  function thuNho(it, bytes, mime) {
    var lam = window.createImageBitmap ? createImageBitmap(new Blob([bytes], { type: mime }), { resizeWidth: 300, resizeQuality: 'medium' }) : Promise.reject();
    return lam.then(function (bm) {
      var c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); bm.close();
      return new Promise(function (xong) { c.toBlob(function (bl) { if (bl) { if (it.url) URL.revokeObjectURL(it.url); it.url = URL.createObjectURL(bl); } xong(); }, 'image/jpeg', 0.8); });
    }).catch(function () { });
  }

  // ---- bản dựng lại phải mở được thật: thử giải mã ngay trong trình duyệt, không mở được thì bỏ, không lưu ra như ảnh bình thường ----
  function kiemAnh(it) {
    var anh = (it.rep || []).filter(function (o) { return /\.(jpe?g|png)$/i.test(o.name); });
    if (!anh.length || !window.createImageBitmap) return Promise.resolve();
    return Promise.all(anh.map(function (o) { return createImageBitmap(new Blob([o.bytes]), { resizeWidth: 32 }).then(function (bm) { bm.close(); }, function () { o.hong = true; }); })).then(function () {
      var so = it.rep.length; it.rep = it.rep.filter(function (o) { return !o.hong; }); if (it.rep.length === so) return;
      it.score = it.rep.length ? Math.max.apply(null, it.rep.map(function (o) { return o.tin; })) : 0;
      if (!it.rep.length) { it.khongMo = true; st.repaired--; it.a.suckhoe = 'hong'; }
      it.a.findings.unshift({ nivel: 'loi', ma: 'khong-mo', tieuDe: 'Bản dựng lại không mở được nên đã bỏ', chiTiet: 'Phần dữ liệu ảnh ở vị trí này không còn là ảnh đọc được.' });
    });
  }
  // file không còn là ảnh/tài liệu (không nhận ra, toàn số 0, hoặc dựng lại không mở được): không lưu ra dưới tên gốc
  function khongLuu(it) { var d = it.a && it.a.ctx && it.a.ctx.det; return it.khongMo || !!(d && (d.id === 'unknown' || d.id === 'zero') && it.a.suckhoe !== 'tot' && it.a.suckhoe !== 'nhe'); }

  // ---- thời gian còn lại, tính từ tốc độ đã chạy thật ----
  function conLai(ms) { var s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? 'còn khoảng ' + s + ' giây' : s < 3600 ? 'còn khoảng ' + Math.ceil(s / 60) + ' phút' : 'còn khoảng ' + Math.floor(s / 3600) + ' giờ ' + Math.ceil(s % 3600 / 60) + ' phút'; }

  // ---- phân tích tuần tự ----
  var running = false, gioPT = 0, soPT = 0;
  function run() {
    if (running) return; running = true; st.stop = false; gioPT = 0; soPT = 0;
    (function next() {
      if (st.dangLuu) return setTimeout(next, 300); // nhường thẻ/ổ cho việc lưu
      var it = null; if (dangLoc()) it = visible().filter(function (x) { return x.status === 'cho'; })[0] || null; // đang lọc thì làm file cần tìm trước
      if (!it) for (var i = 0; i < st.items.length; i++) if (st.items[i].status === 'cho') { it = st.items[i]; break; }
      if (!it && !st.stop && st.sauPhanTich) { var g = st.sauPhanTich; st.sauPhanTich = null; running = false; return g(); }
      if (!it || st.stop) { running = false; showProg(null); ghepDuPhong().then(function () { updateStatus(); render(); autoSave(); }); return; }
      var batDau = Date.now(); it.status = 'dang'; showProg(st.xong / Math.max(1, st.items.length), 'Đang phân tích ' + (st.xong + 1) + '/' + st.items.length + (soPT >= 3 ? ' · ' + conLai(gioPT / soPT * (st.items.length - st.xong)) : '') + ': ' + it.name);
      var big = it.size > 700 * 1048576;
      (big ? it.file.slice(0, 64 * 1048576).arrayBuffer().then(function (x) { return new Uint8Array(x); }) : it.read()).catch(function (loiDoc) {
        if (big || !it.file) throw loiDoc;
        return KP.docTungDoan(it.file).then(function (r) { it.matByte = r.mat; it.read = function () { return Promise.resolve(U.copy(r.b)); }; return r.b; }, function () { throw loiDoc; });
      }).then(function (b) {
        try {
          var a = KP.analyze(b, it.name.replace(/^.*[\\\/]/, ''), { boQuaHash: it.size > 200 * 1048576 || big });
          if (big) a.findings.push({ nivel: 'info', ma: 'qua-lon', tieuDe: 'File rất lớn (' + U.fmtSize(it.size) + '): chỉ kiểm 64 MB đầu', chiTiet: 'Phân tích đầy đủ cần chạy app Windows/dòng lệnh.' });
          if (it.matByte !== undefined) { a.findings.unshift({ nivel: 'loi', ma: 'doc-loi', tieuDe: it.matByte ? 'Thiết bị có đoạn hỏng: mất ' + U.fmtSize(it.matByte) + ' không đọc được' : 'Đọc lần đầu bị lỗi, đọc lại từng đoạn thì đủ', chiTiet: 'Đoạn mất được lấp bằng số 0. Hãy chép dữ liệu quan trọng ra khỏi ổ/USB này ngay, hoặc tạo ảnh ổ bằng ddrescue rồi nạp ảnh; đừng quét đi quét lại ổ đang hỏng.' }); if (it.matByte && a.suckhoe !== 'khong-cuu') a.suckhoe = 'hong'; }
          it.a = a; it.cat = KP.catOf(a.loai); it.score = a.suckhoe === 'tot' ? 100 : a.suckhoe === 'nhe' ? 90 : big ? undefined : 0; // hỏng mà chưa ra được bản nào = 0%
          if ((a.suckhoe === 'hong' || a.suckhoe === 'nhe' || (a.ctx.meta.saiDuoi)) && !big) { var rep = KP.repair(b, it.name, a); it.rep = rep.map(function (o) { return { name: o.name, bytes: o.bytes, mota: o.mota, tin: o.tin }; }); it.actions = rep.actions || []; it.partial = rep.partial; it.khongVa = rep.khongVaDuoc; if (rep.length) { var best = Math.max.apply(null, rep.map(function (o) { return o.tin; })); it.score = best; st.repaired++; } }
          else it.rep = [];
          kiemAnh(it).then(function () {
          if (it.ghiDe) { // đọc được cấu trúc không có nghĩa là còn nguyên: một phần đã bị file mới ghi lên
            var cum = /(\d+)\/(\d+)/.exec(it.ghiDe), tran = cum ? Math.min(90, Math.floor(100 * (1 - cum[1] / cum[2]))) : 60;
            a.findings.unshift({ nivel: 'canh-bao', ma: 'ghi-de', tieuDe: 'Có phần đã bị ghi đè: ' + it.ghiDe, chiTiet: 'Công cụ không giải mã hết nội dung nên không biết hỏng ở đâu. Hãy mở file ra xem.' });
            if (a.suckhoe === 'tot') a.suckhoe = 'nhe';
            if (it.score === undefined || it.score > tran) it.score = tran;
          }
          if (it.matByte && !it.rep.length) it.rep = [{ name: U.baseOf(it.name), bytes: b, tin: 40, mota: 'Phần còn đọc được từ thiết bị hỏng (đoạn mất lấp số 0)' }]; if (it.matByte && it.rep.length === 1 && it.rep[0].tin === 40) it.score = 40;
          if (st.thumb || true) { var pv = big ? null : KP.preview(b, a); if (pv) { it.pv = { mime: pv.mime, bytes: pv.bytes.length < 40e6 ? U.copy(pv.bytes) : null, note: pv.ghiChu }; if (pv.mime.indexOf('image/') === 0 && it.pv.bytes) it.url = URL.createObjectURL(new Blob([it.pv.bytes], { type: pv.mime })); } }
          var nho = (a.ctx.tifPv || []).filter(function (p) { return p.w >= 240; }).pop(), coAnh = it.url ? it.pv.bytes : null;
          gonBoNho(it, b);
          var xongFile = function () { it.status = 'xong'; gioPT += Date.now() - batDau; soPT++;
            tiep(); };
          if (coAnh) thuNho(it, nho ? nho.bytes : coAnh, it.pv.mime).then(xongFile); else xongFile();
          }).catch(hong);
        } catch (e) { hong(e); }
        function hong(e) { it.status = 'loi'; it.err = String(e && e.message || e); tiep(); }
        function tiep() { loiLien = 0; st.xong++; if (st.xong % 5 === 0 || st.xong <= 30) render(); else if (it.rep && it.rep.length) renderCuu(); setTimeout(next, 0); }
      }, function (e) {
        if (!it.file) return loiO(it, e, next);
        it.status = 'loi'; it.err = 'không đọc được file (' + e + '). Thường do file OneDrive/Google Drive/Dropbox chỉ-trên-mạng (chưa tải về máy): chuột phải file > "Always keep on this device" (hoặc tải về) rồi nạp lại; nếu không phải thì ổ có thể đang lỗi đọc: ngừng dùng ổ và tạo ảnh ổ.'; st.xong++; setTimeout(next, 0); });
    })();
  }
  function surveyWarn() {
    var n = st.items.length, rn = 0, zero = 0, ex = {}; st.items.forEach(function (i) { if (i.a && i.a.meta && i.a.meta.ransomware) { rn++; var e = U.extOf(i.name); ex[e] = (ex[e] || 0) + 1; } if (i.a && i.a.loai === 'zero') zero++; });
    var top = Object.keys(ex).sort(function (a, b) { return ex[b] - ex[a]; })[0];
    return { n: n, rn: rn, zero: zero, top: top, alarm: rn >= 3 || (n >= 5 && rn / n >= 0.3) };
  }
  function updateStatus() {
    var sv = surveyWarn(); warnEl.style.display = sv.alarm ? 'block' : 'none';
    if (sv.alarm) warnEl.innerHTML = '<b>Cảnh báo: ' + sv.rn + '/' + sv.n + ' file có dấu hiệu bị ransomware mã hóa' + (sv.top ? ' (nhiều nhất đuôi .' + esc(sv.top) + ')' : '') + '.</b><ol style="margin:6px 0 0 18px">' + KP.ransom.huongDan().map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    realUpdateStatus();
  }
  function realUpdateStatus() { var n = st.items.length, c = { tot: 0, kq: 0, mp: 0, kc: 0, cho: 0 }; st.items.forEach(function (i) { if (i.a) c[lop(i)]++; }); status.textContent = n ? 'Xong ' + n + ' file: ' + KP.NGUONG.map(function (x) { return c[x.id] + ' ' + x.ten.toLowerCase(); }).join(', ') + '. Bấm một file để xem chẩn đoán.' : 'Chưa có file nào. Chọn file hoặc kéo thả vào khung trên.'; }

  // ---- xem nội dung mọi thứ cứu được ----
  var urls = typeof WeakMap === 'function' ? new WeakMap() : null;
  var MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' };
  var LA_CHU = /^(txt|csv|md|json|xml|html|htm|obj|mtl|gcode|dxf|rtf|ifc|log|ini|asc|ply|stl)$/;
  function urlCua(bytes, mime) { var u = urls && urls.get(bytes); if (!u) { u = URL.createObjectURL(new Blob([bytes], { type: mime })); if (urls) urls.set(bytes, u); } return u; }
  function chu(bytes, n) {
    var b = bytes.subarray(0, n || 20000);
    if (b.length > 1 && ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF))) { var le = b[0] === 0xFF, o = ''; for (var i = 2; i + 1 < b.length; i += 2) o += String.fromCharCode(le ? b[i] | b[i + 1] << 8 : b[i] << 8 | b[i + 1]); return o; }
    return U.fromUtf8(b).replace(/^\uFEFF/, '');
  }
  function laChuTho(b) { var n = Math.min(b.length, 512), x = 0; if (!n) return false; for (var i = 0; i < n; i++) { var c = b[i]; if (c < 32 && c !== 9 && c !== 10 && c !== 13) x++; } return x / n < 0.02; }
  function bang(t) {
    var rows = [], r = [], o = '', q = false;
    for (var i = 0; i < t.length && rows.length < 200; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
      else if (c === '"') q = true; else if (c === ',') { r.push(o); o = ''; } else if (c === '\n') { r.push(o.replace(/\r$/, '')); rows.push(r); r = []; o = ''; } else o += c;
    }
    if ((o || r.length) && rows.length < 200) { r.push(o); rows.push(r); }
    var tb = h('table'); rows.forEach(function (x) { tb.appendChild(h('tr', null, x.slice(0, 40).map(function (v) { return h('td', { text: v }); }))); });
    return h('div', { 'class': 'tbl' }, [tb]);
  }
  function chuXml(x) { return x.replace(/<\/(w:p|a:p|row|si|text:p)>/g, '\n').replace(/<(w:tab|w:br)[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim(); }
  function xemZip(bytes, box) {
    var es = KP.zip.load(bytes, true).entries, doc = [], anh = [];
    es.forEach(function (e) {
      if (!e.data || !e.data.length) return;
      if (/^(word\/document|ppt\/slides\/slide\d+|xl\/sharedStrings|content)\.xml$/i.test(e.name)) { var t = chuXml(chu(e.data, 200000)); if (t) doc.push(t); }
      else if (anh.length < 24 && /\.(jpe?g|png|gif|bmp|webp)$/i.test(e.name)) anh.push(e);
    });
    if (doc.length) { box.appendChild(h('h4', { text: 'Chữ bên trong' })); box.appendChild(h('pre', { 'class': 'van', text: doc.join('\n\n').slice(0, 20000) })); }
    if (anh.length) { box.appendChild(h('h4', { text: 'Ảnh bên trong' })); box.appendChild(h('div', { 'class': 'pv' }, anh.map(function (e) { return h('figure', null, [h('img', { src: urlCua(e.data, MIME[U.extOf(e.name)]), alt: e.name, loading: 'lazy' }), h('figcaption', { text: e.name })]); }))); }
    box.appendChild(h('h4', { text: es.length + ' file bên trong' }));
    box.appendChild(h('pre', { 'class': 'van', text: es.slice(0, 500).map(function (e) { return (e.data ? '✓ ' : '✕ ') + e.name + (e.data ? '  (' + U.fmtSize(e.data.length) + ')' : '  – ' + (e.note || 'không đọc được')); }).join('\n') }));
  }
  /* Trả về khối hiển thị nội dung của một file (bản khôi phục hoặc bản gốc) theo loại */
  function xemNoiDung(name, bytes) {
    var box = h('div', { 'class': 'xem' }), ext = U.extOf(name), m = MIME[ext];
    try {
      if (!bytes || !bytes.length) { box.appendChild(h('p', { 'class': 'note', text: 'File rỗng (0 byte), không có gì để xem.' })); return box; }
      if (m && m.indexOf('image/') === 0) box.appendChild(h('img', { src: urlCua(bytes, m), alt: name, onerror: function () { this.replaceWith(h('p', { 'class': 'note', text: 'Trình duyệt không vẽ được ảnh này (còn hỏng nặng hoặc kiểu ảnh ít gặp). Hãy Tải về và thử phần mềm xem ảnh khác.' })); } }));
      else if (m && m.indexOf('video/') === 0) box.appendChild(h('video', { src: urlCua(bytes, m), controls: true }));
      else if (m && m.indexOf('audio/') === 0) box.appendChild(h('audio', { src: urlCua(bytes, m), controls: true }));
      else if (ext === 'pdf') {
        box.appendChild(h('embed', { src: urlCua(bytes, m), type: m }));
        box.appendChild(h('p', { 'class': 'note' }, [h('a', { href: urlCua(bytes, m), target: '_blank', text: 'Mở PDF trong thẻ mới' }), h('span', { text: ' (nếu khung trên trống, hãy bấm Tải về rồi mở).' })]));
        var j = KP.carveJpegs(bytes, 12, 3); if (j.length) box.appendChild(h('div', { 'class': 'pv' }, j.map(function (x, i) { return h('figure', null, [h('img', { src: urlCua(x.bytes, 'image/jpeg'), alt: 'ảnh ' + (i + 1) }), h('figcaption', { text: 'Ảnh trong PDF ' + (i + 1) })]); })));
      }
      else if (ext === 'csv') box.appendChild(bang(chu(bytes, 200000)));
      else if (LA_CHU.test(ext) && laChuTho(bytes)) box.appendChild(h('pre', { 'class': 'van', text: chu(bytes) }));
      else {
        var a = KP.analyze(bytes, name, { boQuaHash: true }), pv = KP.preview(bytes, a), co = false;
        if (pv && pv.bytes && pv.mime.indexOf('image/') === 0) { box.appendChild(h('img', { src: urlCua(U.copy(pv.bytes), pv.mime), alt: name })); if (pv.ghiChu) box.appendChild(h('p', { 'class': 'note', text: pv.ghiChu })); co = true; }
        if (bytes[0] === 0x50 && bytes[1] === 0x4B) { xemZip(bytes, box); co = true; }
        else if (a.loai === 'ole' && KP.officeCu) KP.officeCu.trich(bytes, name).forEach(function (o) { box.appendChild(h('h4', { text: o.name })); box.appendChild(xemNoiDung(o.name, o.bytes)); co = true; });
        if (!co && laChuTho(bytes)) { box.appendChild(h('pre', { 'class': 'van', text: chu(bytes) })); co = true; }
        if (!co) { box.appendChild(h('p', { 'class': 'note', text: 'Trình duyệt không vẽ được loại file này. Dưới đây là chữ đọc được bên trong; bấm Tải về để mở bằng phần mềm gốc.' })); box.appendChild(h('pre', { 'class': 'van', text: (U.latin1(bytes.subarray(0, 2e6)).match(/[\x20-\x7E]{6,}/g) || ['(không thấy chữ đọc được)']).slice(0, 80).join('\n') })); }
      }
    } catch (e) { box.appendChild(h('p', { 'class': 'note', text: 'Không hiển thị được (' + (e && e.message || e) + '). File vẫn tải về được.' })); }
    return box;
  }
  cuaSo.className = 'modal'; cuaSo.style.display = 'none'; cuaSo.addEventListener('click', function (e) { if (e.target === cuaSo) dong(); });
  function dong() { cuaSo.style.display = 'none'; cuaSo.innerHTML = ''; }
  /* Gói chẩn đoán nhỏ để hỏi Claude: chỉ xuất khi người dùng bấm, xem trước được, không có khóa hay token */
  function goiClaude(it, anTen, kemByte) {
    var a = it.a, ten = anTen ? 'file.' + U.extOf(it.name) : it.name;
    function an(s) {
      s = String(s); if (!anTen) return s;
      // ẩn cả tên file đang xem lẫn tên các file khác trong lô (tên dài thay trước)
      var ds = []; [it].concat(st.items).forEach(function (x, i) { var n = x.name.replace(/^\[đã xóa\] /, ''); [x.name, n, U.baseOf(n), U.stem(n)].forEach(function (t) { if (t && t.length > 2) ds.push([t, x === it ? 'file' : 'file-khac-' + i]); }); });
      ds.sort(function (p, q) { return q[0].length - p[0].length; }).forEach(function (d) { s = s.split(d[0]).join(d[1]); });
      return s;
    }
    var L = ['Nhờ Claude xem giúp ca khôi phục file này (công cụ Recover File ' + KP.VERSION + '). Hãy nói rõ còn cứu được gì, làm cách nào, chỗ nào đã mất hẳn.', '',
      'Tên: ' + ten, 'Dung lượng: ' + it.size + ' byte', 'Loại nhận ra: ' + a.nhan + (a.chiTietLoai ? ' (' + a.chiTietLoai + ')' : ''), 'Tình trạng: ' + LABEL[a.suckhoe], 'Entropy: ' + (a.entropy || 0).toFixed(2), '', 'Kết quả quét:'];
    a.findings.forEach(function (f) { L.push('- [' + f.nivel + '] ' + an(f.tieuDe) + (f.chiTiet ? ' : ' + an(f.chiTiet) : '')); });
    L.push('', 'Công cụ đã làm:'); (it.actions || []).forEach(function (x) { L.push('- ' + an(x)); });
    (it.rep || []).forEach(function (o) { L.push('- tạo ' + an(o.name) + ' (' + o.bytes.length + ' byte, tin cậy ' + o.tin + '%)'); });
    if (!kemByte) return Promise.resolve(L.join('\n'));
    return it.read().then(function (b) {
      function hex(tu) { var r = [], i; for (i = tu; i < Math.min(b.length, tu + 64); i += 16) r.push(('0000000' + i.toString(16)).slice(-8) + '  ' + U.hex(b, i, 16)); return r.join('\n'); }
      L.push('', '64 byte đầu:', hex(0), '', '64 byte cuối:', hex(Math.max(0, b.length - 64)));
      return L.join('\n');
    });
  }
  function moClaude(it) {
    var anTen = false, kemByte = true, chu = '';
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    var khung = h('div', { 'class': 'khung' }), o = h('pre', { 'class': 'goi' }), tb = h('div', { 'class': 'note' }), tl = h('div', { 'class': 'traloi' });
    function ve() { goiClaude(it, anTen, kemByte).then(function (t) { chu = t; o.textContent = t; }); }
    function chon(nhan, bat, doi) { var c = h('input', { type: 'checkbox', onchange: function () { doi(c.checked); ve(); } }); c.checked = bat; return h('label', { style: 'margin-right:14px' }, [c, ' ' + nhan]); }
    var hang = h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0' }, [
      h('button', { 'class': 'btn pri', text: 'Chép', onclick: function () { navigator.clipboard.writeText(chu).then(function () { tb.textContent = 'Đã chép. Dán vào khung chat với Claude.'; }, function () { tb.textContent = 'Trình duyệt không cho chép tự động: bôi đen phần dưới rồi chép.'; }); } }),
      h('button', { 'class': 'btn', text: 'Tải về (.txt)', onclick: function () { download('goi-hoi-claude.txt', U.utf8(chu)); } })]);
    [h('div', { 'class': 'dau' }, [h('b', { text: 'Gửi Claude xem' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]),
      h('p', { 'class': 'note', text: 'Đây là toàn bộ những gì sẽ gửi (không gửi cả file). Chưa bấm thì không có gì rời khỏi máy. Nếu là file của khách, xem kỹ trước: tên file, chữ trong kết quả quét và vài byte đầu/cuối có thể lộ thông tin. Claude tư vấn cách cứu, không dựng lại được phần dữ liệu đã mất.' }),
      h('div', null, [chon('Ẩn tên file', anTen, function (v) { anTen = v; }), chon('Kèm 64 byte đầu và cuối', kemByte, function (v) { kemByte = v; })]), hang, tb, tl, o].forEach(function (x) { khung.appendChild(x); });
    cuaSo.appendChild(khung); ve();
    // Trang chạy trên claude.ai thì hỏi được ngay tại chỗ (Claude hỏi ý người xem trước lần đầu, tính vào hạn mức của người xem)
    if (window.claude && window.claude.use) window.claude.use('sample').then(function (sample) {
      if (!sample) return;
      var nut = h('button', { 'class': 'btn pri', text: 'Hỏi Claude ngay tại đây', onclick: function () {
        nut.disabled = true; tl.textContent = 'Đang hỏi Claude…';
        sample(chu, { onText: function (x) { tl.textContent = x.text; }, cache: false }).then(function (r) { tl.textContent = r.text; nut.disabled = false; }, function (e) { tl.textContent = 'Chưa hỏi được (' + (e && e.code || 'lỗi') + '). Dùng nút Chép rồi dán vào chat.'; nut.disabled = false; });
      } });
      hang.insertBefore(nut, hang.firstChild);
    }, function () { });
  }
  function moXem(name, bytes, mota) {
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    cuaSo.appendChild(h('div', { 'class': 'khung' }, [h('div', { 'class': 'dau' }, [h('b', { text: tenRa(name) }), h('button', { 'class': 'btn pri', text: 'Tải về', onclick: function () { download(tenRa(name), bytes); } }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]), mota ? h('p', { 'class': 'note', text: mota + ' · ' + U.fmtSize(bytes.length) }) : null, xemNoiDung(name, bytes)]));
  }
  var cuuMax = 24;
  function dauVan(o) {
    if (o.dauVan === undefined) {
      o.dauVan = '';
      try { KP.zip.load(o.bytes, true).entries.some(function (e) { if (e.data && /^(word\/document|ppt\/slides\/slide1|xl\/sharedStrings|content)\.xml$/i.test(e.name)) o.dauVan = chuXml(chu(e.data, 20000)).slice(0, 300); return !!o.dauVan; }); } catch (x) { }
    }
    return o.dauVan;
  }
  // ---- mức quan trọng, khả năng cứu, giá trị quy đổi (Fable 5) hiện ngay, không phải mở thẻ ----
  var QUY = 'Quy đổi theo giá Claude Fable 5 để thấy giá trị, là ƯỚC TÍNH, không phải tiền đã tốn (công cụ không gọi AI nào).';
  function suCo(i) { return !!(i.a && (i.a.suckhoe !== 'tot' || (i.a.meta && i.a.meta.saiDuoi) || (i.rep && i.rep.length))); }
  function phanLoai(i) { var e = U.extOf(i.name); if (i.a.loai && KP.types[i.a.loai] && i.a.meta && i.a.meta.saiDuoi) e = KP.types[i.a.loai].ext[0] || e; return KP.moPhong.quanTrong(e); }
  function giaCua(ds) { return KP.moPhong.chiPhi(ds.map(function (i) { return { kho: KP.moPhong.doKho(i.a, { matByte: i.matByte, daXoa: i.carved }), vao: i.size, ra: 0 }; }), 'fable', theChon.tyGia).vietMa; }
  function so(n) { return Math.round(n).toLocaleString('vi-VN'); }
  function chuGia(p) { return '≈ ' + so(p.tong) + ' token ≈ $' + p.usd.toFixed(2) + ' ≈ ' + so(p.vnd) + ' đ'; }
  function renderTom() {
    var ds = st.items.filter(suCo); tomEl.innerHTML = ''; tomEl.style.display = ds.length ? 'block' : 'none'; if (!ds.length) return;
    var cao = ds.map(phanLoai).sort(function (a, b) { return b.bac - a.bac; })[0], c = {}; ds.forEach(function (i) { c[lop(i)] = (c[lop(i)] || 0) + 1; });
    function o(nhan, gia) { return h('div', { 'class': 'o' }, [h('span', { text: nhan }), h('b', { text: gia })]); }
    var p = giaCua(ds);
    tomEl.appendChild(h('div', { 'class': 'khoi' }, [o('Mức quan trọng cao nhất', cao.muc), o('Khả năng cứu (' + ds.length + ' file gặp sự cố)', KP.NGUONG.filter(function (n) { return c[n.id]; }).map(function (n) { return c[n.id] + ' ' + n.ten.toLowerCase(); }).join(', ') || 'đang tính'), o('Giá trị quy đổi (Fable 5)', so(p.vnd) + ' đ'), o('Token ≈ $' + p.usd.toFixed(2), so(p.tong))]));
    tomEl.appendChild(h('p', { 'class': 'note', text: QUY + ' Mức quan trọng đoán theo loại file.' }));
    tomEl.appendChild(h('button', { 'class': 'btn', text: 'Xem thẻ đầy đủ: vì sao khó, so giá', onclick: function () { moThe(); } }));
  }
  function renderCuu() {
    renderTom();
    var l = []; st.items.forEach(function (it) { (it.rep || []).forEach(function (o) { if (!o.bytes.nhe) l.push({ it: it, o: o }); }); });
    cuuEl.innerHTML = ''; cuuEl.style.display = l.length && !coCay() ? 'block' : 'none'; if (!l.length || coCay()) return; // có cây thư mục thì xem ngay trong cây
    cuuEl.appendChild(h('h4', { text: 'Đã cứu được ' + l.length + ' mục – bấm để xem' }));
    cuuEl.appendChild(h('button', { 'class': 'btn', style: 'margin-bottom:8px', text: 'Thẻ trình chiếu: độ khó và chi phí', onclick: function () { moThe(); } }));
    var g = h('div', { 'class': 'grid' });
    l.slice(0, cuuMax).forEach(function (x) {
      var o = x.o, ext = U.extOf(o.name), m = MIME[ext], th = h('div', { 'class': 'th' });
      if (st.thumb && m && m.indexOf('image/') === 0) th.appendChild(h('img', { src: urlCua(o.bytes, m), alt: '', loading: 'lazy', onerror: function () { th.innerHTML = ''; th.appendChild(h('span', { 'class': 'ty', text: ext.toUpperCase() + ' – không vẽ được' })); } }));
      else if (st.thumb && LA_CHU.test(ext) && laChuTho(o.bytes)) th.appendChild(h('div', { 'class': 'dong', text: chu(o.bytes, 300) }));
      else {
        var t = st.thumb && /^(docx|xlsx|pptx|odt|ods|odp)$/.test(ext) && o.bytes.length < 20e6 ? dauVan(o) : '';
        th.appendChild(t ? h('div', { 'class': 'dong', text: t }) : h('span', { 'class': 'ty', text: (ext || '?').toUpperCase().slice(0, 5) }));
      }
      g.appendChild(h('div', { 'class': 'it', onclick: function () { moXem(o.name, o.bytes, o.mota); } }, [th, h('div', { 'class': 'nm', title: tenRa(o.name), text: tenRa(o.name) }), h('div', { 'class': 'meta', text: 'từ ' + U.baseOf(x.it.name) + ' · tin cậy ' + o.tin + '%' })]));
    });
    cuuEl.appendChild(g);
    if (l.length > cuuMax) cuuEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:8px', text: 'Hiện thêm (' + (l.length - cuuMax) + ')', onclick: function () { cuuMax += 48; renderCuu(); } }));
  }

  // ---- thẻ trình chiếu: độ khó, việc đã làm, mô phỏng chi phí ----
  var theChon = { model: 'fable', tyGia: 0, anTen: true };
  function moThe(chiMot) {
    var ds = st.items.filter(function (i) { return i.a && (chiMot ? i === chiMot : (i.a.suckhoe !== 'tot' || (i.rep && i.rep.length))); });
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    var khung = h('div', { 'class': 'khung the' }); cuaSo.appendChild(khung);
    khung.appendChild(h('div', { 'class': 'dau' }, [h('b', { text: 'Ca cứu dữ liệu' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]));
    if (!ds.length) { khung.appendChild(h('p', { text: 'Chưa có file hỏng hay mục cứu được nào để trình chiếu.' })); return; }
    var ca = ds.map(function (i) { var lon = 0; (i.rep || []).forEach(function (o) { lon = Math.max(lon, o.bytes.length); }); return { it: i, kho: KP.moPhong.doKho(i.a, { matByte: i.matByte, daXoa: i.carved }), vao: i.size, ra: lon }; });
    ca.sort(function (a, b) { return b.kho.diem - a.kho.diem; });
    var cuuDuoc = ca.filter(function (c) { return c.it.rep && c.it.rep.length; }), muc = 0; cuuDuoc.forEach(function (c) { muc += c.it.rep.length; });
    var p = KP.moPhong.chiPhi(ca, theChon.model, theChon.tyGia), dinh = ca[0].kho;
    function o(so1, chu1) { return h('div', { 'class': 'o' }, [h('b', { text: so1 }), h('span', { text: chu1 })]); }
    khung.appendChild(h('div', { 'class': 'khoi' }, [o(String(ca.length), 'file gặp sự cố'), o(cuuDuoc.length + '/' + ca.length, 'file cứu được (ít nhất một phần)'), o(String(muc), 'mục lấy lại được'), o(dinh.ten, 'độ khó cao nhất (' + dinh.diem + '/100)')]));
    khung.appendChild(h('div', { 'class': 'quy' }, [h('small', { text: 'DỮ LIỆU CỰC KỲ QUÝ GIÁ – GIÁ TRỊ QUY ĐỔI' }), h('b', { text: so(p.vietMa.vnd) + ' đ' }), h('span', { text: '≈ $' + p.vietMa.usd.toFixed(2) + ' · ' + so(p.vietMa.tong) + ' token nếu giao AI mày mò cứu, quy theo giá ' + p.model }), h('span', { text: 'Nếu bắt AI đọc từng byte rồi chép lại: ' + so(p.docByte.vnd) + ' đ (' + so(p.docByte.tong) + ' token)' }), h('em', { text: 'Chỉ để thấy việc này đáng giá và không hề dễ. Mô phỏng theo giá niêm yết, không phải hóa đơn; công cụ không gọi AI nào khi cứu.' })]));
    khung.appendChild(h('p', { 'class': 'note', text: 'Ngưỡng: ' + KP.NGUONG.map(function (n) { return n.ten + ' ' + n.khoang; }).join(' · ') + '.' }));
    khung.appendChild(h('h4', { text: 'Vì sao không dễ' }));
    ca.slice(0, 6).forEach(function (c, k) {
      var ten = theChon.anTen ? 'File ' + (k + 1) + ' (' + (U.extOf(c.it.name) || '?').toUpperCase() + ', ' + U.fmtSize(c.it.size) + ')' : c.it.name;
      var pc = c.it.rep && c.it.rep.length ? Math.max.apply(null, c.it.rep.map(function (x) { return x.tin; })) : 0; if (c.it.score !== undefined) pc = c.it.score; var kq = c.it.rep && c.it.rep.length ? KP.bac(pc).ten + ': cứu được ~' + pc + '% từ file này' + (c.it.coBanGoc ? '; trong cùng lô còn bản nguyên vẹn (' + c.it.coBanGoc + ')' : '') : 'Khó cứu: chưa lấy được gì từ chính file này';
      khung.appendChild(h('div', { 'class': 'dong1' }, [h('b', { text: ten + ' – ' + c.kho.ten }), h('div', { text: c.kho.lyDo.join('; ').replace(/^./, function (x) { return x.toUpperCase(); }) + '.' }), h('div', { 'class': 'note', text: kq })]));
    });
    if (ca.length > 6) khung.appendChild(h('p', { 'class': 'note', text: '… và ' + (ca.length - 6) + ' file nữa.' }));
    khung.appendChild(h('h4', { text: 'Nếu giao cho AI làm, tốn bao nhiêu? (MÔ PHỎNG)' }));
    var chon = h('select', { onchange: function () { theChon.model = this.value; moThe(chiMot); } }, Object.keys(KP.moPhong.GIA).map(function (k) { var g = KP.moPhong.GIA[k]; return h('option', { value: k, selected: k === theChon.model, text: g.ten + ' ($' + g.vao + ' vào / $' + g.ra + ' ra mỗi triệu token)' }); }));
    var tg = h('input', { type: 'number', min: 1000, value: p.tyGia, style: 'width:100px', onchange: function () { theChon.tyGia = +this.value || 0; moThe(chiMot); } });
    var an = h('input', { type: 'checkbox', onchange: function () { theChon.anTen = this.checked; moThe(chiMot); } }); an.checked = theChon.anTen;
    khung.appendChild(h('div', { 'class': 'bar' }, [chon, h('label', null, [h('span', { text: 'Tỷ giá ' }), tg]), h('label', null, [an, h('span', { text: ' Ẩn tên file' })])]));
    function hang(ten, x) { return h('tr', null, [h('td', { text: ten }), h('td', { text: so(x.tong) }), h('td', { text: '$' + x.usd.toFixed(2) }), h('td', { text: so(x.vnd) + ' đ' })]); }
    khung.appendChild(h('div', { 'class': 'tbl' }, [h('table', null, [h('tr', null, [h('td', { text: 'Cách làm' }), h('td', { text: 'Token' }), h('td', { text: 'USD' }), h('td', { text: 'VNĐ' })]), hang('AI tự mày mò, viết mã để cứu', p.vietMa), hang('AI đọc từng byte rồi chép lại file', p.docByte), hang('Công cụ này (chạy trong trình duyệt)', { tong: 0, usd: 0, vnd: 0 })])]));
    khung.appendChild(h('p', { 'class': 'note', text: 'Đây là ước tính minh họa, không phải hóa đơn. Giả định: mỗi file cần 40.000 đến 400.000 token tùy độ khó (90% đọc vào, 10% viết ra); đọc thẳng file thì khoảng 1 byte bằng 1 token, và trên thực tế AI khó làm đúng theo cách này. Giá token theo trang giá chính thức của Anthropic, tỷ giá bán Vietcombank 22.12.2026. Tham khảo số đo thật khi làm ra công cụ: chỉ hai phần việc về file đời cũ đã dùng 404.119 token. Kết quả cứu có thể thiếu một phần, hãy mở kiểm tra.' }));
  }

  // ---- lọc và vẽ ----
  function dangLoc() { return !!(st.q.trim() || st.tu || st.den || st.anCo); }
  /* "Đã có trên thẻ": file thẻ còn liệt kê; bản cắt tìm được nằm ngay trong file đó, trùng giờ chụp + cỡ với nó, hoặc trùng file đã hiện dưới tên gốc (khỏi chép hai lần). */
  function locDaCo() {
    var vung = st.items.filter(function (v) { return v.vung; }).sort(function (x, y) { return x.vung[0] - y.vung[0]; }), song = {};
    st.items.forEach(function (v) { if (v.conTrenThe && v.mtime) (song[v.size] = song[v.size] || []).push(v.mtime); });
    return function (it) {
      if (it.conTrenThe || it.daNhan) return true;
      if (it.viTri === undefined) return false;
      if (it.mtime && (song[it.size] || []).some(function (t) { return Math.abs(t - it.mtime) <= 2000; })) return true;
      var lo = 0, hi = vung.length; while (lo < hi) { var m = (lo + hi) >> 1; if (vung[m].vung[0] <= it.viTri) lo = m + 1; else hi = m; }
      for (var j = lo - 1; j >= 0 && j >= lo - 20; j--) { var v = vung[j]; if (it.viTri < v.vung[1] && (v.conTrenThe || (v.a && v.a.suckhoe === 'tot'))) return true; }
      return false;
    };
  }
  function visible() {
    var khop = KP.timTen(st.q), tu = st.tu ? new Date(st.tu).getTime() : 0, den = st.den ? new Date(st.den).getTime() + 59999 : 0;
    var daCo = st.anCo ? locDaCo() : null;
    var l = st.items.filter(function (i) {
      if (daCo && daCo(i)) return false;
      if (st.cat !== 'all' && i.cat !== st.cat) return false;
      if (st.health !== 'all') { if (!i.a) return false; var h2 = i.a.suckhoe; if (st.health === 'can-sua' ? !(h2 === 'hong' || h2 === 'nhe') : lop(i) !== st.health) return false; }
      if (st.size === 'lon' && i.size < 10 * 1048576) return false; if (st.size === 'nho' && i.size > 1048576) return false;
      if (khop && !khop(i.name)) return false;
      if ((tu || den) && (i.mtime ? (tu && i.mtime < tu) || (den && i.mtime > den) : st.anKhongNgay)) return false; return true;
    });
    var by = { cuu: function (a, b) { return (b.score || 0) - (a.score || 0); }, ten: function (a, b) { return a.name < b.name ? -1 : 1; }, cc: function (a, b) { return b.size - a.size; }, tt: function (a, b) { return ({ 'khong-cuu': 0, hong: 1, nhe: 2, tot: 3 }[a.a && a.a.suckhoe] || 4) - ({ 'khong-cuu': 0, hong: 1, nhe: 2, tot: 3 }[b.a && b.a.suckhoe] || 4); } };
    return l.sort(by[st.sort] || by.cuu);
  }
  function renderSide() {
    side.innerHTML = ''; var cnt = { all: st.items.length }; KP.CATS.forEach(function (c) { cnt[c.id] = 0; }); st.items.forEach(function (i) { cnt[i.cat] = (cnt[i.cat] || 0) + 1; });
    side.appendChild(h('h4', { text: 'Kết quả quét' }));
    function cat(id, ten) { if (id !== 'all' && !cnt[id]) return null; return h('button', { 'class': 'cat' + (st.cat === id ? ' on' : ''), onclick: function () { st.cat = id; render(); } }, [h('span', { text: ten }), h('i', { text: String(cnt[id] || 0) })]); }
    function put(x) { if (x) side.appendChild(x); }
    put(cat('all', 'Tất cả')); KP.CATS.forEach(function (c) { put(cat(c.id, c.ten)); });
    side.appendChild(h('h4', { text: 'Tình trạng' }));
    var hc = { sua: 0, tot: 0, kq: 0, mp: 0, kc: 0, cho: 0 }; st.items.forEach(function (i) { if (i.a) { hc[lop(i)]++; if (i.a.suckhoe === 'hong' || i.a.suckhoe === 'nhe') hc.sua++; } });
    [['all', 'Mọi tình trạng', st.items.length], ['can-sua', 'Cần sửa (hỏng + lưu ý)', hc.sua]].concat(KP.NGUONG.map(function (n) { return [n.id, n.ten + ' (' + n.khoang + ')', hc[n.id]]; })).forEach(function (x) { side.appendChild(h('button', { 'class': 'cat' + (st.health === x[0] ? ' on' : ''), onclick: function () { st.health = x[0]; render(); } }, [x[0] === 'all' ? null : h('b', { 'class': 'dot m-' + x[0] }), h('span', { text: x[1] }), h('i', { text: String(x[2]) })])); });
    side.appendChild(h('div', { 'class': 'giai' }, [['tot', 'Tốt', 'không thấy lỗi, lưu về dùng.'], ['kq', 'Khả quan', 'gần đủ, có chỗ lỗi nhỏ; lưu về rồi mở xem lại.'], ['mp', 'Được một phần', 'chỉ lấy lại được một phần (ví dụ ảnh RAW hỏng chỉ còn bản JPEG).'], ['kc', 'Khó cứu', 'gần như không lấy lại được gì.'], ['can-sua', 'Cần sửa', 'các file công cụ thấy có vấn đề; không phải mức riêng, đã nằm trong 4 mức trên.']].map(function (x) { return h('div', null, [h('b', { 'class': 'dot m-' + x[0] }), h('span', { html: '<b>' + x[1] + ':</b> ' + x[2] })]); })));
    side.appendChild(h('p', { 'class': 'note', text: 'Phần trăm là công cụ ước lượng cứu được bao nhiêu, hãy mở file kiểm tra lại.' }));
  }
  function renderBar() {
    bar.innerHTML = '';
    var seg = h('div', { 'class': 'seg' }, [['grid', 'Lưới'], ['list', 'Danh sách']].map(function (v) { return h('button', { 'class': st.view === v[0] ? 'on' : '', text: v[1], onclick: function () { st.view = v[0]; save(); render(); } }); }));
    var th = h('div', { 'class': 'seg', title: 'Bật/tắt ảnh xem trước (thumbnail)' }, [h('button', { 'class': st.thumb ? 'on' : '', text: 'Xem trước: Bật', onclick: function () { st.thumb = true; save(); render(); } }), h('button', { 'class': !st.thumb ? 'on' : '', text: 'Tắt', onclick: function () { st.thumb = false; save(); render(); } })]);
    var q = h('input', { type: 'search', placeholder: 'Tìm tên: 7347, 7950-7965, đồ án', title: 'Gõ nhiều tên, cách nhau dấu phẩy', style: 'min-width:260px;flex:1', value: st.q, oninput: function () { st.q = this.value; renderList(); renderFoot(); } });
    function sel(val, opts2, fn) { var s2 = h('select', { onchange: function () { fn(this.value); render(); } }); opts2.forEach(function (o) { s2.appendChild(h('option', { value: o[0], text: o[1], selected: o[0] === val })); }); return s2; }
    var ngay = function (khoa, nhan) { var o = h('input', { type: 'datetime-local', value: st[khoa] || '', onchange: function () { st[khoa] = this.value; render(); } }); return h('label', { 'class': 'note', title: 'Lọc theo ngày giờ chụp/sửa file' }, [document.createTextNode(nhan + ' '), o]); };
    var sz = sel(st.size || 'all', [['all', 'Mọi cỡ'], ['nho', '≤ 1 MB'], ['lon', '≥ 10 MB']], function (v) { st.size = v; });
    var so = sel(st.sort, [['cuu', 'Sắp: khả năng cứu'], ['tt', 'Sắp: nặng trước'], ['ten', 'Sắp: tên'], ['cc', 'Sắp: dung lượng']], function (v) { st.sort = v; });
    [seg, th, q, sz, so].forEach(function (x) { bar.appendChild(x); });
    if (st.items.some(function (i) { return i.dis; })) { // chỉ khi quét ổ/thẻ mới biết file nào thẻ còn giữ
      var co = h('input', { type: 'checkbox', onchange: function () { st.anCo = this.checked; st.sel = {}; render(); } }); co.checked = !!st.anCo;
      bar.appendChild(h('label', { 'class': 'note', title: 'Ẩn file thẻ vẫn còn và bản tìm được trùng với chúng. Khi bật, nút Lưu chỉ lưu phần đang hiện.' }, [co, document.createTextNode(' Chỉ tìm file không còn trên thẻ' + (st.anCo ? ' (đang ẩn ' + st.items.filter(locDaCo()).length + ')' : ''))]));
    }
    bar.appendChild(ngay('tu', 'Từ')); bar.appendChild(ngay('den', 'đến'));
    if (st.tu || st.den) { var kn = h('input', { type: 'checkbox', onchange: function () { st.anKhongNgay = this.checked; render(); } }); kn.checked = !!st.anKhongNgay; bar.appendChild(h('label', { 'class': 'note' }, [kn, document.createTextNode(' Ẩn file không rõ ngày')])); }
    if (dangLoc()) bar.appendChild(h('button', { 'class': 'btn', text: 'Bỏ lọc', onclick: function () { st.q = ''; st.tu = st.den = ''; st.anCo = false; render(); } }));
  }
  /* DUYỆT THEO THƯ MỤC như Explorer (khi nạp cả thư mục hoặc quét ổ có đường dẫn) */
  function duongDan(i) { return i.name.replace(/^(\[[^\]]*\] )+/, ''); }
  function coCay() { return !st.q && st.items.some(function (i) { return duongDan(i).indexOf('/') >= 0; }); }
  function veThuMuc(l) { // vẽ đường dẫn + các thư mục con; trả về các file nằm ngay trong thư mục đang mở
    var dir = st.dir || ''; if (dir && !st.items.some(function (i) { return duongDan(i).indexOf(dir) === 0; })) dir = st.dir = '';
    function di(d) { st.dir = d; renderList(); }
    var duong = h('div', { 'class': 'duong' }, [h('button', { 'class': 'btn', text: 'Tất cả', onclick: function () { di(''); } })]), at = '';
    dir.split('/').filter(Boolean).forEach(function (x) { at += x + '/'; var den = at; duong.appendChild(h('span', { text: '›' })); duong.appendChild(h('button', { 'class': 'btn', text: x, onclick: function () { di(den); } })); });
    grid.appendChild(duong);
    var con = {}, files = [];
    l.forEach(function (i) { var d = duongDan(i); if (d.indexOf(dir) !== 0) return; var r = d.slice(dir.length), k = r.indexOf('/'); if (k < 0) return files.push(i); var t = r.slice(0, k), o = con[t] || (con[t] = { n: 0, sua: 0 }); o.n++; if (suCo(i)) o.sua++; });
    Object.keys(con).sort().forEach(function (t) {
      grid.appendChild(h('div', { 'class': 'it thu', onclick: function () { di(dir + t + '/'); } }, [h('div', { 'class': 'th' }, [h('i', { 'class': 'bia' })]), h('div', { 'class': 'nm', title: t, text: t }), h('div', { 'class': 'meta', text: con[t].n + ' file' + (con[t].sua ? ' · ' + con[t].sua + ' gặp sự cố' : '') })]));
    });
    return files;
  }
  function renderList() {
    var l = visible(); grid.className = 'grid' + (st.view === 'list' ? ' list' : ''); grid.innerHTML = '';
    if (!l.length) { grid.appendChild(h('div', { 'class': 'empty', text: st.items.length ? 'Không có file nào khớp bộ lọc.' : 'Chưa có file. Chọn file/thư mục hoặc nạp ảnh ổ ở phía trên.' })); return; }
    var cay = coCay(); if (cay) l = veThuMuc(l);
    l.slice(0, 600).forEach(function (it) {
      var a = it.a, sk = a ? a.suckhoe : 'cho', th = h('div', { 'class': 'th' });
      var anh = it.url; if (!anh) (it.rep || []).some(function (o) { if (o.bytes.nhe) return false; var m = MIME[U.extOf(o.name)]; if (m && m.indexOf('image/') === 0) { anh = urlCua(o.bytes, m); return true; } return false; });
      if (st.thumb && anh) th.appendChild(h('img', { src: anh, alt: '', loading: 'lazy', onerror: function () { th.innerHTML = ''; th.appendChild(h('span', { 'class': 'ty', text: ty(it) })); } })); else th.appendChild(h('span', { 'class': 'ty', text: ty(it) }));
      var chk = h('input', { type: 'checkbox', 'class': 'chk', title: 'Thêm vào danh sách khôi phục', onclick: function (e) { e.stopPropagation(); if (this.checked) st.sel[it.id] = 1; else delete st.sel[it.id]; renderFoot(); } }); chk.checked = !!st.sel[it.id];
      var gt = suCo(it) ? h('span', { 'class': 'gt', text: 'Quan trọng: ' + phanLoai(it).muc + '\n' + so(giaCua([it]).tong) + ' token\n≈ ' + so(giaCua([it]).vnd) + ' đ (ước tính)' }) : null;
      var meta = h('div', { 'class': 'meta' }, [h('span', { 'class': 'bd ' + lop(it), text: nhanBac(it) }), h('span', { text: U.fmtSize(it.size) }), it.mtime ? h('span', { text: new Date(it.mtime).toLocaleDateString('vi-VN') + ' ' + new Date(it.mtime).toTimeString().slice(0, 5) }) : null, it.score !== undefined && sk !== 'tot' ? h('span', { text: 'cứu ~' + it.score + '%' }) : null, a ? h('span', { text: a.nhan.replace(/ \(.*$/, '') }) : null, gt]);
      var c = h('div', { 'class': 'it m-' + lop(it) + (st.cur === it.id ? ' cur' : ''), onclick: function () { st.cur = it.id; st.tab = cay ? 'xem-truoc' : 'chan-doan'; render(); } }, [chk, th, h('div', { 'class': 'nm', title: it.name, text: cay ? U.baseOf(duongDan(it)) : it.name }), meta]);
      grid.appendChild(c);
    });
    if (l.length > 600) grid.appendChild(h('div', { 'class': 'empty', text: 'Hiện 600/' + l.length + ' mục đầu. Dùng bộ lọc/tìm kiếm để thu hẹp.' }));
  }
  var bytesCache = { id: 0, b: null };
  function withBytes(it, fn) { if (bytesCache.id === it.id) return fn(bytesCache.b); it.read().then(function (b) { bytesCache = { id: it.id, b: b }; fn(b); }); }
  function renderDetail() {
    var it = null; st.items.forEach(function (i) { if (i.id === st.cur) it = i; }); detail.className = 'detail noi' + (it ? ' on' : '');
    if (!it) { detail.innerHTML = ''; detail.kho = ''; return; }
    var kho = [it.id, st.tab, st.thumb, it.status, (it.rep || []).length, it.coBanGoc || ''].join('|'); if (detail.kho === kho) return; // đang quét: không vẽ lại khung đang xem
    var cuon = detail.cuaFile === it.id ? detail.scrollTop : 0; detail.cuaFile = it.id; detail.kho = ''; detail.innerHTML = '';
    var a = it.a; if (canDocLai(it)) { detail.appendChild(h('p', { text: 'Đang đọc lại từ thẻ/ổ…' })); dungLai(it).then(function (r) { it.rep = r; if (st.cur === it.id) renderDetail(); }, function (e) { detail.appendChild(h('p', { text: 'Không đọc được: ' + (e && e.message || e) })); }); return; }
    detail.appendChild(h('div', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start' }, [h('h3', { text: it.name }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { st.cur = null; render(); } })]));
    if (!a) { detail.appendChild(h('p', { text: it.status === 'loi' ? 'Không đọc được file: ' + it.err : 'Đang chờ phân tích…' })); return; }
    var vt = it.coBanGoc ? 'File này bị hỏng, nhưng trong cùng lô có sẵn bản NGUYÊN VẸN của chính nó (' + it.coBanGoc + '). Lấy bản đó là đủ, không mất gì.' : a.suckhoe === 'tot' && a.meta.saiDuoi ? 'File nguyên vẹn 100%, chỉ bị sai đuôi. Lấy bản đúng đuôi là mở được.' : a.suckhoe === 'tot' ? 'File này còn tốt, không cần sửa.' : a.suckhoe === 'nhe' ? 'File mở được nhưng có điểm cần lưu ý.' : a.suckhoe === 'hong' ? (it.rep && it.rep.length ? 'File bị hỏng nhưng ĐÃ tạo được bản khôi phục' + (it.partial ? ' (một phần)' : '') + ', độ tin cậy cao nhất ' + Math.max.apply(null, it.rep.map(function (o) { return o.tin; })) + '%.' : 'File bị hỏng và công cụ chưa tạo được bản sửa tự động. Xem gợi ý bên dưới.') : 'Không cứu được từ chính file này. Xem gợi ý nơi khác có thể còn bản tốt.';
    detail.appendChild(h('div', { 'class': 'meta' }, [h('span', { text: a.nhan + (a.chiTietLoai ? ' – ' + a.chiTietLoai : '') }), h('span', { text: U.fmtSize(it.size) }), a.sha256 ? h('span', { title: 'SHA-256 file gốc', text: 'SHA-256 ' + a.sha256.slice(0, 16) + '…' }) : null]));
    detail.appendChild(h('div', { 'class': 'verdict ' + (it.score === undefined ? CLS[a.suckhoe] : { tot: 'tot', kq: 'kq', mp: 'mp', kc: 'kc' }[KP.bac(it.score).id]), text: (it.score === undefined ? '' : KP.bac(it.score).ten + ' (cứu ~' + it.score + '%). ') + vt }));
    if (suCo(it)) { var q = phanLoai(it); detail.appendChild(h('div', { 'class': 'tom' }, [h('p', { text: 'Mức quan trọng: ' + q.muc + ' (' + q.ly + '; đoán theo loại file).' }), h('p', { text: 'Khả năng cứu: ' + nhanBac(it) + (it.score !== undefined ? ' (~' + it.score + '%)' : '') + '. Độ khó: ' + KP.moPhong.doKho(a, { matByte: it.matByte, daXoa: it.carved }).ten + '.' }), h('p', { text: 'Nếu giao AI mày mò cứu: ' + chuGia(giaCua([it])) + '.' }), h('p', { 'class': 'note', text: QUY })])); }
    detail.appendChild(h('button', { 'class': 'btn', text: 'Gửi Claude xem (ca khó)', onclick: function () { moClaude(it); } }));
    var tabs = h('div', { 'class': 'tabs' }); [['chan-doan', 'Chẩn đoán'], ['xem-truoc', 'Xem trước'], ['hex', 'Hex'], ['bao-cao', 'Báo cáo']].forEach(function (t) { tabs.appendChild(h('button', { 'class': st.tab === t[0] ? 'on' : '', text: t[1], onclick: function () { st.tab = t[0]; renderDetail(); } })); }); detail.appendChild(tabs);
    var body = h('div'); detail.appendChild(body); detail.kho = kho; setTimeout(function () { detail.scrollTop = cuon; }, 0);
    if (st.tab === 'chan-doan') {
      var ul = h('ul', { 'class': 'fd' }); a.findings.forEach(function (f) { ul.appendChild(h('li', { 'class': f.nivel }, [h('span', { 'class': 'ic', text: { loi: '✕', 'canh-bao': '!', ok: '✓', info: 'i' }[f.nivel] }), h('div', null, [h('b', { text: f.tieuDe }), f.chiTiet ? h('small', { text: f.chiTiet }) : null])])); }); body.appendChild(ul);
      if (a.meta && a.meta.ransomware) body.appendChild(h('div', { 'class': 'verdict kc', html: '<b>Nghi ransomware – làm theo thứ tự:</b><ol style="margin:6px 0 0 18px">' + KP.ransom.huongDan().map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' }));
      if (it.actions && it.actions.length) { body.appendChild(h('h4', { text: 'Công cụ đã làm gì (trên bản sao)' })); body.appendChild(h('ul', { 'class': 'fd' }, it.actions.map(function (x) { return h('li', null, [h('span', { 'class': 'ic', text: '›' }), h('div', { text: x })]); }))); }
      if (it.khongVa) body.appendChild(h('div', { 'class': 'note', text: it.khongVa }));
      if (a.huongKhac && a.huongKhac.length) { body.appendChild(h('h4', { text: 'Nơi khác có thể còn bản tốt' })); body.appendChild(h('ul', { 'class': 'fd' }, a.huongKhac.map(function (x) { return h('li', null, [h('span', { 'class': 'ic', text: '•' }), h('div', { text: x })]); }))); }
      if (it.rep && it.rep.length) { body.appendChild(h('h4', { text: 'Kết quả khôi phục' })); it.rep.forEach(function (o) { body.appendChild(h('div', { 'class': 'it', style: 'cursor:default;flex-direction:row;align-items:center;margin-bottom:6px;gap:10px' }, [h('div', { style: 'flex:1;min-width:0' }, [h('div', { 'class': 'nm', text: tenRa(o.name) }), h('div', { 'class': 'meta', text: o.mota + ' · ' + U.fmtSize(o.bytes.length) + ' · tin cậy ' + o.tin + '%' })]), h('button', { 'class': 'btn pri', text: 'Xem', onclick: function () { moXem(o.name, o.bytes, o.mota); } }), h('button', { 'class': 'btn', text: 'Tải về', onclick: function () { download(tenRa(o.name), o.bytes); } })])); }); var dau = it.rep[0]; body.appendChild(h('button', { 'class': 'btn', text: 'Thẻ trình chiếu ca này', onclick: function () { moThe(it); } })); body.appendChild(h('h4', { text: 'Nội dung cứu được: ' + dau.name })); body.appendChild(xemNoiDung(dau.name, dau.bytes)); }
    } else if (st.tab === 'xem-truoc') {
      if (!st.thumb) { body.appendChild(h('p', { 'class': 'note', text: 'Xem trước đang TẮT. Bật lại ở thanh công cụ phía trên.' })); body.appendChild(h('button', { 'class': 'btn', text: 'Bật xem trước', onclick: function () { st.thumb = true; save(); render(); } })); }
      else {
        var pv = h('div', { 'class': 'pv' });
        function fig(mime, bytes, cap) { var u = URL.createObjectURL(new Blob([bytes], { type: mime })); var f = h('figure', null, [mime === 'application/pdf' ? h('embed', { src: u, type: mime }) : mime.indexOf('image/') === 0 ? h('img', { src: u, alt: cap }) : h('div', { text: '(không xem được)' }), h('figcaption', { text: cap })]); return f; }
        if (it.pv && it.pv.bytes) pv.appendChild(fig(it.pv.mime, it.pv.bytes, 'File gốc' + (it.pv.note ? ' – ' + it.pv.note : '')));
        else {
          var oChu = h('div', { text: 'Đang đọc ảnh…' }), oAnh = h('figure', null, [oChu]); pv.appendChild(oAnh);
          var khong = function () { oChu.textContent = 'Không lấy được ảnh từ file này: loại file không có ảnh xem trước, hoặc phần chứa ảnh đã hỏng.'; };
          if (it.size > 700 * 1048576) khong(); else withBytes(it, function (bb) {
            var p = KP.preview(bb, KP.analyze(bb, U.baseOf(it.name), { boQuaHash: true })); if (!p || !p.bytes) return khong();
            oAnh.replaceWith(fig(p.mime, U.copy(p.bytes), 'File gốc' + (p.ghiChu ? ' – ' + p.ghiChu : '')));
          });
        }
        body.appendChild(pv);
        (it.rep || []).forEach(function (o) { body.appendChild(h('h4', { text: 'Bản khôi phục: ' + o.name + ' (tin cậy ' + o.tin + '%)' })); body.appendChild(xemNoiDung(o.name, o.bytes)); });
        if (!(it.rep || []).length && it.size <= 100 * 1048576 && a.loai !== 'raw' && a.loai !== 'tif') { var cho = h('div'); body.appendChild(h('h4', { text: 'Nội dung file' })); body.appendChild(cho); withBytes(it, function (bb) { cho.appendChild(xemNoiDung(U.baseOf(it.name), bb)); }); }
      }
    } else if (st.tab === 'hex') {
      var pre = h('pre', { text: 'Đang đọc…' }), off = h('input', { type: 'number', min: 0, value: 0, style: 'width:120px', 'class': '' }), go = function () { var o = Math.max(0, +off.value || 0); it.file ? it.file.slice(o, o + 1024).arrayBuffer().then(function (x) { pre.textContent = KP.hexdump(new Uint8Array(x), 0, 1024).replace(/^(\w{8})/gm, function (m) { return ('00000000' + (parseInt(m, 16) + o).toString(16).toUpperCase()).slice(-8); }); }) : withBytes(it, function (b) { pre.textContent = KP.hexdump(b, o, 1024); }); };
      body.appendChild(h('div', { 'class': 'bar', style: 'margin-bottom:8px' }, [h('span', { text: 'Bắt đầu từ byte' }), off, h('button', { 'class': 'btn', text: 'Xem', onclick: go }), h('button', { 'class': 'btn', text: '256 byte cuối', onclick: function () { off.value = Math.max(0, it.size - 256); go(); } })])); body.appendChild(pre); go();
    } else {
      var md = KP.report(a, Object.assign(it.rep ? it.rep.slice() : [], { actions: it.actions || [], partial: it.partial })); body.appendChild(h('div', { 'class': 'rep', text: md }));
      body.appendChild(h('div', { style: 'margin-top:8px;display:flex;gap:8px' }, [h('button', { 'class': 'btn pri', text: 'Tải báo cáo (.md)', onclick: function () { download(U.stem(it.name) + '.bao-cao.md', U.utf8(md)); } }), h('button', { 'class': 'btn', text: 'Sao chép', onclick: function () { try { navigator.clipboard.writeText(md); } catch (e) { } } })]));
    }
  }
  /* Làm mới = tải lại trang: dừng hết việc đang chạy, xóa kết quả đang hiện, về màn hình đầu. Không đụng file nào. */
  function nutLamMoi() {
    var chac = false, o = h('button', { 'class': 'btn', text: 'Làm mới', title: 'Xóa kết quả đang hiện để nạp file / quét lại', onclick: function () {
      if (st.items.length && !chac) { chac = true; o.textContent = 'Bấm lần nữa: bỏ kết quả chưa lưu'; return; }
      location.reload(); } });
    return o;
  }
  // ---- chân trang: hành động hàng loạt ----
  function renderFoot() {
    foot.innerHTML = ''; var n = Object.keys(st.sel).length, vis = visible();
    foot.appendChild(h('button', { 'class': 'btn', text: 'Chọn hết đang hiện', onclick: function () { visible().forEach(function (i) { st.sel[i.id] = 1; }); render(); } }));
    foot.appendChild(h('button', { 'class': 'btn', text: '↑ Lên đầu', onclick: function () { root.scrollIntoView({ behavior: 'smooth' }); } })); foot.appendChild(nutLamMoi()); foot.appendChild(h('button', { 'class': 'btn', text: 'Bỏ chọn', onclick: function () { st.sel = {}; render(); } }));
    foot.appendChild(h('button', { 'class': 'btn', text: 'Chọn mọi file cần sửa', onclick: function () { st.items.forEach(function (i) { if (i.a && (i.a.suckhoe === 'hong' || i.a.suckhoe === 'nhe' || i.a.suckhoe === 'khong-cuu') && i.rep && i.rep.length) st.sel[i.id] = 1; }); render(); } }));
    foot.appendChild(h('span', { 'class': 'sp note', text: n ? n + ' file đã chọn' : 'Không tích = lưu tất cả' }));
    if (st.busy || running) foot.appendChild(h('button', { 'class': 'btn', text: 'Dừng', onclick: function () { st.stop = true; } }));
    foot.appendChild(h('label', { 'class': 'note', title: 'Bật: file khôi phục nằm đúng thư mục con như file gốc. Tắt: gom hết vào một thư mục.' }, [h('input', { type: 'checkbox', checked: st.giuCauTruc !== false, onchange: function (e) { st.giuCauTruc = !!e.target.checked; } }), document.createTextNode(' Giữ đúng cấu trúc thư mục gốc')]));
    var oChu = h('input', { type: 'checkbox', onchange: function (e) { st.chu = !!e.target.checked; save(); render(); } }); oChu.checked = !!st.chu;
    foot.appendChild(h('label', { 'class': 'note', title: 'Tắt: file lưu ra giữ nguyên tên gốc. Bật: thêm chữ .khoi-phuc trước đuôi.' }, [oChu, document.createTextNode(' Thêm chữ “khoi-phuc” vào tên')]));
    if (st.tinLuu) foot.appendChild(h('b', { 'class': 'note tinluu', style: 'flex-basis:100%', text: st.tinLuu }));
    foot.appendChild(h('button', { 'class': 'btn pri', disabled: !st.items.length || !!st.dangLuu || (!n && !dangLoc() && (!!running || st.busy)), text: n ? 'Lưu ' + n + ' file đã chọn…' : dangLoc() ? 'Lưu ' + vis.length + ' file đang lọc…' : 'Lưu tất cả vào thư mục…', onclick: saveSelected }));
    foot.appendChild(h('button', { 'class': 'btn', disabled: !st.items.length || !!st.dangLuu || (!n && !dangLoc() && (!!running || st.busy)), text: 'Tải 1 gói .zip', onclick: zipSelected }));
    foot.appendChild(h('button', { 'class': 'btn', disabled: !st.items.length, text: 'Báo cáo tổng (.md)', onclick: function () { download('bao-cao-tong.md', U.utf8(summaryMd())); } }));
  }
  function summaryMd() { var sv = surveyWarn(), L = ['# Báo cáo tổng – Khôi phục file', '', 'Công cụ ' + KP.VERSION + ' · ' + new Date().toLocaleString('vi-VN') + ' · ' + st.items.length + ' file', '', sv.alarm ? '> **CẢNH BÁO RANSOMWARE:** ' + sv.rn + '/' + sv.n + ' file có dấu hiệu bị mã hóa. Ngắt mạng, ngừng ghi lên ổ, làm theo hướng dẫn trong từng file.' : '', sv.zero ? '> Có ' + sv.zero + ' file toàn số 0 / 0 KB (không còn dữ liệu trong file đó).' : '', '', '| File | Loại thật | Cỡ | Tình trạng | Cứu ước tính | Bản khôi phục |', '|---|---|---|---|---|---|']; st.items.forEach(function (i) { var a = i.a; L.push('| ' + i.name + ' | ' + (a ? a.nhan : '?') + ' | ' + U.fmtSize(i.size) + ' | ' + (a ? nhanBac(i) : i.status === 'loi' ? 'Lỗi đọc: ' + String(i.err || '').replace(/[|\n\r]+/g, ' ').slice(0, 200) : '?') + ' | ' + (i.score !== undefined ? i.score + '%' : '') + ' | ' + (i.rep || []).map(function (o) { return o.name; }).join(', ') + ' |'); }); L.push('', 'File gốc không bị ghi/sửa. Độ tin cậy là ước lượng của công cụ.'); return L.join('\n'); }
  function chosen() { var c = st.items.filter(function (i) { return st.sel[i.id]; }); return c.length ? c : dangLoc() ? visible() : st.items.slice(); } // không tích gì = lưu tất cả (hoặc đúng phần đang lọc), đúng cây thư mục
  /* LƯU RA CHỈ FILE MỚI ĐÃ KHÔI PHỤC: tên gốc + đuôi đúng, dùng được ngay. Không chép lại file hỏng, không kèm báo cáo/bản phụ (báo cáo có nút riêng).
     Ghi vào thư mục mới nên không đè lên file gốc. */
  var PHU = /\.(xem-truoc|thu-nho|anh-nhung|anh-gop|van-ban)/;
  function packFor(it, cb) { // [{path, bytes}]
    var nm = it.name.replace(/^(\[[^\]]*\] )+/, ''), tim = /^tim-duoc-/.test(U.baseOf(nm)), base = U.baseOf(nm), rep = it.rep || [];
    if (canDocLai(it)) return dungLai(it).then(function (r) { var cu = it.rep; it.rep = r; packFor(it, cb); it.rep = cu; }, function () { cb([]); });
    var dir = tim ? '_khong-ro-vi-tri/' : (st.giuCauTruc !== false && nm.indexOf('/') >= 0 ? nm.replace(/\/[^\/]*$/, '/') : '');
    var duoi = function (n) { var m = /\.([^.]+)$/.exec(n); return m ? m[1] : ''; };
    var ten = function (o) { var e = duoi(o.name), goc = duoi(base); var than = goc ? base.slice(0, -goc.length - 1) : base; if (st.chu) return than + '.khoi-phuc' + (e ? '.' + e : ''); return goc.toLowerCase() === e.toLowerCase() ? base : than + (e ? '.' + e : ''); };
    var chinh = rep.filter(function (o) { return !PHU.test(o.name); });
    if (chinh.length) { var best = chinh.slice().sort(function (x, y) { return y.tin - x.tin; })[0]; return cb([{ path: dir + ten(best), bytes: best.bytes }]); }
    if (rep.length) return cb(rep.map(function (o) { return { path: dir + tenRa(o.name), bytes: o.bytes }; })); // chỉ còn ảnh/chữ trích ra: giữ tên để không tưởng là file đầy đủ
    // chưa sửa được nhưng vẫn là dữ liệu dùng được: file tốt/lưu ý, file quá lớn chưa chấm, file vớt từ ổ (đó chính là thứ cứu được)
    if (khongLuu(it)) return cb([]);
    if (!it.a || it.a.suckhoe === 'tot' || it.a.suckhoe === 'nhe' || it.score === undefined || (it.carved && it.a.suckhoe !== 'khong-cuu')) return it.read().then(function (b) { cb([{ path: dir + base, bytes: b }]); }, function () { cb([]); });
    cb([]); // file hỏng mà chưa cứu được gì: không chép
  }
  // done(số file bỏ qua). Hai file ra cùng đường dẫn thì thêm (2), (3)…
  function eachChosen(fn, done) { var l = chosen(), i = 0, boQua = 0, co = {}, ten = [];
    function khacTen(f) { var k = f.path.toLowerCase(), n = 1, p = f.path; while (co[p.toLowerCase()]) { n++; p = /\.[^.\/]+$/.test(f.path) ? f.path.replace(/(\.[^.\/]+)$/, ' (' + n + ')$1') : f.path + ' (' + n + ')'; } co[p.toLowerCase()] = 1; return { path: p, bytes: f.bytes }; }
    (function nx() { if (i >= l.length) { markRec(l); if (!ten.length) return done(boQua);
      var ds = { path: '_khong-cuu-duoc.txt', bytes: U.utf8('\ufeffCác file chưa cứu được nên KHÔNG chép ra (file gốc trên thẻ/ổ không bị đụng):\r\n' + ten.join('\r\n') + '\r\n') };
      var xong = function () { done(boQua); }; return void Promise.resolve(fn([khacTen(ds)])).then(xong, xong); } showProg(i / l.length, 'Đang chuẩn bị ' + (i + 1) + '/' + l.length + '…'); var it = l[i++]; packFor(it, function (fs) { if (!fs.length) { boQua++; ten.push(it.name); } var tiep = function () { setTimeout(nx, 0); }; Promise.resolve(fn(fs.map(khacTen))).then(tiep, tiep); }); })(); } // chờ ghi xong mới đọc file kế (đỡ tốn bộ nhớ)
  // thông báo lưu nằm riêng ở chân trang để dòng "Đang phân tích…" không đè mất
  function baoLuu(t, dang) { st.dangLuu = !!dang; st.tinLuu = t; status.textContent = t; renderFoot(); }
  function boQuaChu(n) { return n ? ' ' + n + ' file chưa cứu được gì nên không chép (danh sách: _khong-cuu-duoc.txt).' : ''; }
  function zipSelected() { var all = []; baoLuu('Đang đọc file để đóng gói… (việc quét tạm chờ)', true); eachChosen(function (fs) { all = all.concat(fs); }, function (bo) { showProg(null); if (!all.length) { baoLuu('Không có file nào để lưu.' + boQuaChu(bo)); return; } try { var items = all.map(function (f) { return { name: f.path, method: 0, raw: f.bytes, usize: f.bytes.length, crc: U.crc32(f.bytes) }; }); download('khoi-phuc-' + new Date().toISOString().slice(0, 10) + '.zip', KP.zip.writeZip(items)); baoLuu('Đã tạo gói zip có ' + all.length + ' file đã khôi phục.' + boQuaChu(bo)); } catch (e) { baoLuu('Gói quá lớn để nén trong bộ nhớ (' + (e && e.message || e) + '). Dùng nút Lưu vào thư mục.'); } }); }
  function saveSelected() {
    if (!window.showDirectoryPicker) { status.textContent = 'Trình duyệt này không cho chọn thư mục để ghi: dùng "Tải 1 gói .zip" hoặc mở bằng Chrome/Edge.'; return; }
    window.showDirectoryPicker({ mode: 'readwrite' }).then(function (dir) {
      baoLuu('Đang lưu… (việc quét tạm chờ, đừng đóng app)', true);
      var stamp = 'khoi-phuc-' + new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16), saved = 0;
      return dir.getDirectoryHandle(stamp, { create: true }).then(function (root2) {
        function put(path, bytes) { var parts = path.split('/').filter(Boolean).map(function (s) { return s.replace(/[<>:"|?*\\]/g, '_'); }), fn = parts.pop(); var p = Promise.resolve(root2); parts.forEach(function (d) { p = p.then(function (h2) { return h2.getDirectoryHandle(d, { create: true }); }); }); return p.then(function (d2) { return d2.getFileHandle(fn, { create: true }).then(function (fh) { return fh.createWritable().then(function (w) { return w.write(bytes).then(function () { return w.close(); }); }); }); }); }
        var queue = Promise.resolve();
        eachChosen(function (fs) { fs.forEach(function (f) { queue = queue.then(function () { if (f.path !== '_khong-cuu-duoc.txt') saved++; return put(f.path, f.bytes); }); }); return queue; }, function (bo) { queue = queue.then(function () { showProg(null); baoLuu('Đã lưu ' + saved + ' file đã khôi phục vào thư mục "' + stamp + '" (file gốc không bị đụng).' + boQuaChu(bo)); }, function (e) { showProg(null); baoLuu('Lưu bị lỗi sau ' + saved + ' file: ' + e.message); }); });
      });
    }).catch(function (e) { if (e && e.name !== 'AbortError') baoLuu('Không lưu được: ' + e.message); });
  }
  // tên đưa ra ngoài: mặc định giữ tên gốc, không chèn ".khoi-phuc" (file đã nằm trong thư mục khôi phục riêng)
  function tenRa(n) { return st.chu ? n : n.replace(/\.khoi-phuc(?=[.\-]|$)/, ''); }
  function download(name, bytes) { var u = URL.createObjectURL(new Blob([bytes])), a = h('a', { href: u, download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 2000); }
  // màn hình chính của app: chưa có file, chưa quét thì chỉ hiện các ô lớn "Bạn bị gì?"
  function nha() { root.classList.toggle('nha', root.classList.contains('laapp') && !st.items.length && !st.busy && diskEl.style.display === 'none'); }
  function render() { nha(); renderSide(); renderBar(); renderCuu(); renderList(); renderDetail(); renderFoot(); if (!running && !st.busy) updateStatus(); }

  // ---- chế độ app (có máy chủ cục bộ do launcher mở) ----
  function appMode() {
    if (!/^https?:$/.test(location.protocol) || location.hostname.indexOf('claude') >= 0) return;
    var ctl = new AbortController(); setTimeout(function () { ctl.abort(); }, 800);
    fetch('/api/ping', { signal: ctl.signal }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.app) return; appBar.classList.add('on');
      root.classList.add('laapp'); document.body.classList.add('kpnen'); nha();
      appBar.appendChild(h('span', { html: '<b>App Windows</b> · phiên bản ' + esc(j.version) }));
      var out = h('span', { 'class': 'note' });
      var TAT = 'Phần chạy nền của app đã tắt (không phải lỗi mạng). Đóng cửa sổ này rồi mở lại app: lúc mở app tự cập nhật.';
      appBar.appendChild(h('button', { 'class': 'btn pri', text: 'Cập nhật', onclick: function () { out.textContent = 'Đang kiểm tra bản mới trên GitHub…'; fetch('/api/update', { method: 'POST', headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text(); }).then(function (t) { var u; try { u = JSON.parse(t); } catch (e) { u = { thongBao: 'Chưa cập nhật được. App báo: ' + t }; } out.textContent = u.thongBao || t; if (u.canTaiLai) setTimeout(function () { location.reload(); }, 1200); }, function () { out.textContent = TAT; }); } }));
      window.addEventListener('pagehide', function () { if (navigator.sendBeacon) navigator.sendBeacon('/api/thoat?t=' + j.token); });
      appBar.appendChild(h('button', { 'class': 'btn', text: 'Làm mới', title: 'Về màn hình đầu để nạp file / quét lại, không cần tắt app', onclick: function () { if (!st.items.length || this.chac) return location.reload(); this.chac = 1; this.textContent = 'Bấm lần nữa: bỏ kết quả chưa lưu'; } }));
      var sk = null; // chỉ một khung sức khỏe, bấm lại thì thay khung cũ
      appBar.appendChild(h('button', { 'class': 'btn', text: 'Kiểm tra sức khỏe ổ đĩa', onclick: function () { out.textContent = 'Đang đọc thông tin ổ (chỉ đọc)…'; fetch('/api/he-thong', { headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text(); }).then(function (t) { out.textContent = ''; if (sk) sk.remove(); var d = sk = h('div', { 'class': 'detail on' }, [h('h3', { text: 'Sức khỏe ổ đĩa (đọc bằng Windows, không ghi gì)' }), h('div', { 'class': 'rep', text: t }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { d.remove(); } })]); bodyEl.insertBefore(d, main); }, function () { out.textContent = 'Không đọc được.'; }); } }));
      var mat = h('span', { 'class': 'note' }); setInterval(function () { fetch('/api/ping').then(function () { mat.textContent = ''; }, function () { mat.textContent = TAT; }); }, 5000); appBar.appendChild(mat);
      oQuet(j);
      appBar.appendChild(out);
    }, function () { });
  }
  // ô số 2 trong app: thiếu quyền thì có nút mở lại; đủ quyền thì liệt kê ổ ngay trong ô (bấm lại không chồng thêm khung)
  function oQuet(j) {
    var bao = h('p', { 'class': 'note' }), ds = h('div', {}); quet.innerHTML = '';
    if (j.quanTri === false) quet.appendChild(h('p', { 'class': 'note', html: '<b>Chưa đủ quyền:</b> đọc ổ thật cần quyền Quản trị. Bấm nút dưới rồi chọn <b>Yes</b>. App chỉ đọc, không ghi gì lên ổ.' }));
    if (j.quanTri === false) quet.appendChild(h('button', { 'class': 'btn pri', text: 'Mở lại với quyền Quản trị', onclick: function () { bao.textContent = 'Đang hỏi Windows… (bấm Yes)'; fetch('/api/quan-tri', { method: 'POST', headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.json(); }).then(function (u) { bao.textContent = u.thongBao; }, function () { bao.textContent = 'Không gọi được app. Đóng app rồi bấm đôi Chay-voi-quyen-Quan-tri.bat.'; }); } }));
    else quet.appendChild(h('button', { 'class': 'btn pri', text: 'Quét ổ đĩa / thẻ nhớ', onclick: function () {
      bao.textContent = 'Đang liệt kê ổ…'; ds.innerHTML = '';
      fetch('/api/o-dia', { headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error(t); return JSON.parse(t); }); }).then(function (l) {
        l = [].concat.apply([], [].concat(l)).filter(function (d) { return d && d.dev; });
        ds.innerHTML = ''; // bấm nhiều lần: kết quả sau thay kết quả trước
        if (!l.length) { bao.textContent = 'Windows không trả về ổ nào. Cắm lại thẻ/ổ rồi bấm lại; nếu vẫn trống, đóng app và bấm đôi Chay-voi-quyen-Quan-tri.bat.'; return; }
        bao.textContent = 'Chọn ổ để quét (không ghi gì lên ổ). Lưu file cứu được sang ổ KHÁC.';
        l.forEach(function (d) { ds.appendChild(h('div', { 'class': 'kpd' }, [h('button', { 'class': 'btn pri', text: 'Quét', onclick: function () { diskLive(d, j.token); } }), h('span', { text: (d.ten || 'Ổ không tên') + ' · ' + (d.size > 0 ? U.fmtSize(d.size) : 'không rõ dung lượng') + ' · ' + d.dev })])); });
      }).catch(function (e) { bao.textContent = e instanceof TypeError ? 'Phần chạy nền của app đã tắt. Đóng cửa sổ này rồi mở lại app.' : 'Không liệt kê được ổ: ' + e.message; });
    } }));
    quet.appendChild(bao); quet.appendChild(ds);
  }
  function diskLive(d, tok) {
    var rd1 = function (o, n) { return fetch('/api/doc?d=' + encodeURIComponent(d.dev) + '&off=' + o + '&len=' + n, { headers: { 'X-KP-Token': tok } }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }); };
    var PC = 8 * 1048576, rd = function (o, n) { if (n <= PC) return rd1(o, n); var out = new Uint8Array(n), p = 0; return (function nx() { if (p >= n) return Promise.resolve(out); var m = Math.min(PC, n - p), at = p; return rd1(o + at, m).then(function (u) { out.set(u, at); p += m; if (u.length < m) { p = n; return out.subarray(0, at + u.length); } return nx(); }); })(); }; // launcher chỉ cho đọc <= 16 MB mỗi lần
    diskFirst({ name: d.ten + ' (' + d.dev + ')', size: d.size, slice: function (a, b2) { return { arrayBuffer: function () { return rd(a, b2 - a).then(function (u) { return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }); } }; } });
  }
  render(); secRender(); if (SEC.unlocked()) armIdle(); if (opts.app !== false) appMode();
  return { add: addFiles, state: st };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

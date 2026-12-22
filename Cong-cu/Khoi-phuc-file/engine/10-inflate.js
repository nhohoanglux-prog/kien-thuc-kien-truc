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

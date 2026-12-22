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

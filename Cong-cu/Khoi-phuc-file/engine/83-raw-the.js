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

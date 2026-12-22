// Kiểm ghép file phân mảnh: ảnh ổ giả cluster 4K, 2–4 mảnh, file khác xen giữa, hạt cố định.
// Đạt khi: 0 kết quả sai (SHA-256 khác gốc), file liền mạch không bị ghép. Dùng: node kiem-ghep-manh.js [MB nền lớn, mặc định 100] [số ca]
var zlib = require('zlib'), KP = require('../cli/nap.js')(), U = KP.util, crypto = require('crypto');
var MB = +process.argv[2] || 100, SOCA = +process.argv[3] || 60, CL = 4096;
var seed = 12345;
function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function rint(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function noise(n) { var b = Buffer.alloc(n), x = (rnd() * 4294967295 >>> 0) || 1, i; for (i = 0; i < n; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; b[i] = x & 255; } return b; }
function text(n) { var w = ['tường', 'cột', 'dầm', 'sàn', 'mái', 'cửa', 'lam', 'bê tông', 'gạch', 'kính'], s = [], l = 0; while (l < n) { var t = w[rint(0, 9)] + rint(0, 99999) + ' '; s.push(t); l += Buffer.byteLength(t); } return Buffer.from(s.join('')).subarray(0, n); }
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };
function chunk(type, data) { var h = Buffer.alloc(8); h.writeUInt32BE(data.length, 0); h.write(type, 4); var c = Buffer.alloc(4); c.writeUInt32BE(U.crc32(Buffer.concat([h.subarray(4), data]))); return Buffer.concat([h, data, c]); }
function png(idatSize) {
  var w = rint(80, 300), h = rint(80, 300), ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  var raw = noise((w * 3 + 1) * h); for (var y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
  var z = zlib.deflateSync(raw), p = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih)];
  for (var i = 0; i < z.length; i += idatSize) p.push(chunk('IDAT', z.subarray(i, i + idatSize)));
  p.push(chunk('IEND', Buffer.alloc(0))); return Buffer.concat(p);
}
function zip(names, big, prefix) {
  var parts = [], cd = [], off = prefix ? prefix.length : 0; if (prefix) parts.push(prefix);
  names.forEach(function (n, k) {
    var data = k % 3 === 0 ? noise(rint(2000, big)) : text(rint(2000, big * 3)), m = k % 3 === 0 ? 0 : 8, comp = m ? zlib.deflateRawSync(data) : data, nm = Buffer.from(n), crc = U.crc32(data);
    var lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034B50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(m, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
    var c = Buffer.alloc(46); c.writeUInt32LE(0x02014B50, 0); c.writeUInt16LE(20, 6); c.writeUInt16LE(m, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    parts.push(lh, nm, comp); cd.push(c, nm); off += 30 + nm.length + comp.length;
  });
  var dir = Buffer.concat(cd), e = Buffer.alloc(22); e.writeUInt32LE(0x06054B50, 0); e.writeUInt16LE(names.length, 8); e.writeUInt16LE(names.length, 10); e.writeUInt32LE(dir.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([dir, e]));
}
var SKPH = Buffer.concat([Buffer.from([0xFF, 0xFE, 0xFF, 0x0E]), Buffer.from('SketchUp Model', 'utf16le'), noise(60)]);
function taoFile(k) {
  switch (k % 6) {
    case 0: return { t: 'png IDAT 8K', d: png(8192) };
    case 1: return { t: 'png IDAT 64K', d: png(65536) };
    case 2: return { t: 'png 1 IDAT', d: png(1 << 30) };
    case 3: return { t: 'docx', d: zip(['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/media/a.bin', 'word/styles.xml'], 20000) };
    case 4: return { t: '3mf', d: zip(['3D/3dmodel.model', '[Content_Types].xml', 'Metadata/t.png'], 80000) };
    default: return { t: 'skp (zip có đầu SKP, giả lập)', d: zip(['model.dat', 'meta.xml', 'document.xml'], 40000, SKPH) };
  }
}
/* đặt file vào ảnh: chia nf mảnh theo cluster, chen rác/file khác giữa các mảnh */
function manhHoa(d, nf) {
  var nc = Math.ceil(d.length / CL); nf = Math.min(nf, nc); var cut = {}; while (Object.keys(cut).length < nf - 1) cut[rint(1, nc - 1)] = 1;
  var moc = [0].concat(Object.keys(cut).map(Number).sort(function (a, b) { return a - b; })).concat([nc]), out = [];
  for (var i = 0; i + 1 < moc.length; i++) {
    out.push(pad(d.subarray(moc[i] * CL, Math.min(d.length, moc[i + 1] * CL))));
    if (i + 2 < moc.length) { var kieu = rint(0, 3), g = rint(1, 40) * CL; out.push(pad(kieu === 0 ? noise(g) : kieu === 1 ? text(g) : kieu === 2 ? Buffer.alloc(g) : png(8192))); }
  }
  return Buffer.concat(out);
}
function pad(x) { return Buffer.concat([x, Buffer.alloc((CL - x.length % CL) % CL)]); }
function chayAnh(img) { var u = new Uint8Array(img.buffer, img.byteOffset, img.length), v = KP.ghepManh.taoViec(u, { thoiGian: 6e5 }), t = Date.now(), maxB = 0; while (true) { var a = Date.now(), x = v.buoc(50); maxB = Math.max(maxB, Date.now() - a); if (x) break; } return { kq: v.ketQua, ms: Date.now() - t, buocMax: maxB, hetGio: v.hetGio, u: u }; }

var tong = {}, sai = 0, ms = 0, buocMax = 0;
for (var k = 0; k < SOCA; k++) {
  var f = taoFile(k), nf = 2 + (Math.floor(k / 6) % 3), body = manhHoa(f.d, nf);
  var img = Buffer.concat([noise(8192), body, noise(8192)]), before = sha(img), R = chayAnh(img);
  if (sha(img) !== before) { console.log('LỖI: mảng đầu vào bị sửa'); process.exit(1); }
  var want = sha(f.d), dung = 0;
  R.kq.forEach(function (r) {
    var x = KP.carveExtract(R.u, r), h = sha(x.bytes);
    if (r.offset === 8192 && h === want) dung = 1;
    else { // file xen giữa (png) liền mạch không được phép xuất hiện; mọi kết quả khác là SAI
      sai++; console.log('SAI ca', k, f.t, nf, r.offset, r.length, f.d.length);
    }
  });
  var key = f.t + ' | ' + nf + ' mảnh'; tong[key] = tong[key] || [0, 0]; tong[key][0] += dung; tong[key][1]++; ms += R.ms; buocMax = Math.max(buocMax, R.buocMax);
}
var d = 0, n = 0, theoLoai = {};
Object.keys(tong).sort().forEach(function (k) { var t = k.split(' | ')[0]; theoLoai[t] = theoLoai[t] || [0, 0]; theoLoai[t][0] += tong[k][0]; theoLoai[t][1] += tong[k][1]; d += tong[k][0]; n += tong[k][1]; });
Object.keys(theoLoai).forEach(function (t) { console.log(t + ': khớp SHA-256 ' + theoLoai[t][0] + '/' + theoLoai[t][1]); });
for (var nf2 = 2; nf2 <= 4; nf2++) { var a = 0, b2 = 0; Object.keys(tong).forEach(function (k) { if (k.indexOf('| ' + nf2 + ' ') >= 0) { a += tong[k][0]; b2 += tong[k][1]; } }); console.log(nf2 + ' mảnh: ' + a + '/' + b2); }
console.log('TỔNG: ' + d + '/' + n + ' = ' + (100 * d / n).toFixed(1) + '% | ghép SAI: ' + sai + ' | trung bình ' + Math.round(ms / n) + ' ms/ca | bước dài nhất ' + buocMax + ' ms');

// file liền mạch: không được ghép, carve thường giữ nguyên
var lm = [], chen = [noise(8192)]; for (k = 0; k < 24; k++) { var f2 = taoFile(k); lm.push(f2.d); chen.push(pad(f2.d), noise(rint(1, 8) * CL)); }
var img2 = Buffer.concat(chen), R2 = chayAnh(img2), u2 = R2.u;
var c1 = JSON.stringify(KP.carve(u2, { minKB: 1 })), c2 = JSON.stringify(KP.carve(u2, { minKB: 1, ghepManh: true }));
console.log('24 file liền mạch: số ghép = ' + R2.kq.length + ' | kết quả carve không đổi: ' + (c1 === c2));
// file hỏng (đổi 1 byte) không được "ghép" ra
var hong = 0; for (k = 0; k < 12; k++) { var f3 = taoFile(k), bad = Buffer.from(f3.d); bad[rint(100, bad.length - 2000)] ^= 1; hong += chayAnh(Buffer.concat([noise(8192), pad(bad), noise(65536)])).kq.length; }
console.log('12 file bị đổi 1 byte: số ghép = ' + hong);

// ảnh lớn
var F = [], segs = []; for (k = 0; k < 12; k++) { var f4 = taoFile(k); F.push(f4); segs.push(manhHoa(f4.d, 2 + k % 3)); }
[MB].concat(MB < 500 ? [500] : []).forEach(function (mb) {
  var img3 = Buffer.alloc(mb * 1048576), khoi = noise(1048576); for (var i = 0; i < mb; i++) khoi.copy(img3, i * 1048576);
  var vt = [], buoc = Math.floor(mb * 1048576 / 13 / CL) * CL; segs.forEach(function (s, j) { var p = (j + 1) * buoc; s.copy(img3, p); vt[p] = sha(F[j].d); });
  var R3 = chayAnh(img3), ok = 0, s3 = 0; R3.kq.forEach(function (r) { if (vt[r.offset] === sha(KP.carveExtract(R3.u, r).bytes)) ok++; else s3++; });
  sai += s3; console.log('Ảnh ' + mb + ' MB, 12 file phân mảnh: đúng ' + ok + '/12, sai ' + s3 + ', ' + (R3.ms / 1000).toFixed(1) + ' s, hết giờ ' + R3.hetGio + ', bước dài nhất ' + R3.buocMax + ' ms');
});
if (sai || hong || R2.kq.length || c1 !== c2) { console.log('LỖI'); process.exit(1); }
console.log('ĐẠT');

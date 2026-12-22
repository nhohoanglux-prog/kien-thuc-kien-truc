// Ba kiểu hỏng người dùng đã thử thật: duoi- (chỉ đổi đuôi .abc), dau- (8 byte đầu thành 0), cut- (giữ 70% đầu).
// Mẫu tự tạo trong bộ nhớ. duoi- và dau- phải trả đúng nội dung gốc; cut- không được báo đủ 100%.
var fs = require('fs'), path = require('path'), zlib = require('zlib'), dir = path.join(__dirname, '..', 'engine');
fs.readdirSync(dir).sort().forEach(function (f) { if (/\.js$/.test(f)) require(path.join(dir, f)); });
var KP = globalThis.KP, loi = 0, dat = 0;
function ok(dk, ten) { if (dk) dat++; else { loi++; console.log('LỆCH', ten); } }
function png() { var w = 200, h = 100, raw = Buffer.alloc((w * 3 + 1) * h); for (var i = 0; i < raw.length; i++) if (i % (w * 3 + 1)) raw[i] = (i * 7919) % 251; function c(t, d) { var b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; } var ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 13, 10, 26, 10]), c('IHDR', ih), c('IDAT', zlib.deflateSync(raw)), c('IEND', Buffer.alloc(0))]); }
function stlNhiPhan(n) { var b = Buffer.alloc(84 + 50 * n); b.write('STL thu'); b.writeUInt32LE(n, 80); for (var i = 0; i < n; i++) { var o = 84 + 50 * i, x = 2500000 + i; [0, 0, 1, x, 0, 0, x + 2, 0, 0, x, 2, i % 3 ? 1 : 0].forEach(function (v, k) { b.writeFloatLE(v, o + 4 * k); }); } return b; }
function stlChu(n) { var s = 'solid MAU\n'; for (var i = 0; i < n; i++) { var x = 2500000 + i; s += ' facet normal 0 0 1\n  outer loop\n   vertex ' + x + ' 0 0\n   vertex ' + (x + 2) + ' 0 0\n   vertex ' + x + ' 2 0\n  endloop\n endfacet\n'; } return Buffer.from(s + 'endsolid MAU\n'); }
function dae() { var g = ''; for (var i = 0; i < 40; i++) g += '<geometry id="g' + i + '"><mesh><source id="p' + i + '"><float_array id="a' + i + '" count="9">0 0 0 1 0 0 0 1 0</float_array></source></mesh></geometry>\n'; return Buffer.from('<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">\n<asset/>\n<library_geometries>\n' + g + '</library_geometries>\n</COLLADA>\n'); }
[['a.png', png()], ['b.stl', stlNhiPhan(5000)], ['c.stl', stlChu(3000)], ['d.dae', dae()]].forEach(function (x) {
  var ten = x[0], goc = x[1], stem = ten.split('.')[0], duoi = ten.split('.')[1];
  function chay(n, b) { var a = KP.analyze(new Uint8Array(b), n); return { a: a, r: KP.repair(new Uint8Array(b), n, a) }; }
  var k = chay(ten, goc); ok(k.a.suckhoe === 'tot' && !k.r.length, ten + ' nguyên vẹn mà báo ' + k.a.suckhoe);
  k = chay('duoi-' + stem + '.abc', goc); ok(k.a.suckhoe === 'tot' && !k.a.meta.ransomware && k.r[0] && k.r[0].tin === 100 && goc.equals(Buffer.from(k.r[0].bytes)) && k.r[0].name.endsWith('.' + duoi), 'duoi- ' + ten + ' ' + k.a.suckhoe + ' ' + (k.r[0] && k.r[0].name));
  var d = Buffer.from(goc); d.fill(0, 0, 8); k = chay('dau-' + ten, d);
  if (ten === 'b.stl') ok(k.a.suckhoe === 'tot' && k.a.meta.tamGiac === 5000, 'dau- STL nhị phân (phần đầu chỉ là ghi chú)');
  else ok(k.r[0] && k.r[0].tin >= 99 && Buffer.from(k.r[0].bytes).subarray(9).equals(goc.subarray(9)), 'dau- ' + ten + ' ' + k.a.suckhoe);
  var c = goc.subarray(0, Math.floor(goc.length * 0.7)); k = chay('cut-' + ten, c);
  ok(k.a.suckhoe === 'hong' && k.r.length && k.r.every(function (o) { return o.tin < 90; }), 'cut- ' + ten + ' phải báo hỏng, không báo gần 100% (' + k.a.suckhoe + ')');
  ok(KP.cungNoiDung(c, goc) || c.length < 4096, 'cut- ' + ten + ' phải nhận ra bản gốc');
});
console.log(dat + ' đạt, ' + loi + ' lệch'); process.exit(loi ? 1 : 0);

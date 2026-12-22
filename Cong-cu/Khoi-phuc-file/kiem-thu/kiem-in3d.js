#!/usr/bin/env node
/* Kiểm module 72-in3d: mẫu lành phải 'tot'; cắt 20 vị trí + đổi byte (hạt cố định); đầu vào không đổi SHA-256;
   mọi bản khôi phục mở được bằng thư viện độc lập. Dùng: node kiem-in3d.js [thư mục mẫu] [thư mục ra] [số ca] */
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var KP = require('../cli/nap.js')();
var mau = process.argv[2] || '/tmp/kp-in3d-mau', ra = process.argv[3] || '/tmp/kp-in3d-ra', N = +(process.argv[4] || 20);
var PY = path.join(__dirname, 'tao-mau-in3d.py');
if (!fs.existsSync(path.join(mau, 'cau.stl'))) cp.execFileSync('python3', ['-I', PY, 'tao', mau], { stdio: 'inherit' });
fs.rmSync(ra, { recursive: true, force: true }); fs.mkdirSync(ra, { recursive: true });
var LOAI = { 'cau.stl': 'stl', 'cau-ascii.stl': 'stl', 'cau.obj': 'obj', 'vat.mtl': 'mtl', 'cau.3mf': '3mf', 'cau.gcode': 'gcode', 'exr-none.exr': 'exr', 'exr-zip.exr': 'exr', 'exr-piz.exr': 'exr', 'anh.hdr': 'hdr', 'anh-raw.tga': 'tga', 'anh-rle.tga': 'tga', 'anh-dxt1.dds': 'dds', 'anh-phang.dds': 'dds' };
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };
var pass = 0, fail = 0, files = [], tk = {};
function ok(c, s) { if (c) pass++; else { fail++; console.log('LỖI', s); } }
var seed = 12345; function rnd(n) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 8) % n; }
function run(ten, id, bad) {
  var before = sha(bad), a, rep;
  try { a = KP.analyze(bad, ten); rep = KP.repair(bad, ten, a); } catch (e) { ok(false, id + ' ném lỗi ' + e.stack); return null; }
  ok(sha(bad) === before, id + ' đầu vào bị sửa');
  ok(!a.findings.some(function (f) { return f.ma === 'loi-phan-tich'; }), id + ' phân tích lỗi: ' + a.findings.filter(function (f) { return f.ma === 'loi-phan-tich'; }).map(function (f) { return f.tieuDe; }));
  ok(!(rep.actions || []).some(function (s) { return /Bước sửa gặp lỗi/.test(s); }), id + ' ' + (rep.actions || []).join(' | '));
  rep.forEach(function (o) { var d = path.join(ra, id); fs.mkdirSync(d, { recursive: true }); var f = path.join(d, o.name); fs.writeFileSync(f, o.bytes); files.push(f); });
  return { a: a, rep: rep };
}
Object.keys(LOAI).forEach(function (ten) {
  var src = new Uint8Array(fs.readFileSync(path.join(mau, ten))), st = tk[ten] = { cat: 0, doi: 0, sua: 0 };
  var r = run(ten, ten + '-lanh', src.slice());
  if (r) { ok(r.a.loai === LOAI[ten], ten + ' nhận diện ' + r.a.loai); var loi = r.a.findings.filter(function (f) { return f.nivel === 'loi' || (f.nivel === 'canh-bao' && f.ma !== 'mtl-tuyetdoi' && f.ma !== 'duoi-0'); }); ok(!loi.length, ten + ' lành mà báo: ' + loi.map(function (f) { return f.tieuDe; }).join('; ')); }
  for (var i = 0; i < N; i++) {
    var cut = Math.max(1, Math.floor(src.length * (i + 0.5) / N));
    var c = run(ten, ten + '-cat' + i, src.slice(0, cut)); if (c) { st.cat++; if (c.rep.length) st.sua++; }
    var f = src.slice(); for (var k = 0; k <= i % 3; k++) f[rnd(f.length)] ^= 1 + rnd(255);
    if (run(ten, ten + '-doi' + i, f)) st.doi++;
  }
});
/* ca riêng: số liệu cụ thể */
function m(ten) { return new Uint8Array(fs.readFileSync(path.join(mau, ten))); }
var s = m('cau.stl'), x = run('cau.stl', 'rieng-stl-cut', s.slice(0, 84 + 50 * 100 + 17));
ok(x && x.a.meta.tamGiac === 100 && x.rep[0].bytes.length === 84 + 5000, 'STL cụt giữ đúng 100 tam giác');
var nan = s.slice(); nan.set([0, 0, 0xC0, 0x7F], 84 + 12); x = run('cau.stl', 'rieng-stl-nan', nan); ok(x && x.a.meta.tamGiacMat === 1, 'STL NaN bỏ 1');
var sd = s.slice(); sd[80] = 5; sd[81] = 0; x = run('cau.stl', 'rieng-stl-sodem', sd); ok(x && x.a.meta.tamGiac === 320, 'STL số đếm sai → 320');
var t = Buffer.from(m('cau-ascii.stl')).toString().replace(/endsolid[\s\S]*$/, ''); t = t.slice(0, t.lastIndexOf('endfacet'));
x = run('cau-ascii.stl', 'rieng-stl-ascii', new Uint8Array(Buffer.from(t + '\n'))); ok(x && x.a.meta.tamGiac === 320 && x.rep.length === 1, 'ASCII thiếu endfacet/endsolid giữ 320: ' + (x && x.a.meta.tamGiac));
var o = Buffer.from(m('cau.obj')).toString() + 'f 1 2 99999\nrác rác\nf 1 2\n'; x = run('cau.obj', 'rieng-obj', new Uint8Array(Buffer.from(o))); ok(x && x.a.meta.mat === 320 && x.a.meta.matMat === 2, 'OBJ bỏ 2 mặt sai');
var g = Buffer.from(m('cau.gcode')).toString(); var gc = g.slice(0, Math.floor(g.length / 2)); x = run('cau.gcode', 'rieng-gc', new Uint8Array(Buffer.from(gc)));
ok(x && x.rep.length && gc.indexOf(Buffer.from(x.rep[0].bytes).toString()) === 0, 'G-code ra phải là tiền tố của đầu vào (không thêm lệnh)');
ok(x && !x.a.meta.tatNhiet && x.a.findings.some(function (f) { return f.ma === 'gc-nhiet'; }), 'G-code cảnh báo tắt nhiệt');
x = run('vat.mtl', 'rieng-mtl', m('vat.mtl')); ok(x && x.a.meta.maps.length === 3 && x.a.meta.maps[0].duong === 'textures/gỗ sồi.jpg' && x.a.findings.some(function (f) { return f.ma === 'mtl-tuyetdoi'; }), 'MTL map');
var d5 = m('anh-dxt1.dds'); x = run('anh-dxt1.dds', 'rieng-dds-mip', d5.slice(0, 128 + 2048 + 512 + 10)); ok(x && x.a.meta.mipCon === 2 && x.rep[0].bytes.length === 128 + 2560, 'DDS cắt còn 2 mip trọn: ' + (x && x.a.meta.mipCon));
var man = path.join(ra, 'manifest.json'); fs.writeFileSync(man, JSON.stringify(files));
var hong = JSON.parse(cp.execFileSync('python3', ['-I', PY, 'xac-nhan', man], { maxBuffer: 1e8 }).toString().trim().split('\n').pop());
ok(!hong.length, hong.length + ' bản sửa không mở được');
hong.forEach(function (h) { console.log('  KHÔNG MỞ', h[0].replace(ra, ''), h[1]); });
Object.keys(tk).forEach(function (k) { console.log(k, JSON.stringify(tk[k])); });
console.log('\nBản khôi phục: ' + files.length + ', mở được ' + (files.length - hong.length));
console.log('ĐẠT ' + pass + ', LỖI ' + fail);
process.exitCode = fail ? 1 : 0;

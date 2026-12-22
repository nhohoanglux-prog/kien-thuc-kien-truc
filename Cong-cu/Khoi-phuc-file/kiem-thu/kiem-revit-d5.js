#!/usr/bin/env node
/* Kiểm Revit + D5 trên mẫu GIẢ (tự chạy tao-mau-revit-d5.py). Dùng: node kiem-thu/kiem-revit-d5.js */
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var KP = require('../cli/nap.js')(), U = KP.util;
var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kp-rvt-'));
cp.execFileSync('python3', [path.join(__dirname, 'tao-mau-revit-d5.py'), dir]);
var pass = 0, fail = 0;
function ok(c, t) { if (c) pass++; else { fail++; console.log('LỖI', t); } }
function load(n) { return new Uint8Array(fs.readFileSync(path.join(dir, n))); }
function run(b, n) { var h = U.sha256(b), a = KP.analyze(b, n), r = KP.repair(b, n, a); KP.report(a, r); ok(U.sha256(b) === h, n + ': đầu vào bị đổi'); return { a: a, r: r }; }
function get(x, re) { return x.r.filter(function (o) { return re.test(o.name); })[0]; }
function cut(b, f) { return U.copy(b.subarray(0, Math.floor(b.length * f))); }
function damaged(b, f) { var c = U.copy(b); c.fill(0, Math.floor(c.length * f), Math.floor(c.length * f) + 1); c[Math.floor(c.length * f)] ^= 0xFF; return c; }

var rvt = load('nha-pho.rvt'), x = run(rvt, 'nha-pho.rvt');
ok(x.a.loai === 'rvt' && x.a.suckhoe === 'tot' && !x.r.length, 'rvt lành: ' + x.a.loai + '/' + x.a.suckhoe + ' ' + JSON.stringify(x.a.findings.filter(function (f) { return f.nivel !== 'info' && f.nivel !== 'ok'; })));
var i = x.a.meta.revit || {};
ok(i.nam === '2024' && i.laWorkshared && /NhaPho_local\.rvt$/.test(i.duong) && /may-chu/.test(i.central), 'BasicFileInfo ' + JSON.stringify(i));
ok(x.a.meta.revitLuong.map(function (s) { return s.ten; }).indexOf('Partitions/69') >= 0, 'đường dẫn luồng');

/* cắt đuôi nhẹ: vẫn phải nhận ra là hỏng; sửa: ép chạy bước sửa trên bản cụt */
var y = run(cut(rvt, 0.999), 'nha-pho.rvt');
ok(y.a.suckhoe === 'hong', 'cụt nhẹ phải hỏng');
/* mất FAT (cuối file) nhưng còn thư mục? mẫu đặt thư mục + FAT cuối file => dò thô */
var t = run(cut(rvt, 0.97), 'nha-pho.rvt');
ok(t.a.loai === 'rvt' && t.a.suckhoe === 'hong' && !!get(t, /thong-tin/) && !!get(t, /xem-truoc\.png/), 'cụt 97%: ' + t.r.map(function (o) { return o.name; }));
/* hỏng một luồng nhỏ để ép sửa trên file còn cấu trúc: ép suckhoe */
var a2 = KP.analyze(rvt, 'nha-pho.rvt'); a2.suckhoe = 'hong'; var rr = { a: a2, r: KP.repair(rvt, 'nha-pho.rvt', a2) };
ok(!!get(rr, /xem-truoc\.png/), 'ảnh xem trước');
var chu = get(rr, /chu-doc-duoc/), ct = chu ? U.fromUtf8(chu.bytes) : '';
ok(/Tường gạch 200/.test(ct) && /ket-cau\.rvt/.test(ct), 'chữ đọc được');
var z = get(rr, /luong.*zip/), names = z ? KP.zipNames(z.bytes) : [];
ok(names.indexOf('Global/ElemTable') >= 0 && names.indexOf('Formats/Latest') >= 0, 'zip giữ thư mục: ' + names);
var fa = KP.analyze(load('ghe.rfa'), 'ghe.rfa'); fa.suckhoe = 'hong';
ok(!!get({ r: KP.repair(load('ghe.rfa'), 'ghe.rfa', fa) }, /part-atom\.xml/), 'PartAtom');

var zd = load('du-an-zip.drs'); x = run(zd, 'du-an-zip.drs');
ok(x.a.loai === 'd5' && x.a.meta.d5Vo === 'zip' && x.a.suckhoe === 'tot', 'drs zip lành ' + x.a.suckhoe);
x = run(cut(zd, 0.7), 'du-an-zip.drs'); var o = get(x, /khoi-phuc\.drs$/);
ok(o && KP.zipNames(o.bytes).indexOf('textures/go.png') >= 0, 'drs zip cụt giữ đường dẫn');
x = run(load('du-an-la.drs'), 'du-an-la.drs'); o = get(x, /anh-nhung\.zip/);
ok(x.a.suckhoe === 'nhe' && o && KP.zipNames(o.bytes).length === 2, 'drs không rõ: carve 2 ảnh');
var sq = load('thu-vien.d5a'); x = run(sq, 'thu-vien.d5a'); ok(x.a.meta.d5Vo === 'sqlite' && x.a.suckhoe === 'nhe', 'd5a sqlite ' + x.a.suckhoe);
x = run(cut(sq, 0.5), 'thu-vien.d5a'); ok(x.a.suckhoe === 'hong', 'sqlite cụt');
ok(KP.timBanDuPhong('a.drs').join().indexOf('THƯ MỤC') >= 0, 'gợi ý drs');

/* 20 vị trí cắt + đổi byte hạt cố định: không được ném lỗi, không đổi đầu vào */
var seed = 73; function rnd(n) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); }
var t0 = Date.now(), loiPT = 0;
['nha-pho.rvt', 'ghe.rfa', 'du-an-zip.drs', 'du-an-la.drs', 'thu-vien.d5a'].forEach(function (n) {
  var b = load(n), list = [];
  for (var k = 1; k <= 20; k++) list.push(cut(b, k / 21));
  for (k = 0; k < 20; k++) { var c = U.copy(b); for (var j = 0; j < 8; j++) c[rnd(k % 2 ? 512 : c.length)] = rnd(256); list.push(c); }
  list.forEach(function (c, k) {
    try { var r = run(c, n); if (r.a.findings.some(function (f) { return f.ma === 'loi-phan-tich'; }) || (r.r.actions || []).some(function (s) { return /gặp lỗi/.test(s); })) { loiPT++; console.log('  lỗi trong lõi', n, k, r.r.actions, r.a.findings.filter(function (f) { return f.ma === 'loi-phan-tich'; })); } }
    catch (e) { loiPT++; console.log('  ném lỗi', n, k, e.stack); }
  });
});
ok(!loiPT, loiPT + ' ca gây lỗi khi phá');
fs.rmSync(dir, { recursive: true, force: true });
console.log((fail ? 'LỖI ' : 'ĐẠT ') + pass + '/' + (pass + fail) + ' (200 ca phá, ' + (Date.now() - t0) + ' ms)');
process.exit(fail ? 1 : 0);

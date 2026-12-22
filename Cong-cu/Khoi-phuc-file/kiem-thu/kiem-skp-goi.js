#!/usr/bin/env node
/* Kiểm engine/79-skp-goi.js. Mẫu GIẢ (tiêu đề SKP + gói ZIP dựng theo mô tả của hew3d/openskp), KHÔNG phải file SketchUp thật.
   So SHA-256 từng texture ở nhiều mức cắt. Dùng: node kiem-skp-goi.js [thư mục ra = /tmp/kp-skp-goi] */
var fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
var KP = require('../cli/nap.js')(), U = KP.util;
var dir = process.argv[2] || '/tmp/kp-skp-goi'; fs.mkdirSync(dir, { recursive: true });
var pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('✗ LỖI: ' + m); } return c; }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var x = 9; function R() { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 24; }
function ran(n) { var a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = R(); return a; }
function png(n) { // PNG đúng chunk/CRC, điểm ảnh ngẫu nhiên
  var w = 64, raw = ran((w * 3 + 1) * n); for (var y = 0; y < n; y++) raw[y * (w * 3 + 1)] = 0;
  function chunk(t, d) { var c = Buffer.alloc(12 + d.length); c.writeUInt32BE(d.length, 0); c.write(t, 4); c.set(d, 8); c.writeUInt32BE(U.crc32(c, 4, 8 + d.length), 8 + d.length); return c; }
  var h = Buffer.alloc(13); h.writeUInt32BE(w, 0); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 2;
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
function wstr(s) { var b = [0xFF, 0xFE, 0xFF, s.length]; for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i), 0); return b; }
var muc = [['doc_thumbnail.png', png(40), 8], ['materials/Gach/material.xml', U.utf8('<material name="Gach"/>'.repeat(20)), 8], ['materials/Gach/gach.png', png(60), 8], ['model.dat', ran(30000), 8],
  ['materials/Go/material.xml', U.utf8('<material name="Go"/>'), 8], ['materials/Go/go.png', png(50), 0], ['materials/Da/da.png', png(80), 8], ['materials/Co/co.png', png(30), 0]];
var zip = KP.zip.writeZip(muc.map(function (m) { var d = m[1]; return { name: m[0], method: m[2], raw: m[2] ? new Uint8Array(zlib.deflateRawSync(d)) : d, usize: d.length, crc: U.crc32(d) }; }));
var dau = Uint8Array.from(wstr('SketchUp Model').concat(wstr('{26.0.1}')));
var goc = U.concat([dau, zip]);
fs.writeFileSync(path.join(dir, 'mau.skp'), goc);
var tex = muc.filter(function (m) { return /\.png$/.test(m[0]); });
// vị trí kết thúc dữ liệu của từng mục trong file
var het = {}; KP.zip.load(zip, true).entries.forEach(function (e) { het[e.name] = dau.length + e.dataOff + e.csize; });

function chay(id, b, name) {
  var h = sha(b), a = KP.analyze(b, name), rep = KP.repair(b, name, a);
  ok(sha(b) === h, id + ': đầu vào bị sửa');
  return { a: a, rep: rep };
}
var l = chay('lành', goc, 'mau.skp');
ok(!l.a.dem.loi && !l.a.dem['canh-bao'] && l.a.suckhoe === 'tot', 'file lành phải tốt: ' + l.a.suckhoe + ' ' + l.a.findings.filter(function (f) { return f.nivel !== 'ok' && f.nivel !== 'info'; }).map(function (f) { return f.tieuDe; }));
ok(l.a.meta.skpGoi && l.a.meta.skpGoi.anh === 5 && l.a.meta.skpGoi.vatLieu === 2, 'đếm mục: ' + JSON.stringify(l.a.meta.skpGoi));

function kiemCat(id, b, limit, name) {
  var r = chay(id, b, name || 'mau.skp'), co = {};
  r.rep.forEach(function (o) { co[sha(o.bytes)] = o; });
  var du = tex.filter(function (m) { return het[m[0]] <= limit; }), trung = du.filter(function (m) { return co[sha(m[1])]; });
  ok(trung.length === du.length, id + ': ' + trung.length + '/' + du.length + ' texture còn nguyên được cứu đúng SHA-256');
  // không được gắn độ tin cao cho bản không đúng
  r.rep.forEach(function (o) { if (/\.(texture-\d+|thu-nho)\./.test(o.name) && o.tin >= 60) ok(tex.some(function (m) { return sha(m[1]) === sha(o.bytes); }), id + ': ' + o.name + ' tin ' + o.tin + ' nhưng sai nội dung'); });
  if (limit < goc.length) ok(r.a.suckhoe !== 'tot', id + ': file cụt phải báo hỏng');
  console.log('  ' + id + ': ' + trung.length + '/' + du.length + ' texture nguyên (tổng 5), ' + r.rep.length + ' file ra, ' + r.a.suckhoe);
  r.rep.forEach(function (o) { fs.writeFileSync(path.join(dir, id.replace(/\W+/g, '_') + '-' + o.name.replace(/\//g, '_')), o.bytes); });
  return r;
}
[0.95, 0.8, 0.65, 0.5, 0.3, 0.15].forEach(function (t) { var n = Math.floor(goc.length * t); kiemCat('cat-' + Math.round(t * 100), goc.slice(0, n), n); });
var z = goc.slice(); z.fill(0, 0, dau.length); kiemCat('mat-phan-dau', z, goc.length);
// đổi 1 byte trong texture nén: phải phát hiện
var f = goc.slice(); f[het['materials/Da/da.png'] - 500] ^= 0x55;
var rf = chay('doi-byte', f, 'mau.skp');
ok(rf.a.findings.some(function (q) { return q.ma === 'skp-goi-hong'; }), 'đổi byte phải bị phát hiện');
ok(!rf.rep.some(function (o) { return /texture/.test(o.name) && /da\.png$/.test(o.name) && o.tin >= 60; }), 'texture hỏng không được tin cao');
var cu = Uint8Array.from(wstr('SketchUp Model').concat(wstr('{20.0.1}'), Array.from(ran(5000))));
ok(!chay('sketchup-2020', cu, 'cu.skp').a.meta.skpGoi, 'SKP đời cũ không bị coi là gói');
console.log('kiem-skp-goi: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);

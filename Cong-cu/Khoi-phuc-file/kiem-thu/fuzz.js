#!/usr/bin/env node
/* Phá ngẫu nhiên (có hạt giống) từng file mẫu lành, chạy lõi, ghi kết quả để fuzz-so.py so nội dung với bản gốc.
   Cũng kiểm: dữ liệu đầu vào KHÔNG bị lõi sửa (SHA-256 trước/sau). Dùng: node fuzz.js <mẫu> <ra> [số ca mỗi file=12] [hạt=1] */
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var KP = require('../cli/nap.js')();
var mau = process.argv[2] || '/tmp/kp-mau', ra = process.argv[3] || '/tmp/kp-fuzz', K = +(process.argv[4] || 12), seed0 = +(process.argv[5] || 1);
var FILES = process.env.KP_FILES ? process.env.KP_FILES.split(',') : ['van-ban.docx', 'bang-tinh.xlsx', 'trinh-bay.pptx', 'ban-ve.pdf', 'ban-ve-objstm.pdf', 'ho-so-tieng-viet.pdf', 'anh.jpg', 'anh-tien-trinh.jpg', 'anh.png', 'anh-xam.png', 'anh.gif', 'anh.bmp', 'anh.tif', 'ho-so.zip'];
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };
var MUT = ['cut', 'zero', 'flip', 'junk', 'insert', 'droptail'];
function mutate(b, R, kind) {
  var n = b.length, c = new Uint8Array(b), s, l;
  if (kind === 'cut') { s = Math.floor(n * (0.05 + R() * 0.94)); return { b: c.subarray(0, s), d: 'cắt còn ' + s + '/' + n }; }
  if (kind === 'zero') { l = 100 + Math.floor(R() * 5000); s = Math.floor(R() * Math.max(1, n - l)); for (var i = s; i < s + l && i < n; i++) c[i] = 0; return { b: c, d: 'ghi 0 ' + l + ' byte từ ' + s }; }
  if (kind === 'flip') { l = 1 + Math.floor(R() * 200); s = Math.floor(R() * Math.max(1, n - l)); for (var j = 0; j < l; j++) c[s + j] ^= (1 + Math.floor(R() * 255)); return { b: c, d: 'đổi ' + l + ' byte từ ' + s }; }
  if (kind === 'junk') { l = 1 + Math.floor(R() * 1000); var o = new Uint8Array(n + l); for (var k = 0; k < l; k++) o[k] = Math.floor(R() * 256); o.set(c, l); return { b: o, d: 'rác ' + l + ' byte phía trước' }; }
  if (kind === 'insert') { l = 1 + Math.floor(R() * 40); s = Math.floor(R() * n); var o2 = new Uint8Array(n + l); o2.set(c.subarray(0, s)); for (var m = 0; m < l; m++) o2[s + m] = Math.floor(R() * 256); o2.set(c.subarray(s), s + l); return { b: o2, d: 'chèn ' + l + ' byte tại ' + s }; }
  l = 1 + Math.floor(R() * Math.min(n - 1, 20000)); return { b: c.subarray(0, n - l), d: 'mất ' + l + ' byte cuối' };
}
fs.mkdirSync(ra, { recursive: true });
var man = [], crash = 0, mutated = 0;
FILES.forEach(function (f, fi) {
  var src = path.join(mau, f); if (!fs.existsSync(src)) { console.log('thiếu mẫu', f); return; }
  var orig = new Uint8Array(fs.readFileSync(src));
  for (var i = 0; i < K; i++) {
    var R = rng(seed0 * 100003 + fi * 1009 + i), kind = MUT[Math.floor(R() * MUT.length)], m = mutate(orig, R, kind), id = f.replace(/\W/g, '_') + '-' + i, dir = path.join(ra, id);
    fs.mkdirSync(dir, { recursive: true }); var bad = new Uint8Array(m.b), h0 = sha(bad);
    fs.writeFileSync(path.join(dir, 'HONG-' + f), bad);
    var rec = { id: id, mau: f, goc: src, mut: kind, mota: m.d, outs: [] };
    try {
      var a = KP.analyze(bad, f), rep = KP.repair(bad, f, a); rec.suckhoe = a.suckhoe; rec.loai = a.loai;
      if (sha(bad) !== h0) { rec.dauVaoBiDoi = true; mutated++; }
      rep.forEach(function (o) { var fn = path.join(dir, o.name); fs.writeFileSync(fn, o.bytes); rec.outs.push({ file: fn, tin: o.tin }); });
    } catch (e) { rec.loi = String(e.stack || e).split('\n').slice(0, 3).join(' | '); crash++; }
    man.push(rec);
  }
});
fs.writeFileSync(path.join(ra, 'manifest.json'), JSON.stringify(man, null, 1));
console.log('Đã phá ' + man.length + ' ca; lõi sập: ' + crash + '; đầu vào bị lõi sửa: ' + mutated + '. Tiếp: python3 fuzz-so.py ' + ra);
process.exit(crash || mutated ? 1 : 0);

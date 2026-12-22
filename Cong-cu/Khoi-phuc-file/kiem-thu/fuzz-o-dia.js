#!/usr/bin/env node
/* Phá ngẫu nhiên ảnh ổ (NTFS/FAT/exFAT): lõi quét ổ không được sập/treo (>20 giây), không bao giờ ghi vào ảnh. Dùng: node fuzz-o-dia.js <thư mục ảnh> [số ca mỗi ảnh=8] [hạt=1] */
var fs = require('fs'), crypto = require('crypto');
var KP = require('../cli/nap.js')(); var dir = process.argv[2] || '/tmp/kp-disk', K = +(process.argv[3] || 8), seed = +(process.argv[4] || 1);
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var imgs = fs.readdirSync(dir).filter(function (f) { return /\.img$/.test(f); }), fails = 0, n = 0, ents = 0;
function one(img, i) {
  var R = rng(seed * 7919 + i * 131 + img.length), b = new Uint8Array(fs.readFileSync(dir + '/' + img)), kind = Math.floor(R() * 3);
  // chỉ phá phần đầu 4 MB (nơi có bảng phân vùng, MFT/FAT/thư mục gốc)
  var lim = Math.min(b.length, 4 << 20);
  if (kind === 0) { var s = Math.floor(R() * lim), l = 512 + Math.floor(R() * 20000); for (var k = s; k < Math.min(lim, s + l); k++) b[k] = 0; }
  else if (kind === 1) { for (var q = 0; q < 300; q++) b[Math.floor(R() * lim)] ^= 1 + Math.floor(R() * 255); }
  else { for (var q2 = 0; q2 < 200; q2++) b[Math.floor(R() * lim)] = Math.floor(R() * 256); }
  var h0 = crypto.createHash('sha1').update(b).digest('hex'), t0 = Date.now(), rd = KP.disk.nodeReader(b);
  return Promise.race([KP.disk.survey(rd, b.length, {}), new Promise(function (_, rj) { setTimeout(function () { rj(new Error('quá 20 giây (treo?)')); }, 20000); })]).then(function (rep) {
    ents += rep.ents.length; var p = Promise.resolve();
    rep.ents.slice(0, 5).forEach(function (e) { p = p.then(function () { return KP.disk.extract(rd, e); }); });
    return p.then(function () { if (crypto.createHash('sha1').update(b).digest('hex') !== h0) throw new Error('ảnh bị sửa'); });
  }).then(function () { n++; }, function (e) { fails++; console.log('✗', img, 'ca', i, e.message.split('\n')[0]); });
}
var p = Promise.resolve(); imgs.forEach(function (img) { for (var i = 0; i < K; i++) (function (img, i) { p = p.then(function () { return one(img, i); }); })(img, i); });
p.then(function () { console.log('Ảnh ổ phá ngẫu nhiên: ' + n + ' ca xong, ' + fails + ' lỗi/sập/treo; tên file tìm thấy tổng ' + ents); process.exit(fails ? 1 : 0); });

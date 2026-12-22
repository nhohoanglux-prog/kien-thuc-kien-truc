#!/usr/bin/env node
/* Kiểm "ổ đã format / file đã xóa" trên ảnh ổ THẬT tạo bằng mkfs.vfat/mkfs.ntfs (+mtools/ntfscp). Dùng: node kiem-o-dia.js <thư mục ảnh> <thư mục mẫu> */
var fs = require('fs'), crypto = require('crypto');
var KP = require('../cli/nap.js')(); var dir = process.argv[2] || '/tmp/kp-disk', mau = process.argv[3] || '/tmp/kp-mau';
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };
var goc = {}; ['van-ban.docx', 'anh.jpg', 'ban-ve.pdf', 'bang-tinh.xlsx'].forEach(function (n) { goc[sha(fs.readFileSync(mau + '/' + n))] = n; });
var okAll = true;
function run(img, expectNames, minHits) {
  var buf = fs.readFileSync(dir + '/' + img), rd = KP.disk.nodeReader(new Uint8Array(buf));
  return KP.disk.survey(rd, buf.length, {}).then(function (rep) {
    var hits = 0, names = [];
    return rep.ents.reduce(function (p, e) { return p.then(function () { return KP.disk.extract(rd, e).then(function (b) { var h = goc[sha(Buffer.from(b))]; if (h) { hits++; names.push(e.path + ' → ' + h); } }, function () { }); }); }, Promise.resolve()).then(function () {
      var ok = hits >= minHits; okAll = okAll && ok;
      console.log((ok ? '✓ ' : '✗ ') + img + ': ' + rep.ghi.join(' | ') + '\n    khớp nội dung gốc ' + hits + '/4: ' + names.join('; '));
    });
  });
}
run('fat-xoa.img', 0, 3).then(function () { return run('fat-format.img', 0, 2); }).then(function () { return run('ntfs-con.img', 0, 4); }).then(function () { return run('ntfs-format.img', 0, 4); }).then(function () { return run('mbr-ntfs.img', 0, 4); }).then(function () { return run('mbr-mat.img', 0, 4); }).then(function () { return run('exfat-xoa.img', 0, 3); }).then(function () { return run('exfat-format.img', 0, 1); }).then(function () { console.log(okAll ? 'ĐẠT' : 'CÓ CA LỖI'); });

#!/usr/bin/env node
/* Tạo file HỎNG GIẢ từ file mẫu lành, chạy lõi chẩn đoán + sửa, ghi kết quả để xac-nhan.py mở bằng thư viện thật.
   Dùng: node chay-kiem-thu.js <thư mục mẫu> <thư mục ra> [lọc] */
var fs = require('fs'), path = require('path');
var KP = require('../cli/nap.js')();
var mau = process.argv[2] || '/tmp/kp-mau', ra = process.argv[3] || '/tmp/kp-ra', loc = process.argv[4] || '';
var cases = require('./ca-kiem-thu.js')(KP);
fs.mkdirSync(ra, { recursive: true });
var manifest = [], pass = 0, fail = 0;
cases.forEach(function (c) {
  if (loc && c.id.indexOf(loc) < 0) return;
  var src = path.join(mau, c.mau);
  if (!fs.existsSync(src)) { console.log('BỎ QUA (thiếu mẫu)', c.id); return; }
  var orig = new Uint8Array(fs.readFileSync(src)), bad = c.bien(new Uint8Array(orig.slice ? orig.slice() : orig));
  var dir = path.join(ra, c.id); fs.mkdirSync(dir, { recursive: true });
  var badName = c.tenHong || c.mau;
  fs.writeFileSync(path.join(dir, 'HONG-' + badName), bad);
  var t0 = Date.now(), a, rep, err = null;
  try { a = KP.analyze(bad, badName); rep = KP.repair(bad, badName, a); } catch (e) { err = e; }
  var rec = { id: c.id, mau: c.mau, mota: c.mota, kiemTra: c.kiemTra || null, ms: Date.now() - t0, outs: [], mong: c.mong || null };
  if (err) { rec.loi = String(err.stack || err); fail++; console.log('✗ LỖI CODE', c.id, err.message); manifest.push(rec); return; }
  rec.loai = a.loai; rec.suckhoe = a.suckhoe; rec.tomtat = KP.tomTat(a);
  rep.forEach(function (o, i) { var fn = path.join(dir, o.name); fs.writeFileSync(fn, o.bytes); rec.outs.push({ file: fn, tin: o.tin, mota: o.mota }); });
  fs.writeFileSync(path.join(dir, 'bao-cao.md'), KP.report(a, rep));
  // kiểm nhanh trong Node theo kỳ vọng
  var okc = true, why = [];
  if (c.mong) {
    if (c.mong.loai && a.loai !== c.mong.loai) { okc = false; why.push('loại ' + a.loai + ' ≠ ' + c.mong.loai); }
    if (c.mong.suckhoe && a.suckhoe !== c.mong.suckhoe && [].concat(c.mong.suckhoe).indexOf(a.suckhoe) < 0) { okc = false; why.push('sức khỏe ' + a.suckhoe + ' ≠ ' + c.mong.suckhoe); }
    if (c.mong.coFile === true && !rep.length) { okc = false; why.push('không ra file sửa'); }
    if (c.mong.coFile === false && rep.length) { okc = false; why.push('ra file sửa ngoài dự kiến'); }
    if (c.mong.ma) c.mong.ma.forEach(function (m) { if (!a.findings.some(function (f) { return f.ma === m; })) { okc = false; why.push('thiếu phát hiện ' + m); } });
  }
  rec.dungKyVong = okc; rec.lyDo = why;
  okc ? pass++ : fail++;
  console.log((okc ? '✓ ' : '✗ ') + c.id + '  → ' + rec.tomtat + (rep.length ? '  [' + rep.map(function (o) { return o.name + ' ' + o.tin + '%'; }).join(', ') + ']' : '') + (why.length ? '  !! ' + why.join('; ') : ''));
  manifest.push(rec);
});
fs.writeFileSync(path.join(ra, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log('\nKỳ vọng trong Node: ' + pass + ' đạt, ' + fail + ' lệch. Tiếp: python3 xac-nhan.py ' + ra);

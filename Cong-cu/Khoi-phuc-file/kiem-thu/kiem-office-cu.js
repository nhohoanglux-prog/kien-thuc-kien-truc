#!/usr/bin/env node
/* Kiểm engine/74-office-cu.js trên .doc/.xls/.ppt thật. Trước đó: python3 tao-mau-office-cu.py /tmp/kp-office
   Dùng: node kiem-office-cu.js [thư mục mẫu] */
var fs = require('fs'), path = require('path'), crypto = require('crypto');
var KP = require('../cli/nap.js')(), U = KP.util;
var dir = process.argv[2] || '/tmp/kp-office', goc = JSON.parse(fs.readFileSync(path.join(dir, 'goc.json'), 'utf8'));
var dat = 0, loi = 0;
function kiem(ok, ten) { if (ok) { dat++; console.log('ĐẠT  ' + ten); } else { loi++; console.log('LỖI  ' + ten); } }
function doc(f) { return new Uint8Array(fs.readFileSync(path.join(dir, f))); }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function chu(o) { return Buffer.from(o.bytes).toString('utf8').replace(/^\uFEFF/, '').normalize('NFC'); }
function csvDoc(t) { var rows = [], r = [], c = '', q = false; for (var i = 0; i < t.length; i++) { var x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c); rows.push(r); r = []; c = ''; } else if (x !== '\r') c += x; } return rows; }
var saiSha = 0, crash = [];
function chay(b, ten, lanh) { // lanh: trích trực tiếp; hỏng: đi đúng đường analyze → repair
  var h = sha(b), out = [], a = null;
  try { if (lanh) out = KP.officeCu.trich(b, ten); else { a = KP.analyze(b, ten); out = KP.repair(b, ten, a); } } catch (e) { crash.push(ten + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); }
  var loiBuoc = (out.actions || []).filter(function (s) { return /gặp lỗi/.test(s); }); if (loiBuoc.length) crash.push(ten + ': ' + loiBuoc[0]);
  if (a) a.findings.forEach(function (f) { if (f.ma === 'loi-phan-tich') crash.push(ten + ': ' + f.tieuDe); });
  if (sha(b) !== h) saiSha++;
  return { out: out, a: a };
}
/* mục đúng cần tìm và các mục trích được */
function doDung(ten, out) {
  var g = goc[ten], muc = [], co = [], tin = 0;
  var txt = out.filter(function (o) { return /\.chu\.txt$/.test(o.name); })[0];
  if (g.dong) muc = g.dong; else if (g.slide) muc = [].concat.apply([], g.slide); else muc = g.o.slice(1).map(function (r) { return r.join('|'); });
  var csvs = out.filter(function (o) { return /\.csv$/.test(o.name) && !/\.goc\.csv$/.test(o.name); });
  if (g.o) {
    var lon = csvs.slice().sort(function (a, b) { return b.bytes.length - a.bytes.length; })[0]; // tên sheet có thể hỏng
    if (lon) { co = csvDoc(chu(lon)).map(function (r) { return r.join('|'); }); tin = lon.tin; }
    if (!co.length && txt) { muc = g.o.slice(1).map(function (r) { return r[0]; }); co = chu(txt).split('\n'); tin = txt.tin; }
  } else if (txt) { co = chu(txt).split('\n'); tin = txt.tin; }
  var tap = {}; co.forEach(function (x) { tap[x.trim()] = 1; });
  var n = muc.filter(function (m) { return tap[m.normalize('NFC')]; }).length;
  return { n: n, tong: muc.length, ti: n / muc.length, tin: tin };
}
var files = Object.keys(goc).filter(function (f) { return fs.existsSync(path.join(dir, f)); }).sort();
console.log('--- File lành (' + files.length + ' mẫu có chữ gốc) ---');
files.forEach(function (f) {
  var g = goc[f], r = chay(doc(f), f, true), d = doDung(f, r.out);
  kiem(d.n === d.tong, f + ': đúng ' + d.n + '/' + d.tong + ' mục, tin ' + d.tin);
  var chuyen = r.out.some(function (o) { return /\.goc\.csv$|\.chu-goc\.txt$/.test(o.name); });
  kiem(chuyen === !!g.ma, f + ': ' + (g.ma ? 'nhận bảng mã ' + g.ma + ', chuyển Unicode + giữ bản thô' : 'Unicode, không chuyển mã'));
  if (g.anh) { var an = r.out.filter(function (o) { return /\.hinh-\d+\.(jpg|png)$/.test(o.name); }); var nguon = sha(fs.readFileSync(path.join(dir, 'nguon', /ppt$/.test(f) ? 'anh.png' : 'anh.jpg'))); kiem(an.length >= 1, f + ': rút được ' + an.length + ' ảnh' + (an.some(function (o) { return sha(o.bytes) === nguon; }) ? ' (trùng SHA-256 ảnh gốc)' : ' (đã bị LibreOffice mã hóa lại)')); }
  if (g.slide) { var t = chu(r.out.filter(function (o) { return /\.chu\.txt$/.test(o.name); })[0]), khoi = t.split(/=== Slide \d+ ===\n/).slice(1); kiem(g.slide.every(function (s, i) { return khoi[i] && s.every(function (x) { return khoi[i].indexOf(x.normalize('NFC')) >= 0; }); }), f + ': chữ đúng từng slide (' + khoi.length + ')'); }
  if (g.phu) { var p = r.out.filter(function (o) { return /\.Phu\.csv$/.test(o.name); })[0]; kiem(p && JSON.stringify(csvDoc(chu(p))) === JSON.stringify(g.phu), f + ': sheet 2 (số âm, ô thưa, dấu phẩy/nháy, công thức) khớp'); }
});
['van-ban-giau.doc', 'bang-tinh-giau.xls', 'trinh-bay-giau.ppt'].forEach(function (f) { if (!fs.existsSync(path.join(dir, f))) return; var r = chay(doc(f), f, true); kiem(r.out.some(function (o) { return /\.(chu\.txt|csv)$/.test(o.name); }), f + ': (mẫu có sẵn) ra ' + r.out.map(function (o) { return o.name.replace(/^[^.]+\./, ''); }).join(', ')); });

/* ---- hỏng ---- */
function rnd(seed) { return function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; }
var BIEN = {
  'cắt': function (b, i) { return b.slice(0, Math.floor(b.length * (0.04 + i * 0.048))); },
  'đổi 30 byte': function (b, i) { var c = b.slice(), r = rnd(1000 + i); for (var k = 0; k < 30; k++) c[512 + Math.floor(r() * (c.length - 512))] = Math.floor(r() * 256); return c; },
  'xóa trắng 4 KB': function (b, i) { var c = b.slice(), at = 512 + Math.floor(rnd(2000 + i)() * (c.length - 4608)); c.fill(0, at, at + 4096); return c; }
};
var cuoi = files.concat(); var tong = {};
console.log('\n--- File hỏng: 20 ca mỗi kiểu cho mỗi mẫu ---');
Object.keys(BIEN).forEach(function (k) {
  ['doc', 'xls', 'ppt'].forEach(function (ext) {
    var s = { ca: 0, n: 0, tong: 0, du: 0, khong: 0, tuTin: 0, ra: 0, tot: 0 };
    cuoi.filter(function (f) { return f.endsWith(ext); }).forEach(function (f) {
      var b = doc(f);
      for (var i = 0; i < 20; i++) {
        var r = chay(BIEN[k](b, i), f, false), d = doDung(f, r.out); s.ca++; s.n += d.n; s.tong += d.tong;
        if (r.a && r.a.suckhoe === 'tot') { s.tot++; d = doDung(f, chay(BIEN[k](b, i), f, true).out); }
        if (d.ti === 1) s.du++; if (!d.n) s.khong++; if (d.tin >= 80 && d.ti < 0.9) s.tuTin++;
      }
    });
    tong[k + ' ' + ext] = s;
    console.log(k + ' .' + ext + ': ' + s.ca + ' ca, cứu ' + (100 * s.n / s.tong).toFixed(1) + '% mục; đủ 100%: ' + s.du + '; không được gì: ' + s.khong + '; báo "tốt" nên không xuất: ' + s.tot + '; tin ≥80 nhưng thiếu >10%: ' + s.tuTin);
  });
});
/* header và thư mục */
console.log('\n--- Hỏng cấu trúc ---');
files.forEach(function (f) {
  var b = doc(f), c = b.slice(); c.fill(0, 0, 512); var d = doDung(f, chay(c, f, false).out);
  kiem(d.ti >= 0.9, f + ' xóa trắng header 512 byte: cứu ' + d.n + '/' + d.tong + ', tin ' + d.tin);
  var e = b.slice(), dir0 = U.u32(e, 48), at = 512 + dir0 * 512; e.fill(0, at, at + 512); d = doDung(f, chay(e, f, false).out);
  kiem(d.ti >= 0.9, f + ' mất sector thư mục đầu: cứu ' + d.n + '/' + d.tong + ', tin ' + d.tin);
});

/* ---- bảng mã ---- */
console.log('\n--- Bảng mã, BIFF5, đầu vào rác ---');
var O = KP.officeCu;
kiem(O.doanMa(['Crème brûlée, naïve coöperate, señor Muñoz, déjà vu à côté', '«Bonjour» © 2011 ® Ω 25°C ± 2 µm · ½']) === null, 'tiếng Pháp/Tây Ban Nha/ký hiệu: không nhận nhầm VNI/TCVN3');
kiem(O.doanMa(['Đường Nguyễn Huệ, mặt bằng tầng một, hoàn thiện gạch']) === null, 'Unicode: không chuyển');
kiem(O.chuyen('Vieät Nam, Ñaø Naüng, ÑÖÔØNG', 'vni') === 'Việt Nam, Đà Nẵng, ĐƯỜNG', 'VNI hoa/thường');
kiem(O.chuyenVanBan('Ñöôøng Nguyeãn Hueä\nĐường Nguyễn Huệ', 'vni') === 'Đường Nguyễn Huệ\nĐường Nguyễn Huệ', 'dòng Unicode lẫn trong file VNI giữ nguyên');
function rec(id, d) { return [id & 255, id >> 8, d.length & 255, d.length >> 8].concat(d); }
function w16(v) { return [v & 255, v >> 8]; }
function A(s) { return U.ascii(s); }
var f8 = Array.from(new Uint8Array(new Float64Array([3.5]).buffer));
var biff5 = new Uint8Array([].concat(rec(0x809, [0, 5, 5, 0, 0, 0, 0, 0]), rec(0x85, [0, 0, 0, 0, 0, 0, 2].concat(A('S1'))), rec(0x0A, []), rec(0x809, [0, 5, 0x10, 0, 0, 0, 0, 0]),
  rec(0x204, [].concat(w16(0), w16(0), w16(0), w16(4), A('Gach'))), rec(0x203, [].concat(w16(0), w16(1), w16(0), f8)), rec(0x27E, [].concat(w16(1), w16(0), w16(0), [(42 << 2 | 2), 0, 0, 0])), rec(0x0A, [])));
var x5 = O.docXls(biff5), c5 = x5.sheets[0] && O.csv(x5.sheets[0], function (v) { return v; });
kiem(c5 && /Gach,3\.5\r\n42,/.test(c5) && x5.sheets[0].ten === 'S1', 'BIFF5 (luồng dựng tay, không có file Excel 95 thật): đọc LABEL/NUMBER/RK');
var r = rnd(9), rac = 0;
for (var i = 0; i < 60; i++) { var n = Math.floor(r() * 20000), g = new Uint8Array(n); for (var j = 0; j < n; j++) g[j] = r() < 0.3 ? 0 : Math.floor(r() * 256); if (i % 2 && n > 80) g.set([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 0); if (i % 4 === 1 && n > 80) g.set([9, 0, 3, 0, 0xFE, 0xFF, 9, 0], 24); chay(g, 'rac.' + ['doc', 'xls', 'ppt'][i % 3], false); rac++; }
kiem(true, rac + ' file rác ngẫu nhiên chạy xong');
kiem(!crash.length, 'không lỗi mã (' + crash.length + ')' + (crash.length ? ' ' + crash.slice(0, 4).join(' | ') : ''));
kiem(!saiSha, 'SHA-256 đầu vào không đổi ở mọi ca');
console.log('\nKết quả: ' + dat + ' ĐẠT, ' + loi + ' LỖI');
process.exit(loi ? 1 : 0);

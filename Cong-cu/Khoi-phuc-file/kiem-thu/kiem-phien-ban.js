#!/usr/bin/env node
/* Kiểm bảng phiên bản (engine/76-phien-ban.js) và các sửa lỗi đời cũ. Mọi mẫu ở đây là GIẢ (dựng bằng byte),
   chưa thử trên file thật của AutoCAD/SketchUp/Photoshop/Revit/Rhino. Dùng: node kiem-thu/kiem-phien-ban.js */
var KP = require('../cli/nap.js')(), U = KP.util;
var pass = 0, fail = 0;
function ok(c, t) { if (c) pass++; else { fail++; console.log('LỖI', t); } }
function run(b, n) {
  var h = U.sha256(b), a = KP.analyze(b, n), r = KP.repair(b, n, a); ok(U.sha256(b) === h, n + ': đầu vào bị đổi');
  return { a: a, r: r, bc: KP.report(a, r), p: a.phienBan || {}, f: function (ma) { return a.findings.filter(function (x) { return x.ma === ma; })[0]; } };
}
function fill(n) { var b = new Uint8Array(n); for (var i = 0; i < n; i++) b[i] = (i * 37 + 11) & 255; return b; }
function put(b, o, s) { for (var i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i) & 255; return o + s.length; }
function wide(s) { var a = new Uint8Array(s.length * 2); for (var i = 0; i < s.length; i++) { a[2 * i] = s.charCodeAt(i) & 255; a[2 * i + 1] = s.charCodeAt(i) >> 8; } return a; }
function be16(v) { return new Uint8Array([v >> 8 & 255, v & 255]); }
function be32(v) { var a = new Uint8Array(4); U.wbe32(a, 0, v); return a; }
function asc(s) { return U.fromLatin1(s); }

/* ---- DWG ---- */
[['AC1014', 'R14'], ['AC1015', '2000/2000i/2002'], ['AC1018', '2004/2005/2006'], ['AC1021', '2007/2008/2009'], ['AC1024', '2010/2011/2012'], ['AC1027', '2013–2017'], ['AC1032', '2018']].forEach(function (v) {
  var b = fill(8192); put(b, 0, v[0] + '\0\0\0\0\0'); U.w32(b, 0x0D, 0); U.w32(b, 0x15, 0);
  var x = run(b, 'mat-bang.dwg'); ok(x.a.loai === 'dwg' && x.p.phienBan === v[0] && x.p.phanMem.indexOf(v[1]) >= 0, v[0] + ' ' + x.p.phanMem);
  ok(/DWG TrueView/.test(x.bc) && /opendesign\.com/.test(x.bc), v[0] + ': báo cáo có link');
});
var SENT = [0x1F, 0x25, 0x6D, 0x07, 0xD4, 0x36, 0x28, 0x28, 0x9D, 0x57, 0xCA, 0x3F, 0x9D, 0x44, 0x10, 0x2B];
function r14(coAnh) {
  var b = fill(8192); put(b, 0, 'AC1014\0\0\0\0\0'); U.w32(b, 0x15, 0); U.w32(b, 0x0D, 512);
  if (coAnh) { b.set(SENT, 512); b[532] = 1; b[533] = 2; U.w32(b, 534, 600); U.w32(b, 538, 56); b.fill(0, 600, 656); U.w32(b, 600, 40); U.w32(b, 604, 2); U.w32(b, 608, 2); U.w16(b, 612, 1); U.w16(b, 614, 24); }
  return b;
}
var x = run(r14(true), 'r14.dwg'); ok(!!x.f('dwg-pv') && x.f('dwg-pv').nivel === 'ok', 'R14 có ảnh xem trước: ' + JSON.stringify(x.f('dwg-pv')));
var o = []; KP.formats.dwg.repair(r14(true), x.a.ctx, o); ok(o.some(function (f) { return /xem-truoc\.bmp$/.test(f.name); }), 'R14 trích BMP');
x = run(r14(false), 'r14.dwg'); ok(!x.f('dwg-pv') && x.a.suckhoe === 'tot', 'R14 không ảnh: không báo giả, ' + x.a.suckhoe);
var tl = r14(false); put(tl, 1000, '\0TUONG\0'); x = run(tl, 'r14.dwg'); ok(x.a.ctx.dwgStr.ascii.indexOf('TUONG') >= 0, 'R14 đọc tên layer 5 ký tự');

/* ---- DXF ---- */
var dxf = '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nLINE\n8\n0\n10\n0\n20\n0\n11\n1\n21\n1\n0\nENDSEC\n0\nEOF\n';
x = run(asc(dxf), 'a.dxf'); ok(x.p.phienBan === 'AC1015' && /2000/.test(x.p.phanMem), 'DXF ' + x.p.phanMem);
x = run(asc(dxf.replace(/9\n\$ACADVER\n1\nAC1015\n/, '')), 'b.dxf'); ok(!x.a.phienBan, 'DXF không $ACADVER: không đoán');

/* ---- SKP ---- */
function skp(v) { var b = fill(8000); var h = wide('SketchUp Model'), w = wide('{' + v + '}'); b.set([0xFF, 0xFE, 0xFF, 0x0E], 0); b.set(h, 4); b.set([0xFF, 0xFE, 0xFF, w.length / 2], 4 + h.length); b.set(w, 8 + h.length); return b; }
[['6.0.312', 'SketchUp 6', '2007'], ['7.0.8657', 'SketchUp 7', '2008'], ['8.0.3117', 'SketchUp 8', '2010'], ['13.0.3689', 'SketchUp 2013', '2013'], ['16.0.1', 'SketchUp 2016', '2016'], ['21.0.339', 'SketchUp 2021', '2021']].forEach(function (v) {
  var x = run(skp(v[0]), 'nha.skp'); ok(x.p.phanMem === v[1] && x.p.nam === v[2], 'SKP ' + v[0] + ' -> ' + x.p.phanMem + ' ' + x.p.nam);
  ok(x.f('skp-hdr') && x.f('skp-hdr').tieuDe.indexOf(v[2] === x.p.nam && +v[0].split('.')[0] >= 13 ? v[2] : v[0]) >= 0, 'SKP tiêu đề ' + (x.f('skp-hdr') || {}).tieuDe);
});
x = run(skp('8.0.3117'), 'nha.skb'); ok(x.a.loai === 'skp' && /\.skb/.test(x.p.ghiChu), '.skb: ' + x.p.ghiChu);

/* ---- PSD ---- */
function res(id, data) { var pad = data.length % 2; return U.concat([asc('8BIM'), be16(id), new Uint8Array(2), be32(data.length), data, new Uint8Array(pad)]); }
function uni(s) { var a = [be32(s.length)]; for (var i = 0; i < s.length; i++) a.push(be16(s.charCodeAt(i))); return U.concat(a); }
function verInfo(real, w, r) { return U.concat([be32(1), new Uint8Array([real]), uni(w), uni(r), be32(1)]); }
var jpg = new Uint8Array(60); jpg.set([0xFF, 0xD8, 0xFF, 0xE0]); jpg.set([0xFF, 0xD9], 58);
function thumb() { return U.concat([new Uint8Array(28), jpg]); }
function psd(list) { var ir = U.concat(list); return U.concat([asc('8BPS'), be16(1), new Uint8Array(6), be16(3), be32(4), be32(4), be16(8), be16(3), be32(0), be32(ir.length), ir, be32(0), be16(0), fill(48)]); }
x = run(psd([res(1057, verInfo(1, 'Adobe Photoshop', 'Adobe Photoshop CS3'))]), 'a.psd'); ok(x.p.phanMem === 'Adobe Photoshop CS3' && x.p.nam === '2007', 'PSD CS3: ' + x.p.phanMem + ' ' + x.p.nam);
x = run(psd([res(1060, asc('<x xmp:CreatorTool="Adobe Photoshop CS5 Windows" xmp:CreateDate="2011-03-02T10:00:00"/>'))]), 'b.psd'); ok(x.p.nam === '2010' && /2011-03-02/.test(x.p.ghiChu), 'PSD XMP ' + x.p.nam + ' ' + x.p.ghiChu);
x = run(psd([res(1033, thumb())]), 'c.psd'); ok(x.a.ctx.psd.thumb && x.a.ctx.psd.thumbBGR === true && /đảo/.test(x.f('psd-tn').tieuDe), 'thumbnail 1033');
ok(x.p.nam === '' && /không ghi tên/.test(x.p.phanMem), 'PSD không tên: không đoán năm');
x = run(psd([res(1033, thumb()), res(1036, thumb())]), 'd.psd'); ok(x.a.ctx.psd.thumbBGR === false, '1036 được ưu tiên');
var kg = psd([res(1057, verInfo(0, 'Adobe Photoshop', 'Adobe Photoshop CS6')), res(1036, thumb())]);
x = run(kg, 'e.psd'); ok(x.a.ctx.psd.noReal === true && !!x.f('psd-khong-gop') && x.a.suckhoe === 'tot' && KP._psdComposite(kg, x.a.ctx.psd) === null, 'không kèm ảnh gộp');
var cut = kg.subarray(0, kg.length - 4); x = run(cut, 'e.psd'); ok(!x.r.some(function (f) { return /anh-gop\.png$/.test(f.name); }), 'không xuất ảnh gộp trắng');

/* ---- Revit ---- */
['Autodesk Revit 2008 (Build: x)', 'Autodesk Revit Architecture 2010 (Build: 20090303_1700)', 'Autodesk Revit Structure 2012', 'Autodesk Revit MEP 2011', 'Autodesk Revit 2016 (Build: 20150220_1215(x64))'].forEach(function (s) {
  var nam = /(20\d\d)/.exec(s)[1]; ok(KP.revit.parseInfo('Revit Build: ' + s + '\r\n').nam === nam, 'BasicFileInfo ' + s);
  var b = new Uint8Array(4096); b.set([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]); b.set(wide('Revit Build: ' + s + '\r\n'), 2000);
  var x = run(b, 'cu.rvt'); ok(x.p.phanMem === 'Revit ' + nam && x.p.motChieu === true && /KHÔNG lưu lùi/.test(x.p.cachMo), 'RVT ' + s + ' -> ' + x.p.phanMem);
  ok(/chỉ nhận RVT từ 2015/.test(x.p.cachMo) === +nam < 2015, 'Viewer ' + nam);
});

/* ---- Rhino ---- */
[['2', 'Rhino 2'], ['3', 'Rhino 3'], ['4', 'Rhino 4'], ['50', 'Rhino 5'], ['70', 'Rhino 7']].forEach(function (v) {
  var b = fill(4096); put(b, 0, '3D Geometry File Format ' + ('        ' + v[0]).slice(-8));
  var x = run(b, 'm.3dm'); ok(x.p.phanMem === v[1], '3DM ' + v[0] + ' -> ' + x.p.phanMem); ok(!/trở xuống/.test(x.f('r3dm-ver').tieuDe), '3DM nhãn');
});

/* không phải file phần mềm thiết kế: không thêm gì */
x = run(asc('xin chào\n'), 'a.txt'); ok(!x.a.phienBan && !x.f('phien-ban'), 'txt');
ok(!run(new Uint8Array(0), 'a.dwg').a.phienBan, 'file 0 byte');

console.log((fail ? 'CÓ LỖI: ' : 'ĐẠT ') + pass + '/' + (pass + fail) + ' (mẫu giả)');
process.exit(fail ? 1 : 0);

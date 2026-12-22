#!/usr/bin/env node
/* Kiểm KP.timBanDuPhong(tenFile) theo đuôi: mỗi đuôi phải có gợi ý của đúng phần mềm,
   không lẫn gợi ý của phần mềm khác; đuôi lạ chỉ có gợi ý chung. Chạy: node kiem-thu/kiem-du-phong.js */
var KP = require('../cli/nap.js')();

var APP = ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop'];
// [tên file, từ khóa phần mềm đúng, các phần mềm không được xuất hiện]
var CA = [
  ['Bao-cao.docx', 'Word', ['Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Bang-tinh.xlsx', 'Excel', ['Word', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Trinh-bay.pptx', 'PowerPoint', ['Word', 'Excel', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Mat-bang.dwg', 'AutoCAD', ['Word', 'Excel', 'PowerPoint', 'SketchUp', 'Revit', 'Photoshop']],
  ['Nha-pho.skp', 'SketchUp', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'Revit', 'Photoshop']],
  ['Toa-nha.rvt', 'Revit', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Photoshop']],
  ['Phoi-canh.psd', 'Photoshop', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit']],
  ['Ho-so.pdf', 'PDF', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Anh-hien-truong.jpg', 'Ảnh', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Anh-goc.CR3', 'RAW', ['Word', 'Excel', 'PowerPoint', 'AutoCAD', 'SketchUp', 'Revit', 'Photoshop']],
  ['Ban-ve.xyz', null, APP]
];

var pass = 0, fail = 0;
function ok(cond, mota) { if (cond) pass++; else { fail++; console.log('✗ ' + mota); } }

CA.forEach(function (c) {
  var ten = c[0], tu = c[1], cam = c[2];
  var g = KP.timBanDuPhong(ten);
  ok(Array.isArray(g) && g.length >= 2, ten + ': trả mảng có ít nhất 2 gợi ý');
  var all = g.join('\n');
  if (tu) ok(all.indexOf(tu) >= 0, ten + ': thiếu gợi ý của ' + tu);
  cam.forEach(function (app) { ok(all.indexOf(app) < 0, ten + ': lẫn gợi ý của ' + app); });
  ok(g.every(function (s) { return typeof s === 'string' && s.length > 10; }), ten + ': gợi ý là chuỗi có nội dung');
  ok(all.indexOf('Previous Versions') >= 0, ten + ': có gợi ý chung (Previous Versions)');
});

// Gợi ý theo đúng tên file (không dùng tên mẫu)
var dwg = KP.timBanDuPhong('Mat-bang.dwg').join('\n');
ok(dwg.indexOf('Mat-bang.bak') >= 0 && dwg.indexOf('Mat-bang.sv$') >= 0, 'dwg: gợi ý .bak và .sv$ theo đúng tên gốc');
var skp = KP.timBanDuPhong('Nha-pho.skp').join('\n');
ok(skp.indexOf('Nha-pho.skb') >= 0, 'skp: gợi ý .skb theo đúng tên gốc');
var rvt = KP.timBanDuPhong('Toa-nha.rvt').join('\n');
ok(rvt.indexOf('Toa-nha.0001.rvt') >= 0 && rvt.indexOf('Backup') >= 0, 'rvt: gợi ý Backup và tên .0001.rvt');
var doc = KP.timBanDuPhong('Bao-cao.docx').join('\n');
ok(doc.indexOf('~$Bao-cao.docx') >= 0, 'docx: gợi ý file khóa ~$ đúng tên');

// Đuôi viết hoa, đường dẫn, rỗng, null: không được ném lỗi
ok(KP.timBanDuPhong('C:\\Hồ sơ\\BAO-CAO.DOCX').join('\n').indexOf('Word') >= 0, 'đuôi viết hoa + đường dẫn Windows nhận đúng Word');
ok(KP.timBanDuPhong('').length === KP.timBanDuPhong('ten-khong-duoi').length, 'tên rỗng và tên không đuôi chỉ trả gợi ý chung');
ok(KP.timBanDuPhong(null).length >= 2, 'null không ném lỗi');
ok(KP.timBanDuPhong(undefined).length >= 2, 'undefined không ném lỗi');
// Mỗi lần gọi trả mảng mới (không bị sửa chồng)
var a1 = KP.timBanDuPhong('x.docx'); a1.push('rác'); ok(KP.timBanDuPhong('x.docx').indexOf('rác') < 0, 'mỗi lần gọi trả mảng riêng, không sửa chồng');

console.log('Kiểm dự phòng theo đuôi: ' + pass + ' đạt, ' + fail + ' lệch (' + CA.length + ' đuôi).');
process.exitCode = fail ? 1 : 0;

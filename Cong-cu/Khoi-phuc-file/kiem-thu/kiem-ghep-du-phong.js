// Kiểm ghép file hỏng với bản dự phòng theo tên/loại
var KP = require('../cli/nap.js')();
var f = function (name, loai, suckhoe, mtime) { return { name: name, loai: loai, suckhoe: suckhoe, mtime: mtime || 1, size: 10 }; };
var items = [
  f('A/mat-bang.dwg', 'zero', 'hong'), f('A/mat-bang.bak', 'dwg', 'tot', 5), f('A/mat-bang.sv$', 'dwg', 'tot', 9),
  f('B/nha.skp', 'unknown', 'khong-cuu'), f('B/nha.skb', 'skp', 'tot'),
  f('C/toa.rvt', 'rvt', 'hong'), f('C/Backup/toa.0001.rvt', 'rvt', 'tot'), f('C/toa.0003.rvt', 'rvt', 'tot'),
  f('D/bc.docx', 'docx', 'hong'), f('D/bc (1).docx', 'docx', 'tot'), f('E/bc.docx', 'docx', 'tot'),
  f('F/x.psd', 'zero', 'hong'), f('F/x.bak', 'pdf', 'tot'), f('F/xy.psd', 'psd', 'tot'),
  f('G/y.dwg', 'zero', 'hong'), f('G/y.bak', 'dwg', 'hong'),
  f('H/z.3dm', 'zero', 'hong'), f('H/z.3dmbak', 'r3dm', 'tot'),
  f('I/tot.dwg', 'dwg', 'tot'), f('I/tot.bak', 'dwg', 'tot')
];
var m = KP.ghepBanDuPhong(items), loi = 0;
function ok(c, t) { if (!c) { loi++; console.log('LỖI', t); } }
function ten(k) { return (m[k] || []).map(function (x) { return items[x.i].name; }).join(' | '); }
ok(ten(0) === 'A/mat-bang.sv$ | A/mat-bang.bak', 'dwg: bản mới nhất trước: ' + ten(0));
ok(ten(3) === 'B/nha.skb', 'skb: ' + ten(3));
ok(ten(5) === 'C/toa.0003.rvt | C/Backup/toa.0001.rvt', 'revit: ' + ten(5));
ok(ten(8) === 'D/bc (1).docx | E/bc.docx', 'docx copy rồi cùng tên khác thư mục: ' + ten(8));
ok(!m[11], 'sai loại/khác tên không ghép: ' + ten(11));
ok(!m[14], 'bản dự phòng hỏng không ghép');
ok(ten(16) === 'H/z.3dmbak', '3dmbak: ' + ten(16));
ok(!m[18], 'file tốt không ghép');
console.log(loi ? 'CÓ ' + loi + ' LỖI' : 'ĐẠT tất cả'); process.exit(loi ? 1 : 0);

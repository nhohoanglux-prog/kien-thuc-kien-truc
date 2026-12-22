/* Danh sách ca hỏng giả. Mỗi ca: bien(bytes) -> bytes hỏng; mong = kỳ vọng nhanh; kiemTra = cách xac-nhan.py mở lại. */
module.exports = function (KP) {
  function cut(frac) { return function (b) { return b.subarray(0, Math.floor(b.length * frac)); }; }
  function cutAt(n) { return function (b) { return b.subarray(0, n); }; }
  function dropTail(n) { return function (b) { return b.subarray(0, b.length - n); }; }
  function zeroRange(s, n) { return function (b) { var c = new Uint8Array(b); for (var i = s; i < s + n && i < c.length; i++) c[i] = 0; return c; }; }
  function flip(pos, n) { return function (b) { var c = new Uint8Array(b); var p = typeof pos === 'number' && pos < 1 ? Math.floor(c.length * pos) : pos; for (var i = 0; i < n; i++) c[p + i] ^= 0xA5; return c; }; }
  function junk(n) { return function (b) { var j = new Uint8Array(n); for (var i = 0; i < n; i++) j[i] = (i * 31 + 7) & 255; var o = new Uint8Array(n + b.length); o.set(j); o.set(b, n); return o; }; }
  function zeros(n) { return function () { return new Uint8Array(n); }; }
  function zeroTail(frac) { return function (b) { var c = new Uint8Array(b), s = Math.floor(c.length * frac); for (var i = s; i < c.length; i++) c[i] = 0; return c; }; }
  function noise(seed) { return function (b) { var c = new Uint8Array(b.length), x = seed || 12345; for (var i = 0; i < c.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; c[i] = (x >> 16) & 255; } return c; }; }
  function chain() { var f = Array.prototype.slice.call(arguments); return function (b) { return f.reduce(function (a, fn) { return fn(a); }, b); }; }
  var K = [];
  function add(id, mau, mota, bien, kiemTra, mong, tenHong) { K.push({ id: id, mau: mau, mota: mota, bien: bien, kiemTra: kiemTra, mong: mong, tenHong: tenHong }); }
  // ----- Office / ZIP -----
  ['van-ban.docx:docx', 'bang-tinh.xlsx:xlsx', 'trinh-bay.pptx:pptx'].forEach(function (s) {
    var m = s.split(':')[0], k = s.split(':')[1];
    add(k + '-lanh', m, 'File lành (không được báo sai)', function (b) { return b; }, k, { loai: k, suckhoe: 'tot', coFile: false });
    add(k + '-cut-60', m, 'Cắt cụt còn 60%', cut(0.6), k, { loai: k, suckhoe: 'hong', coFile: true });
    add(k + '-cut-95', m, 'Cắt cụt còn 95% (mất thư mục trung tâm)', cut(0.95), k, { loai: k, suckhoe: 'hong', coFile: true });
    add(k + '-mat-cd', m, 'Mất 3 KB cuối (EOCD)', dropTail(3000), k, { loai: k, suckhoe: 'hong', coFile: true });
    add(k + '-rac-truoc', m, 'Có 700 byte rác phía trước', junk(700), k, { suckhoe: ['hong', 'nhe'], coFile: true });
    add(k + '-lat-bit', m, 'Đổi bit giữa file', flip(0.4, 40), k, { suckhoe: ['hong', 'nhe'], coFile: true });
    add(k + '-dau-0', m, 'Ghi đè 4 byte đầu bằng 0', zeroRange(0, 4), k, { coFile: true });
    add(k + '-duoi-0', m, 'Phần đuôi 30% toàn số 0', zeroTail(0.7), k, { coFile: true });
  });
  // ----- PDF -----
  ['ban-ve.pdf:pdf', 'ban-ve-objstm.pdf:pdfo'].forEach(function (s) {
    var m = s.split(':')[0], k = s.split(':')[1];
    add(k + '-lanh', m, 'PDF lành', function (b) { return b; }, 'pdf', { loai: 'pdf', suckhoe: 'tot', coFile: false });
    add(k + '-cut-50', m, 'PDF cắt cụt 50%', cut(0.5), 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true });
    add(k + '-cut-90', m, 'PDF cắt cụt 90%', cut(0.9), 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true });
    add(k + '-mat-xref', m, 'Mất 600 byte cuối (xref/trailer)', dropTail(600), 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true });
    add(k + '-rac-truoc', m, 'Rác 300 byte phía trước', junk(300), 'pdf', { loai: 'pdf', coFile: true });
    add(k + '-startxref-sai', m, 'startxref trỏ sai', function (b) { var s = KP.util.latin1(b), i = s.lastIndexOf('startxref'); var t = s.substring(0, i) + 'startxref\n12345\n%%EOF\n'; return KP.util.fromLatin1(t); }, 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true });
    add(k + '-lat-bit', m, 'Đổi bit giữa file', flip(0.5, 60), 'pdf2', { loai: 'pdf' });
    add(k + '-duoi-0', m, 'Đuôi 25% toàn số 0', zeroTail(0.75), 'pdf', { loai: 'pdf', coFile: true });
  });
  // ----- Ảnh -----
  [['anh.jpg', 'jpg'], ['anh.png', 'png'], ['anh.gif', 'gif'], ['anh.bmp', 'bmp']].forEach(function (x) {
    var m = x[0], k = x[1];
    add(k + '-lanh', m, 'Ảnh lành', function (b) { return b; }, 'img', { loai: k, suckhoe: 'tot', coFile: false });
    add(k + '-cut-50', m, 'Ảnh cắt cụt 50%', cut(0.5), 'imgp', { loai: k, suckhoe: 'hong', coFile: true });
    add(k + '-cut-85', m, 'Ảnh cắt cụt 85%', cut(0.85), 'imgp', { loai: k, suckhoe: 'hong', coFile: true });
    if (k !== 'bmp') add(k + '-duoi-0', m, 'Đuôi 40% toàn số 0', zeroTail(0.6), 'imgp', { loai: k, coFile: true });
    add(k + '-dau-0', m, 'Ghi đè 4 byte đầu bằng 0', zeroRange(0, 4), 'imgp', { coFile: true });
    add(k + '-rac-truoc', m, 'Rác 200 byte phía trước', junk(200), 'imgp', { coFile: true });
  });
  add('png-lat-bit', 'anh.png', 'PNG đổi bit giữa', flip(0.5, 8), 'imgp', { loai: 'png', coFile: true, suckhoe: 'hong' });
  add('png-crc-ihdr', 'anh.png', 'PNG hỏng CRC của IHDR', flip(29, 1), 'img', { loai: 'png', coFile: true });
  add('jpg-sai-duoi', 'anh.jpg', 'JPEG đặt đuôi .png', function (b) { return b; }, 'img', { loai: 'jpg', coFile: true, ma: ['sai-duoi'] }, 'anh.png');
  add('jpg-ra-doi-0', 'anh.jpg', 'JPEG có cụm số 0 giữa dữ liệu', zeroRange(20000, 3000), 'imgp', { loai: 'jpg' });
  // ----- PSD -----
  ['anh-rle.psd:psdr', 'anh-raw.psd:psdw'].forEach(function (x) {
    var m = x.split(':')[0], k = x.split(':')[1];
    add(k + '-lanh', m, 'PSD lành', function (b) { return b; }, null, { loai: 'psd', suckhoe: 'tot', coFile: false });
    add(k + '-cut-70', m, 'PSD cắt cụt 70%', cut(0.7), 'imgp', { loai: 'psd', suckhoe: 'hong', coFile: true });
    add(k + '-cut-30', m, 'PSD cắt cụt 30%', cut(0.3), 'imgp', { loai: 'psd', suckhoe: 'hong' });
    add(k + '-dau-0', m, 'PSD ghi đè 4 byte đầu', zeroRange(0, 4), null, { loai: 'psd' });
    add(k + '-duoi-0', m, 'PSD đuôi 50% số 0', zeroTail(0.5), 'imgp', { loai: 'psd', suckhoe: 'hong' });
  });
  // ----- DXF / DWG / SKP / RVT / DOC / RAW / TIFF -----
  add('dxf-lanh', 'mat-bang.dxf', 'DXF lành', function (b) { return b; }, null, { loai: 'dxf', suckhoe: 'tot', coFile: false });
  add('dxf-cut-60', 'mat-bang.dxf', 'DXF cắt cụt 60%', cut(0.6), 'dxf', { loai: 'dxf', suckhoe: 'hong', coFile: true });
  add('dxf-cut-giua-dong', 'mat-bang.dxf', 'DXF cắt giữa dòng', cutAt(4321), 'dxf', { loai: 'dxf', suckhoe: 'hong', coFile: true });
  add('dxf-nul', 'mat-bang.dxf', 'DXF có 200 byte NUL', zeroRange(3000, 200), 'dxf', { loai: 'dxf', suckhoe: 'hong', coFile: true });
  add('dxf-sai-duoi', 'mat-bang.dxf', 'DXF đặt đuôi .txt', function (b) { return b; }, null, { loai: 'dxf' }, 'mat-bang.txt');
  add('dwg-lanh', 'ban-ve.dwg', 'DWG lành (giả)', function (b) { return b; }, null, { loai: 'dwg', coFile: false });
  add('dwg-duoi-0', 'ban-ve.dwg', 'DWG đuôi 5 KB số 0', function (b) { var c = new Uint8Array(b); for (var i = c.length - 5000; i < c.length; i++) c[i] = 0; return c; }, null, { loai: 'dwg', suckhoe: 'hong', ma: ['dwg-0'] });
  add('dwg-cut', 'ban-ve.dwg', 'DWG cắt còn 800 byte', cutAt(800), null, { loai: 'dwg', suckhoe: 'hong' });
  add('skp-lanh', 'mo-hinh.skp', 'SKP lành (giả)', function (b) { return b; }, null, { loai: 'skp' });
  add('skp-duoi-0', 'mo-hinh.skp', 'SKP đuôi số 0', zeroTail(0.4), null, { loai: 'skp', suckhoe: 'hong', ma: ['skp-0'] });
  add('rvt-lanh', 'nha-may.rvt', 'Revit lành (giả)', function (b) { return b; }, null, { loai: 'rvt', coFile: false });
  add('rvt-cut-50', 'nha-may.rvt', 'Revit cắt cụt 50%', cut(0.5), null, { suckhoe: 'hong' });
  add('rvt-cut-5', 'nha-may.rvt', 'Revit cắt còn 5%', cut(0.05), null, { suckhoe: 'hong' });
  add('doc-lanh', 'van-ban.doc', 'DOC cũ lành', function (b) { return b; }, null, { loai: 'ole', coFile: false });
  add('doc-cut-70', 'van-ban.doc', 'DOC cũ cắt 70%', cut(0.7), null, { loai: 'ole', suckhoe: 'hong' });
  add('raw-lanh', 'anh-may.dng', 'RAW (DNG giả) lành', function (b) { return b; }, null, { loai: 'raw' });
  add('raw-cut-ngoai', 'anh-may.dng', 'RAW cắt 90% (cắt vào phần rác sau cùng, ảnh nhúng còn)', cut(0.9), 'img', { loai: 'raw' });
  add('raw-cut-20', 'anh-may.dng', 'RAW cắt 20% (cắt giữa ảnh nhúng lớn)', cut(0.2), 'img', { loai: 'raw', suckhoe: 'hong', coFile: true });
  add('raw-cut-30', 'anh-may.dng', 'RAW cắt 30%', cut(0.3), 'img', { loai: 'raw' });
  add('tif-lanh', 'anh.tif', 'TIFF lành', function (b) { return b; }, 'img', { loai: 'tif', suckhoe: 'tot', coFile: false });
  add('tif-cut-60', 'anh.tif', 'TIFF cắt 60%', cut(0.6), 'imgp', { loai: 'tif', suckhoe: 'hong', coFile: true });
  add('docx-sai-duoi', 'van-ban.docx', 'DOCX bị đặt đuôi .xlsx', function (b) { return b; }, 'docx', { loai: 'docx', coFile: true, ma: ['sai-duoi'] }, 'van-ban.xlsx');
  add('docx-khong-duoi', 'van-ban.docx', 'DOCX mất đuôi', function (b) { return b; }, 'docx', { loai: 'docx', coFile: true }, 'van-ban');
  add('rong-0kb', 'van-ban.docx', 'File 0 KB', zeros(0), null, { loai: 'zero', suckhoe: 'khong-cuu', coFile: false, ma: ['rong'] });
  add('toan-0', 'van-ban.docx', 'Toàn số 0 (100 KB)', zeros(100000), null, { loai: 'zero', suckhoe: 'khong-cuu', coFile: false, ma: ['toan-0'] });
  add('ransom-docx', 'van-ban.docx', 'Ransomware giả: nội dung ngẫu nhiên + đuôi .locked', chain(noise(5)), null, { suckhoe: 'khong-cuu', coFile: false, ma: ['ransom-ext'] }, 'van-ban.docx.locked');
  add('ransom-jpg', 'anh.jpg', 'Ransomware giả: đuôi .id-9F2A.[email-gia].phobos', noise(9), null, { suckhoe: 'khong-cuu', coFile: false, ma: ['ransom-ext'] }, 'anh.jpg.id-9F2A.[email-gia].phobos');

  // ----- Đợt 5: thêm ca (0 KB, đuôi sai, chèn byte lệch offset, đầu file, CAD/Revit/SKP/PSD/RAW) -----
  function insertAt(frac, n) { return function (b) { var p = Math.floor(b.length * frac), o = new Uint8Array(b.length + n); o.set(b.subarray(0, p)); for (var i = 0; i < n; i++) o[p + i] = 0x20 + (i % 7); o.set(b.subarray(p), p + n); return o; }; }
  function setBytes(pos, arr) { return function (b) { var c = new Uint8Array(b); for (var i = 0; i < arr.length; i++) c[pos + i] = arr[i]; return c; }; }
  function repl(from, to) { return function (b) { var t = ''; for (var i = 0; i < b.length; i++) t += String.fromCharCode(b[i]); var k = t.indexOf(from); if (k < 0) return b; t = t.slice(0, k) + to + t.slice(k + from.length); var o = new Uint8Array(t.length); for (i = 0; i < t.length; i++) o[i] = t.charCodeAt(i) & 255; return o; }; }
  [['van-ban.docx', 'docx'], ['bang-tinh.xlsx', 'xlsx'], ['ban-ve.pdf', 'pdf'], ['anh.jpg', 'jpg'], ['anh.png', 'png'], ['ban-ve.dwg', 'dwg'], ['mo-hinh.skp', 'skp'], ['nha-may.rvt', 'rvt'], ['anh-rle.psd', 'psd']].forEach(function (x) {
    add(x[1] + '-0kb', x[0], 'File 0 KB (đồng bộ lỗi/ghi hỏng)', zeros(0), null, { suckhoe: 'khong-cuu', coFile: false }, x[0]);
    add(x[1] + '-toan-0', x[0], 'File toàn số 0 (ổ chưa ghi)', function (b) { return new Uint8Array(b.length); }, null, { suckhoe: 'khong-cuu', coFile: false });
  });
  add('docx-chen-giua', 'van-ban.docx', 'Chèn 40 byte lạ giữa file (lệch toàn bộ offset)', insertAt(0.5, 40), 'docx', { suckhoe: ['hong', 'nhe'], coFile: true });
  add('xlsx-chen-giua', 'bang-tinh.xlsx', 'Chèn 40 byte lạ giữa file', insertAt(0.5, 40), 'xlsx', { suckhoe: ['hong', 'nhe'], coFile: true });
  add('pdf-chen-giua', 'ban-ve.pdf', 'PDF chèn 40 byte giữa file (xref lệch)', insertAt(0.5, 40), 'pdf', { loai: 'pdf', suckhoe: ['hong', 'nhe'], coFile: true });
  add('pdf-mat-eof', 'ban-ve.pdf', 'PDF mất %%EOF và trailer', function (b) { var t = new TextDecoder('latin1').decode(b), k = t.lastIndexOf('trailer'); return b.subarray(0, k > 0 ? k : b.length - 60); }, 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true });
  add('pdf-giua-0', 'ban-ve.pdf', 'PDF 1 KB giữa file bị ghi 0', zeroRange(900, 1000), 'pdf', { loai: 'pdf', suckhoe: ['hong', 'nhe'] });
  add('pdf-sai-duoi-jpg', 'ban-ve.pdf', 'PDF bị đổi tên thành .jpg', function (b) { return b; }, null, { loai: 'pdf' }, 'ban-ve.jpg');
  add('jpg-sai-duoi-dwg', 'anh.jpg', 'Ảnh JPG bị đổi đuôi .dwg', function (b) { return b; }, null, { loai: 'jpg' }, 'anh.dwg');
  add('png-mat-iend', 'anh.png', 'PNG mất 12 byte IEND', dropTail(12), 'imgp', { loai: 'png', suckhoe: ['hong', 'nhe'] });
  add('png-ihdr-hong', 'anh.png', 'PNG hỏng CRC IHDR', flip(20, 2), 'imgp', { loai: 'png', suckhoe: ['hong', 'nhe'] });
  add('jpg-giua-0', 'anh.jpg', 'JPG 2 KB giữa file ghi 0', zeroRange(3000, 2000), 'imgp', { loai: 'jpg', suckhoe: ['hong', 'nhe'] });
  add('jpg-cut-10', 'anh.jpg', 'JPG chỉ còn 10%', cut(0.1), 'imgp', { loai: 'jpg', suckhoe: 'hong' });
  add('dwg-ban-sai', 'ban-ve.dwg', 'DWG ghi đè 6 byte đầu (mất phiên bản)', zeroRange(0, 6), null, { suckhoe: 'hong' });
  add('dwg-rac-truoc', 'ban-ve.dwg', 'DWG có 500 byte rác phía trước', junk(500), null, { loai: 'dwg', suckhoe: ['hong', 'nhe'] });
  add('dwg-giua-0', 'ban-ve.dwg', 'DWG giữa file ghi 0', zeroRange(1200, 4000), null, { loai: 'dwg' });
  add('dxf-mat-section', 'mat-bang.dxf', 'DXF mất đoạn ENDSEC cuối và EOF', function (b) { var t = new TextDecoder('latin1').decode(b), k = t.lastIndexOf('ENDSEC'); var o = t.slice(0, Math.max(0, k)); return new TextEncoder().encode(o); }, null, { loai: 'dxf', suckhoe: ['hong', 'nhe'], coFile: true });
  add('dxf-rac-truoc', 'mat-bang.dxf', 'DXF có 300 byte rác phía trước', junk(300), null, { suckhoe: 'hong', coFile: true });
  add('skp-cut-50', 'mo-hinh.skp', 'SKP cắt cụt 50% (giới hạn: định dạng SKP không công khai nên chưa phát hiện được cụt)', cut(0.5), null, { loai: 'skp' });
  add('skp-dau-0', 'mo-hinh.skp', 'SKP ghi đè 16 byte đầu', zeroRange(0, 16), null, { suckhoe: 'hong' });
  add('skp-rac-truoc', 'mo-hinh.skp', 'SKP có 200 byte rác phía trước', junk(200), null, { loai: 'skp' });
  add('rvt-dau-0', 'nha-may.rvt', 'Revit ghi đè 8 byte đầu (mất chữ ký OLE)', zeroRange(0, 8), null, { suckhoe: 'hong' });
  add('rvt-rac-truoc', 'nha-may.rvt', 'Revit có 300 byte rác phía trước', junk(300), null, { suckhoe: ['hong', 'nhe'] });
  add('rvt-giua-0', 'nha-may.rvt', 'Revit giữa file ghi 0', zeroRange(1024, 2048), null, { suckhoe: ['hong', 'nhe', 'tot'] });
  add('psd-sai-chu-ky', 'anh-rle.psd', 'PSD sai chữ ký 8BPS', setBytes(0, [0x38, 0x42, 0x50, 0x58]), 'imgp', { loai: 'psd' });
  add('psd-rac-truoc', 'anh-rle.psd', 'PSD có 256 byte rác phía trước', junk(256), 'imgp', { loai: 'psd' });
  add('dng-dau-0', 'anh-may.dng', 'RAW/DNG ghi đè 4 byte đầu', zeroRange(0, 4), null, { suckhoe: ['hong', 'nhe'] });
  add('dng-rac-truoc', 'anh-may.dng', 'RAW/DNG có 128 byte rác phía trước', junk(128), null, { suckhoe: ['hong', 'nhe'] });
  add('tif-dau-0', 'anh.tif', 'TIFF ghi đè 4 byte đầu', zeroRange(0, 4), null, { suckhoe: ['hong', 'nhe'] });
  add('ransom-xlsx', 'bang-tinh.xlsx', 'Ransomware giả đuôi .crypt + file đòi tiền', noise(11), null, { suckhoe: 'khong-cuu', coFile: false, ma: ['ransom-ext'] }, 'bang-tinh.xlsx.crypt');
  add('ransom-dwg', 'ban-ve.dwg', 'Ransomware giả đuôi .encrypted', noise(13), null, { suckhoe: 'khong-cuu', coFile: false }, 'ban-ve.dwg.encrypted');
  add('ransom-note', 'van-ban.docx', 'Ghi chú đòi tiền chuộc (README_DECRYPT.txt)', function () { return new TextEncoder().encode('All your files have been encrypted! To decrypt send 0.5 bitcoin to wallet and contact us by email.'); }, null, { coFile: false }, 'HOW_TO_DECRYPT.txt');
  // ----- ZIP thường -----
  add('zip-lanh', 'ho-so.zip', 'ZIP thường lành', function (b) { return b; }, null, { loai: 'zip', suckhoe: 'tot', coFile: false });
  add('zip-cut-70', 'ho-so.zip', 'ZIP cắt cụt 70%', cut(0.7), 'zip', { loai: 'zip', suckhoe: 'hong', coFile: true });
  add('zip-mat-cd', 'ho-so.zip', 'ZIP mất 3 KB cuối', dropTail(3000), 'zip', { loai: 'zip', suckhoe: 'hong', coFile: true });
  add('zip-rac-truoc', 'ho-so.zip', 'ZIP có 600 byte rác phía trước', junk(600), 'zip', { suckhoe: ['hong', 'nhe'], coFile: true });
  add('zip-lat-bit', 'ho-so.zip', 'ZIP đổi bit giữa file', flip(0.5, 30), 'zipl', { suckhoe: ['hong', 'nhe'], coFile: true });
  add('zip-chen-giua', 'ho-so.zip', 'ZIP chèn 40 byte giữa file', insertAt(0.5, 40), 'zip', { suckhoe: ['hong', 'nhe'], coFile: true });
  add('zip-duoi-0', 'ho-so.zip', 'ZIP đuôi 40% số 0', zeroTail(0.6), 'zip', { suckhoe: 'hong', coFile: true });
  add('zip-sai-duoi', 'ho-so.zip', 'ZIP bị đổi đuôi thành .docx', function (b) { return b; }, null, { loai: 'zip' }, 'ho-so.docx');
  // ----- IFC (BIM) -----
  add('ifc-lanh', 'mo-hinh.ifc', 'IFC lành', function (b) { return b; }, null, { loai: 'ifc', suckhoe: 'tot', coFile: false });
  add('ifc-cut-60', 'mo-hinh.ifc', 'IFC cắt cụt 60%', cut(0.6), 'ifc', { loai: 'ifc', suckhoe: 'hong', coFile: true });
  add('ifc-cut-giua-dong', 'mo-hinh.ifc', 'IFC cắt giữa một đối tượng', cutAt(60000 + 17), 'ifc', { loai: 'ifc', suckhoe: 'hong', coFile: true });
  add('ifc-mat-cuoi', 'mo-hinh.ifc', 'IFC mất 40 byte cuối', dropTail(40), 'ifc', { loai: 'ifc', suckhoe: 'hong', coFile: true });
  add('ifc-nul', 'mo-hinh.ifc', 'IFC đuôi 30% toàn số 0', zeroTail(0.7), 'ifc', { suckhoe: 'hong', coFile: true });
  // ----- PDF nhiều trang (kiểm số trang cứu được) -----
  add('pdf30-lanh', 'ho-so-30-trang.pdf', 'PDF 30 trang lành', function (b) { return b; }, null, { loai: 'pdf', suckhoe: 'tot', coFile: false });
  [30, 60, 90].forEach(function (pc) { add('pdf30-cut-' + pc, 'ho-so-30-trang.pdf', 'PDF 30 trang cắt còn ' + pc + '%', cut(pc / 100), 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true }); });
  add('pdfvn-lanh', 'ho-so-tieng-viet.pdf', 'PDF tiếng Việt (font nhúng) lành', function (b) { return b; }, null, { loai: 'pdf', suckhoe: 'tot', coFile: false });
  [40, 70].forEach(function (pc) { add('pdfvn-cut-' + pc, 'ho-so-tieng-viet.pdf', 'PDF tiếng Việt cắt còn ' + pc + '%', cut(pc / 100), 'pdf', { loai: 'pdf', suckhoe: 'hong', coFile: true }); });
  add('pdfvn-giua-0', 'ho-so-tieng-viet.pdf', 'PDF tiếng Việt: 3 KB giữa file ghi 0', zeroRange(12000, 3000), 'pdf', { loai: 'pdf', suckhoe: ['hong', 'nhe'], coFile: true });
  [['anh.webp', 'webp'], ['anh-tien-trinh.jpg', 'jpgp'], ['anh-cmyk.jpg', 'jpgc'], ['anh-xam.png', 'pngx']].forEach(function (x) {
    var m = x[0], k = x[1], lo = m.split('.').pop() === 'jpg' ? 'jpg' : m.split('.').pop();
    add(k + '-lanh', m, 'Ảnh ' + m + ' lành', function (b) { return b; }, null, { loai: lo, suckhoe: 'tot', coFile: false });
    add(k + '-cut-50', m, 'Ảnh ' + m + ' cắt 50%', cut(0.5), lo === 'webp' ? null : 'imgp', { loai: lo, suckhoe: 'hong', coFile: true });
    add(k + '-giua-0', m, 'Ảnh ' + m + ' 2 KB giữa ghi 0', zeroRange(Math.floor(2000), 2000), 'imgp', { loai: lo, suckhoe: ['hong', 'nhe'] });
    add(k + '-dau-0', m, 'Ảnh ' + m + ' ghi đè 4 byte đầu', zeroRange(0, 4), null, { suckhoe: ['hong', 'nhe'] });
  });
  add('pdf30-giua-0', 'ho-so-30-trang.pdf', 'PDF 30 trang: 3 KB giữa file ghi 0', zeroRange(40000, 3000), 'pdf', { loai: 'pdf', suckhoe: ['hong', 'nhe'], coFile: true });
  add('pdf30-rac-sau', 'ho-so-30-trang.pdf', 'PDF 30 trang: thêm 2000 byte rác phía sau %%EOF', function (b) { var o = new Uint8Array(b.length + 2000); o.set(b); for (var i = 0; i < 2000; i++) o[b.length + i] = (i * 7) & 255; return o; }, 'pdf', { loai: 'pdf', coFile: true });
  add('3dm-lanh', 'mo-hinh.3dm', 'Rhino 3DM (giả) lành', function (b) { return b; }, null, { loai: 'r3dm', coFile: false });
  add('3dm-duoi-0', 'mo-hinh.3dm', 'Rhino 3DM đuôi số 0', zeroTail(0.5), null, { loai: 'r3dm', suckhoe: 'hong' });
  add('3dm-sai-duoi', 'mo-hinh.3dm', 'Rhino 3DM đổi đuôi .dwg', function (b) { return b; }, null, { loai: 'r3dm' }, 'mo-hinh.dwg');

  // ----- Đợt 9: thêm ca nhỏ cho TIFF / PSD / RAW / DWG / DXF (làm hết ca nhỏ trước khi tăng cỡ) -----
  function tailJunk(n) { return function (b) { var o = new Uint8Array(b.length + n); o.set(b); for (var i = 0; i < n; i++) o[b.length + i] = (i * 17 + 3) & 255; return o; }; }
  add('tif-giua-0', 'anh.tif', 'TIFF giữa file ghi 0 (3 KB)', zeroRange(20000, 3000), null, { loai: 'tif' });
  add('tif-lat-bit', 'anh.tif', 'TIFF đổi bit giữa', flip(0.5, 40), null, { loai: 'tif' });
  add('tif-cut-30', 'anh.tif', 'TIFF cắt 30%', cut(0.3), 'imgp', { loai: 'tif', suckhoe: 'hong' });
  add('tif-rac-truoc', 'anh.tif', 'TIFF có 100 byte rác phía trước', junk(100), null, { suckhoe: ['hong', 'nhe'] });
  add('tif-rac-sau', 'anh.tif', 'TIFF có 2 KB rác phía sau', tailJunk(2048), null, { loai: 'tif' });
  add('psd-giua-0', 'anh-rle.psd', 'PSD giữa file ghi 0 (2 KB)', zeroRange(30000, 2000), null, { loai: 'psd' });
  add('psd-lat-bit', 'anh-rle.psd', 'PSD đổi bit giữa', flip(0.5, 30), null, { loai: 'psd' });
  add('psd-raw-giua-0', 'anh-raw.psd', 'PSD raw giữa file ghi 0 (4 KB)', zeroRange(40000, 4000), null, { loai: 'psd' });
  add('psd-rac-sau', 'anh-rle.psd', 'PSD có 2 KB rác phía sau', tailJunk(2048), null, { loai: 'psd' });
  add('psd-raw-mat-duoi', 'anh-raw.psd', 'PSD raw mất 3 KB cuối', dropTail(3000), 'imgp', { loai: 'psd', suckhoe: 'hong', coFile: true });
  add('psd-raw-cut-20', 'anh-raw.psd', 'PSD raw cắt còn 20% (mới đủ kênh đầu)', cut(0.2), null, { loai: 'psd', suckhoe: 'hong' });
  add('dng-giua-0', 'anh-may.dng', 'RAW/DNG giữa file ghi 0 (4 KB)', zeroRange(30000, 4000), null, { loai: 'raw' });
  add('dng-lat-bit', 'anh-may.dng', 'RAW/DNG đổi bit giữa', flip(0.5, 30), null, { loai: 'raw' });
  add('dng-rac-sau', 'anh-may.dng', 'RAW/DNG có 2 KB rác phía sau', tailJunk(2048), null, { loai: 'raw' });
  add('dwg-lat-bit', 'ban-ve.dwg', 'DWG đổi bit giữa', flip(0.5, 30), null, { loai: 'dwg' });
  add('dwg-rac-sau', 'ban-ve.dwg', 'DWG có 2 KB rác phía sau', tailJunk(2048), null, { loai: 'dwg' });
  function dwg15(b) { var c = new Uint8Array(b); var v = 'AC1015'; for (var i = 0; i < 6; i++) c[i] = v.charCodeAt(i); c[0x15] = 3; c[0x16] = c[0x17] = c[0x18] = 0; var L = c.length, rec = [[0, 0x60, 0x400], [1, 0x460, 0x1000], [2, 0x1460, L - 0x1460]]; rec.forEach(function (r, k) { var o = 0x19 + k * 9; c[o] = r[0]; for (var j = 0; j < 4; j++) { c[o + 1 + j] = (r[1] >>> (8 * j)) & 255; c[o + 5 + j] = (r[2] >>> (8 * j)) & 255; } }); return c; }
  add('dwg15-lanh', 'ban-ve.dwg', 'DWG AC1015 (bảng vị trí) lành', dwg15, null, { loai: 'dwg', suckhoe: ['tot', 'nhe'], coFile: false });
  add('dwg15-cut-50', 'ban-ve.dwg', 'DWG AC1015 cắt 50% (bảng vị trí vượt độ dài)', chain(dwg15, cut(0.5)), null, { loai: 'dwg', suckhoe: 'hong' });
  add('dxf-lat-bit', 'mat-bang.dxf', 'DXF đổi bit giữa', flip(0.5, 20), 'dxf', { loai: 'dxf' });
  add('dxf-rac-sau', 'mat-bang.dxf', 'DXF có 2 KB rác phía sau', tailJunk(2048), 'dxf', { loai: 'dxf' });
  add('dxf-chen-dong', 'mat-bang.dxf', 'DXF chèn 300 byte lệch dòng giữa file', insertAt(0.5, 300), 'dxf', { loai: 'dxf' });

  // ----- Đợt 10: video MP4/MOV (kiểm cấu trúc khối, không giải mã hình) -----
  add('mp4-lanh', 'video.mp4', 'MP4 lành', function (b) { return b; }, null, { loai: 'mp4', suckhoe: 'tot', coFile: false });
  add('mp4-cut-50', 'video.mp4', 'MP4 cắt 50% (mất moov ở cuối)', cut(0.5), null, { loai: 'mp4', suckhoe: 'hong' });
  add('mp4-mat-moov', 'video.mp4', 'MP4 mất 1400 byte cuối (moov)', dropTail(1400), null, { loai: 'mp4', suckhoe: 'hong' });
  add('mp4fs-lanh', 'video-faststart.mp4', 'MP4 faststart lành', function (b) { return b; }, null, { loai: 'mp4', suckhoe: 'tot', coFile: false });
  add('mp4fs-cut-60', 'video-faststart.mp4', 'MP4 faststart cắt 60% (moov còn, mdat cụt)', cut(0.6), null, { loai: 'mp4', suckhoe: 'hong' });
  add('mp4-giua-0', 'video.mp4', 'MP4 giữa file ghi 0 (2 KB)', zeroRange(3000, 2000), null, { loai: 'mp4', suckhoe: ['nhe', 'hong', 'luu-y'] });
  add('mp4-sai-duoi', 'video.mp4', 'MP4 đặt đuôi .jpg', function (b) { return b; }, null, { loai: 'mp4' }, 'video.jpg');
  add('mp4-dau-0', 'video.mp4', 'MP4 ghi đè 8 byte đầu bằng 0', zeroRange(0, 8), null, { suckhoe: ['hong', 'nhe'] });
  return K;
};

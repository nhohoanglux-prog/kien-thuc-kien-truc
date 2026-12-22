/* Độ khó của một ca cứu và MÔ PHỎNG chi phí nếu giao cho AI làm tay. Công cụ này chạy trong trình duyệt, không tốn token nào.
   Giá token: https://platform.claude.com/docs/en/about-claude/pricing (xem 22.12.2026). Số token là GIẢ ĐỊNH (suy luận), không phải số đo cho từng file. */
(function (root) {
'use strict';
var KP = root.KP;
var GIA = { fable: { ten: 'Claude Fable 5', vao: 10, ra: 50 }, opus: { ten: 'Claude Opus 5.6', vao: 4, ra: 20 }, sonnet: { ten: 'Claude Sonnet 5.6', vao: 2, ra: 10 }, haiku: { ten: 'Claude Haiku 5.5', vao: 0.5, ra: 2.5 } }; // USD / 1 triệu token; Haiku lấy giá prompt >100.000 token
var TY_GIA = 26340; // đồng/USD, giá bán Vietcombank 22.12.2026 (doanhnghiepkinhtexanh.vn)
var MUC = [{ tu: 0, ten: 'Vừa phải', tok: 40000 }, { tu: 35, ten: 'Khó', tok: 120000 }, { tu: 55, ten: 'Rất khó', tok: 250000 }, { tu: 75, ten: 'Cực khó', tok: 400000 }];
var LOP = { zip: [10, 'gói nén nhiều lớp'], docx: [15, 'Word: gói nén chứa XML'], xlsx: [15, 'Excel: gói nén chứa XML'], pptx: [15, 'PowerPoint: gói nén chứa XML'], ole: [20, 'định dạng Office đời cũ, có bảng cấp phát riêng'], pdf: [15, 'PDF: nhiều đối tượng trỏ lẫn nhau'], psd: [20, 'Photoshop: nhiều lớp ảnh'], psb: [20, 'Photoshop cỡ lớn'], rvt: [30, 'Revit: định dạng đóng, không công bố'], dwg: [30, 'AutoCAD DWG: định dạng đóng'], skp: [25, 'SketchUp: định dạng đóng'], '3dm': [20, 'Rhino'], raw: [20, 'ảnh RAW của máy cơ'], tif: [15, 'TIFF'], mp4: [20, 'video'], mov: [20, 'video'] };
function doKho(a, them) {
  them = them || {}; var d = 0, ly = [];
  function cong(n, s) { d += n; ly.push(s); }
  if (a.suckhoe === 'khong-cuu') cong(45, 'file gần như không còn cấu trúc'); else if (a.suckhoe === 'hong') cong(30, 'file hỏng, mở không được'); else if (a.suckhoe === 'nhe') cong(10, 'file có lỗi nhẹ');
  var l = LOP[a.loai]; if (l) cong(l[0], l[1]);
  var loi = (a.findings || []).filter(function (f) { return f.nivel === 'loi'; }).length; if (loi > 1) cong(Math.min(15, loi * 5), loi + ' lỗi chồng lên nhau');
  if (them.matByte) cong(20, 'thiết bị có đoạn hỏng, mất hẳn một phần dữ liệu');
  if (them.daXoa) cong(20, 'file đã bị xóa hoặc mất tên, phải dò theo nội dung');
  d = Math.min(100, d);
  var m = MUC[0]; MUC.forEach(function (x) { if (d >= x.tu) m = x; });
  return { diem: d, ten: m.ten, lyDo: ly, tok: m.tok };
}
/* ca: [{kho (kết quả doKho), vao (byte file gốc), ra (byte bản cứu được lớn nhất)}] */
function chiPhi(ca, model, tyGia) {
  var g = GIA[model] || GIA.fable, t = tyGia > 0 ? tyGia : TY_GIA;
  function tien(vao, ra) { var usd = (vao * g.vao + ra * g.ra) / 1e6; return { vao: vao, ra: ra, tong: vao + ra, usd: usd, vnd: Math.round(usd * t) }; }
  var tac = 0, dv = 0, dr = 0;
  ca.forEach(function (c) { tac += c.kho.tok; dv += c.vao; dr += c.ra; });
  return { model: g.ten, tyGia: t, vietMa: tien(Math.round(tac * 0.9), Math.round(tac * 0.1)), docByte: tien(dv, dr) };
}
KP.moPhong = { GIA: GIA, TY_GIA: TY_GIA, doKho: doKho, chiPhi: chiPhi };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

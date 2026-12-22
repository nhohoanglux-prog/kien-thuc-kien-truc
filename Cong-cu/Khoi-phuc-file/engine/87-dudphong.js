/* Dự phòng theo ĐUÔI tên file: gợi ý nơi có thể còn bản tốt (bản tự lưu, file tạm, bản sao lưu, thư mục AutoSave...).
   Chỉ đọc TÊN file, không mở file, không ghi gì. Nguồn: kinh nghiệm chung về các phần mềm (suy luận của Claude,
   đường dẫn có thể khác theo phiên bản và cài đặt; cần kiểm trên máy khách thật).
   shortcut: không kiểm xem bản dự phòng có thật trên máy hay không; chỉ nêu nơi nên tìm. */
(function (root) {
'use strict';
var KP = root.KP = root.KP || {};

/* Gợi ý chung cho mọi loại (Windows và Mac), luôn đặt sau gợi ý riêng của đuôi */
var CHUNG = [
  'Windows: chuột phải thư mục chứa file → Properties → Previous Versions (nếu đã bật Protection), hoặc File History nếu đã bật.',
  'Thùng rác; lịch sử phiên bản đám mây (OneDrive / Google Drive / Dropbox: "Version history"). Mac: Time Machine hoặc tính năng Versions của macOS.'
];

/* Mỗi nhóm: danh sách đuôi và hàm sinh gợi ý (nhận tên đầy đủ, phần gốc không đuôi, đuôi viết thường) */
var NHOM = [
  { duoi: ['docx', 'doc', 'docm', 'dotx', 'dot'], goiY: function (ten) {
    return ['Word: file ẩn "~$' + ten + '" cùng thư mục (thường chỉ là file khóa, không phải bản sao; thử mở nếu vẫn có nội dung).',
      'Word: bản tự khôi phục .asd / .wbk trong %AppData%\\Microsoft\\Word (Tệp → Thông tin → Quản lý tài liệu → Khôi phục tài liệu chưa lưu).'];
  } },
  { duoi: ['xlsx', 'xls', 'xlsm', 'xlsb'], goiY: function (ten) {
    return ['Excel: bản tự khôi phục .xar và file tạm .tmp trong %AppData%\\Microsoft\\Excel hoặc thư mục AutoRecover (Tệp → Thông tin → Quản lý sổ làm việc → Khôi phục sổ làm việc chưa lưu).',
      'Excel: tìm file "~$' + ten + '" cùng thư mục (thường chỉ là file khóa).'];
  } },
  { duoi: ['pptx', 'ppt', 'pptm', 'potx'], goiY: function (ten) {
    return ['PowerPoint: file tạm .tmp và thư mục AutoRecover trong %AppData%\\Microsoft\\PowerPoint (Tệp → Thông tin → Quản lý bản trình bày → Khôi phục bản chưa lưu).',
      'PowerPoint: tìm file "~$' + ten + '" cùng thư mục (thường chỉ là file khóa).'];
  } },
  { duoi: ['dwg', 'dxf', 'dwt'], goiY: function (ten, stem) {
    return ['AutoCAD: "' + stem + '.bak" (đổi đuôi thành .dwg) và "' + stem + '.sv$" (tự lưu, đổi thành .dwg) cùng thư mục, hoặc "' + stem + '.ac$" nếu có.',
      'AutoCAD: thư mục tự lưu AutoSave (Tùy chọn → Tệp → Vị trí tệp tự lưu tự động); thử lệnh RECOVER trong AutoCAD.'];
  } },
  { duoi: ['skp'], goiY: function (ten, stem) {
    return ['SketchUp: file "' + stem + '.skb" cùng thư mục (đổi đuôi thành .skp), là bản sao lưu tự động của SketchUp.',
      'SketchUp: thư mục AutoSave (file AutoSave_*.skp) trong thư mục dữ liệu SketchUp của máy (%LocalAppData%\\SketchUp).'];
  } },
  { duoi: ['drs', 'd5a', 'd5s'], goiY: function () {
    return ['D5: phải khôi phục NGUYÊN THƯ MỤC dự án chứa file .drs (kèm thư mục con), không chỉ riêng file .drs.',
      'D5: Welcome → Recent → chuột phải dự án → "View history version"; Auto Save giữ 3 bản gần nhất (cần đã Save tay ít nhất một lần).'];
  } },
  { duoi: ['rvt', 'rfa', 'rte', 'rft'], goiY: function (ten, stem, duoi) {
    return ['Revit: thư mục "Backup" cùng thư mục file, chứa "' + stem + '.0001.' + duoi + '" (số tăng dần 0002, 0003… là bản lưu sau hơn).',
      'Revit: nếu là file worksharing thì bản trung tâm (Central) nằm trên máy chủ; thử Audit khi mở.'];
  } },
  { duoi: ['psd', 'psb'], goiY: function (ten) {
    return ['Photoshop: thư mục tự khôi phục PSAutoRecover (Chỉnh sửa → Tùy chọn → Xử lý tệp → Tự động khôi phục); file tạm "Photoshop Temp" ở ổ đĩa đệm (scratch).'];
  } },
  { duoi: ['pdf'], goiY: function (ten) {
    return ['PDF: nếu còn file nguồn (bản gốc của phần mềm đã tạo ra PDF này) thì xuất lại PDF từ file nguồn.',
      'PDF: bản đã gửi qua email, tải về, hoặc bản đồng bộ trên đám mây.'];
  } },
  { duoi: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'tif', 'tiff', 'heic'], goiY: function (ten) {
    return ['Ảnh: bản xem trước nhỏ còn trong bộ nhớ đệm Windows (%LocalAppData%\\Microsoft\\Windows\\Explorer\\thumbcache_*.db); chỉ là ảnh nhỏ, không phải ảnh gốc.',
      'Ảnh: bản đã gửi qua email, chat, điện thoại hoặc đám mây; với thẻ nhớ thì ngừng ghi và thử phần mềm khôi phục ảnh.'];
  } },
  { duoi: ['cr2', 'cr3', 'nef', 'arw', 'dng', 'raf', 'orf', 'rw2'], goiY: function (ten) {
    return ['Ảnh RAW: ảnh xem trước JPEG nhúng sẵn trong file RAW (công cụ có thể cắt ra được); nếu máy chụp RAW+JPEG thì tìm file JPG cùng lúc.',
      'Ảnh RAW: bản xem trước trong thư viện ảnh (catalog/cache của phần mềm chỉnh ảnh) nếu đã từng mở.'];
  } }
];

/* Trả mảng chuỗi tiếng Việt: gợi ý riêng theo đuôi (nếu có) rồi gợi ý chung. Đuôi lạ → chỉ gợi ý chung. */
KP.timBanDuPhong = function (tenFile) {
  var ten = String(tenFile == null ? '' : tenFile);
  var m = /\.([^.\\\/]+)$/.exec(ten);
  var duoi = m ? m[1].toLowerCase() : '';
  var stem = duoi ? ten.slice(0, ten.length - m[0].length) : ten;
  var out = [], i, nhom = null;
  for (i = 0; i < NHOM.length; i++) if (duoi && NHOM[i].duoi.indexOf(duoi) >= 0) { nhom = NHOM[i]; break; }
  if (nhom) out = nhom.goiY(ten, stem, duoi);
  return out.concat(CHUNG);
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

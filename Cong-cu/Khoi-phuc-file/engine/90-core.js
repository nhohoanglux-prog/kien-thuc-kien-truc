(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
function mk(b, name, opts) {
  var ctx = { name: name || 'file', ext: U.extOf(name), size: b.length, findings: [], meta: {}, opts: opts || {} };
  ctx.add = function (nivel, ma, tieuDe, chiTiet) { ctx.findings.push({ nivel: nivel, ma: ma, tieuDe: tieuDe, chiTiet: chiTiet || '' }); };
  return ctx;
}
/* PHÂN TÍCH: chỉ đọc. */
KP.analyze = function (b, name, opts) {
  b = U.u8(b); opts = opts || {};
  var ctx = mk(b, name, opts);
  var det = ctx.det = KP.detect(b, name), ext = ctx.ext;
  var orig = b, head = KP.fixHead(b, name, det);
  if (head) { b = head.b; ctx.head = head; var d2 = KP.detect(b, name); if (d2.id !== 'unknown') { det = ctx.det = d2; } else ctx.head = null; }
  ctx.work = b;
  var res = { name: ctx.name, size: orig.length, ext: ext, loai: det.id, nhan: det.nhan, chiTietLoai: det.chiTiet, chacChan: det.chacChan };
  if (!opts.boQuaHash && orig.length < 600e6) res.sha256 = U.sha256(orig);
  ctx.entropy = U.entropy(orig); res.entropy = ctx.entropy;
  if (ctx.head) ctx.add('loi', 'dau-hong', ctx.head.kieu === 'rac' ? 'Đầu file có rác/dư dữ liệu phía trước' : 'Chữ ký đầu file bị ghi đè', ctx.head.ghiChu + ' Đây là lý do phần mềm không nhận ra file.');
  // ----- chung -----
  if (!b.length) {
    ctx.add('loi', 'rong', 'File 0 KB: không còn dữ liệu nào', 'Thường do lưu hỏng giữa chừng, ổ lỗi, hoặc là bản "giữ chỗ" của OneDrive/Google Drive chưa tải về. Công cụ không tạo ra dữ liệu từ hư không; hướng cứu: bản sao bóng (Previous Versions), thùng rác, file tạm/tự lưu (xem gợi ý), lịch sử phiên bản đám mây, sao lưu.');
    ctx.meta.coHuongKhac = true;
  } else if (det.id === 'zero') {
    ctx.add('loi', 'toan-0', 'Toàn bộ nội dung là số 0 (dữ liệu bị xóa sạch hoặc chưa ghi)', 'Hay gặp sau sự cố mất điện/rút ổ khi đang lưu, hoặc file thưa (sparse) chưa ghi. Không còn gì để vá; tìm bản khác (xem gợi ý).');
    ctx.meta.coHuongKhac = true;
  }
  if (b.length && det.id !== 'zero') {
    var tz = U.zeroRun(b, true);
    if (tz >= 4096 && tz > b.length * 0.02) ctx.add('canh-bao', 'duoi-0', 'Phần đuôi ' + U.fmtSize(tz) + ' toàn số 0', 'Dấu hiệu file bị ghi dở hoặc sao chép dở (hệ thống đã cấp chỗ nhưng chưa ghi nội dung). Phần mất khó cứu; công cụ giữ phần còn tốt.');
    ctx.meta.zeroDuoi = tz;
  }
  KP.analyzeRansom(orig, ctx);
  // ----- đuôi file -----
  if (b.length && det.id !== 'zero') {
    var kh = KP.extKhop(ext, det);
    if (!ext) ctx.add('canh-bao', 'khong-duoi', 'File không có đuôi', 'Nội dung nhận ra là ' + det.nhan + '. Nên đặt đuôi ".' + KP.duoiDung(det, ext) + '" trên bản sao.');
    else if (kh === false && det.id !== 'unknown') { ctx.meta.saiDuoi = true; ctx.add('loi', 'sai-duoi', 'Sai đuôi: đuôi ".' + ext + '" nhưng nội dung là ' + det.nhan, 'Phần mềm mở theo đuôi nên báo lỗi/mở trắng. Cách sửa: dùng bản sao đổi đuôi thành ".' + KP.duoiDung(det, ext) + '".'); }
    else if (kh === true) ctx.add('ok', 'duoi', 'Đuôi ".' + ext + '" khớp nội dung (' + det.nhan + (det.chiTiet ? ' – ' + det.chiTiet : '') + ')');
    else if (kh === null && ext && !KP.extNhom(ext) && det.id !== 'unknown') { ctx.meta.saiDuoi = true; ctx.add('canh-bao', 'duoi-la', 'Đuôi ".' + ext + '" lạ, nội dung là ' + det.nhan, 'Nếu không phải loại file chuyên dụng, nên dùng đuôi ".' + KP.duoiDung(det, ext) + '".'); }
  }
  // ----- theo định dạng -----
  var fmt = KP.formats[det.id] || KP.formats[det.nhom];
  if (fmt && fmt.analyze && b.length) { try { fmt.analyze(b, ctx); } catch (e) { ctx.add('canh-bao', 'loi-phan-tich', 'Phân tích sâu gặp lỗi: ' + e.message, 'Kết quả chỉ dựa trên kiểm tra bề ngoài.'); } }
  if (det.id === 'unknown' && b.length && !ctx.meta.ransomware) ctx.add('info', 'khong-nhan', 'Không nhận ra loại file', 'Đầu file (hex): ' + U.hex(b, 0, 16) + '. Có thể là định dạng riêng, dữ liệu bị ghi đè đầu file, hoặc đã mã hóa. Thử "Cắt tìm file bên trong" (carving) để tìm file nhúng.');
  if (det.id === 'unknown' && b.length && !ctx.meta.ransomware) { var eg = KP.extNhom(ctx.ext); if (eg && eg.nhom !== 'txt' && eg.nhom !== 'la' && eg.id && KP.types[eg.id]) { ctx.add('loi', 'dau-hong', 'Đuôi ".' + ctx.ext + '" cho biết đây là ' + KP.types[eg.id].nhan + ' nhưng đầu file không còn đúng chữ ký', 'Đầu file có thể bị ghi đè/hỏng (đầu ' + U.hex(b, 0, 12) + '). Công cụ đã thử vá chữ ký/bỏ rác phía trước; nếu không được thì dùng chức năng Recover/Open and Repair của chính phần mềm, bản sao lưu (.bak/.skb/Backup) hoặc Cắt tìm file (carving).'); } }
  /* File nguyên vẹn = định dạng này kiểm được sâu và ngoài chuyện tên/đầu file ra không thấy lỗi nào */
  var LE = { 'sai-duoi': 1, 'duoi-la': 1, 'khong-duoi': 1, 'dau-hong': 1, 'ransom-ext': 1 };
  ctx.meta.nguyenVen = !!(fmt && fmt.analyze && det.id !== 'unknown' && !ctx.meta.chuaKiem && b.length && det.id !== 'zero' && !ctx.meta.ransomware && !ctx.findings.some(function (f) { return (f.nivel === 'loi' || f.nivel === 'canh-bao') && !LE[f.ma]; }));
  if (ctx.meta.nguyenVen && !ctx.head) {
    ctx.findings.forEach(function (f) { if (LE[f.ma]) f.nivel = 'info'; });
    if (!ext) ctx.meta.saiDuoi = true; // thiếu đuôi: vẫn phải trả bản sao có đuôi đúng
    if (ctx.meta.saiDuoi) ctx.add('ok', 'nguyen-ven', 'Nội dung nguyên vẹn, chỉ sai đuôi tên file', 'Bản sao đúng đuôi giống file gốc từng byte.');
  }
  res.findings = ctx.findings; res.meta = ctx.meta; res.ctx = ctx;
  var n = { loi: 0, 'canh-bao': 0, ok: 0, info: 0 };
  ctx.findings.forEach(function (f) { n[f.nivel] = (n[f.nivel] || 0) + 1; });
  res.dem = n;
  res.suckhoe = n.loi ? (ctx.meta.coHuongKhac || ctx.meta.ransomware ? 'khong-cuu' : 'hong') : n['canh-bao'] ? 'nhe' : 'tot';
  res.cheDo = fmt && fmt.repair ? 'sua-duoc' : 'chi-chan-doan';
  res.huongKhac = KP.goiY(res, ctx);
  return res;
};
/* SỬA: trả về các BẢN SAO mới, không đụng bản gốc. */
KP.repair = function (b, name, analysis, opts) {
  b = U.u8(b); opts = opts || {};
  analysis = analysis || KP.analyze(b, name, opts);
  var ctx = analysis.ctx, out = [], det = ctx.det;
  if (ctx.work) b = ctx.work;
  if (analysis.suckhoe === 'tot' && !ctx.meta.saiDuoi) { out.actions = ['File đang tốt, không cần sửa.']; return out; }
  out.actions = [];
  if (ctx.meta.nguyenVen && (ctx.head ? ctx.head.chac !== undefined : ctx.meta.saiDuoi)) { // vá chữ ký kiểu đoán (không có .chac) thì để đường sửa thường, không báo 99%
    var duoi = KP.duoiDung(det, ctx.ext) || ctx.ext, chac = !ctx.head || ctx.head.chac;
    out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + duoi, bytes: U.copy(b), tin: chac ? 100 : 99, mota: ctx.head ? 'Đã dựng lại đầu file, phần còn lại nguyên vẹn' : 'Nội dung nguyên vẹn, trả lại đúng đuôi .' + duoi });
    out.actions.push(ctx.head ? ctx.head.ghiChu : 'Sao chép nguyên nội dung sang đuôi đúng .' + duoi + '.');
    return out;
  }
  var fmt = KP.formats[det.id] || KP.formats[det.nhom];
  var before = out.length;
  if (fmt && fmt.repair && b.length) { try { fmt.repair(b, ctx, out, opts); } catch (e) { out.actions.push('Bước sửa gặp lỗi: ' + e.message); } }
  var hasFix = out.length > before;
  if (!hasFix && ctx.head && b.length && det.id !== 'unknown') { var dd = KP.duoiDung(det, ctx.ext) || ctx.ext; out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + dd, bytes: U.copy(b), mota: 'Bản sao đã vá đầu file', tin: 85 }); out.actions.push(ctx.head.ghiChu); }
  if (!hasFix && ctx.meta.saiDuoi && b.length && det.id !== 'unknown') {
    var d = KP.duoiDung(det, ctx.ext);
    var otherLoi = (analysis.findings || []).filter(function (f) { return f.nivel === 'loi' && !/Sai đuôi/.test(f.tieuDe || ''); }).length;
    if (d) { out.push({ name: U.stem(ctx.name) + '.khoi-phuc.' + d, bytes: U.copy(b), mota: otherLoi ? 'Bản sao đổi đúng đuôi (nội dung vẫn còn lỗi khác, nhiều khả năng chưa mở được)' : 'Bản sao đổi đúng đuôi', tin: otherLoi ? 10 : 85 }); out.actions.push('Sao chép nguyên nội dung sang đuôi đúng .' + d + '.'); }
  } else if (hasFix && ctx.meta.saiDuoi) out.actions.push('Đã đặt đuôi đúng cho bản khôi phục.');
  return out;
};
/* Gợi ý ngoài file: nơi tìm bản khác */
KP.goiY = function (res, ctx) {
  var g = [], id = res.loai, l = [];
  if (res.suckhoe === 'tot') return g;
  g.push('Bản sao bóng của Windows: chuột phải thư mục chứa file → Properties → Previous Versions (nếu đã bật Protection).');
  g.push('Thùng rác, thư mục tạm (%TEMP%), và lịch sử phiên bản đám mây (OneDrive / Google Drive / Dropbox: "Version history").');
  if (id === 'docx' || id === 'xlsx' || id === 'pptx' || id === 'ole' || id === 'zip') g.push('Office: File → Info → Manage Document → Recover Unsaved; file tự lưu .asd/.wbk/.xar ở %AppData%\\Microsoft\\<Word|Excel|PowerPoint>; tệp ẩn "~$tên" cạnh file chỉ là khóa, không phải bản sao.');
  if (id === 'dwg' || id === 'dxf') g.push('AutoCAD: tìm tên.bak (đổi đuôi thành .dwg), tên.sv$ (tự lưu, đổi thành .dwg) ở thư mục file và %TEMP%; lệnh RECOVER / RECOVERALL / AUDIT; thử mở bằng DWG TrueView hoặc nhập lại bằng phần mềm khác.');
  if (id === 'rvt') g.push('Revit: thư mục "tên_backup" cạnh file; file trung tâm worksharing (Central) trên máy chủ; mở bằng "Audit" + "Detach from Central"; tự lưu ở %LocalAppData%\\Autodesk\\Revit\\Autodesk Revit 20xx\\ . Mở bằng bản Revit cũ hơn bản đã lưu sẽ báo lỗi, không phải hỏng.');
  if (id === 'skp') g.push('SketchUp: file .skb cạnh file (đổi đuôi thành .skp), AutoSave_*.skp ở %LocalAppData%\\SketchUp\\SketchUp 20xx\\SketchUp\\ hoặc thư mục Autosave; cũng thử mở bằng SketchUp bản mới hơn.');
  if (id === 'psd') g.push('Photoshop: Edit → Preferences → File Handling → Recovery (PSAutoRecover) ở %AppData%\\Adobe\\Adobe Photoshop 20xx\\AutoRecover; file tạm "Photoshop Temp*" ở ổ đĩa đệm (scratch).');
  g.push('Ổ đĩa lỗi: ngừng ghi lên ổ, nhân bản cả ổ ra file ảnh (ddrescue/DiskGenius) rồi mới tìm file trên bản sao; ổ kêu lạ thì đưa đơn vị cứu dữ liệu.');
  return g;
};
/* BÁO CÁO markdown */
KP.report = function (a, rep, extra) {
  extra = extra || {};
  var L = [], now = extra.gio || new Date().toISOString().replace('T', ' ').slice(0, 19);
  var ICON = { loi: '❌', 'canh-bao': '⚠️', ok: '✅', info: 'ℹ️' };
  L.push('# Báo cáo khôi phục file');
  L.push('');
  L.push('- Thời điểm: ' + now + ' (công cụ Khôi phục file ' + KP.VERSION + ')');
  L.push('- File gốc: `' + a.name + '` (' + U.fmtSize(a.size) + ')' + (a.sha256 ? ', SHA-256 `' + a.sha256 + '`' : ''));
  L.push('- Loại thật theo nội dung: **' + a.nhan + '**' + (a.chiTietLoai ? ' (' + a.chiTietLoai + ')' : '') + (a.chacChan ? '' : ' – đoán, chưa chắc'));
  L.push('- Tình trạng: **' + ({ tot: 'Tốt', nhe: 'Có điểm cần lưu ý', hong: 'Hỏng', 'khong-cuu': 'Khó/không cứu từ file này' }[a.suckhoe]) + '**');
  L.push('- Nguyên tắc: file gốc **không bị ghi/sửa**; mọi thao tác chạy trên bản sao trong bộ nhớ, kết quả lưu thành file mới có đuôi `.khoi-phuc`.');
  L.push('');
  L.push('## Tóm tắt dễ hiểu');
  KP.tomTatDeHieu(a, rep).forEach(function (t) { L.push(t); });
  L.push('');
  L.push('## 1. Chẩn đoán');
  a.findings.forEach(function (f) { L.push('- ' + ICON[f.nivel] + ' **' + f.tieuDe + '**' + (f.chiTiet ? ' – ' + f.chiTiet : '')); });
  if (a.meta && a.meta.ransomware) { L.push(''); L.push('### ⚠️ Nghi mã độc tống tiền – làm theo thứ tự'); KP.ransom.huongDan().forEach(function (s, i) { L.push((i + 1) + '. ' + s); }); }
  L.push('');
  L.push('## 2. Đã làm gì');
  if (rep && rep.actions && rep.actions.length) rep.actions.forEach(function (s) { L.push('- ' + s); });
  else L.push('- Chưa có thao tác sửa (' + (a.cheDo === 'chi-chan-doan' ? 'định dạng này hiện chỉ chẩn đoán' : 'file không cần sửa hoặc không có gì để sửa') + ').');
  L.push('');
  L.push('## 3. Kết quả');
  if (rep && rep.length) rep.forEach(function (o) { L.push('- **[' + KP.nhanKetQua(o) + ']** `' + o.name + '` (' + U.fmtSize(o.bytes.length) + ') – ' + o.mota + ' – độ tin cậy ' + o.tin + '%' + (o.sha256 ? ', SHA-256 `' + o.sha256 + '`' : '')); });
  else L.push('- Không tạo file mới.');
  if (rep && rep.partial) L.push('- Lưu ý: kết quả là KHÔI PHỤC MỘT PHẦN; hãy mở kiểm tra bằng mắt trước khi dùng thay file gốc.');
  if (a.huongKhac && a.huongKhac.length) { L.push(''); L.push('## 4. Nơi khác có thể còn bản tốt'); a.huongKhac.forEach(function (s) { L.push('- ' + s); }); }
  L.push('');
  L.push('---');
  L.push('Độ tin cậy là ước lượng của công cụ (suy luận), không phải bảo đảm. Giữ file gốc cho đến khi đã kiểm tra bản khôi phục.');
  return L.join('\n');
};
/* NGƯỠNG KHẢ NĂNG CỨU (Phúc đặt 22.12): từ 95% Tốt, 80–94 Khả quan, 50–79 Được một phần, dưới 50 Khó cứu. Dùng chung cho nhãn, màu, bộ lọc, thẻ trình chiếu. */
KP.NGUONG = [{ tu: 95, id: 'tot', ten: 'Tốt', khoang: 'từ 95%' }, { tu: 80, id: 'kq', ten: 'Khả quan', khoang: '80–94%' }, { tu: 50, id: 'mp', ten: 'Được một phần', khoang: '50–79%' }, { tu: 0, id: 'kc', ten: 'Khó cứu', khoang: 'dưới 50%' }];
KP.bac = function (pct) { for (var i = 0; i < KP.NGUONG.length; i++) if ((pct || 0) >= KP.NGUONG[i].tu) return KP.NGUONG[i]; return KP.NGUONG[KP.NGUONG.length - 1]; };
/* Nhãn dễ hiểu cho từng file kết quả theo độ tin cậy (suy luận của công cụ) */
KP.nhanKetQua = function (o) {
  if (/\.(xem-truoc|thu-nho|anh-nhung)/.test(o.name || '')) return 'Chỉ ảnh xem trước';
  return KP.bac(o.tin).ten;
};
/* Tóm tắt bằng lời thường cho người không rành kỹ thuật: tình trạng, kết quả, việc nên làm tiếp */
KP.tomTatDeHieu = function (a, rep) {
  var o = [], best = null; (rep || []).forEach(function (x) { if (!best || x.tin > best.tin) best = x; });
  if (a.meta && a.meta.ransomware) { o.push('- **Nhiều khả năng file đã bị mã hóa bởi mã độc tống tiền.** Việc nên làm: NGỪNG dùng máy/ổ này, ngắt mạng, không trả tiền, làm theo các bước ở mục 1 và nhờ người có chuyên môn.'); return o; }
  if (a.suckhoe === 'tot' && a.meta && a.meta.saiDuoi) { o.push('- Nội dung file **nguyên vẹn**, chỉ sai đuôi tên. Dùng bản sao đúng đuôi là mở được.'); return o; }
  if (a.suckhoe === 'tot') { o.push('- File này **bình thường**, công cụ không thấy lỗi. Không cần làm gì thêm.'); return o; }
  if (a.suckhoe === 'nhe') { o.push('- File **mở được nhưng có vài điểm đáng lưu ý** (xem mục 1). Nên mở thử và xem lại nội dung quan trọng trước khi gửi hoặc nộp.'); return o; }
  if (best) {
    var pvOnly = /\.(xem-truoc|thu-nho|anh-nhung)/.test(best.name);
    var q = pvOnly ? 'chỉ còn ẢNH XEM TRƯỚC nhúng trong file (nhỏ hơn và kém chất lượng hơn ảnh gốc, nhưng dùng được để biết ảnh chụp gì)' : best.tin >= 95 ? 'nhiều khả năng dùng được bình thường' : best.tin >= 80 ? 'khả quan, nên mở ra kiểm tra lại' : best.tin >= 50 ? 'dùng được một phần, có thể thiếu nội dung' : 'chỉ cứu được một phần nhỏ (ví dụ ảnh xem trước hoặc vài trang đầu)';
    o.push('- File gốc **bị hỏng**. Công cụ đã tạo bản sao đã sửa `' + best.name + '`: ' + q + ' (ước lượng ' + best.tin + '%).');
    o.push('- Việc nên làm: mở bản sao bằng phần mềm quen dùng và kiểm tra bằng mắt; **giữ nguyên file gốc** đến khi chắc chắn bản sao đủ dùng.');
  } else {
    o.push('- File **bị hỏng và công cụ chưa sửa được** bản nào dùng được' + (a.cheDo === 'chi-chan-doan' ? ' (loại file này hiện chỉ chẩn đoán)' : '') + '.');
    o.push('- Việc nên làm: xem mục 4 (nơi khác có thể còn bản tốt: bản sao lưu, thùng rác, lịch sử phiên bản). Nếu file quan trọng, đừng sửa gì lên file gốc, gửi nguyên bản sao cho người hỗ trợ.');
  }
  return o;
};
KP.tomTat = function (a) {
  return a.name + ': ' + a.nhan + ', ' + U.fmtSize(a.size) + ', ' + ({ tot: 'tốt', nhe: 'lưu ý', hong: 'hỏng', 'khong-cuu': 'khó cứu' }[a.suckhoe]) + ' (' + a.dem.loi + ' lỗi, ' + a.dem['canh-bao'] + ' cảnh báo)';
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

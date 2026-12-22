(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* "File này do phần mềm nào, đời nào ghi ra, mở bằng gì" – CHỈ ĐỌC, chỉ thêm một dòng thông tin vào kết quả phân tích.
   Nguồn (tra 22.12.2026):
   - Mã DWG/DXF: https://en.wikipedia.org/wiki/AutoCAD_version_history ;
     https://help.autodesk.com/cloudhelp/2021/CHS/AutoCAD-DXF/files/GUID-A85E8E67-27CD-4C59-BE61-4DC9FADBE74A.htm
   - DWG TrueView (miễn phí, đổi đời DWG): https://www.autodesk.com/products/dwg-trueview/overview
   - ODA File Converter: https://www.opendesign.com/guestfiles/oda_file_converter
   - SKP: đầu file FF FE FF + chuỗi {chính.phụ.build}; từ 2021 là gói ZIP: https://github.com/hew3d/openskp ,
     https://dev.to/erechnung-ki/a-skp-file-wont-open-check-the-version-header-before-you-downgrade-or-export-4lb ;
     năm của bản 6/7/8: https://en.wikipedia.org/wiki/SketchUp ; định dạng không theo đời:
     https://help.sketchup.com/en/sketchup/saving-model ; Viewer desktop đã ngừng:
     https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop
   - PSD resource 1033/1036/1057: https://www.adobe.com/devnet-apps/photoshop/fileformatashtml/index.html ;
     năm phát hành: https://gist.github.com/msikma/04bfae8670300a12c55937c3b61d670a
   - Revit không lưu lùi: https://autodesk.com/support/technical/article/Backwards-compatibility-of-Revit-with-earlier-releases-of-the-software ;
     nâng cấp: https://forums.autodesk.com/t5/community-blog-aec-english/how-to-safely-update-revit-files-from-previous-versions/ba-p/13419132 ;
     Autodesk Viewer chỉ nhận RVT 2015+: https://www.autodesk.com/viewers
   - Số đời 3DM (1..5, 50): https://developer.rhino3d.com/api/rhinocommon/rhino.fileio.binaryarchivereader/archive3dmversion ;
     mở/lưu đời cũ: https://docs.mcneel.com/rhino/8/help/en-us/fileio/rhino_3dm_import_export.htm ;
     bản thử 90 ngày: https://www.rhino3d.com/download/
   SUY LUẬN (không tìm được nguồn chính thức): năm phát hành Rhino; SKP 13..20 = 2013..2020; phần mềm đời mới mở file đời cũ
   của SketchUp/Photoshop/AutoCAD; DXF thiếu $ACADVER là R12 trở xuống. */

var COPY = 'Luôn làm trên BẢN SAO; giữ nguyên file gốc.';
var L = {
  trueview: { ten: 'DWG TrueView (Autodesk, miễn phí)', url: 'https://www.autodesk.com/products/dwg-trueview/overview' },
  oda: { ten: 'ODA File Converter (miễn phí)', url: 'https://www.opendesign.com/guestfiles/oda_file_converter' },
  skpSave: { ten: 'SketchUp Help: lưu mô hình', url: 'https://help.sketchup.com/en/sketchup/saving-model' },
  skpViewer: { ten: 'SketchUp Viewer desktop đã ngừng', url: 'https://help.sketchup.com/en/accounts-and-administration/end-support-viewer-desktop' },
  rvtLui: { ten: 'Autodesk: Revit không lưu lùi đời', url: 'https://autodesk.com/support/technical/article/Backwards-compatibility-of-Revit-with-earlier-releases-of-the-software' },
  adViewers: { ten: 'Autodesk Viewers', url: 'https://www.autodesk.com/viewers' },
  rhinoTai: { ten: 'Rhino (thử 90 ngày)', url: 'https://www.rhino3d.com/download/' },
  rhinoMo: { ten: 'McNeel: mở/lưu 3DM đời cũ', url: 'https://docs.mcneel.com/rhino/8/help/en-us/fileio/rhino_3dm_import_export.htm' }
};

var CAD = {
  AC1002: ['AutoCAD R2.5'], AC1003: ['AutoCAD R2.6'], AC1004: ['AutoCAD R9'], AC1006: ['AutoCAD R10'], AC1009: ['AutoCAD R11/R12'],
  AC1012: ['AutoCAD R13'], AC1014: ['AutoCAD R14', '1997'], AC1015: ['AutoCAD 2000/2000i/2002', '1999–2001'],
  AC1018: ['AutoCAD 2004/2005/2006', '2003–2005'], AC1021: ['AutoCAD 2007/2008/2009', '2006–2008'],
  AC1024: ['AutoCAD 2010/2011/2012', '2009–2011'], AC1027: ['AutoCAD 2013–2017', '2012–2016'], AC1032: ['AutoCAD 2018 trở lên', '2017 trở đi']
};
function cad(ma, loai) {
  var v = CAD[ma]; if (!v) return null;
  return { phanMem: v[0], phienBan: ma, nam: v[1] || '', motChieu: false,
    ghiChu: 'Đây là đời của ĐỊNH DẠNG ' + loai + '; phần mềm CAD khác cũng có thể đã ghi ra đời này.',
    cachMo: 'AutoCAD đời hiện tại mở được file đời cũ (suy luận). Không có AutoCAD: dùng DWG TrueView để xem/đổi đời, hoặc ODA File Converter để đổi DWG/DXF hàng loạt. ' + COPY,
    lienKet: [L.trueview, L.oda] };
}

function skp(b, ctx) {
  var v = /\{(\d+)\.(\d+)\.(\d+)\}/.exec(U.utf16le(b, 0, 160)); if (!v) return null;
  var m = +v[1], nam = { 6: 2007, 7: 2008, 8: 2010 }[m] || (m >= 13 ? 2000 + m : '');
  return { phanMem: 'SketchUp ' + (m >= 13 ? 2000 + m : m), phienBan: v[1] + '.' + v[2] + '.' + v[3], nam: String(nam), motChieu: m < 21,
    ghiChu: ctx.ext === 'skb' ? 'Đuôi .skb là bản sao lưu SketchUp tự tạo: chép ra và đổi đuôi bản sao thành .skp.' : '',
    cachMo: (m >= 21 ? 'Định dạng từ 2021 không theo đời: các bản SketchUp còn được hỗ trợ mở lẫn nhau. Bản 2020 trở về trước không mở được.'
      : 'SketchUp đời hiện tại mở được mô hình đời cũ (suy luận). Lưu đè bằng bản mới sẽ chuyển sang định dạng mới, máy còn bản cũ có thể không mở lại được: Save As ra tên khác.') +
      ' Phần mềm SketchUp Viewer cho máy tính đã ngừng phát hành từ 22/04/2025. ' + COPY,
    lienKet: [L.skpSave, L.skpViewer] };
}

/* Photoshop: resource 1057 (tên phần mềm đọc/ghi) và 1060 (XMP: CreatorTool, ngày) */
var PSNAM = [[/CS6/, 2012], [/CS5\.1/, 2011], [/CS5/, 2010], [/CS4/, 2008], [/CS3/, 2007], [/CS2/, 2005], [/CS(?![0-9])/, 2003], [/Photoshop 7\.0/, 2002], [/(20[0-3]\d)/, 0], [/CC(?![0-9])/, 2013]];
function psNam(s) { for (var i = 0; i < PSNAM.length; i++) { var m = PSNAM[i][0].exec(s); if (m) return PSNAM[i][1] || +m[1]; } return ''; }
function uni(b, o, end) { // chuỗi Unicode kiểu PSD: 4 byte số ký tự + UTF-16BE
  if (o + 4 > end) return null; var n = U.be32(b, o), s = ''; o += 4; if (n > 4096 || o + 2 * n > end) return null;
  for (var i = 0; i < n; i++) { var c = (b[o + 2 * i] << 8) | b[o + 2 * i + 1]; if (c) s += String.fromCharCode(c); }
  return { s: s, o: o + 2 * n };
}
function psd(b, ctx) {
  var r = ctx.psd; if (!r) return null;
  var ghi = '', doc = '', tool = '', tao = '', sua = '';
  (r.res || []).forEach(function (x) {
    if (!x.full) return;
    if (x.id === 1057 && x.len > 9) { var w = uni(b, x.off + 5, x.off + x.len); if (w) { ghi = w.s; var d = uni(b, w.o, x.off + x.len); if (d) doc = d.s; } }
    if (x.id === 1060) {
      var t = U.latin1(b.subarray(x.off, x.off + Math.min(x.len, 200000)));
      function lay(k) { var m = new RegExp(k + '(?:="|>)([^"<]{1,80})').exec(t); return m ? m[1] : ''; }
      tool = lay('CreatorTool'); tao = lay('CreateDate').slice(0, 10); sua = lay('ModifyDate').slice(0, 10);
    }
  });
  var luu = doc || ghi, ten = luu || tool;
  var khung = (r.ver === 2 ? 'PSB' : 'PSD') + ' ' + r.depth + ' bit';
  var chung = { phienBan: khung, motChieu: false, lienKet: [],
    cachMo: 'Photoshop đời hiện tại mở được PSD/PSB đời cũ (suy luận). Font và plugin đời cũ có thể thiếu; khi Photoshop hỏi cập nhật lớp chữ, hãy Save As ra tên khác. ' + COPY };
  if (!ten) {
    chung.phanMem = 'Photoshop hoặc phần mềm ghi PSD khác (file không ghi tên)'; chung.nam = '';
    chung.ghiChu = 'Không có thông tin phiên bản (resource 1057/XMP): có thể là Photoshop rất cũ hoặc phần mềm khác (suy luận).';
    return chung;
  }
  chung.phanMem = ten; chung.nam = String(psNam(ten) || '');
  chung.ghiChu = [tool && tool !== ten ? 'Tạo ban đầu bằng ' + tool + '.' : '', tao ? 'Ngày tạo ' + tao + '.' : '', sua ? 'Sửa lần cuối ' + sua + '.' : ''].filter(Boolean).join(' ');
  return chung;
}

function rvt(b, ctx) {
  var o = ctx.meta.revit; if (!o || !o.nam) return null;
  var cu = +o.nam < 2015;
  return { phanMem: 'Revit ' + o.nam, phienBan: o.build || '', nam: String(o.nam), motChieu: true, ghiChu: '',
    cachMo: 'Mở bằng Revit ' + o.nam + ' hoặc mới hơn. CẢNH BÁO: Revit bản mới sẽ NÂNG CẤP file và KHÔNG lưu lùi được: chỉ mở BẢN SAO, tích "Audit". Nên nâng qua từng đời trung gian nếu có. ' +
      (cu ? 'Autodesk Viewer trên web chỉ nhận RVT từ 2015 nên không xem được file này.' : 'Có thể xem (không sửa) bằng Autodesk Viewer trên web; chỉ tải lên khi được phép chia sẻ file.'),
    lienKet: [L.rvtLui, L.adViewers] };
}

function r3dm(b) {
  if (U.str(b, 0, 24) !== '3D Geometry File Format ') return null;
  var v = parseInt(U.str(b, 24, 8), 10); if (!(v > 0)) return null;
  var doi = v >= 50 ? v / 10 : v, nam = { 1: 1998, 2: 2001, 3: 2002, 4: 2007, 5: 2012, 6: 2018, 7: 2020, 8: 2023 }[doi] || '';
  return { phanMem: 'Rhino ' + doi, phienBan: 'định dạng ' + v, nam: String(nam), motChieu: false, ghiChu: nam ? 'Năm phát hành là suy luận.' : '',
    cachMo: 'Rhino đời hiện tại mở được mọi 3DM đời trước và lưu lùi được (trừ đời 1.x), nhưng lưu lùi có thể mất dữ liệu đời mới. ' + COPY,
    lienKet: [L.rhinoMo, L.rhinoTai] };
}

/* Trả { phanMem, phienBan, nam, cachMo, motChieu, ghiChu, lienKet } hoặc null nếu không biết */
KP.phienBan = function (b, loai, ctx) {
  if (loai === 'dwg') return cad(U.str(b, 0, 6), 'DWG');
  if (loai === 'dxf') {
    var m = /\$ACADVER[\s\S]{0,12}?(AC10\d\d)/.exec(U.latin1(b.subarray(0, 8192)));
    return m ? cad(m[1], 'DXF') : null;
  }
  if (loai === 'skp') return skp(b, ctx);
  if (loai === 'psd') return psd(b, ctx);
  if (loai === 'rvt') return rvt(b, ctx);
  if (loai === 'r3dm') return r3dm(b);
  return null;
};

function boc(cu) {
  return function (b, name, opts) {
    var res = cu(b, name, opts);
    try {
      var p = KP.phienBan(res.ctx.work, res.loai, res.ctx);
      if (p) {
        res.phienBan = res.meta.phienBan = p;
        res.findings.push({ nivel: 'info', ma: 'phien-ban', tieuDe: 'Tạo/lưu bằng: ' + p.phanMem + (p.nam ? ' (' + p.nam + ')' : '') + (p.phienBan ? ' – ' + p.phienBan : ''),
          chiTiet: (p.ghiChu ? p.ghiChu + ' ' : '') + 'Cách mở: ' + p.cachMo + (p.lienKet.length ? ' Link chính thức: ' + p.lienKet.map(function (l) { return l.ten + ' ' + l.url; }).join(' ; ') : '') });
        res.dem.info = (res.dem.info || 0) + 1;
      }
    } catch (e) { } // thông tin phụ: lỗi ở đây không được làm hỏng phân tích
    return res;
  };
}
/* KP.analyze được khai ở 90-core.js (nạp SAU file này) nên bọc ngay lúc nó được gán */
var hienTai = KP.analyze && boc(KP.analyze);
Object.defineProperty(KP, 'analyze', { configurable: true, enumerable: true, get: function () { return hienTai; }, set: function (f) { hienTai = boc(f); } });
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

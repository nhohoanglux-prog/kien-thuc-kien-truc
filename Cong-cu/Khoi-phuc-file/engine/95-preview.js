(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhóm hiển thị trong giao diện */
KP.CATS = [
  { id: 'anh', ten: 'Ảnh', loai: ['jpg', 'png', 'gif', 'bmp', 'tif', 'webp', 'heic', 'raw'] },
  { id: 'tailieu', ten: 'Tài liệu (PDF, Office)', loai: ['pdf', 'docx', 'xlsx', 'pptx', 'ole', 'rtf', 'txt', 'xml', 'ifc'] },
  { id: 'cad', ten: 'CAD, BIM, mô hình', loai: ['dwg', 'dxf', 'rvt', 'skp', 'r3dm', 'ifc', 'd5'] },
  { id: 'thietke', ten: 'Thiết kế (Photoshop)', loai: ['psd'] },
  { id: 'in3d', ten: 'In 3D (STL, OBJ, 3MF, G-code)', loai: ['stl', 'obj', 'mtl', '3mf', 'gcode'] },
  { id: 'map', ten: 'Map vật liệu (EXR, HDR, TGA, DDS)', loai: ['exr', 'hdr', 'tga', 'dds'] },
  { id: 'luutru', ten: 'Lưu trữ, nén', loai: ['zip', 'z7', 'rar', 'gz'] },
  { id: 'media', ten: 'Video, âm thanh', loai: ['mp4', 'mp3'] },
  { id: 'rong', ten: 'Rỗng / toàn số 0', loai: ['zero'] },
  { id: 'khac', ten: 'Khác / không nhận ra', loai: ['unknown', 'exe', 'sqlite'] }
];
KP.catOf = function (id) { for (var i = 0; i < KP.CATS.length; i++) if (KP.CATS[i].loai.indexOf(id) >= 0) return KP.CATS[i].id; return 'khac'; };

function zipEntry(b, name) { try { var z = KP.zip.load(b, true); for (var i = 0; i < z.entries.length; i++) if (z.entries[i].name === name && z.entries[i].data && z.entries[i].data.length) return z.entries[i].data; } catch (e) { } return null; }
/* Ảnh xem trước (thumbnail) cho giao diện. Trả { mime, bytes, ghiChu } hoặc null. */
KP.preview = function (b, a) {
  b = U.u8(b); var ctx = a && a.ctx, w = (ctx && ctx.work) || b, id = a ? a.loai : KP.detect(b, '').id;
  try {
    if (id === 'jpg') { var r = ctx && ctx.jpeg; return { mime: 'image/jpeg', bytes: w }; }
    if (id === 'png') return { mime: 'image/png', bytes: w };
    if (id === 'gif') return { mime: 'image/gif', bytes: w };
    if (id === 'bmp') return { mime: 'image/bmp', bytes: w };
    if (id === 'webp') return { mime: 'image/webp', bytes: w };
    if (id === 'pdf') return { mime: 'application/pdf', bytes: w, nhung: true };
    if (id === 'raw' || id === 'tif') {
      var pv = (ctx && ctx.tifPv) || KP.carveJpegs(w, 8, 3); if (pv.length) return { mime: 'image/jpeg', bytes: pv[0].bytes, ghiChu: 'ảnh JPEG nhúng ' + pv[0].w + '×' + pv[0].h };
      var t = ctx && ctx.tif, i0 = t && t.info; if (i0 && i0.comp === 1 && i0.bps === 8 && i0.planar === 1 && [1, 3, 4].indexOf(i0.spp) >= 0 && t.tags[273] && t.tags[279] && i0.w * i0.h < 40e6 && (!t.maxEnd || t.maxEnd <= w.length)) {
        var spp = i0.spp, rb = i0.w * spp, rows = t.tags[278] ? t.tags[278].vals[0] : i0.h, so = t.tags[273].vals, bc = t.tags[279].vals, px = new Uint8Array(rb * i0.h);
        for (var s = 0; s < so.length; s++) { var take = Math.min(bc[s], px.length - s * rows * rb); px.set(w.subarray(so[s], so[s] + take), s * rows * rb); }
        return { mime: 'image/png', bytes: KP.png.encode(i0.w, i0.h, spp, px), ghiChu: 'đã chuyển TIFF sang PNG để xem' };
      }
      return null;
    }
    if (id === 'psd') { var p = ctx && ctx.psd; if (p && !p.cut && p.dataStart) { var c = psdCompositeSafe(w, p); if (c) return { mime: 'image/png', bytes: KP.png.encode(c.w, c.h, c.ch, c.px), ghiChu: 'ảnh gộp (không có layer)' }; } if (p && p.thumb) return { mime: 'image/jpeg', bytes: p.thumb, ghiChu: 'ảnh thu nhỏ nhúng' }; return null; }
    if (id === 'dwg') { var o = [], f = KP.formats.dwg; var d = ctx && ctx.dwgPv; if (d) { f.repair(w, ctx, o); if (o.length) return { mime: /\.png$/.test(o[0].name) ? 'image/png' : 'image/bmp', bytes: o[0].bytes, ghiChu: 'ảnh xem trước nhúng trong DWG' }; } return null; }
    if (id === 'skp') { var tp = ctx && ctx.skp && ctx.skp.tp; if (tp) return { mime: 'image/png', bytes: w.subarray(tp.off, tp.end), ghiChu: 'thumbnail nhúng trong SKP' }; return null; }
    if (id === 'rvt') { var o2 = []; KP.formats.ole.repair(w, ctx, o2); var pn = o2.filter(function (x) { return /\.png$/.test(x.name); })[0]; return pn ? { mime: 'image/png', bytes: pn.bytes, ghiChu: 'ảnh xem trước nhúng trong Revit' } : null; }
    if (id === 'docx' || id === 'xlsx' || id === 'pptx') { var th = zipEntry(w, 'docProps/thumbnail.jpeg') || zipEntry(w, 'docProps/thumbnail.png'); if (th) return { mime: th[0] === 0x89 ? 'image/png' : 'image/jpeg', bytes: th, ghiChu: 'ảnh bìa nhúng trong file Office' }; return null; }
  } catch (e) { }
  return null;
};
function psdCompositeSafe(b, r) { try { var o = []; var ctxf = { psd: r }; KP.formats.psd.repair.__comp = true; return KP._psdComposite ? KP._psdComposite(b, r) : null; } catch (e) { return null; } }
/* Văn bản xem trước (cho txt/dxf/xml) */
KP.textPreview = function (b, n) { return U.fromUtf8(b.subarray(0, Math.min(b.length, n || 4000))); };
/* Hex dump */
KP.hexdump = function (b, off, len) {
  off = off || 0; len = Math.min(len || 512, b.length - off); var L = [];
  for (var i = 0; i < len; i += 16) { var hx = [], tx = ''; for (var j = 0; j < 16; j++) { if (i + j < len) { var v = b[off + i + j]; hx.push((v < 16 ? '0' : '') + v.toString(16).toUpperCase()); tx += v >= 32 && v < 127 ? String.fromCharCode(v) : '.'; } else hx.push('  '); } L.push(('00000000' + (off + i).toString(16).toUpperCase()).slice(-8) + '  ' + hx.slice(0, 8).join(' ') + '  ' + hx.slice(8).join(' ') + '  ' + tx); }
  return L.join('\n');
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

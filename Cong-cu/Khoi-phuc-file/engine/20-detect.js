(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Nhận diện loại file THẬT theo nội dung (magic bytes), không tin đuôi file. */
var TYPES = KP.types = {
  pdf:  { nhan: 'PDF', ext: ['pdf', 'ai'], nhom: 'pdf' },
  jpg:  { nhan: 'Ảnh JPEG', ext: ['jpg', 'jpeg', 'jpe', 'jfif'], nhom: 'anh' },
  png:  { nhan: 'Ảnh PNG', ext: ['png'], nhom: 'anh' },
  gif:  { nhan: 'Ảnh GIF', ext: ['gif'], nhom: 'anh' },
  bmp:  { nhan: 'Ảnh BMP', ext: ['bmp', 'dib'], nhom: 'anh' },
  tif:  { nhan: 'Ảnh TIFF', ext: ['tif', 'tiff'], nhom: 'anh' },
  webp: { nhan: 'Ảnh WebP', ext: ['webp'], nhom: 'anh' },
  heic: { nhan: 'Ảnh HEIC/AVIF', ext: ['heic', 'heif', 'avif'], nhom: 'anh' },
  raw:  { nhan: 'Ảnh RAW máy ảnh', ext: ['cr2', 'cr3', 'nef', 'nrw', 'arw', 'sr2', 'srf', 'dng', 'raf', 'orf', 'rw2', 'pef', 'raw', '3fr', 'erf', 'kdc', 'mrw'], nhom: 'anh' },
  psd:  { nhan: 'Photoshop (PSD/PSB)', ext: ['psd', 'psb'], nhom: 'psd' },
  docx: { nhan: 'Word (DOCX)', ext: ['docx', 'docm', 'dotx', 'dotm'], nhom: 'zip' },
  xlsx: { nhan: 'Excel (XLSX)', ext: ['xlsx', 'xlsm', 'xltx', 'xltm'], nhom: 'zip' },
  pptx: { nhan: 'PowerPoint (PPTX)', ext: ['pptx', 'pptm', 'potx', 'ppsx'], nhom: 'zip' },
  zip:  { nhan: 'ZIP / gói nén', ext: ['zip', 'rbz', '3mf', 'kmz', 'odt', 'ods', 'odp', 'jar', 'epub', 'apk', 'vsix', 'skp_zip'], nhom: 'zip' },
  ole:  { nhan: 'Tài liệu OLE (DOC/XLS/PPT cũ)', ext: ['doc', 'xls', 'ppt', 'msg', 'pub', 'vsd', 'mpp', 'dot', 'xlt', 'pps'], nhom: 'ole' },
  rvt:  { nhan: 'Revit (RVT/RFA/RTE/RFT)', ext: ['rvt', 'rfa', 'rte', 'rft'], nhom: 'ole' },
  d5:   { nhan: 'D5 Render (.drs/.d5a)', ext: ['drs', 'd5a', 'd5s'], nhom: 'd5' },
  dwg:  { nhan: 'AutoCAD (DWG)', ext: ['dwg'], nhom: 'cad' },
  dxf:  { nhan: 'AutoCAD (DXF)', ext: ['dxf'], nhom: 'cad' },
  skp:  { nhan: 'SketchUp (SKP)', ext: ['skp', 'skb'], nhom: 'skp' },
  r3dm: { nhan: 'Rhino (3DM)', ext: ['3dm'], nhom: 'cad' },
  rtf:  { nhan: 'RTF', ext: ['rtf'], nhom: 'text' },
  z7:   { nhan: '7-Zip', ext: ['7z'], nhom: 'nen' },
  rar:  { nhan: 'RAR', ext: ['rar'], nhom: 'nen' },
  gz:   { nhan: 'GZIP', ext: ['gz', 'tgz'], nhom: 'nen' },
  mp4:  { nhan: 'Video MP4/MOV', ext: ['mp4', 'mov', 'm4v', 'm4a', '3gp'], nhom: 'media' },
  mp3:  { nhan: 'Âm thanh MP3', ext: ['mp3'], nhom: 'media' },
  sqlite: { nhan: 'SQLite', ext: ['db', 'sqlite', 'sqlite3'], nhom: 'db' },
  exe:  { nhan: 'Chương trình Windows (EXE/DLL)', ext: ['exe', 'dll', 'sys', 'msi'], nhom: 'exe' },
  ifc:  { nhan: 'IFC (BIM)', ext: ['ifc'], nhom: 'text' },
  xml:  { nhan: 'XML/HTML/SVG', ext: ['xml', 'svg', 'html', 'htm', 'dae', 'kml', 'gml', 'xaml'], nhom: 'text' },
  txt:  { nhan: 'Văn bản thuần', ext: ['txt', 'csv', 'json', 'md', 'log', 'ini', 'lsp', 'scr', 'obj', 'mtl', 'bat', 'ps1', 'rb', 'py', 'js', 'tsv', 'cfg'], nhom: 'text' },
  zero: { nhan: 'Rỗng / toàn số 0', ext: [], nhom: 'rong' },
  unknown: { nhan: 'Không nhận ra', ext: [], nhom: 'la' }
};
var RAWEXT = TYPES.raw.ext;
function textScore(b) {
  var n = Math.min(b.length, 4096), ok = 0, i;
  if (!n) return 0;
  for (i = 0; i < n; i++) { var c = b[i]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127) || c >= 128) ok++; }
  var nul = 0; for (i = 0; i < n; i++) if (b[i] === 0) nul++;
  if (nul / n > 0.10) return 0;
  return (ok + nul) / n;
}
KP.textScore = textScore;

/* Trả về { id, nhan, nhom, chiTiet, chacChan } */
KP.detect = function (b, name) {
  var ext = U.extOf(name), r = function (id, extra, sure) { var t = TYPES[id]; return { id: id, nhan: t.nhan, nhom: t.nhom, chiTiet: extra || '', chacChan: sure !== false }; };
  if (!b.length) return r('zero', 'File 0 byte');
  if (U.allSame(b.subarray(0, Math.min(b.length, 1 << 16))) && b[0] === 0 && U.zeroRun(b, true) > b.length / 2) return r('zero', 'Toàn số 0 (dữ liệu bị xóa/sạch)');
  var h = b, m;
  // D5 Render: định dạng không công bố nên nhận theo đuôi, trừ khi nội dung rõ là loại khác (ảnh, PDF, OLE, PSD)
  if (TYPES.d5.ext.indexOf(ext) >= 0 && !(U.startsWith(b, [0xFF, 0xD8, 0xFF]) || U.startsWith(b, [0x89, 0x50, 0x4E, 0x47]) || U.startsWith(b, U.ascii('%PDF-')) || U.startsWith(b, U.ascii('8BPS')) || U.startsWith(b, [0xD0, 0xCF, 0x11, 0xE0]))) return r('d5', 'đoán theo đuôi .' + ext, false);
  // tìm %PDF- trong 1 KB đầu (có rác phía trước)
  if (U.startsWith(h, [0x25, 0x50, 0x44, 0x46, 0x2D])) return r('pdf');
  if (U.startsWith(h, [0xFF, 0xD8, 0xFF])) return r('jpg');
  if (U.startsWith(h, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) return r('png');
  if (U.startsWith(h, U.ascii('GIF87a')) || U.startsWith(h, U.ascii('GIF89a'))) return r('gif');
  if (U.startsWith(h, U.ascii('8BPS'))) return r('psd', U.be16(h, 4) === 2 ? 'PSB (file lớn)' : '');
  if (U.startsWith(h, U.ascii('RIFF')) && U.str(h, 8, 4) === 'WEBP') return r('webp');
  if (U.startsWith(h, U.ascii('BM')) && h.length > 14 && U.u32(h, 6) === 0) return r('bmp');
  if (U.startsWith(h, U.ascii('FUJIFILMCCD-RAW'))) return r('raw', 'Fujifilm RAF');
  if (U.str(h, 4, 8) === 'ftypcrx ') return r('raw', 'Canon CR3');
  if (U.str(h, 4, 4) === 'ftyp') { var br = U.str(h, 8, 4); if (/^(heic|heix|hevc|mif1|msf1|avif|avis)/.test(br)) return r('heic', br); return r('mp4', br); }
  if ((h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x2A && h[3] === 0) || (h[0] === 0x4D && h[1] === 0x4D && h[2] === 0 && h[3] === 0x2A) ||
      (h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x52 && h[3] === 0x4F) || (h[0] === 0x49 && h[1] === 0x49 && h[2] === 0x55 && h[3] === 0)) {
    if (RAWEXT.indexOf(ext) >= 0 || U.str(h, 8, 2) === 'CR' || U.str(h, 0, 4) === 'IIRO' || U.str(h, 0, 4) === 'IIU\0') return r('raw', U.str(h, 8, 2) === 'CR' ? 'Canon CR2' : '');
    return r('tif');
  }
  if (U.startsWith(h, [0x50, 0x4B, 3, 4]) || U.startsWith(h, [0x50, 0x4B, 5, 6]) || U.startsWith(h, [0x50, 0x4B, 7, 8])) return KP.zipKind ? KP.zipKind(b, name, r) : r('zip');
  if (U.startsWith(h, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])) return KP.oleKind ? KP.oleKind(b, name, r) : r('ole');
  if (U.startsWith(h, [0xFF, 0xFE, 0xFF, 0x0E]) || (U.startsWith(h, [0xFF, 0xFE]) && U.utf16le(h, 0, 40).indexOf('SketchUp') >= 0)) return r('skp');
  if (U.str(h, 0, 24) === '3D Geometry File Format ') return r('r3dm', 'phiên bản ' + U.str(h, 24, 8).trim());
  if (U.str(h, 0, 2) === 'AC' && /^AC10\d\d$/.test(U.str(h, 0, 6))) return r('dwg', KP.dwgVersion ? KP.dwgVersion(U.str(h, 0, 6)) : U.str(h, 0, 6));
  if (U.startsWith(h, U.ascii('AutoCAD Binary DXF'))) return r('dxf', 'DXF nhị phân');
  if (U.startsWith(h, U.ascii('{\\rtf'))) return r('rtf');
  if (U.startsWith(h, [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C])) return r('z7');
  if (U.startsWith(h, U.ascii('Rar!'))) return r('rar');
  if (U.startsWith(h, [0x1F, 0x8B, 8])) return r('gz');
  if (U.startsWith(h, U.ascii('SQLite format 3'))) return r('sqlite');
  if (U.startsWith(h, U.ascii('MZ')) && h.length > 64) return r('exe');
  if (U.startsWith(h, U.ascii('ID3')) || (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0 && ext === 'mp3')) return r('mp3');
  // PDF có rác phía trước?
  var p = U.indexOf(h, '%PDF-', 0, Math.min(h.length, 4096)); if (p > 0) return r('pdf', 'Có ' + p + ' byte rác trước tiêu đề %PDF-', true);
  // văn bản
  var ts = textScore(b);
  if (ts > 0.97) {
    var head = U.latin1(b.subarray(0, Math.min(b.length, 600)));
    if (/^\s*0\s*[\r\n]+\s*SECTION\s*[\r\n]/.test(head)) return r('dxf', 'DXF dạng chữ');
    if (/^ISO-10303-21/.test(head)) return r('ifc');
    if (/^\uFEFF?(ï»¿)?\s*<\?xml|^\s*<(svg|html|!DOCTYPE|COLLADA|kml)/i.test(head)) {
      var x = r('xml'), dau = U.latin1(b.subarray(0, Math.min(b.length, 4096)));
      if (/<COLLADA[\s>]/.test(dau)) { x.hint = 'dae'; x.nhan = 'Mô hình 3D DAE (Collada)'; } else if (/<svg[\s>]/i.test(dau)) x.hint = 'svg'; else if (/<kml[\s>]/i.test(dau)) x.hint = 'kml'; else if (/<html[\s>]|<!DOCTYPE html/i.test(dau)) x.hint = 'html';
      return x;
    }
    if (/^\s*0\s*[\r\n]+\s*(SECTION|999)/.test(head)) return r('dxf');
    return r('txt', '', false);
  }
  return r('unknown', 'Không có chữ ký quen thuộc', false);
};
/* Đuôi này thường ứng với nhóm nào? */
KP.extNhom = function (ext) {
  for (var k in TYPES) if (TYPES[k].ext.indexOf(ext) >= 0) return { id: k, nhom: TYPES[k].nhom };
  return null;
};
KP.extKhop = function (ext, det) {
  if (!ext) return null;
  var e = KP.extNhom(ext); if (!e) return null; // đuôi lạ: xử riêng
  if (det.id === 'unknown' || det.id === 'zero') return null;
  if (e.id === det.id) return true;
  if (e.nhom === 'cad' && det.nhom === 'cad') return e.id === det.id;
  if (e.nhom === det.nhom && ['zip', 'text', 'ole', 'anh'].indexOf(det.nhom) < 0) return true;
  if (e.nhom === 'zip' && det.nhom === 'zip' && det.id === 'zip' && ['docx', 'xlsx', 'pptx'].indexOf(e.id) >= 0) return false;
  if (e.nhom === 'zip' && det.nhom === 'zip') return !(['docx', 'xlsx', 'pptx'].indexOf(e.id) >= 0 && ['docx', 'xlsx', 'pptx'].indexOf(det.id) >= 0 && e.id !== det.id);
  if (e.id === 'rvt' && det.id === 'ole') return null;
  if (e.nhom === 'ole' && det.nhom === 'ole') return e.id === det.id || (e.id !== 'rvt' && det.id !== 'rvt');
  if (e.nhom === 'text' && det.nhom === 'text') return true;
  if (e.id === 'pdf' && ext === 'ai' && det.id === 'pdf') return true;
  if (e.id === 'tif' && det.id === 'raw') return true;
  if (e.id === 'raw' && det.id === 'tif') return true;
  if (ext === 'skb' && det.id === 'skp') return true;
  return false;
};
/* Đuôi đúng nên dùng */
KP.duoiDung = function (det, ext) {
  var d = det.id;
  if (d === 'raw') return RAWEXT.indexOf(ext) >= 0 ? ext : 'cr2';
  if (d === 'ole') return ['doc', 'xls', 'ppt'].indexOf(ext) >= 0 ? ext : (det.hint || 'doc');
  if (d === 'rvt') return ['rvt', 'rfa', 'rte', 'rft'].indexOf(ext) >= 0 ? ext : 'rvt';
  if (d === 'txt') return ext || 'txt';
  if (d === 'xml') return TYPES.xml.ext.indexOf(ext) >= 0 ? ext : (det.hint || 'xml');
  if (d === 'zip') return ext || 'zip';
  var t = TYPES[d]; return t && t.ext.length ? t.ext[0] : '';
};
/* ===== THÊM (in 3D + map vật liệu): chỉ xen vào khi nhận diện cũ ra "unknown"/"txt" (riêng 3MF: "zip"). ===== */
[['stl', 'STL (in 3D)', ['stl']], ['obj', 'OBJ (mô hình 3D)', ['obj'], 'text'], ['mtl', 'MTL (vật liệu OBJ)', ['mtl'], 'text'],
 ['gcode', 'G-code (máy in 3D/CNC)', ['gcode', 'gco', 'gc'], 'text'], ['3mf', '3MF (in 3D)', ['3mf'], 'zip'],
 ['abc', 'Alembic (mô hình 3D)', ['abc']], ['exr', 'Map EXR', ['exr']], ['hdr', 'Map HDR (Radiance)', ['hdr', 'pic']], ['tga', 'Map TGA', ['tga', 'icb', 'vda', 'vst']], ['dds', 'Map DDS', ['dds']]
].forEach(function (x) { TYPES[x[0]] = { nhan: x[1], ext: x[2], nhom: x[3] || x[0] }; });
var detectCu = KP.detect;
KP.detect = function (b, name) {
  var d = detectCu(b, name), ext = U.extOf(name), id = null;
  var r = function (i) { var t = TYPES[i]; return { id: i, nhan: t.nhan, nhom: t.nhom, chiTiet: '', chacChan: true }; };
  if (d.id === 'zip') {
    if (ext === '3mf' || (KP.zipNames && KP.zipNames(b).some(function (n) { return /^3D\/[^\/]+\.model$/i.test(n); }))) return r('3mf');
    return d;
  }
  if (d.id !== 'unknown' && d.id !== 'txt') return d;
  if (U.str(b, 0, 5) === 'Ogawa') id = 'abc';
  else if (U.startsWith(b, [0x76, 0x2F, 0x31, 0x01])) id = 'exr';
  else if (/^#\?(RADIANCE|RGBE)/.test(U.str(b, 0, 10))) id = 'hdr';
  else if (U.str(b, 0, 4) === 'DDS ' && U.u32(b, 4) === 124) id = 'dds';
  else if (ext === 'stl') id = 'stl';
  else if (ext === 'obj') id = 'obj';
  else if (ext === 'mtl') id = 'mtl';
  else if (ext === 'gcode' || ext === 'gco' || ext === 'gc') id = 'gcode';
  else if ((b.length > 26 && U.str(b, b.length - 18, 17) === 'TRUEVISION-XFILE.') || (TYPES.tga.ext.indexOf(ext) >= 0 && KP.tgaHead && KP.tgaHead(b))) id = 'tga';
  else if (/^\s*solid\b[\s\S]*facet\s+normal/.test(U.str(b, 0, 2048))) id = 'stl';
  else if (d.id === 'unknown' && b.length >= 134 && (b.length - 84) % 50 === 0 && U.u32(b, 80) === (b.length - 84) / 50) id = 'stl';
  return id ? r(id) : d;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

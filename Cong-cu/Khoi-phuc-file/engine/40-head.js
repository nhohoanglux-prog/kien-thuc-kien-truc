(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Vá ĐẦU file bị ghi đè/dư rác (trên bản sao): bỏ rác phía trước chữ ký, hoặc khôi phục chữ ký khi phần sau còn đúng. */
var SIGS = [
  ['zip', [0x50, 0x4B, 3, 4]], ['pdf', U.ascii('%PDF-')], ['jpg', [0xFF, 0xD8, 0xFF]], ['png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]],
  ['gif', U.ascii('GIF8')], ['psd', U.ascii('8BPS')], ['ole', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]], ['dwg', U.ascii('AC10')], ['tif', [0x49, 0x49, 0x2A, 0]], ['bmp', U.ascii('BM')], ['skp', [0xFF, 0xFE, 0xFF, 0x0E]]
];
function goodAt(b, id, o) {
  var s = b.subarray(o);
  if (id === 'zip') { var n = U.u16(s, 26); return s.length > 30 + n && U.u16(s, 4) <= 100 && n > 0 && n < 400; }
  if (id === 'jpg') return s.length > 4 && s[3] >= 0xC0;
  if (id === 'png') return U.str(s, 12, 4) === 'IHDR';
  if (id === 'psd') return U.be16(s, 4) === 1 || U.be16(s, 4) === 2;
  if (id === 'bmp') return U.u32(s, 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(s, 14)) >= 0 && U.u32(s, 10) < 4096;
  if (id === 'dwg') return /^AC10\d\d$/.test(U.str(s, 0, 6));
  if (id === 'skp') return U.utf16le(s, 4, 40).indexOf('SketchUp') >= 0;
  return true;
}
/* 8 byte đầu bị ghi số 0: dựng lại theo phần còn lại của file. chac = dựng lại đúng từng byte. */
function dauBiXoa(b, ext) {
  var i; if (b.length < 64) return null;
  for (i = 0; i < 4; i++) if (b[i]) return null;
  var c = null, note, chac = false;
  function va(bytes) { c = U.copy(b); c.set(bytes, 0); }
  var tam8 = true; for (i = 4; i < 8; i++) if (b[i]) tam8 = false;
  if (ext === 'png' && U.str(b, 12, 4) === 'IHDR' && tam8) { va([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); note = 'Đã dựng lại đủ 8 byte chữ ký PNG.'; chac = true; }
  else if ((ext === 'jpg' || ext === 'jpeg') && tam8 && U.str(b, 8, 2) === 'IF') { va([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 0x4A, 0x46]); note = 'Đã dựng lại đầu ảnh JPEG (JFIF).'; chac = true; }
  else if ((ext === 'jpg' || ext === 'jpeg') && tam8 && U.str(b, 8, 2) === 'if') {
    for (i = 12; i < Math.min(b.length - 1, 70000); i++) if (b[i] === 0xFF && (b[i + 1] === 0xDB || b[i + 1] === 0xC0 || b[i + 1] === 0xC4 || b[i + 1] === 0xE2)) break;
    va([0xFF, 0xD8, 0xFF, 0xE1, ((i - 4) >> 8) & 255, (i - 4) & 255, 0x45, 0x78]); note = 'Đã dựng lại đầu ảnh JPEG (Exif).';
  }
  else if ((ext === 'pdf' || ext === 'ai') && tam8 && U.indexOf(b, ' obj', 8, Math.min(b.length, 1 << 16)) > 0) { va(U.ascii('%PDF-1.7')); note = 'Đã dựng lại dòng đầu PDF (số phiên bản ghi là 1.7).'; }
  else if (['dae', 'xml', 'svg', 'kml', 'gml'].indexOf(ext) >= 0 && tam8 && U.str(b, 8, 5) === 'rsion') { va(U.ascii('<?xml ve')); note = 'Đã dựng lại dòng khai báo XML.'; chac = true; }
  else if (ext === 'stl' && tam8 && U.indexOf(b, 'facet normal', 8, Math.min(b.length, 4096)) > 0) { va(U.ascii('solid   ')); note = 'Đã dựng lại chữ "solid" đầu STL dạng chữ (tên khối có thể mất vài ký tự).'; }
  else if ((ext === 'psd' || ext === 'psb') && tam8 && b[12] === 0 && b[13] >= 1 && b[13] <= 56) { va([0x38, 0x42, 0x50, 0x53, 0, ext === 'psb' ? 2 : 1, 0, 0]); note = 'Đã dựng lại chữ ký Photoshop.'; chac = true; }
  return c ? { b: c, ghiChu: note, kieu: 'chu-ky', chac: chac } : null;
}
KP.fixHead = function (b, name, det) {
  var ext = U.extOf(name), e = KP.extNhom(ext);
  if (!b.length) return null;
  var tam = dauBiXoa(b, ext);
  if (tam) return tam;
  if (det.id !== 'unknown' && det.id !== 'txt') return null;
  // (1) rác phía trước
  var best = -1, bid = null, lim = Math.min(b.length, 1 << 17);
  SIGS.forEach(function (s) {
    if (e && ((s[0] === 'zip' && e.nhom !== 'zip') || (s[0] !== 'zip' && s[0] !== e.id && !(e.nhom === 'ole' && s[0] === 'ole') && !(e.id === 'raw' && s[0] === 'tif')))) return;
    var p = 1; while ((p = U.indexOf(b, s[1], p, lim)) > 0) { if (goodAt(b, s[0], p)) { if (best < 0 || p < best) { best = p; bid = s[0]; } break; } p++; }
  });
  if (best > 0) return { b: b.subarray(best), ghiChu: 'Phát hiện ' + best + ' byte rác phía trước chữ ký ' + bid.toUpperCase() + '; đã bỏ phần rác trên bản sao.', kieu: 'rac' };
  // (2) chữ ký bị ghi đè nhưng thân còn
  if (!e) return null;
  var c = U.copy(b), note = null;
  if (e.nhom === 'zip' && !(b[0] === 0x50 && b[1] === 0x4B)) { var n = U.u16(c, 26); if (U.u16(c, 4) <= 100 && n > 0 && n < 400 && c.length > 30 + n && c[30] > 32) { c[0] = 0x50; c[1] = 0x4B; c[2] = 3; c[3] = 4; note = 'PK'; } }
  else if (e.id === 'png' && U.str(c, 12, 4) === 'IHDR') { c.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0); note = 'PNG'; }
  else if (e.id === 'jpg') { var o6 = U.str(c, 6, 4); if (o6 === 'JFIF') { c.set([0xFF, 0xD8, 0xFF, 0xE0], 0); note = 'JPEG'; } else if (o6 === 'Exif') { c.set([0xFF, 0xD8, 0xFF, 0xE1], 0); note = 'JPEG'; } }
  else if (e.id === 'psd' && U.be16(c, 4) === 1 && U.u32(c, 6) === 0) { c.set(U.ascii('8BPS'), 0); note = 'PSD'; }
  else if (e.id === 'gif' && /^[79]a$/.test(U.str(c, 4, 2))) { c.set(U.ascii('GIF8'), 0); note = 'GIF'; }
  else if (e.id === 'pdf' && /^[\d.]/.test(U.str(c, 5, 3))) { c.set(U.ascii('%PDF-'), 0); note = 'PDF'; }
  else if (e.nhom === 'ole' && U.u16(c, 28) === 0xFFFE && (U.u16(c, 26) === 3 || U.u16(c, 26) === 4) && (c[30] === 9 || c[30] === 12)) { c.set([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 0); note = 'OLE'; }
  else if (e.id === 'bmp' && U.u32(c, 6) === 0 && [12, 40, 52, 56, 108, 124].indexOf(U.u32(c, 14)) >= 0) { c.set(U.ascii('BM'), 0); note = 'BMP'; }
  else if (e.id === 'tif' || e.id === 'raw') { var ifdOk = function (le) { var o = le ? U.u32(c, 4) : U.be32(c, 4); if (!(o >= 8 && o + 2 < c.length)) return false; var n = le ? U.u16(c, o) : U.be16(c, o); if (n < 3 || n > 300 || o + 2 + n * 12 > c.length) return false; var prev = 0; for (var i = 0; i < Math.min(n, 6); i++) { var t = le ? U.u16(c, o + 2 + i * 12) : U.be16(c, o + 2 + i * 12); if (t < prev || t === 0) return false; prev = t; } return true; }; if (ifdOk(true)) { c.set([0x49, 0x49, 0x2A, 0], 0); note = 'TIFF/RAW (little-endian)'; } else if (ifdOk(false)) { c.set([0x4D, 0x4D, 0, 0x2A], 0); note = 'TIFF/RAW (big-endian)'; } }
  else if (e.id === 'dwg') return null;
  if (note) return { b: c, ghiChu: 'Chữ ký đầu file (' + note + ') bị ghi đè/mất nhưng phần thân còn; đã khôi phục chữ ký trên bản sao.', kieu: 'chu-ky' };
  return null;
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

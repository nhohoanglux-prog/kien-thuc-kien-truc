(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Office đời 97–2003 (.doc/.xls/.ppt): trích CHỮ, bảng tính (CSV) và ảnh nhúng. KHÔNG ghi lại .doc/.xls/.ppt.
   Đặc tả: [MS-CFB], [MS-DOC] (FIB, CLX/PlcPcd), [MS-XLS] (BIFF8), [MS-PPT] (TextCharsAtom…), [MS-ODRAW] (blip).
   Bảng VNI/TCVN3: đối chiếu với https://github.com/BambooEngine/bamboo-core/blob/master/charset_def.go
   (phần chữ thường TCVN3 đối chiếu thêm với iconv TCVN5712-1).
   shortcut: không giữ định dạng, công thức, biểu đồ; chữ hoa TCVN3 kiểu font ".VnTimeH" không phân biệt được (ra chữ thường). */

/* ===== Bảng mã ===== */
var C1 = '\u20AC\x81\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\x8D\u017D\x8F\x90\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\x9D\u017E\u0178';
function cp1252(b) { var s = U.latin1(b); return s.replace(/[\x80-\x9F]/g, function (c) { return C1[c.charCodeAt(0) - 128]; }); }

var VNI = {}, TCVN = {};
(function () {
  function add(uni, codes) { codes = codes.split(' '); for (var i = 0; i < codes.length; i++) { var u = uni[i], c = codes[i]; VNI[c] = u; VNI[c.toUpperCase()] = u.toUpperCase(); if (c.length === 2) VNI[c[0].toUpperCase() + c[1]] = u.toUpperCase(); } }
  var TONE = 'ù ø û õ ï'.split(' '), HAT = 'á à å ã ä'.split(' '), BR = 'é è ú ü ë'.split(' ');
  function fam(base, mark) { return mark.map(function (m) { return base + m; }).join(' '); }
  add('áàảãạ', fam('a', TONE)); add('éèẻẽẹ', fam('e', TONE)); add('óòỏõọ', fam('o', TONE)); add('úùủũụ', fam('u', TONE));
  add('ýỳỷỹ', fam('y', TONE.slice(0, 4)));
  add('âấầẩẫậ', 'aâ ' + fam('a', HAT)); add('ăắằẳẵặ', 'aê ' + fam('a', BR));
  add('êếềểễệ', 'eâ ' + fam('e', HAT)); add('ôốồổỗộ', 'oâ ' + fam('o', HAT));
  add('ơớờởỡợ', 'ô ' + fam('ô', TONE)); add('ưứừửữự', 'ö ' + fam('ö', TONE));
  add('íìỉĩịỵđ', 'í ì æ ó ò î ñ');
  var T = 'àảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵĂÂÊÔƠƯĐăâêôơưđ';
  var codes = [0xB5, 0xB6, 0xB7, 0xB8, 0xB9, 0xBB, 0xBC, 0xBD, 0xBE, 0xC6, 0xC7, 0xC8, 0xC9, 0xCA, 0xCB, 0xCC, 0xCE, 0xCF, 0xD0, 0xD1, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xDC, 0xDD, 0xDE, 0xDF, 0xE1, 0xE2, 0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xEB, 0xEC, 0xED, 0xEE, 0xEF, 0xF1, 0xF2, 0xF3, 0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFB, 0xFC, 0xFD, 0xFE, 0xA1, 0xA2, 0xA3, 0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xAB, 0xAC, 0xAD, 0xAE];
  codes.forEach(function (c, i) { TCVN[String.fromCharCode(c)] = T[i]; });
})();

/* Chữ Việt chỉ có trong Unicode (ă đ ĩ ũ ơ ư và khối 1EA0–1EF9): có thì KHÔNG được chuyển mã */
var UNI = /[\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01A0\u01A1\u01AF\u01B0\u1EA0-\u1EF9]/;
/* Cặp đặc trưng của VNI: nguyên âm + dấu rời, gần như không có trong chữ Latin thường */
var VNIMANH = /[aA][ùøûïâêáàåãäéèúüë]|[eE][ùøûïâáàåãä]|[oO][ùøûïâáàåã]|[uUyY][øûï]|[ôÔöÖ][ùøûõï]|[aAeEoOuU][ÙØÛÏÂÊÁÀÅÃÄÉÈÚÜË](?![a-z])/g;
/* TCVN3: ký hiệu đứng sau phụ âm trong một từ (Latin thường không viết vậy) */
var TCMANH = /[bcdfghklmnpqrstvxBCDFGHKLMNPQRSTVX®§][\xA8-\xAC\xAD\xAE\xB5-\xB9\xBB-\xBE]/g;
function diem(t) {
  if (UNI.test(t)) return { uni: true, vni: 0, tc: 0, na: 0 };
  return { vni: (t.match(VNIMANH) || []).length, tc: (t.match(TCMANH) || []).length, na: (t.match(/[\x80-\uFFFF]/g) || []).length };
}
/* Chỉ kết luận khi chắc: đủ số dấu hiệu VÀ dấu hiệu chiếm phần đáng kể trong số ký tự ngoài ASCII */
function doanMa(texts) {
  var v = 0, t = 0, na = 0, uni = 0;
  texts.forEach(function (s) { var d = diem(s); if (d.uni) { uni += s.length; return; } v += d.vni; t += d.tc; na += d.na; });
  if (v >= 3 && v > t * 2 && v >= na * 0.3) return 'vni';
  if (t >= 3 && t > v * 2 && t >= na * 0.3) return 'tcvn3';
  return null;
}
function chuyen(s, ma) {
  if (ma === 'tcvn3') return s.replace(/[\xA1-\xFE]/g, function (c) { return TCVN[c] || c; });
  if (ma !== 'vni') return s;
  var o = '';
  for (var i = 0; i < s.length; i++) { var p = s.substr(i, 2); if (p.length === 2 && VNI[p]) { o += VNI[p]; i++; } else o += VNI[s[i]] || s[i]; }
  return o;
}
/* Chuyển từng dòng: dòng đã là Unicode giữ nguyên; dòng có dấu hiệu riêng thì theo dấu hiệu đó (tài liệu lẫn 2 bảng mã) */
function chuyenVanBan(text, chung) {
  return text.split('\n').map(function (d) {
    var k = diem(d); if (k.uni) return d;
    var ma = k.vni >= 2 && !k.tc ? 'vni' : k.tc >= 2 && !k.vni ? 'tcvn3' : chung;
    return chuyen(d, ma);
  }).join('\n');
}

/* ===== Đọc luồng OLE chịu hỏng ===== */
function moOle(b) {
  var cf = null; try { cf = KP.cfbOpen(b); } catch (e) { /* header hỏng nặng: dò thô */ }
  var ss = cf ? cf.ss : 512, ents = cf ? cf.entries.filter(function (e) { return e.type === 2; }) : [];
  var sot = false;
  if (!cf || !cf.root || !ents.length) { // mất thư mục: dò mục 128 byte còn sót
    for (var o = 512; o + 128 <= b.length && ents.length < 300; o += 128) {
      var nl = U.u16(b, o + 64); if (b[o + 66] !== 2 || nl < 4 || nl > 64 || (nl & 1) || U.u16(b, o + nl - 2)) continue;
      var n = U.utf16le(b, o, nl - 2); if (!/^[\x01-\x7E]+$/.test(n)) continue;
      ents.push({ name: n, type: 2, start: U.u32(b, o + 116), size: U.u32(b, o + 120) }); sot = true;
    }
  }
  return {
    cf: cf, sot: sot, names: ents.map(function (e) { return e.name; }),
    get: function (name) {
      var e = ents.filter(function (x) { return x.name === name; })[0]; if (!e || !e.size) return null;
      var d = null; if (cf && !sot) { try { d = cf.read(e); } catch (x) { d = null; } }
      var cut = !d || !!d.cut || d.length < e.size;
      if (cut && e.size >= 4096 && e.start < 0x1000000) { // chuỗi FAT đứt: giả định luồng nằm liền nhau
        var at = 512 + e.start * ss, lt = at < b.length ? b.subarray(at, Math.min(b.length, at + e.size)) : null;
        if (lt && (!d || lt.length > d.length)) return { b: lt, size: e.size, cut: lt.length < e.size, doan: true };
      }
      return d && d.length ? { b: d, size: e.size, cut: cut } : null;
    }
  };
}
/* Tìm đầu luồng ở ranh sector khi không còn thư mục */
function doDau(b, test) { for (var o = 512; o + 512 <= b.length; o += 512) if (test(o)) return o; return -1; }
function toanSo0(d, min) { var n = 0; for (var i = 0; i < d.length; i++) { if (d[i]) n = 0; else if (++n >= min) return true; } return false; }

/* ===== Quét chữ thô ===== */
function chuUni(c) { return c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127) || (c >= 0xA0 && c <= 0x1B0) || (c >= 0x1EA0 && c <= 0x1EF9) || (c >= 0x2010 && c <= 0x2026) || c === 0x20AC; }
function raDoan(s, out, min) {
  s = s.replace(/[\x07]/g, '\t').replace(/\r|\x0B|\x0C/g, '\n');
  if (s.trim().length < min) return;
  var chu = (s.match(/[A-Za-z\u00C0-\u024F\u1EA0-\u1EF9 0-9.,:;()\n\t-]/g) || []).length;
  if (chu < s.length * 0.7 || (s.length >= 16 && !/[ \n\t]/.test(s)) || /(.)\1{7,}/.test(s.replace(/[ \t\n.\-_=]/g, ''))) return;
  out.push(s.replace(/\n{3,}/g, '\n\n').trim());
}
function quetTho(d) {
  var out = [], i = 0, dau = new Uint8Array(d.length);
  [0, 1].forEach(function (off) { // UTF-16LE
    var s = '', tu = 0;
    function xong(k) { if (s.length >= 4 && /[A-Za-z\u00C0-\u1EF9]{2}/.test(s)) { var truoc = out.length; raDoan(s, out, 4); if (out.length > truoc) for (var j = tu; j < k; j++) dau[j] = 1; } s = ''; }
    for (i = off; i + 1 < d.length; i += 2) { var c = d[i] | (d[i + 1] << 8); if (!dau[i] && chuUni(c)) { if (!s) tu = i; s += String.fromCharCode(c); } else xong(i); }
    xong(d.length);
  });
  var st = -1; // 8 bit (cp1252/VNI/TCVN3)
  for (i = 0; i <= d.length; i++) {
    var c = d[i], ok = i < d.length && !dau[i] && (c === 9 || c === 13 || c === 7 || c === 11 || (c >= 32 && c !== 127));
    if (ok) { if (st < 0) st = i; } else if (st >= 0) {
      if (i - st >= 6) { var t = cp1252(d.subarray(st, i)); if ((t.match(/[\x80-\uFFFF]/g) || []).length <= t.length * 0.45 && /[A-Za-z]{2}/.test(t) && (t.length >= 12 || / /.test(t))) raDoan(t, out, 6); }
      st = -1;
    }
  }
  return out;
}

/* ===== Word ===== */
function sachDoc(s) {
  var o = '', sau = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c === 0x13) sau.push(1); else if (c === 0x14) { if (sau.length) sau[sau.length - 1] = 0; } else if (c === 0x15) sau.pop();
    else if (sau.indexOf(1) >= 0) continue; // mã lệnh trường (HYPERLINK, PAGE…)
    else if (c === 13 || c === 11 || c === 12 || c === 14) o += '\n'; else if (c === 7) o += '\t'; else if (c === 0x1E) o += '-'; else if (c === 0x1F) o += '\xAD';
    else if (c >= 32 || c === 9 || c === 10) o += s[i];
  }
  return o;
}
function docTu(b, w, ole) {
  var d = w.b, flags = U.u16(d, 10), ident = U.u16(d, 0);
  if (flags & 0x100) return { matKhau: true };
  var ccp = U.u32(d, 0x4C), res;
  if (ident === 0xA5EC && d.length > 0x1AA) {
    var tb = ole.get((flags & 0x200) ? '1Table' : '0Table');
    var fc = U.u32(d, 0x1A2), lcb = U.u32(d, 0x1A6);
    if (tb && lcb && fc + lcb <= tb.b.length) {
      var t = tb.b.subarray(fc, fc + lcb), p = 0;
      while (p + 3 <= t.length && t[p] === 1) p += 3 + U.u16(t, p + 1);
      if (t[p] === 2) {
        var len = U.u32(t, p + 1), n = Math.floor((len - 4) / 12), base = p + 5, txt = '', can = 0, mat = 0;
        if (n > 0 && base + len <= t.length) {
          for (var i = 0; i < n; i++) {
            var cn = U.u32(t, base + 4 * (i + 1)) - U.u32(t, base + 4 * i), f = U.u32(t, base + 4 * (n + 1) + 8 * i + 2);
            if (cn <= 0 || cn > 5e7) continue;
            var nen = !!(f & 0x40000000), at = nen ? (f & 0x3FFFFFFF) >>> 1 : f & 0x3FFFFFFF, by = nen ? cn : cn * 2;
            var seg = d.subarray(Math.min(at, d.length), Math.min(at + by, d.length));
            can += by; mat += by - seg.length;
            if (toanSo0(seg, 64)) mat += Math.min(seg.length, (U.latin1(seg).match(/\0{64,}/g) || []).join('').length);
            txt += nen ? cp1252(seg) : U.utf16le(seg, 0, seg.length);
          }
          res = { chinh: txt.slice(0, ccp || txt.length), phu: ccp ? txt.slice(ccp) : '', du: can ? 1 - mat / can : 0, cach: 'bảng mảnh (piece table)' };
        }
      }
    }
  }
  if (!res && (ident === 0xA5EC || ident === 0xA5DC || ident === 0xA5DB) && ccp > 0 && ccp < 5e7) { // không có bảng mảnh: đọc liền từ fcMin
    var min = U.u32(d, 0x18); if (min >= 68 && min < d.length) {
      var z = 0, k; for (k = min + 1; k < Math.min(d.length, min + 400); k += 2) if (d[k] === 0 || d[k] === 1 || d[k] === 0x1E || d[k] === 0x20) z++;
      var u16 = ident === 0xA5EC && z > Math.min(d.length - min, 400) * 0.35, need = u16 ? ccp * 2 : ccp, sg = d.subarray(min, Math.min(d.length, min + need));
      res = { chinh: u16 ? U.utf16le(sg, 0, sg.length) : cp1252(sg), phu: '', du: sg.length / need * (toanSo0(sg, 64) ? 0.6 : 1), cach: 'đầu FIB, không còn bảng mảnh (thứ tự đoạn đã sửa nhiều lần có thể lệch)', yeu: true };
    }
  }
  return res;
}
function xuLyDoc(b, ole) {
  var w = ole.get('WordDocument');
  if (!w) { var at = doDau(b, function (o) { var id = U.u16(b, o); return (id === 0xA5EC || id === 0xA5DC) && U.u16(b, o + 2) >= 0x60 && U.u16(b, o + 2) < 0x140; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var r = w && w.b.length > 0x50 ? docTu(b, w, ole) : null;
  if (r && r.matKhau) return { matKhau: true };
  if (r) {
    var c = sachDoc(r.chinh), ph = sachDoc(r.phu).trim();
    if (c.trim()) return { text: c + (ph ? '\n\n--- Chú thích, đầu trang, chân trang ---\n' + ph : ''), du: r.du, cach: r.cach, tin: Math.round((r.yeu ? 65 : 88) * r.du) };
  }
  var tho = quetTho(w ? w.b : b.subarray(Math.min(512, b.length)));
  return tho.length ? { text: tho.join('\n'), cach: 'quét thô (FIB hỏng): lẫn rác, thiếu hoặc lệch thứ tự', tin: 35, tho: true } : null;
}

/* ===== Excel (BIFF5/BIFF8) ===== */
function records(d) {
  var o = 0, out = [], dong = 0, hong = 0;
  function oDung(p) { if (p + 4 > d.length) return false; var id = U.u16(d, p), l = U.u16(d, p + 2); return ((id === 0xFD && l === 10) || (id === 0x203 && l === 14) || (id === 0x27E && l === 10) || (id === 0x201 && l === 6)) && U.u16(d, p + 6) < 256; }
  while (o + 4 <= d.length) {
    var id = U.u16(d, o), l = U.u16(d, o + 2);
    if (id === 0 || l > 8224 || id > 0x1100 && id < 0x2000) { // mất đồng bộ: tìm 2 bản ghi ô liên tiếp hoặc BOF
      var p = o + 1; while (p + 4 <= d.length && !(oDung(p) && oDung(p + 4 + U.u16(d, p + 2))) && !(U.u16(d, p) === 0x809 && U.u16(d, p + 2) === 16)) p++;
      if (p + 4 > d.length) break; o = p; hong++; continue;
    }
    if (o + 4 + l > d.length) { dong = 1; }
    out.push({ id: id, o: o, d: d.subarray(o + 4, Math.min(d.length, o + 4 + l)) }); o += 4 + l;
  }
  return { list: out, cut: !!dong, hong: hong };
}
/* chuỗi BIFF8 có thể vắt qua CONTINUE: mỗi đoạn mới bắt đầu bằng 1 byte cờ rộng/hẹp */
function chuoiSeg(segs, st, cch) {
  var flags = u8(); var rich = flags & 8 ? u16() : 0, ext = flags & 4 ? u16() + u16() * 65536 : 0, wide = flags & 1, s = '';
  function het() { return st.i >= segs.length; }
  function sang() { while (!het() && st.p >= segs[st.i].length) { st.i++; st.p = 0; } }
  function u8() { while (st.i < segs.length && st.p >= segs[st.i].length) { st.i++; st.p = 0; } return st.i < segs.length ? segs[st.i][st.p++] : 0; }
  function u16() { var a = u8(); return a | (u8() << 8); }
  for (var k = 0; k < cch; k++) {
    if (st.p >= segs[st.i < segs.length ? st.i : 0].length) { sang(); if (het()) return null; wide = segs[st.i][st.p++] & 1; }
    if (het()) return null;
    s += String.fromCharCode(wide ? u16() : u8());
  }
  var skip = rich * 4 + ext; while (skip > 0 && !het()) { var an = Math.min(skip, segs[st.i].length - st.p); st.p += an; skip -= an; if (skip) sang(); }
  return s;
}
function chuoiNgan(d, p, cch, biff8) { return biff8 ? chuoiSeg([d.subarray(p)], { i: 0, p: 0 }, cch) || '' : cp1252(d.subarray(p, p + cch)); }
function f64(d, p) { return new DataView(d.buffer, d.byteOffset + p, 8).getFloat64(0, true); }
function rk(v) { var n; if (v & 2) n = v >> 2; else { var a = new DataView(new ArrayBuffer(8)); a.setUint32(4, (v & 0xFFFFFFFC) >>> 0, true); n = a.getFloat64(0, true); } return v & 1 ? n / 100 : n; }
function soThanhChu(n) { return String(parseFloat(n.toPrecision(15))); }
function ngay(n, m1904) {
  var ms = Math.round(((m1904 ? n + 1462 : n) - 25569) * 86400000), s = new Date(ms).toISOString();
  return n < 1 ? s.slice(11, 19) : n % 1 ? s.slice(0, 19).replace('T', ' ') : s.slice(0, 10);
}
var LOI = { 0: '#NULL!', 7: '#DIV/0!', 15: '#VALUE!', 23: '#REF!', 29: '#NAME?', 36: '#NUM!', 42: '#N/A' };
function docXls(d) {
  var rc = records(d), L = rc.list, sst = [], sstN = 0, ten = [], xf = [], fmt = {}, m1904 = false, biff8 = true, sheets = [], cur = null, cho = null, mat = 0, i, sau = 0;
  if (!L.some(function (z) { return z.id === 0xFC; })) { // bản ghi trước đó hỏng làm lạc nhịp: dò riêng bảng chữ SST
    for (var q = 0; q + 12 <= d.length; q++) {
      if (d[q] !== 0xFC || d[q + 1] || U.u16(d, q + 2) <= 8 || U.u16(d, q + 2) > 8224) continue;
      var tg = U.u32(d, q + 4), rieng = U.u32(d, q + 8); if (!rieng || rieng > tg || tg > 1e6 || d[q + 14] > 1) continue;
      var khoi = [], them = records(d.subarray(q)).list;
      for (var t = 0; t < them.length && (t === 0 || them[t].id === 0x3C || them[t].id === 0xFF); t++) { them[t].o += q; khoi.push(them[t]); }
      L = khoi.concat(L); break;
    }
  }
  for (i = 0; i < L.length; i++) {
    var r = L[i], x = r.d, id = r.id;
    if (id === 0x2F) return { matKhau: true };
    if (id === 0x809 && x.length >= 4) {
      var loai = U.u16(x, 2); if (U.u16(x, 0) === 0x500) biff8 = false;
      if (loai === 0x10) { var bs = ten.filter(function (t) { return t.o === r.o; })[0]; cur = { ten: bs ? bs.ten : (ten[sheets.length] ? ten[sheets.length].ten : 'Sheet' + (sheets.length + 1)), o: {}, n: 0 }; sheets.push(cur); }
      else if (cur && loai !== 5) sau++; // biểu đồ nhúng nằm trong sheet
      continue;
    }
    if (id === 0x0A) { if (sau) sau--; else cur = null; continue; }
    if (id === 0x22 && x.length >= 2) m1904 = U.u16(x, 0) === 1;
    else if (id === 0x85 && x.length > 7) ten.push({ o: U.u32(x, 0), ten: chuoiNgan(x, 7, x[6], biff8) });
    else if (id === 0x41E && x.length > 3) fmt[U.u16(x, 0)] = biff8 ? chuoiNgan(x, 4, U.u16(x, 2), true) : chuoiNgan(x, 3, x[2], false);
    else if (id === 0xE0 && x.length >= 4) xf.push(U.u16(x, 2));
    else if (id === 0xFC && x.length >= 8) {
      var segs = [x.subarray(8)], goc = [r.o + 12]; while (i + 1 < L.length && L[i + 1].id === 0x3C) { segs.push(L[++i].d); goc.push(L[i].o + 4); }
      // EXTSST ghi vị trí của mỗi chuỗi thứ (k × dsst): dùng để bắt lại nhịp mà KHÔNG lệch chỉ số
      var ex = L.filter(function (z) { return z.id === 0xFF && z.d.length >= 10; })[0], dsst = ex ? U.u16(ex.d, 0) : 0;
      var moc = function (k) { if (!dsst || 2 + (k / dsst) * 8 + 4 > ex.d.length) return null; var ib = U.u32(ex.d, 2 + (k / dsst) * 8); for (var q = 0; q < segs.length; q++) if (ib >= goc[q] && ib < goc[q] + segs[q].length) return { i: q, p: ib - goc[q] }; return null; };
      sstN = U.u32(x, 4); var st = { i: 0, p: 0 };
      for (var k = 0; k < sstN && k < 2e6; k++) {
        if (dsst && k && k % dsst === 0) st = moc(k) || st;
        while (st.i < segs.length && st.p >= segs[st.i].length) { st.i++; st.p = 0; }
        var str = null;
        if (st.i < segs.length) {
          var a = segs[st.i][st.p++]; if (st.p >= segs[st.i].length) { st.i++; st.p = 0; }
          if (st.i < segs.length) { var bb = segs[st.i][st.p++], cch = a | (bb << 8), co = st.p < segs[st.i].length ? segs[st.i][st.p] : 0; if (!(co & 0xF2) && cch <= 32767) str = chuoiSeg(segs, st, cch); }
        }
        if (str === null || /[\x00-\x08]{2}/.test(str)) { // chuỗi hỏng: bỏ đến mốc kế tiếp, không đoán
          if (!dsst) break;
          var toi = k - k % dsst + dsst, m = toi < sstN ? moc(toi) : null; if (!m) break;
          while (k < toi) sst[k++] = '#MAT-CHU'; k--; st = m; mat++; continue;
        }
        sst[k] = str;
      }
    } else {
      var v = null, so = null, row, col;
      if (x.length >= 6) { row = U.u16(x, 0); col = U.u16(x, 2); }
      if (id === 0xFD && x.length >= 10) { var ix = U.u32(x, 6); v = sst[ix]; if (v === undefined) { v = '#MAT-CHU'; mat++; } }
      else if (id === 0x203 && x.length >= 14) so = f64(x, 6);
      else if (id === 0x27E && x.length >= 10) so = rk(U.u32(x, 6));
      else if (id === 0xBD && x.length >= 12) { for (var c2 = 0; 4 + 6 * c2 + 6 <= x.length - 2; c2++) dat(row, col + c2, so2(rk(U.u32(x, 6 + 6 * c2)), U.u16(x, 4 + 6 * c2))); continue; }
      else if ((id === 0x204 || id === 0xD6) && x.length >= 8) v = chuoiNgan(x, 8, U.u16(x, 6), biff8);
      else if (id === 0x205 && x.length >= 8) v = x[7] ? (LOI[x[6]] || '#LOI') : (x[6] ? 'TRUE' : 'FALSE');
      else if (id === 0x006 && x.length >= 14) {
        if (x[12] === 0xFF && x[13] === 0xFF) { if (x[6] === 0) cho = [row, col]; else if (x[6] === 1) v = x[8] ? 'TRUE' : 'FALSE'; else if (x[6] === 2) v = LOI[x[8]] || '#LOI'; } else so = f64(x, 6);
      } else if (id === 0x207 && cho && x.length >= 3) { row = cho[0]; col = cho[1]; cho = null; v = biff8 ? chuoiNgan(x, 2, U.u16(x, 0), true) : chuoiNgan(x, 2, U.u16(x, 0), false); }
      else continue;
      if (so !== null) v = so2(so, U.u16(x, 4));
      if (v !== null && v !== undefined && col < 256) dat(row, col, v);
    }
  }
  function so2(n, ixf) {
    if (!isFinite(n)) return '#LOI';
    var f = xf[ixf], code = fmt[f], laNgay = (f >= 14 && f <= 22) || (f >= 45 && f <= 47) || (code && /[dmyhs]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) && !/[#0?]/.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')));
    return laNgay && n >= 0 && n < 2958466 ? ngay(n, m1904) : soThanhChu(n);
  }
  function dat(row, col, v) {
    if (!cur) { cur = { ten: 'Sheet' + (sheets.length + 1), o: {}, n: 0 }; sheets.push(cur); }
    (cur.o[row] = cur.o[row] || [])[col] = v; cur.n++;
  }
  return { sheets: sheets, sst: sst, sstN: sstN, cut: rc.cut, hong: rc.hong, mat: mat, biff8: biff8, ketThuc: L.length && L[L.length - 1].id === 0x0A, soSheet: ten.length };
}
function csv(sh, conv) {
  var rows = Object.keys(sh.o).map(Number).sort(function (a, b) { return a - b; }), out = [], prev = -1, maxC = 0;
  rows.forEach(function (r) { maxC = Math.max(maxC, sh.o[r].length); });
  rows.forEach(function (r) {
    while (++prev < r && out.length < 70000) out.push(new Array(maxC).join(','));
    var line = []; for (var c = 0; c < maxC; c++) { var v = sh.o[r][c]; v = v === undefined ? '' : conv(String(v)); line.push(/[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v); }
    out.push(line.join(',')); prev = r;
  });
  return '\uFEFF' + out.join('\r\n') + '\r\n';
}
function xuLyXls(b, ole) {
  var w = ole.get('Workbook') || ole.get('Book');
  if (!w) { var at = doDau(b, function (o) { return U.u16(b, o) === 0x809 && (U.u16(b, o + 2) === 16 || U.u16(b, o + 2) === 8) && U.u16(b, o + 6) === 5; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var r = w ? docXls(w.b) : null;
  if (r && r.matKhau) return r;
  if (r && (r.sheets.some(function (s) { return s.n; }) || r.sst.length)) {
    var tin = 88;
    if (w.cut || r.cut || !r.ketThuc) tin = 55;
    if (r.hong) tin = Math.min(tin, 45);
    if (r.mat) tin = Math.min(tin, 40);
    r.tin = tin; r.thieu = w.cut || r.cut || r.hong || r.mat || !r.ketThuc; return r;
  }
  var tho = quetTho(w ? w.b : b.subarray(Math.min(512, b.length)));
  return tho.length ? { sheets: [], sst: tho, tin: 30, thieu: true, tho: true } : null;
}

/* ===== PowerPoint ===== */
function pptText(rec, d) {
  var x = d.subarray(rec.o + 8, rec.o + 8 + rec.l);
  var s = rec.t === 0xFA0 ? U.utf16le(x, 0, x.length) : U.latin1(x); // TextBytesAtom = byte thấp của UTF-16
  return s.replace(/[\r\x0B]/g, '\n').replace(/[\x00-\x08\x0E-\x1F]/g, '').trim();
}
function pptRec(d, o) { return o + 8 <= d.length ? { o: o, ver: d[o] & 15, inst: U.u16(d, o) >> 4, t: U.u16(d, o + 2), l: U.u32(d, o + 4) } : null; }
function pptDi(d, from, to, fn, sau) {
  var o = from;
  while (o + 8 <= to) {
    var r = pptRec(d, o); if (!r) return;
    var end = Math.min(to, o + 8 + r.l);
    if (fn(r) !== false && r.ver === 15 && (sau || 0) < 24) pptDi(d, o + 8, end, fn, (sau || 0) + 1);
    o += 8 + r.l;
  }
}
function xuLyPpt(b, ole) {
  var w = ole.get('PowerPoint Document');
  if (!w) { var at = doDau(b, function (o) { return U.u16(b, o) === 0x000F && U.u16(b, o + 2) === 0x3E8; }); if (at >= 0) w = { b: b.subarray(at), cut: true }; }
  var d = w ? w.b : b.subarray(Math.min(512, b.length));
  var offs = {}, slwt = [], conts = [], notes = [], masters = [];
  pptDi(d, 0, d.length, function (r) {
    var than = r.o + 8, end = Math.min(d.length, than + r.l);
    if (r.t === 0x1772) { for (var p = than; p + 4 <= end;) { var v = U.u32(d, p), id = v & 0xFFFFF, n = v >>> 20; p += 4; for (var k = 0; k < n && p + 4 <= end; k++, p += 4) offs[id + k] = U.u32(d, p); } return false; }
    if (r.t === 0x3F8) return false; // slide mẫu: chữ "Click to edit…" không phải nội dung
    if (r.t === 0xFF0) {
      if (r.inst === 0) { var cur = null; pptDi(d, than, end, function (c) { if (c.t === 0x3F3) { cur = { ref: U.u32(d, c.o + 8), t: [] }; slwt.push(cur); } else if ((c.t === 0xFA0 || c.t === 0xFA8) && cur) cur.t.push(pptText(c, d)); }); }
      return false;
    }
    if (r.t === 0x3EE || r.t === 0x3F0) {
      var t = []; pptDi(d, than, end, function (c) { if (c.t === 0xFA0 || c.t === 0xFA8) t.push(pptText(c, d)); });
      (r.t === 0x3EE ? conts : notes).push({ o: r.o, t: t.filter(Boolean), cut: than + r.l > d.length }); return false;
    }
  });
  var slides = [], dung = {};
  slwt.forEach(function (s) { var c = conts.filter(function (x) { return x.o === offs[s.ref]; })[0]; if (c) dung[c.o] = 1; slides.push(s.t.filter(Boolean).concat(c ? c.t : [])); });
  var theoThuTu = !slwt.length || conts.some(function (c) { return !dung[c.o]; }) && !Object.keys(dung).length;
  if (theoThuTu) { // mất thư mục persist: theo thứ tự nằm trong file
    slides = conts.map(function (c, i) { return ((slwt[i] && slwt[i].t) || []).filter(Boolean).concat(c.t); });
    for (var i = conts.length; i < slwt.length; i++) slides.push(slwt[i].t.filter(Boolean));
  }
  var co = slides.some(function (s) { return s.length; });
  if (!co) { // cấu trúc hỏng: dò đầu bản ghi chữ ở bất kỳ đâu
    var tho = [];
    for (var o = 0; o + 8 <= d.length; o++) {
      var r = pptRec(d, o);
      if (r.ver === 0 && !r.inst && (r.t === 0xFA0 || r.t === 0xFA8) && r.l > 0 && r.l < 65536 && o + 8 + r.l <= d.length && !(r.t === 0xFA0 && r.l & 1)) { var s = pptText(r, d); if (s && !/^Click to edit|^\*$/.test(s)) tho.push(s); o += 7 + r.l; }
    }
    if (!tho.length) tho = quetTho(d);
    return tho.length ? { text: tho.join('\n'), tin: 40, cach: 'dò thô bản ghi chữ (không chia được theo slide)', tho: true } : null;
  }
  var txt = slides.map(function (s, i) { return '=== Slide ' + (i + 1) + ' ===\n' + s.join('\n'); }).join('\n\n');
  var gc = notes.filter(function (n) { return n.t.length && !(n.t.length === 1 && /^\*?$/.test(n.t[0])); }).map(function (n) { return n.t.join('\n'); });
  if (gc.length) txt += '\n\n--- Ghi chú người trình bày ---\n' + gc.join('\n\n');
  var thieu = !w || w.cut || (ole.sot) || toanSo0(d, 2048);
  return { text: txt, soSlide: slides.length, tin: thieu || theoThuTu ? 55 : 85, cach: theoThuTu ? 'theo thứ tự trong file' : 'theo danh sách slide' };
}

/* ===== Ảnh nhúng ===== */
var PNGS = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
function anhTrong(d, them) {
  var p, i;
  // blip OfficeArt EMF/WMF (nén zlib)
  for (i = 0; i + 8 + 50 <= d.length; i++) {
    var t = U.u16(d, i + 2); if (t !== 0xF01A && t !== 0xF01B) continue;
    var inst = U.u16(d, i) >> 4, base = t === 0xF01A ? 0x3D4 : 0x216; if (inst !== base && inst !== base + 1) continue;
    var h = i + 8 + (inst === base ? 16 : 32), cb = U.u32(d, h), save = U.u32(d, h + 28), nen = d[h + 32], at = h + 34;
    if (!save || at + save > d.length || cb > 64e6) continue;
    var data = null; if (nen === 0xFE) data = d.subarray(at, at + save); else if (nen === 0) { var r = KP.inflateRaw(d, at + 2, cb); if (r.complete) data = r.out; }
    if (data) them(t === 0xF01A ? 'emf' : 'wmf', data);
    i = at + save - 1;
  }
  p = U.indexOf(d, PNGS, 0);
  while (p >= 0) {
    var q = p + 8, len = 0;
    while (q + 12 <= d.length) { var l = U.be32(d, q); if (q + 12 + l > d.length || U.crc32(d, q + 4, q + 8 + l) !== U.be32(d, q + 8 + l)) break; var ty = U.str(d, q + 4, 4); q += 12 + l; if (ty === 'IEND') { len = q - p; break; } }
    if (len) them('png', d.subarray(p, p + len));
    p = U.indexOf(d, PNGS, p + (len || 8));
  }
  p = U.indexOf(d, [0xFF, 0xD8, 0xFF], 0);
  while (p >= 0) { var j = KP.jpegScan(d, p, d.length), next = p + 3; if (j.eoi && j.scans) { them('jpg', d.subarray(p, j.end)); next = j.end; } p = U.indexOf(d, [0xFF, 0xD8, 0xFF], next); }
  p = U.indexOf(d, [0xD7, 0xCD, 0xC6, 0x9A], 0); // WMF có phần đầu "placeable"
  while (p >= 0) { if (p + 40 <= d.length && U.u16(d, p + 24) === 9) { var sz = 22 + U.u32(d, p + 28) * 2; if (sz > 40 && p + sz <= d.length) them('wmf', d.subarray(p, p + sz)); } p = U.indexOf(d, [0xD7, 0xCD, 0xC6, 0x9A], p + 4); }
}
function layAnh(b, ole, loai) {
  var seen = {}, out = [];
  function them(ext, x) { var k = x.length + ':' + U.crc32(x); if (x.length > 60 && !seen[k] && out.length < 500) { seen[k] = 1; out.push({ ext: ext, b: U.copy(x) }); } }
  var co = false;
  ole.names.forEach(function (n) {
    if (/SummaryInformation|CompObj|Table$/.test(n)) return;
    var s = ole.get(n); if (!s) return; co = true;
    if (loai === 'xls' && /^(Workbook|Book)$/.test(n)) { // ảnh bị chia qua MSODRAWINGGROUP + CONTINUE
      var parts = [], on = false; records(s.b).list.forEach(function (r) { if (r.id === 0xEB) on = true; else if (r.id !== 0x3C) on = false; if (on) parts.push(r.d); });
      if (parts.length) anhTrong(U.concat(parts), them);
    } else anhTrong(s.b, them);
  });
  if (!co) anhTrong(b, them);
  return out;
}

/* ===== Gộp kết quả ===== */
var LOAI = { doc: 'doc', dot: 'doc', wps: 'doc', xls: 'xls', xlt: 'xls', ppt: 'ppt', pps: 'ppt', pot: 'ppt' };
function loaiOffice(b, ctx, ole) {
  if (ctx.det.id === 'rvt' || ctx.det.mahoaOffice) return null;
  if (ole.names.indexOf('WordDocument') >= 0) return 'doc';
  if (ole.names.indexOf('Workbook') >= 0 || ole.names.indexOf('Book') >= 0) return 'xls';
  if (ole.names.indexOf('PowerPoint Document') >= 0) return 'ppt';
  return LOAI[ctx.ext] || null;
}
function trich(b, ctx) {
  if (ctx.officeCu !== undefined) return ctx.officeCu;
  var ole = moOle(b), loai = loaiOffice(b, ctx, ole), kq = null;
  if (loai) {
    var r = loai === 'doc' ? xuLyDoc(b, ole) : loai === 'xls' ? xuLyXls(b, ole) : xuLyPpt(b, ole);
    var texts = [];
    if (r && !r.matKhau) {
      if (r.text !== undefined) texts = r.text.split('\n');
      else { texts = r.sst.slice(); r.sheets.forEach(function (s) { Object.keys(s.o).forEach(function (k) { s.o[k].forEach(function (v) { if (v !== undefined) texts.push(String(v)); }); }); }); }
    }
    kq = { loai: loai, r: r, ma: doanMa(texts), anh: r && r.matKhau ? [] : layAnh(b, ole, loai) };
  }
  ctx.officeCu = kq; return kq;
}
var TENMA = { vni: 'VNI-Windows', tcvn3: 'TCVN3 (ABC)' };
function xuat(b, ctx, out) {
  var kq = trich(b, ctx); if (!kq) return;
  var stem = U.stem(ctx.name), r = kq.r, ma = kq.ma, acts = [], truoc = out.length;
  var cauTrucLoi = (ctx.findings || []).some(function (f) { return f.nivel === 'loi' && /^ole-/.test(f.ma); });
  function file(suf, bytes, mota, tin) { out.push({ name: stem + suf, bytes: bytes, mota: mota, tin: cauTrucLoi ? Math.min(tin, 75) : tin }); }
  function nghi(s) { var n = (s.match(/[^\t\n\r\x20-\u024F\u0300-\u036F\u1E00-\u1EFF\u2000-\u22FF\uF000-\uF0FF]/g) || []).length; return n > 0 && n < s.length * 0.05; }
  function conv(s) { return ma ? chuyenVanBan(s, ma) : s; }
  if (r && r.matKhau) acts.push('File có mật khẩu: không đọc được chữ (công cụ không bẻ khóa).');
  else if (r) {
    var ghi = ma ? ', đã chuyển từ ' + TENMA[ma] + ' sang Unicode' : '';
    if (nghi(r.text !== undefined ? r.text : r.sst.join('\n'))) { r.tin = Math.min(r.tin, 70); acts.push('Có ký tự lạ lẫn trong chữ: nhiều khả năng vài byte đã bị đổi, hãy đọc soát lại.'); }
    if (r.text !== undefined) {
      file('.chu.txt', U.utf8('\uFEFF' + conv(r.text)), 'Chữ trích từ file ' + kq.loai.toUpperCase() + ' (' + r.cach + ')' + ghi + '; không giữ định dạng', r.tin);
      if (ma) file('.chu-goc.txt', U.utf8('\uFEFF' + r.text), 'Bản thô chưa chuyển mã (để đối chiếu)', r.tin);
      acts.push('Trích chữ (' + r.cach + ')' + ghi + '.');
    } else {
      var names = {};
      r.sheets.forEach(function (s, i) {
        if (!s.n) return;
        var n = conv(s.ten).replace(/[\\\/:*?"<>|\x00-\x1F]+/g, '_') || 'Sheet' + (i + 1); while (names[n]) n += '_'; names[n] = 1;
        file('.' + n + '.csv', U.utf8(csv(s, conv)), 'Bảng tính "' + conv(s.ten) + '": ' + s.n + ' ô (giá trị, không có công thức/định dạng)' + ghi + (r.thieu ? '; CÓ THỂ THIẾU Ô' : ''), r.tin);
        if (ma) file('.' + n + '.goc.csv', U.utf8(csv(s, function (x) { return x; })), 'Bản thô chưa chuyển mã', r.tin);
      });
      if (out.length === truoc && r.sst.length) {
        file('.chu.txt', U.utf8('\uFEFF' + r.sst.map(conv).join('\n')), 'Chỉ còn chữ (mất vị trí ô)' + ghi, Math.min(r.tin, 40));
        if (ma) file('.chu-goc.txt', U.utf8('\uFEFF' + r.sst.join('\n')), 'Bản thô chưa chuyển mã', Math.min(r.tin, 40));
      }
      acts.push('Xuất ' + (out.length - truoc) + ' file CSV/chữ từ bảng tính' + ghi + (r.hong ? '; ' + r.hong + ' đoạn hỏng phải bỏ qua' : '') + '.');
    }
  } else acts.push('Không tìm được chữ nào đọc được.');
  kq.anh.forEach(function (a, i) { file('.hinh-' + (i + 1) + '.' + a.ext, a.b, 'Ảnh nhúng trong tài liệu', 60); });
  if (kq.anh.length) acts.push('Rút ' + kq.anh.length + ' ảnh nhúng.');
  if (out.length > truoc) { out.partial = true; acts.push('Không tạo lại file .' + kq.loai + ': chỉ cứu nội dung. Byte bị đổi lặt vặt bên trong chữ thì không phát hiện được, hãy đọc lại.'); }
  out.actions = (out.actions || []).concat(acts);
}

var ole = KP.formats.ole, a0 = ole.analyze, r0 = ole.repair;
ole.analyze = function (b, ctx) {
  a0(b, ctx);
  if (ctx.det.id !== 'ole' || ctx.det.mahoaOffice) return;
  var kq = trich(b, ctx);
  var r = kq && kq.r;
  if (r && !r.matKhau && (r.du < 0.95 || r.tho || r.thieu || (kq.loai === 'ppt' && r.tin < 80))) ctx.add('loi', 'office-noi-dung', 'Nội dung ' + kq.loai.toUpperCase() + ' bị thiếu hoặc hỏng cấu trúc', 'Chỉ cứu được phần còn đọc được (chữ, bảng, ảnh).');
  if (kq && kq.ma) ctx.add('canh-bao', 'bang-ma-cu', 'Chữ dùng bảng mã cũ ' + TENMA[kq.ma] + ': máy thiếu font cũ sẽ thấy sai dấu', 'Bản .txt/.csv xuất ra đã chuyển sang Unicode, kèm bản thô để đối chiếu. Nhận diện theo thống kê chữ (suy luận).');
};
ole.repair = function (b, ctx, out) {
  if (ctx.det.id === 'rvt') return r0(b, ctx, out);
  xuat(b, ctx, out);
  r0(b, ctx, out);
};
/* Header OLE mất hẳn (fixHead không vá được) nhưng thân còn dấu vết OLE/Office: vẫn coi là Office cũ để quét.
   Đòi entropy thấp để không che dấu hiệu mã hóa tống tiền. (KP.repair bị 90-core định nghĩa sau nên móc ở bước nhận diện.) */
var detect0 = KP.detect;
var GOC = [0x52, 0, 0x6F, 0, 0x6F, 0, 0x74, 0, 0x20, 0, 0x45, 0, 0x6E, 0, 0x74, 0, 0x72, 0, 0x79, 0];
function conDauVet(b) {
  return U.indexOf(b, GOC, 512) >= 0 || doDau(b, function (o) { var x = U.u16(b, o), y = U.u16(b, o + 2); return (x === 0xA5EC && y >= 0x60 && y < 0x140) || (x === 0x809 && y === 16 && U.u16(b, o + 4) === 0x600) || (x === 0x000F && y === 0x3E8); }) >= 0;
}
KP.detect = function (b, name) {
  var d = detect0(b, name);
  if (d.id !== 'unknown' || !LOAI[U.extOf(name)] || b.length < 1024 || U.u16(b, 28) === 0xFFFE) return d;
  if (U.indexOf(b, [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 0, 1 << 17) >= 0 || U.entropy(b) > 7.5 || !conDauVet(b)) return d;
  return { id: 'ole', nhan: KP.types.ole.nhan, nhom: 'ole', chiTiet: 'phần đầu OLE hỏng, đoán theo đuôi và nội dung', chacChan: false };
};
/* chữ VNI/TCVN3 lấy từ docx/xlsx/pptx/pdf: thêm bản đã chuyển sang Unicode, giữ nguyên bản thô */
KP.themUnicode = function (out, text, stem, tin) {
  var ma = doanMa(text.split('\n'));
  if (ma) out.push({ name: stem + '.van-ban-unicode.txt', bytes: U.utf8('\uFEFF' + chuyenVanBan(text, ma)), mota: 'Chữ đã chuyển từ ' + TENMA[ma] + ' sang Unicode (nhận diện theo thống kê, hãy đối chiếu bản thô)', tin: tin });
};
/* dùng cho kiểm thử/dòng lệnh: trích cả khi file đang lành */
KP.officeCu = { trich: function (b, name) { var out = [], ctx = { name: name, ext: U.extOf(name), det: KP.detect(b, name), meta: {} }; xuat(U.u8(b), ctx, out); return out; }, docXls: docXls, csv: csv, doanMa: doanMa, chuyen: chuyen, chuyenVanBan: chuyenVanBan, VNI: VNI, TCVN: TCVN, moOle: moOle };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

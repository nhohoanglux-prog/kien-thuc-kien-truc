(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* CỨU HÌNH HỌC từ DWG hỏng → DXF MỚI (AC1021, UTF-8). Chỉ ĐỌC đầu vào. Không ghi lại DWG.
   Đời làm được: AC1015 (R2000), AC1018 (R2004), AC1024, AC1027, AC1032. KHÔNG làm AC1021 (R2007) và R14 trở xuống.
   Cấu trúc theo tài liệu công khai "OpenDesign Specification for .dwg files"
   (https://opendesign.com/files/guestdownloads/OpenDesign_Specification_for_.dwg_files.pdf), tự viết, không chép mã GPL;
   đã đối chiếu với file mẫu thật (kiem-thu/kiem-dwg-sau.js).
   Luật chống bịa: một đối tượng chỉ được nhận khi (1) CRC đúng VÀ (2) giải các trường xong dừng ĐÚNG ranh giới
   dữ liệu / luồng chữ của đối tượng. Sai một trong hai thì bỏ, không đoán. */

var TEN = { 1: 'TEXT', 7: 'INSERT', 17: 'ARC', 18: 'CIRCLE', 19: 'LINE', 44: 'MTEXT', 77: 'LWPOLYLINE', 49: 'BLOCK_HEADER', 51: 'LAYER' };
var KHAC = { 3: 'ATTDEF', 8: 'MINSERT', 28: '3DFACE', 29: 'PFACE', 30: 'MESH', 32: 'TRACE', 34: 'VIEWPORT', 37: 'REGION', 38: '3DSOLID', 39: 'BODY', 40: 'RAY', 41: 'XLINE', 45: 'LEADER', 46: 'TOLERANCE', 47: 'MLINE' };
TEN[2] = 'ATTRIB'; TEN[10] = TEN[11] = 'VERTEX'; TEN[15] = TEN[16] = 'POLYLINE'; TEN[27] = 'POINT'; TEN[31] = 'SOLID'; TEN[35] = 'ELLIPSE'; TEN[36] = 'SPLINE'; TEN[78] = 'HATCH';
[20, 21, 22, 23, 24, 25, 26].forEach(function (t) { TEN[t] = 'DIMENSION'; });
var VER = { AC1015: 2000, AC1018: 2004, AC1024: 2010, AC1027: 2013, AC1032: 2018 };

var CRCT = null;
function crc16(b, from, to) {
  if (!CRCT) { CRCT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; CRCT.push(c); } }
  var cc = 0xC0C1; for (var i = from; i < to; i++) cc = (cc >>> 8) ^ CRCT[(cc ^ b[i]) & 255];
  return cc;
}

/* ---- đọc bit ---- */
var F64 = new DataView(new ArrayBuffer(8));
function Bits(d, pos) { this.d = d; this.p = pos || 0; this.end = d.length * 8; }
var P = Bits.prototype;
P.B = function () { if (this.p >= this.end) throw new Error('het'); var v = (this.d[this.p >> 3] >> (7 - (this.p & 7))) & 1; this.p++; return v; };
P.BB = function () { var a = this.B(); return (a << 1) | this.B(); };
P.RC = function () { if (this.p + 8 > this.end) throw new Error('het'); var i = this.p >> 3, s = this.p & 7; this.p += 8; return s ? ((this.d[i] << s) | (this.d[i + 1] >> (8 - s))) & 255 : this.d[i]; };
P.RS = function () { var a = this.RC(); return a | (this.RC() << 8); };
P.RL = function () { var a = this.RS(); return (a | (this.RS() << 16)) >>> 0; };
P.RD = function () { for (var i = 0; i < 8; i++) F64.setUint8(i, this.RC()); return F64.getFloat64(0, true); };
P.BS = function () { var c = this.BB(); return c === 0 ? this.RS() : c === 1 ? this.RC() : c === 2 ? 0 : 256; };
P.BL = function () { var c = this.BB(); if (c === 0) return this.RL(); if (c === 1) return this.RC(); if (c === 2) return 0; throw new Error('BL'); };
P.BD = function () { var c = this.BB(); if (c === 0) return this.RD(); if (c === 1) return 1; if (c === 2) return 0; throw new Error('BD'); };
P.DD = function (def) {
  var c = this.BB(), i; if (c === 0) return def; if (c === 3) return this.RD();
  F64.setFloat64(0, def, true);
  if (c === 2) { F64.setUint8(4, this.RC()); F64.setUint8(5, this.RC()); }
  for (i = 0; i < 4; i++) F64.setUint8(i, this.RC());
  return F64.getFloat64(0, true);
};
P.d3 = function () { var x = this.BD(), y = this.BD(); return [x, y, this.BD()]; };
P.r2 = function () { var x = this.RD(); return [x, this.RD()]; };
P.BT = function (v) { return this.B() ? 0 : this.BD(); };
P.BE = function () { return this.B() ? [0, 0, 1] : this.d3(); };
P.H = function () { var c = this.RC(), n = c & 15, v = 0; if (n > 6) throw new Error('H'); for (var i = 0; i < n; i++) v = v * 256 + this.RC(); return { code: c >> 4, v: v }; };
P.skip = function (n) { if (n < 0 || this.p + n > this.end) throw new Error('het'); this.p += n; };
function refOf(h, self) { var c = h.code; return c === 6 ? self + 1 : c === 8 ? self - 1 : c === 10 ? self + h.v : c === 12 ? self - h.v : h.v; }

/* ---- bảng mã chữ đời R2000/R2004 ---- */
var CP = { 28: 'windows-1250', 29: 'windows-1251', 30: 'windows-1252', 31: 'windows-1253', 32: 'windows-1254', 33: 'windows-1255', 34: 'windows-1256', 35: 'windows-1257', 36: 'windows-874' };
function decode8(a, cp) {
  for (var i = 0; i < a.length && a[i] < 128; i++);
  if (i === a.length) return U.latin1(a);
  try { return new TextDecoder(CP[cp] || 'windows-1252').decode(a); } catch (e) { return U.latin1(a); }
}

/* ---- giải một đối tượng (d = bytes dữ liệu của đối tượng) ----
   v: 2000/2004/2010/2013/2018; hbits: số bit luồng handle (R2010+). Ném lỗi nếu không khớp. */
function readObject(d, v, hbits, cp, only) {
  var r = new Bits(d), o = {};
  if (v >= 2010) { var oc = r.BB(); o.type = oc === 0 ? r.RC() : oc === 1 ? r.RC() + 0x1F0 : r.RS(); } else o.type = r.BS();
  if (only && !TEN[o.type]) return null;
  var bitsize = v >= 2010 ? d.length * 8 - hbits : r.RL();
  if (bitsize > d.length * 8 || bitsize < r.p) throw new Error('bitsize');
  var h = r.H(); if (h.code !== 0 || !h.v) throw new Error('handle'); o.h = h.v;
  if (!TEN[o.type]) return o;
  var isEnt = o.type !== 49 && o.type !== 51;
  for (var es = r.BS(), g = 0; es; es = r.BS()) { if (g++ > 200) throw new Error('eed'); r.H(); r.skip(es * 8); }
  var mode = 0, nre = 0, xmiss = 0, nolinks = 1, cflag = 0, vs = 0;
  if (isEnt) {
    if (r.B()) {
      var gs; if (v >= 2010) { var nb = (r.BB() << 1) | r.B(); gs = 0; for (var k = 0; k < nb; k++) gs += r.RC() * Math.pow(256, k); } else gs = r.RL();
      r.skip(gs * 8);
    }
    mode = r.BB(); nre = r.BL();
    if (v >= 2004) xmiss = r.B();
    if (v >= 2013) r.B();
    if (v < 2004) nolinks = r.B();
    var col = r.BS();
    if (v >= 2004) {
      cflag = col & 0xFF00; o.color = col & 0x1FF;
      if (cflag & 0x8000) { var rgb = r.RL === undefined ? 0 : r.BL(); if ((rgb >>> 24) === 0xC2) o.rgb = rgb & 0xFFFFFF; }
      if (cflag & 0x2000) r.BL();
    } else o.color = col;
    o.ltscale = r.BD();
    var lt = r.BB(), ps = r.BB(), mat = 0;
    if (v >= 2010) { mat = r.BB(); r.RC(); vs = r.B() + r.B() + r.B(); }
    o.invisible = r.BS() & 1; r.RC();
  } else {
    nre = r.BL();
    if (v >= 2004) xmiss = r.B();
    if (v >= 2013) r.B();
  }
  if (nre > 5000) throw new Error('reactors');
  // luồng chữ riêng (R2007+)
  var dataEnd = bitsize, str = null, strEnd = 0;
  if (v >= 2007) {
    var s = new Bits(d, bitsize - 1); dataEnd = bitsize - 1;
    if (s.B()) {
      var p = bitsize - 17; s.p = p; var len = s.RS();
      if (len & 0x8000) { p -= 16; s.p = p; len = (len & 0x7FFF) | (s.RS() << 15); }
      if (p - len < r.p) throw new Error('chuoi');
      str = new Bits(d, p - len); strEnd = p; dataEnd = p - len;
    }
  }
  function TV() {
    if (v >= 2007) {
      if (!str) return '';
      var n = str.BS(), t = ''; if (str.p + n * 16 > strEnd) throw new Error('chuoi');
      for (var i = 0; i < n; i++) { var c = str.RS(); if (c) t += String.fromCharCode(c); }
      return t;
    }
    var m = r.BS(); if (r.p + m * 8 > bitsize) throw new Error('chuoi');
    var a = new Uint8Array(m), z = m; for (var j = 0; j < m; j++) a[j] = r.RC();
    while (z && !a[z - 1]) z--;
    return decode8(a.subarray(0, z), cp);
  }
  function CMC() {
    var idx = r.BS(); if (v < 2004) return { color: idx };
    var rgb = r.BL(), fl = r.RC(); if (fl & 1) TV(); if (fl & 2) TV();
    var mt = rgb >>> 24;
    return mt === 0xC2 ? { color: 7, rgb: rgb & 0xFFFFFF } : mt === 0xC0 ? { color: 7 } : { color: rgb & 0xFF };
  }
  var t = o.type, f, i, n;
  function dem() { var k = r.BL(); if (k > d.length * 8) throw new Error('dem'); return k; } // số phần tử không thể quá số bit
  function arr(k, fn) { var a = []; while (k-- > 0) a.push(fn()); return a; }
  function P2() { return r.r2(); }
  function D() { return r.BD(); }
  function P3() { return r.d3(); }
  if (t === 19) {
    var zz = r.B(), x1 = r.RD(), x2 = r.DD(x1), y1 = r.RD(), y2 = r.DD(y1), z1 = 0, z2 = 0;
    if (!zz) { z1 = r.RD(); z2 = r.DD(z1); }
    o.a = [x1, y1, z1]; o.b = [x2, y2, z2]; o.th = r.BT(); o.ex = r.BE();
  } else if (t === 18 || t === 17) {
    o.c = r.d3(); o.r = r.BD(); o.th = r.BT(); o.ex = r.BE();
    if (t === 17) { o.a0 = r.BD(); o.a1 = r.BD(); }
    if (!(o.r > 0)) throw new Error('r');
  } else if (t === 1 || t === 2) {
    f = r.RC(); o.z = f & 1 ? 0 : r.RD(); o.ins = r.r2();
    if (!(f & 2)) o.al = [r.DD(o.ins[0]), r.DD(o.ins[1])];
    o.ex = r.BE(); o.th = r.BT();
    if (!(f & 4)) o.obl = r.RD();
    o.rot = f & 8 ? 0 : r.RD(); o.hgt = r.RD(); o.wf = f & 16 ? 1 : r.RD();
    o.text = TV();
    o.gen = f & 32 ? 0 : r.BS(); o.ha = f & 64 ? 0 : r.BS(); o.va = f & 128 ? 0 : r.BS();
    if (t === 2) {
      o.aver = v >= 2010 ? r.RC() : 0;
      if (v >= 2018 && r.RC() !== 1) throw new Error('attrib nhieu dong'); // chưa có mẫu: không đoán
      o.tag = TV(); o.flen = r.BS(); o.aflag = r.RC(); o.lock = v >= 2007 ? r.B() : 0;
    }
  } else if (t === 27) {
    o.c = r.d3(); o.th = r.BT(); o.ex = r.BE(); o.ang = r.BD();
  } else if (t === 31) {
    o.th = r.BT(); o.z = r.BD(); o.pts = arr(4, P2); o.ex = r.BE();
  } else if (t === 35) {
    o.c = r.d3(); o.maj = r.d3(); o.ex = r.d3(); o.ratio = r.BD(); o.a0 = r.BD(); o.a1 = r.BD();
    if (!(o.ratio > 0 && o.ratio <= 1 + 1e-9)) throw new Error('ratio');
  } else if (t === 36) {
    var sc = r.BL();
    if (v >= 2013) { var f1 = r.BL(), kp = r.BL(); if (f1 & 1) sc = 2; if (kp === 15) sc = 1; }
    o.deg = r.BL(); o.flag = 0; o.knots = []; o.ctrl = []; o.wts = []; o.fit = [];
    if (sc === 2) { o.ftol = r.BD(); o.t0 = r.d3(); o.t1 = r.d3(); o.fit = arr(dem(), P3); if (!o.fit.length) throw new Error('fit'); }
    else if (sc === 1) {
      var rat = r.B(); o.flag = (r.B() ? 1 : 0) | 0; o.flag |= (r.B() ? 2 : 0) | (rat ? 4 : 0);
      o.ktol = r.BD(); o.ctol = r.BD(); var nk = dem(), nc = dem(), wt = r.B();
      o.knots = arr(nk, D);
      for (i = 0; i < nc; i++) { o.ctrl.push(r.d3()); if (wt) o.wts.push(r.BD()); }
      if (!nc || nk !== nc + o.deg + 1) throw new Error('nut');
    } else throw new Error('spline');
    if (!(o.deg >= 1 && o.deg <= 25)) throw new Error('bac');
  } else if (t === 15) {
    o.flag = r.BS(); o.curve = r.BS(); o.w0 = r.BD(); o.w1 = r.BD(); o.th = r.BT(); o.z = r.BD(); o.ex = r.BE();
    if (v >= 2004) o.nv = dem();
  } else if (t === 16) {
    var c1 = r.RC(), c2 = r.RC(); o.curve = c1 & 1 ? 5 : c1 & 2 ? 6 : 0; o.flag = 8 | (c2 & 1) | (c1 & 3 ? 4 : 0);
    if (v >= 2004) o.nv = dem();
  } else if (t === 10) {
    o.flag = r.RC(); o.c = r.d3(); o.w0 = r.BD(); if (o.w0 < 0) { o.w0 = -o.w0; o.w1 = o.w0; } else o.w1 = r.BD();
    o.bul = r.BD(); if (v >= 2010) r.BL(); o.tan = r.BD();
  } else if (t === 11) {
    o.flag = r.RC(); o.c = r.d3();
  } else if (t >= 20 && t <= 26) {
    if (v >= 2010) r.RC();
    o.ex = r.d3(); var mid = r.r2(); o.z = r.BD(); o.mid = [mid[0], mid[1], o.z];
    o.fl = r.RC(); o.text = TV(); o.trot = r.BD(); o.hdir = r.BD(); r.d3(); r.BD();
    o.att = r.BS(); o.lss = r.BS(); o.lsf = r.BD(); o.meas = r.BD();
    if (v >= 2007) { r.B(); r.B(); r.B(); }
    var c12 = r.r2(); o.p12 = [c12[0], c12[1], o.z];
    if (t === 20) { o.p10 = r.d3(); o.p13 = r.d3(); o.p14 = r.d3(); o.fl2 = r.RC(); }
    else if (t === 21 || t === 22) { o.p13 = r.d3(); o.p14 = r.d3(); o.p10 = r.d3(); o.obl = r.BD(); if (t === 21) o.drot = r.BD(); }
    else if (t === 23) { o.p10 = r.d3(); o.p13 = r.d3(); o.p14 = r.d3(); o.p15 = r.d3(); }
    else if (t === 24) { var p16 = r.r2(); o.p16 = [p16[0], p16[1], o.z]; o.p13 = r.d3(); o.p14 = r.d3(); o.p15 = r.d3(); o.p10 = r.d3(); }
    else if (t === 25) { o.p10 = r.d3(); o.p15 = r.d3(); o.llen = r.BD(); }
    else { o.p15 = r.d3(); o.p10 = r.d3(); o.llen = r.BD(); }
  } else if (t === 78) {
    if (v >= 2004) {
      o.grad = r.BL(); r.BL(); r.BD(); r.BD(); r.BL(); r.BD(); n = dem();
      for (i = 0; i < n; i++) { r.BD(); r.BS(); r.BL(); r.RC(); }
      TV();
    }
    o.z = r.BD(); o.ex = r.d3(); o.name = TV(); o.solid = r.B(); o.assoc = r.B();
    var np = dem(), derived = 0, nref = 0;
    if (np > 10000) throw new Error('bien');
    o.paths = arr(np, function () {
      var p = { flag: r.BL() };
      if (p.flag & 4) derived = 1;
      if (!(p.flag & 2)) p.edges = arr(dem(), function () {
        var e = { k: r.RC() };
        if (e.k === 1) { e.a = r.r2(); e.b = r.r2(); }
        else if (e.k === 2) { e.c = r.r2(); e.r = r.BD(); e.a0 = r.BD(); e.a1 = r.BD(); e.ccw = r.B(); }
        else if (e.k === 3) { e.c = r.r2(); e.maj = r.r2(); e.r = r.BD(); e.a0 = r.BD(); e.a1 = r.BD(); e.ccw = r.B(); }
        else if (e.k === 4) {
          e.deg = r.BL(); e.rat = r.B(); e.per = r.B(); var nk = dem(), nc = dem();
          e.knots = arr(nk, D); e.ctrl = arr(nc, function () { var q = r.r2(); if (e.rat) q.push(r.BD()); return q; });
          if (v >= 2010) { var nf = dem(); if (nf) { arr(nf, P2); r.r2(); r.r2(); } }
        } else throw new Error('canh');
        return e;
      });
      else {
        p.bulge = r.B(); p.closed = r.B();
        p.pts = arr(dem(), function () { var q = r.r2(); if (p.bulge) q.push(r.BD()); return q; });
      }
      nref += dem();
      return p;
    });
    o.style = r.BS(); o.ptype = r.BS();
    if (!o.solid) {
      o.ang = r.BD(); o.scale = r.BD(); o.dbl = r.B();
      o.lines = arr(r.BS(), function () { var a = r.BD(), bx = r.BD(), by = r.BD(), ox = r.BD(), oy = r.BD(); return { a: a, base: [bx, by], off: [ox, oy], dash: arr(r.BS(), D) }; });
    }
    if (derived) r.BD();
    o.seeds = arr(dem(), P2);
  } else if (t === 44) {
    o.ins = r.d3(); o.ex = r.d3(); o.xd = r.d3(); o.w = r.BD(); if (v >= 2007) r.BD();
    o.hgt = r.BD(); o.att = r.BS(); r.BS(); r.BD(); r.BD(); o.text = TV(); r.BS(); r.BD(); r.B();
    if (v >= 2004) {
      var bg = r.BL();
      if (bg & (v >= 2018 ? 0x11 : 1)) { r.BD(); CMC(); r.BL(); }
    }
    if (v >= 2018 && r.B()) { // không chú thích (not annotative): khối dữ liệu thêm của R2018
      r.BS(); r.B(); r.BL(); r.d3(); r.d3(); r.BD(); r.BD(); r.BD(); r.BD();
      var ct = r.BS();
      if (ct) { n = r.BL(); r.BD(); r.BD(); var auto = r.B(); r.B(); if (!auto && ct === 2) { if (n > 1000) throw new Error('cot'); for (i = 0; i < n; i++) r.BD(); } }
    }
  } else if (t === 77) {
    f = r.BS(); o.closed = !!(f & 512); o.plgen = !!(f & 256);
    o.cw = f & 4 ? r.BD() : 0; o.z = f & 8 ? r.BD() : 0; o.th = f & 2 ? r.BD() : 0; o.ex = f & 1 ? r.d3() : [0, 0, 1];
    n = r.BL(); var nbu = f & 16 ? r.BL() : 0, nid = (v >= 2010 && f & 1024) ? r.BL() : 0, nw = f & 32 ? r.BL() : 0;
    if (n < 1 || n > d.length * 4 || nbu > n || nid > n || nw > n) throw new Error('dinh');
    o.pts = [r.r2()];
    for (i = 1; i < n; i++) { var q = o.pts[i - 1]; o.pts.push([r.DD(q[0]), r.DD(q[1])]); }
    o.bul = []; for (i = 0; i < nbu; i++) o.bul.push(r.BD());
    for (i = 0; i < nid; i++) r.BL();
    o.wid = []; for (i = 0; i < nw; i++) { var w0 = r.BD(); o.wid.push([w0, r.BD()]); }
  } else if (t === 7) {
    o.ins = r.d3();
    var sf = r.BB(), sx = 1, sy = 1, sz = 1;
    if (sf === 0) { sx = r.RD(); sy = r.DD(sx); sz = r.DD(sx); } else if (sf === 1) { sy = r.DD(1); sz = r.DD(1); } else if (sf === 2) { sx = sy = sz = r.RD(); }
    o.s = [sx, sy, sz]; o.rot = r.BD(); o.ex = r.d3(); o.attr = r.B();
    if (v >= 2004 && o.attr) o.nown = r.BL();
  } else if (t === 51 || t === 49) {
    o.name = TV();
    if (v >= 2007) r.BS(); else { r.B(); r.BS(); r.B(); }
    if (t === 51) { f = r.BS(); o.frozen = f & 1; o.off = f & 2; o.locked = f & 8; var cm = CMC(); o.color = cm.color; o.rgb = cm.rgb; }
    else {
      var anon = r.B(); r.B(); var xr = r.B(), ov = r.B(); r.B();
      if (v >= 2004 && !xr && !ov) r.BL();
      o.base = r.d3(); o.xref = !!(xr || ov); o.anon = !!anon; TV();
      for (i = 0; r.RC(); i++) if (i > 100000) throw new Error('ins');
      TV(); n = r.BL(); if (n > d.length) throw new Error('pv'); r.skip(n * 8);
      if (v >= 2007) { r.BS(); r.B(); r.RC(); }
    }
    if (!o.name) throw new Error('ten');
  }
  // ---- kiểm ranh giới: chống bịa ----
  if (r.p !== dataEnd) throw new Error('lech ' + (r.p - dataEnd));
  if (str && str.p !== strEnd) throw new Error('lech chuoi');
  if (!finite(o)) throw new Error('so');
  // ---- luồng handle ----
  if (isEnt) {
    var hs = new Bits(d, bitsize), self = o.h;
    if (mode === 0) o.owner = refOf(hs.H(), self);
    o.mode = mode;
    for (i = 0; i < nre; i++) hs.H();
    if (!xmiss) hs.H();
    if (v < 2004 && !nolinks) { o.prev = refOf(hs.H(), self); o.next = refOf(hs.H(), self); }
    else if (v < 2004) { o.prev = self - 1; o.next = self + 1; }
    if (cflag & 0x4000) hs.H();
    o.layer = refOf(hs.H(), self);
    if (lt === 3) hs.H();
    if (v >= 2010 && mat === 3) hs.H();
    if (ps === 3) hs.H();
    for (i = 0; i < vs; i++) hs.H(); // R2010+: handle visual style chỉ có khi cờ bật
    if (t === 7) o.block = refOf(hs.H(), self);
    else if (t >= 20 && t <= 26) { hs.H(); o.block = refOf(hs.H(), self); }
    else if (t === 15 || t === 16) { // danh sách đỉnh: để ghép đúng thứ tự và biết có thiếu đỉnh không
      if (v >= 2004) { o.kids = []; for (i = 0; i < o.nv; i++) o.kids.push(refOf(hs.H(), self)); }
      else { o.first = refOf(hs.H(), self); o.last = refOf(hs.H(), self); }
    }
  }
  return o;
}
function finite(x) {
  if (typeof x === 'number') return x === x && Math.abs(x) < 1e30;
  if (x && typeof x === 'object') for (var k in x) if (!finite(x[k])) return false;
  return true;
}

/* đối tượng tại vị trí `at` của bộ đệm: kiểm CRC rồi trả {d, hbits, end} hoặc null */
function frame(b, at, v) {
  var p = at, size = 0, sh = 0, w;
  do { if (p + 2 > b.length || sh > 15) return null; w = b[p] | (b[p + 1] << 8); p += 2; size += (w & 0x7FFF) * Math.pow(2, sh); sh += 15; } while (w & 0x8000);
  if (size < 4 || size > 4e6) return null;
  var hbits = 0, k = 0, c;
  if (v >= 2010) { do { if (p >= b.length || k > 28) return null; c = b[p++]; hbits += (c & 0x7F) * Math.pow(2, k); k += 7; } while (c & 0x80); if (hbits > size * 8) return null; }
  if (p + size + 2 > b.length) return null;
  return { d: b.subarray(p, p + size), hbits: hbits, at: at, crcAt: p + size, end: p + size + 2 };
}
function crcOk(b, f) { return crc16(b, f.at, f.crcAt) === (b[f.crcAt] | (b[f.crcAt + 1] << 8)); }

/* ---- bảng handle (object map) ---- */
function readMap(m) {
  var p = 0, list = [], bad = 0, done = false;
  function mc(signed, lim) {
    var v = 0, sh = 0, c, neg = false;
    do { if (p >= lim || sh > 42) throw new Error('mc'); c = m[p++]; if (signed && !(c & 0x80)) { neg = !!(c & 0x40); v += (c & 0x3F) * Math.pow(2, sh); } else v += (c & 0x7F) * Math.pow(2, sh); sh += 7; } while (c & 0x80);
    return neg ? -v : v;
  }
  while (p + 2 <= m.length) {
    var s = p, sz = (m[p] << 8) | m[p + 1];
    if (sz < 2 || sz > 2040 || s + sz + 2 > m.length) break;
    if (crc16(m, s, s + sz) !== ((m[s + sz] << 8) | m[s + sz + 1])) { bad++; p = s + sz + 2; continue; }
    if (sz === 2) { done = true; break; }
    p = s + 2; var h = 0, o = 0;
    try { while (p < s + sz) { h += mc(false, s + sz); o += mc(true, s + sz); list.push([h, o]); } } catch (e) { bad++; }
    p = s + sz + 2;
  }
  return { list: list, bad: bad, done: done && !bad };
}

/* quét tuần tự một bộ đệm tìm đối tượng hợp lệ (CRC + đúng ranh giới) */
function scanObjects(b, v, cp, emit) {
  var n = 0;
  for (var i = 0; i + 8 < b.length; i++) {
    var f = frame(b, i, v); if (!f) continue;
    var o;
    try {
      // lọc rẻ trước khi tính CRC
      var r = new Bits(f.d), t; if (v >= 2010) { var oc = r.BB(); if (oc > 1) continue; t = oc === 0 ? r.RC() : -1; } else t = r.BS();
      if (!TEN[t]) continue;
      if (!crcOk(b, f)) continue;
      o = readObject(f.d, v, f.hbits, cp, true);
    } catch (e) { continue; }
    if (o) { emit(o); n++; i = f.end - 1; }
  }
  return n;
}

/* ---- R2004+: trang dữ liệu ---- */
function lz77(src, outMax) {
  var out = new Uint8Array(outMax), n = 0, p = 0;
  function rb() { if (p >= src.length) throw 0; return src[p++]; }
  function long(base) { var t = 0, c = rb(); if (!c) { t = base; while (!(c = rb())) t += 255; } return t + c; }
  function lits(k) { while (k--) { if (n >= outMax) throw 0; out[n++] = rb(); } }
  // đọc độ dài đoạn nguyên văn; trả opcode kế tiếp
  function litRun() { var c = rb(), t = 0; if (c & 0xF0) return c; if (!c) { t = 15; while (!(c = rb())) t += 255; } lits(t + c + 3); return rb(); }
  var ok = false;
  try {
    var op = litRun();
    for (;;) {
      var cnt, off, lit, a, c2;
      if (op >= 0x40) { cnt = ((op & 0xF0) >> 4) - 1; c2 = rb(); off = (c2 << 2) | ((op & 0x0C) >> 2); lit = op & 3; }
      else if (op >= 0x10) {
        if (op === 0x11) { ok = true; break; }
        if (op > 0x20) cnt = op - 0x1E; else if (op === 0x20) cnt = long(255) + 0x21; else if (op === 0x10) cnt = long(255) + 9; else cnt = (op & 0x0F) + 2;
        a = rb(); off = (a >> 2) | (rb() << 6); lit = a & 3; if (op < 0x20) off += 0x3FFF;
      } else break;
      var from = n - off - 1; if (from < 0 || n + cnt > outMax) break;
      while (cnt--) out[n++] = out[from++];
      if (lit) { lits(lit); op = rb(); } else op = litRun();
    }
  } catch (e) { /* cụt: giữ phần đã giải */ }
  return { b: out.subarray(0, n), ok: ok };
}
var TAG = 0x4163043B, K = 0x4164536B;
/* quét mọi trang dữ liệu; chịu được việc mất/thừa vài KB ở đầu (mặt nạ suy từ chính trang) */
function dataPages(b) {
  var res = [], magic = (TAG ^ K) >>> 0;
  for (var p = 0; p + 32 <= b.length; p++) {
    var off = (U.u32(b, p) ^ magic) >>> 0;
    if ((off & 31) || off < 0x100 || Math.abs(off - p) > 0x10000) continue;
    var m = (K ^ off) >>> 0, h = []; for (var i = 0; i < 8; i++) h.push((U.u32(b, p + 4 * i) ^ m) >>> 0);
    var sec = h[1], csize = h[2], psize = h[3], start = h[4];
    if (!csize || csize > 0x100000 || psize > 0x100000 || start > 0x40000000) continue;
    res.push({ at: p, off: off, sec: sec, csize: csize, psize: psize, start: start, cut: p + 32 + csize > b.length });
  }
  return res;
}
function sysPage(b, at, type) {
  if (at + 20 > b.length || U.u32(b, at) !== type) return null;
  var dn = U.u32(b, at + 4), cn = U.u32(b, at + 8);
  if (dn > 0x1000000 || at + 20 + cn > b.length) return null;
  var r = lz77(b.subarray(at + 20, at + 20 + cn), dn + 64);
  return r.b.length >= dn ? r.b.subarray(0, dn) : null;
}
/* section map chính quy → { tên: {size, pages:[{at,start}], packed} } */
function sectionMap(b) {
  var h = KP.dwgDecryptHdr(b); if (!h) return null;
  var mapAt = U.u32(h, 0x54) + U.u32(h, 0x58) * 4294967296 + 0x100, mapId = U.u32(h, 0x5C);
  var pm = sysPage(b, mapAt, 0x41630E3B); if (!pm) return null;
  var addr = {}, a = 0x100;
  for (var p = 0; p + 8 <= pm.length; p += 8) { var num = U.u32(pm, p) | 0, sz = U.u32(pm, p + 4); if (num > 0) addr[num] = a; else p += 16; a += sz; }
  var sm = addr[mapId] !== undefined && sysPage(b, addr[mapId], 0x4163003B); if (!sm) return null;
  var out = {}, n = U.u32(sm, 0); p = 20;
  for (var i = 0; i < n && p + 96 <= sm.length; i++) {
    var size = U.u32(sm, p), pc = U.u32(sm, p + 8), max = U.u32(sm, p + 12), comp = U.u32(sm, p + 20), name = U.str(sm, p + 32, 64).replace(/\0[\s\S]*$/, ''), pages = [];
    p += 96;
    for (var k = 0; k < pc && p + 16 <= sm.length; k++, p += 16) pages.push({ at: addr[U.u32(sm, p)], size: U.u32(sm, p + 4), start: U.u32(sm, p + 8) });
    out[name] = { size: size, max: max, comp: comp, pages: pages };
  }
  return out;
}
function pageData(b, pg, st) {
  var raw = b.subarray(pg.at + 32, Math.min(b.length, pg.at + 32 + pg.csize));
  var r = lz77(raw, Math.max(pg.psize, 0x7400));
  if (!r.ok) st.trangHong++;
  return r.b;
}
/* ghép các trang của một section theo vị trí bắt đầu; chỗ thiếu để 0 */
function join(parts, size) {
  var n = size || 0; parts.forEach(function (x) { n = Math.max(n, x.start + x.d.length); });
  if (n > 0x20000000) return null;
  var out = new Uint8Array(n); parts.forEach(function (x) { if (x.start < n) out.set(x.d.subarray(0, n - x.start), x.start); });
  return size ? out.subarray(0, size) : out;
}
function namedSection(b, sm, name, st) {
  var s = sm && sm[name]; if (!s || !s.pages.length || s.size > 0x20000000) return null;
  var parts = [];
  s.pages.forEach(function (pg) {
    if (pg.at === undefined || pg.at + 32 > b.length) { st.trangHong++; return; }
    var m = (K ^ pg.at) >>> 0; if (((U.u32(b, pg.at) ^ m) >>> 0) !== TAG) { st.trangHong++; return; }
    var h = { at: pg.at, csize: (U.u32(b, pg.at + 8) ^ m) >>> 0, psize: (U.u32(b, pg.at + 12) ^ m) >>> 0 };
    parts.push({ start: pg.start, d: s.comp === 2 ? pageData(b, h, st) : b.subarray(pg.at + 32, pg.at + 32 + h.csize) });
  });
  return join(parts, s.size);
}

/* ---- thu thập ---- */
function Kho() { return { m: new Map(), trung: new Set() }; }
function them(kho, o) {
  if (kho.trung.has(o.h)) return;
  var old = kho.m.get(o.h);
  if (!old) kho.m.set(o.h, o);
  else if (JSON.stringify(old) !== JSON.stringify(o)) { kho.m.delete(o.h); kho.trung.add(o.h); } // hai bản khác nhau: không đoán bản nào đúng
}
/* đọc theo bảng handle; trả false nếu không có bảng */
function byMap(buf, map, v, cp, kho, st) {
  if (!map || !map.list.length) return false;
  map.list.forEach(function (e) {
    var f = e[1] >= 0 && e[1] < buf.length ? frame(buf, e[1], v) : null;
    if (!f || !crcOk(buf, f)) { st.saiCrc++; return; }
    try {
      var o = readObject(f.d, v, f.hbits, cp, false);
      if (o.h !== e[0]) { st.saiCrc++; return; }
      st.tong++;
      if (TEN[o.type]) them(kho, o); else if (KHAC[o.type]) st.khac[KHAC[o.type]] = (st.khac[KHAC[o.type]] || 0) + 1; else if (o.type >= 500) st.lop++;
    } catch (er) { st.khongGiai++; var t = typeOf(f.d, v); st.loiLoai[TEN[t] || t] = (st.loiLoai[TEN[t] || t] || 0) + 1; }
  });
  st.mapDu = map.done;
  return true;
}
function typeOf(d, v) { try { var r = new Bits(d); if (v >= 2010) { var c = r.BB(); return c === 0 ? r.RC() : c === 1 ? r.RC() + 0x1F0 : r.RS(); } return r.BS(); } catch (e) { return -1; } }
function moiSt() { return { saiCrc: 0, khongGiai: 0, tong: 0, trangHong: 0, khac: {}, lop: 0, loiLoai: {}, mapDu: false }; }

function r2000(b, cp) {
  var st = moiSt(), kho = Kho(), map = null;
  if (U.str(b, 0, 6) === 'AC1015' && b.length > 0x19) {
    var nr = U.u32(b, 0x15);
    if (nr <= 16) for (var i = 0; i < nr && 0x19 + i * 9 + 9 <= b.length; i++) {
      var o = 0x19 + i * 9; if (b[o] === 2) { var at = U.u32(b, o + 1), len = U.u32(b, o + 5); if (at < b.length) map = readMap(b.subarray(at, Math.min(b.length, at + len))); }
    }
  }
  var had = byMap(b, map, 2000, cp, kho, st);
  if (!had || !st.mapDu || st.saiCrc) { // thiếu bảng: quét thêm (có thể thấy cả đối tượng đã xóa)
    var k2 = Kho(); scanObjects(b, 2000, cp, function (x) { them(k2, x); });
    var them2 = 0; k2.m.forEach(function (x, h) { if (!kho.m.has(h) && !(map && st.mapDu)) { kho.m.set(h, x); them2++; } });
    if (them2) st.quet = them2;
  }
  return { kho: kho, st: st, v: 2000 };
}
function r2004(b, ver, cp) {
  var st = moiSt(), kho = Kho(), sm = null;
  try { sm = sectionMap(b); } catch (e) { sm = null; }
  var objs = sm && namedSection(b, sm, 'AcDb:AcDbObjects', st), hnd = sm && namedSection(b, sm, 'AcDb:Handles', st);
  var vers = ver ? [ver] : [2004, 2010, 2013, 2018];
  if (objs && hnd) {
    var map = readMap(hnd);
    if (map.list.length) {
      if (!ver) vers = vers.map(function (v) { var k = Kho(), s = moiSt(); byMap(objs, map, v, cp, k, s); return [k.m.size, v]; }).sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; });
      byMap(objs, map, vers[0], cp, kho, st);
      if (st.mapDu && !st.saiCrc) return { kho: kho, st: st, v: vers[0] };
    }
  }
  // quét: không cần header / section map
  var pages = dataPages(b), groups = new Map(), seen = 0;
  pages.forEach(function (pg) {
    var g = groups.get(pg.sec); if (!g) groups.set(pg.sec, g = []);
    var tmp = { trangHong: 0 }, d = pageData(b, pg, tmp); st.trangHong += tmp.trangHong;
    if (d.length) g.push({ start: pg.start, d: d });
  });
  var bufs = [];
  if (objs) bufs.push(objs);
  groups.forEach(function (g) {
    // cùng section cùng vị trí có thể có bản cũ: tách thành nhiều lớp, quét từng lớp
    while (g.length) { var layer = [], rest = [], used = new Set(); g.forEach(function (x) { if (used.has(x.start)) rest.push(x); else { used.add(x.start); layer.push(x); } }); var j = join(layer); if (j) bufs.push(j); g = rest; }
  });
  var best = null;
  vers.forEach(function (v) {
    var k = Kho(); bufs.forEach(function (x) { seen += scanObjects(x, v, cp, function (o) { them(k, o); }); });
    if (!best || k.m.size > best.k.m.size) best = { k: k, v: v };
  });
  var add = 0; best.k.m.forEach(function (x, h) { if (!kho.m.has(h) && !kho.trung.has(h)) { kho.m.set(h, x); add++; } });
  best.k.trung.forEach(function (h) { kho.trung.add(h); kho.m.delete(h); });
  if (add) st.quet = add;
  st.trang = pages.length;
  return { kho: kho, st: st, v: best.v };
}
function cuu(b) {
  var ver = U.str(b, 0, 6), cp = ver.slice(0, 2) === 'AC' && b.length > 0x15 ? U.u16(b, 0x13) : 30;
  if (ver === 'AC1015') return r2000(b, cp);
  if (VER[ver]) return r2004(b, VER[ver], cp);
  if (/^(AC|MC)\d/.test(ver)) return null; // đời không hỗ trợ
  var a = r2004(b, 0, 30);
  if (a.kho.m.size) return a;
  return r2000(b, 30);
}

/* ---- dựng mô hình và ghi DXF ---- */
function hex(n) { return n.toString(16).toUpperCase(); }
function model(res) {
  var layers = new Map(), blocks = new Map(), ents = [], rep = { dem: {}, boLoi: {}, lopMat: 0, thieuAtt: 0 };
  function bo(why) { rep.boLoi[why] = (rep.boLoi[why] || 0) + 1; }
  res.kho.m.forEach(function (o) { if (o.type === 51) layers.set(o.h, o); else if (o.type === 49) blocks.set(o.h, o); });
  var names = new Set(), lnames = new Set(['0']);
  function sach(s) { return s.replace(/[\x00-\x1F<>\/\\":;?*|,=`]/g, '_'); }
  layers.forEach(function (l) { l.ten = sach(l.name) || '_'; lnames.add(l.ten); });
  var sorted = Array.from(blocks.values()).sort(function (a, b) { return a.h - b.h; });
  sorted.forEach(function (bk) {
    var u = bk.name.toUpperCase();
    if (u === '*MODEL_SPACE') { bk.space = 2; return; }
    if (u === '*PAPER_SPACE') { bk.space = 1; return; }
    if (/^\*PAPER_SPACE/.test(u)) { bk.space = -1; return; }
    var nm = (bk.name.charAt(0) === '*' ? '*' : '') + sach(bk.name.replace(/^\*/, ''));
    if (nm.charAt(0) === '*' && (/^\*[A-Z]$/i.test(nm) || names.has(nm.toUpperCase()))) nm += hex(bk.h);
    while (names.has(nm.toUpperCase())) nm += '_' + hex(bk.h);
    names.add(nm.toUpperCase()); bk.ten = nm; bk.ents = [];
  });
  var all = Array.from(res.kho.m.values()).filter(function (o) { return o.type !== 49 && o.type !== 51; }).sort(function (a, b) { return a.h - b.h; });
  var list = all.filter(function (o) { return o.type !== 2 && o.type !== 10 && o.type !== 11; }); // đỉnh và ATTRIB đi theo đối tượng cha
  function layer(e) {
    var l = layers.get(e.layer);
    if (l) e.lay = l.ten; else { e.lay = 'MAT_LOP_' + hex(e.layer); lnames.add(e.lay); rep.lopMat++; }
  }
  /* đỉnh của polyline theo đúng danh sách trong file; thiếu một đỉnh là trả null (không nối tắt) */
  function dinh(e) {
    var want = e.type === 16 ? 11 : 10, out = [], seen = new Set(), h, k;
    function lay(x) { var q = res.kho.m.get(x); if (!q || q.type !== want || q.mode !== 0 || q.owner !== e.h || seen.has(x)) return null; seen.add(x); return q; }
    if (e.kids) { for (k = 0; k < e.kids.length; k++) { var q = lay(e.kids[k]); if (!q) return null; out.push(q); } }
    else for (h = e.first; ;) { var p = lay(h); if (!p) return null; out.push(p); if (h === e.last) break; h = p.next; }
    return out.length ? out : null;
  }
  list.forEach(function (e) {
    layer(e);
    var dest = null;
    if (e.mode === 2) e.space = 0; else if (e.mode === 1) e.space = 1;
    else if (e.mode === 0) {
      var ow = blocks.get(e.owner);
      if (!ow) return bo('không rõ thuộc block nào (mất định nghĩa block, hoặc là thuộc tính của INSERT)');
      if (ow.space === 2) e.space = 0; else if (ow.space === 1) e.space = 1; else if (ow.space) return bo('nằm ở layout giấy phụ'); else if (ow.xref) return bo('thuộc xref'); else dest = ow;
    } else return bo('chế độ lạ');
    if (e.type === 7) { var tg = blocks.get(e.block); if (!tg || !tg.ten) return bo('INSERT mất định nghĩa block'); e.ref = tg; e.atts = []; }
    else if (e.type >= 20 && e.type <= 26) { var db = blocks.get(e.block); if (!db || !db.ten || !/^\*D/i.test(db.name)) return bo('DIMENSION không có block hình (*D): mất block, hoặc là kích thước ràng buộc không vẽ ra'); e.ref = db; }
    else if (e.type === 15 || e.type === 16) { var vx = dinh(e); if (!vx) return bo('POLYLINE thiếu đỉnh'); vx.forEach(layer); e.vx = vx; }
    // những biến thể dưới đây chưa có file mẫu để đối chiếu: không xuất
    else if (e.type === 78 && e.grad) return bo('HATCH tô chuyển màu (gradient) chưa làm');
    else if (e.type === 78 && e.paths.some(function (p) { return p.edges && p.edges.some(function (c) { return c.k > 2 || (c.k === 2 && !c.ccw); }); })) return bo('HATCH có biên elip, spline hoặc cung ngược chiều (chưa kiểm được)');
    else if (e.type === 36 && e.wts.length) return bo('SPLINE có trọng số (chưa kiểm được)');
    if ((e.type === 15 || e.type === 16) && e.flag & 6) return bo('POLYLINE làm trơn cong / spline (chưa kiểm được)');
    e.dest = dest; ents.push(e);
  });
  // chống vòng lặp block tự chèn chính nó
  var state = new Map();
  function cyc(bk) {
    if (state.get(bk) === 1) return true; if (state.get(bk) === 2) return false;
    state.set(bk, 1);
    ents.forEach(function (e) { if (e.dest === bk && e.ref && !e.bo && cyc(e.ref)) { e.bo = true; bo('INSERT vòng lặp'); } });
    state.set(bk, 2); return false;
  }
  sorted.forEach(function (bk) { if (bk.ten) cyc(bk); });
  ents = ents.filter(function (e) { return !e.bo; });
  var chen = new Map(); ents.forEach(function (e) { if (e.type === 7) chen.set(e.h, e); });
  all.forEach(function (a) {
    if (a.type !== 2) return;
    var ins = a.mode === 0 && chen.get(a.owner);
    if (!ins) return bo('ATTRIB mất INSERT chứa nó');
    layer(a); a.space = ins.space; ins.atts.push(a); rep.dem.ATTRIB = (rep.dem.ATTRIB || 0) + 1;
  });
  chen.forEach(function (e) { if (e.nown > e.atts.length) rep.thieuAtt += e.nown - e.atts.length; });
  ents.forEach(function (e) { rep.dem[TEN[e.type]] = (rep.dem[TEN[e.type]] || 0) + 1; });
  return { layers: layers, lnames: Array.from(lnames), blocks: sorted.filter(function (b) { return b.ten; }), ents: ents, rep: rep };
}
function writeDxf(m) {
  var L = [], seed = 0x100;
  function g(c, v) { L.push(c, v); }
  function nh() { return hex(seed++); }
  function pt(c, p) { g(c, p[0]); g(c + 10, p[1]); if (p.length > 2) g(c + 20, p[2]); }
  function ex(e) { if (e.ex && (e.ex[0] || e.ex[1] || e.ex[2] !== 1)) pt(210, e.ex); }
  function esc(s) { return String(s).replace(/\r\n|\r|\n/g, '^J').replace(/[\x00-\x1F]/g, ' '); }
  function table(name, n, body) { var h = nh(); g(0, 'TABLE'); g(2, name); g(5, h); g(330, '0'); g(100, 'AcDbSymbolTable'); g(70, n); if (name === 'DIMSTYLE') g(100, 'AcDbDimStyleTable'); body(h); g(0, 'ENDTAB'); }
  function rec(type, owner, sub, h) { g(0, type); g(type === 'DIMSTYLE' ? 105 : 5, h || nh()); g(330, owner); g(100, 'AcDbSymbolTableRecord'); g(100, sub); }
  var rootD = nh(), groupD = nh(), recH = new Map(), msRec = nh(), psRec = nh();
  m.blocks.forEach(function (b) { recH.set(b, nh()); });
  g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1021'); g(9, '$HANDSEED'); var seedAt = L.length + 1; g(5, '0'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'CLASSES'); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  table('VPORT', 0, function () {});
  table('LTYPE', 3, function (o) { ['ByBlock', 'ByLayer', 'Continuous'].forEach(function (n) { rec('LTYPE', o, 'AcDbLinetypeTableRecord'); g(2, n); g(70, 0); g(3, ''); g(72, 65); g(73, 0); g(40, 0); }); });
  var byName = {}; m.layers.forEach(function (l) { byName[l.ten] = l; });
  table('LAYER', m.lnames.length, function (o) {
    m.lnames.forEach(function (n) {
      var l = byName[n] || { color: 7 }, c = l.color > 0 && l.color < 256 ? l.color : 7;
      rec('LAYER', o, 'AcDbLayerTableRecord'); g(2, n); g(70, (l.frozen ? 1 : 0) | (l.locked ? 4 : 0)); g(62, l.off ? -c : c); if (l.rgb !== undefined) g(420, l.rgb); g(6, 'Continuous');
    });
  });
  table('STYLE', 1, function (o) { rec('STYLE', o, 'AcDbTextStyleTableRecord'); g(2, 'Standard'); g(70, 0); g(40, 0); g(41, 1); g(50, 0); g(71, 0); g(42, 2.5); g(3, 'arial.ttf'); g(4, ''); });
  table('VIEW', 0, function () {}); table('UCS', 0, function () {});
  table('APPID', 1, function (o) { rec('APPID', o, 'AcDbRegAppTableRecord'); g(2, 'ACAD'); g(70, 0); });
  table('DIMSTYLE', 1, function (o) { rec('DIMSTYLE', o, 'AcDbDimStyleTableRecord'); g(2, 'Standard'); g(70, 0); });
  table('BLOCK_RECORD', m.blocks.length + 2, function (o) {
    rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', msRec); g(2, '*Model_Space');
    rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', psRec); g(2, '*Paper_Space');
    m.blocks.forEach(function (b) { rec('BLOCK_RECORD', o, 'AcDbBlockTableRecord', recH.get(b)); g(2, b.ten); });
  });
  g(0, 'ENDSEC');
  var DEG = 180 / Math.PI;
  function head(type, e, owner, space) {
    var h = nh(); g(0, type); g(5, h); g(330, owner); g(100, 'AcDbEntity'); if (space === 1) g(67, 1); g(8, e.lay);
    if (e.color !== 256) g(62, e.color > 255 ? 256 : e.color); if (e.rgb !== undefined) g(420, e.rgb); if (e.invisible) g(60, 1);
    return h;
  }
  function seqend(e, owner, space) { g(0, 'SEQEND'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space === 1) g(67, 1); g(8, e.lay); }
  function text(e) { // phần chung TEXT / ATTRIB
    g(100, 'AcDbText'); if (e.th) g(39, e.th); pt(10, [e.ins[0], e.ins[1], e.z]); g(40, e.hgt); g(1, esc(e.text)); if (e.rot) g(50, e.rot * DEG); if (e.wf !== 1) g(41, e.wf); if (e.obl) g(51, e.obl * DEG); g(7, 'Standard');
    if (e.gen) g(71, e.gen); if (e.ha) g(72, e.ha); if (e.al && (e.ha || e.va)) pt(11, [e.al[0], e.al[1], e.z]); ex(e);
  }
  function dim(e) {
    var t = e.type, kieu = { 20: 6, 21: 0, 22: 1, 23: 5, 24: 2, 25: 4, 26: 3 }[t];
    g(100, 'AcDbDimension'); g(2, e.ref.ten); pt(10, e.p10); pt(11, e.mid);
    g(70, kieu + 32 + (e.fl & 1 ? 0 : 128) + (t === 20 && (e.fl2 & 1) ? 64 : 0)); g(71, e.att); g(72, e.lss); g(41, e.lsf); g(42, e.meas);
    if (e.text) g(1, esc(e.text)); if (e.trot) g(53, e.trot * DEG); if (e.hdir) g(51, e.hdir * DEG); g(3, 'Standard'); ex(e);
    if (t === 21 || t === 22) { g(100, 'AcDbAlignedDimension'); if (e.p12[0] || e.p12[1]) pt(12, e.p12); pt(13, e.p13); pt(14, e.p14); if (t === 21) g(50, e.drot * DEG); if (e.obl) g(52, e.obl * DEG); if (t === 21) g(100, 'AcDbRotatedDimension'); }
    else if (t === 25 || t === 26) { g(100, t === 25 ? 'AcDbRadialDimension' : 'AcDbDiametricDimension'); pt(15, e.p15); g(40, e.llen); }
    else if (t === 20) { g(100, 'AcDbOrdinateDimension'); pt(13, e.p13); pt(14, e.p14); }
    else { g(100, t === 23 ? 'AcDb3PointAngularDimension' : 'AcDb2LineAngularDimension'); pt(13, e.p13); pt(14, e.p14); pt(15, e.p15); if (t === 24) pt(16, e.p16); }
  }
  function hatch(e) {
    g(100, 'AcDbHatch'); pt(10, [0, 0, e.z]); pt(210, e.ex); g(2, esc(e.name)); g(70, e.solid ? 1 : 0); g(71, 0); g(91, e.paths.length);
    e.paths.forEach(function (p) {
      g(92, p.flag);
      if (p.pts) { g(72, p.bulge ? 1 : 0); g(73, p.closed ? 1 : 0); g(93, p.pts.length); p.pts.forEach(function (q) { pt(10, [q[0], q[1]]); if (p.bulge) g(42, q[2]); }); }
      else {
        g(93, p.edges.length);
        p.edges.forEach(function (c) {
          g(72, c.k);
          if (c.k === 1) { pt(10, c.a); pt(11, c.b); }
          else if (c.k === 4) { g(94, c.deg); g(73, c.rat ? 1 : 0); g(74, c.per ? 1 : 0); g(95, c.knots.length); g(96, c.ctrl.length); c.knots.forEach(function (k) { g(40, k); }); c.ctrl.forEach(function (q) { pt(10, [q[0], q[1]]); if (c.rat) g(42, q[2]); }); }
          else { pt(10, c.c); if (c.k === 3) pt(11, c.maj); g(40, c.r); g(50, c.a0 * DEG); g(51, c.a1 * DEG); g(73, c.ccw ? 1 : 0); }
        });
      }
      g(97, 0); // không ghi liên kết tới đối tượng biên (chỉ giữ hình biên)
    });
    g(75, e.style); g(76, e.ptype);
    if (!e.solid) {
      g(52, e.ang * DEG); g(41, e.scale); g(77, e.dbl ? 1 : 0); g(78, e.lines.length);
      e.lines.forEach(function (l) { g(53, l.a * DEG); g(43, l.base[0]); g(44, l.base[1]); g(45, l.off[0]); g(46, l.off[1]); g(79, l.dash.length); l.dash.forEach(function (x) { g(49, x); }); });
    }
    g(98, e.seeds.length); e.seeds.forEach(function (q) { pt(10, q); });
  }
  function ent(e, owner) {
    var type = TEN[e.type];
    var self = head(type, e, owner, e.space);
    if (e.type === 19) { g(100, 'AcDbLine'); if (e.th) g(39, e.th); pt(10, e.a); pt(11, e.b); ex(e); }
    else if (e.type === 18 || e.type === 17) { g(100, 'AcDbCircle'); if (e.th) g(39, e.th); pt(10, e.c); g(40, e.r); ex(e); if (e.type === 17) { g(100, 'AcDbArc'); g(50, e.a0 * 180 / Math.PI); g(51, e.a1 * 180 / Math.PI); } }
    else if (e.type === 77) {
      g(100, 'AcDbPolyline'); g(90, e.pts.length); g(70, (e.closed ? 1 : 0) | (e.plgen ? 128 : 0)); if (e.cw) g(43, e.cw); if (e.z) g(38, e.z); if (e.th) g(39, e.th);
      e.pts.forEach(function (p, i) { pt(10, p); if (e.wid[i]) { g(40, e.wid[i][0]); g(41, e.wid[i][1]); } if (e.bul[i]) g(42, e.bul[i]); }); ex(e);
    } else if (e.type === 1) {
      text(e); g(100, 'AcDbText'); if (e.va) g(73, e.va);
    } else if (e.type === 44) {
      g(100, 'AcDbMText'); pt(10, e.ins); g(40, e.hgt); g(41, e.w); g(71, e.att >= 1 && e.att <= 9 ? e.att : 1); g(72, 5);
      var s = esc(e.text); while (s.length > 250) { g(3, s.slice(0, 250)); s = s.slice(250); } g(1, s); g(7, 'Standard'); ex(e); pt(11, e.xd);
    } else if (e.type === 7) { g(100, 'AcDbBlockReference'); g(2, e.ref.ten); pt(10, e.ins); g(41, e.s[0]); g(42, e.s[1]); g(43, e.s[2]); g(50, e.rot * 180 / Math.PI); if (e.atts.length) g(66, 1); ex(e);
      if (e.atts.length) {
        e.atts.forEach(function (a) {
          head('ATTRIB', a, self, a.space); text(a);
          g(100, 'AcDbAttribute'); g(280, 0); g(2, esc(a.tag)); g(70, a.aflag); if (a.flen) g(73, a.flen); if (a.va) g(74, a.va); if (a.lock) g(280, 1);
        });
        seqend(e, self, e.space);
      }
    } else if (e.type === 27) { g(100, 'AcDbPoint'); pt(10, e.c); if (e.th) g(39, e.th); ex(e); if (e.ang) g(50, e.ang * DEG); }
    else if (e.type === 31) { g(100, 'AcDbTrace'); e.pts.forEach(function (p, i) { pt(10 + i, [p[0], p[1], e.z]); }); if (e.th) g(39, e.th); ex(e); }
    else if (e.type === 35) { g(100, 'AcDbEllipse'); pt(10, e.c); pt(11, e.maj); ex(e); g(40, e.ratio); g(41, e.a0); g(42, e.a1); }
    else if (e.type === 36) {
      g(100, 'AcDbSpline'); g(70, e.flag); g(71, e.deg); g(72, e.knots.length); g(73, e.ctrl.length); g(74, e.fit.length);
      if (e.ctrl.length) { g(42, e.ktol); g(43, e.ctol); } else { g(44, e.ftol); if (e.t0.some(Number)) pt(12, e.t0); if (e.t1.some(Number)) pt(13, e.t1); }
      e.knots.forEach(function (k) { g(40, k); }); e.ctrl.forEach(function (p, i) { if (e.wts.length) g(41, e.wts[i]); pt(10, p); }); e.fit.forEach(function (p) { pt(11, p); });
    } else if (e.type === 15 || e.type === 16) {
      var d3 = e.type === 16;
      g(100, d3 ? 'AcDb3dPolyline' : 'AcDb2dPolyline'); g(66, 1); pt(10, [0, 0, d3 ? 0 : e.z]); if (e.th) g(39, e.th); g(70, e.flag);
      if (e.w0) g(40, e.w0); if (e.w1) g(41, e.w1); if (e.curve) g(75, e.curve); if (!d3) ex(e);
      e.vx.forEach(function (q) {
        head('VERTEX', q, self, e.space); g(100, 'AcDbVertex'); g(100, d3 ? 'AcDb3dPolylineVertex' : 'AcDb2dVertex'); pt(10, q.c);
        if (!d3) { if (q.w0 || e.w0 || e.w1) { g(40, q.w0); g(41, q.w1); } if (q.bul) g(42, q.bul); if (q.tan) g(50, q.tan * DEG); }
        g(70, d3 ? q.flag | 32 : q.flag);
      });
      seqend(e, self, e.space);
    } else if (e.type >= 20 && e.type <= 26) dim(e);
    else if (e.type === 78) hatch(e);
  }
  function blk(name, owner, base, space, list) {
    g(0, 'BLOCK'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space) g(67, 1); g(8, '0'); g(100, 'AcDbBlockBegin'); g(2, name); g(70, name.charAt(0) === '*' && !space && !/_Space$/.test(name) ? 1 : 0); pt(10, base); g(3, name); g(1, '');
    list.forEach(function (e) { ent(e, owner); });
    g(0, 'ENDBLK'); g(5, nh()); g(330, owner); g(100, 'AcDbEntity'); if (space) g(67, 1); g(8, '0'); g(100, 'AcDbBlockEnd');
  }
  var inBlock = new Map(); m.ents.forEach(function (e) { if (e.dest) { if (!inBlock.has(e.dest)) inBlock.set(e.dest, []); inBlock.get(e.dest).push(e); } });
  g(0, 'SECTION'); g(2, 'BLOCKS');
  blk('*Model_Space', msRec, [0, 0, 0], 0, []); blk('*Paper_Space', psRec, [0, 0, 0], 1, []);
  m.blocks.forEach(function (b) { blk(b.ten, recH.get(b), b.base, 0, inBlock.get(b) || []); });
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES'); m.ents.forEach(function (e) { if (!e.dest) ent(e, e.space === 1 ? psRec : msRec); }); g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'OBJECTS'); g(0, 'DICTIONARY'); g(5, rootD); g(330, '0'); g(100, 'AcDbDictionary'); g(281, 1); g(3, 'ACAD_GROUP'); g(350, groupD); g(0, 'DICTIONARY'); g(5, groupD); g(330, rootD); g(100, 'AcDbDictionary'); g(281, 1); g(0, 'ENDSEC');
  g(0, 'EOF');
  L[seedAt] = hex(seed);
  return U.utf8(L.join('\r\n') + '\r\n');
}

function phanTich(b) {
  var res = cuu(b); if (!res) return null;
  res.m = model(res);
  return res;
}
KP.dwgSau = { cuu: phanTich, dxf: function (res) { return writeDxf(res.m); } };

function moTa(dem) { return Object.keys(dem).map(function (k) { return dem[k] + ' ' + k; }).join(', '); }
function laDwg(b, ctx) { return ctx.ext === 'dwg' || ctx.ext === 'sv$' || /^AC10/.test(U.str(b, 0, 4)); }
function soi(b, ctx) {
  if (b.length < 512 || b.length > 300e6 || !laDwg(b, ctx)) return;
  var ver = U.str(b, 0, 6), coDau = /^(AC|MC)\d/.test(ver);
  if (coDau && !VER[ver]) { ctx.add('info', 'dwg-sau-doi', 'Chưa cứu được hình học cho đời ' + ver + ' (chỉ làm AC1015, AC1018, AC1024, AC1027, AC1032)'); return; }
  var res;
  try { res = phanTich(b); } catch (e) { ctx.add('info', 'dwg-sau-loi', 'Bộ cứu hình học gặp lỗi: ' + e.message); return; }
  var st = res.st, m = res.m, n = m.ents.length;
  // không đọc được đối tượng nào thì không có bằng chứng mới: để chẩn đoán cũ (file 70) quyết định
  if (!res.kho.m.size && !st.tong) return;
  var hong = !coDau || st.saiCrc > 0 || st.trangHong > 0 || !st.mapDu;
  ctx.dwgSau = res;
  if (hong) ctx.add('loi', 'dwg-sau-hong', 'Cấu trúc bên trong DWG bị hỏng' + (st.saiCrc ? ': ' + st.saiCrc + ' đối tượng sai CRC/mất' : '') + (st.trangHong ? ', ' + st.trangHong + ' trang dữ liệu hỏng' : '') + (!st.mapDu ? ', bảng vị trí đối tượng mất hoặc không đủ' : ''));
  if (n) ctx.add('info', 'dwg-sau', (hong ? 'Cứu được hình học: ' : 'Đọc kiểm được hình học: ') + moTa(m.rep.dem), hong ? 'Bấm sửa để xuất DXF mới.' : '');
  else if (hong) ctx.add('info', 'dwg-sau-0', 'Không cứu được thực thể hình học nào');
}
function ghi(b, ctx, out) {
  var res = ctx.dwgSau; if (!res || !res.m.ents.length) return;
  var st = res.st, m = res.m, khac = moTa(st.khac), loi = moTa(st.loiLoai), boq = m.rep.boLoi;
  out.push({ name: U.stem(ctx.name) + '.cuu-hinh-hoc.dxf', bytes: writeDxf(m), mota: 'Hình học cứu từ DWG (' + moTa(m.rep.dem) + ') – DXF mới, mở bằng AutoCAD rồi Save As DWG', tin: st.saiCrc || st.quet || st.trangHong ? 55 : 75 });
  var a = ['Xuất DXF mới: ' + moTa(m.rep.dem) + '. Mỗi đối tượng đã qua kiểm CRC và khớp độ dài.',
    'KHÔNG có trong DXF: kiểu nét, độ dày nét, kiểu chữ (font), kiểu dim, định nghĩa thuộc tính (ATTDEF), đường dẫn chú thích (leader), khối 3D, lưới, layout giấy phụ. HATCH chỉ giữ biên và mẫu (không liên kết với đối tượng biên).' + (khac ? ' Trong bản vẽ có: ' + khac + '.' : '') + (st.lop ? ' Đối tượng lớp riêng/proxy: ' + st.lop + '.' : '')];
  if (st.saiCrc) a.push('Bỏ ' + st.saiCrc + ' đối tượng sai CRC hoặc ngoài file (không đoán).');
  if (loi) a.push('Không giải được (bỏ): ' + loi + '.');
  if (res.kho.trung.size) a.push('Bỏ ' + res.kho.trung.size + ' đối tượng có hai bản khác nhau.');
  Object.keys(boq).forEach(function (k) { a.push('Bỏ ' + boq[k] + ' thực thể: ' + k + '.'); });
  if (m.rep.thieuAtt) a.push('Thiếu ' + m.rep.thieuAtt + ' thuộc tính (ATTRIB) của block không đọc được.');
  if (m.rep.lopMat) a.push(m.rep.lopMat + ' thực thể mất tên layer, đặt vào layer "MAT_LOP_…".');
  if (st.quet) a.push('CHÚ Ý: ' + st.quet + ' đối tượng tìm bằng cách quét (mất bảng vị trí): có thể lẫn đối tượng đã bị xóa trước khi lưu. Hãy kiểm tra bằng mắt.');
  out.actions = (out.actions || []).concat(a); out.partial = true;
}
['dwg', 'unknown'].forEach(function (id) { // 'unknown': DWG mất đầu file
  var cu = KP.formats[id];
  KP.formats[id] = {
    analyze: function (b, ctx) { if (cu && cu.analyze) cu.analyze(b, ctx); soi(b, ctx); },
    repair: function (b, ctx, out, opts) { if (cu && cu.repair) cu.repair(b, ctx, out, opts); ghi(b, ctx, out); }
  };
});
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

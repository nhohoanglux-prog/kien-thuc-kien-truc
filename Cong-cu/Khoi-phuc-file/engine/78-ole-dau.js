(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* Dựng lại 512 byte header của file OLE/CFB (DOC, XLS, PPT cũ, RVT/RFA, MAX) khi header bị xóa/ghi rác mà THÂN còn.
   Theo [MS-CFB]: sector n nằm ở (n+1)*ss; FAT tự đánh dấu sector của mình bằng FFFFFFFD (DIFAT: FFFFFFFC).
   Chỉ xuất file khi mọi chuỗi luồng nhất quán; KHÔNG kiểm được nội dung bên trong (OLE không có tổng kiểm). */
var ENDC = 0xFFFFFFFE, FREE = 0xFFFFFFFF, FATS = 0xFFFFFFFD, DIFS = 0xFFFFFFFC, CUTOFF = 4096;
var SIG = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1];
var ROOTNAME = (function () { var a = []; 'Root Entry'.split('').forEach(function (c) { a.push(c.charCodeAt(0), 0); }); a.push(0, 0); return a; })();

function thu(b, ss) {
  var E = ss / 4, nsect = Math.floor(b.length / ss) - 1, s, p, i;
  if (nsect < 2) return null;
  var roots = [];
  for (s = 0; s < nsect; s++) { var o = (s + 1) * ss; if (U.startsWith(b, ROOTNAME, o) && b[o + 66] === 5) roots.push(s); }
  if (!roots.length) return null;
  function ent(s, p) { return U.u32(b, (s + 1) * ss + 4 * p); }
  // sector "trông như FAT/DIFAT/miniFAT": mọi giá trị hợp lệ và không trùng nhau
  var cand = new Uint8Array(nsect), stamp = new Int32Array(nsect), markers = [];
  for (s = 0; s < nsect; s++) {
    var co = false, ok = true, thuc = 0;
    for (p = 0; p < E; p++) {
      var v = ent(s, p);
      if (v === FREE) continue;
      thuc++;
      if (v === ENDC || v === DIFS) continue;
      if (v === FATS) { co = true; continue; }
      if (v >= nsect || stamp[v] === s + 1) { ok = false; break; }
      stamp[v] = s + 1;
    }
    if (ok && thuc) { cand[s] = 1; if (co) markers.push(s); }
  }
  if (!markers.length) return { loi: 'thấy thư mục "Root Entry" nhưng không còn sector bảng FAT nào' };
  function vote(s) { // FAT thứ k: mục p thường trỏ tới sector kế tiếp kE+p+1
    var c = {}, best = -1, n = 0;
    for (var p = 0; p < E; p++) { var v = ent(s, p); if (v < nsect && (v - p - 1) >= 0 && (v - p - 1) % E === 0) { var k = (v - p - 1) / E; c[k] = (c[k] || 0) + 1; if (c[k] > n) { n = c[k]; best = k; } } }
    return best;
  }
  var F = {}, D = {}, q = markers.slice(), seen = {};
  function hopLe(m, k) { for (var p = 0; p < E; p++) { var v = ent(m, p); if ((v === FATS || v === DIFS) && !(k * E + p < nsect && cand[k * E + p])) return false; } return true; }
  while (q.length) {
    var m = q.shift(); if (seen[m]) continue; seen[m] = 1;
    var ks = [vote(m)]; if (ent(m, m % E) === FATS) ks.push(Math.floor(m / E));
    for (i = 0; i * E < nsect; i++) ks.push(i);
    var k = -1; for (i = 0; i < ks.length; i++) if (ks[i] >= 0 && hopLe(m, ks[i])) { k = ks[i]; break; }
    if (k < 0) continue;
    for (p = 0; p < E; p++) { var w = ent(m, p); if (w === FATS) { F[k * E + p] = 1; q.push(k * E + p); } else if (w === DIFS) D[k * E + p] = 1; }
  }
  var fats = Object.keys(F).map(Number).sort(function (a, c) { return a - c; }), difs = Object.keys(D).map(Number);
  if (!fats.length) return { loi: 'không xác định được sector bảng FAT' };
  // DIFAT mở rộng còn nguyên trong thân: cho đúng thứ tự FAT từ số 109 trở đi
  var known = {}, dif0 = ENDC;
  if (difs.length) {
    var tro = {}; difs.forEach(function (d) { var nx = ent(d, E - 1); if (nx !== ENDC && nx !== FREE) tro[nx] = 1; });
    var heads = difs.filter(function (d) { return !tro[d]; });
    if (heads.length !== 1) return { loi: 'chuỗi DIFAT không còn liền mạch' };
    dif0 = heads[0];
    var idx = 109, d = dif0, g = {};
    while (D[d] && !g[d]) { g[d] = 1; for (p = 0; p < E - 1; p++) { var x = ent(d, p); if (x !== FREE && x < nsect) known[idx + p] = x; } idx += E - 1; d = ent(d, E - 1); }
  }
  var n = fats.length, daBiet = {}; Object.keys(known).forEach(function (k) { daBiet[known[k]] = 1; });
  function xep(theoVote) {
    var a = new Array(n), used = {}, i;
    for (i in known) { if (+i >= n || !F[known[i]]) return null; a[i] = known[i]; used[known[i]] = 1; }
    if (theoVote) fats.forEach(function (s) { var k = vote(s); if (!used[s] && k >= 0 && k < n && a[k] === undefined) { a[k] = s; used[s] = 1; } });
    var rest = fats.filter(function (s) { return !used[s]; }), j = 0;
    for (i = 0; i < n; i++) if (a[i] === undefined) a[i] = rest[j++];
    return a;
  }
  var lyDo = 'chuỗi luồng không nhất quán';
  for (var way = 0; way < 2; way++) {
    var order = xep(way === 1); if (!order) continue;
    var fat = new Uint32Array(n * E), bad = false, nF = 0, nD = 0;
    for (i = 0; i < n; i++) for (p = 0; p < E; p++) fat[i * E + p] = ent(order[i], p);
    for (i = 0; i < fat.length; i++) { if (fat[i] === FATS) { nF++; if (!F[i]) bad = true; } else if (fat[i] === DIFS) { nD++; if (!D[i]) bad = true; } }
    if (bad || nF !== n || nD !== difs.length) { lyDo = 'bảng FAT ghép lại không tự khớp (mất sector FAT hoặc file bị cắt)'; continue; }
    for (var r = 0; r < roots.length; r++) {
      var res = kiem(b, ss, nsect, fat, roots[r], order, difs);
      if (res.ok) { res.ss = ss; res.fats = order; res.dif0 = dif0; res.ndif = difs.length; res.dir0 = roots[r]; return res; }
      lyDo = res.loi;
    }
  }
  return { loi: lyDo };
}

function kiem(b, ss, nsect, fat, dir0, fats, difs) {
  var E = ss / 4, used = new Uint8Array(nsect), i;
  fats.concat(difs).forEach(function (s) { used[s] = 1; });
  function chain(start, mark) {
    var out = [], s = start, local = {};
    while (s !== ENDC) { if (s >= nsect || s >= fat.length || used[s] || local[s]) return null; local[s] = 1; out.push(s); s = fat[s]; }
    if (mark) out.forEach(function (x) { used[x] = 1; });
    return out;
  }
  var dch = chain(dir0, true); if (!dch) return { loi: 'chuỗi thư mục bị đứt' };
  var dd = U.concat(dch.map(function (s) { return b.subarray((s + 1) * ss, (s + 2) * ss); })), ne = dd.length / 128;
  function e(id) { var o = id * 128; return { type: dd[o + 66], nl: U.u16(dd, o + 64), name: U.utf16le(dd, o, Math.max(0, U.u16(dd, o + 64) - 2)), l: U.u32(dd, o + 68), r: U.u32(dd, o + 72), c: U.u32(dd, o + 76), start: U.u32(dd, o + 116), size: U.u32(dd, o + 120) }; }
  var rt = e(0), streams = [], vis = {}, st = [rt.c];
  while (st.length) {
    var id = st.pop(); if (id === FREE) continue;
    if (id >= ne || vis[id] || !id) return { loi: 'cây thư mục hỏng' }; vis[id] = 1;
    var x = e(id); if ((x.type !== 1 && x.type !== 2) || x.nl < 2 || x.nl > 64) return { loi: 'mục thư mục hỏng' };
    st.push(x.l, x.r); if (x.type === 1) st.push(x.c); else streams.push(x);
  }
  if (!streams.length) return { loi: 'thư mục không có luồng dữ liệu nào' };
  if (rt.size) { var mc = chain(rt.start, true); if (!mc || mc.length !== Math.ceil(rt.size / ss)) return { loi: 'chuỗi miniStream không khớp độ dài' }; }
  var small = [];
  for (i = 0; i < streams.length; i++) {
    var t = streams[i]; if (!t.size) continue;
    if (t.size < CUTOFF) { small.push(t); continue; }
    var c = chain(t.start, true); if (!c || c.length !== Math.ceil(t.size / ss)) return { loi: 'luồng "' + t.name + '" đứt hoặc sai độ dài' };
  }
  var mf0 = ENDC, nmf = 0, dapAn = 0;
  if (small.length) {
    var nmini = Math.floor(rt.size / 64), pointed = new Uint8Array(nsect);
    for (i = 0; i < nsect && i < fat.length; i++) if (!used[i] && fat[i] < nsect) pointed[fat[i]] = 1;
    for (i = 0; i < nsect && i < fat.length; i++) {
      if (used[i] || pointed[i] || fat[i] === FREE) continue;
      var h = chain(i, false); if (!h || h.length * E < nmini) continue;
      var mfat = []; h.forEach(function (s) { for (var p = 0; p < E; p++) mfat.push(U.u32(b, (s + 1) * ss + 4 * p)); });
      var mu = {}, good = small.every(function (t) {
        var s = t.start, need = Math.ceil(t.size / 64);
        for (var k = 0; k < need; k++) { if (s >= nmini || mu[s]) return false; mu[s] = 1; s = mfat[s]; }
        return s === ENDC;
      });
      if (good) { if (!dapAn) { mf0 = i; nmf = h.length; } dapAn++; }
    }
    if (!dapAn) return { loi: 'không tìm được miniFAT khớp các luồng nhỏ' };
  }
  return { ok: true, mf0: mf0, nmf: nmf, ndir: dch.length, ten: streams.map(function (s) { return s.name; }), nhieuMiniFat: dapAn > 1 };
}

/* Trả {ok, bytes, ss, ten, tin} | {ok:false, loi} | null (không có dấu hiệu thân OLE). KHÔNG sửa b. */
function dungLai(b) {
  if (b.length < 1536) return null;
  var fail = null;
  var sizes = [512, 4096];
  for (var i = 0; i < 2; i++) {
    var r = thu(b, sizes[i]);
    if (!r) continue;
    if (!r.ok) { fail = fail || { ok: false, loi: r.loi }; continue; }
    var out = U.copy(b), ss = r.ss, k;
    out.fill(0, 0, ss === 4096 ? 4096 : 512); // v4: header chiếm trọn sector đầu, phần dư là số 0
    out.set(SIG, 0); U.w16(out, 24, 0x3E); U.w16(out, 26, ss === 512 ? 3 : 4); U.w16(out, 28, 0xFFFE); U.w16(out, 30, ss === 512 ? 9 : 12); U.w16(out, 32, 6);
    U.w32(out, 40, ss === 512 ? 0 : r.ndir); U.w32(out, 44, r.fats.length); U.w32(out, 48, r.dir0); U.w32(out, 56, CUTOFF);
    U.w32(out, 60, r.mf0); U.w32(out, 64, r.nmf); U.w32(out, 68, r.dif0); U.w32(out, 72, r.ndif);
    for (k = 0; k < 109; k++) U.w32(out, 76 + 4 * k, k < r.fats.length ? r.fats[k] : FREE);
    return { ok: true, bytes: out, ss: ss, ten: r.ten, nFat: r.fats.length, ndif: r.ndif, tin: r.nhieuMiniFat ? 55 : 85 };
  }
  return fail;
}
KP.oleDau = { dungLai: dungLai };

function headerDung(b) {
  if (!U.startsWith(b, SIG)) return false;
  if (U.u16(b, 30) === 12) { // v4: KP.cfbOpen (70) tính sai vị trí sector 4096, nên tự kiểm header ở đây
    if (!U.startsWith(b, ROOTNAME, (U.u32(b, 48) + 1) * 4096)) return false;
    var nf = U.u32(b, 44); if (!nf) return false;
    for (var i = 0; i < Math.min(nf, 109); i++) { var f = U.u32(b, 76 + 4 * i), mk = Math.floor(f / 1024); if (mk < Math.min(nf, 109) && U.u32(b, (U.u32(b, 76 + 4 * mk) + 1) * 4096 + 4 * (f % 1024)) !== FATS) return false; } // FAT số 109+ nằm trong DIFAT: không kiểm ở đây
    return true;
  }
  var cf = KP.cfbOpen(b); if (!cf || !cf.root || cf.badFat || cf.errs.length) return false;
  return cf.entries.every(function (e) { return e.type !== 2 || !cf.read(e).cut; });
}
var BO = { 'ole-hdr': 1, 'dau-hong': 1, 'khong-nhan': 1, 'sai-duoi': 1, 'duoi-la': 1, 'duoi': 1, 'ole-dir': 1, 'ole-stream': 1, 'ole-cau-truc': 1, 'ole-cut': 1, 'ole-fat': 1, 'rvt-info': 1, 'loi-phan-tich': 1 };
function tinhLai(res) {
  var n = { loi: 0, 'canh-bao': 0, ok: 0, info: 0 };
  res.findings.forEach(function (f) { n[f.nivel] = (n[f.nivel] || 0) + 1; });
  res.dem = n;
  res.suckhoe = n.loi ? (res.meta.coHuongKhac || res.meta.ransomware ? 'khong-cuu' : 'hong') : n['canh-bao'] ? 'nhe' : 'tot';
}
function bocA(cu) {
  return function (b, name, opts) {
    var res = cu(b, name, opts);
    try {
      var goc = U.u8(b);
      if (!/^(unknown|zero|txt|ole|rvt)$/.test(res.loai) || res.meta.ransomware || headerDung(goc)) return res;
      var r = dungLai(goc); if (!r) return res;
      var ctx = res.ctx, coSig = U.startsWith(goc, SIG);
      if (!r.ok) {
        if (!coSig) { ctx.add('loi', 'ole-dau-khong', 'Thân file còn dấu vết OLE nhưng KHÔNG dựng lại được header', 'Lý do: ' + r.loi + '. Không tạo file để tránh đưa ra bản sai.'); tinhLai(res); }
        return res;
      }
      var det = KP.detect(r.bytes, name);
      res.findings = ctx.findings = res.findings.filter(function (f) { return !BO[f.ma]; });
      ctx.add('loi', 'ole-dau-mat', 'Phần đầu OLE (header) bị mất hoặc ghi rác: phần mềm không mở được', 'Thân file còn đủ để dựng lại header.');
      ctx.add('info', 'ole-dau-dung-lai', 'Dựng lại được header (sector ' + r.ss + ' byte, ' + r.nFat + ' sector FAT): ' + r.ten.length + ' luồng có chuỗi nhất quán', 'Luồng: ' + r.ten.slice(0, 40).join(', ') + (r.ten.length > 40 ? '…' : '') + '. Bấm sửa để lấy bản sao. Độ dài/chuỗi đã kiểm; nội dung bên trong không có tổng kiểm, cần mở bằng phần mềm gốc để xác nhận.');
      ctx.oleDau = r; res.meta.oleDau = { ss: r.ss, luong: r.ten };
      res.loai = det.id; res.nhan = det.nhan; res.chiTietLoai = det.chiTiet; res.chacChan = det.chacChan; ctx.det = det;
      res.cheDo = 'sua-duoc'; tinhLai(res); res.huongKhac = KP.goiY(res, ctx);
    } catch (e) { res.findings.push({ nivel: 'info', ma: 'ole-dau-loi', tieuDe: 'Bước dựng lại header OLE gặp lỗi', chiTiet: e.message }); }
    return res;
  };
}
function bocR(cu) {
  return function (b, name, analysis, opts) {
    analysis = analysis || KP.analyze(b, name, opts);
    var r = analysis.ctx.oleDau;
    if (!r) return cu(b, name, analysis, opts);
    var det = analysis.ctx.det, ext = U.extOf(name), duoi = /^(rvt|rfa|rte|rft|max|doc|xls|ppt|msg|vsd|pub|mpp|dot|xlt|pps)$/.test(ext) ? ext : (det.hint || KP.duoiDung(det, ext) || 'doc');
    var out = [{ name: U.stem(name) + '.khoi-phuc.' + duoi, bytes: r.bytes, mota: 'Bản sao đã dựng lại header OLE (' + r.ten.length + ' luồng): mở bằng phần mềm gốc để kiểm tra', tin: r.tin }];
    out.actions = ['Dựng lại 512 byte header + DIFAT từ bảng FAT còn trong thân file, trên bản sao.'];
    if (KP.officeCu && det.id === 'ole') { // cho xem ngay chữ/bảng trích được
      try { var them = KP.officeCu.trich(r.bytes, out[0].name); (them || []).forEach(function (o) { out.push(o); }); if (them && them.actions) out.actions = out.actions.concat(them.actions); } catch (e) { }
    }
    return out;
  };
}
/* KP.analyze / KP.repair khai ở 90-core.js (nạp sau): bọc lúc được gán, nối tiếp móc đã có (76) */
function moc(ten, boc) {
  var d = Object.getOwnPropertyDescriptor(KP, ten), cur;
  if (d && d.set) { Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: d.get, set: function (f) { d.set(boc(f)); } }); return; }
  cur = KP[ten] && boc(KP[ten]);
  Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: function () { return cur; }, set: function (f) { cur = boc(f); } });
}
moc('analyze', bocA); moc('repair', bocR);
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

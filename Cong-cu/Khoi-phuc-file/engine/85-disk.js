/* Ổ/ảnh ổ đã format hoặc file đã xóa: đọc bảng phân vùng, nhận biết hệ tệp, tìm lại TÊN + nội dung file cũ.
   NTFS: quét bản ghi $MFT còn sót (kể cả sau format nhanh). FAT16/32: quét thư mục cũ (mục đã xóa 0xE5, có tên dài).
   Chỉ ĐỌC (rd(offset,len) → Promise<Uint8Array>). Sau format nhanh dữ liệu thường còn nguyên nhưng danh sách file mới đã mất;
   file có tên nằm ở phần MFT/thư mục cũ chưa bị ghi đè. Không đảm bảo: nơi đã ghi đè thì không còn. */
(function (root) {
'use strict'; var KP = root.KP, U = KP.util;
var D = KP.disk = {};
function u64(b, o) { return U.u32(b, o) + U.u32(b, o + 4) * 4294967296; }
function i8(v) { return v > 127 ? v - 256 : v; }
function dosNgay(d, t) { return d ? new Date(1980 + (d >> 9), ((d >> 5) & 15) - 1, d & 31, t >> 11, (t >> 5) & 63, (t & 31) * 2).getTime() : 0; }
function u48(b, o) { return U.u32(b, o) + U.u16(b, o + 4) * 4294967296; }
var PT = { 0x07: 'NTFS/exFAT', 0x0B: 'FAT32', 0x0C: 'FAT32 (LBA)', 0x0E: 'FAT16 (LBA)', 0x06: 'FAT16', 0x83: 'Linux', 0xEE: 'GPT bảo vệ', 0xAF: 'APFS/HFS+', 0x05: 'mở rộng', 0x0F: 'mở rộng (LBA)' };
D.fsAt = function (b) { // b: ≥ 2 KB đầu của phân vùng
  if (b.length < 512) return null;
  var s3 = U.str(b, 3, 8);
  if (s3 === '-FVE-FS-') return 'bitlocker';
  if (s3 === 'NTFS    ') return 'ntfs'; if (s3 === 'EXFAT   ') return 'exfat';
  if (b.length >= 1082 && U.u16(b, 1080) === 0xEF53) return 'ext';
  if (U.str(b, 32, 4) === 'NXSB') return 'apfs';
  if (b.length >= 1026 && (U.str(b, 1024, 2) === 'H+' || U.str(b, 1024, 2) === 'HX')) return 'hfs';
  if (U.u16(b, 510) === 0xAA55 || U.u16(b, 510) === 0x55AA) { if (U.str(b, 82, 5) === 'FAT32') return 'fat32'; if (U.str(b, 54, 3) === 'FAT') return 'fat16'; }
  return null;
};
D.parts = function (b) { // b: ≥ 34 sector đầu
  var out = [], gpt = b.length >= 1024 && U.str(b, 512, 8) === 'EFI PART';
  if (gpt) {
    var ent = u64(b, 512 + 72), n = U.u32(b, 512 + 80), sz = U.u32(b, 512 + 84);
    for (var i = 0; i < Math.min(n, 128); i++) { var o = ent * 512 + i * sz; if (o + 48 > b.length) break; var z = true; for (var k = 0; k < 16; k++) if (b[o + k]) z = false; if (z) continue; out.push({ tbl: 'GPT', start: u64(b, o + 32) * 512, size: (u64(b, o + 40) - u64(b, o + 32) + 1) * 512, loai: 'GPT' }); }
    return { kieu: 'GPT', parts: out };
  }
  if (b.length >= 512 && U.u16(b, 510) === 0xAA55 || (b.length >= 512 && b[510] === 0x55 && b[511] === 0xAA)) {
    for (var j = 0; j < 4; j++) { var q = 446 + j * 16, t = b[q + 4], st = U.u32(b, q + 8) * 512, ln = U.u32(b, q + 12) * 512; if (t && ln) out.push({ tbl: 'MBR', start: st, size: ln, loai: PT[t] || ('0x' + t.toString(16)), type: t }); }
  }
  return { kieu: out.length ? 'MBR' : null, parts: out };
};
function fixups(r, bps) { // áp dụng update sequence; trả false nếu sai
  var uo = U.u16(r, 4), uc = U.u16(r, 6); if (uo < 42 || uc < 2 || uo + uc * 2 > r.length) return false;
  for (var i = 1; i < uc; i++) { var e = i * (bps || 512) - 2; if (e + 2 > r.length) break; if (r[e] !== r[uo] || r[e + 1] !== r[uo + 1]) return false; r[e] = r[uo + 2 * i]; r[e + 1] = r[uo + 2 * i + 1]; }
  return true;
}
function runs(b, o, end) {
  var out = [], lcn = 0;
  while (o < end && b[o]) { var ls = b[o] & 15, os = b[o] >> 4; o++; var len = 0, off = 0, i; for (i = 0; i < ls; i++) len += b[o + i] * Math.pow(256, i); o += ls; if (os) { for (i = 0; i < os; i++) off += b[o + i] * Math.pow(256, i); if (b[o + os - 1] & 0x80) off -= Math.pow(256, os); o += os; lcn += off; out.push({ lcn: lcn, len: len }); } else out.push({ lcn: -1, len: len }); }
  return out;
}
function ntfsRecord(r, bps) {
  if (U.str(r, 0, 4) !== 'FILE' || !fixups(r, bps)) return null;
  var flags = U.u16(r, 22), ao = U.u16(r, 20), rec = { inuse: !!(flags & 1), dir: !!(flags & 2), no: U.u32(r, 44), name: null, parent: -1, size: -1, runs: null, res: null, ns: 9 };
  var guard = 0;
  while (ao + 8 < r.length && guard++ < 40) {
    var t = U.u32(r, ao), l = U.u32(r, ao + 4); if (t === 0xFFFFFFFF || l < 16 || ao + l > r.length) break;
    if (t === 0x10 && !r[ao + 8]) { var si = ao + U.u16(r, ao + 20); if (si + 16 <= r.length) rec.mtime = Math.max(0, u64(r, si + 8) / 10000 - 11644473600000); }
    if (t === 0x30 && !r[ao + 8]) { var c = ao + U.u16(r, ao + 20), ns = r[c + 65]; if (ns !== 2 && (rec.ns === 9 || ns === 1 || (ns === 3) || rec.ns === 2)) { rec.name = U.utf16le(r, c + 66, r[c + 64] * 2); rec.parent = u48(r, c); rec.ns = ns; } else if (rec.name === null) { rec.name = U.utf16le(r, c + 66, r[c + 64] * 2); rec.parent = u48(r, c); rec.ns = ns; } }
    if (t === 0x80 && r[ao + 9] === 0) { // $DATA không tên
      if (!r[ao + 8]) { var cl = U.u32(r, ao + 16), co = ao + U.u16(r, ao + 20); rec.size = cl; rec.res = r.subarray(co, co + cl); }
      else { rec.size = u64(r, ao + 48); rec.runs = runs(r, ao + U.u16(r, ao + 32), ao + l); }
    }
    ao += l;
  }
  return rec;
}
function readAll(rd, off, len) { var CH = 8 * 1048576, parts = [], p = 0; return (function nx() { if (p >= len) { var o = new Uint8Array(len), q = 0; parts.forEach(function (x) { o.set(x, q); q += x.length; }); return Promise.resolve(o); } var n = Math.min(CH, len - p); return rd(off + p, n).then(function (x) { parts.push(x); p += n; return nx(); }); })(); }
D.extract = function (rd, e) {
  if (e.res) return Promise.resolve(U.copy(e.res));
  if (e.kind === 'ntfs') { var out = new Uint8Array(Math.min(e.size, 2e9)), pos = 0, i = 0; return (function nx() { if (i >= e.runs.length || pos >= out.length) return Promise.resolve(out); var r = e.runs[i++], bytes = Math.min(r.len * e.cb, out.length - pos); if (r.lcn < 0) { pos += bytes; return nx(); } return readAll(rd, e.base + r.lcn * e.cb, bytes).then(function (x) { out.set(x, pos); pos += bytes; return nx(); }); })(); }
  if (e.kind === 'ext') { var o2 = new Uint8Array(Math.min(e.size, 2e9)), ri = 0; return (function nx() { if (ri >= e.runs.length) return Promise.resolve(o2); var r = e.runs[ri++], at = r.l * e.bs; if (at >= o2.length) return nx(); var by = Math.min(r.n * e.bs, o2.length - at); return readAll(rd, e.base + r.p * e.bs, by).then(function (x) { o2.set(x, at); return nx(); }); })(); }
  if (e.kind === 'fat') return readAll(rd, e.off, Math.min(e.size, 2e9)); // giả định liền khối
  return Promise.reject(new Error('không rõ cách đọc'));
};
/* ---- NTFS ---- */
function scanNtfs(rd, base, size, boot, onP, st) {
  var bps = U.u16(boot, 11), spc = boot[13], cb = bps * spc, mft = u64(boot, 0x30), cpr = i8(boot[0x40]), rs = cpr > 0 ? cpr * cb : (1 << -cpr);
  if (!bps || !spc || !rs || rs > 4096 || mft <= 0) return Promise.resolve({ loi: 'tham số NTFS không hợp lý' });
  var from = base + mft * cb, span = Math.min(size - (from), 1 << 30), CH = 8 * 1048576, ents = {}, all = [], pos = 0, seen = 0, miss = 0;
  return (function nx() {
    if (pos >= span || (st.stop && st.stop())) return Promise.resolve({ ents: all, cb: cb, rs: rs, mft: from });
    var n = Math.min(CH, span - pos); onP && onP((base + pos) / size, 'Quét MFT NTFS… ' + Math.round(100 * pos / span) + '%');
    return rd(from + pos, n).then(function (buf) {
      var any = 0;
      for (var o = 0; o + rs <= buf.length; o += rs) {
        if (buf[o] !== 0x46 || buf[o + 1] !== 0x49 || buf[o + 2] !== 0x4C || buf[o + 3] !== 0x45) continue;
        var rec = ntfsRecord(U.copy(buf.subarray(o, o + rs)), 512); if (!rec) continue; any++;
        if (rec.name && rec.no >= 16 && rec.name.charAt(0) !== '$') { rec.kind = 'ntfs'; rec.cb = cb; rec.base = base; ents[rec.no] = rec; all.push(rec); }
        else if (rec.no === 5) ents[5] = rec;
      }
      seen += any; miss = any ? 0 : miss + 1; pos += n; if (miss >= 16 && seen > 0) pos = span; // 128 MB liên tiếp không còn bản ghi
      return nx();
    });
  })().then(function (r) {
    if (!r.ents) return r;
    r.ents.forEach(function (e) { var p = [], cur = e, g = 0; while (cur && g++ < 30) { p.unshift(cur.name); cur = ents[cur.parent]; if (cur && cur.no === 5) break; } e.path = p.join('/'); e.ok = e.parent >= 0; });
    return r;
  });
}
/* ---- FAT ---- */
function lfnChars(e) { var s = ''; [[1, 5], [14, 6], [28, 2]].forEach(function (g) { for (var i = 0; i < g[1]; i++) { var c = U.u16(e, g[0] + i * 2); if (c === 0 || c === 0xFFFF) return; s += String.fromCharCode(c); } }); return s; }
function scanFat(rd, base, size, boot, kind, onP, st) {
  var bps = U.u16(boot, 11), spc = boot[13], rsv = U.u16(boot, 14), nf = boot[16], rootEnt = U.u16(boot, 17), ts = U.u16(boot, 19) || U.u32(boot, 32), fsz = U.u16(boot, 22) || U.u32(boot, 36);
  if (!bps || !spc || !nf || !ts) return Promise.resolve({ loi: 'tham số FAT không hợp lý' });
  var cb = bps * spc, rootSec = Math.ceil(rootEnt * 32 / bps), dataSec = rsv + nf * fsz + rootSec, clusters = Math.floor((ts - dataSec) / spc), dataOff = base + dataSec * bps, ents = [];
  var limit = Math.min(clusters * cb, size - (dataOff - base), 4 * 1073741824), CH = Math.max(cb, Math.floor(8 * 1048576 / cb) * cb), pos = 0;
  var dirs = {}; // cụm thư mục -> {name, parent}: dựng lại đường dẫn thư mục cho file còn thấy tên
  function dirEntries(buf, curCl, isRootFixed) {
    var lfn = [], lfnSum = -1;
    for (var o = 0; o + 32 <= buf.length; o += 32) {
      var e = buf.subarray(o, o + 32), f = e[0]; if (f === 0 && !lfn.length) continue;
      var at = e[11]; if (at === 0x0F) { lfn.unshift(lfnChars(e)); lfnSum = e[13]; continue; }
      if (f === 0 || (at & 0x08) || (e[0] === 0x2E)) { lfn = []; continue; }
      var del = f === 0xE5, nm = U.str(e, 0, 8).replace(/\s+$/, ''), ex = U.str(e, 8, 3).replace(/\s+$/, ''); if (del) nm = '_' + nm.slice(1);
      var okc = /^[\x20-\x7E\u0080-\u00FF]{1,8}$/.test(nm.replace(/_/g, 'a')) && /^[\x20-\x7E]{0,3}$/.test(ex);
      var cl = (U.u16(e, 20) << 16) | U.u16(e, 26), sz = U.u32(e, 28), isDir = !!(at & 0x10), long = lfn.join('');
      var sum = 0; for (var q = 0; q < 11; q++) sum = (((sum & 1) << 7) + (sum >> 1) + e[q]) & 255; if (long && del) { var okc2 = false; for (var cc = 0x20; cc < 0x7F && !okc2; cc++) { var s2 = 0; for (var q2 = 0; q2 < 11; q2++) s2 = (((s2 & 1) << 7) + (s2 >> 1) + (q2 ? e[q2] : cc)) & 255; if (s2 === lfnSum) { okc2 = true; if (!/\.\w{1,4}$/.test(long)) long = long; } } if (!okc2) long = ''; } else if (long && sum !== lfnSum) long = '';
      lfn = [];
      if (isDir && okc && cl >= 2 && cl < clusters + 2 && curCl >= 2 && !dirs[cl]) dirs[cl] = { name: long || (nm + (ex ? '.' + ex : '')), parent: curCl };
      if (!okc || cl < 2 || cl >= clusters + 2 || isDir) continue; if (!isDir && (sz === 0 || sz > (clusters - cl + 2) * cb)) continue;
      ents.push({ kind: 'fat', name: long || (nm + (ex ? '.' + ex : '')), path: long || (nm + (ex ? '.' + ex : '')), dirCl: curCl, size: sz, inuse: !del, off: dataOff + (cl - 2) * cb, ok: !!long || !del, kyTu: !long, mtime: dosNgay(U.u16(e, 24), U.u16(e, 22)), ctime: dosNgay(U.u16(e, 16), U.u16(e, 14)) });
    }
  }
  function looksDir(cl) {
    var good = 0, lim = Math.min(cl.length, 8 * 32);
    for (var q = 0; q < lim; q += 32) {
      var f = cl[q], at = cl[q + 11]; if (f === 0 && at === 0) continue;
      if ((at & 0xC0) || (at !== 0x0F && f !== 0xE5 && f < 0x20 && f !== 0x05) || (at === 0x0F && f !== 0xE5 && (f & 0x3F) > 0x14 || (at === 0x0F && f === 0))) return false;
      if (at === 0x0F) { if (cl[q + 12] !== 0 || cl[q + 26] || cl[q + 27]) return false; good++; continue; }
      var okn = true; for (var k = 0; k < 11; k++) { var ch = cl[q + k]; if (ch < 0x20 && !(k === 0 && (f === 0x05)) || ch === 0x7F || ch === 0x22 || ch === 0x2A || ch === 0x2F || ch === 0x3A || ch === 0x3C || ch === 0x3E || ch === 0x3F || ch === 0x5C || ch === 0x7C) okn = false; }
      if (!okn) return false;
      var cl2 = (U.u16(cl, q + 20) << 16) | U.u16(cl, q + 26); if (!(cl2 === 0 || cl2 >= 2 && cl2 < clusters + 2) || U.u32(cl, q + 28) > 4294967000) return false; good++;
    }
    return good >= 2;
  }
  return (function nx() {
    if (pos >= limit || (st.stop && st.stop())) { ents.forEach(function (en) { var a = [], cur = en.dirCl, g = 0; while (cur && dirs[cur] && g++ < 24) { a.unshift(dirs[cur].name); cur = dirs[cur].parent; } if (a.length) en.path = a.join('/') + '/' + en.name; }); return Promise.resolve({ ents: ents, cb: cb }); }
    var n = Math.min(CH, limit - pos); onP && onP((base + pos) / size, 'Quét thư mục FAT cũ… ' + Math.round(100 * pos / limit) + '%');
    return rd(dataOff + pos, n).then(function (buf) {
      for (var c = 0; c + cb <= buf.length; c += cb) { if (looksDir(buf.subarray(c, c + cb))) dirEntries(buf.subarray(c, c + cb), (pos + c) / cb + 2); }
      pos += n; return nx();
    });
  })();
}
/* ---- exFAT ---- */
function scanExfat(rd, base, size, boot, onP, st) {
  var bps = 1 << boot[108], cb = bps * (1 << boot[109]), heap = U.u32(boot, 88), count = U.u32(boot, 92);
  if (boot[108] < 9 || boot[108] > 12 || boot[109] > 25 || !heap || !count) return Promise.resolve({ loi: 'tham số exFAT không hợp lý' });
  var heapOff = base + heap * bps, limit = Math.min(count * cb, size - (heapOff - base), 8 * 1073741824), CH = Math.max(cb, Math.floor(8 * 1048576 / cb) * cb), pos = 0, ents = [], dirs = {};
  return (function nx() {
    if (pos >= limit || (st.stop && st.stop())) { ents.forEach(function (en) { var a = [], cur = en.dirCl, g = 0; while (cur && dirs[cur] && g++ < 24) { a.unshift(dirs[cur].name); cur = dirs[cur].parent; } if (a.length) en.path = a.join('/') + '/' + en.name; }); return Promise.resolve({ ents: ents, cb: cb }); }
    var n = Math.min(CH, limit - pos); onP && onP((base + pos) / size, 'Quét thư mục exFAT cũ… ' + Math.round(100 * pos / limit) + '%');
    return rd(heapOff + pos, n).then(function (buf) {
      for (var o = 0; o + 64 <= buf.length; o += 32) {
        var t = buf[o]; if (t !== 0x85 && t !== 0x05) continue; var sec = buf[o + 1]; if (sec < 2 || sec > 18 || (buf[o + 32] !== 0xC0 && buf[o + 32] !== 0x40)) continue;
        var isD = !!(U.u16(buf, o + 4) & 0x10), curCl = Math.floor((pos + o) / cb) + 2;
        var nl = buf[o + 32 + 3], fl = buf[o + 32 + 1], cl = U.u32(buf, o + 32 + 20), dl = u64(buf, o + 32 + 24), vdl = u64(buf, o + 32 + 8);
        if (!nl || cl < 2 || cl >= count + 2 || !dl || dl > (count - cl + 2) * cb || vdl > dl) continue;
        var nm = ''; for (var k = 2; k <= sec && o + 32 * (k + 1) <= buf.length; k++) { var q = o + 32 * k, tt = buf[q]; if (tt !== 0xC1 && tt !== 0x41) break; for (var c = 0; c < 15; c++) { var ch = U.u16(buf, q + 2 + c * 2); if (!ch) break; nm += String.fromCharCode(ch); } }
        nm = nm.slice(0, nl); if (nm.length < 1 || /[\x00-\x1F]/.test(nm)) continue;
        if (isD) { if (!dirs[cl]) dirs[cl] = { name: nm, parent: curCl }; continue; }
        ents.push({ kind: 'fat', name: nm, path: nm, dirCl: curCl, size: vdl || dl, inuse: t === 0x85, off: heapOff + (cl - 2) * cb, ok: true, mtime: dosNgay(U.u16(buf, o + 14), U.u16(buf, o + 12)) });
      }
      pos += n; return nx();
    });
  })();
}
/* ---- ext2/3/4 (chỉ đọc; file còn nguyên inode + extent; file đã xóa thường mất extent nên không khôi phục được qua tên) ---- */
function extRuns(rd, blk, bs, base, ib, depth) { // đọc cây extent (độ sâu <= 3), trả về mảng {l, n, p}
  if (U.u16(blk, 0) !== 0xF30A) return Promise.resolve(null);
  var ne = U.u16(blk, 2), dp = U.u16(blk, 6), runs = [], i = 0;
  if (dp === 0) { for (var k = 0; k < ne; k++) { var q = 12 + k * 12, ln = U.u16(blk, q + 4); if (ln > 32768) ln -= 32768; runs.push({ l: U.u32(blk, q), n: ln, p: U.u16(blk, q + 6) * 4294967296 + U.u32(blk, q + 8) }); } return Promise.resolve(runs); }
  if (depth > 3) return Promise.resolve(null);
  var kids = []; for (var j = 0; j < ne; j++) kids.push(U.u16(blk, 12 + j * 12 + 8) * 4294967296 + U.u32(blk, 12 + j * 12 + 4));
  return (function nx() { if (i >= kids.length) return Promise.resolve(runs); return rd(base + kids[i++] * bs, bs).then(function (nb) { return extRuns(rd, nb, bs, base, ib, depth + 1); }).then(function (r) { if (!r) return null; r.forEach(function (x) { runs.push(x); }); return nx(); }); })();
}
function scanExt(rd, base, size, boot, onP, st) {
  return rd(base + 1024, 1024).then(function (sb) {
    var bs = 1024 * Math.pow(2, U.u32(sb, 24)), ipg = U.u32(sb, 40), isz = U.u16(sb, 88) || 128, fdb = U.u32(sb, 20), nb = U.u32(sb, 4), incompat = U.u32(sb, 96), bpg = U.u32(sb, 32), gds = (incompat & 0x80) ? (U.u16(sb, 254) || 64) : 32;
    if (U.u32(sb, 24) > 6 || !ipg || ipg > 262144 || isz < 128 || isz > 1024 || !bpg || (incompat & 0x80) === 0 && false) return { loi: 'tham số ext không hợp lý' };
    var ng = Math.ceil((nb - fdb) / bpg); if (ng < 1 || ng > 65536) return { loi: 'tham số ext không hợp lý' };
    return rd(base + (fdb + 1) * bs, ng * gds).then(function (gd) {
      var inodes = {}, g = 0, dirs = [], total = 0;
      return (function nxg() {
        if (g >= ng || (st.stop && st.stop())) return Promise.resolve();
        var o = g * gds, it = U.u32(gd, o + 8) + ((gds >= 64) ? U.u32(gd, o + 0x28) * 4294967296 : 0); g++;
        onP && onP((base + (it * bs || 0)) / size, 'Quét bảng inode ext… ' + Math.round(100 * g / ng) + '%');
        if (!it || (base + it * bs + ipg * isz) > base + size) return nxg();
        return readAll(rd, base + it * bs, ipg * isz).then(function (tb) {
          var gi = (g - 1) * ipg;
          for (var k = 0; k < ipg; k++) { var q = k * isz, mode = U.u16(tb, q); if (!mode) continue; var no = gi + k + 1, ty = mode & 0xF000;
            if (ty !== 0x8000 && ty !== 0x4000) continue;
            var rec = { no: no, dir: ty === 0x4000, size: U.u32(tb, q + 4) + (ty === 0x8000 ? U.u32(tb, q + 0x6C) * 4294967296 : 0), links: U.u16(tb, q + 0x1A), dtime: U.u32(tb, q + 0x14), ext: (U.u32(tb, q + 0x20) & 0x80000) !== 0, blk: U.copy(tb.subarray(q + 0x28, q + 0x28 + 60)) };
            inodes[no] = rec; if (rec.dir && rec.ext && !rec.dtime) dirs.push(rec); total++; }
          return nxg();
        });
      })().then(function () {
        var names = {}, di = 0; // inode → {name,parent}
        return (function nxd() {
          if (di >= dirs.length || (st.stop && st.stop())) return Promise.resolve();
          var d = dirs[di++]; return extRuns(rd, d.blk, bs, base, 0, 0).then(function (runs) {
            if (!runs) return; var j = 0;
            return (function nr() { if (j >= runs.length) return Promise.resolve(); var r = runs[j++]; if (r.n * bs > 64 * 1048576) return nr(); return rd(base + r.p * bs, r.n * bs).then(function (db) {
              for (var o = 0; o + 8 <= db.length;) { var ino = U.u32(db, o), rl = U.u16(db, o + 4), nl = db[o + 6]; if (rl < 8 || o + rl > db.length) break;
                if (ino && nl) { var nm = U.fromUtf8(db.subarray(o + 8, o + 8 + nl)); if (nm !== '.' && nm !== '..' && !names[ino]) names[ino] = { name: nm, parent: d.no }; }
                o += rl; }
              return nr(); }); })();
          }).then(nxd);
        })().then(function () {
          function pth(no) { var a = [], n = no, c = 0; while (names[n] && c++ < 40) { a.unshift(names[n].name); n = names[n].parent; } return a.join('/'); }
          var ents = [], ks = Object.keys(inodes), ki = 0; 
          return (function nxf() {
            if (ki >= ks.length) return Promise.resolve({ ents: ents, cb: bs });
            var r = inodes[ks[ki++]]; if (r.dir || !r.size || !r.ext || !names[r.no]) return nxf();
            return extRuns(rd, r.blk, bs, base, 0, 0).then(function (runs) {
              if (!runs || !runs.length) return; var ok = runs.every(function (x) { return x.n > 0 && base + (x.p + x.n) * bs <= base + size; }); if (!ok) return;
              ents.push({ kind: 'ext', name: names[r.no].name, path: pth(r.no), size: r.size, inuse: !r.dtime, ok: true, runs: runs, bs: bs, base: base });
            }).then(nxf);
          })();
        });
      });
    });
  });
}
/* ---- tổng hợp ---- */
D.survey = function (rd, size, opts) {
  opts = opts || {}; var st = { stop: opts.stop }, rep = { size: size, parts: [], ghi: [], ents: [], fsTen: {} };
  return rd(0, Math.min(size, 65536)).then(function (head) {
    var P = D.parts(head), cands = [];
    var fs0 = D.fsAt(head); if (fs0 && !P.parts.length) cands.push({ start: 0, size: size, loai: 'không có bảng phân vùng (cả ổ là 1 hệ tệp)' });
    else if (fs0 && P.kieu !== 'GPT') { /* bảng MBR trống nhưng đầu có hệ tệp */ cands.push({ start: 0, size: size, loai: 'đầu ổ có hệ tệp' }); }
    P.parts.forEach(function (p) { if (p.type !== 0xEE && p.type !== 0x05 && p.type !== 0x0F) cands.push(p); });
    rep.kieuBang = P.kieu;
    var probe = cands.length ? Promise.resolve() : (function () { // bảng phân vùng mất: dò chữ ký hệ tệp ở các mốc thường gặp (63 sector, mỗi 1 MiB)
      var offs = [63 * 512], top = Math.min(size, 4 * 1073741824); for (var o = 1048576; o < top; o += 1048576) offs.push(o);
      var i = 0; return (function nx() { if (i >= offs.length || (st.stop && st.stop())) return Promise.resolve(); var o2 = offs[i++]; if (opts.onProg && i % 64 === 0) opts.onProg(o2 / size, 'Dò phân vùng bị mất… ' + U.fmtSize(o2)); return rd(o2, 4096).then(function (bb) { var f = D.fsAt(bb); if (f && f !== 'ext') cands.push({ start: o2, size: size - o2, loai: 'dò lại từ chữ ký (bảng phân vùng đã mất)' }); return nx(); }); })();
    })();
    return probe.then(function () { return finish(); });
    function finish() {
    if (!cands.length) { rep.ghi.push('Không thấy bảng phân vùng hay hệ tệp hợp lệ ở đầu ổ: có thể bị xóa/ghi đè (format sang kiểu khác, xóa phân vùng) hoặc đây không phải ảnh ổ. Dùng chế độ "Cắt tìm theo nội dung" (carving) để tìm file; hoặc TestDisk/DiskGenius để dò lại phân vùng.'); return rep; }
    return cands.reduce(function (pr, p) { return pr.then(function () {
      return rd(p.start, 4096).then(function (bb) {
        var fs = D.fsAt(bb); p.fs = fs; rep.parts.push(p);
        if (!fs) { rep.ghi.push('Phân vùng tại ' + U.fmtSize(p.start) + ' (' + p.loai + ') không có chữ ký hệ tệp: đã bị format kiểu khác hoặc ghi đè phần đầu.'); return; }
        rep.ghi.push('Phân vùng tại ' + U.fmtSize(p.start) + ': hệ tệp ' + fs.toUpperCase() + ', ' + U.fmtSize(p.size) + '.');
        if (fs === 'bitlocker') { rep.ghi.push('⚠ Phân vùng này được MÃ HÓA BẰNG BITLOCKER: không đọc được tên/nội dung file nếu chưa mở khóa. "Cắt tìm theo nội dung" cũng vô ích trên dữ liệu đã mã hóa. Việc nên làm: mở khóa trong Windows (mật khẩu hoặc khóa khôi phục 48 chữ số, thường lưu ở tài khoản Microsoft/ở nơi in hoặc lưu lúc bật BitLocker), rồi quét lại ổ đã mở khóa. Không có khóa thì không ai (kể cả công cụ này) lấy lại được dữ liệu.'); return; }
        var job = fs === 'ntfs' ? scanNtfs(rd, p.start, size, bb, opts.onProg, st) : (fs === 'fat32' || fs === 'fat16') ? scanFat(rd, p.start, size, bb, fs, opts.onProg, st) : fs === 'exfat' ? scanExfat(rd, p.start, size, bb, opts.onProg, st) : fs === 'ext' ? scanExt(rd, p.start, size, bb, opts.onProg, st) : null;
        if (!job) { rep.ghi.push('Hệ tệp ' + fs.toUpperCase() + ': chưa đọc tên file đã xóa, chỉ dùng được "Cắt tìm theo nội dung".'); return; }
        return job.then(function (r) { if (r.loi) { rep.ghi.push(r.loi); return; } r.ents.forEach(function (e) { e.phan = p; rep.ents.push(e); }); rep.ghi.push('  → thấy ' + r.ents.length + ' file có tên ở phần ' + (fs === 'ntfs' ? 'MFT' : 'thư mục') + (fs === 'ext' ? ' (chỉ file còn nguyên; ext xóa file là xóa luôn bảng vị trí dữ liệu nên file đã xóa phải dùng "Cắt tìm theo nội dung")' : ' cũ (kể cả đã xóa/đã bị format).')); });
      });
    }); }, Promise.resolve()).then(function () { return KP.rawThe ? KP.rawThe.danhDau(rd, rep) : rep; }).then(function () {
      rep.ents = rep.ents.filter(function (e) { return !e.dir && e.size > 0; }); var live = rep.ents.filter(function (e) { return e.inuse; }).length; rep.dem = { tong: rep.ents.length, daXoa: rep.ents.length - live, conGhi: live };
      return rep;
    });
    }
  });
};
D.nodeReader = function (buf) { return function (o, n) { return Promise.resolve(new Uint8Array(buf.buffer, buf.byteOffset + Math.min(o, buf.length), Math.max(0, Math.min(n, buf.length - o)))); }; };
D.fileReader = function (f) { return function (o, n) { return f.slice(o, o + n).arrayBuffer().then(function (x) { return new Uint8Array(x); }); }; };
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

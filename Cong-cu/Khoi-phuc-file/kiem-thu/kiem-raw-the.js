#!/usr/bin/env node
/* Kiểm engine/83-raw-the.js: RAW GIẢ (đúng cấu trúc TIFF/BMFF/RAF, dữ liệu cảm biến là byte ngẫu nhiên, KHÔNG phải file máy ảnh thật),
   thẻ FAT32 thật (mkfs.vfat + mtools) và exFAT (mkfs.exfat, ghi mục bằng mã ở đây, fsck.exfat xác nhận), xóa / format nhanh / ghi đè.
   Dùng: node kiem-raw-the.js [thư mục mẫu RAW thật] (tùy chọn: kiểm thêm file thật nếu có). Cần python3+PIL, mkfs.vfat, mtools, mkfs.exfat. */
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto'), os = require('os');
var KP = require('../cli/nap.js')();
var D = fs.mkdtempSync(path.join(os.tmpdir(), 'kp-raw-'));
var sha = function (b) { return crypto.createHash('sha256').update(b).digest('hex'); };
var loi = 0; function mong(c, m) { if (!c) { loi++; console.log('  ✗ ' + m); } }
function run(c, a, env) { return cp.execFileSync(c, a, { stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { MTOOLS_SKIP_CHECK: '1' }, env) }).toString(); }

/* --- JPEG thật làm ảnh xem trước --- */
run('python3', ['-I', '-c', "import random,sys\nfrom PIL import Image\nfor i,(w,h) in enumerate([(1620,1080),(160,120),(640,424)]):\n  for k in range(12):\n    random.seed(i*100+k)\n    Image.frombytes('RGB',(w//4,h//4),random.randbytes((w//4)*(h//4)*3)).resize((w,h)).save('%s/j%d-%d.jpg'%(sys.argv[1],i,k),quality=85)", D]);
var J = function (i, k) { return fs.readFileSync(D + '/j' + i + '-' + k + '.jpg'); };
var seed = 7; function rnd(n) { var b = Buffer.alloc(n); for (var i = 0; i < n; i += 4) { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; b.writeUInt32LE(seed, Math.min(i, n - 4)); } return b; }

/* --- dựng TIFF: ifds = [{tags:[[tag,type,value]], next}] ; value: số, mảng, chuỗi, Buffer(blob) hoặc {ref:tên} --- */
function tiffFile(o) {
  var le = !o.be, parts = [], at = o.head || 8, chunks = {};
  function put(buf) { var p = at; parts.push([p, buf]); at = p + buf.length + (buf.length & 1); return p; }
  (o.data || []).forEach(function (d) { chunks[d[0]] = { off: put(d[1]), len: d[1].length }; });
  var W16 = function (b, v, p) { le ? b.writeUInt16LE(v, p) : b.writeUInt16BE(v, p); }, W32 = function (b, v, p) { le ? b.writeUInt32LE(v >>> 0, p) : b.writeUInt32BE(v >>> 0, p); };
  function ifd(tags, next) {
    var b = Buffer.alloc(2 + tags.length * 12 + 4); W16(b, tags.length, 0);
    tags.sort(function (a, c) { return a[0] - c[0]; }).forEach(function (t, k) {
      var p = 2 + k * 12, ty = t[1], v = t[2], data;
      if (v && v.off !== undefined) v = chunks[v.off].off; else if (v && v.len !== undefined && typeof v.len === 'string') v = chunks[v.len].len;
      else if (v && v.blob) { W16(b, t[0], p); W16(b, ty, p + 2); W32(b, chunks[v.blob].len, p + 4); W32(b, chunks[v.blob].off, p + 8); return; }
      if (typeof v === 'string') data = Buffer.from(v + '\0', 'latin1');
      else { var a = [].concat(v), sz = ty === 3 ? 2 : ty === 1 ? 1 : 4; data = Buffer.alloc(a.length * sz); a.forEach(function (x, j) { ty === 3 ? W16(data, x, j * 2) : ty === 1 ? data.writeUInt8(x, j) : W32(data, x, j * 4); }); }
      W16(b, t[0], p); W16(b, ty, p + 2); W32(b, data.length / (ty === 3 ? 2 : ty === 4 ? 4 : 1), p + 4);
      if (data.length <= 4) data.copy(b, p + 8); else W32(b, put(data), p + 8);
    });
    W32(b, next || 0, b.length - 4); return put(b);
  }
  var first = o.build(ifd, chunks);
  var out = Buffer.alloc(at); parts.forEach(function (p) { p[1].copy(out, p[0]); });
  out.write(le ? 'II' : 'MM', 0, 'latin1'); W16(out, o.magic || 42, 2); W32(out, first, 4); if (o.cr2) out.write('CR\x02\x00', 8, 'latin1');
  return out;
}
var NGAY = function (k) { return '2025:03:' + ('0' + (k + 1)).slice(-2) + ' 1' + (k % 10) + ':20:30'; };
var sensorOf = {};
/* mỗi hàm trả {b, xem (JPEG lớn nhất), camOff, camLen} */
function generic(kind, k, make, model, n, o) {
  var big = J(0, k), thumb = J(1, k), raw = rnd(n), nd = NGAY(k), data = [['th', thumb], ['big', big], ['raw', raw]];
  var b = tiffFile({ be: o.be, magic: o.magic, head: 8, data: data, build: function (ifd) {
    var exif = ifd([[0x9003, 2, nd]]);
    var subRaw = ifd([[256, 4, 6000], [257, 4, 4000], [259, 3, o.comp || 1], [262, 3, 32803], [273, 4, { off: 'raw' }], [279, 4, n]]);
    var subPre = ifd([[513, 4, { off: 'big' }], [514, 4, big.length]]);
    var t0 = [[271, 2, make], [272, 2, model], [306, 2, nd], [273, 4, { off: 'th' }], [279, 4, thumb.length], [330, 4, [subRaw, subPre]], [34665, 4, exif]];
    if (o.dng) t0.push([0xC612, 1, [1, 4, 0, 0]]);
    return ifd(t0);
  } });
  return { b: b, xem: big, camLen: n, camOff: b.indexOf(raw.subarray(0, 64)) };
}
function cr2(k) {
  var big = J(0, k), thumb = J(1, k), raw = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xC3, 0, 14]), rnd(900000)]), nd = NGAY(k);
  var b = tiffFile({ cr2: true, head: 16, data: [['big', big], ['th', thumb], ['raw', raw]], build: function (ifd) {
    var exif = ifd([[0x9003, 2, nd]]); var i3 = ifd([[259, 3, 6], [273, 4, { off: 'raw' }], [279, 4, raw.length]]); var i1 = ifd([[513, 4, { off: 'th' }], [514, 4, thumb.length]], i3);
    return ifd([[271, 2, 'Canon'], [272, 2, 'Canon EOS 5D Mark IV'], [273, 4, { off: 'big' }], [279, 4, big.length], [34665, 4, exif]], i1);
  } });
  return { b: b, xem: big, camOff: b.indexOf(raw.subarray(0, 64)), camLen: raw.length };
}
function rw2(k) {
  var big = J(0, k), raw = rnd(800000);
  var b = tiffFile({ magic: 0x55, head: 24, data: [['big', big], ['raw', raw]], build: function (ifd) {
    var exif = ifd([[0x9003, 2, NGAY(k)]]); return ifd([[0x2E, 7, { blob: 'big' }], [0x118, 4, { off: 'raw' }], [271, 2, 'Panasonic'], [272, 2, 'DC-S5'], [34665, 4, exif]]);
  } });
  // dữ liệu cảm biến nằm cuối file (như RW2 thật): chép lại ra đuôi
  var p = b.indexOf(raw.subarray(0, 64)), all = Buffer.concat([b, raw]); b.fill(0, p, p + raw.length);
  var le = all.readUInt32LE(4), c = all.readUInt16LE(le); for (var q = 0; q < c; q++) if (all.readUInt16LE(le + 2 + q * 12) === 0x118) all.writeUInt32LE(b.length, le + 2 + q * 12 + 8);
  return { b: all, xem: big, camOff: b.length, camLen: raw.length };
}
function raf(k) {
  var j = J(0, k), app1 = tiffFile({ build: function (ifd) { var ex = ifd([[0x9003, 2, NGAY(k)]]); return ifd([[271, 2, 'FUJIFILM'], [272, 2, 'X-T4'], [34665, 4, ex]]); } });
  var seg = Buffer.concat([Buffer.from([0xFF, 0xE1, 0, 0]), Buffer.from('Exif\0\0', 'latin1'), app1]); seg.writeUInt16BE(seg.length - 2, 2);
  var big = Buffer.concat([j.subarray(0, 2), seg, j.subarray(2)]), raw = rnd(700000), meta = rnd(2000);
  var h = Buffer.alloc(148); h.write('FUJIFILMCCD-RAW 0201FF389501X-T4', 0, 'latin1');
  var jo = 148, mo = jo + big.length, co = mo + meta.length;
  [[84, jo], [88, big.length], [92, mo], [96, meta.length], [100, co], [104, raw.length]].forEach(function (x) { h.writeUInt32BE(x[1], x[0]); });
  return { b: Buffer.concat([h, big, meta, raw]), xem: big, camOff: co, camLen: raw.length };
}
function box(t) { var body = Buffer.concat([].slice.call(arguments, 1)), h = Buffer.alloc(8); h.writeUInt32BE(body.length + 8, 0); h.write(t, 4, 'latin1'); return Buffer.concat([h, body]); }
function cr3(k) {
  var full = J(0, k), pre = J(2, k), th = J(1, k), raw = rnd(1000000);
  var c1 = tiffFile({ build: function (ifd) { return ifd([[271, 2, 'Canon'], [272, 2, 'Canon EOS R5'], [306, 2, NGAY(k)]]); } });
  var c2 = tiffFile({ build: function (ifd) { return ifd([[0x9003, 2, NGAY(k)]]); } });
  var ftyp = box('ftyp', Buffer.from('crx \0\0\0\x01crx isom', 'latin1'));
  var moov = box('moov', box('uuid', rnd(16), box('CMT1', c1), box('CMT2', c2), box('THMB', Buffer.alloc(16), th)));
  var prvw = box('uuid', rnd(16), box('PRVW', Buffer.alloc(16), pre)), mdat = box('mdat', full, raw);
  var b = Buffer.concat([ftyp, moov, prvw, mdat]);
  return { b: b, xem: full, camOff: b.length - raw.length, camLen: raw.length };
}
var MAU = [
  ['NEF', 'nef', generic('nef', 0, 'NIKON CORPORATION', 'NIKON Z 6', 900000, { be: true, comp: 34713 }), 'NIKON_Z_6'],
  ['ARW', 'arw', generic('arw', 1, 'SONY', 'ILCE-7M3', 1100000, { comp: 32767 }), 'ILCE-7M3'],
  ['DNG', 'dng', generic('dng', 2, 'Google', 'Pixel 8', 700000, { dng: true }), 'Pixel_8'],
  ['PEF', 'pef', generic('pef', 3, 'PENTAX', 'PENTAX K-3', 600000, { be: true, comp: 65535 }), 'PENTAX_K-3'],
  ['CR2', 'cr2', cr2(4), 'Canon_EOS_5D_Mark_IV'],
  ['ORF', 'orf', generic('orf', 5, 'OLYMPUS CORPORATION', 'E-M1MarkII', 800000, { magic: 0x4F52 }), 'E-M1MarkII'],
  ['RW2', 'rw2', rw2(6), 'DC-S5'],
  ['RAF', 'raf', raf(7), 'X-T4'],
  ['CR3', 'cr3', cr3(8), 'Canon_EOS_R5']
].map(function (m, k) { return { ten: 'IMG_' + (1000 + k) + '.' + m[1].toUpperCase(), ext: m[1], model: m[3], b: m[2].b, xem: m[2].xem, camOff: m[2].camOff, camLen: m[2].camLen, sha: sha(m[2].b), shaXem: sha(m[2].xem), ngay: '202503' + ('0' + (k + 1)).slice(-2) }; });
var XEM = {}; MAU.forEach(function (m) { XEM[m.shaXem] = m; });
MAU.forEach(function (m) { fs.writeFileSync(D + '/' + m.ten, m.b); });
var SHA = {}; MAU.forEach(function (m) { SHA[m.sha] = m; });

/* --- quét ảnh bằng carve: thống kê. goc: tập "vị trí thật" của từng file trong ảnh --- */
function quet(img, nhan) {
  var u = new Uint8Array(img), truoc = sha(img), res = KP.carve(u, { minKB: 1 }), r = { dung: {}, xem: {}, sai: [], res: res };
  res.forEach(function (x) {
    if (/^(raw|raf|orf|rw2|cr3)$/.test(x.loai)) {
      var f = KP.carveExtract(u, x), m = SHA[sha(Buffer.from(f.bytes))];
      if (m) { r.dung[m.ext] = x; mong(f.name.slice(-m.ext.length - 1) === '.' + m.ext, nhan + ' đuôi ' + m.ext + ' → ' + f.name); mong(f.name.indexOf('tim-duoc-' + m.ngay + '-1') === 0 && f.name.indexOf(m.model) > 0, nhan + ' tên ' + f.name); }
      else if (!x.uocLuong && !x.biDe) r.sai.push(x.loai + '@' + x.offset + ':' + x.length); // báo lành mà sai nội dung
    }
    if (x.xem) { var mx = XEM[sha(img.subarray(x.xem.off, x.xem.off + x.xem.len))]; if (mx) r.xem[mx.ext] = x; else r.sai.push('JPEG nhúng lạ @' + x.xem.off); }
  });
  mong(sha(img) === truoc, nhan + ': mảng vào bị sửa');
  mong(!r.sai.length, nhan + ' nhận sai: ' + r.sai.join(', '));
  return r;
}
var dem = function (o) { return Object.keys(o).length; };
async function theoTen(img) {
  var rd = KP.disk.nodeReader(img), rep = await KP.disk.survey(rd, img.length), o = { rep: rep, dung: {}, sai: [], nhan: {} };
  for (var e of rep.ents) { var m = MAU.filter(function (x) { return x.ten === e.name || x.ten.slice(1) === e.name.slice(1); })[0]; if (!m) continue; var got = sha(Buffer.from(await KP.disk.extract(rd, e))); if (got === m.sha) { o.dung[m.ext] = 1; if (e.ghiChu) o.sai.push(m.ext + ' đúng mà bị gắn "' + e.ghiChu + '"'); } else if (e.ghiChu) o.nhan[m.ext] = e.ghiChu; else o.sai.push(m.ext + ' sai nội dung mà không gắn nhãn'); }
  return o;
}

/* --- FAT32 --- */
function fat32() {
  var p = D + '/fat.img'; fs.writeFileSync(p, ''); fs.truncateSync(p, 80 * 1048576); run('mkfs.vfat', ['-F', '32', '-s', '2', p]);
  MAU.forEach(function (m) { run('mcopy', ['-i', p, D + '/' + m.ten, '::' + m.ten]); });
  return p;
}
/* --- exFAT: mkfs thật + ghi mục/bitmap theo đặc tả --- */
function exfat() {
  var p = D + '/ex.img'; fs.writeFileSync(p, ''); fs.truncateSync(p, 64 * 1048576); run('mkfs.exfat', ['-c', '4096', p]);
  var img = fs.readFileSync(p), bps = 1 << img[108], cb = bps << img[109], heap = img.readUInt32LE(88) * bps, fatOff = img.readUInt32LE(80) * bps, root = img.readUInt32LE(96);
  var cl = function (c) { return heap + (c - 2) * cb; }, ro = cl(root), bm = 0;
  for (var o = ro; o < ro + cb; o += 32) if (img[o] === 0x81) bm = cl(img.readUInt32LE(o + 20));
  var used = function (c) { return !!(img[bm + ((c - 2) >> 3)] & (1 << ((c - 2) & 7))); }, set = function (c, v) { var i = bm + ((c - 2) >> 3), m = 1 << ((c - 2) & 7); v ? img[i] |= m : img[i] &= ~m; };
  var next = 2; while (used(next)) next++;
  var slot = ro; while (img[slot]) slot += 32;
  var ents = {};
  function them(name, data, at) {
    var n = Math.ceil(data.length / cb), c = at || next; if (!at) next += n;
    data.copy(img, cl(c)); for (var k = 0; k < n; k++) set(c + k, 1);
    var ne = Math.ceil(name.length / 15), e = Buffer.alloc(32 * (2 + ne));
    e[0] = 0x85; e[1] = 1 + ne; e.writeUInt16LE(0x20, 4);
    e[32] = 0xC0; e[33] = 3; e[35] = name.length; var h = 0; Buffer.from(name.toUpperCase(), 'utf16le').forEach(function (x) { h = (((h & 1) << 15) | (h >>> 1)) + x & 0xFFFF; }); e.writeUInt16LE(h, 36);
    e.writeUInt32LE(data.length, 40); e.writeUInt32LE(c, 52); e.writeUInt32LE(data.length, 56);
    for (var q = 0; q < ne; q++) { e[64 + 32 * q] = 0xC1; Buffer.from(name.slice(q * 15, q * 15 + 15), 'utf16le').copy(e, 66 + 32 * q); }
    var s = 0; for (var i = 0; i < e.length; i++) if (i !== 2 && i !== 3) s = (((s & 1) << 15) | (s >>> 1)) + e[i] & 0xFFFF; e.writeUInt16LE(s, 2);
    e.copy(img, slot); ents[name] = { at: slot, len: e.length, c: c, n: n }; slot += e.length;
  }
  return { img: img, them: them, xoa: function (name) { var x = ents[name]; for (var q = 0; q < x.len; q += 32) img[x.at + q] &= 0x7F; for (var k = 0; k < x.n; k++) set(x.c + k, 0); }, ents: ents, cb: cb, cl: cl, fsck: function () { fs.writeFileSync(p, img); return run('fsck.exfat', ['-n', p]); } };
}

(async function () {
  console.log('Mẫu GIẢ: ' + MAU.map(function (m) { return m.ext + ' ' + Math.round(m.b.length / 1024) + 'KB'; }).join(', '));
  for (var he of ['FAT32', 'exFAT']) {
    var img, fmt, ex;
    if (he === 'FAT32') {
      var p = fat32(); MAU.forEach(function (m) { run('mdel', ['-i', p, '::' + m.ten]); }); img = fs.readFileSync(p);
      run('mkfs.vfat', ['-F', '32', '-s', '2', p]); fmt = fs.readFileSync(p);
    } else {
      ex = exfat(); MAU.forEach(function (m) { ex.them(m.ten, m.b); }); var ck = ex.fsck(); mong(/clean/.test(ck), 'fsck.exfat: ' + ck);
      MAU.forEach(function (m) { ex.xoa(m.ten); }); img = Buffer.from(ex.img);
      var p2 = D + '/ex2.img'; fs.writeFileSync(p2, img); run('mkfs.exfat', ['-c', '4096', p2]); fmt = fs.readFileSync(p2);
    }
    var t = await theoTen(img); mong(!t.sai.length, he + ' theo tên: ' + t.sai.join(', '));
    var c = quet(img, he + ' xóa'), c2 = quet(fmt, he + ' format');
    console.log(he + ' đã xóa: theo tên khớp SHA-256 ' + dem(t.dung) + '/9; cắt tìm khớp ' + dem(c.dung) + '/9; JPEG xem trước đúng ' + dem(c.xem) + '/9');
    console.log(he + ' format nhanh: cắt tìm khớp ' + dem(c2.dung) + '/9; JPEG ' + dem(c2.xem) + '/9 (chưa khớp: ' + MAU.filter(function (m) { return !c2.dung[m.ext]; }).map(function (m) { return m.ext; }) + ')');
    mong(dem(c.xem) === 9 && dem(c2.xem) === 9, he + ' thiếu JPEG');
    MAU.forEach(function (m) { if (m.ext !== 'rw2') mong(c.dung[m.ext] && c2.dung[m.ext] && t.dung[m.ext], he + ' không khớp ' + m.ext); });
  }

  /* --- ghi đè giữa chừng: ảnh mới của máy (JPEG có Exif) viết đè từ ranh giới cụm trong vùng cảm biến (mô phỏng bằng ghi thẳng vào ảnh thẻ) --- */
  var moi = Buffer.concat([J(2, 11).subarray(0, 2), Buffer.from('ffe1000a457869660000ffff', 'hex'), J(2, 11).subarray(2)]);
  var base = fs.readFileSync(fat32()), nDe = 0, nXem = 0, nNhan = 0;
  MAU.forEach(function (m) {
    var img = Buffer.from(base), at = img.indexOf(m.b.subarray(0, 4096)), de = at + Math.ceil((m.camOff + m.camLen / 2) / 1024) * 1024; mong(at > 0, 'không thấy ' + m.ext);
    moi.copy(img, de);
    var r = quet(img, 'đè ' + m.ext), x = r.res.filter(function (q) { return q.offset === at; })[0];
    if (m.ext === 'rw2') { mong(x && x.length === de - at && x.uocLuong && x.xem, 'đè rw2: ' + (x && x.length)); return; } // không ghi độ dài: chỉ cắt đúng chỗ, không kết luận được hỏng
    if (x && x.biDe && x.length === de - at && /bi-de/.test(x.ten)) nNhan++; else mong(false, 'đè ' + m.ext + ' không báo đúng: ' + JSON.stringify(x && { l: x.length, mong: de - at, b: x.biDe }));
    if (r.xem[m.ext] && /chi-con-JPEG/.test(r.xem[m.ext].xem.ten)) nXem++; else mong(false, 'đè ' + m.ext + ' mất JPEG');
    mong(r.res.some(function (q) { return q.offset === de; }), 'đè ' + m.ext + ': không tìm được ảnh mới'); nDe++;
    // xóa trắng một đoạn giữa dữ liệu cảm biến
    var z = Buffer.from(base); z.fill(0, at + m.camOff + 100000, at + m.camOff + 250000);
    var y = quet(z, 'trắng ' + m.ext).res.filter(function (q) { return q.offset === at; })[0]; mong(y && y.biDe, 'vùng trắng ' + m.ext + ' không báo');
  });
  console.log('Ghi đè giữa dữ liệu cảm biến: báo đúng chỗ ' + nNhan + '/' + nDe + ', vẫn rút được JPEG ' + nXem + '/' + nDe);

  /* --- chụp đè thật sự qua hệ tệp: file mới chiếm cụm của file đã xóa --- */
  var pf = fat32(), dai = MAU[0];
  var free = function () { return +/([\d ]+) bytes free/.exec(run('mdir', ['-i', pf, '::']))[1].replace(/ /g, ''); };
  fs.writeFileSync(D + '/day.bin', Buffer.alloc(free() - 4096, 0x11)); run('mcopy', ['-i', pf, D + '/day.bin', '::DAY.BIN']);
  run('mdel', ['-i', pf, '::' + dai.ten]); run('mdel', ['-i', pf, '::' + MAU[1].ten]);
  fs.writeFileSync(D + '/moi.jpg', Buffer.concat([moi, Buffer.alloc(dai.b.length + MAU[1].b.length - 8192 - moi.length, 0x22)])); run('mcopy', ['-i', pf, D + '/moi.jpg', '::MOI.JPG']);
  var t3 = await theoTen(fs.readFileSync(pf)); mong(!t3.sai.length, 'FAT32 chụp đè: ' + t3.sai.join(', '));
  console.log('FAT32 chụp đè (mtools): ' + JSON.stringify(t3.nhan));
  mong(t3.nhan.arw && !t3.dung.arw, 'FAT32 chưa gắn nhãn file bị chiếm cụm'); // mục thư mục của NEF đã bị MOI.JPG dùng lại (đúng như máy thật)
  var e2 = exfat(); MAU.forEach(function (m) { e2.them(m.ten, m.b); }); e2.xoa(dai.ten); e2.xoa(MAU[1].ten);
  e2.them('MOI.JPG', fs.readFileSync(D + '/moi.jpg'), e2.ents[dai.ten].c);
  var t4 = await theoTen(e2.img); mong(!t4.sai.length, 'exFAT chụp đè: ' + t4.sai.join(', '));
  console.log('exFAT chụp đè: ' + JSON.stringify(t4.nhan));
  mong(t4.nhan[dai.ext] && t4.nhan.arw, 'exFAT chưa gắn nhãn');

  /* --- không nhận sai: rác ngẫu nhiên, TIFF thường (không phải RAW) --- */
  var tif = tiffFile({ data: [['d', rnd(50000)]], build: function (ifd) { return ifd([[256, 4, 100], [271, 2, 'NIKON CORPORATION'], [273, 4, { off: 'd' }], [279, 4, 50000]]); } });
  var nen = Buffer.concat([rnd(20 * 1048576), Buffer.alloc(4096), tif, rnd(100000)]), rn = KP.carve(new Uint8Array(nen), { minKB: 1 });
  var lat = rn.filter(function (x) { return x.duoi || x.xem; }); mong(!lat.length, 'nhận sai trên rác/TIFF thường: ' + JSON.stringify(lat));
  console.log('Rác 20 MB + TIFF scan thường: nhận sai ' + lat.length);

  /* --- file thật (nếu đưa thư mục) --- */
  var that = process.argv[2];
  if (that) fs.readdirSync(that).forEach(function (f) {
    var b = fs.readFileSync(path.join(that, f)), img = Buffer.concat([Buffer.alloc(8192), b, Buffer.alloc(65536)]), x = KP.carve(new Uint8Array(img), { minKB: 1 }).filter(function (q) { return q.offset === 8192; })[0];
    console.log('THẬT ' + f + ': ' + (x ? x.duoi + ' dài ' + x.length + '/' + b.length + ' ' + x.tenMay + (x.xem ? ' JPEG ' + x.xem.w + '×' + x.xem.h : ' không JPEG') + ' ' + (x.ghiChu || '') : 'không nhận'));
  });
  if (process.env.GIU) console.log('Giữ thư mục thử: ' + D); else fs.rmSync(D, { recursive: true, force: true });
  console.log(loi ? 'LỖI: ' + loi : 'ĐẠT'); process.exit(loi ? 1 : 0);
})();

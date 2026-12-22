#!/usr/bin/env node
/* Kiểm riêng PSD/PSB nhiều layer. Dùng: python3 kiem-thu/tao-mau-psd.py /tmp/kp-psd-mau && node kiem-thu/kiem-psd.js [thư mục mẫu] [thư mục ra] [hạt]
   Kiểm: mẫu lành; cắt 20 vị trí rải đều; đổi byte ngẫu nhiên (hạt cố định); sai phiên bản; sai độ dài khối; hỏng giữa layer.
   Mỗi bản sửa .psd/.psb được mở lại bằng ImageMagick (identify: số layer) và so điểm ảnh ảnh gộp với bản gốc khi đủ layer. SHA-256 đầu vào trước/sau. */
var fs = require('fs'), path = require('path'), cp = require('child_process');
var KP = require('../cli/nap.js')(), U = KP.util;
var mau = process.argv[2] || '/tmp/kp-psd-mau', ra = process.argv[3] || '/tmp/kp-psd-ra', seed = +(process.argv[4] || 20261222);
fs.mkdirSync(ra, { recursive: true });
var rnd = (function (s) { return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })(seed);
var tot = 0, ok = 0, loi = [], st = { psd: 0, mergedExact: 0, mergedChecked: 0, png: 0, fullKeep: 0, partial: 0, none: 0, thumbOnly: 0 };
function run(cmd, args) { return cp.spawnSync(cmd, args, { encoding: 'utf8' }); }
function psdTools(f) { var r = run('python3', ['-I', '-c', 'import sys,json\ntry:\n from psd_tools import PSDImage\nexcept Exception:\n print(json.dumps("thieu")); sys.exit()\ntry:\n p=PSDImage.open(sys.argv[1]); n=len(list(p.descendants())); p.composite(); print(json.dumps({"n":n,"ok":True}))\nexcept Exception as e:\n print(json.dumps({"n":-1,"ok":False,"err":repr(e)[:150]}))', f]); try { var j = JSON.parse(r.stdout.trim()); return j === 'thieu' ? 'thiếu' : j; } catch (e) { return null; } }
function layersOf(f) { var r = run('identify', [f]); if (r.status !== 0) return -1; return r.stdout.trim().split('\n').length - 1; }
function sameAsPng(f, dung) { var t = '/tmp/kp-psd-cmp.png', r = run('convert', [f + '[0]', '-depth', '8', t]); if (r.status !== 0) return null; var c = run('compare', ['-metric', 'AE', '-fuzz', '1.5%', t, dung, 'null:']); var n = parseInt((c.stderr || '').trim(), 10); return isNaN(n) ? null : n; }
function chk(id, bytes, name, opts) {
  opts = opts || {}; tot++; var why = [], before = U.sha256(bytes), copy = new Uint8Array(bytes), a, rep;
  try { a = KP.analyze(copy, name); rep = KP.repair(copy, name, a); } catch (e) { loi.push(id + ': NÉM LỖI ' + e.message); console.log('LỖI ' + id + ' ném lỗi: ' + e.stack.split('\n')[0]); return; }
  if (U.sha256(copy) !== before) why.push('đầu vào BỊ SỬA');
  if (opts.tot && a.suckhoe !== 'tot') why.push('mẫu lành mà báo ' + a.suckhoe);
  if (opts.tot && rep.length) why.push('mẫu lành mà ra file sửa');
  if (opts.hong && a.suckhoe === 'tot') why.push('hỏng mà báo tốt');
  var info = [];
  rep.forEach(function (o, i) {
    var fn = path.join(ra, id + '__' + o.name); fs.writeFileSync(fn, o.bytes);
    if (/\.ps[db]$/.test(o.name)) {
      st.psd++; var n = layersOf(fn); if (n < 0) why.push('IM không mở ' + o.name); else {
        info.push('IM ' + n + ' layer');
        if (opts.layers !== undefined && n < 0) why.push('thiếu layer');
        if (a.ctx.psd && a.ctx.psd.lay) { var L0 = a.ctx.psd.lay.layers, want = L0.filter(function (l) { return (l.status === 'tron' || l.partRows) && l.w > 0 && l.h > 0; }).length; if (n !== want) why.push('IM thấy ' + n + ' layer ≠ ' + want + ' layer đọc trọn'); var pt = psdTools(fn); if (pt && pt !== 'thiếu') { var wantPt = L0.filter(function (l) { return l.lsct !== 3; }).length; if (pt.n !== wantPt) why.push('psd-tools thấy ' + pt.n + ' layer ≠ ' + wantPt + ' mong đợi'); if (!pt.ok) why.push('psd-tools không dựng được: ' + pt.err); info.push('psd-tools ' + pt.n); } }
        if (opts.dung) { var d = sameAsPng(fn, opts.dung); st.mergedChecked++; if (d !== null && d <= 30) st.mergedExact++; else if (opts.nguyen) why.push('ảnh gộp lệch ' + d + ' điểm'); info.push('lệch ' + d + ' điểm'); }
      }
      if (o.tin > 85) why.push('tin cậy PSD quá cao ' + o.tin);
      if (a.ctx.psd && a.ctx.psd.lay && a.ctx.psd.lay.nGood < a.ctx.psd.lay.count && o.tin > 60) why.push('mất layer mà tin ' + o.tin);
    } else if (/\.png$/.test(o.name)) { st.png++; if (run('identify', [fn]).status !== 0) why.push('PNG hỏng ' + o.name); }
    if (/thu-nho/.test(o.name) && o.tin > 45) why.push('thumbnail tin cao ' + o.tin);
    if (/dung-lai/.test(o.name) && /anh-gop\.png/.test(rep.map(function (x) { return x.name; }).join(' ')) && o.tin >= 90) why.push('ảnh dựng lại tin ≥ gốc');
  });
  if (!rep.length) st.none++;
  if (opts.coPsd && !rep.some(function (o) { return /\.ps[db]$/.test(o.name); })) why.push('mong có PSD sửa nhưng không có');
  var good = !why.length; if (good) ok++; else loi.push(id + ': ' + why.join('; '));
  console.log((good ? 'ĐẠT ' : 'LỖI ') + id + ' → ' + a.suckhoe + ' | ' + rep.map(function (o) { return o.name.replace(/^.*?\./, '') + ' ' + o.tin + '%'; }).join(', ') + (info.length ? ' | ' + info.join(', ') : '') + (why.length ? ' !! ' + why.join('; ') : ''));
  return { a: a, rep: rep };
}
var names = ['da-layer.psd', 'da-layer-raw.psd', 'da-layer.psb', 'da-layer-16.psd', 'da-layer-nhom.psd', 'da-layer-nhom-an.psd'];
names.forEach(function (nm) {
  var src = path.join(mau, nm); if (!fs.existsSync(src)) { console.log('thiếu mẫu ' + nm); return; }
  var orig = new Uint8Array(fs.readFileSync(src)), dung = src.replace(/\.[^.]+$/, '.dung.png'), pre = nm.replace(/\./g, '_');
  chk(pre + '-lanh', orig, nm, { tot: true });
  // 20 vị trí cắt rải đều
  for (var i = 1; i <= 20; i++) { var at = Math.floor(orig.length * i / 21); chk(pre + '-cat' + i, orig.subarray(0, at), nm, { hong: true, dung: dung }); }
  // đổi byte ngẫu nhiên (hạt cố định)
  for (var j = 0; j < 20; j++) { var c = new Uint8Array(orig), k = 1 + Math.floor(rnd() * 6); for (var q = 0; q < k; q++) c[Math.floor(rnd() * c.length)] = Math.floor(rnd() * 256); chk(pre + '-byte' + j, c, nm, { dung: dung }); }
});
// ca đặc biệt trên PSD 8 bit và PSB
function setb(b, o, v) { var c = new Uint8Array(b); for (var i = 0; i < v.length; i++) c[o + i] = v[i]; return c; }
['da-layer.psd', 'da-layer.psb'].forEach(function (nm) {
  var src = path.join(mau, nm); if (!fs.existsSync(src)) return; var o = new Uint8Array(fs.readFileSync(src)), dung = src.replace(/\.[^.]+$/, '.dung.png'), big = nm.slice(-1) === 'b', pre = nm.replace(/\./g, '_');
  var P = KP.analyze(new Uint8Array(o), nm).ctx.psd, lmS = P.lmStart - (big ? 8 : 4), liS = P.lmStart;
  chk(pre + '-sai-ver', setb(o, 4, [0, big ? 1 : 2]), nm, { hong: true, dung: dung, nguyen: true });
  chk(pre + '-ver-0', setb(o, 4, [0, 0]), nm, { hong: true, dung: dung, nguyen: true });
  chk(pre + '-lm-sai', setb(o, big ? lmS + 4 : lmS, [0x7f, 0xff, 0xff, 0xf0]), nm, { hong: true, dung: dung, nguyen: true, coPsd: true });
  chk(pre + '-li-sai', setb(o, big ? liS + 4 : liS, [0x00, 0x00, 0x01, 0x00]), nm, { hong: true, dung: dung, nguyen: true, coPsd: true });
  chk(pre + '-lm-0', setb(o, big ? lmS : lmS, big ? [0, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0]), nm, { hong: true, dung: dung, nguyen: true, coPsd: true });
  chk(pre + '-li-0', setb(o, big ? liS : liS, big ? [0, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0]), nm, { hong: true, dung: dung, nguyen: true, coPsd: true });
  // đầu file vô lý: chỉ kiểm không ném lỗi, đầu vào nguyên vẹn
  [[12, [0, 100]], [12, [0, 0]], [22, [0, 32]], [22, [0, 7]], [24, [0, 4]], [24, [0, 2]], [24, [0, 9]], [14, [0xff, 0xff, 0xff, 0xff]], [18, [0, 0, 0, 0]], [4, [0, 7]], [0, [0x38, 0x42, 0x50, 0x58]]].forEach(function (x, i) { chk(pre + '-dau-vo-ly' + i, setb(o, x[0], x[1]), nm, {}); });
  var lay = P.lay.layers, l1 = lay[1], ch0 = l1.chans[0]; // hỏng giữa layer 2 (hình tròn, RLE): ghi 0 vào dữ liệu kênh
  var z = new Uint8Array(o); for (var t = ch0.off + 20; t < ch0.off + 220; t++) z[t] = 0xAB; chk(pre + '-hong-giua-layer', z, nm, { hong: true, dung: dung });
  var z2 = new Uint8Array(o); for (var t2 = P.imgStart + 2; t2 < P.imgStart + 600; t2++) z2[t2] = 0; chk(pre + '-anh-gop-hong', z2, nm, { dung: dung });
  var cm = o.subarray(0, P.imgStart + 2); chk(pre + '-mat-anh-gop', new Uint8Array(cm), nm, { hong: true, dung: dung, nguyen: false, coPsd: true });
});
console.log('\n' + (loi.length ? 'CÓ LỖI:\n' + loi.join('\n') + '\n' : '') + 'Tổng: ' + ok + '/' + tot + ' ĐẠT; ' + st.psd + ' PSD/PSB sửa (mở bằng ImageMagick), ảnh gộp khớp bản gốc ' + st.mergedExact + '/' + st.mergedChecked + ' lần so; ' + st.png + ' PNG; ' + st.none + ' ca không ra file.');
process.exit(loi.length ? 1 : 0);

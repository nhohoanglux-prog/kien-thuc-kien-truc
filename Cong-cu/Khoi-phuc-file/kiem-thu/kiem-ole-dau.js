#!/usr/bin/env node
/* Kiểm engine/78-ole-dau.js: xóa/ghi rác 512 byte đầu rồi so SHA-256 từng luồng (olefile) với bản gốc.
   Dùng: node kiem-ole-dau.js [thư mục mẫu = /tmp/kp-ole-dau] [--to  (thêm mẫu v4 ~460 MB có DIFAT)] */
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var KP = require('../cli/nap.js')();
var args = process.argv.slice(2), TO = args.indexOf('--to') >= 0, dir = args.filter(function (a) { return a !== '--to'; })[0] || '/tmp/kp-ole-dau';
var PY = path.join(__dirname, 'tao-mau-ole-dau.py');
function py(a) { var r = cp.spawnSync('python3', ['-I', PY].concat(a), { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.log(r.stderr); process.exit(1); } return r.stdout; }
if (!fs.existsSync(path.join(dir, 'goc.json'))) { fs.mkdirSync(dir, { recursive: true }); py(['tao', dir]); }
var ra = path.join(dir, 'ra'); fs.rmSync(ra, { recursive: true, force: true }); fs.mkdirSync(ra);
var pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('✗ LỖI: ' + m); } return c; }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
var files = fs.readdirSync(dir).filter(function (f) { return /\.(doc|xls|ppt|rvt|rfa|max)$/.test(f) && f !== 'to.rvt'; }).sort();
if (TO) { if (!fs.existsSync(path.join(dir, 'to.rvt'))) py(['to', path.join(dir, 'to.rvt')]); files.push('to.rvt'); }
var R = (function (x) { return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x >>> 24; }; })(5);
var KIEU = {
  'xoa-512': function (b) { b.fill(0, 0, 512); },
  'rac-512': function (b) { for (var i = 0; i < 512; i++) b[i] = R(); },
  'con-chu-ky': function (b) { for (var i = 8; i < 512; i++) b[i] = R(); }
};
files.forEach(function (f) {
  var goc = new Uint8Array(fs.readFileSync(path.join(dir, f))), h0 = sha(goc);
  var lanh = KP.analyze(goc, f);
  ok(!lanh.findings.some(function (x) { return /^ole-dau/.test(x.ma); }), f + ' lành không được báo mất header');
  var v4 = goc[30] === 12 && goc[31] === 0;
  // Lỗi CÓ SẴN ở engine/70-ole-cad.js: cfbOpen tính vị trí sector là 512+n*ss, sai với sector 4096 (v4).
  if (v4 && lanh.dem.loi) console.log('  GIỚI HẠN ' + f + ': bộ phân tích cũ (70) báo lỗi oan cho file v4 lành');
  else ok(!lanh.dem.loi, f + ' lành không được có lỗi: ' + lanh.findings.filter(function (x) { return x.nivel === 'loi'; }).map(function (x) { return x.tieuDe; }));
  ok(sha(goc) === h0, f + ' đầu vào lành bị sửa');
  Object.keys(f === 'to.rvt' ? { 'xoa-512': 1 } : KIEU).forEach(function (k) {
    var b = new Uint8Array(goc); KIEU[k](b); var h = sha(b), t0 = Date.now(), id = f + ' ' + k;
    var a = KP.analyze(b, f), rep = KP.repair(b, f, a), ms = Date.now() - t0;
    ok(sha(b) === h, id + ': đầu vào bị sửa');
    var o = rep.filter(function (x) { return x.name.indexOf('.khoi-phuc.') >= 0 && x.bytes.length === b.length; })[0];
    if (!ok(o, id + ': không ra bản dựng lại – ' + a.findings.map(function (x) { return x.tieuDe + ' / ' + x.chiTiet; }).join(' | '))) return;
    ok(a.suckhoe === 'hong', id + ': sức khỏe ' + a.suckhoe);
    var p = path.join(ra, k + '-' + o.name); fs.writeFileSync(p, o.bytes);
    var bam = JSON.parse(py(['bam', path.join(dir, f), p])), g = bam[path.join(dir, f)], m = bam[p], n = Object.keys(g).length;
    var trung = Object.keys(g).filter(function (s) { return m[s] === g[s]; }).length;
    ok(trung === n && Object.keys(m).length === n && !g.__loi__, id + ': ' + trung + '/' + n + ' luồng khớp ' + (m.__loi__ || ''));
    console.log('  ' + id + ': ' + trung + '/' + n + ' luồng khớp SHA-256, ' + (b.length / 1048576).toFixed(1) + ' MB, ' + ms + ' ms, tin ' + o.tin + ', ' + rep.length + ' file ra');
  });
  // cắt cụt + mất header: hoặc không xuất, hoặc các luồng xuất ra phải đúng
  if (f !== 'to.rvt') [0.9, 0.5].forEach(function (tl) {
    var c = new Uint8Array(goc.subarray(0, Math.floor(goc.length * tl))); c.fill(0, 0, 512);
    var a = KP.analyze(c, f), rep = KP.repair(c, f, a), o = a.ctx.oleDau && rep[0];
    if (!o) { pass++; console.log('  ' + f + ' cắt còn ' + tl * 100 + '% + mất header: không xuất file (đúng thận trọng)'); return; }
    var p = path.join(ra, 'cat' + tl + '-' + o.name); fs.writeFileSync(p, o.bytes);
    var bam = JSON.parse(py(['bam', path.join(dir, f), p])), g = bam[path.join(dir, f)], m = bam[p];
    var sai = Object.keys(m).filter(function (s) { return m[s] !== g[s]; });
    ok(!sai.length, f + ' cắt ' + tl + ': xuất file có luồng sai ' + sai);
    console.log('  ' + f + ' cắt còn ' + tl * 100 + '% + mất header: xuất ' + Object.keys(m).length + ' luồng, ' + sai.length + ' sai');
  });
});
// rác ngẫu nhiên / file số 0 không được dựng ra gì
var rac = new Uint8Array(200000); for (var i = 0; i < rac.length; i++) rac[i] = R();
ok(!KP.analyze(rac, 'x.doc').ctx.oleDau, 'rác ngẫu nhiên không được dựng header');
ok(KP.oleDau.dungLai(new Uint8Array(100000)) === null, 'toàn số 0');
console.log('kiem-ole-dau: ' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);

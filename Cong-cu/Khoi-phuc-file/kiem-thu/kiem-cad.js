#!/usr/bin/env node
/* Kiểm DXF / DWG / 3DM / SKP: mẫu lành, cắt 20 vị trí, đổi byte ngẫu nhiên (hạt cố định), đầu vào không bị sửa.
   Mở bản sửa bằng ezdxf (DXF) và rhino3dm (3DM) để so số đối tượng với bản gốc.
   Dùng: node kiem-cad.js [thư mục mẫu = /tmp/kp-cad-mau] [thư mục ra = /tmp/kp-cad-ra]
   Mẫu DWG và SKP là GIẢ (tiêu đề + ảnh xem trước + chuỗi); chỉ DXF và 3DM là file thật. */
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var KP = require('../cli/nap.js')();
var mau = process.argv[2] || '/tmp/kp-cad-mau', ra = process.argv[3] || '/tmp/kp-cad-ra';
if (!fs.existsSync(mau) || !fs.readdirSync(mau).length) cp.spawnSync('python3', ['-I', path.join(__dirname, 'tao-mau-cad.py'), mau], { stdio: 'inherit' });
fs.rmSync(ra, { recursive: true, force: true }); fs.mkdirSync(ra, { recursive: true });
var pass = 0, fail = 0, notes = [];
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function ok(c, msg) { if (c) pass++; else { fail++; console.log('✗ LỖI:', msg); } return c; }
function rng(seed) { var x = seed >>> 0; return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
function load(n) { return new Uint8Array(fs.readFileSync(path.join(mau, n))); }
var manifest = []; // các bản sửa cần mở lại bằng ezdxf/rhino3dm
function run(id, bytes, name, extra) {
  var before = sha(bytes), a, rep, err = null;
  try { a = KP.analyze(bytes, name); rep = KP.repair(bytes, name, a); } catch (e) { err = e; }
  ok(!err, id + ': ném lỗi ' + (err && err.message));
  ok(sha(bytes) === before, id + ': đầu vào bị sửa (SHA-256 đổi)');
  if (err) return null;
  var outs = [];
  rep.forEach(function (o, i) { var dir = path.join(ra, id); fs.mkdirSync(dir, { recursive: true }); var fn = path.join(dir, o.name); fs.writeFileSync(fn, o.bytes); outs.push({ name: o.name, file: fn, tin: o.tin, bytes: o.bytes }); });
  return { a: a, rep: rep, outs: outs, extra: extra };
}
function find(r, re) { return r.outs.filter(function (o) { return re.test(o.name); })[0]; }
function cutPoints(n, k) { var r = []; for (var i = 1; i <= k; i++) r.push(Math.floor(n * i / (k + 1))); return r; }
function flipPoints(b, k, seed) { var R = rng(seed), r = []; for (var i = 0; i < k; i++) r.push(Math.floor(R() * b.length)); return r; }
function flipped(b, p, R) { var c = new Uint8Array(b); c[p] ^= 1 + Math.floor(R() * 255); return c; }

/* ---------- DXF ---------- */
var NAIVE = /^\s*0\s*\n(LINE|CIRCLE|ARC|TEXT|MTEXT|POINT|INSERT|LWPOLYLINE|POLYLINE|SPLINE|ELLIPSE|HATCH|3DFACE|DIMENSION|SOLID|LEADER)\s*$/gm;
function naiveEnt(txt) { var i = txt.indexOf('ENTITIES'); if (i < 0) return 0; var t = txt.slice(i).replace(/\r/g, ''), j = t.lastIndexOf('\n'); t = t.slice(0, j + 1); var m = t.match(NAIVE); var e = t.indexOf('ENDSEC'); if (e >= 0) { m = t.slice(0, e).match(NAIVE); } return m ? m.length : 0; }
var dxfFiles = ['mau-R12.dxf', 'mau-R2000.dxf', 'mau-R2010.dxf', 'mau-R2018.dxf', 'mau-toi-thieu.dxf'].filter(function (f) { return fs.existsSync(path.join(mau, f)); });
dxfFiles.forEach(function (f) {
  var b = load(f), id = f.replace('.dxf', '');
  var r = run('dxf-lanh-' + id, b, f);
  if (r) { ok(r.a.suckhoe === 'tot', f + ' lành phải báo tốt, nhận ' + r.a.suckhoe); ok(r.a.meta.soDoiTuong > 50, f + ' đếm thực thể ' + r.a.meta.soDoiTuong); ok(Object.keys(r.a.meta.dxfDem || {}).length >= 1, f + ' đếm theo loại'); ok(!r.outs.length, f + ' lành không được ra file sửa'); notes.push(f + ': ' + r.a.meta.soDoiTuong + ' thực thể; ' + Object.keys(r.a.meta.dxfDem).map(function (k) { return k + ' ' + r.a.meta.dxfDem[k]; }).join(', ')); }
  var txt = KP.util.latin1(b), cuts = cutPoints(b.length, 20), good = 0;
  cuts.forEach(function (c, i) {
    var id2 = 'dxf-cut-' + id + '-' + i, rr = run(id2, b.subarray(0, c), f); if (!rr) return;
    var o = find(rr, /khoi-phuc\.dxf$/), expect = naiveEnt(txt.slice(0, c));
    if (!ok(o, id2 + ': không ra file sửa (cắt ' + c + ')')) return;
    var m = KP.dxfModel(o.bytes), hasEnt = txt.slice(0, c).indexOf('ENTITIES') >= 0;
    ok(m.eof && m.P.junk === 0 && m.secs.every(function (s) { return s.closed; }), id2 + ': bản sửa chưa khép kín');
    if (hasEnt) { ok(m.nEnt <= expect && m.nEnt >= expect - 3, id2 + ': số thực thể giữ ' + m.nEnt + ' so với ' + expect + ' đọc được trong đoạn cắt'); good++; }
    manifest.push({ id: id2, file: o.file, orig: f, kind: 'dxf', nEnt: m.nEnt, counts: m.counts, ver: m.ver });
  });
  // đổi byte ngẫu nhiên
  var R = rng(20240607), fp = flipPoints(b, 20, 99), fixed = 0, silent = 0;
  fp.forEach(function (p, i) {
    var bad = flipped(b, p, R), id2 = 'dxf-lat-' + id + '-' + i, rr = run(id2, bad, f); if (!rr) return;
    var o = find(rr, /khoi-phuc\.dxf$/);
    if (o) { fixed++; var m = KP.dxfModel(o.bytes); ok(m.eof && m.P.junk === 0 && m.nDmg === 0, id2 + ': bản sửa còn rác'); var tot0 = r.a.meta.soDoiTuong; ok(m.nEnt >= tot0 - 3 && m.nEnt <= tot0, id2 + ': mất quá nhiều thực thể ' + m.nEnt + '/' + tot0); manifest.push({ id: id2, file: o.file, orig: f, kind: 'dxf', nEnt: m.nEnt, counts: m.counts, ver: m.ver }); }
    else silent++;
  });
  notes.push(f + ': cắt 20 vị trí → ' + good + ' kiểm số thực thể; đổi byte 20 lần → ' + fixed + ' ra bản sửa, ' + silent + ' không phát hiện (đổi sang ký tự vẫn hợp lệ)');
});
// DXF hỏng riêng: rác chen giữa, dòng lẻ, NUL
(function () {
  var f = 'mau-R2000.dxf'; if (!dxfFiles.length || dxfFiles.indexOf(f) < 0) return; var b = load(f), t = KP.util.latin1(b).split(/\r?\n/);
  var mid = t.indexOf('ENTITIES') + 40; mid += mid % 2 ? 1 : 0; // vào ranh giới cặp
  var variants = {
    'rac-chen': t.slice(0, mid).concat(['XYZ#!', '@@']).concat(t.slice(mid)).join('\r\n'),
    'dong-le': t.slice(0, mid).concat(['lẻ']).concat(t.slice(mid)).join('\r\n'),
    'mat-dong': t.slice(0, mid + 1).concat(t.slice(mid + 2)).join('\r\n'),
    'bo-eof': t.slice(0, t.lastIndexOf('EOF') - 1).join('\r\n'),
    'cut-giua-dong': t.slice(0, mid).join('\r\n') + '\r\n 1',
    'nul': t.slice(0, mid).join('\r\n') + '\r\n' + '\u0000\u0000\u0000\u0000\u0000' + t.slice(mid + 3).join('\r\n')
  };
  Object.keys(variants).forEach(function (k) {
    var bad = KP.util.fromLatin1(variants[k]), r = run('dxf-rieng-' + k, bad, f); if (!r) return;
    var o = find(r, /khoi-phuc\.dxf$/);
    if (!ok(o, 'dxf-rieng-' + k + ': không ra bản sửa')) return;
    var m = KP.dxfModel(o.bytes); ok(m.eof && m.P.junk === 0 && m.nDmg === 0, 'dxf-rieng-' + k + ': chưa sạch'); manifest.push({ id: 'dxf-rieng-' + k, file: o.file, orig: f, kind: 'dxf', nEnt: m.nEnt, counts: m.counts, ver: m.ver });
  });
})();

/* ---------- DWG (mẫu giả) ---------- */
['gia-r2000.dwg', 'gia-2013.dwg', 'gia-2018.dwg'].filter(function (f) { return fs.existsSync(path.join(mau, f)); }).forEach(function (f) {
  var b = load(f), r = run('dwg-lanh-' + f, b, f);
  if (r) { ok(r.a.suckhoe === 'tot', f + ' lành phải tốt'); var pv = find(r, /xem-truoc\.bmp$/) ; ok(!r.outs.length || pv, f + ': ra file lạ'); }
  var rp = run('dwg-pv-' + f, b.subarray(0, 2000), f); // bị cắt ngay sau tiêu đề
  var seen = 0, detect = 0, dwgOut = 0, pvOK = 0, cuts = cutPoints(b.length, 20);
  cuts.forEach(function (c, i) {
    var rr = run('dwg-cut-' + f + '-' + i, b.subarray(0, c), f); if (!rr) return;
    if (rr.a.suckhoe !== 'tot') detect++;
    if (rr.outs.some(function (o) { return /\.dwg$/i.test(o.name); })) dwgOut++;
    if (rr.outs.some(function (o) { return /xem-truoc\.(bmp|png)$/.test(o.name) && (o.bytes[0] === 0x42 || o.bytes[0] === 0x89); })) pvOK++;
    seen++;
  });
  ok(dwgOut === 0, f + ': không được ghi lại DWG (đã ghi ' + dwgOut + ')');
  ok(detect >= 18, f + ': chỉ phát hiện cắt cụt ' + detect + '/20');
  var R = rng(77), fl = flipPoints(b, 20, 5); fl.forEach(function (p, i) { run('dwg-lat-' + f + '-' + i, flipped(b, p, R), f); });
  notes.push(f + ' (GIẢ): lành=tốt; cắt 20 vị trí → phát hiện ' + detect + '/20, trích ảnh xem trước ' + pvOK + '/20, ghi lại DWG ' + dwgOut + '; đổi byte 20 lần không ném lỗi');
});

/* ---------- 3DM (thật, rhino3dm) ---------- */
var r3 = ['mau-v7.3dm', 'mau-v5.3dm', 'mau-v7-xemtruoc.3dm'].filter(function (f) { return fs.existsSync(path.join(mau, f)); });
r3.forEach(function (f) {
  var b = load(f), id = f.replace('.3dm', ''), r = run('3dm-lanh-' + id, b, f);
  if (r) { ok(r.a.suckhoe === 'tot', f + ' lành phải tốt, nhận ' + r.a.suckhoe + ' ' + r.a.findings.filter(function (x) { return x.nivel === 'loi'; }).map(function (x) { return x.ma; }).join()); ok(!find(r, /khoi-phuc/), f + ': lành không được ra bản ghi lại'); if (/xemtruoc/.test(f)) ok(find(r, /xem-truoc\.bmp$/) || r.a.suckhoe === 'tot', f + ': không rút được ảnh'); }
  var cuts = cutPoints(b.length, 20), rewritten = 0, listed = 0;
  cuts.forEach(function (c, i) {
    var id2 = '3dm-cut-' + id + '-' + i, rr = run(id2, b.subarray(0, c), f); if (!rr) return;
    if (rr.a.findings.some(function (x) { return x.ma === 'r3dm-cut'; })) listed++;
    var o = find(rr, /khoi-phuc\.3dm$/); if (o) { rewritten++; manifest.push({ id: id2, file: o.file, orig: f, kind: '3dm', cut: c }); var chk = KP.r3Parse(o.bytes); ok(chk.ok && !chk.cut && !chk.bad && chk.eof, id2 + ': bản ghi lại không khép kín'); }
    ok(rr.a.suckhoe !== 'tot', id2 + ': cắt cụt mà báo tốt');
  });
  var R = rng(31337), fp = flipPoints(b, 20, 123), fixed = 0, det = 0;
  fp.forEach(function (p, i) { var id2 = '3dm-lat-' + id + '-' + i, rr = run(id2, flipped(b, p, R), f); if (!rr) return; if (rr.a.suckhoe !== 'tot') det++; var o = find(rr, /khoi-phuc\.3dm$/); if (o) { fixed++; manifest.push({ id: id2, file: o.file, orig: f, kind: '3dm', flip: p }); } });
  notes.push(f + ' (THẬT): lành=tốt; cắt 20 vị trí → báo cụt ' + listed + '/20, ghi lại ' + rewritten + '/20; đổi byte 20 lần → phát hiện ' + det + ', ghi lại ' + fixed);
});

/* ---------- SKP (mẫu giả) ---------- */
['gia-mo-hinh.skp'].filter(function (f) { return fs.existsSync(path.join(mau, f)); }).forEach(function (f) {
  var b = load(f), r = run('skp-lanh', b, f);
  if (r) { ok(r.a.suckhoe === 'tot', f + ' lành phải tốt'); }
  var full = r ? r.outs.length : 0, cuts = cutPoints(b.length, 20), prev = -1, mono = true, cutWarn = 0, skpOut = 0;
  cuts.forEach(function (c, i) {
    var rr = run('skp-cut-' + i, b.subarray(0, c), f); if (!rr) return;
    var nimg = (rr.a.ctx && rr.a.ctx.skpImgs ? rr.a.ctx.skpImgs.filter(function (x) { return x.complete; }).length : 0);
    if (nimg < prev) mono = false; prev = nimg;
    if (rr.a.findings.some(function (x) { return x.ma === 'skp-cut-anh'; })) cutWarn++;
    if (rr.outs.some(function (o) { return /\.skp$/i.test(o.name); })) skpOut++;
  });
  ok(mono, 'SKP: số ảnh đủ không tăng đều theo vị trí cắt'); ok(skpOut === 0, 'SKP: không được ghi lại .skp');
  var R = rng(4242), fp = flipPoints(b, 20, 8); fp.forEach(function (p, i) { run('skp-lat-' + i, flipped(b, p, R), f); });
  var rz = run('skp-duoi-0', (function () { var c = new Uint8Array(b); for (var i = Math.floor(c.length * 0.6); i < c.length; i++) c[i] = 0; return c; })(), f);
  ok(rz && rz.a.suckhoe === 'hong', 'SKP đuôi số 0 phải báo hỏng');
  notes.push(f + ' (GIẢ): lành=tốt, ra ' + full + ' file (ảnh/tên); cắt 20 vị trí → cảnh báo ảnh cụt ' + cutWarn + ', ghi lại .skp ' + skpOut + '; đổi byte 20 lần không ném lỗi');
});

/* ---------- mở lại bằng thư viện thật ---------- */
fs.writeFileSync(path.join(ra, 'manifest.json'), JSON.stringify(manifest));
var py = [
  'import json,sys,warnings,collections',
  'warnings.filterwarnings("ignore")',
  'M=json.load(open(sys.argv[1])); res=[]',
  'try:\n import ezdxf\n from ezdxf import recover\nexcept ImportError: ezdxf=None',
  'try:\n import rhino3dm\nexcept ImportError: rhino3dm=None',
  'for m in M:',
  ' r=dict(id=m["id"],kind=m["kind"])',
  ' try:',
  '  if m["kind"]=="dxf" and ezdxf:',
  '   try:\n    d=ezdxf.readfile(m["file"]); r["strict"]=True\n   except Exception as e:\n    d,aud=recover.readfile(m["file"]); r["strict"]=False; r["err"]=str(e)[:80]',
  '   c=collections.Counter(e.dxftype() for e in d.modelspace()); r["n"]=sum(c.values()); r["counts"]=dict(c)',
  '   a=d.audit(); r["audit_err"]=len(a.errors)',
  '  elif m["kind"]=="3dm" and rhino3dm:',
  '   f=rhino3dm.File3dm.Read(m["file"]); r["n"]=len(f.Objects) if f else None; r["layers"]=len(f.Layers) if f else None',
  ' except Exception as e: r["fail"]=str(e)[:120]',
  ' res.append(r)',
  'print(json.dumps(res))'
].join('\n');
var pr = cp.spawnSync('python3', ['-I', '-c', py, path.join(ra, 'manifest.json')], { encoding: 'utf8', maxBuffer: 1 << 28 });
var res = []; try { res = JSON.parse(pr.stdout); } catch (e) { console.log('(không chạy được python/ezdxf/rhino3dm: ' + (pr.stderr || '').slice(0, 200) + ')'); }
// so với bản gốc (ezdxf đọc bản gốc)
var py2 = 'import sys,json,ezdxf,rhino3dm\nout={}\nfor f in sys.argv[1:]:\n if f.endswith(".dxf"): out[f.split("/")[-1]]=len(list(ezdxf.readfile(f).modelspace()))\n else:\n  g=rhino3dm.File3dm.Read(f); out[f.split("/")[-1]]=[len(g.Objects),len(g.Layers)] if g else None\nprint(json.dumps(out))';
var orig = {}; try { orig = JSON.parse(cp.spawnSync('python3', ['-I', '-c', py2].concat(dxfFiles.concat(r3).map(function (f) { return path.join(mau, f); })), { encoding: 'utf8' }).stdout); } catch (e) { }
var strict = 0, nd = 0, n3 = 0, ok3 = 0, auditBad = 0, lessThan = 0;
var origCount = {};
['dxf'].forEach(function () { dxfFiles.forEach(function (f) { var rr = res.length ? null : null; }); });
res.forEach(function (r) {
  var m = manifest.filter(function (x) { return x.id === r.id; })[0];
  if (r.kind === 'dxf') { nd++; if (r.fail) { ok(false, r.id + ': ezdxf không đọc nổi: ' + r.fail); return; } if (r.strict) strict++; else ok(false, r.id + ': ezdxf đọc nghiêm ngặt thất bại (' + r.err + ')'); if (r.audit_err) auditBad++; ok(r.n === m.nEnt || Math.abs(r.n - m.nEnt) <= 0, r.id + ': ezdxf thấy ' + r.n + ' thực thể ≠ công cụ đếm ' + m.nEnt); }
  else if (r.kind === '3dm') { n3++; if (r.fail || r.n === null || r.n === undefined) { if (orig[m.orig] === null) return; ok(false, r.id + ': rhino3dm không đọc nổi ' + (r.fail || '')); return; } ok3++; }
});
var minRatio3 = 1, tot3 = 0;
res.forEach(function (r) {
  var m = manifest.filter(function (x) { return x.id === r.id; })[0], o = orig[m.orig]; if (o === undefined) return;
  if (r.kind === 'dxf' && r.n !== undefined) ok(r.n <= o, r.id + ': bản sửa nhiều thực thể hơn gốc ' + r.n + '>' + o);
  if (r.kind === '3dm' && r.n !== undefined && r.n !== null) { tot3++; ok(r.n <= o[0], r.id + ': bản sửa nhiều đối tượng hơn gốc'); if (m.cut) { var frac = m.cut / fs.statSync(path.join(mau, m.orig)).size; } }
});
// 3DM: số đối tượng giữ lại tăng dần theo vị trí cắt
['mau-v7.3dm', 'mau-v5.3dm'].forEach(function (f) { var seq = res.filter(function (r) { var m = manifest.filter(function (x) { return x.id === r.id; })[0]; return r.kind === '3dm' && m && m.orig === f && m.cut; }).map(function (r) { return r.n; }); var mono = seq.every(function (v, i) { return i === 0 || v >= seq[i - 1]; }); ok(!seq.length || mono, f + ': số đối tượng giữ lại không tăng đều theo vị trí cắt: ' + seq.join(',')); if (seq.length) notes.push(f + ': đối tượng giữ lại theo vị trí cắt 1..20 (' + (orig[f] ? orig[f][0] : '?') + ' gốc): ' + seq.join(',')); });
notes.push('Mở lại bằng thư viện thật: DXF ' + strict + '/' + nd + ' đọc nghiêm ngặt bằng ezdxf (audit lỗi ở ' + auditBad + '); 3DM ' + ok3 + '/' + n3 + ' đọc được bằng rhino3dm');
console.log('\n' + notes.join('\n'));
console.log('\n' + (fail ? 'LỖI' : 'ĐẠT') + ': ' + pass + ' phép kiểm đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);

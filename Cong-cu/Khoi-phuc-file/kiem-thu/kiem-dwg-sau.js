#!/usr/bin/env node
/* Kiểm engine/77-dwg-sau.js trên DWG THẬT (kho công khai LibreDWG/libredwg, test/test-data: chỉ tải file dữ liệu).
   Dùng: node kiem-dwg-sau.js [thư mục mẫu = /tmp/kp-dwg-that/d] [thư mục ra = /tmp/kp-dwg-ra]
   Không có mẫu thì BỎ QUA phần mẫu thật (nói rõ), vẫn kiểm rác/đầu vào không bị sửa. Cần python3 + ezdxf để đối chiếu. */
var fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
var KP = require('../cli/nap.js')();
var mau = process.argv[2] || '/tmp/kp-dwg-that/d', ra = process.argv[3] || '/tmp/kp-dwg-ra';
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('✗ LỖI:', msg); } return c; }
function sha(b) { return crypto.createHash('sha256').update(b).digest('hex'); }
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).reduce(function (a, e) { var p = path.join(d, e.name); return a.concat(e.isDirectory() ? walk(p) : [p]); }, []); }
function run(b, name, id) {
  var h = sha(b), a, rep;
  try { a = KP.analyze(b, name); rep = KP.repair(b, name, a); } catch (e) { ok(false, id + ': ném lỗi ' + e.message); return null; }
  ok(sha(b) === h, id + ': đầu vào bị sửa');
  ok(!a.findings.some(function (f) { return f.ma === 'loi-phan-tich'; }), id + ': phân tích gặp lỗi');
  return { a: a, out: rep.filter(function (o) { return /cuu-hinh-hoc\.dxf$/.test(o.name); })[0] };
}

/* rác ngẫu nhiên hạt cố định: không được xuất gì */
var x = 12345, junk = new Uint8Array(300000);
for (var i = 0; i < junk.length; i++) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; junk[i] = x >>> 24; }
['', 'AC1015', 'AC1018', 'AC1032'].forEach(function (v) {
  var b = new Uint8Array(junk); for (var k = 0; k < v.length; k++) b[k] = v.charCodeAt(k);
  var r = run(b, 'rac.dwg', 'rác ' + v); if (r) ok(!r.out, 'rác ' + v + ' mà vẫn xuất DXF');
});

var files = fs.existsSync(mau) ? walk(mau).filter(function (f) { return /\.dwg$/i.test(f); }).sort() : [];
if (!files.length) console.log('BỎ QUA phần mẫu thật: không có file .dwg trong ' + mau);
var viec = [], theoDoi = {}, theoLoai = {};
fs.rmSync(ra, { recursive: true, force: true }); fs.mkdirSync(ra, { recursive: true });
var HONG = {
  'nguyen': function (b) { return b; },
  'ghi0-256-dau': function (b) { var c = new Uint8Array(b); c.fill(0, 0, 256); return c; },
  'mat-256-dau': function (b) { return new Uint8Array(b.subarray(256)); },
  'cat-30': function (b) { return new Uint8Array(b.subarray(0, Math.floor(b.length * 0.7))); },
  'cat-50': function (b) { return new Uint8Array(b.subarray(0, Math.floor(b.length * 0.5))); },
  'cat-70': function (b) { return new Uint8Array(b.subarray(0, Math.floor(b.length * 0.3))); },
  'ghi0-giua': function (b) { var c = new Uint8Array(b), m = c.length >> 1, n = c.length >> 4; c.fill(0, m - (n >> 1), m + (n >> 1)); return c; }
};
files.forEach(function (f) {
  var b = new Uint8Array(fs.readFileSync(f)), ver = String.fromCharCode.apply(null, b.subarray(0, 6)), ten = path.relative(mau, f);
  if (!/^AC10(15|18|24|27|32)$/.test(ver)) {
    var r0 = run(b, path.basename(f), ten); if (r0) ok(!r0.out && !r0.a.findings.some(function (z) { return /^dwg-sau-hong/.test(z.ma); }), ten + ': đời không hỗ trợ mà vẫn xuất/báo hỏng');
    return;
  }
  var goc = f.replace(/\.dwg$/i, '.dxf'); if (!fs.existsSync(goc)) goc = null;
  var lanh = KP.dwgSau.cuu(b), tong = Object.values(lanh.m.rep.dem).reduce(function (s, n) { return s + n; }, 0), tran = 0;
  lanh.kho.m.forEach(function (o, h) { if (h > tran) tran = h; });
  Object.keys(HONG).forEach(function (kieu) {
    var bad = HONG[kieu](b), id = ten + ' [' + kieu + ']', key = ver + ' ' + kieu;
    var t = theoDoi[key] || (theoDoi[key] = { file: 0, ra: 0, ent: 0, tong: 0, bia: 0 });
    t.file++; t.tong += tong;
    if (kieu === 'nguyen') {
      var r = run(bad, path.basename(f), id); if (!r) return;
      ok(!r.a.findings.some(function (z) { return z.ma === 'dwg-sau-hong'; }), id + ': file lành bị báo hỏng');
      ok(lanh.st.mapDu && !lanh.st.saiCrc && !lanh.st.khongGiai && !lanh.st.trangHong, id + ': file lành còn đối tượng không đọc được ' + JSON.stringify(lanh.st));
    } else if (bad.length > 512) { var r2 = run(bad, path.basename(f), id); if (!r2) return; }
    var res = KP.dwgSau.cuu(bad); if (!res || (!res.m.ents.length && !(kieu === 'nguyen' && goc))) return;
    var out = path.join(ra, (viec.length + 1) + '.dxf'); fs.writeFileSync(out, KP.dwgSau.dxf(res));
    viec.push([id, out, goc, tran]); if (res.m.ents.length) t.ra++;
  });
});
if (viec.length) {
  fs.writeFileSync(path.join(ra, 'viec.json'), JSON.stringify(viec));
  var p = cp.spawnSync('python3', ['-I', path.join(__dirname, 'kiem-dwg-sau-so.py'), path.join(ra, 'viec.json')], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (p.status !== 0) console.log('BỎ QUA đối chiếu ezdxf:', (p.stderr || '').split('\n').slice(-3).join(' '));
  else JSON.parse(p.stdout).forEach(function (r) {
    var m = /^(.*) \[(.*)\]$/.exec(r.nhan), ver = fs.readFileSync(path.join(mau, m[1])).subarray(0, 6).toString(), t = theoDoi[ver + ' ' + m[2]];
    ok(!r.loi, r.nhan + ': ezdxf không đọc được ' + r.loi);
    ok(!r.audit && !r.sua, r.nhan + ': audit ' + r.audit + ' lỗi, ' + r.sua + ' sửa ' + JSON.stringify(r.auditMsg));
    t.ent += r.soRa || 0;
    if (r.bia !== undefined) {
      t.bia += r.bia;
      Object.keys(r.loai).forEach(function (k) {
        var x = theoLoai[k] || (theoLoai[k] = { lanh: 0, thieu: 0, biaLanh: 0, hong: 0, biaHong: 0 }), c = r.loai[k];
        if (m[2] === 'nguyen') { x.lanh += c[0]; x.biaLanh += c[1]; x.thieu += c[2]; } else { x.hong += c[0]; x.biaHong += c[1]; }
      });
      ok(r.bia === 0, r.nhan + ': ' + r.bia + ' thực thể KHÔNG khớp bản gốc ' + r.viDuBia);
      if (m[2] === 'nguyen') ok(r.thieu === 0, r.nhan + ': thiếu ' + r.thieu + ' ' + r.viDuThieu);
    }
  });
}
console.log('Đối chiếu được với .dxf đi kèm: ' + viec.filter(function (v) { return /\[nguyen\]$/.test(v[0]) && v[2]; }).length + ' file lành');
console.log('\nđời / kiểu hỏng: file có DXF ra / file; thực thể trong DXF ra / file lành; không khớp bản gốc');
Object.keys(theoDoi).sort().forEach(function (k) { var t = theoDoi[k]; console.log('  ' + k + ': ' + t.ra + '/' + t.file + '; ' + t.ent + '/' + t.tong + '; ' + t.bia); });
console.log('\nloại: file lành có .dxf đối chiếu (xuất ra / bịa / thiếu); các bản hỏng (xuất ra / bịa)');
Object.keys(theoLoai).sort().forEach(function (k) { var x = theoLoai[k]; console.log('  ' + k + ': ' + x.lanh + ' / ' + x.biaLanh + ' / ' + x.thieu + '; ' + x.hong + ' / ' + x.biaHong); });
if (files.length && Object.keys(theoLoai).length) ['ELLIPSE', 'SPLINE', 'POINT', 'POLYLINE', 'SOLID', 'ATTRIB', 'DIMENSION', 'HATCH'].forEach(function (k) {
  ok(theoLoai[k] && theoLoai[k].lanh > 0, 'mẫu thật không còn cứu được ' + k);
});
console.log('\n' + pass + ' đạt, ' + fail + ' lỗi');
process.exit(fail ? 1 : 0);

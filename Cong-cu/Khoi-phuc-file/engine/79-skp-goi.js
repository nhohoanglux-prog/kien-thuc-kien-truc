(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
/* SketchUp 2021+: sau phần đầu là một gói ZIP (model.dat, vật liệu XML, ảnh texture). Cứu từng mục kể cả mất thư mục trung tâm.
   Nguồn (như 76-phien-ban.js): https://github.com/hew3d/openskp (mới khảo sát bản 26.x; 2021–2025 là SUY LUẬN cùng kiểu),
   https://dev.to/erechnung-ki/a-skp-file-wont-open-check-the-version-header-before-you-downgrade-or-export-4lb
   Tên mục ảnh thu nhỏ KHÔNG được nguồn nào nêu: chỉ gọi là thu nhỏ khi tên có "thumb"/"preview". CHỈ ĐỌC. */
var ANH = /\.(png|jpe?g|bmp|tiff?|gif|webp)$/i, MAX = 60;
function goi(b) {
  var dau = KP.zip.scanLocal(b, 1); if (!dau.length) return null;
  var v = /\{(\d+)\./.exec(U.utf16le(b, 0, 160));
  if (v && +v[1] < 21) return null;
  var z = KP.zip.load(b.subarray(dau[0].lh), true);
  if (!z.entries.some(function (e) { return /(^|\/)model\.dat$|material|\.xml$/i.test(e.name) || ANH.test(e.name); })) return null;
  var r = { mode: z.mode, start: dau[0].lh, muc: z.entries.filter(function (e) { return !/\/$/.test(e.name); }) };
  r.hong = r.muc.filter(function (e) { return e.status !== 'ok' && e.status !== 'la'; });
  r.anh = r.muc.filter(function (e) { return ANH.test(e.name); });
  r.vatLieu = r.muc.filter(function (e) { return /\.xml$/i.test(e.name) && /material/i.test(e.name); });
  r.model = r.muc.filter(function (e) { return /(^|\/)model\.dat$/i.test(e.name); })[0];
  return r;
}
KP.skpGoi = goi;
function sach(n) { return n.split(/[\\\/]+/).filter(function (p) { return p && p !== '.' && p !== '..'; }).join('/').replace(/[\x00-\x1F<>:"|?*]/g, '_') || 'muc'; }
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
      if (!(res.loai === 'skp' || /^(skp|skb)$/.test(U.extOf(name))) || res.meta.ransomware) return res;
      var g = goi(U.u8(b)); if (!g) return res;
      var ctx = res.ctx; ctx.skpGoi = g;
      var ds = g.anh.map(function (e) { return e.name + (e.status === 'ok' ? '' : ' (hỏng/cụt)'); });
      res.meta.skpGoi = { muc: g.muc.length, anh: g.anh.length, vatLieu: g.vatLieu.length, hong: g.hong.length, cheDo: g.mode, coModel: !!g.model };
      res.findings = ctx.findings = res.findings.filter(function (f) { return f.ma !== 'skp-dai'; });
      ctx.add('info', 'skp-goi', 'Gói SketchUp 2021+: đọc được ' + g.muc.length + ' mục, ' + g.anh.length + ' ảnh/texture, ' + g.vatLieu.length + ' file vật liệu', ds.slice(0, 30).join(', ') + (ds.length > 30 ? '…' : ''));
      if (g.mode !== 'cd') ctx.add('loi', 'skp-goi-cut', 'Gói ZIP bên trong mất/hỏng mục lục cuối file: file bị cắt cụt hoặc ghi dở', 'Đọc lại được bằng cách quét từng mục; các mục nằm sau chỗ cắt đã mất, không biết có bao nhiêu.');
      if (g.hong.length) ctx.add('loi', 'skp-goi-hong', g.hong.length + ' mục trong gói bị hỏng/cụt: ' + g.hong.slice(0, 6).map(function (e) { return e.name; }).join(', '));
      if (g.mode === 'cd' && !g.hong.length) ctx.add('ok', 'skp-goi-ok', 'Mọi mục trong gói đọc đủ, CRC khớp (chưa kiểm được cấu trúc mô hình bên trong model.dat)');
      if (!g.model) ctx.add('canh-bao', 'skp-goi-model', 'Không thấy model.dat (phần hình học): chỉ còn texture/vật liệu');
      res.cheDo = 'sua-duoc'; tinhLai(res); res.huongKhac = KP.goiY(res, ctx);
    } catch (e) { res.findings.push({ nivel: 'info', ma: 'skp-goi-loi', tieuDe: 'Đọc gói SKP 2021+ gặp lỗi', chiTiet: e.message }); }
    return res;
  };
}
function bocR(cu) {
  return function (b, name, analysis, opts) {
    analysis = analysis || KP.analyze(b, name, opts);
    var out = cu(b, name, analysis, opts), g = analysis.ctx.skpGoi;
    if (!g || analysis.suckhoe === 'tot') return out;
    var stem = U.stem(name), goiLai = [], moi = [], dem = {}, k = 0, nAnh = 0;
    g.muc.forEach(function (e) {
      var d = e.data || e.raw; if (!d || !d.length || e.status === 'mahoa' || e.status === 'la') return;
      var thumb = ANH.test(e.name) && /thumb|preview/i.test(e.name), anh = ANH.test(e.name), du = e.status === 'ok';
      if (!anh && !/\.xml$/i.test(e.name)) return;
      var ten = sach(e.name);
      goiLai.push({ name: (du ? '' : 'bi-cut/') + ten, method: 0, raw: d, usize: d.length, crc: U.crc32(d) });
      if (!anh) return;
      nAnh++; dem[d.length + ':' + e.crc] = 1; dem[d.length + ':' + U.crc32(d)] = 1;
      if (k >= MAX) return; k++;
      var goc = ten.split('/').pop(), duoi = goc.slice(goc.lastIndexOf('.'));
      moi.push({ name: stem + (thumb ? '.thu-nho' : '.texture-' + (k < 10 ? '0' : '') + k) + '.' + (thumb ? duoi.slice(1) : goc), bytes: U.copy(d), mota: (thumb ? 'Ảnh thu nhỏ' : 'Texture') + ' "' + e.name + '" trong gói SKP' + (du ? ', đọc đủ' : ', BỊ CỤT/HỎNG'), tin: du ? (thumb ? 70 : 90) : 25 });
    });
    if (!goiLai.length) return out;
    moi.push({ name: stem + '.vat-lieu-texture.zip', bytes: KP.zip.writeZip(goiLai), mota: nAnh + ' ảnh và ' + (goiLai.length - nAnh) + ' file XML cứu từ gói SKP, giữ đường dẫn gốc (mục cụt nằm trong bi-cut/). Không phải mô hình.', tin: 60 });
    // bỏ ảnh cắt thô trùng với mục đã lấy có tên
    var kq = moi.concat(out.filter(function (o) { return !(/\.(anh-nhung-\d+|xem-truoc)\./.test(o.name) && dem[o.bytes.length + ':' + U.crc32(o.bytes)]); }));
    kq.actions = (out.actions || []).concat(['Mở gói ZIP bên trong SKP 2021+: lấy ' + nAnh + ' ảnh/texture và vật liệu XML (không ghi lại SKP).']);
    kq.partial = true; kq.khongVaDuoc = out.khongVaDuoc;
    return kq;
  };
}
function moc(ten, boc) {
  var d = Object.getOwnPropertyDescriptor(KP, ten), cur;
  if (d && d.set) { Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: d.get, set: function (f) { d.set(boc(f)); } }); return; }
  cur = KP[ten] && boc(KP[ten]);
  Object.defineProperty(KP, ten, { configurable: true, enumerable: true, get: function () { return cur; }, set: function (f) { cur = boc(f); } });
}
moc('analyze', bocA); moc('repair', bocR);
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

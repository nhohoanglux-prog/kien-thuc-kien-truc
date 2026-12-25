/* Giao diện "Recover File vạn năng – Nho Phúc" (kiểu bảng kết quả quét: nhóm loại, lọc, lưới thumbnail, xem trước, hex).
   Mọi thứ chạy trong trình duyệt/app; file không gửi đi đâu. KP.mountUI(el, {app:false}) */
(function (root) {
'use strict';
var KP = root.KP, U = KP.util;
var CSS = /* chặn CSS của trang chứa (vd. trang Kiến thức kiến trúc cũng có lớp .kp, .bar, img...) */
'div.kp{font-style:normal;font-size:inherit;border:0;padding:0;margin:0;white-space:normal}'
+ '.kp .btn{white-space:normal}.kp .bar{height:auto;max-width:none;margin:0}.kp .bar i{display:inline;height:auto;background:none}.kp .nm small{display:inline;margin:0}'
+ '.kp img{width:auto;max-width:100%;aspect-ratio:auto;object-fit:contain;background:none;display:inline-block}.kp table{min-width:0;margin:0}'
+ '.kp h3{text-transform:none;letter-spacing:normal;margin:0 0 4px;font-size:1.1em}.kp section{border:0;margin:0;padding:0}.kp figure{margin:0}'
+ '.kp{--kbg:var(--bg,#eef0ee);--kcard:var(--card,#fff);--kink:var(--ink,#1d2421);--kmut:var(--mut,#5d6762);--kline:var(--line,#d7dcd8);--kacc:var(--acc,#1f5c46);--kacc2:var(--acc2,#e6f0eb);--kwarn:var(--warn,#a9560f);--kwb:var(--warnbg,#fbeedd);--kbad:#b3261e;--kok:var(--ok,#1f7a4c);font:400 14px/1.5 var(--f,system-ui,"Segoe UI",Roboto,Arial,sans-serif);color:var(--kink)}'
+ '.kp .phienban{font-weight:700;font-size:13px;color:var(--kacc);margin:0 0 8px}.kp .goi,.kp .traloi{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.kp .goi{background:var(--kbg);color:var(--kink);border-radius:8px;padding:10px;max-height:40vh;overflow:auto}.kp .traloi{font-size:14px;margin:6px 0}.kp *{box-sizing:border-box}.kp button{font:inherit;cursor:pointer}.kp .btn{border:1px solid var(--kline);background:var(--kcard);color:var(--kink);border-radius:8px;padding:7px 12px;font-weight:600;font-size:13.5px}.kp .btn:hover{border-color:var(--kacc)}.kp .btn.pri{background:var(--kacc);border-color:var(--kacc);color:#fff}.kp .btn.pri:disabled,.kp .btn:disabled{opacity:.45;cursor:default}'
+ '.kp .safe{background:var(--kacc2);border:1px solid var(--kline);border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13.5px}.kp .safe b{color:var(--kacc)}'
+ '.kp .drop{border:2px dashed var(--kline);border-radius:12px;background:var(--kcard);padding:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;text-align:center}.kp .drop.on{border-color:var(--kacc);background:var(--kacc2)}.kp .drop p{margin:0;width:100%;color:var(--kmut)}'
+ '.kp .main{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:12px;margin-top:12px;align-items:start}@media(max-width:760px){.kp .main{grid-template-columns:1fr}}'
+ '.kp .side{min-width:220px;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px}.kp .side h4{margin:8px 8px 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--kmut)}.kp .cat{display:flex;justify-content:space-between;align-items:center;white-space:nowrap;gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 10px;border-radius:8px;color:var(--kink)}.kp .cat:hover{background:var(--kacc2)}.kp .cat.on{background:var(--kacc2);font-weight:700;color:var(--kacc)}.kp .cat i{flex:none;line-height:20px;font-style:normal;background:var(--kbg);border-radius:99px;padding:0 8px;font-size:12px;min-width:26px;text-align:center}'
+ '.kp .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px}.kp .bar input[type=search],.kp .bar select{border:1px solid var(--kline);border-radius:8px;padding:6px 8px;font:inherit;background:var(--kcard);color:var(--kink)}.kp .bar input[type=search]{flex:1;min-width:140px}.kp .seg{display:inline-flex;border:1px solid var(--kline);border-radius:8px;overflow:hidden}.kp .seg button{border:0;background:var(--kcard);padding:6px 10px;color:var(--kink)}.kp .seg button.on{background:var(--kacc);color:#fff}'
+ '.kp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}.kp .grid.list{grid-template-columns:1fr;gap:6px}'
+ '.kp .it{position:relative;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px;min-width:0}.kp .it:hover{border-color:var(--kacc)}.kp .it.cur{outline:2px solid var(--kacc)}'
+ '.kp .th{height:110px;border-radius:8px;background:var(--kbg);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative}.kp .th img{max-width:100%;max-height:100%;object-fit:contain}.kp .th .ty{font-weight:800;font-size:22px;letter-spacing:.03em;color:var(--kacc);opacity:.85}'
+ '.kp .grid.list .it{flex-direction:row;align-items:center}.kp .grid.list .th{height:44px;width:60px;flex:none}.kp .grid.list .th .ty{font-size:14px}.kp .grid.list .nm{flex:1}'
+ '.kp .nm{font-weight:600;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kp .meta{font-size:12px;color:var(--kmut);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}'
+ '.kp .chk{position:absolute;top:10px;left:10px;width:18px;height:18px;accent-color:var(--kacc);z-index:2}.kp .grid.list .chk{position:static;flex:none}'
+ '.kp .bd{display:inline-block;border-radius:99px;padding:0 8px;font-size:11.5px;font-weight:700;line-height:18px;border:1px solid transparent}.kp .bd.tot{background:#e3f3ea;color:#17613a}.kp .bd.nhe{background:#fff3d6;color:#7a5200}.kp .bd.hong{background:var(--kwb);color:var(--kwarn)}.kp .bd.kc{background:#fbe3e1;color:var(--kbad)}.kp .bd.kq{background:#dde9fb;color:#1b4f9c}.kp .bd.mp{background:#ffe6cc;color:#94490a}.kp .bd.cho{background:var(--kbg);color:var(--kmut)}'
+ '.kp .detail{background:var(--kcard);border:1px solid var(--kline);border-radius:12px;margin-top:12px;padding:14px;display:none}.kp .detail.on{display:block}.kp .detail h3{margin:0 0 4px;font-size:17px;word-break:break-all}.kp .tabs{display:flex;gap:4px;border-bottom:1px solid var(--kline);margin:10px 0}.kp .tabs button{border:0;background:none;padding:7px 12px;border-bottom:2px solid transparent;color:var(--kmut);font-weight:600}.kp .tabs button.on{color:var(--kacc);border-color:var(--kacc)}'
+ '.kp .verdict{border-radius:10px;padding:10px 12px;font-weight:600;margin:8px 0}.kp .verdict.tot{background:#e3f3ea}.kp .verdict.kq{background:#dde9fb}.kp .verdict.mp{background:#ffe6cc}.kp .verdict.nhe{background:#fff3d6}.kp .verdict.hong{background:var(--kwb)}.kp .verdict.kc{background:#fbe3e1}'
+ '.kp .fd{display:grid;gap:6px;margin:8px 0;padding:0;list-style:none}.kp .fd li{display:flex;gap:8px;align-items:flex-start;padding:6px 8px;border-radius:8px;background:var(--kbg)}.kp .fd .ic{flex:none;width:18px;text-align:center;font-weight:800}.kp .fd .loi .ic{color:var(--kbad)}.kp .fd .canh-bao .ic{color:var(--kwarn)}.kp .fd .ok .ic{color:var(--kok)}.kp .fd small{display:block;color:var(--kmut)}'
+ '.kp .pv{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.kp .pv figure{margin:0;background:var(--kbg);border-radius:10px;padding:8px;text-align:center}.kp .pv img,.kp .pv embed{max-width:100%;max-height:360px;border-radius:6px}.kp .pv embed{width:100%;height:360px}.kp .pv figcaption{font-size:12px;color:var(--kmut);margin-top:6px}'
+ '.kp pre{background:#14201b;color:#d6efe3;border-radius:8px;padding:10px;overflow:auto;max-height:340px;font:12px/1.5 ui-monospace,Consolas,monospace;margin:0;white-space:pre}.kp .rep{white-space:pre-wrap;font:12.5px/1.55 ui-monospace,Consolas,monospace;background:var(--kbg);border-radius:8px;padding:10px;max-height:360px;overflow:auto}'
+ '.kp .foot{position:sticky;bottom:0;margin-top:12px;background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;box-shadow:0 -4px 14px rgba(0,0,0,.06)}.kp .foot .sp{flex:1}'
+ '.kp .prog{height:6px;border-radius:99px;background:var(--kbg);overflow:hidden;margin-top:8px}.kp .prog i{display:block;height:100%;background:var(--kacc);width:0;transition:width .15s}.kp .note{font-size:12.5px;color:var(--kmut)}.kp .empty{padding:40px 10px;text-align:center;color:var(--kmut)}'
+ '.kp .lockbox{background:var(--kcard);border:1px solid var(--kline);border-radius:12px;padding:18px;margin-bottom:12px}.kp .lockbox input{border:1px solid var(--kline);border-radius:8px;padding:8px;font:inherit}.kp .secbar{margin-bottom:12px}.kp .app{display:none;margin-bottom:12px}.kp .app.on{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--kcard);border:1px solid var(--kline);border-radius:10px;padding:8px 12px}'
+ '.kp{-webkit-text-size-adjust:100%;text-size-adjust:100%}'
+ '.kp .cuu{margin-bottom:14px;padding:10px;border:2px solid var(--kacc);border-radius:12px}.kp .cuu h4{margin:0 0 8px}.kp .cuu .it{cursor:pointer}.kp .th .dong{font:9px/1.3 ui-monospace,Consolas,monospace;padding:6px;white-space:pre-wrap;word-break:break-all;overflow:hidden;align-self:stretch;width:100%}'
+ '.kp .xem>img,.kp .xem>video{max-width:100%;max-height:60vh;display:block;margin:0 auto;border-radius:6px}.kp .xem>embed{width:100%;height:60vh}.kp .xem>audio{width:100%}.kp .xem .van{white-space:pre-wrap;word-break:break-word}'
+ '.kp .the .khoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kp .the .o{background:var(--kbg);border-radius:10px;padding:10px;text-align:center}.kp .the .o b{display:block;font-size:24px;color:var(--kacc)}.kp .the .o span{font-size:12px;color:var(--kmut)}.kp .the .dong1{border-left:3px solid var(--kacc);padding:4px 10px;margin:8px 0;word-break:break-word}.kp .the .tbl td:first-child{white-space:normal}'
+ '.kp .the .quy{margin-top:10px;border-radius:14px;padding:18px 14px;text-align:center;color:#fff;background:linear-gradient(135deg,#0d2b20,#1f5c46 60%,#8a6a1f);border:1px solid #d9b65a}.kp .the .quy>*{display:block}.kp .the .quy small{letter-spacing:.08em;color:#f1d58a;font-weight:700}.kp .the .quy b{font-size:34px;line-height:1.3;color:#ffe9a8}.kp .the .quy span{font-size:13px;margin-top:2px}.kp .the .quy em{font-size:11.5px;opacity:.75;margin-top:8px}'
+ '.kp .tbl{overflow:auto;max-height:360px}.kp .tbl table{border-collapse:collapse;font-size:12.5px}.kp .tbl td{border:1px solid var(--kline);padding:2px 8px;white-space:nowrap}'
+ '.kp .modal{position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px}.kp .modal .khung{background:var(--kcard);border-radius:12px;padding:14px;width:min(900px,100%);max-height:90vh;overflow:auto}.kp .modal .dau{display:flex;gap:8px;align-items:center;margin-bottom:8px}.kp .modal .dau b{flex:1;min-width:0;word-break:break-all}'
+ '.kp .tom{background:var(--kcard);border:2px solid var(--kacc);border-radius:12px;padding:10px 12px;margin:0 0 10px}.kp .tom p{margin:4px 0}.kp .tom .khoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}.kp .tom .o{background:var(--kacc2);border-radius:8px;padding:8px}.kp .tom .o span{display:block;font-size:12px;color:var(--kmut)}.kp .tom .o b{display:block;font-size:17px;color:var(--kacc)}.kp .meta .gt{flex:1 1 100%;white-space:pre-line;font-weight:600;color:var(--kacc)}'
+ '.kp .grid .duong{grid-column:1/-1;width:100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.kp .duong .btn{padding:4px 10px}.kp .it.thu .th{display:flex;align-items:center;justify-content:center}.kp .bia{display:block;width:64px;height:44px;background:#e9b949;border-radius:3px 6px 6px 6px;position:relative}.kp .bia:before{content:"";position:absolute;left:0;top:-8px;width:28px;height:8px;background:#e9b949;border-radius:5px 5px 0 0}'
+ '.kp .m-tot{--m:#1f8a4c}.kp .m-kq{--m:#2a6fd1}.kp .m-mp{--m:#e07b16}.kp .m-kc{--m:#c62f26}.kp .m-can-sua{--m:#7b4bc4}.kp .cat .dot,.kp .giai .dot{display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--m);flex:none}.kp .cat .dot{margin-right:-2px}.kp .cat span:nth-child(2){margin-right:auto}.kp .giai{flex-basis:100%;display:grid;gap:3px;margin:4px 8px;font-size:13px}.kp .giai div{display:flex;gap:8px;align-items:baseline}.kp .it.m-tot,.kp .it.m-kq,.kp .it.m-mp,.kp .it.m-kc{border-top:5px solid var(--m)}.kp .grid.list .it.m-tot,.kp .grid.list .it.m-kq,.kp .grid.list .it.m-mp,.kp .grid.list .it.m-kc{border-top-width:1px;border-left:6px solid var(--m)}'
+ '.kp .detail.noi{position:fixed;top:0;right:0;bottom:0;width:min(640px,100%);margin:0;overflow:auto;overscroll-behavior:contain;z-index:900;border-radius:12px 0 0 12px;box-shadow:-8px 0 30px rgba(0,0,0,.25)}.kp .tien.chay{position:sticky;top:0;z-index:5;background:var(--kcard);border:1px solid var(--kline);border-radius:10px;padding:4px 10px 8px;box-shadow:0 4px 12px rgba(0,0,0,.08)}'
+ '.kp .main{display:block}.kp .side{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin-bottom:10px}.kp .side h4{flex-basis:100%;margin:4px 8px 0}.kp .side .cat{width:auto}.kp .side .note{flex-basis:100%;margin:2px 8px}'
+ 'div.kp.laapp .drop{background:transparent;border:2px solid transparent;padding:4px 0}div.kp.laapp .drop.on{border-color:var(--kacc);border-style:dashed}div.kp.laapp .kph{font-size:26px}div.kp.laapp .kpo{background:var(--kcard);box-shadow:0 8px 24px rgba(20,60,45,.14)}div.kp.nha .kpo{padding:22px;min-height:230px}div.kp.nha .kpo>b{font-size:18px;margin-bottom:6px}div.kp.nha .kpo .btn{font-size:15px;padding:10px 16px}div.kp.nha>div>.main,div.kp.nha .foot{display:none}div.kp.nha .drop{margin-top:18px}'
+ 'div.kp .drop>.kph{display:block;width:100%;margin:0 0 8px;font-size:18px}div.kp .drop>.kpc{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;width:100%;margin:0;text-align:left}.kp .kpo{border:1px solid var(--kline);border-radius:10px;padding:12px;min-width:0;overflow-wrap:anywhere}.kp .kpo>b{display:block}.kp .drop .kpo p{display:block;margin:4px 0 8px;font-size:13.5px;width:auto}.kp .kpo .btn{margin:0 8px 8px 0}.kp .kpd{display:flex;gap:8px;align-items:center;margin:4px 0}.kp .kpd .btn{margin:0;flex:none}.kp .kpd span{min-width:0}@media(max-width:760px){.kp .bar,.kp .foot,.kp .app.on,.kp .drop{display:block}.kp .bar>*,.kp .foot>*,.kp .app.on>*,.kp .drop>*{display:inline-block;vertical-align:middle;margin:0 8px 8px 0;max-width:100%;box-sizing:border-box}.kp .bar>.seg{display:inline-flex}.kp .bar input[type=search]{display:block;width:100%;margin-right:0}.kp .secbar .note,.kp .foot .note,.kp .drop p{display:block;width:100%;margin-right:0}.kp .foot .sp{display:none}.kp .foot{position:static}.kp .drop{text-align:center}.kp .drop p{margin:6px 0 0}.kp .grid.list .it{flex-wrap:wrap}.kp .grid.list .nm{flex:1 1 calc(100% - 110px);min-width:0;white-space:normal;word-break:break-all}.kp .grid.list .meta{flex:1 1 100%}.kp .grid.list .th{width:48px}}';
function h(tag, at, ch) { var e = document.createElement(tag); if (at) for (var k in at) { if (k === 'text') e.textContent = at[k]; else if (k === 'html') e.innerHTML = at[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), at[k]); else if (at[k] !== false && at[k] !== null && at[k] !== undefined) e.setAttribute(k, at[k] === true ? '' : at[k]); } (ch || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
var LABEL = { tot: 'Tốt', nhe: 'Lưu ý', hong: 'Hỏng', 'khong-cuu': 'Khó cứu', cho: 'Đang chờ' };
var CLS = { tot: 'tot', nhe: 'nhe', hong: 'hong', 'khong-cuu': 'kc', cho: 'cho' };
function nhanBac(it) { return it.status === 'loi' ? 'Lỗi đọc' : it.a && it.score !== undefined ? KP.bac(it.score).ten : it.a ? 'Chưa tính' : LABEL.cho; }
function lop(it) { return it.status === 'loi' ? 'kc' : it.a && it.score !== undefined ? KP.bac(it.score).id : 'cho'; }
function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
function readFile(f) { return f.arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
function ty(it) { var e = (it.a && it.a.loai && it.a.loai !== 'unknown' && it.a.loai !== 'zero') ? (KP.types[it.a.loai].ext.indexOf(U.extOf(it.name)) >= 0 ? U.extOf(it.name) : KP.types[it.a.loai].ext[0] || it.a.loai) : (U.extOf(it.name) || '?'); return e.toUpperCase().slice(0, 5); }

/* Ổ/USB/thẻ có đoạn hỏng: đọc cả file sẽ lỗi. Đọc từng đoạn, đoạn lỗi chia nhỏ dần rồi lấp 0, giữ phần còn đọc được. Chỉ đọc.
   Trả về {b, mat (số byte mất)}; không đọc được byte nào thì báo lỗi như thường. */
KP.docTungDoan = function (f) {
  var out = new Uint8Array(f.size), mat = 0, loiLien = 0, q = [];
  for (var o = 0; o < f.size; o += 1048576) q.push([o, Math.min(f.size, o + 1048576)]);
  function mot() {
    var d = q.shift(); if (!d) return mat >= f.size ? Promise.reject(new Error('không đọc được byte nào')) : Promise.resolve({ b: out, mat: mat });
    return f.slice(d[0], d[1]).arrayBuffer().then(function (x) { out.set(new Uint8Array(x), d[0]); loiLien = 0; }, function () {
      var n = d[1] - d[0];
      if (n > 4096 && loiLien < 24) { loiLien++; var k = Math.max(4096, Math.ceil(n / 16 / 4096) * 4096), c = []; for (var p = d[0]; p < d[1]; p += k) c.push([p, Math.min(d[1], p + k)]); q = c.concat(q); }
      else mat += n; // lỗi liên tiếp quá nhiều: thôi chia nhỏ, tránh ép ổ hỏng đọc lại mãi
    }).then(mot);
  }
  return mot();
};
KP.mountUI = function (el, opts) {
  opts = opts || {};
  var st = { items: [], cat: 'all', health: 'all', q: '', sort: 'cuu', view: 'grid', thumb: true, cur: null, tab: 'chan-doan', busy: false, stop: false, nid: 1, sel: {}, tong: 0, xong: 0, repaired: 0 };
  try { var sv = JSON.parse(localStorage.getItem('kp-ui') || '{}'); if (sv.thumb === false) st.thumb = false; if (sv.view) st.view = sv.view; if (sv.chu === true) st.chu = true; } catch (e) { }
  function save() { try { localStorage.setItem('kp-ui', JSON.stringify({ thumb: st.thumb, view: st.view, chu: !!st.chu })); } catch (e) { } }
  if (!document.getElementById('kp-css')) { var s = document.createElement('style'); s.id = 'kp-css'; s.textContent = CSS; document.head.appendChild(s); }
  el.innerHTML = ''; var root = h('div', { 'class': 'kp' }); el.appendChild(root);
  // trên trang web không có thanh tiêu đề riêng nên ghi tên, bản và giờ cập nhật ngay đầu công cụ (app đã có ở tiêu đề)
  if (!(opts && opts.app)) root.appendChild(h('div', { 'class': 'phienban', text: KP.TEN + ' · bản ' + KP.VERSION + ' · cập nhật ' + KP.CAPNHAT }));

  // ---- khung ----
  var appBar = h('div', { 'class': 'app' });
  var safe = h('div', { 'class': 'safe', html: '<b>An toàn:</b> file chạy ngay trên máy bạn, không tải lên mạng. Công cụ <b>chỉ đọc</b> file gốc; lưu ra là <b>file mới</b> đúng tên, đúng đuôi trong thư mục khôi phục riêng, không đè lên file gốc.' });
  var inFile = h('input', { type: 'file', multiple: true, style: 'display:none' }), inDir = h('input', { type: 'file', webkitdirectory: true, multiple: true, style: 'display:none' }), inImg = h('input', { type: 'file', style: 'display:none' });
  // "Bạn bị gì?": ba tình huống, mỗi ô chỉ có đúng nút của tình huống đó
  var quet = h('div', { 'class': 'kpq' }, [h('p', { 'class': 'note', html: 'Trang web <b>không đọc được ổ đĩa thật</b>. Hãy mở <b>app Windows</b> (KhoiPhucFile-Windows.zip), ô này sẽ có nút quét ổ. Máy không chạy được app: tạo file ảnh ổ rồi dùng ô 3.' })]);
  function oChon(tieuDe, moTa, noiDung) { return h('div', { 'class': 'kpo' }, [h('b', { text: tieuDe }), h('p', { text: moTa })].concat(noiDung)); }
  var drop = h('div', { 'class': 'drop' }, [
    h('h3', { 'class': 'kph', text: 'Bạn bị gì?' }),
    h('div', { 'class': 'kpc' }, [
      oChon('1. File vẫn còn, nhưng mở bị lỗi', 'Chọn file hoặc cả thư mục, hoặc kéo thả vào khung này.', [h('button', { 'class': 'btn pri', text: 'Chọn file…', onclick: function () { inFile.click(); } }), h('button', { 'class': 'btn pri', text: 'Chọn cả thư mục…', onclick: function () { inDir.click(); } })]),
      oChon('2. Lỡ xóa file, hoặc lỡ format ổ / thẻ nhớ', 'Ngừng chép thêm vào ổ hoặc thẻ đó ngay. Không chọn thư mục: file đã xóa không còn nằm trong đó.', [quet]),
      oChon('3. Đã có file ảnh ổ (.img .dd .bin)', 'Ảnh ổ tạo bằng Win32 Disk Imager, ddrescue hoặc DiskGenius (hợp khi ổ đang hỏng).', [h('button', { 'class': 'btn', text: 'Nạp ảnh ổ…', onclick: function () { inImg.click(); } })])]),
    inFile, inDir, inImg]);
  var side = h('div', { 'class': 'side' }), bar = h('div', { 'class': 'bar' }), grid = h('div', { 'class': 'grid' }), progWrap = h('div', { 'class': 'prog', style: 'display:none' }, [h('i')]), status = h('div', { 'class': 'note' });
  var cuuEl = h('div', { 'class': 'cuu', style: 'display:none' }), cuaSo = h('div');
  var tien = h('div', { 'class': 'tien' }, [progWrap, status]), detail = h('div', { 'class': 'detail noi' }), foot = h('div', { 'class': 'foot' });
  var tomEl = h('div', { 'class': 'tom', style: 'display:none' });
  var warnEl = h('div', { 'class': 'verdict kc', style: 'display:none' }), diskEl = h('div', { 'class': 'verdict nhe', style: 'display:none' }), main = h('div', { 'class': 'main' }, [side, h('div', null, [tomEl, bar, tien, warnEl, diskEl, cuuEl, grid, detail])]);
  var SEC = KP.secure, bodyEl = h('div'), lockEl = h('div', { 'class': 'lockbox', style: 'display:none' }), secBar = h('div', { 'class': 'bar secbar' }), histEl = h('div', { 'class': 'detail' }), idleT = null;
  [appBar, safe, drop, main, foot].forEach(function (x) { bodyEl.appendChild(x); }); root.appendChild(secBar); root.appendChild(lockEl); root.appendChild(histEl); root.appendChild(bodyEl); bodyEl.appendChild(cuaSo);

  // ---- khóa bảo mật + lịch sử (cục bộ, mã hóa) ----
  function fmtT(t) { return new Date(t).toLocaleString('vi-VN'); }
  function secRender() {
    secBar.innerHTML = ''; var locked = SEC.ok() && SEC.hasPin() && !SEC.unlocked();
    bodyEl.style.display = locked ? 'none' : ''; secBar.style.display = locked ? 'none' : ''; lockEl.style.display = locked ? 'block' : 'none'; if (locked) { histEl.className = 'detail'; showLock('mo'); return; }
    if (!SEC.ok()) { secBar.appendChild(h('span', { 'class': 'note', text: 'Trình duyệt này không cho lưu cục bộ (hoặc đang mở file trực tiếp) nên chưa dùng được khóa và lịch sử.' })); return; }
    if (!SEC.hasPin()) { secBar.appendChild(h('span', { html: '<b>Khóa bảo mật:</b> chưa đặt. Đặt mã (≥ 6 ký tự) để khóa công cụ và bật lịch sử ' + SEC.MAX + ' lần gần nhất (lưu mã hóa trên máy này).' })); secBar.appendChild(h('button', { 'class': 'btn pri', text: 'Đặt mã khóa', onclick: function () { showLock('dat'); lockEl.style.display = 'block'; } })); return; }
    secBar.appendChild(h('span', { html: '<b>Đã mở khóa</b> · lịch sử ' + SEC.count() + '/' + SEC.MAX + ' lần (' + Math.ceil(SEC.size() / 1024) + ' KB, mã hóa)' }));
    secBar.appendChild(h('button', { 'class': 'btn', text: 'Lịch sử', onclick: showHist })); secBar.appendChild(h('button', { 'class': 'btn', text: 'Đổi mã', onclick: function () { showLock('doi'); lockEl.style.display = 'block'; } })); secBar.appendChild(h('button', { 'class': 'btn pri', text: 'Khóa ngay', onclick: lockNow }));
  }
  function showLock(mode) {
    lockEl.innerHTML = ''; var msg = h('div', { 'class': 'note', style: 'min-height:18px' }), a = h('input', { type: 'password', placeholder: mode === 'doi' ? 'Mã hiện tại' : mode === 'dat' ? 'Mã mới (≥ 6 ký tự)' : 'Nhập mã khóa', autocomplete: 'off' }), b = h('input', { type: 'password', placeholder: mode === 'doi' ? 'Mã mới (≥ 6 ký tự)' : 'Nhập lại mã', autocomplete: 'off', style: mode === 'mo' ? 'display:none' : '' });
    function fail(e) { msg.textContent = (e && e.message) || String(e); }
    function go() {
      if (mode === 'mo') SEC.unlock(a.value).then(function () { a.value = ''; secRender(); armIdle(); }, fail);
      else if (mode === 'dat') { if (a.value !== b.value) return fail('Hai lần nhập chưa giống nhau'); SEC.setPin(a.value).then(function () { secRender(); armIdle(); }, fail); }
      else SEC.changePin(a.value, b.value).then(function () { lockEl.style.display = 'none'; secRender(); }, fail);
    }
    [a, b].forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); });
    lockEl.appendChild(h('h3', { text: mode === 'mo' ? 'Công cụ đang khóa' : mode === 'dat' ? 'Đặt mã khóa' : 'Đổi mã khóa' }));
    lockEl.appendChild(h('p', { 'class': 'note', text: mode === 'mo' ? 'Nhập mã để xem công cụ và lịch sử đã lưu. Không có mã thì không xem được lịch sử.' : 'Mã không lưu ở đâu cả; quên mã thì chỉ còn cách xóa khóa và lịch sử.' }));
    lockEl.appendChild(h('div', { style: 'display:grid;gap:8px;max-width:320px' }, [a, b, h('button', { 'class': 'btn pri', text: mode === 'mo' ? 'Mở khóa' : 'Lưu', onclick: go }), msg]));
    if (mode === 'mo') { var armed = false; lockEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:12px', text: 'Quên mã (xóa khóa + toàn bộ lịch sử)', onclick: function () { if (!armed) { armed = true; this.textContent = 'Bấm lần nữa để xác nhận xóa'; return; } SEC.reset(); secRender(); } })); }
    else lockEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:12px', text: 'Hủy', onclick: function () { lockEl.style.display = 'none'; secRender(); } }));
    setTimeout(function () { a.focus(); }, 0);
  }
  function lockNow() { SEC.lock(); histEl.className = 'detail'; histEl.innerHTML = ''; st.items = []; st.sel = {}; st.cur = null; st.histId = null; st.xong = 0; st.repaired = 0; bytesCache = { id: -1 }; clearTimeout(idleT); render(); secRender(); }
  function armIdle() { clearTimeout(idleT); if (SEC.unlocked()) idleT = setTimeout(lockNow, 10 * 60 * 1000); }
  ['pointerdown', 'keydown'].forEach(function (ev) { root.addEventListener(ev, armIdle, true); });
  function autoSave() {
    if (!SEC.unlocked() || !st.items.length) return; var c = { tot: 0, nhe: 0, hong: 0, kc: 0 };
    st.items.forEach(function (i) { if (i.a) c[i.a.suckhoe === 'khong-cuu' ? 'kc' : i.a.suckhoe]++; });
    var e = { id: st.histId, ts: Date.now(), n: st.items.length, c: c, kp: 0, ver: KP.VERSION, rows: st.items.slice(0, 1500).map(function (i) { return { n: i.name, z: i.size, l: i.a ? i.a.nhan : '?', s: i.a ? i.a.suckhoe : '?', sc: i.score, r: (i.rep || []).map(function (o) { return o.name; }) }; }), md: summaryMd().slice(0, 150000) };
    if (st.histId) { SEC.get(st.histId).then(function (old) { if (old) e.kp = old.kp || 0; return SEC.add(e, true); }).then(secRender, function () { }); } else SEC.add(e).then(function (id) { st.histId = id; secRender(); }, function () { });
  }
  function markRec(l) { if (!SEC.unlocked() || !st.histId || !l.length) return; SEC.update(st.histId, function (e) { e.kp = (e.kp || 0) + l.length; e.kpTen = (e.kpTen || []).concat(l.map(function (i) { return i.name; })).slice(-300); }).then(secRender, function () { }); }
  function showHist() {
    histEl.className = 'detail on'; histEl.innerHTML = ''; histEl.appendChild(h('div', { style: 'display:flex;justify-content:space-between;gap:8px' }, [h('h3', { text: 'Lịch sử quét/khôi phục (tối đa ' + SEC.MAX + ' lần gần nhất)' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { histEl.className = 'detail'; } })]));
    histEl.appendChild(h('p', { 'class': 'note', text: 'Chỉ lưu tên file, chẩn đoán và báo cáo (mã hóa, trên máy này). KHÔNG lưu nội dung file của bạn và không đưa lên mạng. Lần thứ ' + (SEC.MAX + 1) + ' sẽ tự xóa lần cũ nhất; quá tải thì bấm Xóa.' }));
    SEC.list().then(function (rows) {
      if (!rows.length) histEl.appendChild(h('p', { text: 'Chưa có lần nào. Quét xong một lô file là tự lưu.' }));
      rows.forEach(function (e) {
        var rep = h('div', { 'class': 'rep', style: 'display:none', text: e.md || '' });
        histEl.appendChild(h('div', { 'class': 'it', style: 'cursor:default;margin-bottom:8px' }, [h('div', { 'class': 'nm', text: fmtT(e.ts) + ' · ' + e.n + ' file' }), h('div', { 'class': 'meta', text: e.c.tot + ' tốt · ' + e.c.nhe + ' lưu ý · ' + e.c.hong + ' hỏng · ' + e.c.kc + ' khó cứu · đã lưu khôi phục ' + (e.kp || 0) + ' file' }),
          h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, [h('button', { 'class': 'btn', text: 'Xem báo cáo', onclick: function () { rep.style.display = rep.style.display === 'none' ? 'block' : 'none'; } }), h('button', { 'class': 'btn', text: 'Tải báo cáo (.md)', onclick: function () { download('lich-su-' + e.ts + '.md', U.utf8(e.md || '')); } }), h('button', { 'class': 'btn', text: 'Xóa lần này', onclick: function () { SEC.remove(e.id); secRender(); showHist(); } })]), rep]));
      });
      if (rows.length) histEl.appendChild(h('button', { 'class': 'btn', text: 'Xóa toàn bộ lịch sử', onclick: function () { SEC.clearHistory(); secRender(); showHist(); } }));
    });
  }

  // ---- nhận file ----
  function addFiles(list) {
    var arr = Array.prototype.slice.call(list).filter(function (f) { return f && f.name && !/^(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(f.name); });
    arr.forEach(function (f) { st.items.push({ id: st.nid++, name: f.webkitRelativePath || f.name, size: f.size, read: function () { return readFile(f); }, file: f, status: 'cho', cat: 'khac', mtime: f.lastModified || 0 }); });
    st.tong = st.items.length; render(); run();
  }
  inFile.onchange = function () { addFiles(inFile.files); inFile.value = ''; };
  inDir.onchange = function () { addFiles(inDir.files); inDir.value = ''; };
  inImg.onchange = function () { if (inImg.files[0]) diskFirst(inImg.files[0]); inImg.value = ''; };
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('on'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('on'); }); });
  drop.addEventListener('drop', function (e) {
    var its = e.dataTransfer.items, files = [], pend = 0;
    function walk(en, path) { if (en.isFile) { pend++; en.file(function (f) { try { Object.defineProperty(f, 'webkitRelativePath', { value: path + f.name }); } catch (x) { } files.push(f); if (--pend === 0) addFiles(files); }); } else if (en.isDirectory) { var rd = en.createReader(); (function more() { pend++; rd.readEntries(function (es) { if (es.length) { es.forEach(function (x) { walk(x, path + en.name + '/'); }); more(); } if (--pend === 0 && files.length) addFiles(files); }); })(); } }
    if (its && its.length && its[0].webkitGetAsEntry) { for (var i = 0; i < its.length; i++) { var en = its[i].webkitGetAsEntry(); if (en) walk(en, ''); } if (!pend && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); } else addFiles(e.dataTransfer.files);
  });

  // ---- cắt tìm file trong ảnh ổ ----
  function diskFirst(f) {
    st.busy = true; st.stop = false; var rd = KP.disk.fileReader(f);
    diskEl.style.display = 'block'; nha(); diskEl.textContent = 'Đang đọc bảng phân vùng và hệ tệp của ' + f.name + '…';
    KP.disk.survey(rd, f.size, { stop: function () { return st.stop; }, onProg: function (p, m) { showProg(p, m); } }).then(function (rep) {
      var L = ['<b>Phân tích ổ/ảnh ổ (chỉ đọc)</b>', '<ul style="margin:6px 0 0 18px">'].concat(rep.ghi.map(function (x) { return '<li>' + esc(x) + '</li>'; }));
      if (rep.dem) L.push('<li><b>' + rep.dem.tong + ' file còn thấy được tên</b> (' + rep.dem.daXoa + ' đã xóa, ' + rep.dem.conGhi + ' còn trong bảng cũ/đã bị format). Tên đầy đủ có thể mất nếu chỉ còn mục tên ngắn.</li>');
      L.push('<li>Sau đó công cụ cắt tìm theo nội dung để lấy thêm file không còn tên (tên sẽ là tim-duoc-xxxxx).</li></ul><p class="note">Format nhanh chỉ xóa danh sách file, dữ liệu thường còn nếu CHƯA ghi gì mới lên ổ. Đã ghi nhiều vào ổ thì khả năng cứu giảm.</p>');
      diskEl.innerHTML = L.join('');
      rep.ents.slice(0, 20000).forEach(function (e) { st.items.push({ id: st.nid++, ghiDe: /ghi đè|bị file mới chiếm/.test(e.ghiChu || '') ? e.ghiChu : '', name: (e.inuse ? '' : '[đã xóa] ') + (e.ghiChu ? '[' + e.ghiChu + '] ' : '') + e.path, size: e.size, mtime: e.mtime || 0, status: 'cho', cat: 'khac', carved: true, dis: true, conTrenThe: !!e.inuse, vung: e.kind === 'fat' ? [e.off, e.off + e.size] : null, read: function () { return KP.disk.extract(rd, e); } }); });
      st.tong = st.items.length; st.sauPhanTich = function () { carveImage(f); }; render(); run();
    }, function (err) { diskEl.textContent = 'Không phân tích được hệ tệp (' + err + '); chuyển sang cắt tìm theo nội dung.'; carveImage(f); });
  }
  function carveImage(f) {
    st.busy = true; st.stop = false; var CH = 128 * 1048576, OV = 24 * 1048576, off = 0, found = 0, seen = {}, covered = 0, gioQuet = 0;
    var EXT = { jpg: 'jpg', png: 'png', pdf: 'pdf', zip: 'zip', gif: 'gif', psd: 'psd', ole: 'ole', skp: 'skp', dwg: 'dwg', bmp: 'bmp', webp: 'webp', raf: 'raf', orf: 'orf', rw2: 'rw2', cr3: 'cr3', heic: 'heic', mp4: 'mp4', mov: 'mov' };
    showProg(0, 'Đang cắt tìm file trong ảnh ổ ' + f.name + '… (xong đoạn đầu sẽ hiện thời gian còn lại)');
    function addItem(r, go) {
      seen[go] = 1; if (r.length < 512) return; if (go < covered) return; if (!r.uocLuong) covered = Math.max(covered, go + r.length); found++;
      var nm = (r.tenMay || 'tim-duoc-' + ('00000' + found).slice(-5)) + '@' + go.toString(16) + '.' + (r.duoi || (r.loai === 'raw' ? (r.cr2 ? 'cr2' : 'tif') : (EXT[r.loai] || 'bin'))), L = Math.min(r.length, 2e9);
      if (r.xem) { var x0 = go - r.offset + r.xem.off, x1 = x0 + r.xem.len; found++; st.items.push({ id: st.nid++, viTri: x0, name: r.xem.ten + '@' + x0.toString(16) + '.jpg', size: r.xem.len, status: 'cho', cat: 'khac', carved: true, read: function () { return f.slice(x0, x1).arrayBuffer().then(function (x) { return new Uint8Array(x); }); } }); } // ảnh JPEG nhúng: xem được ngay, kể cả khi RAW hỏng
      st.items.push({ id: st.nid++, viTri: go, name: nm, size: L, status: 'cho', cat: 'khac', carved: true, read: function () { return f.slice(go, go + L).arrayBuffer().then(function (x) { return new Uint8Array(x); }); } });
      if (r.ghep && r.loai === 'jpg') { var g0 = go - r.offset + r.ghep.off, g1 = go - r.offset + r.ghep.end; st.items.push({ id: st.nid++, viTri: go, name: nm.replace(/\.jpg$/, '') + '.ghep-doan.jpg', size: L + g1 - g0, status: 'cho', cat: 'khac', carved: true, read: function () { return Promise.all([f.slice(go, go + L).arrayBuffer(), f.slice(g0, g1).arrayBuffer()]).then(function (x) { var o = new Uint8Array(x[0].byteLength + x[1].byteLength); o.set(new Uint8Array(x[0]), 0); o.set(new Uint8Array(x[1]), x[0].byteLength); return o; }); } }); }
    }
    (function step() {
      if (st.dangLuu) return setTimeout(step, 300);
      if (st.stop || off >= f.size) { st.busy = false; showProg(null); status.textContent = (st.stop ? 'Đã dừng. ' : 'Xong. ') + 'Tìm thấy ' + found + ' file trong ảnh ổ (mục "Tìm thấy theo chữ ký").'; render(); run(); return; }
      var t0 = Date.now();
      f.slice(off, Math.min(f.size, off + CH + OV)).arrayBuffer().then(function (ab) {
        var b = new Uint8Array(ab), res = KP.carve(b, { minKB: 1, max: 20000 }), more = off + CH + OV < f.size, p = Promise.resolve();
        res.forEach(function (r) {
          var go = off + r.offset; if (seen[go]) return; if (r.offset >= CH && off + CH < f.size) return;
          p = p.then(function () { // file chạm mép cửa sổ đọc: đọc lại từ đầu file với cửa sổ lớn hơn để biết độ dài thật
            if (more && r.cut && r.offset + r.length >= b.length - 8) return f.slice(go, Math.min(f.size, go + 192 * 1048576)).arrayBuffer().then(function (x2) { var r2 = KP.carve(new Uint8Array(x2), { minKB: 1, max: 4 }).filter(function (q) { return q.offset === 0; })[0]; if (r2) r = r2; });
          }).then(function () { addItem(r, go); });
        });
        if (KP.ghepManh) p = p.then(function () { // ghép file phân mảnh (chỉ nhận khi tổng kiểm đúng), chạy từng phần 50 ms
          var v = KP.ghepManh.taoViec(b);
          status.textContent = 'Đang thử ghép file bị phân mảnh…';
          return new Promise(function (xong) { (function lat() { if (st.stop || v.buoc(50)) return xong(); setTimeout(lat, 0); })(); }).then(function () {
            v.ketQua.forEach(function (r) {
              if (r.offset >= CH && off + CH < f.size) return; // cửa sổ sau sẽ lo
              var manh = r.ghepManh.map(function (m) { return [off + m[0], off + m[0] + m[1]]; }), x = KP.carveExtract(b, r); found++;
              st.items.push({ id: st.nid++, name: 'ghep-manh-' + ('00000' + found).slice(-5) + '@' + (off + r.offset).toString(16) + '.' + x.name.split('.').pop(), size: r.length, status: 'cho', cat: 'khac', carved: true, read: function () { return Promise.all(manh.map(function (m) { return f.slice(m[0], m[1]).arrayBuffer(); })).then(function (a) { return U.concat(a.map(function (y) { return new Uint8Array(y); })); }); } });
            });
          });
        });
        return p;
      }).then(function () {
        off += CH; gioQuet += Date.now() - t0; showProg(Math.min(1, off / f.size), 'Đã quét ' + U.fmtSize(Math.min(off, f.size)) + ' / ' + U.fmtSize(f.size) + ' – tìm thấy ' + found + ' file' + (off < f.size ? ' · ' + conLai(gioQuet / off * (f.size - off)) + ' (' + U.fmtSize(off / Math.max(1, gioQuet) * 1000) + '/giây), sau đó còn bước phân tích file' : '')); st.tong = st.items.length; setTimeout(step, 0);
      }).catch(function (e) { st.busy = false; showProg(null); render(); run(); status.textContent = 'Cắt tìm dừng ở ' + U.fmtSize(off) + ' vì không đọc được (' + (e && e.message || e) + '). Tìm thấy ' + found + ' file trước đó.'; });
    })();
  }
  function showProg(p, msg) { tien.classList.toggle('chay', p !== null); if (p === null) { progWrap.style.display = 'none'; return; } progWrap.style.display = 'block'; progWrap.firstChild.style.width = Math.round(p * 100) + '%'; if (msg) status.textContent = msg; }

  /* Sau khi phân tích xong: file hỏng có bản dự phòng nguyên vẹn trong lô (.bak, .sv$, .skb, Revit .0001…) thì đính kèm làm bản khôi phục */
  /* File đã xóa có tên nhưng đầu file không còn: cùng tấm ảnh đó có thể đã được cắt tìm ra ở chỗ khác (tim-duoc-…).
     Chỉ nhận khi giờ chụp lệch <= 2 giây, cỡ lệch <= 64 KB và CHỈ MỘT file khớp. */
  function ghepTheoGioChup() {
    var tim = st.items.filter(function (x) { return /^tim-duoc-/.test(x.name) && x.a && x.a.suckhoe === 'tot' && x.mtime && !x.daNhan; });
    st.items.forEach(function (it) {
      if (!it.dis || it.nguon || !it.mtime || !it.a || (it.rep || []).length || !(khongLuu(it) || it.a.suckhoe === 'hong')) return;
      var duoi = U.extOf(it.name), ung = tim.filter(function (x) { return !x.daNhan && U.extOf(x.name) === duoi && Math.abs(x.mtime - it.mtime) <= 2000 && Math.abs(x.size - it.size) <= 65536; });
      if (ung.length !== 1) return;
      var src = ung[0]; src.daNhan = it.nguon = src; it.khongMo = false; it.read = src.read; it.url = src.url; it.pv = src.pv; it.score = 85;
      it.a = Object.assign({}, src.a, { name: it.a.name, suckhoe: 'nhe', findings: [{ nivel: 'canh-bao', ma: 'tim-lai', tieuDe: 'Đã tìm lại được ảnh này ở chỗ khác trên thẻ: ' + src.name, chiTiet: 'Khớp giờ chụp và cỡ file. Hãy mở xem đúng tấm chưa.' }].concat(src.a.findings) });
    });
  }
  function ghepDuPhong() {
    ghepTheoGioChup();
    var list = st.items.map(function (x) { return { name: x.name.replace(/^\[đã xóa\] /, ''), loai: x.a && x.a.loai, suckhoe: x.a && x.a.suckhoe, mtime: x.mtime, size: x.size }; });
    var map = KP.ghepBanDuPhong(list), q = Promise.resolve();
    st.items.forEach(function (it) {
      if (it.daSoByte || !it.a || it.a.suckhoe === 'tot' || it.size > 400 * 1048576) return; it.daSoByte = true;
      var ung = st.items.filter(function (x) { return x !== it && x.a && x.a.suckhoe === 'tot' && x.a.loai === it.a.loai && x.size >= it.size && x.size <= 400 * 1048576; }).sort(function (x, y) { return (x.a.ctx.meta.saiDuoi ? 1 : 0) - (y.a.ctx.meta.saiDuoi ? 1 : 0); }).slice(0, 4);
      ung.forEach(function (src) {
        q = q.then(function () {
          if (it.coBanGoc) return;
          return Promise.all([it.read(), src.read()]).then(function (hai) {
            if (!KP.cungNoiDung(hai[0], hai[1])) return;
            var ten = U.baseOf(src.name.replace(/^\[đã xóa\] /, '')); if (src.a.ctx.meta.saiDuoi) ten = U.stem(ten) + '.' + KP.duoiDung(src.a.ctx.det, U.extOf(ten));
            it.coBanGoc = src.name;
            (it.rep = it.rep || []).unshift({ name: ten, bytes: hai[1], tin: 100, mota: 'BẢN NGUYÊN VẸN có sẵn trong cùng lô: ' + src.name + ' (mọi byte còn lại của file hỏng đều trùng)' });
            (it.actions = it.actions || []).push('Tìm thấy bản nguyên vẹn của chính file này: ' + src.name + '.');
          }, function () { });
        });
      });
    });
    Object.keys(map).forEach(function (k) {
      var it = st.items[+k]; if (it.daGhep) return; it.daGhep = true;
      map[k].slice(0, 2).forEach(function (m) {
        var src = st.items[m.i]; if (src.size > 400 * 1048576) return;
        q = q.then(function () { return src.read().then(function (b) {
          var ten = U.baseOf(it.name.replace(/^\[đã xóa\] /, '')), ngay = src.mtime ? ', sửa lần cuối ' + new Date(src.mtime).toLocaleString('vi-VN') : '';
          (it.rep = it.rep || []).push({ name: ten, bytes: b, tin: m.tin, mota: 'BẢN DỰ PHÒNG còn nguyên: ' + src.name + ' (' + m.lyDo + ngay + '). Có thể cũ hơn file hỏng, hãy mở kiểm tra.' });
          (it.actions = it.actions || []).push('Tìm thấy bản dự phòng nguyên vẹn: ' + src.name + ' (' + m.lyDo + ').');
        }, function () { }); });
      });
    });
    return q;
  }

  var GIU = KP.GIU === undefined ? 300 * 1048576 : KP.GIU, dangGiu = 0;
  /* Chỉ giữ lại phần nhỏ sau khi phân tích: a.ctx giữ NGUYÊN nội dung file, quét thẻ vài GB là hết bộ nhớ và mọi file sau đó đều "Lỗi đọc". */
  function gonBoNho(it, b) {
    var c = it.a.ctx; it.a.ctx = { meta: c.meta, det: c.det };
    (it.rep || []).forEach(function (o) { if (o.bytes.byteLength * 2 < o.bytes.buffer.byteLength) o.bytes = U.copy(o.bytes); });
    if (!it.mtime) it.mtime = ngayTrongFile(b);
    var co = (it.rep || []).reduce(function (t, o) { return t + o.bytes.length; }, it.pv && it.pv.bytes ? it.pv.bytes.length : 0);
    if (it.file || !it.read || dangGiu + co <= GIU) { dangGiu += co; return; }
    // đã giữ đủ nhiều: chỉ nhớ tên + cỡ, khi xem hoặc lưu thì đọc lại từ thẻ
    (it.rep || []).forEach(function (o) { o.bytes = { length: o.bytes.length, nhe: true }; });
    if (it.pv) it.pv.bytes = null; // ảnh thu nhỏ (it.url) giữ lại
  }
  function ngayTrongFile(b) { var m = /((?:19|20)\d\d):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(U.latin1(b.subarray(0, 65536))); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0; }
  function canDocLai(it) { return (it.rep || []).some(function (o) { return o.bytes.nhe; }); }
  function dungLai(it) { // trả về danh sách bản khôi phục có đủ nội dung (không giữ lại trong bộ nhớ)
    if (!canDocLai(it)) return Promise.resolve(it.rep || []);
    return it.read().then(function (b) { var a = KP.analyze(b, it.name.replace(/^.*[\\\/]/, ''), { boQuaHash: true }), moi = KP.repair(b, it.name, a);
      return it.rep.map(function (o) { if (!o.bytes.nhe) return o; var m = moi.filter(function (x) { return x.name === o.name; })[0]; return { name: o.name, bytes: m ? m.bytes : b, mota: o.mota, tin: o.tin }; }); });
  }
  /* Đọc ổ/thẻ lỗi: thử lại một lần; lỗi 4 file liền thì DỪNG (không đánh dấu hỏng cả trăm file), cho bấm đọc tiếp */
  var loiLien = 0;
  function loiO(it, e, next) {
    var ly = String(e && e.message || e);
    if (!it.thuLai) { it.thuLai = 1; it.status = 'cho'; return setTimeout(next, 500); }
    it.status = 'loi'; it.err = 'Không đọc được từ thẻ/ổ: ' + ly; st.xong++;
    if (++loiLien < 4) return setTimeout(next, 0);
    loiLien = 0; running = false; st.busy = false; showProg(null); render(); status.textContent = 'Đã tạm dừng ở ' + st.xong + '/' + st.items.length + ' file.';
    var o = h('div', { 'class': 'verdict kc' }, [h('b', { text: 'Đã tạm dừng: 4 file liền không đọc được. ' }), h('span', { text: 'Lỗi báo về: ' + ly + '. Rút thẻ ra cắm lại (đừng format), rồi bấm Đọc tiếp. Vẫn lỗi thì đóng app, mở lại và quét lại.' }),
      h('button', { 'class': 'btn pri', text: 'Đọc tiếp', onclick: function () { o.remove(); st.items.forEach(function (x) { if (x.status === 'loi' && !x.file) { x.status = 'cho'; x.thuLai = 0; st.xong--; } }); run(); } })]);
    diskEl.parentNode.insertBefore(o, diskEl); o.scrollIntoView({ block: 'nearest' });
  }

  // ---- ảnh thu nhỏ cho lưới: vài chục KB mỗi file nên giữ được cả nghìn ảnh ----
  function thuNho(it, bytes, mime) {
    var lam = window.createImageBitmap ? createImageBitmap(new Blob([bytes], { type: mime }), { resizeWidth: 300, resizeQuality: 'medium' }) : Promise.reject();
    return lam.then(function (bm) {
      var c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); bm.close();
      return new Promise(function (xong) { c.toBlob(function (bl) { if (bl) { if (it.url) URL.revokeObjectURL(it.url); it.url = URL.createObjectURL(bl); } xong(); }, 'image/jpeg', 0.8); });
    }).catch(function () { });
  }

  // ---- bản dựng lại phải mở được thật: thử giải mã ngay trong trình duyệt, không mở được thì bỏ, không lưu ra như ảnh bình thường ----
  function kiemAnh(it) {
    var anh = (it.rep || []).filter(function (o) { return /\.(jpe?g|png)$/i.test(o.name); });
    if (!anh.length || !window.createImageBitmap) return Promise.resolve();
    return Promise.all(anh.map(function (o) { return createImageBitmap(new Blob([o.bytes]), { resizeWidth: 32 }).then(function (bm) { bm.close(); }, function () { o.hong = true; }); })).then(function () {
      var so = it.rep.length; it.rep = it.rep.filter(function (o) { return !o.hong; }); if (it.rep.length === so) return;
      it.score = it.rep.length ? Math.max.apply(null, it.rep.map(function (o) { return o.tin; })) : 0;
      if (!it.rep.length) { it.khongMo = true; st.repaired--; it.a.suckhoe = 'hong'; }
      it.a.findings.unshift({ nivel: 'loi', ma: 'khong-mo', tieuDe: 'Bản dựng lại không mở được nên đã bỏ', chiTiet: 'Phần dữ liệu ảnh ở vị trí này không còn là ảnh đọc được.' });
    });
  }
  // file không còn là ảnh/tài liệu (không nhận ra, toàn số 0, hoặc dựng lại không mở được): không lưu ra dưới tên gốc
  function khongLuu(it) { var d = it.a && it.a.ctx && it.a.ctx.det; return it.khongMo || !!(d && (d.id === 'unknown' || d.id === 'zero') && it.a.suckhoe !== 'tot' && it.a.suckhoe !== 'nhe'); }

  // ---- thời gian còn lại, tính từ tốc độ đã chạy thật ----
  function conLai(ms) { var s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? 'còn khoảng ' + s + ' giây' : s < 3600 ? 'còn khoảng ' + Math.ceil(s / 60) + ' phút' : 'còn khoảng ' + Math.floor(s / 3600) + ' giờ ' + Math.ceil(s % 3600 / 60) + ' phút'; }

  // ---- phân tích tuần tự ----
  var running = false, gioPT = 0, soPT = 0;
  function run() {
    if (running) return; running = true; st.stop = false; gioPT = 0; soPT = 0;
    (function next() {
      if (st.dangLuu) return setTimeout(next, 300); // nhường thẻ/ổ cho việc lưu
      var it = null; if (dangLoc()) it = visible().filter(function (x) { return x.status === 'cho'; })[0] || null; // đang lọc thì làm file cần tìm trước
      if (!it) for (var i = 0; i < st.items.length; i++) if (st.items[i].status === 'cho') { it = st.items[i]; break; }
      if (!it && !st.stop && st.sauPhanTich) { var g = st.sauPhanTich; st.sauPhanTich = null; running = false; return g(); }
      if (!it || st.stop) { running = false; showProg(null); ghepDuPhong().then(function () { updateStatus(); render(); autoSave(); }); return; }
      var batDau = Date.now(); it.status = 'dang'; showProg(st.xong / Math.max(1, st.items.length), 'Đang phân tích ' + (st.xong + 1) + '/' + st.items.length + (soPT >= 3 ? ' · ' + conLai(gioPT / soPT * (st.items.length - st.xong)) : '') + ': ' + it.name);
      var big = it.size > 700 * 1048576;
      (big ? it.file.slice(0, 64 * 1048576).arrayBuffer().then(function (x) { return new Uint8Array(x); }) : it.read()).catch(function (loiDoc) {
        if (big || !it.file) throw loiDoc;
        return KP.docTungDoan(it.file).then(function (r) { it.matByte = r.mat; it.read = function () { return Promise.resolve(U.copy(r.b)); }; return r.b; }, function () { throw loiDoc; });
      }).then(function (b) {
        try {
          var a = KP.analyze(b, it.name.replace(/^.*[\\\/]/, ''), { boQuaHash: it.size > 200 * 1048576 || big });
          if (big) a.findings.push({ nivel: 'info', ma: 'qua-lon', tieuDe: 'File rất lớn (' + U.fmtSize(it.size) + '): chỉ kiểm 64 MB đầu', chiTiet: 'Phân tích đầy đủ cần chạy app Windows/dòng lệnh.' });
          if (it.matByte !== undefined) { a.findings.unshift({ nivel: 'loi', ma: 'doc-loi', tieuDe: it.matByte ? 'Thiết bị có đoạn hỏng: mất ' + U.fmtSize(it.matByte) + ' không đọc được' : 'Đọc lần đầu bị lỗi, đọc lại từng đoạn thì đủ', chiTiet: 'Đoạn mất được lấp bằng số 0. Hãy chép dữ liệu quan trọng ra khỏi ổ/USB này ngay, hoặc tạo ảnh ổ bằng ddrescue rồi nạp ảnh; đừng quét đi quét lại ổ đang hỏng.' }); if (it.matByte && a.suckhoe !== 'khong-cuu') a.suckhoe = 'hong'; }
          it.a = a; it.cat = KP.catOf(a.loai); it.score = a.suckhoe === 'tot' ? 100 : a.suckhoe === 'nhe' ? 90 : big ? undefined : 0; // hỏng mà chưa ra được bản nào = 0%
          if ((a.suckhoe === 'hong' || a.suckhoe === 'nhe' || (a.ctx.meta.saiDuoi)) && !big) { var rep = KP.repair(b, it.name, a); it.rep = rep.map(function (o) { return { name: o.name, bytes: o.bytes, mota: o.mota, tin: o.tin }; }); it.actions = rep.actions || []; it.partial = rep.partial; it.khongVa = rep.khongVaDuoc; if (rep.length) { var best = Math.max.apply(null, rep.map(function (o) { return o.tin; })); it.score = best; st.repaired++; } }
          else it.rep = [];
          kiemAnh(it).then(function () {
          if (it.ghiDe) { // đọc được cấu trúc không có nghĩa là còn nguyên: một phần đã bị file mới ghi lên
            var cum = /(\d+)\/(\d+)/.exec(it.ghiDe), tran = cum ? Math.min(90, Math.floor(100 * (1 - cum[1] / cum[2]))) : 60;
            a.findings.unshift({ nivel: 'canh-bao', ma: 'ghi-de', tieuDe: 'Có phần đã bị ghi đè: ' + it.ghiDe, chiTiet: 'Công cụ không giải mã hết nội dung nên không biết hỏng ở đâu. Hãy mở file ra xem.' });
            if (a.suckhoe === 'tot') a.suckhoe = 'nhe';
            if (it.score === undefined || it.score > tran) it.score = tran;
          }
          if (it.matByte && !it.rep.length) it.rep = [{ name: U.baseOf(it.name), bytes: b, tin: 40, mota: 'Phần còn đọc được từ thiết bị hỏng (đoạn mất lấp số 0)' }]; if (it.matByte && it.rep.length === 1 && it.rep[0].tin === 40) it.score = 40;
          if (st.thumb || true) { var pv = big ? null : KP.preview(b, a); if (pv) { it.pv = { mime: pv.mime, bytes: pv.bytes.length < 40e6 ? U.copy(pv.bytes) : null, note: pv.ghiChu }; if (pv.mime.indexOf('image/') === 0 && it.pv.bytes) it.url = URL.createObjectURL(new Blob([it.pv.bytes], { type: pv.mime })); } }
          var nho = (a.ctx.tifPv || []).filter(function (p) { return p.w >= 240; }).pop(), coAnh = it.url ? it.pv.bytes : null;
          gonBoNho(it, b);
          var xongFile = function () { it.status = 'xong'; gioPT += Date.now() - batDau; soPT++;
            tiep(); };
          if (coAnh) thuNho(it, nho ? nho.bytes : coAnh, it.pv.mime).then(xongFile); else xongFile();
          }).catch(hong);
        } catch (e) { hong(e); }
        function hong(e) { it.status = 'loi'; it.err = String(e && e.message || e); tiep(); }
        function tiep() { loiLien = 0; st.xong++; if (st.xong % 5 === 0 || st.xong <= 30) render(); else if (it.rep && it.rep.length) renderCuu(); setTimeout(next, 0); }
      }, function (e) {
        if (!it.file) return loiO(it, e, next);
        it.status = 'loi'; it.err = 'không đọc được file (' + e + '). Thường do file OneDrive/Google Drive/Dropbox chỉ-trên-mạng (chưa tải về máy): chuột phải file > "Always keep on this device" (hoặc tải về) rồi nạp lại; nếu không phải thì ổ có thể đang lỗi đọc: ngừng dùng ổ và tạo ảnh ổ.'; st.xong++; setTimeout(next, 0); });
    })();
  }
  function surveyWarn() {
    var n = st.items.length, rn = 0, zero = 0, ex = {}; st.items.forEach(function (i) { if (i.a && i.a.meta && i.a.meta.ransomware) { rn++; var e = U.extOf(i.name); ex[e] = (ex[e] || 0) + 1; } if (i.a && i.a.loai === 'zero') zero++; });
    var top = Object.keys(ex).sort(function (a, b) { return ex[b] - ex[a]; })[0];
    return { n: n, rn: rn, zero: zero, top: top, alarm: rn >= 3 || (n >= 5 && rn / n >= 0.3) };
  }
  function updateStatus() {
    var sv = surveyWarn(); warnEl.style.display = sv.alarm ? 'block' : 'none';
    if (sv.alarm) warnEl.innerHTML = '<b>Cảnh báo: ' + sv.rn + '/' + sv.n + ' file có dấu hiệu bị ransomware mã hóa' + (sv.top ? ' (nhiều nhất đuôi .' + esc(sv.top) + ')' : '') + '.</b><ol style="margin:6px 0 0 18px">' + KP.ransom.huongDan().map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    realUpdateStatus();
  }
  function realUpdateStatus() { var n = st.items.length, c = { tot: 0, kq: 0, mp: 0, kc: 0, cho: 0 }; st.items.forEach(function (i) { if (i.a) c[lop(i)]++; }); status.textContent = n ? 'Xong ' + n + ' file: ' + KP.NGUONG.map(function (x) { return c[x.id] + ' ' + x.ten.toLowerCase(); }).join(', ') + '. Bấm một file để xem chẩn đoán.' : 'Chưa có file nào. Chọn file hoặc kéo thả vào khung trên.'; }

  // ---- xem nội dung mọi thứ cứu được ----
  var urls = typeof WeakMap === 'function' ? new WeakMap() : null;
  var MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' };
  var LA_CHU = /^(txt|csv|md|json|xml|html|htm|obj|mtl|gcode|dxf|rtf|ifc|log|ini|asc|ply|stl)$/;
  function urlCua(bytes, mime) { var u = urls && urls.get(bytes); if (!u) { u = URL.createObjectURL(new Blob([bytes], { type: mime })); if (urls) urls.set(bytes, u); } return u; }
  function chu(bytes, n) {
    var b = bytes.subarray(0, n || 20000);
    if (b.length > 1 && ((b[0] === 0xFF && b[1] === 0xFE) || (b[0] === 0xFE && b[1] === 0xFF))) { var le = b[0] === 0xFF, o = ''; for (var i = 2; i + 1 < b.length; i += 2) o += String.fromCharCode(le ? b[i] | b[i + 1] << 8 : b[i] << 8 | b[i + 1]); return o; }
    return U.fromUtf8(b).replace(/^\uFEFF/, '');
  }
  function laChuTho(b) { var n = Math.min(b.length, 512), x = 0; if (!n) return false; for (var i = 0; i < n; i++) { var c = b[i]; if (c < 32 && c !== 9 && c !== 10 && c !== 13) x++; } return x / n < 0.02; }
  function bang(t) {
    var rows = [], r = [], o = '', q = false;
    for (var i = 0; i < t.length && rows.length < 200; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
      else if (c === '"') q = true; else if (c === ',') { r.push(o); o = ''; } else if (c === '\n') { r.push(o.replace(/\r$/, '')); rows.push(r); r = []; o = ''; } else o += c;
    }
    if ((o || r.length) && rows.length < 200) { r.push(o); rows.push(r); }
    var tb = h('table'); rows.forEach(function (x) { tb.appendChild(h('tr', null, x.slice(0, 40).map(function (v) { return h('td', { text: v }); }))); });
    return h('div', { 'class': 'tbl' }, [tb]);
  }
  function chuXml(x) { return x.replace(/<\/(w:p|a:p|row|si|text:p)>/g, '\n').replace(/<(w:tab|w:br)[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim(); }
  function xemZip(bytes, box) {
    var es = KP.zip.load(bytes, true).entries, doc = [], anh = [];
    es.forEach(function (e) {
      if (!e.data || !e.data.length) return;
      if (/^(word\/document|ppt\/slides\/slide\d+|xl\/sharedStrings|content)\.xml$/i.test(e.name)) { var t = chuXml(chu(e.data, 200000)); if (t) doc.push(t); }
      else if (anh.length < 24 && /\.(jpe?g|png|gif|bmp|webp)$/i.test(e.name)) anh.push(e);
    });
    if (doc.length) { box.appendChild(h('h4', { text: 'Chữ bên trong' })); box.appendChild(h('pre', { 'class': 'van', text: doc.join('\n\n').slice(0, 20000) })); }
    if (anh.length) { box.appendChild(h('h4', { text: 'Ảnh bên trong' })); box.appendChild(h('div', { 'class': 'pv' }, anh.map(function (e) { return h('figure', null, [h('img', { src: urlCua(e.data, MIME[U.extOf(e.name)]), alt: e.name, loading: 'lazy' }), h('figcaption', { text: e.name })]); }))); }
    box.appendChild(h('h4', { text: es.length + ' file bên trong' }));
    box.appendChild(h('pre', { 'class': 'van', text: es.slice(0, 500).map(function (e) { return (e.data ? '✓ ' : '✕ ') + e.name + (e.data ? '  (' + U.fmtSize(e.data.length) + ')' : '  – ' + (e.note || 'không đọc được')); }).join('\n') }));
  }
  /* Trả về khối hiển thị nội dung của một file (bản khôi phục hoặc bản gốc) theo loại */
  function xemNoiDung(name, bytes) {
    var box = h('div', { 'class': 'xem' }), ext = U.extOf(name), m = MIME[ext];
    try {
      if (!bytes || !bytes.length) { box.appendChild(h('p', { 'class': 'note', text: 'File rỗng (0 byte), không có gì để xem.' })); return box; }
      if (m && m.indexOf('image/') === 0) box.appendChild(h('img', { src: urlCua(bytes, m), alt: name, onerror: function () { this.replaceWith(h('p', { 'class': 'note', text: 'Trình duyệt không vẽ được ảnh này (còn hỏng nặng hoặc kiểu ảnh ít gặp). Hãy Tải về và thử phần mềm xem ảnh khác.' })); } }));
      else if (m && m.indexOf('video/') === 0) box.appendChild(h('video', { src: urlCua(bytes, m), controls: true }));
      else if (m && m.indexOf('audio/') === 0) box.appendChild(h('audio', { src: urlCua(bytes, m), controls: true }));
      else if (ext === 'pdf') {
        box.appendChild(h('embed', { src: urlCua(bytes, m), type: m }));
        box.appendChild(h('p', { 'class': 'note' }, [h('a', { href: urlCua(bytes, m), target: '_blank', text: 'Mở PDF trong thẻ mới' }), h('span', { text: ' (nếu khung trên trống, hãy bấm Tải về rồi mở).' })]));
        var j = KP.carveJpegs(bytes, 12, 3); if (j.length) box.appendChild(h('div', { 'class': 'pv' }, j.map(function (x, i) { return h('figure', null, [h('img', { src: urlCua(x.bytes, 'image/jpeg'), alt: 'ảnh ' + (i + 1) }), h('figcaption', { text: 'Ảnh trong PDF ' + (i + 1) })]); })));
      }
      else if (ext === 'csv') box.appendChild(bang(chu(bytes, 200000)));
      else if (LA_CHU.test(ext) && laChuTho(bytes)) box.appendChild(h('pre', { 'class': 'van', text: chu(bytes) }));
      else {
        var a = KP.analyze(bytes, name, { boQuaHash: true }), pv = KP.preview(bytes, a), co = false;
        if (pv && pv.bytes && pv.mime.indexOf('image/') === 0) { box.appendChild(h('img', { src: urlCua(U.copy(pv.bytes), pv.mime), alt: name })); if (pv.ghiChu) box.appendChild(h('p', { 'class': 'note', text: pv.ghiChu })); co = true; }
        if (bytes[0] === 0x50 && bytes[1] === 0x4B) { xemZip(bytes, box); co = true; }
        else if (a.loai === 'ole' && KP.officeCu) KP.officeCu.trich(bytes, name).forEach(function (o) { box.appendChild(h('h4', { text: o.name })); box.appendChild(xemNoiDung(o.name, o.bytes)); co = true; });
        if (!co && laChuTho(bytes)) { box.appendChild(h('pre', { 'class': 'van', text: chu(bytes) })); co = true; }
        if (!co) { box.appendChild(h('p', { 'class': 'note', text: 'Trình duyệt không vẽ được loại file này. Dưới đây là chữ đọc được bên trong; bấm Tải về để mở bằng phần mềm gốc.' })); box.appendChild(h('pre', { 'class': 'van', text: (U.latin1(bytes.subarray(0, 2e6)).match(/[\x20-\x7E]{6,}/g) || ['(không thấy chữ đọc được)']).slice(0, 80).join('\n') })); }
      }
    } catch (e) { box.appendChild(h('p', { 'class': 'note', text: 'Không hiển thị được (' + (e && e.message || e) + '). File vẫn tải về được.' })); }
    return box;
  }
  cuaSo.className = 'modal'; cuaSo.style.display = 'none'; cuaSo.addEventListener('click', function (e) { if (e.target === cuaSo) dong(); });
  function dong() { cuaSo.style.display = 'none'; cuaSo.innerHTML = ''; }
  /* Gói chẩn đoán nhỏ để hỏi Claude: chỉ xuất khi người dùng bấm, xem trước được, không có khóa hay token */
  function goiClaude(it, anTen, kemByte) {
    var a = it.a, ten = anTen ? 'file.' + U.extOf(it.name) : it.name;
    function an(s) {
      s = String(s); if (!anTen) return s;
      // ẩn cả tên file đang xem lẫn tên các file khác trong lô (tên dài thay trước)
      var ds = []; [it].concat(st.items).forEach(function (x, i) { var n = x.name.replace(/^\[đã xóa\] /, ''); [x.name, n, U.baseOf(n), U.stem(n)].forEach(function (t) { if (t && t.length > 2) ds.push([t, x === it ? 'file' : 'file-khac-' + i]); }); });
      ds.sort(function (p, q) { return q[0].length - p[0].length; }).forEach(function (d) { s = s.split(d[0]).join(d[1]); });
      return s;
    }
    var L = ['Nhờ Claude xem giúp ca khôi phục file này (công cụ Recover File ' + KP.VERSION + '). Hãy nói rõ còn cứu được gì, làm cách nào, chỗ nào đã mất hẳn.', '',
      'Tên: ' + ten, 'Dung lượng: ' + it.size + ' byte', 'Loại nhận ra: ' + a.nhan + (a.chiTietLoai ? ' (' + a.chiTietLoai + ')' : ''), 'Tình trạng: ' + LABEL[a.suckhoe], 'Entropy: ' + (a.entropy || 0).toFixed(2), '', 'Kết quả quét:'];
    a.findings.forEach(function (f) { L.push('- [' + f.nivel + '] ' + an(f.tieuDe) + (f.chiTiet ? ' : ' + an(f.chiTiet) : '')); });
    L.push('', 'Công cụ đã làm:'); (it.actions || []).forEach(function (x) { L.push('- ' + an(x)); });
    (it.rep || []).forEach(function (o) { L.push('- tạo ' + an(o.name) + ' (' + o.bytes.length + ' byte, tin cậy ' + o.tin + '%)'); });
    if (!kemByte) return Promise.resolve(L.join('\n'));
    return it.read().then(function (b) {
      function hex(tu) { var r = [], i; for (i = tu; i < Math.min(b.length, tu + 64); i += 16) r.push(('0000000' + i.toString(16)).slice(-8) + '  ' + U.hex(b, i, 16)); return r.join('\n'); }
      L.push('', '64 byte đầu:', hex(0), '', '64 byte cuối:', hex(Math.max(0, b.length - 64)));
      return L.join('\n');
    });
  }
  function moClaude(it) {
    var anTen = false, kemByte = true, chu = '';
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    var khung = h('div', { 'class': 'khung' }), o = h('pre', { 'class': 'goi' }), tb = h('div', { 'class': 'note' }), tl = h('div', { 'class': 'traloi' });
    function ve() { goiClaude(it, anTen, kemByte).then(function (t) { chu = t; o.textContent = t; }); }
    function chon(nhan, bat, doi) { var c = h('input', { type: 'checkbox', onchange: function () { doi(c.checked); ve(); } }); c.checked = bat; return h('label', { style: 'margin-right:14px' }, [c, ' ' + nhan]); }
    var hang = h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0' }, [
      h('button', { 'class': 'btn pri', text: 'Chép', onclick: function () { navigator.clipboard.writeText(chu).then(function () { tb.textContent = 'Đã chép. Dán vào khung chat với Claude.'; }, function () { tb.textContent = 'Trình duyệt không cho chép tự động: bôi đen phần dưới rồi chép.'; }); } }),
      h('button', { 'class': 'btn', text: 'Tải về (.txt)', onclick: function () { download('goi-hoi-claude.txt', U.utf8(chu)); } })]);
    [h('div', { 'class': 'dau' }, [h('b', { text: 'Gửi Claude xem' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]),
      h('p', { 'class': 'note', text: 'Đây là toàn bộ những gì sẽ gửi (không gửi cả file). Chưa bấm thì không có gì rời khỏi máy. Nếu là file của khách, xem kỹ trước: tên file, chữ trong kết quả quét và vài byte đầu/cuối có thể lộ thông tin. Claude tư vấn cách cứu, không dựng lại được phần dữ liệu đã mất.' }),
      h('div', null, [chon('Ẩn tên file', anTen, function (v) { anTen = v; }), chon('Kèm 64 byte đầu và cuối', kemByte, function (v) { kemByte = v; })]), hang, tb, tl, o].forEach(function (x) { khung.appendChild(x); });
    cuaSo.appendChild(khung); ve();
    // Trang chạy trên claude.ai thì hỏi được ngay tại chỗ (Claude hỏi ý người xem trước lần đầu, tính vào hạn mức của người xem)
    if (window.claude && window.claude.use) window.claude.use('sample').then(function (sample) {
      if (!sample) return;
      var nut = h('button', { 'class': 'btn pri', text: 'Hỏi Claude ngay tại đây', onclick: function () {
        nut.disabled = true; tl.textContent = 'Đang hỏi Claude…';
        sample(chu, { onText: function (x) { tl.textContent = x.text; }, cache: false }).then(function (r) { tl.textContent = r.text; nut.disabled = false; }, function (e) { tl.textContent = 'Chưa hỏi được (' + (e && e.code || 'lỗi') + '). Dùng nút Chép rồi dán vào chat.'; nut.disabled = false; });
      } });
      hang.insertBefore(nut, hang.firstChild);
    }, function () { });
  }
  function moXem(name, bytes, mota) {
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    cuaSo.appendChild(h('div', { 'class': 'khung' }, [h('div', { 'class': 'dau' }, [h('b', { text: tenRa(name) }), h('button', { 'class': 'btn pri', text: 'Tải về', onclick: function () { download(tenRa(name), bytes); } }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]), mota ? h('p', { 'class': 'note', text: mota + ' · ' + U.fmtSize(bytes.length) }) : null, xemNoiDung(name, bytes)]));
  }
  var cuuMax = 24;
  function dauVan(o) {
    if (o.dauVan === undefined) {
      o.dauVan = '';
      try { KP.zip.load(o.bytes, true).entries.some(function (e) { if (e.data && /^(word\/document|ppt\/slides\/slide1|xl\/sharedStrings|content)\.xml$/i.test(e.name)) o.dauVan = chuXml(chu(e.data, 20000)).slice(0, 300); return !!o.dauVan; }); } catch (x) { }
    }
    return o.dauVan;
  }
  // ---- mức quan trọng, khả năng cứu, giá trị quy đổi (Fable 5) hiện ngay, không phải mở thẻ ----
  var QUY = 'Quy đổi theo giá Claude Fable 5 để thấy giá trị, là ƯỚC TÍNH, không phải tiền đã tốn (công cụ không gọi AI nào).';
  function suCo(i) { return !!(i.a && (i.a.suckhoe !== 'tot' || (i.a.meta && i.a.meta.saiDuoi) || (i.rep && i.rep.length))); }
  function phanLoai(i) { var e = U.extOf(i.name); if (i.a.loai && KP.types[i.a.loai] && i.a.meta && i.a.meta.saiDuoi) e = KP.types[i.a.loai].ext[0] || e; return KP.moPhong.quanTrong(e); }
  function giaCua(ds) { return KP.moPhong.chiPhi(ds.map(function (i) { return { kho: KP.moPhong.doKho(i.a, { matByte: i.matByte, daXoa: i.carved }), vao: i.size, ra: 0 }; }), 'fable', theChon.tyGia).vietMa; }
  function so(n) { return Math.round(n).toLocaleString('vi-VN'); }
  function chuGia(p) { return '≈ ' + so(p.tong) + ' token ≈ $' + p.usd.toFixed(2) + ' ≈ ' + so(p.vnd) + ' đ'; }
  function renderTom() {
    var ds = st.items.filter(suCo); tomEl.innerHTML = ''; tomEl.style.display = ds.length ? 'block' : 'none'; if (!ds.length) return;
    var cao = ds.map(phanLoai).sort(function (a, b) { return b.bac - a.bac; })[0], c = {}; ds.forEach(function (i) { c[lop(i)] = (c[lop(i)] || 0) + 1; });
    function o(nhan, gia) { return h('div', { 'class': 'o' }, [h('span', { text: nhan }), h('b', { text: gia })]); }
    var p = giaCua(ds);
    tomEl.appendChild(h('div', { 'class': 'khoi' }, [o('Mức quan trọng cao nhất', cao.muc), o('Khả năng cứu (' + ds.length + ' file gặp sự cố)', KP.NGUONG.filter(function (n) { return c[n.id]; }).map(function (n) { return c[n.id] + ' ' + n.ten.toLowerCase(); }).join(', ') || 'đang tính'), o('Giá trị quy đổi (Fable 5)', so(p.vnd) + ' đ'), o('Token ≈ $' + p.usd.toFixed(2), so(p.tong))]));
    tomEl.appendChild(h('p', { 'class': 'note', text: QUY + ' Mức quan trọng đoán theo loại file.' }));
    tomEl.appendChild(h('button', { 'class': 'btn', text: 'Xem thẻ đầy đủ: vì sao khó, so giá', onclick: function () { moThe(); } }));
  }
  function renderCuu() {
    renderTom();
    var l = []; st.items.forEach(function (it) { (it.rep || []).forEach(function (o) { if (!o.bytes.nhe) l.push({ it: it, o: o }); }); });
    cuuEl.innerHTML = ''; cuuEl.style.display = l.length && !coCay() ? 'block' : 'none'; if (!l.length || coCay()) return; // có cây thư mục thì xem ngay trong cây
    cuuEl.appendChild(h('h4', { text: 'Đã cứu được ' + l.length + ' mục – bấm để xem' }));
    cuuEl.appendChild(h('button', { 'class': 'btn', style: 'margin-bottom:8px', text: 'Thẻ trình chiếu: độ khó và chi phí', onclick: function () { moThe(); } }));
    var g = h('div', { 'class': 'grid' });
    l.slice(0, cuuMax).forEach(function (x) {
      var o = x.o, ext = U.extOf(o.name), m = MIME[ext], th = h('div', { 'class': 'th' });
      if (st.thumb && m && m.indexOf('image/') === 0) th.appendChild(h('img', { src: urlCua(o.bytes, m), alt: '', loading: 'lazy', onerror: function () { th.innerHTML = ''; th.appendChild(h('span', { 'class': 'ty', text: ext.toUpperCase() + ' – không vẽ được' })); } }));
      else if (st.thumb && LA_CHU.test(ext) && laChuTho(o.bytes)) th.appendChild(h('div', { 'class': 'dong', text: chu(o.bytes, 300) }));
      else {
        var t = st.thumb && /^(docx|xlsx|pptx|odt|ods|odp)$/.test(ext) && o.bytes.length < 20e6 ? dauVan(o) : '';
        th.appendChild(t ? h('div', { 'class': 'dong', text: t }) : h('span', { 'class': 'ty', text: (ext || '?').toUpperCase().slice(0, 5) }));
      }
      g.appendChild(h('div', { 'class': 'it', onclick: function () { moXem(o.name, o.bytes, o.mota); } }, [th, h('div', { 'class': 'nm', title: tenRa(o.name), text: tenRa(o.name) }), h('div', { 'class': 'meta', text: 'từ ' + U.baseOf(x.it.name) + ' · tin cậy ' + o.tin + '%' })]));
    });
    cuuEl.appendChild(g);
    if (l.length > cuuMax) cuuEl.appendChild(h('button', { 'class': 'btn', style: 'margin-top:8px', text: 'Hiện thêm (' + (l.length - cuuMax) + ')', onclick: function () { cuuMax += 48; renderCuu(); } }));
  }

  // ---- thẻ trình chiếu: độ khó, việc đã làm, mô phỏng chi phí ----
  var theChon = { model: 'fable', tyGia: 0, anTen: true };
  function moThe(chiMot) {
    var ds = st.items.filter(function (i) { return i.a && (chiMot ? i === chiMot : (i.a.suckhoe !== 'tot' || (i.rep && i.rep.length))); });
    cuaSo.innerHTML = ''; cuaSo.style.display = 'flex';
    var khung = h('div', { 'class': 'khung the' }); cuaSo.appendChild(khung);
    khung.appendChild(h('div', { 'class': 'dau' }, [h('b', { text: 'Ca cứu dữ liệu' }), h('button', { 'class': 'btn', text: 'Đóng', onclick: dong })]));
    if (!ds.length) { khung.appendChild(h('p', { text: 'Chưa có file hỏng hay mục cứu được nào để trình chiếu.' })); return; }
    var ca = ds.map(function (i) { var lon = 0; (i.rep || []).forEach(function (o) { lon = Math.max(lon, o.bytes.length); }); return { it: i, kho: KP.moPhong.doKho(i.a, { matByte: i.matByte, daXoa: i.carved }), vao: i.size, ra: lon }; });
    ca.sort(function (a, b) { return b.kho.diem - a.kho.diem; });
    var cuuDuoc = ca.filter(function (c) { return c.it.rep && c.it.rep.length; }), muc = 0; cuuDuoc.forEach(function (c) { muc += c.it.rep.length; });
    var p = KP.moPhong.chiPhi(ca, theChon.model, theChon.tyGia), dinh = ca[0].kho;
    function o(so1, chu1) { return h('div', { 'class': 'o' }, [h('b', { text: so1 }), h('span', { text: chu1 })]); }
    khung.appendChild(h('div', { 'class': 'khoi' }, [o(String(ca.length), 'file gặp sự cố'), o(cuuDuoc.length + '/' + ca.length, 'file cứu được (ít nhất một phần)'), o(String(muc), 'mục lấy lại được'), o(dinh.ten, 'độ khó cao nhất (' + dinh.diem + '/100)')]));
    khung.appendChild(h('div', { 'class': 'quy' }, [h('small', { text: 'DỮ LIỆU CỰC KỲ QUÝ GIÁ – GIÁ TRỊ QUY ĐỔI' }), h('b', { text: so(p.vietMa.vnd) + ' đ' }), h('span', { text: '≈ $' + p.vietMa.usd.toFixed(2) + ' · ' + so(p.vietMa.tong) + ' token nếu giao AI mày mò cứu, quy theo giá ' + p.model }), h('span', { text: 'Nếu bắt AI đọc từng byte rồi chép lại: ' + so(p.docByte.vnd) + ' đ (' + so(p.docByte.tong) + ' token)' }), h('em', { text: 'Chỉ để thấy việc này đáng giá và không hề dễ. Mô phỏng theo giá niêm yết, không phải hóa đơn; công cụ không gọi AI nào khi cứu.' })]));
    khung.appendChild(h('p', { 'class': 'note', text: 'Ngưỡng: ' + KP.NGUONG.map(function (n) { return n.ten + ' ' + n.khoang; }).join(' · ') + '.' }));
    khung.appendChild(h('h4', { text: 'Vì sao không dễ' }));
    ca.slice(0, 6).forEach(function (c, k) {
      var ten = theChon.anTen ? 'File ' + (k + 1) + ' (' + (U.extOf(c.it.name) || '?').toUpperCase() + ', ' + U.fmtSize(c.it.size) + ')' : c.it.name;
      var pc = c.it.rep && c.it.rep.length ? Math.max.apply(null, c.it.rep.map(function (x) { return x.tin; })) : 0; if (c.it.score !== undefined) pc = c.it.score; var kq = c.it.rep && c.it.rep.length ? KP.bac(pc).ten + ': cứu được ~' + pc + '% từ file này' + (c.it.coBanGoc ? '; trong cùng lô còn bản nguyên vẹn (' + c.it.coBanGoc + ')' : '') : 'Khó cứu: chưa lấy được gì từ chính file này';
      khung.appendChild(h('div', { 'class': 'dong1' }, [h('b', { text: ten + ' – ' + c.kho.ten }), h('div', { text: c.kho.lyDo.join('; ').replace(/^./, function (x) { return x.toUpperCase(); }) + '.' }), h('div', { 'class': 'note', text: kq })]));
    });
    if (ca.length > 6) khung.appendChild(h('p', { 'class': 'note', text: '… và ' + (ca.length - 6) + ' file nữa.' }));
    khung.appendChild(h('h4', { text: 'Nếu giao cho AI làm, tốn bao nhiêu? (MÔ PHỎNG)' }));
    var chon = h('select', { onchange: function () { theChon.model = this.value; moThe(chiMot); } }, Object.keys(KP.moPhong.GIA).map(function (k) { var g = KP.moPhong.GIA[k]; return h('option', { value: k, selected: k === theChon.model, text: g.ten + ' ($' + g.vao + ' vào / $' + g.ra + ' ra mỗi triệu token)' }); }));
    var tg = h('input', { type: 'number', min: 1000, value: p.tyGia, style: 'width:100px', onchange: function () { theChon.tyGia = +this.value || 0; moThe(chiMot); } });
    var an = h('input', { type: 'checkbox', onchange: function () { theChon.anTen = this.checked; moThe(chiMot); } }); an.checked = theChon.anTen;
    khung.appendChild(h('div', { 'class': 'bar' }, [chon, h('label', null, [h('span', { text: 'Tỷ giá ' }), tg]), h('label', null, [an, h('span', { text: ' Ẩn tên file' })])]));
    function hang(ten, x) { return h('tr', null, [h('td', { text: ten }), h('td', { text: so(x.tong) }), h('td', { text: '$' + x.usd.toFixed(2) }), h('td', { text: so(x.vnd) + ' đ' })]); }
    khung.appendChild(h('div', { 'class': 'tbl' }, [h('table', null, [h('tr', null, [h('td', { text: 'Cách làm' }), h('td', { text: 'Token' }), h('td', { text: 'USD' }), h('td', { text: 'VNĐ' })]), hang('AI tự mày mò, viết mã để cứu', p.vietMa), hang('AI đọc từng byte rồi chép lại file', p.docByte), hang('Công cụ này (chạy trong trình duyệt)', { tong: 0, usd: 0, vnd: 0 })])]));
    khung.appendChild(h('p', { 'class': 'note', text: 'Đây là ước tính minh họa, không phải hóa đơn. Giả định: mỗi file cần 40.000 đến 400.000 token tùy độ khó (90% đọc vào, 10% viết ra); đọc thẳng file thì khoảng 1 byte bằng 1 token, và trên thực tế AI khó làm đúng theo cách này. Giá token theo trang giá chính thức của Anthropic, tỷ giá bán Vietcombank 22.12.2026. Tham khảo số đo thật khi làm ra công cụ: chỉ hai phần việc về file đời cũ đã dùng 404.119 token. Kết quả cứu có thể thiếu một phần, hãy mở kiểm tra.' }));
  }

  // ---- lọc và vẽ ----
  function dangLoc() { return !!(st.q.trim() || st.tu || st.den || st.anCo); }
  /* "Đã có trên thẻ": file thẻ còn liệt kê; bản cắt tìm được nằm ngay trong file đó, trùng giờ chụp + cỡ với nó, hoặc trùng file đã hiện dưới tên gốc (khỏi chép hai lần). */
  function locDaCo() {
    var vung = st.items.filter(function (v) { return v.vung; }).sort(function (x, y) { return x.vung[0] - y.vung[0]; }), song = {};
    st.items.forEach(function (v) { if (v.conTrenThe && v.mtime) (song[v.size] = song[v.size] || []).push(v.mtime); });
    return function (it) {
      if (it.conTrenThe || it.daNhan) return true;
      if (it.viTri === undefined) return false;
      if (it.mtime && (song[it.size] || []).some(function (t) { return Math.abs(t - it.mtime) <= 2000; })) return true;
      var lo = 0, hi = vung.length; while (lo < hi) { var m = (lo + hi) >> 1; if (vung[m].vung[0] <= it.viTri) lo = m + 1; else hi = m; }
      for (var j = lo - 1; j >= 0 && j >= lo - 20; j--) { var v = vung[j]; if (it.viTri < v.vung[1] && (v.conTrenThe || (v.a && v.a.suckhoe === 'tot'))) return true; }
      return false;
    };
  }
  function visible() {
    var khop = KP.timTen(st.q), tu = st.tu ? new Date(st.tu).getTime() : 0, den = st.den ? new Date(st.den).getTime() + 59999 : 0;
    var daCo = st.anCo ? locDaCo() : null;
    var l = st.items.filter(function (i) {
      if (daCo && daCo(i)) return false;
      if (st.cat !== 'all' && i.cat !== st.cat) return false;
      if (st.health !== 'all') { if (!i.a) return false; var h2 = i.a.suckhoe; if (st.health === 'can-sua' ? !(h2 === 'hong' || h2 === 'nhe') : lop(i) !== st.health) return false; }
      if (st.size === 'lon' && i.size < 10 * 1048576) return false; if (st.size === 'nho' && i.size > 1048576) return false;
      if (khop && !khop(i.name)) return false;
      if ((tu || den) && (i.mtime ? (tu && i.mtime < tu) || (den && i.mtime > den) : st.anKhongNgay)) return false; return true;
    });
    var by = { cuu: function (a, b) { return (b.score || 0) - (a.score || 0); }, ten: function (a, b) { return a.name < b.name ? -1 : 1; }, cc: function (a, b) { return b.size - a.size; }, tt: function (a, b) { return ({ 'khong-cuu': 0, hong: 1, nhe: 2, tot: 3 }[a.a && a.a.suckhoe] || 4) - ({ 'khong-cuu': 0, hong: 1, nhe: 2, tot: 3 }[b.a && b.a.suckhoe] || 4); } };
    return l.sort(by[st.sort] || by.cuu);
  }
  function renderSide() {
    side.innerHTML = ''; var cnt = { all: st.items.length }; KP.CATS.forEach(function (c) { cnt[c.id] = 0; }); st.items.forEach(function (i) { cnt[i.cat] = (cnt[i.cat] || 0) + 1; });
    side.appendChild(h('h4', { text: 'Kết quả quét' }));
    function cat(id, ten) { if (id !== 'all' && !cnt[id]) return null; return h('button', { 'class': 'cat' + (st.cat === id ? ' on' : ''), onclick: function () { st.cat = id; render(); } }, [h('span', { text: ten }), h('i', { text: String(cnt[id] || 0) })]); }
    function put(x) { if (x) side.appendChild(x); }
    put(cat('all', 'Tất cả')); KP.CATS.forEach(function (c) { put(cat(c.id, c.ten)); });
    side.appendChild(h('h4', { text: 'Tình trạng' }));
    var hc = { sua: 0, tot: 0, kq: 0, mp: 0, kc: 0, cho: 0 }; st.items.forEach(function (i) { if (i.a) { hc[lop(i)]++; if (i.a.suckhoe === 'hong' || i.a.suckhoe === 'nhe') hc.sua++; } });
    [['all', 'Mọi tình trạng', st.items.length], ['can-sua', 'Cần sửa (hỏng + lưu ý)', hc.sua]].concat(KP.NGUONG.map(function (n) { return [n.id, n.ten + ' (' + n.khoang + ')', hc[n.id]]; })).forEach(function (x) { side.appendChild(h('button', { 'class': 'cat' + (st.health === x[0] ? ' on' : ''), onclick: function () { st.health = x[0]; render(); } }, [x[0] === 'all' ? null : h('b', { 'class': 'dot m-' + x[0] }), h('span', { text: x[1] }), h('i', { text: String(x[2]) })])); });
    side.appendChild(h('div', { 'class': 'giai' }, [['tot', 'Tốt', 'không thấy lỗi, lưu về dùng.'], ['kq', 'Khả quan', 'gần đủ, có chỗ lỗi nhỏ; lưu về rồi mở xem lại.'], ['mp', 'Được một phần', 'chỉ lấy lại được một phần (ví dụ ảnh RAW hỏng chỉ còn bản JPEG).'], ['kc', 'Khó cứu', 'gần như không lấy lại được gì.'], ['can-sua', 'Cần sửa', 'các file công cụ thấy có vấn đề; không phải mức riêng, đã nằm trong 4 mức trên.']].map(function (x) { return h('div', null, [h('b', { 'class': 'dot m-' + x[0] }), h('span', { html: '<b>' + x[1] + ':</b> ' + x[2] })]); })));
    side.appendChild(h('p', { 'class': 'note', text: 'Phần trăm là công cụ ước lượng cứu được bao nhiêu, hãy mở file kiểm tra lại.' }));
  }
  function renderBar() {
    bar.innerHTML = '';
    var seg = h('div', { 'class': 'seg' }, [['grid', 'Lưới'], ['list', 'Danh sách']].map(function (v) { return h('button', { 'class': st.view === v[0] ? 'on' : '', text: v[1], onclick: function () { st.view = v[0]; save(); render(); } }); }));
    var th = h('div', { 'class': 'seg', title: 'Bật/tắt ảnh xem trước (thumbnail)' }, [h('button', { 'class': st.thumb ? 'on' : '', text: 'Xem trước: Bật', onclick: function () { st.thumb = true; save(); render(); } }), h('button', { 'class': !st.thumb ? 'on' : '', text: 'Tắt', onclick: function () { st.thumb = false; save(); render(); } })]);
    var q = h('input', { type: 'search', placeholder: 'Tìm tên: 7347, 7950-7965, đồ án', title: 'Gõ nhiều tên, cách nhau dấu phẩy', style: 'min-width:260px;flex:1', value: st.q, oninput: function () { st.q = this.value; renderList(); renderFoot(); } });
    function sel(val, opts2, fn) { var s2 = h('select', { onchange: function () { fn(this.value); render(); } }); opts2.forEach(function (o) { s2.appendChild(h('option', { value: o[0], text: o[1], selected: o[0] === val })); }); return s2; }
    var ngay = function (khoa, nhan) { var o = h('input', { type: 'datetime-local', value: st[khoa] || '', onchange: function () { st[khoa] = this.value; render(); } }); return h('label', { 'class': 'note', title: 'Lọc theo ngày giờ chụp/sửa file' }, [document.createTextNode(nhan + ' '), o]); };
    var sz = sel(st.size || 'all', [['all', 'Mọi cỡ'], ['nho', '≤ 1 MB'], ['lon', '≥ 10 MB']], function (v) { st.size = v; });
    var so = sel(st.sort, [['cuu', 'Sắp: khả năng cứu'], ['tt', 'Sắp: nặng trước'], ['ten', 'Sắp: tên'], ['cc', 'Sắp: dung lượng']], function (v) { st.sort = v; });
    [seg, th, q, sz, so].forEach(function (x) { bar.appendChild(x); });
    if (st.items.some(function (i) { return i.dis; })) { // chỉ khi quét ổ/thẻ mới biết file nào thẻ còn giữ
      var co = h('input', { type: 'checkbox', onchange: function () { st.anCo = this.checked; st.sel = {}; render(); } }); co.checked = !!st.anCo;
      bar.appendChild(h('label', { 'class': 'note', title: 'Ẩn file thẻ vẫn còn và bản tìm được trùng với chúng. Khi bật, nút Lưu chỉ lưu phần đang hiện.' }, [co, document.createTextNode(' Chỉ tìm file không còn trên thẻ' + (st.anCo ? ' (đang ẩn ' + st.items.filter(locDaCo()).length + ')' : ''))]));
    }
    bar.appendChild(ngay('tu', 'Từ')); bar.appendChild(ngay('den', 'đến'));
    if (st.tu || st.den) { var kn = h('input', { type: 'checkbox', onchange: function () { st.anKhongNgay = this.checked; render(); } }); kn.checked = !!st.anKhongNgay; bar.appendChild(h('label', { 'class': 'note' }, [kn, document.createTextNode(' Ẩn file không rõ ngày')])); }
    if (dangLoc()) bar.appendChild(h('button', { 'class': 'btn', text: 'Bỏ lọc', onclick: function () { st.q = ''; st.tu = st.den = ''; st.anCo = false; render(); } }));
  }
  /* DUYỆT THEO THƯ MỤC như Explorer (khi nạp cả thư mục hoặc quét ổ có đường dẫn) */
  function duongDan(i) { return i.name.replace(/^(\[[^\]]*\] )+/, ''); }
  function coCay() { return !st.q && st.items.some(function (i) { return duongDan(i).indexOf('/') >= 0; }); }
  function veThuMuc(l) { // vẽ đường dẫn + các thư mục con; trả về các file nằm ngay trong thư mục đang mở
    var dir = st.dir || ''; if (dir && !st.items.some(function (i) { return duongDan(i).indexOf(dir) === 0; })) dir = st.dir = '';
    function di(d) { st.dir = d; renderList(); }
    var duong = h('div', { 'class': 'duong' }, [h('button', { 'class': 'btn', text: 'Tất cả', onclick: function () { di(''); } })]), at = '';
    dir.split('/').filter(Boolean).forEach(function (x) { at += x + '/'; var den = at; duong.appendChild(h('span', { text: '›' })); duong.appendChild(h('button', { 'class': 'btn', text: x, onclick: function () { di(den); } })); });
    grid.appendChild(duong);
    var con = {}, files = [];
    l.forEach(function (i) { var d = duongDan(i); if (d.indexOf(dir) !== 0) return; var r = d.slice(dir.length), k = r.indexOf('/'); if (k < 0) return files.push(i); var t = r.slice(0, k), o = con[t] || (con[t] = { n: 0, sua: 0 }); o.n++; if (suCo(i)) o.sua++; });
    Object.keys(con).sort().forEach(function (t) {
      grid.appendChild(h('div', { 'class': 'it thu', onclick: function () { di(dir + t + '/'); } }, [h('div', { 'class': 'th' }, [h('i', { 'class': 'bia' })]), h('div', { 'class': 'nm', title: t, text: t }), h('div', { 'class': 'meta', text: con[t].n + ' file' + (con[t].sua ? ' · ' + con[t].sua + ' gặp sự cố' : '') })]));
    });
    return files;
  }
  function renderList() {
    var l = visible(); grid.className = 'grid' + (st.view === 'list' ? ' list' : ''); grid.innerHTML = '';
    if (!l.length) { grid.appendChild(h('div', { 'class': 'empty', text: st.items.length ? 'Không có file nào khớp bộ lọc.' : 'Chưa có file. Chọn file/thư mục hoặc nạp ảnh ổ ở phía trên.' })); return; }
    var cay = coCay(); if (cay) l = veThuMuc(l);
    l.slice(0, 600).forEach(function (it) {
      var a = it.a, sk = a ? a.suckhoe : 'cho', th = h('div', { 'class': 'th' });
      var anh = it.url; if (!anh) (it.rep || []).some(function (o) { if (o.bytes.nhe) return false; var m = MIME[U.extOf(o.name)]; if (m && m.indexOf('image/') === 0) { anh = urlCua(o.bytes, m); return true; } return false; });
      if (st.thumb && anh) th.appendChild(h('img', { src: anh, alt: '', loading: 'lazy', onerror: function () { th.innerHTML = ''; th.appendChild(h('span', { 'class': 'ty', text: ty(it) })); } })); else th.appendChild(h('span', { 'class': 'ty', text: ty(it) }));
      var chk = h('input', { type: 'checkbox', 'class': 'chk', title: 'Thêm vào danh sách khôi phục', onclick: function (e) { e.stopPropagation(); if (this.checked) st.sel[it.id] = 1; else delete st.sel[it.id]; renderFoot(); } }); chk.checked = !!st.sel[it.id];
      var gt = suCo(it) ? h('span', { 'class': 'gt', text: 'Quan trọng: ' + phanLoai(it).muc + '\n' + so(giaCua([it]).tong) + ' token\n≈ ' + so(giaCua([it]).vnd) + ' đ (ước tính)' }) : null;
      var meta = h('div', { 'class': 'meta' }, [h('span', { 'class': 'bd ' + lop(it), text: nhanBac(it) }), h('span', { text: U.fmtSize(it.size) }), it.mtime ? h('span', { text: new Date(it.mtime).toLocaleDateString('vi-VN') + ' ' + new Date(it.mtime).toTimeString().slice(0, 5) }) : null, it.score !== undefined && sk !== 'tot' ? h('span', { text: 'cứu ~' + it.score + '%' }) : null, a ? h('span', { text: a.nhan.replace(/ \(.*$/, '') }) : null, gt]);
      var c = h('div', { 'class': 'it m-' + lop(it) + (st.cur === it.id ? ' cur' : ''), onclick: function () { st.cur = it.id; st.tab = cay ? 'xem-truoc' : 'chan-doan'; render(); } }, [chk, th, h('div', { 'class': 'nm', title: it.name, text: cay ? U.baseOf(duongDan(it)) : it.name }), meta]);
      grid.appendChild(c);
    });
    if (l.length > 600) grid.appendChild(h('div', { 'class': 'empty', text: 'Hiện 600/' + l.length + ' mục đầu. Dùng bộ lọc/tìm kiếm để thu hẹp.' }));
  }
  var bytesCache = { id: 0, b: null };
  function withBytes(it, fn) { if (bytesCache.id === it.id) return fn(bytesCache.b); it.read().then(function (b) { bytesCache = { id: it.id, b: b }; fn(b); }); }
  function renderDetail() {
    var it = null; st.items.forEach(function (i) { if (i.id === st.cur) it = i; }); detail.className = 'detail noi' + (it ? ' on' : '');
    if (!it) { detail.innerHTML = ''; detail.kho = ''; return; }
    var kho = [it.id, st.tab, st.thumb, it.status, (it.rep || []).length, it.coBanGoc || ''].join('|'); if (detail.kho === kho) return; // đang quét: không vẽ lại khung đang xem
    var cuon = detail.cuaFile === it.id ? detail.scrollTop : 0; detail.cuaFile = it.id; detail.kho = ''; detail.innerHTML = '';
    var a = it.a; if (canDocLai(it)) { detail.appendChild(h('p', { text: 'Đang đọc lại từ thẻ/ổ…' })); dungLai(it).then(function (r) { it.rep = r; if (st.cur === it.id) renderDetail(); }, function (e) { detail.appendChild(h('p', { text: 'Không đọc được: ' + (e && e.message || e) })); }); return; }
    detail.appendChild(h('div', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start' }, [h('h3', { text: it.name }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { st.cur = null; render(); } })]));
    if (!a) { detail.appendChild(h('p', { text: it.status === 'loi' ? 'Không đọc được file: ' + it.err : 'Đang chờ phân tích…' })); return; }
    var vt = it.coBanGoc ? 'File này bị hỏng, nhưng trong cùng lô có sẵn bản NGUYÊN VẸN của chính nó (' + it.coBanGoc + '). Lấy bản đó là đủ, không mất gì.' : a.suckhoe === 'tot' && a.meta.saiDuoi ? 'File nguyên vẹn 100%, chỉ bị sai đuôi. Lấy bản đúng đuôi là mở được.' : a.suckhoe === 'tot' ? 'File này còn tốt, không cần sửa.' : a.suckhoe === 'nhe' ? 'File mở được nhưng có điểm cần lưu ý.' : a.suckhoe === 'hong' ? (it.rep && it.rep.length ? 'File bị hỏng nhưng ĐÃ tạo được bản khôi phục' + (it.partial ? ' (một phần)' : '') + ', độ tin cậy cao nhất ' + Math.max.apply(null, it.rep.map(function (o) { return o.tin; })) + '%.' : 'File bị hỏng và công cụ chưa tạo được bản sửa tự động. Xem gợi ý bên dưới.') : 'Không cứu được từ chính file này. Xem gợi ý nơi khác có thể còn bản tốt.';
    detail.appendChild(h('div', { 'class': 'meta' }, [h('span', { text: a.nhan + (a.chiTietLoai ? ' – ' + a.chiTietLoai : '') }), h('span', { text: U.fmtSize(it.size) }), a.sha256 ? h('span', { title: 'SHA-256 file gốc', text: 'SHA-256 ' + a.sha256.slice(0, 16) + '…' }) : null]));
    detail.appendChild(h('div', { 'class': 'verdict ' + (it.score === undefined ? CLS[a.suckhoe] : { tot: 'tot', kq: 'kq', mp: 'mp', kc: 'kc' }[KP.bac(it.score).id]), text: (it.score === undefined ? '' : KP.bac(it.score).ten + ' (cứu ~' + it.score + '%). ') + vt }));
    if (suCo(it)) { var q = phanLoai(it); detail.appendChild(h('div', { 'class': 'tom' }, [h('p', { text: 'Mức quan trọng: ' + q.muc + ' (' + q.ly + '; đoán theo loại file).' }), h('p', { text: 'Khả năng cứu: ' + nhanBac(it) + (it.score !== undefined ? ' (~' + it.score + '%)' : '') + '. Độ khó: ' + KP.moPhong.doKho(a, { matByte: it.matByte, daXoa: it.carved }).ten + '.' }), h('p', { text: 'Nếu giao AI mày mò cứu: ' + chuGia(giaCua([it])) + '.' }), h('p', { 'class': 'note', text: QUY })])); }
    detail.appendChild(h('button', { 'class': 'btn', text: 'Gửi Claude xem (ca khó)', onclick: function () { moClaude(it); } }));
    var tabs = h('div', { 'class': 'tabs' }); [['chan-doan', 'Chẩn đoán'], ['xem-truoc', 'Xem trước'], ['hex', 'Hex'], ['bao-cao', 'Báo cáo']].forEach(function (t) { tabs.appendChild(h('button', { 'class': st.tab === t[0] ? 'on' : '', text: t[1], onclick: function () { st.tab = t[0]; renderDetail(); } })); }); detail.appendChild(tabs);
    var body = h('div'); detail.appendChild(body); detail.kho = kho; setTimeout(function () { detail.scrollTop = cuon; }, 0);
    if (st.tab === 'chan-doan') {
      var ul = h('ul', { 'class': 'fd' }); a.findings.forEach(function (f) { ul.appendChild(h('li', { 'class': f.nivel }, [h('span', { 'class': 'ic', text: { loi: '✕', 'canh-bao': '!', ok: '✓', info: 'i' }[f.nivel] }), h('div', null, [h('b', { text: f.tieuDe }), f.chiTiet ? h('small', { text: f.chiTiet }) : null])])); }); body.appendChild(ul);
      if (a.meta && a.meta.ransomware) body.appendChild(h('div', { 'class': 'verdict kc', html: '<b>Nghi ransomware – làm theo thứ tự:</b><ol style="margin:6px 0 0 18px">' + KP.ransom.huongDan().map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' }));
      if (it.actions && it.actions.length) { body.appendChild(h('h4', { text: 'Công cụ đã làm gì (trên bản sao)' })); body.appendChild(h('ul', { 'class': 'fd' }, it.actions.map(function (x) { return h('li', null, [h('span', { 'class': 'ic', text: '›' }), h('div', { text: x })]); }))); }
      if (it.khongVa) body.appendChild(h('div', { 'class': 'note', text: it.khongVa }));
      if (a.huongKhac && a.huongKhac.length) { body.appendChild(h('h4', { text: 'Nơi khác có thể còn bản tốt' })); body.appendChild(h('ul', { 'class': 'fd' }, a.huongKhac.map(function (x) { return h('li', null, [h('span', { 'class': 'ic', text: '•' }), h('div', { text: x })]); }))); }
      if (it.rep && it.rep.length) { body.appendChild(h('h4', { text: 'Kết quả khôi phục' })); it.rep.forEach(function (o) { body.appendChild(h('div', { 'class': 'it', style: 'cursor:default;flex-direction:row;align-items:center;margin-bottom:6px;gap:10px' }, [h('div', { style: 'flex:1;min-width:0' }, [h('div', { 'class': 'nm', text: tenRa(o.name) }), h('div', { 'class': 'meta', text: o.mota + ' · ' + U.fmtSize(o.bytes.length) + ' · tin cậy ' + o.tin + '%' })]), h('button', { 'class': 'btn pri', text: 'Xem', onclick: function () { moXem(o.name, o.bytes, o.mota); } }), h('button', { 'class': 'btn', text: 'Tải về', onclick: function () { download(tenRa(o.name), o.bytes); } })])); }); var dau = it.rep[0]; body.appendChild(h('button', { 'class': 'btn', text: 'Thẻ trình chiếu ca này', onclick: function () { moThe(it); } })); body.appendChild(h('h4', { text: 'Nội dung cứu được: ' + dau.name })); body.appendChild(xemNoiDung(dau.name, dau.bytes)); }
    } else if (st.tab === 'xem-truoc') {
      if (!st.thumb) { body.appendChild(h('p', { 'class': 'note', text: 'Xem trước đang TẮT. Bật lại ở thanh công cụ phía trên.' })); body.appendChild(h('button', { 'class': 'btn', text: 'Bật xem trước', onclick: function () { st.thumb = true; save(); render(); } })); }
      else {
        var pv = h('div', { 'class': 'pv' });
        function fig(mime, bytes, cap) { var u = URL.createObjectURL(new Blob([bytes], { type: mime })); var f = h('figure', null, [mime === 'application/pdf' ? h('embed', { src: u, type: mime }) : mime.indexOf('image/') === 0 ? h('img', { src: u, alt: cap }) : h('div', { text: '(không xem được)' }), h('figcaption', { text: cap })]); return f; }
        if (it.pv && it.pv.bytes) pv.appendChild(fig(it.pv.mime, it.pv.bytes, 'File gốc' + (it.pv.note ? ' – ' + it.pv.note : '')));
        else {
          var oChu = h('div', { text: 'Đang đọc ảnh…' }), oAnh = h('figure', null, [oChu]); pv.appendChild(oAnh);
          var khong = function () { oChu.textContent = 'Không lấy được ảnh từ file này: loại file không có ảnh xem trước, hoặc phần chứa ảnh đã hỏng.'; };
          if (it.size > 700 * 1048576) khong(); else withBytes(it, function (bb) {
            var p = KP.preview(bb, KP.analyze(bb, U.baseOf(it.name), { boQuaHash: true })); if (!p || !p.bytes) return khong();
            oAnh.replaceWith(fig(p.mime, U.copy(p.bytes), 'File gốc' + (p.ghiChu ? ' – ' + p.ghiChu : '')));
          });
        }
        body.appendChild(pv);
        (it.rep || []).forEach(function (o) { body.appendChild(h('h4', { text: 'Bản khôi phục: ' + o.name + ' (tin cậy ' + o.tin + '%)' })); body.appendChild(xemNoiDung(o.name, o.bytes)); });
        if (!(it.rep || []).length && it.size <= 100 * 1048576 && a.loai !== 'raw' && a.loai !== 'tif') { var cho = h('div'); body.appendChild(h('h4', { text: 'Nội dung file' })); body.appendChild(cho); withBytes(it, function (bb) { cho.appendChild(xemNoiDung(U.baseOf(it.name), bb)); }); }
      }
    } else if (st.tab === 'hex') {
      var pre = h('pre', { text: 'Đang đọc…' }), off = h('input', { type: 'number', min: 0, value: 0, style: 'width:120px', 'class': '' }), go = function () { var o = Math.max(0, +off.value || 0); it.file ? it.file.slice(o, o + 1024).arrayBuffer().then(function (x) { pre.textContent = KP.hexdump(new Uint8Array(x), 0, 1024).replace(/^(\w{8})/gm, function (m) { return ('00000000' + (parseInt(m, 16) + o).toString(16).toUpperCase()).slice(-8); }); }) : withBytes(it, function (b) { pre.textContent = KP.hexdump(b, o, 1024); }); };
      body.appendChild(h('div', { 'class': 'bar', style: 'margin-bottom:8px' }, [h('span', { text: 'Bắt đầu từ byte' }), off, h('button', { 'class': 'btn', text: 'Xem', onclick: go }), h('button', { 'class': 'btn', text: '256 byte cuối', onclick: function () { off.value = Math.max(0, it.size - 256); go(); } })])); body.appendChild(pre); go();
    } else {
      var md = KP.report(a, Object.assign(it.rep ? it.rep.slice() : [], { actions: it.actions || [], partial: it.partial })); body.appendChild(h('div', { 'class': 'rep', text: md }));
      body.appendChild(h('div', { style: 'margin-top:8px;display:flex;gap:8px' }, [h('button', { 'class': 'btn pri', text: 'Tải báo cáo (.md)', onclick: function () { download(U.stem(it.name) + '.bao-cao.md', U.utf8(md)); } }), h('button', { 'class': 'btn', text: 'Sao chép', onclick: function () { try { navigator.clipboard.writeText(md); } catch (e) { } } })]));
    }
  }
  /* Làm mới = tải lại trang: dừng hết việc đang chạy, xóa kết quả đang hiện, về màn hình đầu. Không đụng file nào. */
  function nutLamMoi() {
    var chac = false, o = h('button', { 'class': 'btn', text: 'Làm mới', title: 'Xóa kết quả đang hiện để nạp file / quét lại', onclick: function () {
      if (st.items.length && !chac) { chac = true; o.textContent = 'Bấm lần nữa: bỏ kết quả chưa lưu'; return; }
      location.reload(); } });
    return o;
  }
  // ---- chân trang: hành động hàng loạt ----
  function renderFoot() {
    foot.innerHTML = ''; var n = Object.keys(st.sel).length, vis = visible();
    foot.appendChild(h('button', { 'class': 'btn', text: 'Chọn hết đang hiện', onclick: function () { visible().forEach(function (i) { st.sel[i.id] = 1; }); render(); } }));
    foot.appendChild(h('button', { 'class': 'btn', text: '↑ Lên đầu', onclick: function () { root.scrollIntoView({ behavior: 'smooth' }); } })); foot.appendChild(nutLamMoi()); foot.appendChild(h('button', { 'class': 'btn', text: 'Bỏ chọn', onclick: function () { st.sel = {}; render(); } }));
    foot.appendChild(h('button', { 'class': 'btn', text: 'Chọn mọi file cần sửa', onclick: function () { st.items.forEach(function (i) { if (i.a && (i.a.suckhoe === 'hong' || i.a.suckhoe === 'nhe' || i.a.suckhoe === 'khong-cuu') && i.rep && i.rep.length) st.sel[i.id] = 1; }); render(); } }));
    foot.appendChild(h('span', { 'class': 'sp note', text: n ? n + ' file đã chọn' : 'Không tích = lưu tất cả' }));
    if (st.busy || running) foot.appendChild(h('button', { 'class': 'btn', text: 'Dừng', onclick: function () { st.stop = true; } }));
    foot.appendChild(h('label', { 'class': 'note', title: 'Bật: file khôi phục nằm đúng thư mục con như file gốc. Tắt: gom hết vào một thư mục.' }, [h('input', { type: 'checkbox', checked: st.giuCauTruc !== false, onchange: function (e) { st.giuCauTruc = !!e.target.checked; } }), document.createTextNode(' Giữ đúng cấu trúc thư mục gốc')]));
    var oChu = h('input', { type: 'checkbox', onchange: function (e) { st.chu = !!e.target.checked; save(); render(); } }); oChu.checked = !!st.chu;
    foot.appendChild(h('label', { 'class': 'note', title: 'Tắt: file lưu ra giữ nguyên tên gốc. Bật: thêm chữ .khoi-phuc trước đuôi.' }, [oChu, document.createTextNode(' Thêm chữ “khoi-phuc” vào tên')]));
    if (st.tinLuu) foot.appendChild(h('b', { 'class': 'note tinluu', style: 'flex-basis:100%', text: st.tinLuu }));
    foot.appendChild(h('button', { 'class': 'btn pri', disabled: !st.items.length || !!st.dangLuu || (!n && !dangLoc() && (!!running || st.busy)), text: n ? 'Lưu ' + n + ' file đã chọn…' : dangLoc() ? 'Lưu ' + vis.length + ' file đang lọc…' : 'Lưu tất cả vào thư mục…', onclick: saveSelected }));
    foot.appendChild(h('button', { 'class': 'btn', disabled: !st.items.length || !!st.dangLuu || (!n && !dangLoc() && (!!running || st.busy)), text: 'Tải 1 gói .zip', onclick: zipSelected }));
    foot.appendChild(h('button', { 'class': 'btn', disabled: !st.items.length, text: 'Báo cáo tổng (.md)', onclick: function () { download('bao-cao-tong.md', U.utf8(summaryMd())); } }));
  }
  function summaryMd() { var sv = surveyWarn(), L = ['# Báo cáo tổng – Khôi phục file', '', 'Công cụ ' + KP.VERSION + ' · ' + new Date().toLocaleString('vi-VN') + ' · ' + st.items.length + ' file', '', sv.alarm ? '> **CẢNH BÁO RANSOMWARE:** ' + sv.rn + '/' + sv.n + ' file có dấu hiệu bị mã hóa. Ngắt mạng, ngừng ghi lên ổ, làm theo hướng dẫn trong từng file.' : '', sv.zero ? '> Có ' + sv.zero + ' file toàn số 0 / 0 KB (không còn dữ liệu trong file đó).' : '', '', '| File | Loại thật | Cỡ | Tình trạng | Cứu ước tính | Bản khôi phục |', '|---|---|---|---|---|---|']; st.items.forEach(function (i) { var a = i.a; L.push('| ' + i.name + ' | ' + (a ? a.nhan : '?') + ' | ' + U.fmtSize(i.size) + ' | ' + (a ? nhanBac(i) : i.status === 'loi' ? 'Lỗi đọc: ' + String(i.err || '').replace(/[|\n\r]+/g, ' ').slice(0, 200) : '?') + ' | ' + (i.score !== undefined ? i.score + '%' : '') + ' | ' + (i.rep || []).map(function (o) { return o.name; }).join(', ') + ' |'); }); L.push('', 'File gốc không bị ghi/sửa. Độ tin cậy là ước lượng của công cụ.'); return L.join('\n'); }
  function chosen() { var c = st.items.filter(function (i) { return st.sel[i.id]; }); return c.length ? c : dangLoc() ? visible() : st.items.slice(); } // không tích gì = lưu tất cả (hoặc đúng phần đang lọc), đúng cây thư mục
  /* LƯU RA CHỈ FILE MỚI ĐÃ KHÔI PHỤC: tên gốc + đuôi đúng, dùng được ngay. Không chép lại file hỏng, không kèm báo cáo/bản phụ (báo cáo có nút riêng).
     Ghi vào thư mục mới nên không đè lên file gốc. */
  var PHU = /\.(xem-truoc|thu-nho|anh-nhung|anh-gop|van-ban)/;
  function packFor(it, cb) { // [{path, bytes}]
    var nm = it.name.replace(/^(\[[^\]]*\] )+/, ''), tim = /^tim-duoc-/.test(U.baseOf(nm)), base = U.baseOf(nm), rep = it.rep || [];
    if (canDocLai(it)) return dungLai(it).then(function (r) { var cu = it.rep; it.rep = r; packFor(it, cb); it.rep = cu; }, function () { cb([]); });
    var dir = tim ? '_khong-ro-vi-tri/' : (st.giuCauTruc !== false && nm.indexOf('/') >= 0 ? nm.replace(/\/[^\/]*$/, '/') : '');
    var duoi = function (n) { var m = /\.([^.]+)$/.exec(n); return m ? m[1] : ''; };
    var ten = function (o) { var e = duoi(o.name), goc = duoi(base); var than = goc ? base.slice(0, -goc.length - 1) : base; if (st.chu) return than + '.khoi-phuc' + (e ? '.' + e : ''); return goc.toLowerCase() === e.toLowerCase() ? base : than + (e ? '.' + e : ''); };
    var chinh = rep.filter(function (o) { return !PHU.test(o.name); });
    if (chinh.length) { var best = chinh.slice().sort(function (x, y) { return y.tin - x.tin; })[0]; return cb([{ path: dir + ten(best), bytes: best.bytes }]); }
    if (rep.length) return cb(rep.map(function (o) { return { path: dir + tenRa(o.name), bytes: o.bytes }; })); // chỉ còn ảnh/chữ trích ra: giữ tên để không tưởng là file đầy đủ
    // chưa sửa được nhưng vẫn là dữ liệu dùng được: file tốt/lưu ý, file quá lớn chưa chấm, file vớt từ ổ (đó chính là thứ cứu được)
    if (khongLuu(it)) return cb([]);
    if (!it.a || it.a.suckhoe === 'tot' || it.a.suckhoe === 'nhe' || it.score === undefined || (it.carved && it.a.suckhoe !== 'khong-cuu')) return it.read().then(function (b) { cb([{ path: dir + base, bytes: b }]); }, function () { cb([]); });
    cb([]); // file hỏng mà chưa cứu được gì: không chép
  }
  // done(số file bỏ qua). Hai file ra cùng đường dẫn thì thêm (2), (3)…
  function eachChosen(fn, done) { var l = chosen(), i = 0, boQua = 0, co = {}, ten = [];
    function khacTen(f) { var k = f.path.toLowerCase(), n = 1, p = f.path; while (co[p.toLowerCase()]) { n++; p = /\.[^.\/]+$/.test(f.path) ? f.path.replace(/(\.[^.\/]+)$/, ' (' + n + ')$1') : f.path + ' (' + n + ')'; } co[p.toLowerCase()] = 1; return { path: p, bytes: f.bytes }; }
    (function nx() { if (i >= l.length) { markRec(l); if (!ten.length) return done(boQua);
      var ds = { path: '_khong-cuu-duoc.txt', bytes: U.utf8('\ufeffCác file chưa cứu được nên KHÔNG chép ra (file gốc trên thẻ/ổ không bị đụng):\r\n' + ten.join('\r\n') + '\r\n') };
      var xong = function () { done(boQua); }; return void Promise.resolve(fn([khacTen(ds)])).then(xong, xong); } showProg(i / l.length, 'Đang chuẩn bị ' + (i + 1) + '/' + l.length + '…'); var it = l[i++]; packFor(it, function (fs) { if (!fs.length) { boQua++; ten.push(it.name); } var tiep = function () { setTimeout(nx, 0); }; Promise.resolve(fn(fs.map(khacTen))).then(tiep, tiep); }); })(); } // chờ ghi xong mới đọc file kế (đỡ tốn bộ nhớ)
  // thông báo lưu nằm riêng ở chân trang để dòng "Đang phân tích…" không đè mất
  function baoLuu(t, dang) { st.dangLuu = !!dang; st.tinLuu = t; status.textContent = t; renderFoot(); }
  function boQuaChu(n) { return n ? ' ' + n + ' file chưa cứu được gì nên không chép (danh sách: _khong-cuu-duoc.txt).' : ''; }
  function zipSelected() { var all = []; baoLuu('Đang đọc file để đóng gói… (việc quét tạm chờ)', true); eachChosen(function (fs) { all = all.concat(fs); }, function (bo) { showProg(null); if (!all.length) { baoLuu('Không có file nào để lưu.' + boQuaChu(bo)); return; } try { var items = all.map(function (f) { return { name: f.path, method: 0, raw: f.bytes, usize: f.bytes.length, crc: U.crc32(f.bytes) }; }); download('khoi-phuc-' + new Date().toISOString().slice(0, 10) + '.zip', KP.zip.writeZip(items)); baoLuu('Đã tạo gói zip có ' + all.length + ' file đã khôi phục.' + boQuaChu(bo)); } catch (e) { baoLuu('Gói quá lớn để nén trong bộ nhớ (' + (e && e.message || e) + '). Dùng nút Lưu vào thư mục.'); } }); }
  function saveSelected() {
    if (!window.showDirectoryPicker) { status.textContent = 'Trình duyệt này không cho chọn thư mục để ghi: dùng "Tải 1 gói .zip" hoặc mở bằng Chrome/Edge.'; return; }
    window.showDirectoryPicker({ mode: 'readwrite' }).then(function (dir) {
      baoLuu('Đang lưu… (việc quét tạm chờ, đừng đóng app)', true);
      var stamp = 'khoi-phuc-' + new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16), saved = 0;
      return dir.getDirectoryHandle(stamp, { create: true }).then(function (root2) {
        function put(path, bytes) { var parts = path.split('/').filter(Boolean).map(function (s) { return s.replace(/[<>:"|?*\\]/g, '_'); }), fn = parts.pop(); var p = Promise.resolve(root2); parts.forEach(function (d) { p = p.then(function (h2) { return h2.getDirectoryHandle(d, { create: true }); }); }); return p.then(function (d2) { return d2.getFileHandle(fn, { create: true }).then(function (fh) { return fh.createWritable().then(function (w) { return w.write(bytes).then(function () { return w.close(); }); }); }); }); }
        var queue = Promise.resolve();
        eachChosen(function (fs) { fs.forEach(function (f) { queue = queue.then(function () { if (f.path !== '_khong-cuu-duoc.txt') saved++; return put(f.path, f.bytes); }); }); return queue; }, function (bo) { queue = queue.then(function () { showProg(null); baoLuu('Đã lưu ' + saved + ' file đã khôi phục vào thư mục "' + stamp + '" (file gốc không bị đụng).' + boQuaChu(bo)); }, function (e) { showProg(null); baoLuu('Lưu bị lỗi sau ' + saved + ' file: ' + e.message); }); });
      });
    }).catch(function (e) { if (e && e.name !== 'AbortError') baoLuu('Không lưu được: ' + e.message); });
  }
  // tên đưa ra ngoài: mặc định giữ tên gốc, không chèn ".khoi-phuc" (file đã nằm trong thư mục khôi phục riêng)
  function tenRa(n) { return st.chu ? n : n.replace(/\.khoi-phuc(?=[.\-]|$)/, ''); }
  function download(name, bytes) { var u = URL.createObjectURL(new Blob([bytes])), a = h('a', { href: u, download: name }); document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 2000); }
  // màn hình chính của app: chưa có file, chưa quét thì chỉ hiện các ô lớn "Bạn bị gì?"
  function nha() { root.classList.toggle('nha', root.classList.contains('laapp') && !st.items.length && !st.busy && diskEl.style.display === 'none'); }
  function render() { nha(); renderSide(); renderBar(); renderCuu(); renderList(); renderDetail(); renderFoot(); if (!running && !st.busy) updateStatus(); }

  // ---- chế độ app (có máy chủ cục bộ do launcher mở) ----
  function appMode() {
    if (!/^https?:$/.test(location.protocol) || location.hostname.indexOf('claude') >= 0) return;
    var ctl = new AbortController(); setTimeout(function () { ctl.abort(); }, 800);
    fetch('/api/ping', { signal: ctl.signal }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.app) return; appBar.classList.add('on');
      root.classList.add('laapp'); document.body.classList.add('kpnen'); nha();
      appBar.appendChild(h('span', { html: '<b>App Windows</b> · phiên bản ' + esc(j.version) }));
      var out = h('span', { 'class': 'note' });
      var TAT = 'Phần chạy nền của app đã tắt (không phải lỗi mạng). Đóng cửa sổ này rồi mở lại app: lúc mở app tự cập nhật.';
      appBar.appendChild(h('button', { 'class': 'btn pri', text: 'Cập nhật', onclick: function () { out.textContent = 'Đang kiểm tra bản mới trên GitHub…'; fetch('/api/update', { method: 'POST', headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text(); }).then(function (t) { var u; try { u = JSON.parse(t); } catch (e) { u = { thongBao: 'Chưa cập nhật được. App báo: ' + t }; } out.textContent = u.thongBao || t; if (u.canTaiLai) setTimeout(function () { location.reload(); }, 1200); }, function () { out.textContent = TAT; }); } }));
      window.addEventListener('pagehide', function () { if (navigator.sendBeacon) navigator.sendBeacon('/api/thoat?t=' + j.token); });
      appBar.appendChild(h('button', { 'class': 'btn', text: 'Làm mới', title: 'Về màn hình đầu để nạp file / quét lại, không cần tắt app', onclick: function () { if (!st.items.length || this.chac) return location.reload(); this.chac = 1; this.textContent = 'Bấm lần nữa: bỏ kết quả chưa lưu'; } }));
      var sk = null; // chỉ một khung sức khỏe, bấm lại thì thay khung cũ
      appBar.appendChild(h('button', { 'class': 'btn', text: 'Kiểm tra sức khỏe ổ đĩa', onclick: function () { out.textContent = 'Đang đọc thông tin ổ (chỉ đọc)…'; fetch('/api/he-thong', { headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text(); }).then(function (t) { out.textContent = ''; if (sk) sk.remove(); var d = sk = h('div', { 'class': 'detail on' }, [h('h3', { text: 'Sức khỏe ổ đĩa (đọc bằng Windows, không ghi gì)' }), h('div', { 'class': 'rep', text: t }), h('button', { 'class': 'btn', text: 'Đóng', onclick: function () { d.remove(); } })]); bodyEl.insertBefore(d, main); }, function () { out.textContent = 'Không đọc được.'; }); } }));
      var mat = h('span', { 'class': 'note' }); setInterval(function () { fetch('/api/ping').then(function () { mat.textContent = ''; }, function () { mat.textContent = TAT; }); }, 5000); appBar.appendChild(mat);
      oQuet(j);
      appBar.appendChild(out);
    }, function () { });
  }
  // ô số 2 trong app: thiếu quyền thì có nút mở lại; đủ quyền thì liệt kê ổ ngay trong ô (bấm lại không chồng thêm khung)
  function oQuet(j) {
    var bao = h('p', { 'class': 'note' }), ds = h('div', {}); quet.innerHTML = '';
    if (j.quanTri === false) quet.appendChild(h('p', { 'class': 'note', html: '<b>Chưa đủ quyền:</b> đọc ổ thật cần quyền Quản trị. Bấm nút dưới rồi chọn <b>Yes</b>. App chỉ đọc, không ghi gì lên ổ.' }));
    if (j.quanTri === false) quet.appendChild(h('button', { 'class': 'btn pri', text: 'Mở lại với quyền Quản trị', onclick: function () { bao.textContent = 'Đang hỏi Windows… (bấm Yes)'; fetch('/api/quan-tri', { method: 'POST', headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.json(); }).then(function (u) { bao.textContent = u.thongBao; }, function () { bao.textContent = 'Không gọi được app. Đóng app rồi bấm đôi Chay-voi-quyen-Quan-tri.bat.'; }); } }));
    else quet.appendChild(h('button', { 'class': 'btn pri', text: 'Quét ổ đĩa / thẻ nhớ', onclick: function () {
      bao.textContent = 'Đang liệt kê ổ…'; ds.innerHTML = '';
      fetch('/api/o-dia', { headers: { 'X-KP-Token': j.token } }).then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error(t); return JSON.parse(t); }); }).then(function (l) {
        l = [].concat.apply([], [].concat(l)).filter(function (d) { return d && d.dev; });
        ds.innerHTML = ''; // bấm nhiều lần: kết quả sau thay kết quả trước
        if (!l.length) { bao.textContent = 'Windows không trả về ổ nào. Cắm lại thẻ/ổ rồi bấm lại; nếu vẫn trống, đóng app và bấm đôi Chay-voi-quyen-Quan-tri.bat.'; return; }
        bao.textContent = 'Chọn ổ để quét (không ghi gì lên ổ). Lưu file cứu được sang ổ KHÁC.';
        l.forEach(function (d) { ds.appendChild(h('div', { 'class': 'kpd' }, [h('button', { 'class': 'btn pri', text: 'Quét', onclick: function () { diskLive(d, j.token); } }), h('span', { text: (d.ten || 'Ổ không tên') + ' · ' + (d.size > 0 ? U.fmtSize(d.size) : 'không rõ dung lượng') + ' · ' + d.dev })])); });
      }).catch(function (e) { bao.textContent = e instanceof TypeError ? 'Phần chạy nền của app đã tắt. Đóng cửa sổ này rồi mở lại app.' : 'Không liệt kê được ổ: ' + e.message; });
    } }));
    quet.appendChild(bao); quet.appendChild(ds);
  }
  function diskLive(d, tok) {
    var rd1 = function (o, n) { return fetch('/api/doc?d=' + encodeURIComponent(d.dev) + '&off=' + o + '&len=' + n, { headers: { 'X-KP-Token': tok } }).then(function (r) { if (!r.ok) return r.text().then(function (t) { throw new Error(t); }); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); }); };
    var PC = 8 * 1048576, rd = function (o, n) { if (n <= PC) return rd1(o, n); var out = new Uint8Array(n), p = 0; return (function nx() { if (p >= n) return Promise.resolve(out); var m = Math.min(PC, n - p), at = p; return rd1(o + at, m).then(function (u) { out.set(u, at); p += m; if (u.length < m) { p = n; return out.subarray(0, at + u.length); } return nx(); }); })(); }; // launcher chỉ cho đọc <= 16 MB mỗi lần
    diskFirst({ name: d.ten + ' (' + d.dev + ')', size: d.size, slice: function (a, b2) { return { arrayBuffer: function () { return rd(a, b2 - a).then(function (u) { return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }); } }; } });
  }
  render(); secRender(); if (SEC.unlocked()) armIdle(); if (opts.app !== false) appMode();
  return { add: addFiles, state: st };
};
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));

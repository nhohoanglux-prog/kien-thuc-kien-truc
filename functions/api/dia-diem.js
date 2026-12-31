// Đồng bộ địa điểm đã lưu giữa các máy (Cloudflare Pages Function, /api/dia-diem, dùng chung D1 biến DB).
// Ai có mã đồng bộ thì đọc, ghi được danh sách của mã đó. Máy chủ chỉ giữ mã băm của mã, không lưu IP.
const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json', 'cache-control': 'no-store' };
const tra = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: CORS });

const so = v => Number.isFinite(v);
function sach(q) {
  if (!q || !so(q.id)) return null;
  const s = so(q.s) ? q.s : q.id;
  if (q.x) return { id: q.id, x: 1, s };
  if (typeof q.t !== 'string' || !q.t || !Array.isArray(q.p) || !so(q.p[0]) || !so(q.p[1])) return null;
  const r = { id: q.id, t: q.t.slice(0, 200), m: so(q.m) ? q.m : 0, p: [q.p[0], q.p[1]], s };
  if (typeof q.dc === 'string') r.dc = q.dc.slice(0, 300);
  return r;
}
// Cùng id: bản sửa sau thắng; bằng giờ thì lệnh xóa thắng, rồi tới bản có địa chỉ. Giống hàm gop() trong quan-an.html.
export function gop(a, b) {
  const m = new Map();
  for (const q of [...a, ...b]) {
    const c = m.get(q.id), s = q.s || q.id, cs = c && (c.s || c.id);
    if (!c || s > cs || (s === cs && !c.x && (q.x || (c.dc === undefined && q.dc !== undefined)))) m.set(q.id, q);
  }
  return [...m.values()];
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return tra({ loi: 'chua noi DB' }, 503);
  let ma, gui;
  try {
    const chu = await request.text();
    if (chu.length > 300000) return tra({ loi: 'qua lon' }, 413);
    ({ ma, ds: gui } = JSON.parse(chu));
  } catch { return tra({ loi: 'sai du lieu' }, 400); }
  if (!/^[a-z2-9]{16}$/.test(ma) || !Array.isArray(gui) || gui.length > 3000) return tra({ loi: 'sai du lieu' }, 400);
  gui = gui.map(sach).filter(Boolean);
  const k = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ma)))].map(b => b.toString(16).padStart(2, '0')).join('');
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS dongbo(k TEXT PRIMARY KEY, v TEXT NOT NULL)').run();
    for (let lan = 0; lan < 4; lan++) {   // hai máy ghi cùng lúc thì gộp lại từ đầu
      const cu = await env.DB.prepare('SELECT v FROM dongbo WHERE k=?1').bind(k).first();
      const ds = gop(cu ? JSON.parse(cu.v) : [], gui), v = JSON.stringify(ds);
      if (cu && cu.v === v) return tra({ ds });
      const r = cu
        ? await env.DB.prepare('UPDATE dongbo SET v=?2 WHERE k=?1 AND v=?3').bind(k, v, cu.v).run()
        : await env.DB.prepare('INSERT INTO dongbo(k,v) VALUES(?1,?2) ON CONFLICT(k) DO NOTHING').bind(k, v).run();
      if (r.meta.changes) return tra({ ds });
    }
    return tra({ loi: 'ban' }, 503);
  } catch { return tra({ loi: 'loi luu' }, 503); }
}

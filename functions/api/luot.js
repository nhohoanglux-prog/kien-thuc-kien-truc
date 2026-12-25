// Đếm lượt truy cập archnhophuc.pages.dev (Cloudflare Pages Function, địa chỉ /api/luot).
// Chỉ lưu "ngày → số lượt" vào D1 (biến DB), không lưu IP hay gì về người xem.
// Trang gửi POST: thân "1" = lượt mới, "0" = chỉ xem số. Chưa nối DB thì trả 503, trang tự ẩn dòng đếm.
const tra = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ngayVN = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);

export async function onRequestPost({ request, env }) {
  if (!env.DB) return tra({ loi: 'chua noi DB' }, 503);
  if (request.headers.get('origin') !== new URL(request.url).origin) return tra({ loi: 'sai nguon' }, 403);
  const ngay = ngayVN(), moi = (await request.text()) === '1';
  const lam = async () => {
    if (moi) await env.DB.prepare('INSERT INTO luot(ngay,so) VALUES(?1,1) ON CONFLICT(ngay) DO UPDATE SET so=so+1').bind(ngay).run();
    return env.DB.prepare('SELECT COALESCE(SUM(so),0) AS tong, COALESCE(SUM(CASE WHEN ngay=?1 THEN so END),0) AS nay FROM luot').bind(ngay).first();
  };
  try {
    let r;
    try { r = await lam(); } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS luot(ngay TEXT PRIMARY KEY, so INTEGER NOT NULL)').run();
      r = await lam();
    }
    return tra({ nay: r.nay, tong: r.tong });
  } catch { return tra({ loi: 'loi dem' }, 503); }
}

// Nút "Tải app": https://archnhophuc.pages.dev/tai (Cloudflare Pages Function).
// Gói app nặng hơn 25 MiB nên không để thẳng trên Pages; hàm này lấy gói rồi truyền lại, người xem không thấy nơi lưu (Phúc, 26.12.2026).
const GOI = 'https://raw.githubusercontent.com/nhohoanglux-prog/kien-thuc-kien-truc/main/studio-app/tai/StudioAI.zip';
export async function onRequestGet() {
  const r = await fetch(GOI);
  if (!r.ok || !r.body) return new Response('Chưa tải được, thử lại sau ít phút.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const h = new Headers({ 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="ArchNhoPhuc.zip"', 'cache-control': 'public, max-age=300' });
  const dai = r.headers.get('content-length');
  if (dai && !r.headers.get('content-encoding')) h.set('content-length', dai);
  return new Response(r.body, { headers: h });
}

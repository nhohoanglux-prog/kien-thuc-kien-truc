// Trang "Tải bộ tool": /tai-bo/photoshop, /tai-bo/sketchup, /tai-bo/revit, /tai-bo/autocad. Hàm lấy gói rồi truyền lại, trang không hiện nơi lưu (Phúc, 26.12.2026).
const GOC = 'https://github.com/nhohoanglux-prog/';
const GOI = {
  photoshop: ['BoToolPhotoshop/archive/refs/heads/main.zip', 'BoTool-Photoshop.zip'],
  sketchup: ['BoToolSketchUp/raw/main/BoToolSketchUp.rbz', 'BoTool-SketchUp.rbz'],
  revit: ['BoToolRevit/archive/refs/heads/main.zip', 'BoTool-Revit.zip'],
  autocad: ['BoToolCAD/raw/main/BoToolCAD.zip', 'BoTool-AutoCAD.zip'],
};
export async function onRequestGet({ params }) {
  const goi = Object.hasOwn(GOI, params.ten) && GOI[params.ten];
  if (!goi) return new Response('Không có bộ này.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const r = await fetch(GOC + goi[0], { headers: { 'user-agent': 'tai-bo' } });
  if (!r.ok || !r.body) return new Response('Chưa tải được, thử lại sau ít phút.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  return new Response(r.body, { headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${goi[1]}"`, 'cache-control': 'public, max-age=300' } });
}

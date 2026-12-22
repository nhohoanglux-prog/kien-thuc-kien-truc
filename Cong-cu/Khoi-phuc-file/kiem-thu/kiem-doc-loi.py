"""Giả lập USB có đoạn hỏng: đọc đoạn chứa byte 'xấu' sẽ lỗi. Chạy sau dong-goi.py."""
import os, sys
from playwright.sync_api import sync_playwright
d = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    pg = p.chromium.launch(executable_path='/opt/pw-browsers/chromium').new_page()
    loi = []; pg.on('pageerror', lambda e: loi.append(str(e)))
    pg.goto('file://' + d + '/dist/index.html')
    r = pg.evaluate("""async () => {
      const goc = new Uint8Array(3*1048576+1234).map((_, i) => (i*7+3) & 255);
      const gia = (xau) => ({ size: goc.length, slice: (a, b) => ({ arrayBuffer: () => xau.some(([x, y]) => a < y && b > x) ? Promise.reject(new Error('EIO')) : Promise.resolve(goc.slice(a, b).buffer) }) });
      const kiem = async (xau) => { const r = await KP.docTungDoan(gia(xau)); let sai = 0; for (let i = 0; i < goc.length; i++) if (r.b[i] !== goc[i] && !(r.b[i] === 0 && xau.some(([x, y]) => i >= x-4096 && i < y+4096))) sai++; return [r.mat, sai]; };
      let tat; try { await KP.docTungDoan(gia([[0, goc.length]])); tat = 'không lỗi'; } catch (e) { tat = 'lỗi'; }
      return { lanh: await kiem([]), motCho: await kiem([[1500000, 1500001]]), haiCho: await kiem([[10, 20], [3000000, 3009000]]), hongHet: tat };
    }""")
    print(r, 'lỗi trang', loi)
    ok = r['lanh'] == [0, 0] and 0 < r['motCho'][0] <= 4096 and r['motCho'][1] == 0 and 0 < r['haiCho'][0] <= 20480 and r['haiCho'][1] == 0 and r['hongHet'] == 'lỗi' and not loi
    print('ĐẠT' if ok else 'LỖI'); sys.exit(0 if ok else 1)

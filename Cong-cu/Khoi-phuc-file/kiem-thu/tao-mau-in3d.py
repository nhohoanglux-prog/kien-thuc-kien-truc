#!/usr/bin/env python3
"""Tạo mẫu in 3D + map vật liệu (lành) và mở bản khôi phục bằng thư viện độc lập.
  python3 tao-mau-in3d.py tao <thư mục mẫu>
  python3 tao-mau-in3d.py xac-nhan <manifest.json>    (in ra JSON: danh sách file KHÔNG mở được)
Cần: numpy, Pillow, trimesh, lxml, networkx, OpenEXR; ImageMagick (convert/identify)."""
import sys, os, json, subprocess
import numpy as np


def tao(d):
    import trimesh, OpenEXR
    from PIL import Image
    os.makedirs(d, exist_ok=True)
    p = lambda n: os.path.join(d, n)
    m = trimesh.creation.icosphere(subdivisions=2, radius=20)
    open(p('cau.stl'), 'wb').write(trimesh.exchange.stl.export_stl(m))
    open(p('cau-ascii.stl'), 'w').write(trimesh.exchange.stl.export_stl_ascii(m))
    m.export(p('cau.3mf'))
    obj = ['# mẫu', 'mtllib vat.mtl', 'usemtl go']
    obj += ['v %.5f %.5f %.5f' % tuple(v) for v in m.vertices]
    obj += ['vn %.4f %.4f %.4f' % tuple(v) for v in m.vertex_normals]
    obj += ['f ' + ' '.join('%d//%d' % (i + 1, i + 1) for i in f) for f in m.faces]
    open(p('cau.obj'), 'w', encoding='utf-8').write('\n'.join(obj) + '\n')
    open(p('vat.mtl'), 'w', encoding='utf-8').write('newmtl go\nKd 0.8 0.6 0.4\nNs 10\nmap_Kd textures/gỗ sồi.jpg\nmap_bump -bm 0.5 C:\\Users\\kts\\bump.png\nnewmtl kinh\nd 0.3\nmap_d alpha.png\n')
    g = [';FLAVOR:Marlin', ';LAYER_COUNT:30', 'M140 S60', 'M104 S210', 'G28', 'M109 S210']
    e = 0.0
    for l in range(30):
        g += [';LAYER:%d' % l, 'G0 F6000 Z%.2f' % (0.2 * (l + 1))]
        for k in range(12):
            e += 0.05
            g.append('G1 X%.3f Y%.3f E%.5f F1500' % (100 + 20 * np.cos(k), 100 + 20 * np.sin(k), e))
    g += ['M104 S0', 'M140 S0', 'M107', 'G28 X0', 'M84']
    open(p('cau.gcode'), 'w').write('\n'.join(g) + '\n')
    y, x = np.mgrid[0:48, 0:64]
    rgb = np.dstack([x * 4, y * 5, (x + y) * 2]).astype(np.uint8)
    f = (rgb.astype(np.float32) / 64.0)
    for ten, c in (('exr-none', OpenEXR.NO_COMPRESSION), ('exr-zip', OpenEXR.ZIP_COMPRESSION), ('exr-piz', OpenEXR.PIZ_COMPRESSION)):
        hdr = {'compression': c, 'type': OpenEXR.scanlineimage}
        with OpenEXR.File(hdr, {'RGB': f.astype(np.float16)}) as o:
            o.write(p(ten + '.exr'))
    Image.fromarray(rgb).save(p('anh.png'))
    subprocess.check_call(['convert', p('anh.png'), p('anh.hdr')])
    im = Image.fromarray(rgb)
    im.save(p('anh-raw.tga'))
    im.save(p('anh-rle.tga'), compression='tga_rle')
    im.resize((64, 64)).save(p('vuong.png'))  # mipmap cần cạnh lũy thừa của 2
    subprocess.check_call(['convert', p('vuong.png'), '-define', 'dds:compression=dxt1', '-define', 'dds:mipmaps=5', p('anh-dxt1.dds')])
    subprocess.check_call(['convert', p('anh.png'), '-define', 'dds:compression=none', '-define', 'dds:mipmaps=0', p('anh-phang.dds')])


def mo(f):
    ext = f.rsplit('.', 1)[-1]
    if ext in ('stl', 'obj', '3mf'):
        import trimesh
        s = trimesh.load(f, force='mesh', process=False)
        assert len(s.faces) > 0, 'không có mặt'
        assert np.isfinite(s.vertices).all(), 'đỉnh không hữu hạn'
    elif ext == 'exr':
        import OpenEXR
        with OpenEXR.File(f) as x:
            ch = x.channels()
            assert all(c.pixels.size for c in ch.values())
    elif ext in ('tga', 'dds', 'hdr'):
        if ext == 'hdr':
            subprocess.check_output(['convert', f, 'null:'], stderr=subprocess.STDOUT)
            r = subprocess.run(['convert', f, 'null:'], capture_output=True, text=True)
            assert not r.stderr.strip(), r.stderr[:200]
        else:
            from PIL import Image
            with Image.open(f) as im:
                im.load()
    elif ext == 'gcode':
        pass
    elif ext == 'mtl':
        pass


def xac_nhan(manifest):
    hong = []
    for f in json.load(open(manifest, encoding='utf-8')):
        try:
            mo(f)
        except Exception as ex:
            hong.append([f, (str(ex) or type(ex).__name__)[:160]])
    print(json.dumps(hong))


if __name__ == '__main__':
    {'tao': tao, 'xac-nhan': xac_nhan}[sys.argv[1]](sys.argv[2])

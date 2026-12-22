#!/usr/bin/env python3
"""Tạo mẫu CAD cho kiem-cad.js vào thư mục chỉ định (mặc định /tmp/kp-cad-mau).
 - DXF: THẬT, ghi bằng ezdxf (R12, R2000, R2010, R2018) với nhiều loại thực thể, nhiều layer, chữ tiếng Việt. Cần: pip install ezdxf
 - 3DM: THẬT, ghi bằng rhino3dm (bản 5 và 7). Cần: pip install rhino3dm. Riêng ảnh xem trước là GIẢ (chèn theo phỏng đoán định dạng).
 - DWG, SKP: GIẢ theo đúng tiêu đề + ảnh xem trước + chuỗi nhúng; phần thân là byte ngẫu nhiên. KHÔNG phải file AutoCAD/SketchUp thật,
   nên phần cứu sâu chưa kiểm trên file thật. Cần: pip install pillow
Dùng: python3 tao-mau-cad.py [thư mục]"""
import sys, os, struct, zlib, io, random
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-cad-mau'
os.makedirs(out, exist_ok=True)
random.seed(11)
from PIL import Image, ImageDraw

def img(w=96, h=64, seed=1):
    random.seed(seed)
    im = Image.new('RGB', (w, h), (240, 240, 235)); d = ImageDraw.Draw(im)
    for i in range(14):
        x, y = random.randint(0, w), random.randint(0, h)
        d.rectangle([x, y, x + random.randint(5, 30), y + random.randint(5, 25)], outline=(random.randint(0, 200),) * 3, width=2)
    return im

# ---------------- DXF thật ----------------
try:
    import ezdxf
    from ezdxf import units
    LAYERS = ['Tuong', 'Cua', 'Noi-that', 'Chu-thich', 'Truc', 'Ban-cong']
    def fill(doc, ver):
        for i, n in enumerate(LAYERS): doc.layers.add(n, color=i + 1)
        msp = doc.modelspace()
        blk = doc.blocks.new('GHE')
        blk.add_line((0, 0), (0.5, 0)); blk.add_line((0.5, 0), (0.5, 0.5)); blk.add_circle((0.25, 0.25), 0.1)
        for k in range(60):
            L = LAYERS[k % len(LAYERS)]
            msp.add_line((k, 0), (k + 5, 7), dxfattribs={'layer': L})
            msp.add_circle((k * 1.5, 4), 1 + k % 3, dxfattribs={'layer': L})
            msp.add_arc((k, k), 2, 10, 120 + k, dxfattribs={'layer': L})
            msp.add_text('Phòng %d – tường gạch' % k if ver != 'R12' else 'Phong %d' % k, dxfattribs={'layer': 'Chu-thich', 'height': 0.3}).set_placement((k, -2))
            msp.add_blockref('GHE', (k * 2, -5), dxfattribs={'layer': 'Noi-that'})
            msp.add_point((k, k * 0.5), dxfattribs={'layer': 'Truc'})
            if ver != 'R12':
                msp.add_lwpolyline([(0, k), (3, k), (3, k + 2), (0, k + 2)], close=True, dxfattribs={'layer': 'Tuong'})
            else:
                msp.add_polyline2d([(0, k), (3, k), (3, k + 2), (0, k + 2)], close=True, dxfattribs={'layer': 'Tuong'})
            msp.add_3dface([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], dxfattribs={'layer': 'Ban-cong'})
        if ver != 'R12':
            for k in range(10):
                msp.add_mtext('Ghi chú\\Pdòng %d' % k, dxfattribs={'layer': 'Chu-thich', 'insert': (k * 3, 20), 'char_height': 0.4})
                msp.add_spline([(0, 0), (1, 2), (2, 0), (3, 2)], dxfattribs={'layer': 'Cua'})
                msp.add_ellipse((k, 30), (3, 0), 0.5, dxfattribs={'layer': 'Ban-cong'})
            h = msp.add_hatch(color=2, dxfattribs={'layer': 'Ban-cong'}); h.paths.add_polyline_path([(0, 40), (5, 40), (5, 45), (0, 45)], is_closed=True)
        # INSERT có ATTRIB (chuỗi SEQEND)
        ab = doc.blocks.new('NHAN'); ab.add_attdef('TEN', (0, 0), dxfattribs={'height': 0.3})
        for k in range(5):
            msp.add_blockref('NHAN', (k * 4, 50)).add_auto_attribs({'TEN': 'Cửa số %d' % k})
        return doc
    for ver in ('R12', 'R2000', 'R2010', 'R2018'):
        doc = fill(ezdxf.new(ver, setup=True), ver)
        doc.saveas(f'{out}/mau-{ver}.dxf')
    # bản tối thiểu viết tay (không HEADER/TABLES): kiểu DXF xuất từ phần mềm khác
    open(f'{out}/mau-toi-thieu.dxf', 'w').write('0\nSECTION\n2\nENTITIES\n' + ''.join('0\nLINE\n8\nL%d\n10\n%d\n20\n0.0\n30\n0.0\n11\n%d\n21\n5.0\n31\n0.0\n' % (i % 3, i, i + 1) for i in range(80)) + '0\nENDSEC\n0\nEOF\n')
    print('DXF: xong (ezdxf %s)' % ezdxf.__version__)
except ImportError:
    print('Thiếu ezdxf: bỏ qua DXF (pip install ezdxf)')

# ---------------- 3DM thật ----------------
try:
    import rhino3dm as r
    for ver, nm in ((7, 'mau-v7.3dm'), (5, 'mau-v5.3dm')):
        f = r.File3dm()
        for i, n in enumerate(['Tuong', 'Cua so', 'Noi that', 'Mai', 'Dia hinh']):
            l = r.Layer(); l.Name = n; f.Layers.Add(l)
        for i in range(60):
            a = r.ObjectAttributes(); a.Name = 'doi-tuong-%02d' % i; a.LayerIndex = i % 5
            k = i % 4
            if k == 0: f.Objects.AddLine(r.Line(r.Point3d(i, 0, 0), r.Point3d(i + 5, 3, 1)), a)
            elif k == 1: f.Objects.AddCircle(r.Circle(r.Plane.WorldXY, 1 + i * 0.1), a)
            elif k == 2: f.Objects.AddSphere(r.Sphere(r.Point3d(i, i, 0), 1 + i * 0.05), a)
            else: f.Objects.AddPoint(r.Point3d(i, 1, i), a)
        f.Objects.AddBox(r.Box(r.BoundingBox(r.Point3d(0, 0, 0), r.Point3d(2, 2, 2)))) if hasattr(f.Objects, 'AddBox') else None
        f.Write(f'{out}/{nm}', ver)
    # chèn ảnh xem trước GIẢ (zlib của DIB 24 bit) vào bảng properties của mau-v7
    b = open(f'{out}/mau-v7.3dm', 'rb').read(); L = 8
    im = img(); w, h = im.size; px = im.convert('RGB').tobytes()
    rows = b''.join(bytes(c for t in range(w) for c in px[((h - 1 - y) * w + t) * 3:((h - 1 - y) * w + t) * 3 + 3][::-1]) for y in range(h))
    dib = struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, len(rows), 0, 0, 0, 0) + rows
    z = zlib.compress(dib)
    payload = struct.pack('<qq', len(dib), len(z)) + z
    payload += struct.pack('<I', zlib.crc32(payload) & 0xFFFFFFFF)
    kid = struct.pack('<Iq', 0x20008025, len(payload)) + payload
    o = 32; chunks = []
    while o < len(b):
        tc, ln = struct.unpack_from('<Iq', b, o)
        if tc & 0x80000000: e = o + 12
        else: e = o + 12 + ln
        chunks.append((tc, o, e)); o = e
        if tc == 0x7FFF: break
    new = bytearray(b[:32])
    for tc, s, e in chunks:
        if tc == 0x10000014:
            body = b[s + 12:e]; body = body[:-12] + kid + body[-12:]
            new += struct.pack('<Iq', tc, len(body)) + body
        elif tc == 0x7FFF: pass
        else: new += b[s:e]
    new += struct.pack('<Iqq', 0x7FFF, 8, len(new) + 20)
    open(f'{out}/mau-v7-xemtruoc.3dm', 'wb').write(bytes(new))
    print('3DM: xong (rhino3dm %s); ảnh xem trước là GIẢ' % r.__version__)
except ImportError:
    print('Thiếu rhino3dm: bỏ qua 3DM (pip install rhino3dm)')

# ---------------- DWG GIẢ ----------------
def dwg_fake(ver, name, n=70000):
    random.seed(3)
    bmpd = img(); bio = io.BytesIO(); bmpd.save(bio, 'BMP'); bmp = bio.getvalue()[14:]  # DIB (bỏ tiêu đề file)
    pio = io.BytesIO(); img(seed=2).save(pio, 'PNG'); png = pio.getvalue()
    strs = ''.join(s + '\0' for s in ['0', 'TUONG', 'CUA SO', 'NOI THAT', 'Defpoints', 'A-WALL', 'Mặt bằng tầng 1']).encode('utf-16-le')
    strs += b'\0'.join(s.encode() for s in ['Standard', 'Arial.ttf', 'nen-ban-do.png', 'xref-ket-cau.dwg', 'romans.shx']) + b'\0'
    SENT = bytes([0x1F, 0x25, 0x6D, 0x07, 0xD4, 0x36, 0x28, 0x28, 0x9D, 0x57, 0xCA, 0x3F, 0x9D, 0x44, 0x10, 0x2B])
    hdr_len = 0x100
    seek = hdr_len
    pv_sent = SENT + b'\0\0\0\0' + b'\x00' * 0  # ghi lại độ dài sau
    entries = [(1, 0, 0), (2, 0, len(bmp)), (6, 0, len(png))]
    pvhead_len = 16 + 4 + 1 + 9 * 3 + 16
    p_bmp = seek + pvhead_len; p_png = p_bmp + len(bmp)
    pv = SENT + struct.pack('<I', pvhead_len + len(bmp) + len(png)) + bytes([3]) + struct.pack('<BII', 1, seek, 0x20) + struct.pack('<BII', 2, p_bmp, len(bmp)) + struct.pack('<BII', 6, p_png, len(png)) + bytes(16)
    body = random.randbytes(n) + strs + random.randbytes(2000)
    data_start = seek + len(pv) + len(bmp) + len(png)
    total = data_start + len(body)
    b = bytearray(hdr_len)
    b[0:6] = ver.encode(); b[6:11] = b'\0' * 5; b[0x0B] = 0x0C
    struct.pack_into('<I', b, 0x0D, seek)
    if ver in ('AC1015', 'AC1014', 'AC1012'):
        struct.pack_into('<I', b, 0x15, 3)
        recs = [(0, 0, 0x60), (1, data_start, n // 2), (2, data_start + n // 2, total - data_start - n // 2)]
        for i, (c, s, l) in enumerate(recs): struct.pack_into('<BII', b, 0x19 + i * 9, c, s, l)
    else:
        plain = bytearray(0x6C); plain[0:12] = b'AcFssFcAJMB\0'; struct.pack_into('<I', plain, 16, 0x6C); struct.pack_into('<I', plain, 20, 4)
        struct.pack_into('<Q', plain, 44, total - 0x100)  # địa chỉ cuối trang dữ liệu (tương đối 0x100): file đủ dài thì >= total
        seed = 1; enc = bytearray()
        for x in plain:
            seed = (seed * 0x343FD + 0x269EC3) & 0xFFFFFFFF; enc.append(x ^ ((seed >> 16) & 0xFF))
        b[0x80:0x80 + 0x6C] = enc
    f = bytes(b) + pv + bmp + png + body
    open(f'{out}/{name}', 'wb').write(f)
dwg_fake('AC1015', 'gia-r2000.dwg'); dwg_fake('AC1032', 'gia-2018.dwg'); dwg_fake('AC1027', 'gia-2013.dwg')
print('DWG: xong (GIẢ)')

# ---------------- SKP GIẢ ----------------
def skp_fake(name):
    random.seed(5)
    head = b'\xff\xfe\xff\x0e' + 'SketchUp Model{22.0.354}'.encode('utf-16-le') + b'\0\0'
    parts = [head.ljust(0x100, b'\0')]
    tn = io.BytesIO(); img(160, 120, 9).save(tn, 'PNG'); parts.append(tn.getvalue())
    def w(s): return s.encode('utf-16-le') + b'\0\0'
    for tag, names in (('CMaterial', ['Gạch men', 'Kính xanh', 'Bê tông']), ('CLayer', ['Layer0', 'Kết cấu', 'Nội thất']), ('CComponentDefinition', ['Ghế sofa', 'Cửa đi 900', 'Bàn ăn 6 người'])):
        for nme in names:
            parts.append(random.randbytes(300)); parts.append(w(tag)); parts.append(random.randbytes(20)); parts.append(w(nme))
    for i in range(2):
        j = io.BytesIO(); img(200, 150, 20 + i).save(j, 'JPEG', quality=80); parts.append(random.randbytes(500)); parts.append(j.getvalue())
    parts.append(random.randbytes(40000))
    open(f'{out}/{name}', 'wb').write(b''.join(parts))
skp_fake('gia-mo-hinh.skp')
print('SKP: xong (GIẢ)')
for fn in sorted(os.listdir(out)): print(' ', fn, os.path.getsize(f'{out}/{fn}'))

#!/usr/bin/env python3
"""Tạo mẫu PSD/PSB NHIỀU LAYER hợp lệ (Pillow không ghi được layer) để thử công cụ khôi phục.
Dùng: python3 tao-mau-psd.py [thư mục ra, mặc định /tmp/kp-psd-mau]
Tạo: da-layer.psd (8 bit, ảnh gộp RLE), da-layer-raw.psd (ảnh gộp thô), da-layer.psb (PSB, độ dài 8 byte),
     da-layer-16.psd (16 bit, layer nằm trong khối Lr16), cung cap thêm file *.png = ảnh gộp đúng (để so điểm ảnh).
da-layer-nhom*.psd: có nhóm (lsct), bản -an: nhóm bị ẩn. Mỗi file có 5 layer: nền (thô), hình tròn có alpha (RLE+ZIP có dự đoán), khung có mask người dùng + opacity (ZIP),
layer lệch ra ngoài khung hình, layer ẩn; tên Pascal + tên unicode (luni); resources: 1005, 1036 (thumbnail JPEG), 1028.
Tác giả: Claude (22.12.2026). Đây là bộ ghi tối giản tự viết theo đặc tả Adobe, CHƯA mở bằng Photoshop thật."""
import sys, os, io, struct, zlib
import numpy as np
from PIL import Image

W, H = int(os.environ.get('KP_W', 240)), int(os.environ.get('KP_H', 160))

def gradient():
    y, x = np.mgrid[0:H, 0:W]
    return np.stack([x * 255 // (W - 1), y * 255 // (H - 1), (x + y) * 255 // (W + H - 2)], -1).astype(np.float64) / 255

def make_layers():
    L = []
    bg = gradient()
    L.append(dict(name='Nền', ascii='Nen', box=(0, 0, H, W), rgb=bg, alpha=None, comp=0, vis=True, op=255))
    h = w = 100
    y, x = np.mgrid[0:h, 0:w]
    circ = (((x - 50) ** 2 + (y - 50) ** 2) <= 48 ** 2).astype(np.float64)
    col = np.zeros((h, w, 3)); col[..., 0] = 0.9; col[..., 1] = 0.2 + 0.6 * x / w; col[..., 2] = 0.1
    L.append(dict(name='Hình tròn', ascii='Hinh tron', box=(40, 30, 140, 130), rgb=col, alpha=circ, comp=1, vis=True, op=255, comp_alpha=3))
    h, w = 90, 100
    y, x = np.mgrid[0:h, 0:w]
    col = np.zeros((h, w, 3)); col[..., 2] = 0.9; col[..., 1] = 0.5 * y / h; col[..., 0] = 0.1
    mask = np.clip((x + y) / (w + h - 2), 0, 1)
    L.append(dict(name='Khung có mask', ascii='Khung co mask', box=(60, 110, 150, 210), rgb=col, alpha=None, mask=mask, comp=2, vis=True, op=200))
    h, w = 60, 80
    col = np.zeros((h, w, 3)); col[..., 1] = 0.8; col[..., 0] = 0.8
    L.append(dict(name='Lệch ra ngoài', ascii='Lech ra ngoai', box=(-10, -20, 50, 60), rgb=col, alpha=None, comp=1, vis=True, op=255))
    col = np.zeros((50, 50, 3)) + 0.05
    L.append(dict(name='Ẩn', ascii='An', box=(5, 5, 55, 55), rgb=col, alpha=None, comp=0, vis=False, op=255))
    return L

def composite(layers):
    out = np.ones((H, W, 3)); hid = set()
    stack = []
    for i, l in enumerate(layers):   # nhóm ẩn: bỏ mọi layer con
        if l.get('lsct') == 3: stack.append(i)
        elif l.get('lsct') in (1, 2):
            d = stack.pop()
            if not l['vis']: hid.update(range(d, i))
    for i, l in enumerate(layers):
        if not l['vis'] or i in hid or l.get('lsct'): continue
        t, le, b, r = l['box']
        a = np.ones(l['rgb'].shape[:2]) if l['alpha'] is None else l['alpha']
        if l.get('mask') is not None: a = a * l['mask']
        a = a * l['op'] / 255
        y0, y1, x0, x1 = max(t, 0), min(b, H), max(le, 0), min(r, W)
        if y1 <= y0 or x1 <= x0: continue
        aa = a[y0 - t:y1 - t, x0 - le:x1 - le, None]; src = l['rgb'][y0 - t:y1 - t, x0 - le:x1 - le]
        out[y0:y1, x0:x1] = src * aa + out[y0:y1, x0:x1] * (1 - aa)
    return out

def quant(a, depth):
    m = 255 if depth == 8 else 65535
    return np.clip(np.rint(a * m), 0, m).astype('>u1' if depth == 8 else '>u2')

def rle_row(row):
    out = bytearray(); i = 0; n = len(row)
    while i < n:
        j = i
        while j + 1 < n and row[j + 1] == row[i] and j - i < 127: j += 1
        if j > i: out += bytes([257 - (j - i + 1), row[i]]); i = j + 1
        else:
            k = i
            while k + 1 < n and (k + 2 >= n or row[k + 1] != row[k + 2]) and k - i < 127: k += 1
            out += bytes([k - i]) + bytes(row[i:k + 1]); i = k + 1
    return bytes(out)

def enc_plane(plane, comp, big, depth):
    """plane: mảng (h,w) kiểu >u1/>u2. Trả về bytes gồm 2 byte kiểu nén + dữ liệu."""
    h, w = plane.shape; rows = [plane[y].tobytes() for y in range(h)]
    if comp == 0: return struct.pack('>H', 0) + b''.join(rows)
    if comp == 1:
        enc = [rle_row(r) for r in rows]; cw = '>I' if big else '>H'
        return struct.pack('>H', 1) + b''.join(struct.pack(cw, len(e)) for e in enc) + b''.join(enc)
    if comp == 2: return struct.pack('>H', 2) + zlib.compress(b''.join(rows))
    # 3: ZIP có dự đoán (delta theo hàng)
    if depth == 8: d = plane.astype(np.int16); d = np.concatenate([d[:, :1], np.diff(d, axis=1)], 1) & 255; raw = d.astype('u1').tobytes()
    else: d = plane.astype(np.int32); d = np.concatenate([d[:, :1], np.diff(d, axis=1)], 1) & 65535; raw = d.astype('>u2').tobytes()
    return struct.pack('>H', 3) + zlib.compress(raw)

def tagged(key, data, big_len=False, sig=b'8BIM', pad=2):
    n = len(data)
    while len(data) % pad: data += b'\0'   # độ dài ghi KHÔNG tính phần đệm (Lr16 đệm 4 byte như Photoshop)
    return sig + key + (struct.pack('>Q', n) if big_len else struct.pack('>I', n)) + data

def pascal4(s):
    b = s.encode('mac_roman', 'replace')[:255]; r = bytes([len(b)]) + b
    while len(r) % 4: r += b'\0'
    return r

def layer_info(layers, big, depth):
    recs = b''; datas = b''
    for l in layers:
        t, le, b, r = l['box']; h, w = b - t, r - le
        chans = [(0, quant(l['rgb'][..., 0], depth)), (1, quant(l['rgb'][..., 1], depth)), (2, quant(l['rgb'][..., 2], depth))]
        if l['alpha'] is not None: chans.append((-1, quant(l['alpha'], depth)))
        if l.get('mask') is not None: chans.append((-2, quant(l['mask'], depth)))
        blobs = []
        for cid, pl in chans:
            comp = l['comp']
            if cid == -1 and l.get('comp_alpha') is not None: comp = l['comp_alpha']
            blobs.append((cid, enc_plane(pl, comp, big, depth)))
        rec = struct.pack('>iiiiH', t, le, b, r, len(blobs))
        for cid, bl in blobs: rec += struct.pack('>h', cid) + (struct.pack('>Q', len(bl)) if big else struct.pack('>I', len(bl)))
        flags = 0 if l['vis'] else 2
        rec += b'8BIM' + b'norm' + bytes([l['op'], 0, flags, 0])
        if l.get('mask') is not None: lmask = struct.pack('>iiiiBBH', t, le, b, r, 0, 0, 0)  # 20 byte
        else: lmask = b''
        extra = struct.pack('>I', len(lmask)) + lmask + struct.pack('>I', 0) + pascal4(l['ascii'])
        uni = l['name'].encode('utf-16-be'); extra += tagged(b'luni', struct.pack('>I', len(l['name'])) + uni)
        if l.get('lsct'): extra += tagged(b'lsct', struct.pack('>I', l['lsct']))
        rec += struct.pack('>I', len(extra)) + extra
        recs += rec; datas += b''.join(bl for _, bl in blobs)
    body = struct.pack('>h', len(layers)) + recs + datas
    if len(body) % 2: body += b'\0'
    return body

def resources(thumb_img):
    out = b''
    def res(i, d, name=b''):
        nm = bytes([len(name)]) + name
        if len(nm) % 2: nm += b'\0'
        if len(d) % 2: d += b'\0'
        return b'8BIM' + struct.pack('>H', i) + nm + struct.pack('>I', len(d)) + d
    out += res(1005, struct.pack('>IHHIHH', 72 << 16, 1, 1, 72 << 16, 1, 1))
    tw, th = 80, int(80 * H / W); bio = io.BytesIO(); thumb_img.resize((tw, th)).save(bio, 'JPEG', quality=80); jpg = bio.getvalue()
    rb = (tw * 24 + 31) // 32 * 4
    out += res(1036, struct.pack('>IIIIIIHH', 1, tw, th, rb, rb * th, len(jpg), 24, 1) + jpg)
    out += res(1028, b'IPTC-giu-cho-do-dai-chan' * 3)
    return out

def make_nhom(hidden=False):
    L = make_layers(); e = lambda n, a, t: dict(name=n, ascii=a, box=(0, 0, 0, 0), rgb=np.zeros((0, 0, 3)), alpha=None, comp=0, vis=True, op=255, lsct=t)
    div = e('</Layer group>', '</Layer group>', 3); fol = e('Nhóm hình', 'Nhom hinh', 1); fol['vis'] = not hidden
    return [L[0], div, L[1], L[2], fol, L[3], L[4]]

def build(path, ver=1, depth=8, merged='rle', layers=None):
    big = ver == 2; layers = layers or make_layers()
    comp = composite(layers)
    pl = quant(comp, depth)  # (H,W,3)
    hdr = b'8BPS' + struct.pack('>H', ver) + b'\0' * 6 + struct.pack('>HIIHH', 3, H, W, depth, 3)
    cm = struct.pack('>I', 0)
    thumb = Image.fromarray((comp * 255).astype('u1'))
    res = resources(thumb); ir = struct.pack('>I', len(res)) + res
    li = layer_info(layers, big, depth); L = lambda n: struct.pack('>Q' if big else '>I', n)
    glob = struct.pack('>I', 0)
    if depth == 16:  # layer nằm trong khối Lr16, độ dài Layer Info = 0
        blk = tagged(b'Lr16', li, big_len=big, pad=4)
        lm_body = L(0) + glob + blk
    else:
        lm_body = L(len(li)) + li + glob
    lm = L(len(lm_body)) + lm_body
    planes = [pl[..., c] for c in range(3)]
    img = enc_plane_merged(planes, merged, big, H, W)
    open(path, 'wb').write(hdr + cm + ir + lm + img)
    Image.fromarray((comp * 255 + 0.5).astype('u1')).save(path.rsplit('.', 1)[0] + '.dung.png')

def enc_plane_merged(planes, mode, big, h, w):
    if mode == 'raw': return struct.pack('>H', 0) + b''.join(p.tobytes() for p in planes)
    rows = []; cnt = []
    for p in planes:
        for y in range(h): e = rle_row(p[y].tobytes()); rows.append(e); cnt.append(len(e))
    return struct.pack('>H', 1) + b''.join(struct.pack('>I' if big else '>H', c) for c in cnt) + b''.join(rows)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/kp-psd-mau'
    os.makedirs(out, exist_ok=True)
    build(f'{out}/da-layer.psd'); build(f'{out}/da-layer-raw.psd', merged='raw')
    build(f'{out}/da-layer.psb', ver=2); build(f'{out}/da-layer-16.psd', depth=16)
    build(f'{out}/da-layer-nhom.psd', layers=make_nhom()); build(f'{out}/da-layer-nhom-an.psd', layers=make_nhom(True))
    for f in sorted(os.listdir(out)): print(f, os.path.getsize(f'{out}/{f}'))

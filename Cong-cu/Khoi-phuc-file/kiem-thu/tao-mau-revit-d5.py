#!/usr/bin/env python3
"""Tạo mẫu GIẢ Revit (OLE có thư mục lồng) và D5 (vỏ ZIP/SQLite/không rõ). Dùng: python3 tao-mau-revit-d5.py <thư mục ra>
Mẫu GIẢ theo cấu trúc CFB công khai; KHÔNG phải file Revit/D5 thật."""
import gzip, io, os, random, sqlite3, struct, sys, zipfile, zlib
E, F, FATS = 0xFFFFFFFE, 0xFFFFFFFF, 0xFFFFFFFD

def png(w=8, h=8):
    def ch(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(b''.join(b'\0' + random.randbytes(w * 3) for _ in range(h)))) + ch(b'IEND', b'')

def cfb(streams):
    """streams: [(đường/dẫn, bytes)] ; CFB v3, luồng < 4096 vào mini stream."""
    ents = [{'n': 'Root Entry', 't': 5, 'kids': [], 'd': b''}]
    idx = {'': 0}
    for path, data in streams:
        parts = path.split('/')
        for i, name in enumerate(parts):
            key = '/'.join(parts[:i + 1])
            if key in idx: continue
            last = i == len(parts) - 1
            idx[key] = len(ents); ents[idx['/'.join(parts[:i])]]['kids'].append(len(ents))
            ents.append({'n': name, 't': 2 if last else 1, 'kids': [], 'd': data if last else b''})
    sec, fat = [], []
    def add(data):
        if not data: return E
        first = len(sec); n = (len(data) + 511) // 512
        for i in range(n):
            sec.append(data[i * 512:i * 512 + 512].ljust(512, b'\0')); fat.append(first + i + 1 if i + 1 < n else E)
        return first
    mini, mfat = b'', []
    for e in ents[1:]:
        d = e['d']; e['s'] = 0 if e['t'] == 1 else E
        if e['t'] != 2 or not d: continue
        if len(d) < 4096:
            f = len(mfat); n = (len(d) + 63) // 64; e['s'] = f
            mfat += [f + i + 1 if i + 1 < n else E for i in range(n)]; mini += d.ljust(n * 64, b'\0')
        else: e['s'] = add(d)
    ents[0]['s'] = add(mini)
    mf = add(b''.join(struct.pack('<I', x) for x in mfat).ljust((len(mfat) * 4 + 511) // 512 * 512, b'\xff'))
    right = {}
    for e in ents:
        for a, b in zip(e['kids'], e['kids'][1:]): right[a] = b
    dd = b''
    for i, e in enumerate(ents):
        nm = e['n'].encode('utf-16le')
        size = len(mini) if i == 0 else len(e['d'])
        dd += nm.ljust(64, b'\0') + struct.pack('<HBB', len(nm) + 2, e['t'], 1) + struct.pack('<III', F, right.get(i, F), e['kids'][0] if e['kids'] else F) + bytes(36) + struct.pack('<IQ', e['s'], size)
    dir0 = add(dd.ljust((len(dd) + 511) // 512 * 512, b'\0'))
    nf = 1
    while nf * 128 < len(sec) + nf: nf += 1
    fs = len(sec); fat += [FATS] * nf; fat += [F] * (nf * 128 - len(fat))
    for i in range(nf): sec.append(struct.pack('<128I', *fat[i * 128:(i + 1) * 128]))
    difat = [fs + i for i in range(nf)] + [F] * (109 - nf)
    h = bytes.fromhex('D0CF11E0A1B11AE1') + bytes(16) + struct.pack('<HHHHH', 0x3E, 3, 0xFFFE, 9, 6) + bytes(6) + struct.pack('<IIIIIIIII', 0, nf, dir0, 0, 4096, mf, 1 if mfat else 0, E, 0) + struct.pack('<109I', *difat)
    return h + b''.join(sec)

def main(out):
    random.seed(73); os.makedirs(out, exist_ok=True)
    txt = 'Worksharing: Central\r\nUsername: kts\r\nCentral Model Path: \\\\may-chu\\DuAn\\NhaPho.rvt\r\nFormat: 2024\r\nBuild: 20230308_1635(x64)\r\nLast Save Path: D:\\Dự án\\NhaPho_local.rvt\r\nOpen Workset Default: 3\r\n'
    # khối nhị phân lẻ byte + CRLF + khối chữ UTF-16LE (lệch offset như mô tả của pyRevit)
    bfi = b'\x0a\x00\x00\x00\x05\x00\x00' + b'\r\n' + txt.encode('utf-16le') + b'\r\n'
    part = gzip.compress('Cửa sổ lùa 2 cánh\0Tường gạch 200\0'.encode('utf-16le') * 3, mtime=0)
    streams = [('BasicFileInfo', bfi), ('Contents', random.randbytes(300)), ('Formats/Latest', random.randbytes(5000)),
               ('Global/ElemTable', bytes(8) + gzip.compress('Mặt bằng tầng trệt'.encode('utf-16le'), mtime=0)), ('Global/Latest', random.randbytes(9000)),
               ('Partitions/69', bytes(8) + part + random.randbytes(60000)), ('RevitPreview4.0', bytes(16) + png(64, 64)),
               ('TransmissionData', 'ExternalFileReference D:\\Link\\ket-cau.rvt'.encode('utf-16le'))]
    open(f'{out}/nha-pho.rvt', 'wb').write(cfb(streams))
    xml = '<?xml version="1.0"?><entry xmlns="http://www.w3.org/2005/Atom"><title>Ghe go</title></entry>'.encode()
    open(f'{out}/ghe.rfa', 'wb').write(cfb([('BasicFileInfo', bfi), ('PartAtom', xml), ('Global/Latest', random.randbytes(6000))]))
    z = io.BytesIO()
    with zipfile.ZipFile(z, 'w') as zf:
        for n, d in [('scene/canh.json', b'{"a":1}'), ('textures/go.png', png(32, 32)), ('textures/da.png', png(16, 16))]:
            zf.writestr(zipfile.ZipInfo(n, (2026, 1, 1, 0, 0, 0)), d)
    open(f'{out}/du-an-zip.drs', 'wb').write(z.getvalue())
    open(f'{out}/du-an-la.drs', 'wb').write(random.randbytes(3000) + png(40, 40) + random.randbytes(2000) + png(20, 20) + random.randbytes(1000))
    db = f'{out}/thu-vien.d5a'
    if os.path.exists(db): os.remove(db)
    c = sqlite3.connect(db); c.execute('create table a(x blob)'); c.executemany('insert into a values(?)', [(random.randbytes(3000),) for _ in range(10)]); c.commit(); c.close()

main(sys.argv[1])

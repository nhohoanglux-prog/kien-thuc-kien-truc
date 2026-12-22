#!/usr/bin/env python3
"""Mẫu cho kiem-ole-dau.js.
  tao-mau-ole-dau.py tao <thư mục>   : doc/xls/ppt THẬT do LibreOffice xuất + CFB v3/v4 tự ghi (có DIFAT mở rộng)
  tao-mau-ole-dau.py to <file>       : CFB v4 ~460 MB có DIFAT mở rộng (tùy chọn)
  tao-mau-ole-dau.py bam <file>...   : in JSON {file: {luồng: sha256}} đọc bằng olefile"""
import sys, os, json, struct, random, hashlib, subprocess, csv

def bam(files):
    import olefile
    r = {}
    for f in files:
        try:
            o = olefile.OleFileIO(f)
            r[f] = {'/'.join(s): hashlib.sha256(o.openstream(s).read()).hexdigest() for s in o.listdir()}
            o.close()
        except Exception as e:
            r[f] = {'__loi__': str(e)}
    print(json.dumps(r))

def cfb(path, ss, streams, rai=False):
    """streams: [(tên, bytes)]. rai=True: sector FAT rải đầu mỗi khối (kiểu Windows), False: dồn cuối (kiểu LibreOffice)."""
    E, END, FREE = ss // 4, 0xFFFFFFFE, 0xFFFFFFFF
    small = [(n, d) for n, d in streams if len(d) < 4096]
    mini, mfat, starts = bytearray(), [], {}
    for n, d in small:
        k = (len(d) + 63) // 64; first = len(mfat)
        starts[n] = first if k else END
        mfat += [first + i + 1 for i in range(k - 1)] + ([END] if k else [])
        mini += d + bytes(k * 64 - len(d))
    pad = lambda d: bytes(d) + bytes((-len(d)) % ss)
    nd = len(streams) + 1
    khoi = [('s', n, pad(d)) for n, d in streams if len(d) >= 4096] + [('mini', None, pad(mini))]
    mf = struct.pack('<%dI' % len(mfat), *mfat) if mfat else b''
    mf = mf + b'\xff' * ((-len(mf)) % ss)
    khoi += [('mf', None, mf), ('dir', None, bytes(((nd * 128 + ss - 1) // ss) * ss))]
    ndata = sum(len(d) // ss for _, _, d in khoi)
    nf, ndif = 1, 0
    while True:
        ndif2 = max(0, (nf - 109 + E - 2) // (E - 1))
        nf2 = (ndata + nf + ndif2 + E - 1) // E
        if (nf2, ndif2) == (nf, ndif): break
        nf, ndif = nf2, ndif2
    total = ndata + nf + ndif
    fatpos = [i * E for i in range(nf)] if rai else list(range(ndata + ndif, total))
    taken = set(fatpos); free = (i for i in range(total) if i not in taken)
    difpos = [] if not ndif else None
    fat = [FREE] * (nf * E); where = {}
    def cap(k): return [next(free) for _ in range(k)]
    def noi(l):
        for a, b in zip(l, l[1:]): fat[a] = b
        if l: fat[l[-1]] = END
    for kind, n, d in khoi:
        l = cap(len(d) // ss); noi(l); where[(kind, n)] = l
    difpos = cap(ndif)
    for s in fatpos: fat[s] = 0xFFFFFFFD
    for s in difpos: fat[s] = 0xFFFFFFFC
    first = lambda k: where[k][0] if where.get(k) else END
    ents = []
    def ent(name, typ, right, child, start, size):
        u = name.encode('utf-16le')
        ents.append(u + bytes(64 - len(u)) + struct.pack('<HBBIII', len(u) + 2, typ, 1, FREE, right, child) + bytes(36) + struct.pack('<IQ', start, size))
    order = sorted(streams, key=lambda x: (len(x[0]), x[0].upper()))
    ent('Root Entry', 5, FREE, 1, first(('mini', None)), len(mini))
    for i, (n, d) in enumerate(order):
        st = starts[n] if len(d) < 4096 else first(('s', n))
        ent(n, 2, i + 2 if i + 1 < len(order) else FREE, FREE, st, len(d))
    dd = pad(b''.join(ents))
    body = bytearray(total * ss)
    for kind, n, d in khoi:
        if kind == 'dir': d = dd
        for i, s in enumerate(where[(kind, n)]): body[s * ss:(s + 1) * ss] = d[i * ss:(i + 1) * ss]
    for i, s in enumerate(fatpos): body[s * ss:(s + 1) * ss] = struct.pack('<%dI' % E, *fat[i * E:(i + 1) * E])
    rest = fatpos[109:]
    for i, s in enumerate(difpos):
        part = rest[i * (E - 1):(i + 1) * (E - 1)]
        part += [FREE] * (E - 1 - len(part)) + [difpos[i + 1] if i + 1 < ndif else END]
        body[s * ss:(s + 1) * ss] = struct.pack('<%dI' % E, *part)
    head = b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1' + bytes(16) + struct.pack('<HHHHH', 0x3E, 3 if ss == 512 else 4, 0xFFFE, 9 if ss == 512 else 12, 6) + bytes(6)
    head += struct.pack('<IIIIIIIII', len(where[('dir', None)]) if ss == 4096 else 0, nf, first(('dir', None)), 0, 4096, first(('mf', None)), len(mf) // ss, difpos[0] if difpos else END, ndif)
    head += struct.pack('<109I', *(fatpos[:109] + [FREE] * (109 - min(109, nf))))
    with open(path, 'wb') as f:
        f.write(head + bytes(ss - 512)); f.write(body)
    return nf, ndif

def tao(ra):
    src = os.path.join(ra, 'nguon'); os.makedirs(src, exist_ok=True)
    R = random.Random(11)
    words = 'mặt bằng mặt cắt phối cảnh chung cư tầng trệt vật liệu kết cấu'.split()
    cau = lambda: ' '.join(R.choice(words) for _ in range(14))
    import docx, openpyxl, pptx
    d = docx.Document()
    for _ in range(150): d.add_paragraph(cau())
    d.save(src + '/van.docx')
    wb = openpyxl.Workbook(); ws = wb.active
    for i in range(1500): ws.append([i, cau(), R.random()])
    wb.save(src + '/bang.xlsx')
    p = pptx.Presentation()
    for i in range(12):
        s = p.slides.add_slide(p.slide_layouts[1]); s.shapes.title.text = 'Trang %d' % i; s.placeholders[1].text = cau()
    p.save(src + '/chieu.pptx')
    for f, to in (('van.docx', 'doc'), ('bang.xlsx', 'xls'), ('chieu.pptx', 'ppt')):
        subprocess.run(['soffice', '--headless', '--convert-to', to, '--outdir', ra, src + '/' + f], check=True, capture_output=True, timeout=180)
    rb = lambda n: R.randbytes(n)
    nho = [('BasicFileInfo', rb(700)), ('PartAtom', rb(3000)), ('Nho', rb(10)), ('Rong', b'')]
    info = {}
    info['v3-nho.rvt'] = cfb(ra + '/v3-nho.rvt', 512, nho + [('Latest', rb(200000))])
    info['v3-difat.rvt'] = cfb(ra + '/v3-difat.rvt', 512, nho + [('Partitions', rb(8_500_000)), ('Global', rb(100000))])
    info['v3-difat-rai.max'] = cfb(ra + '/v3-difat-rai.max', 512, nho + [('Scene', rb(17_000_000))], rai=True)
    info['v4.rfa'] = cfb(ra + '/v4.rfa', 4096, nho + [('Latest', rb(3_000_000)), ('Global', rb(9000))])
    info['v4-rai.rvt'] = cfb(ra + '/v4-rai.rvt', 4096, nho + [('Partitions', rb(9_000_000))], rai=True)
    json.dump(info, open(ra + '/goc.json', 'w'))

if __name__ == '__main__':
    if sys.argv[1] == 'bam': bam(sys.argv[2:])
    elif sys.argv[1] == 'to':
        R = random.Random(3)
        print(cfb(sys.argv[2], 4096, [('BasicFileInfo', R.randbytes(700)), ('Partitions', R.randbytes(1_000_000) * 465)]), file=sys.stderr)
    else: tao(sys.argv[2])

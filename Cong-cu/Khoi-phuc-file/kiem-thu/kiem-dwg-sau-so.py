#!/usr/bin/env python3
"""So DXF do engine/77 xuất với DXF đi kèm mẫu (ezdxf). Đầu vào: JSON [[nhãn, dxf_ra, dxf_goc|null], ...] ở argv[1].
In JSON: mỗi dòng {nhan, audit, khop, bia, thieu, chiTiet}."""
import sys, json, re, math
import ezdxf
from ezdxf import recover

LOAI = ('LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'TEXT', 'MTEXT', 'INSERT')


def chu(s):
    s = re.sub(r'\\U\+([0-9A-Fa-f]{4})', lambda m: chr(int(m.group(1), 16)), s)
    return s.replace('^J', '\n').replace('\r', '').rstrip()


def ten(n):
    return re.sub(r'^(\*[A-Za-z]).*', r'\1', n).upper()


def mo(e):
    """(khóa chữ, danh sách số) của một thực thể."""
    t = e.dxftype()
    d = e.dxf
    k = [t, d.layer.upper()]
    ex = tuple(d.get('extrusion', (0, 0, 1)))
    if t == 'LINE':
        v = [*d.start, *d.end]
    elif t in ('CIRCLE', 'ARC'):
        v = [*d.center, d.radius]
        if t == 'ARC':
            v += [math.cos(math.radians(d.start_angle)), math.sin(math.radians(d.start_angle)),
                  math.cos(math.radians(d.end_angle)), math.sin(math.radians(d.end_angle))]
    elif t == 'LWPOLYLINE':
        k += [len(e), e.closed, d.get('const_width', 0) != 0]
        v = [d.get('elevation', 0)]
        for p in e.get_points('xyseb'):
            v += list(p)
    elif t == 'TEXT':
        k.append(chu(d.text))
        v = [*d.insert, d.height, d.get('rotation', 0), d.get('width', 1)]
        k += [d.get('halign', 0), d.get('valign', 0)]
    elif t == 'MTEXT':
        k.append(chu(e.text))
        v = [*d.insert, d.char_height]
    else:
        k.append(ten(d.name))
        v = [*d.insert, d.get('xscale', 1), d.get('yscale', 1), d.get('zscale', 1),
             math.cos(math.radians(d.get('rotation', 0))), math.sin(math.radians(d.get('rotation', 0)))]
    return tuple(k), v + list(ex)


def thu(doc, tran=None):
    res = []
    for blk in doc.blocks:
        u = blk.name.upper()
        if u == '*MODEL_SPACE':
            noi = 'MS'
        elif u == '*PAPER_SPACE':
            noi = 'PS'
        elif u.startswith('*PAPER_SPACE'):
            continue
        elif blk.block is not None and blk.block.dxf.flags & 12:
            continue
        else:
            noi = 'B:' + ten(blk.name)
        for e in blk:
            if e.dxftype() in LOAI:
                if tran and int(e.dxf.handle, 16) > tran:
                    continue  # DXF đi kèm có đối tượng tạo sau, không có trong file DWG
                k, v = mo(e)
                res.append(((noi,) + k, v))
    return res


def gan(a, b):
    return len(a) == len(b) and all(abs(x - y) <= 1e-6 + 1e-12 * abs(x) for x, y in zip(a, b))


def so(ra, goc):
    nhom = {}
    for k, v in goc:
        nhom.setdefault(k, []).append(v)
    khop, bia = 0, []
    # layer "MAT_LOP_…" = công cụ nói rõ mất tên layer: khớp theo mọi thứ còn lại
    ra = sorted(ra, key=lambda x: x[0][2].startswith('MAT_LOP_'))
    for k, v in ra:
        ds = nhom.get(k, [])
        if k[2].startswith('MAT_LOP_'):
            for kk, dd in nhom.items():
                if kk[:2] == k[:2] and kk[3:] == k[3:] and any(gan(w, v) for w in dd):
                    ds = dd
                    break
        for i, w in enumerate(ds):
            if gan(w, v):
                del ds[i]
                khop += 1
                break
        else:
            bia.append((k, v, ds[:1]))
    thieu = [(k, v) for k, ds in nhom.items() for v in ds]
    return khop, bia, thieu


out = []
for nhan, ra, goc, tran in json.load(open(sys.argv[1])):
    r = {'nhan': nhan}
    try:
        d = ezdxf.readfile(ra)
        a = d.audit()
        r['audit'] = len(a.errors)
        r['sua'] = len(a.fixes)
        if a.errors or a.fixes:
            r['auditMsg'] = [x.message for x in (a.errors + a.fixes)[:3]]
        mine = thu(d)
        r['soRa'] = len(mine)
        if goc:
            try:
                g = ezdxf.readfile(goc)
            except Exception:
                g = recover.readfile(goc)[0]
            khop, bia, thieu = so(mine, thu(g, tran))
            r.update(khop=khop, bia=len(bia), thieu=len(thieu), viDuBia=repr(bia[:2])[:600], viDuThieu=repr(thieu[:2])[:600])
    except Exception as ex:
        r['loi'] = repr(ex)[:300]
    out.append(r)
print(json.dumps(out, ensure_ascii=False))

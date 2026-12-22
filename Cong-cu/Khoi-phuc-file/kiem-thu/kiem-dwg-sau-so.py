#!/usr/bin/env python3
"""So DXF do engine/77 xuất với DXF đi kèm mẫu (ezdxf). Đầu vào: JSON [[nhãn, dxf_ra, dxf_goc|null], ...] ở argv[1].
In JSON: mỗi dòng {nhan, audit, khop, bia, thieu, chiTiet}."""
import sys, json, re, math
import ezdxf
from ezdxf import recover

LOAI = ('LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'TEXT', 'MTEXT', 'INSERT', 'ELLIPSE', 'SPLINE', 'POINT',
        'POLYLINE', 'SOLID', 'ATTRIB', 'DIMENSION', 'HATCH')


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
    elif t == 'ATTRIB':
        k += [chu(d.text), d.tag, d.get('flags', 0), d.get('halign', 0), d.get('valign', 0)]
        v = [*d.insert, d.height, d.get('rotation', 0), d.get('width', 1)]
    elif t == 'POINT':
        v = [*d.location, d.get('thickness', 0), d.get('angle', 0)]
    elif t == 'SOLID':
        v = [*d.vtx0, *d.vtx1, *d.vtx2, *d.get('vtx3', d.vtx2), d.get('thickness', 0)]
    elif t == 'ELLIPSE':
        v = [*d.center, *d.major_axis, d.ratio]
        for a in (d.start_param, d.end_param):
            v += [math.cos(a), math.sin(a)]
    elif t == 'SPLINE':
        # spline chỉ có điểm khớp (không có điểm điều khiển) thì so điểm khớp; cờ phẳng/thẳng (8, 16) DWG không lưu
        # spline dựng bằng điểm khớp: DWG chỉ lưu điểm khớp, AutoCAD tự tính nút/điểm điều khiển khi ghi DXF
        fit = len(e.fit_points)
        pts = e.fit_points if fit else e.control_points
        k += [d.degree, d.get('flags', 0) & 7, fit, len(pts)]
        v = [] if fit else [*e.knots, *e.weights]
        for p in pts:
            v += list(p)
    elif t == 'POLYLINE':
        vs = list(e.vertices)
        k += [e.get_mode(), len(vs), d.get('flags', 0) & 0x0F]
        v = [d.elevation[2], d.get('default_start_width', 0), d.get('default_end_width', 0)]
        for p in vs:
            v += [*p.dxf.location, p.dxf.get('start_width', d.get('default_start_width', 0)),
                  p.dxf.get('end_width', d.get('default_end_width', 0)), p.dxf.get('bulge', 0)]
    elif t == 'DIMENSION':
        kieu = d.dimtype & 7
        # bit 32 ("block riêng") của DXF đời cũ có thể không bật: bỏ khỏi so sánh
        k += [kieu, d.dimtype & 192, ten(d.get('geometry', '')), chu(d.get('text', '')), d.get('attachment_point', 5)]
        ds = {0: ('defpoint2', 'defpoint3'), 1: ('defpoint2', 'defpoint3'), 2: ('defpoint2', 'defpoint3', 'defpoint4', 'defpoint5'),
              3: ('defpoint4',), 4: ('defpoint4',), 5: ('defpoint2', 'defpoint3', 'defpoint4'), 6: ('defpoint2', 'defpoint3')}[kieu]
        v = [*d.defpoint, *d.text_midpoint, d.get('text_rotation', 0), d.get('oblique_angle', 0)]
        if kieu in (3, 4):
            v.append(d.get('leader_length', 0))
        for n in ds:
            v += list(d.get(n, (0, 0, 0)))
        if kieu == 0:
            v += [math.cos(math.radians(d.get('angle', 0))), math.sin(math.radians(d.get('angle', 0)))]
        if d.hasattr('actual_measurement'):
            k.append('do')
            v.append(d.actual_measurement)
    elif t == 'HATCH':
        k += [d.pattern_name.upper(), d.solid_fill, d.get('hatch_style', 0), len(e.paths)]
        v = [d.get('elevation', (0, 0, 0))[2]]
        for p in e.paths:
            if hasattr(p, 'vertices'):
                k += ['P', bool(p.is_closed), len(p.vertices)]
                for q in p.vertices:
                    v += list(q)
            else:
                k += ['E', len(p.edges)]
                for c in p.edges:
                    n = type(c).__name__
                    k.append(n)
                    if n == 'LineEdge':
                        v += [*c.start, *c.end]
                    elif n == 'ArcEdge':
                        k.append(bool(c.ccw))
                        v += [*c.center, c.radius]
                        for a in (c.start_angle, c.end_angle):
                            v += [math.cos(math.radians(a)), math.sin(math.radians(a))]
                    elif n == 'EllipseEdge':
                        k.append(bool(c.ccw))
                        v += [*c.center, *c.major_axis, c.ratio]
                        for a in (c.start_angle, c.end_angle):
                            v += [math.cos(math.radians(a)), math.sin(math.radians(a))]
                    else:
                        k += [c.degree, len(c.control_points)]
                        v += [*c.knot_values, *c.weights]
                        for q in c.control_points:
                            v += list(q)
        if not d.solid_fill and e.pattern:
            for l in e.pattern.lines:
                k.append(len(l.dash_length_items))
                v += [l.angle, *l.base_point, *l.offset, *l.dash_length_items]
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
            # kích thước ràng buộc tham số (không có block hình, không vẽ ra) cố ý không xuất
            if e.dxftype() == 'DIMENSION' and not e.dxf.get('geometry', ''):
                continue
            # POLYLINE chỉ làm 2D/3D: lưới đa giác và polyface không xuất (engine báo là MESH/PFACE)
            if e.dxftype() == 'POLYLINE' and (e.is_polygon_mesh or e.is_poly_face_mesh):
                continue
            if e.dxftype() in LOAI:
                if tran and int(e.dxf.handle, 16) > tran:
                    continue  # DXF đi kèm có đối tượng tạo sau, không có trong file DWG
                k, v = mo(e)
                res.append(((noi,) + k, v))
                for a in (e.attribs if e.dxftype() == 'INSERT' else []):
                    k, v = mo(a)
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
            loai = {}
            for i, ds in enumerate((mine, bia, thieu)):
                for x in ds:
                    loai.setdefault(x[0][1], [0, 0, 0])[i] += 1
            r['loai'] = loai
            r.update(khop=khop, bia=len(bia), thieu=len(thieu), viDuBia=repr(bia[:2])[:600], viDuThieu=repr(thieu[:2])[:600])
    except Exception as ex:
        r['loi'] = repr(ex)[:300]
    out.append(r)
print(json.dumps(out, ensure_ascii=False))

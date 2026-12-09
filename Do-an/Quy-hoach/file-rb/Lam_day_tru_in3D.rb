# encoding: UTF-8
# Lam day 20 tru mat tien (khoi cong 7 can + khoi 3 can) de in 3D 1/1000.
# Chi THEM khoi do vao mot nhom rieng, khong sua, khong xoa hinh cu. Hoan tac: Ctrl+Z hoac an/xoa nhom do.
module PhucTruIn3D
  NAME = 'In3D_tru_lam_day'
  # [4 goc day (met), z chan, z dinh, mot dinh cua tru cu de kiem tra]
  DATA = [
    [[[3453.643, 1514.486], [3454.105, 1513.059], [3454.874, 1513.308], [3454.413, 1514.735]], 4.102, 10.655, [3453.737, 1514.516, 4.102]],
    [[[3462.793, 1516.322], [3462.92, 1514.828], [3462.113, 1514.759], [3461.985, 1516.253]], 4.102, 10.655, [3462.693, 1516.313, 10.655]],
    [[[3462.688, 1516.316], [3462.815, 1514.822], [3463.621, 1514.89], [3463.494, 1516.385]], 4.102, 10.655, [3462.787, 1516.325, 4.102]],
    [[[3472.012, 1516.042], [3471.8, 1514.558], [3470.999, 1514.672], [3471.211, 1516.156]], 4.102, 10.655, [3471.913, 1516.056, 10.655]],
    [[[3471.91, 1516.06], [3471.695, 1514.576], [3472.495, 1514.46], [3472.71, 1515.944]], 4.102, 10.655, [3472.007, 1516.045, 4.102]],
    [[[3480.929, 1513.674], [3480.386, 1512.276], [3479.634, 1512.569], [3480.177, 1513.966]], 4.102, 10.655, [3480.836, 1513.709, 10.655]],
    [[[3480.834, 1513.714], [3480.291, 1512.317], [3481.041, 1512.025], [3481.584, 1513.423]], 4.102, 10.655, [3480.925, 1513.679, 4.102]],
    [[[3489.074, 1509.383], [3488.23, 1508.143], [3487.564, 1508.596], [3488.408, 1509.837]], 4.102, 10.655, [3488.992, 1509.439, 10.655]],
    [[[3488.989, 1509.445], [3488.146, 1508.204], [3488.814, 1507.75], [3489.657, 1508.99]], 4.102, 10.655, [3489.071, 1509.389, 4.102]],
    [[[3496.045, 1503.363], [3494.944, 1502.347], [3494.397, 1502.941], [3495.498, 1503.956]], 4.102, 10.655, [3495.977, 1503.436, 10.655]],
    [[[3495.983, 1503.442], [3494.883, 1502.425], [3495.298, 1501.976], [3496.397, 1502.993]], 4.102, 10.655, [3496.041, 1503.379, 4.102]],
    [[[3500.265, 1498.003], [3499.079, 1497.093], [3498.706, 1497.578], [3499.892, 1498.489]], 4.102, 10.655, [3500.214, 1498.069, 10.655]],
    [[[3464.576, 1483.944], [3465.79, 1484.814], [3465.498, 1485.221], [3464.285, 1484.35]], 4.102, 10.655, [3464.309, 1484.317, 10.655]],
    [[[3461.604, 1488.081], [3462.817, 1488.952], [3463.109, 1488.545], [3461.895, 1487.675]], 4.102, 10.655, [3461.647, 1488.022, 10.655]],
    [[[3467.496, 1479.894], [3468.708, 1480.766], [3468.416, 1481.172], [3467.204, 1480.3]], 4.102, 10.655, [3467.453, 1479.953, 4.102]],
    [[[3464.523, 1484.022], [3465.736, 1484.893], [3466.027, 1484.487], [3464.814, 1483.616]], 4.102, 10.655, [3464.565, 1483.963, 10.655]],
    [[[3470.416, 1475.835], [3471.629, 1476.707], [3471.338, 1477.113], [3470.124, 1476.241]], 4.102, 10.655, [3470.148, 1476.208, 10.655]],
    [[[3467.442, 1479.971], [3468.654, 1480.844], [3468.946, 1480.438], [3467.734, 1479.565]], 4.102, 10.655, [3467.71, 1479.599, 10.655]],
    [[[3448.893, 1512.862], [3449.35, 1511.448], [3449.977, 1511.651], [3449.52, 1513.065]], 4.102, 10.655, [3448.962, 1512.884, 10.655]],
    [[[3453.74, 1514.426], [3454.198, 1513.013], [3453.621, 1512.826], [3453.163, 1514.24]], 4.101, 10.655, [3453.164, 1514.24, 10.655]]
  ]

  def self.found_tips(model)
    tips = DATA.map { |d| Geom::Point3d.new(d[3][0].m, d[3][1].m, d[3][2].m) }
    lo = [0, 1, 2].map { |i| tips.map { |p| p.to_a[i] }.min - 1.m }
    hi = [0, 1, 2].map { |i| tips.map { |p| p.to_a[i] }.max + 1.m }
    hit = Array.new(tips.size, false)
    walk(model.entities, Geom::Transformation.new, tips, lo, hi, hit)
    hit.count(true)
  end

  def self.walk(ents, tr, tips, lo, hi, hit)
    ents.each do |e|
      if e.is_a?(Sketchup::Edge)
        e.vertices.each do |v|
          q = v.position.transform(tr)
          next if (0..2).any? { |i| q.to_a[i] < lo[i] || q.to_a[i] > hi[i] }
          tips.each_with_index { |p, i| hit[i] = true if !hit[i] && p.distance(q) < 0.05.m }
        end
      elsif e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        next if e.hidden? || e.name == NAME
        bb = e.bounds
        next if bb.empty?
        c = (0..7).map { |i| bb.corner(i).transform(tr).to_a }
        next if (0..2).any? { |i| c.map { |p| p[i] }.max < lo[i] || c.map { |p| p[i] }.min > hi[i] }
        walk(e.definition.entities, tr * e.transformation, tips, lo, hi, hit)
      end
    end
  end

  def self.box(ents, pts, z0, z1, mat)
    g = ents.add_group
    a = pts.map { |x, y| Geom::Point3d.new(x.m, y.m, z0.m) }
    b = pts.map { |x, y| Geom::Point3d.new(x.m, y.m, z1.m) }
    faces = [a, b] + (0..3).map { |i| j = (i + 1) % 4; [a[i], a[j], b[j], b[i]] }
    mid = Geom::Point3d.new(*(0..2).map { |k| (a + b).map { |p| p.to_a[k] }.sum / 8.0 })
    faces.each do |f|
      face = g.entities.add_face(f)
      out = f[0].to_a.each_with_index.map { |v, k| (f.map { |p| p.to_a[k] }.sum / f.size) - mid.to_a[k] }
      n = face.normal.to_a
      face.reverse! if (0..2).map { |k| n[k] * out[k] }.sum < 0
      face.material = mat
    end
  end

  def self.run
    model = Sketchup.active_model
    model.close_active while model.active_path
    if model.entities.grep(Sketchup::Group).any? { |g| g.name == NAME }
      UI.messagebox("Đã có nhóm #{NAME} rồi, không thêm lần nữa.")
      return
    end
    n = found_tips(model)
    if n < 16
      UI.messagebox("Chỉ tìm thấy #{n}/20 trụ đúng vị trí nên KHÔNG thêm gì.\nCó thể cụm nhà đã bị dời hoặc đang bị ẩn. Bạn gửi lại file cho Claude.")
      return
    end
    model.start_operation('Làm dày trụ in 3D', true)
    mat = model.materials['In3D_do'] || model.materials.add('In3D_do')
    mat.color = Sketchup::Color.new(230, 40, 40)
    root = model.entities.add_group
    root.name = NAME
    DATA.each { |pts, z0, z1, _| box(root.entities, pts, z0, z1, mat) }
    model.commit_operation
    UI.messagebox("Xong: thêm #{DATA.size} khối đỏ vào nhóm #{NAME} (tìm thấy #{n}/20 trụ).\nKiểm tra bằng mắt, rồi xuất DAE như lần trước và gửi lại.")
  end
end
PhucTruIn3D.run

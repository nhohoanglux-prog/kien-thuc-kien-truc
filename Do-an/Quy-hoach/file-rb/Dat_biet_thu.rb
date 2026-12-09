# encoding: UTF-8
# Dat can biet thu mau vao tat ca lo con lai (80 lo). Khong xoa gi. Ctrl+Z de bo.
module PhucDatBietThu
  M = 39.37007874015748
  MAU = [3813.79, 1284.06] # vi tri can mau trong file DAE (m)

  # moi lo: goc xoay (radian), tam x, tam y (m)
  LO = [
    [-1.5707963, 3810.915, 1070.411],
    [-1.5707963, 3825.917, 1070.411],
    [1.9383749, 3806.226, 1111.650],
    [-1.1466962, 3800.203, 1144.937],
    [2.0315317, 3820.810, 1118.048],
    [2.1334848, 3834.774, 1125.881],
    [-1.6382655, 3719.366, 1132.301],
    [-1.7677459, 3703.312, 1134.440],
    [-1.8920402, 3687.851, 1138.544],
    [-2.0118681, 3672.964, 1144.518],
    [-2.1254795, 3659.036, 1152.095],
    [-2.2352297, 3646.006, 1161.198],
    [-2.3421853, 3634.016, 1171.675],
    [-2.4476963, 3623.193, 1183.373],
    [1.8104151, 3721.448, 1243.583],
    [1.7567916, 3706.270, 1240.270],
    [1.6762377, 3690.642, 1237.941],
    [-1.4346917, 3689.269, 1271.172],
    [-1.3736703, 3704.690, 1273.761],
    [-1.3094790, 3719.890, 1277.303],
    [-1.2413981, 3734.783, 1281.828],
    [-1.1688798, 3749.281, 1287.372],
    [-1.0902264, 3763.487, 1294.074],
    [-1.0063167, 3777.060, 1301.882],
    [-0.9159552, 3790.050, 1310.946],
    [1.4828893, 3720.407, 1172.269],
    [1.4852760, 3705.234, 1173.542],
    [-1.6158939, 3720.552, 1205.656],
    [-1.6674611, 3705.520, 1206.698],
    [-1.3865597, 3752.417, 1208.260],
    [-1.1115346, 3768.673, 1213.868],
    [-0.9611563, 3782.578, 1222.243],
    [-0.8905642, 3794.949, 1231.648],
    [-0.8522868, 3806.703, 1241.547],
    [-0.8217904, 3817.980, 1251.729],
    [-0.7993933, 3829.043, 1262.263],
    [-0.7856715, 3839.796, 1272.881],
    [-0.7735509, 3850.438, 1283.635],
    [-0.7560187, 3860.879, 1294.507],
    [-0.7317327, 3871.218, 1305.727],
    [-0.6986408, 3881.338, 1317.359],
    [1.7406733, 3752.623, 1174.634],
    [1.8757847, 3768.323, 1178.137],
    [2.0385114, 3783.684, 1184.448],
    [2.1549537, 3797.627, 1192.608],
    [2.2282704, 3810.393, 1201.799],
    [2.2725208, 3822.394, 1211.515],
    [2.3069535, 3833.931, 1221.629],
    [2.3313180, 3845.094, 1232.010],
    [2.3453725, 3855.982, 1242.533],
    [2.3512924, 3866.711, 1253.098],
    [2.3682720, 3877.413, 1263.849],
    [2.4012701, 3887.951, 1274.981],
    [2.4268138, 3898.077, 1286.391],
    [1.9564687, 3757.642, 1255.295],
    [2.0087027, 3771.875, 1261.490],
    [2.0760554, 3785.842, 1268.592],
    [2.1595308, 3799.373, 1276.808],
    [2.2595141, 3812.228, 1286.327],
    [-1.4753354, 3754.292, 1132.753],
    [-1.3662779, 3770.017, 1135.128],
    [-1.2566892, 3785.381, 1139.204],
    [-1.0363001, 3814.301, 1152.263],
    [-0.9254229, 3827.501, 1161.098],
    [-0.8143047, 3839.636, 1171.341],
    [-0.7236678, 3850.618, 1182.752],
    [-0.6639631, 3860.441, 1194.614],
    [-0.6277737, 3869.683, 1206.916],
    [2.2298841, 3847.838, 1135.048],
    [2.3130948, 3859.926, 1145.265],
    [2.3838266, 3871.105, 1156.294],
    [2.4433000, 3881.471, 1167.942],
    [2.4928008, 3891.124, 1180.059],
    [-1.7203121, 3672.068, 1272.930],
    [-0.0399122, 3645.756, 1251.986],
    [1.7993818, 3674.971, 1235.893],
    [2.4268138, 3907.909, 1297.721],
    [2.4928008, 3900.034, 1192.142],
    [-1.0079634, 3652.912, 1269.675],
    [1.1611068, 3657.379, 1236.008]
  ].freeze

  def self.center(e)
    c = e.bounds.center
    [c.x.to_f / M, c.y.to_f / M]
  end

  def self.nearest(c)
    LO.each_index.min_by { |i| Math.hypot(LO[i][1] - c[0], LO[i][2] - c[1]) }
  end

  def self.house?(e)
    return false unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
    b = e.bounds
    h = (b.max.z - b.min.z).to_f / M
    w = (b.max.x - b.min.x).to_f / M
    d = (b.max.y - b.min.y).to_f / M
    return false unless h > 3 && h < 15 && w < 22 && d < 22
    c = center(e)
    l = LO[nearest(c)]
    Math.hypot(l[1] - c[0], l[2] - c[1]) < 6
  end

  def self.sample(model)
    sel = model.selection.to_a
    return sel[0] if sel.size == 1 && house?(sel[0])
    list = model.entities.to_a.select { |e| !e.hidden? && house?(e) }
    list.min_by { |e| c = center(e); Math.hypot(c[0] - MAU[0], c[1] - MAU[1]) }
  end

  def self.move(from, to)
    p0 = Geom::Point3d.new(from[1] * M, from[2] * M, 0)
    turn = Geom::Transformation.rotation(p0, Geom::Vector3d.new(0, 0, 1), to[0] - from[0])
    shift = Geom::Transformation.translation(Geom::Vector3d.new((to[1] - from[1]) * M, (to[2] - from[2]) * M, 0))
    shift * turn
  end

  def self.run
    model = Sketchup.active_model
    if model.active_path
      UI.messagebox('Bạn đang mở bên trong một nhóm. Bấm Esc cho ra ngoài rồi chạy lại.')
      return
    end
    if model.entities.to_a.any? { |e| e.get_attribute('PhucDatBietThu', 'ok') && !e.hidden? }
      UI.messagebox('Đã đặt biệt thự rồi. Muốn làm lại thì Ctrl+Z hoặc ẩn nhóm "BT - nha mau" trước.')
      return
    end
    s = sample(model)
    unless s
      UI.messagebox('Không thấy căn biệt thự mẫu. Bấm chọn căn mẫu (cả nhóm) rồi chạy lại file.')
      return
    end
    from = LO[nearest(center(s))]
    model.start_operation('Đặt biệt thự vào các lô', true)
    begin
      s = s.to_component if s.is_a?(Sketchup::Group)
      defn = s.definition
      g = model.entities.add_group
      count = 0
      LO.each do |to|
        next if to == from
        i = g.entities.add_instance(defn, move(from, to) * s.transformation)
        i.material = s.material if s.material
        count += 1
      end
      g.name = 'BT - nha mau'
      g.layer = s.layer
      g.set_attribute('PhucDatBietThu', 'ok', true)
      model.commit_operation
      UI.messagebox("Đã đặt thêm #{count} căn. Các căn dùng chung một component: sửa một căn là đổi hết.")
    rescue StandardError => e
      model.abort_operation
      UI.messagebox("Lỗi, chưa đổi gì: #{e.message}")
    end
  end
end
PhucDatBietThu.run

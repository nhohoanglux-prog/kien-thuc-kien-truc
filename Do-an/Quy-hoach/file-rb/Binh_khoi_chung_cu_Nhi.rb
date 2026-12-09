# encoding: UTF-8
# Dựng BÌNH KHỐI SOLID chung cư phương án NHI (bản xem cao thấp, chưa phải file in).
# Cách dùng: chọn trước, rồi thả file này vào tool "Chạy file .rb" (hộp nhập tầng hiện ngay); hoặc chọn một nhóm đơn nguyên (hoặc ellipse) CÙNG số tầng -> Extensions/Plugins > "Phúc: Bình khối chung cư"
#   -> nhập số tầng ở, nhãn khối -> bấm OK. Lặp lại cho từng nhóm. Muốn đổi tầng: Ctrl+Z rồi chạy lại.
# Mỗi khối gồm: thân đặc; gờ nhô 500 mm dày 500 mm tại từng sàn; lan can mái 1,2 m dày 0,45 m;
# khối kỹ thuật cam (3,5 m) + sàn mái nhô 500 mm ở giữa. Cao: tầng trệt 4 m, tầng ở 3,3 m. [Phúc: 3,3 m; còn lại Claude chọn]
# Nhận hình: (0) nét rời chọn bằng khung chọn: vòng cong = ellipse, cụm nét chạm nhau = đơn nguyên (bao lồi); (1) Group/Component có tên chứa "sega" = đơn nguyên, dùng hình bao nhúng sẵn (đo từ DWG của Nhi);
#   (2) Face, hoặc vòng Edge khép kín, hoặc Group/Component chứa Face/Curve khép kín (ellipse) = lấy chính vòng ngoài đó.
# Không xoá, không sửa gì của bạn: chỉ thêm các group mới "CCNhi ...". Ctrl+Z một lần là bỏ cả lượt chạy.
# Chưa chạy thử trên SketchUp thật; phần hình học đã thử bằng Ruby ngoài SketchUp. Khối chồng lên nhau, CHƯA gộp thành lưới kín để in.
module PhucBinhKhoiCC
  M = 39.37007874015748   # inch / mét
  H0 = 4.0; HF = 3.3      # tầng trệt, tầng ở (m)
  GO_NHO = 0.5; GO_DAY = 0.5       # gờ: nhô, dày (m)
  LAN_CAN_CAO = 1.2; LAN_CAN_DAY = 0.45
  KT_CAO = 3.5; KT_NHO = 0.5; KT_SAN = 0.35
  KT_DON_NGUYEN = [8.0, 9.0]        # hộp kỹ thuật rộng x sâu (m), theo trục đơn nguyên
  # Hình bao đơn nguyên 'sega' (mét, toạ độ cục bộ của block trong DWG), đo từ Cơ_cấu_link_revit_new.dwg
  SEGA = [
    [-5.93, 18.22],
    [-5.04, 29.28],
    [14.08, 26.04],
    [13.22, 18.82],
    [11.39, 18.61],
    [11.03, 17.01],
    [11.86, 15.51],
    [13.73, 15.87],
    [16.96, 9.36],
    [0.00, 0.00],
    [-4.53, 10.11],
    [-2.84, 11.37],
    [-3.88, 17.49]
  ]
  SEGA_BBOX = [-5.93, 0.00, 16.96, 29.28]  # minx, miny, maxx, maxy (m)

  # ---------- hình học thuần (không cần SketchUp) ----------
  module Geo
    def self.area2(p) s = 0.0; p.each_with_index { |a, i| b = p[(i + 1) % p.size]; s += a[0] * b[1] - b[0] * a[1] }; s / 2.0 end
    def self.clean(p, tol = 0.02)
      q = []
      p.each { |a| q << a if q.empty? || Math.hypot(a[0] - q[-1][0], a[1] - q[-1][1]) > tol }
      q.pop while q.size > 1 && Math.hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) <= tol
      q
    end
    # dịch cạnh ra ngoài d (d<0: vào trong), nối góc kiểu mitre, giới hạn 3 lần d
    def self.offset(p, d)
      p = clean(p); n = p.size; return p if n < 3
      sg = area2(p) > 0 ? 1.0 : -1.0
      out = []
      n.times do |i|
        a = p[(i - 1) % n]; b = p[i]; c = p[(i + 1) % n]
        e1 = [b[0] - a[0], b[1] - a[1]]; l1 = Math.hypot(*e1); e2 = [c[0] - b[0], c[1] - b[1]]; l2 = Math.hypot(*e2)
        n1 = [sg * e1[1] / l1, -sg * e1[0] / l1]; n2 = [sg * e2[1] / l2, -sg * e2[0] / l2]
        k = 1.0 + n1[0] * n2[0] + n1[1] * n2[1]; k = 0.3 if k < 0.3
        out << [b[0] + (n1[0] + n2[0]) / k * d, b[1] + (n1[1] + n2[1]) / k * d]
      end
      out
    end
    def self.centroid(p)
      a = area2(p); cx = 0.0; cy = 0.0
      p.each_with_index { |s, i| t = p[(i + 1) % p.size]; f = s[0] * t[1] - t[0] * s[1]; cx += (s[0] + t[0]) * f; cy += (s[1] + t[1]) * f }
      [cx / (6 * a), cy / (6 * a)]
    end
    def self.scale_about(p, c, s) p.map { |x, y| [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s] } end
    # hộp w x d quay theo góc ang quanh tâm c
    def self.box(c, w, d, ang)
      ca = Math.cos(ang); sa = Math.sin(ang)
      [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map { |x, y| [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca] }
    end
    def self.hull(pts)
      p = pts.sort.uniq; return p if p.size < 3
      cr = ->(o, a, b) { (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]) }
      lo = []; p.each { |q| lo.pop while lo.size >= 2 && cr.call(lo[-2], lo[-1], q) <= 0; lo << q }
      up = []; p.reverse_each { |q| up.pop while up.size >= 2 && cr.call(up[-2], up[-1], q) <= 0; up << q }
      lo[0...-1] + up[0...-1]
    end
    def self.inside?(pt, poly)
      ins = false; j = poly.size - 1
      poly.each_with_index { |a, i| b = poly[j]; ins = !ins if ((a[1] > pt[1]) != (b[1] > pt[1])) && (pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]); j = i }
      ins
    end
  end

  # ---------- phần SketchUp ----------
  # trả về danh sách {label:, loop: [[x,y] mét trong ngữ cảnh đang sửa], kind: :sega/:ellipse/:khac, ang: rad}
  def self.footprints(sel, model)
    res = []
    sel.each do |e|
      if e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
        defn = e.respond_to?(:definition) ? e.definition : e.entities.parent
        tr = e.transformation
        if defn.name.to_s =~ /sega/i
          b = defn.bounds; sx = (b.max.x - b.min.x) / (SEGA_BBOX[2] - SEGA_BBOX[0]); sy = (b.max.y - b.min.y) / (SEGA_BBOX[3] - SEGA_BBOX[1])
          pts = SEGA.map { |x, y| tr * Geom::Point3d.new(b.min.x + (x - SEGA_BBOX[0]) * sx, b.min.y + (y - SEGA_BBOX[1]) * sy, 0) }
          xa = tr.xaxis
          res << { loop: pts.map { |p| [p.x / M, p.y / M] }, kind: :sega, ang: Math.atan2(xa.y, xa.x) }
        else
          lp = vong_lon_nhat(defn.entities, tr)
          if lp
            res << { loop: lp, kind: :ellipse, ang: 0.0 }
          else # không có mặt/vòng cong: lấy khung bao chữ nhật (suy luận, để vẫn thấy khối)
            b = defn.bounds; bb = [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.max.x, b.max.y], [b.min.x, b.max.y]]
            pts = bb.map { |x, y| tr * Geom::Point3d.new(x, y, 0) }
            res << { loop: pts.map { |q| [q.x / M, q.y / M] }, kind: :khac, ang: 0.0, khung: true }
          end
        end
      elsif e.is_a?(Sketchup::Face)
        res << { loop: e.outer_loop.vertices.map { |v| [v.position.x / M, v.position.y / M] }, kind: :khac, ang: 0.0 }
      end
    end
    res.concat(net_roi(sel))
    res
  end

  # Nét rời (như mô hình CAD: chỉ có đường, không có mặt/group): vòng cong khép kín = ellipse (đường đôi: giữ vòng
  # có diện tích gần 753 m2 đo từ DWG); nét còn lại gom theo nét chạm nhau, mỗi cụm = một đơn nguyên, lấy bao lồi
  # (mất chỗ lõm, chấp nhận cho bình khối). Cụm diện tích ngoài 60..2500 m2 bị bỏ.
  def self.net_roi(sel)
    edges = sel.grep(Sketchup::Edge)
    out = []; curves = []; loose = []
    edges.each do |e|
      if e.curve && e.curve.vertices.size > 8
        curves << e.curve unless curves.include?(e.curve)
      else
        loose << e
      end
    end
    cl = curves.map { |c| lp = c.vertices.map { |v| [v.position.x / M, v.position.y / M] }; [lp, Geo.area2(lp).abs, Geo.centroid(lp)] }
    nhom = []
    cl.each do |c|
      g = nhom.find { |x| Math.hypot(x[0][2][0] - c[2][0], x[0][2][1] - c[2][1]) < 3.0 }
      g ? g << c : nhom << [c]
    end
    nhom.each do |g|
      c = g.min_by { |x| (x[1] - 753.0).abs }
      out << { loop: c[0], kind: :ellipse, ang: 0.0 } if c[1] > 60
    end
    seen = {}
    loose.each do |e0|
      next if seen[e0]
      comp = []; q = [e0]; seen[e0] = true
      until q.empty?
        e = q.shift; comp << e
        loose.each { |f| next if seen[f]; (seen[f] = true; q << f) if (e.vertices & f.vertices).any? }
      end
      pts = comp.flat_map { |x| x.vertices.map { |v| [(v.position.x / M).round(3), (v.position.y / M).round(3)] } }.uniq
      next if pts.size < 4
      h = Geo.hull(pts)
      a = Geo.area2(h).abs
      next if a < 60 || a > 2500
      i = (0...h.size).max_by { |k| n2 = h[(k + 1) % h.size]; Math.hypot(n2[0] - h[k][0], n2[1] - h[k][1]) }
      n2 = h[(i + 1) % h.size]
      out << { loop: h, kind: :sega, ang: Math.atan2(n2[1] - h[i][1], n2[0] - h[i][0]), hull: true }
    end
    out
  end

  def self.vong_lon_nhat(ents, tr)
    best = nil; ba = 0
    ents.grep(Sketchup::Face).each do |f|
      lp = f.outer_loop.vertices.map { |v| p = tr * v.position; [p.x / M, p.y / M] }
      a = Geo.area2(lp).abs; (best = lp; ba = a) if a > ba
    end
    ents.each do |x|
      next unless x.is_a?(Sketchup::Edge) && x.curve
      c = x.curve
      next unless c.vertices.size > 8
      lp = c.vertices.map { |v| p = tr * v.position; [p.x / M, p.y / M] }
      a = Geo.area2(lp).abs; (best = lp; ba = a) if a > ba
    end
    best
  end

  def self.add_poly(ents, loop2, z)
    pts = loop2.map { |x, y| Geom::Point3d.new(x * M, y * M, z * M) }
    f = ents.add_face(pts)
    f
  end

  def self.prism(ents, loop2, z0, z1)
    f = add_poly(ents, loop2, z0)
    return nil unless f
    f.reverse! if f.normal.z < 0
    f.pushpull((z1 - z0) * M)
    f
  end

  def self.vanh(ents, ngoai, trong, z0, z1)
    fo = add_poly(ents, ngoai, z0)
    return unless fo
    fi = add_poly(ents, trong, z0)
    fi.erase! if fi && fi.valid?
    fo = ents.grep(Sketchup::Face).find { |f| f.valid? && f.normal.z.abs > 0.9 && (f.bounds.min.z - z0 * M).abs < 0.01 && f.loops.size > 1 }
    return unless fo
    fo.reverse! if fo.normal.z < 0
    fo.pushpull((z1 - z0) * M)
  end

  def self.dung(model, info, nfloor, nhan, mats)
    lp = Geo.clean(info[:loop]); return if lp.size < 3
    top = H0 + nfloor * HF
    g = model.active_entities.add_group
    g.name = "CCNhi #{nhan} #{nfloor} tầng"
    g.set_attribute('PhucBinhKhoiCC', 'ok', true)
    e = g.entities
    # mỗi phần một group con để SketchUp không trộn mặt chồng nhau
    sub = lambda { |ten| x = e.add_group; x.name = ten; x.entities }
    prism(sub.call('thân'), lp, 0, top)
    eg = sub.call('gờ sàn')                                # mặt trên gờ = cao độ sàn
    (0..nfloor).each do |k|
      z = H0 + k * HF
      prism(eg, Geo.offset(lp, GO_NHO), z - GO_DAY, z)
    end
    vanh(sub.call('lan can mái'), lp, Geo.offset(lp, -LAN_CAN_DAY), top, top + LAN_CAN_CAO)
    c = Geo.centroid(lp)
    kt = if info[:kind] == :sega
           Geo.box(c, KT_DON_NGUYEN[0], KT_DON_NGUYEN[1], info[:ang])
         else
           Geo.scale_about(lp, c, 0.3)
         end
    if Geo.inside?(c, lp)
      tg = e.add_group; tg.name = 'khối kỹ thuật mái'
      prism(tg.entities, kt, top, top + KT_CAO)
      prism(tg.entities, Geo.offset(kt, KT_NHO), top + KT_CAO, top + KT_CAO + KT_SAN)
      tg.entities.grep(Sketchup::Face).each { |f| f.material = mats[:kt] }
    end
    g
  end

  def self.vat_lieu(model)
    m = model.materials['CCNhi thân'] || model.materials.add('CCNhi thân'); m.color = Sketchup::Color.new(246, 246, 246)
    k = model.materials['CCNhi kỹ thuật'] || model.materials.add('CCNhi kỹ thuật'); k.color = Sketchup::Color.new(243, 185, 122)
    { thang: m, kt: k }
  end

  def self.run
    model = Sketchup.active_model
    sel = model.selection.to_a
    kinds = sel.group_by { |e| e.class.to_s.sub('Sketchup::', '') }.map { |k, v| "#{k}: #{v.size}" }.join(', ')
    names = sel.map { |e| e.respond_to?(:definition) ? e.definition.name : (e.respond_to?(:name) ? e.name.to_s : '') }.reject(&:empty?).uniq.first(6).join(' | ')
    puts "Đã chọn #{sel.size} mục (#{kinds.empty? ? 'trống' : kinds}). Tên: #{names}"
    fps = footprints(sel, model)
    if fps.empty?
      # chưa chọn gì: thử tìm mọi component tên sega ở cấp ngoài cùng
      sega = model.active_entities.select { |e| (e.is_a?(Sketchup::ComponentInstance) || e.is_a?(Sketchup::Group)) && (e.respond_to?(:definition) ? e.definition.name : e.name).to_s =~ /sega/i }
      if sega.any? && UI.messagebox("Chưa chọn gì. Tìm thấy #{sega.size} đơn nguyên 'sega' ở cấp ngoài. Dựng cho TẤT CẢ?", MB_YESNO) == IDYES
        fps = footprints(sega, model)
      end
    end
    if fps.empty?
      msg = "Không nhận được hình nào.\nĐã chọn: #{sel.size} mục (#{kinds.empty? ? 'trống' : kinds}).\nTên: #{names}\nChọn đơn nguyên (group/component, tên có 'sega') hoặc ellipse rồi chạy lại. Chụp hộp này gửi Claude nếu vẫn không được."
      puts msg
      UI.messagebox(msg)
      return
    end
    puts "Nhận được #{fps.size} hình (#{fps.count { |f| f[:khung] }} lấy khung bao)."
    
    bo = model.selection.length - fps.size
    UI.messagebox("Có #{bo} mục không nhận được hình (không phải sega, face hay vòng khép kín); sẽ bỏ qua.") if bo > 0
    kq = UI.inputbox(['Số tầng ở (không tính tầng trệt 4 m)', 'Nhãn khối (vd A-R4)'], [14, 'A-R4'], "Dựng bình khối: #{fps.size} hình đã chọn")
    return unless kq
    nf = kq[0].to_i
    if nf < 1 || nf > 60
      UI.messagebox('Số tầng phải từ 1 đến 60.'); return
    end
    model.start_operation('Dựng bình khối chung cư Nhi', true)
    begin
      mats = vat_lieu(model)
      n = 0
      fps.each { |i| n += 1 if dung(model, i, nf, kq[1], mats) }
      model.commit_operation
      Sketchup.status_text = "Đã dựng #{n} khối #{nf} tầng ở, cao #{(H0 + nf * HF).round(1)} m"
      puts Sketchup.status_text
      UI.messagebox(Sketchup.status_text + '. Nhấn Zoom Extents nếu chưa thấy.')
    rescue StandardError => ex
      model.abort_operation
      UI.messagebox("Lỗi, chưa dựng gì: #{ex.message}")
    end
  end

  unless defined?(@menu_ok) || !defined?(UI)
    UI.menu('Extensions').add_item('Phúc: Bình khối chung cư') { PhucBinhKhoiCC.run } if defined?(Sketchup)
    @menu_ok = true
  end

  # Thả file vào tool "Chạy file .rb" là chạy luôn hộp nhập tầng (cần đang chọn đơn nguyên hoặc ellipse)
  run if defined?(Sketchup) && defined?(UI)
end

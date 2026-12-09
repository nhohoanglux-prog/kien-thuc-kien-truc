# encoding: UTF-8
# Dua nha biet thu vao giua lo 15x20 (sua trong dinh nghia component "lo_bt").
# Khong xoa gi. Ctrl+Z de quay lai. Chay lai lan nua thi khong doi them.
module PhucSuaLechBT
  M = 39.37007874015748

  def self.collect(ents, tr, out)
    ents.each do |e|
      if e.is_a?(Sketchup::Edge)
        e.vertices.each { |v| out << v.position.transform(tr) }
      elsif e.is_a?(Sketchup::ComponentInstance) || e.is_a?(Sketchup::Group)
        collect(e.definition.entities, tr * e.transformation, out)
      end
    end
    out
  end

  def self.mid(pts)
    xs = pts.map { |p| p.x.to_f }
    ys = pts.map { |p| p.y.to_f }
    [(xs.min + xs.max) / 2.0, (ys.min + ys.max) / 2.0]
  end

  def self.run
    model = Sketchup.active_model
    found = []
    model.definitions.each do |d|
      edges = d.entities.grep(Sketchup::Edge)
      kids = d.entities.to_a.select { |e| e.is_a?(Sketchup::ComponentInstance) || e.is_a?(Sketchup::Group) }
      next unless edges.size == 4 && !kids.empty?
      sides = edges.map { |e| e.start.position.distance(e.end.position).to_f / M }.sort
      next unless (sides[0] - 15).abs < 0.3 && (sides[3] - 20).abs < 0.3
      found << [d, edges, kids]
    end
    if found.empty?
      UI.messagebox("Không thấy component lô 15 x 20 m có nhà bên trong. Chưa đổi gì.\nBạn gửi mình ảnh Outliner khi chọn 1 biệt thự nhé.")
      return
    end
    msg = []
    model.start_operation('Sửa lệch biệt thự', true)
    begin
      found.each do |d, edges, kids|
        lot = mid(edges.flat_map { |e| e.vertices.map { |v| v.position } })
        pts = []
        kids.each { |k| collect(k.definition.entities, k.transformation, pts) }
        next if pts.empty?
        house = mid(pts)
        v = Geom::Vector3d.new(lot[0] - house[0], lot[1] - house[1], 0)
        len = v.length.to_f / M
        if len < 0.1
          msg << "#{d.name}: đã ở giữa lô, giữ nguyên."
          next
        end
        d.entities.transform_entities(Geom::Transformation.translation(v), kids)
        msg << "#{d.name}: dời nhà #{format('%.2f', len)} m, áp dụng cho #{d.instances.size} lô."
      end
      model.commit_operation
    rescue StandardError => e
      model.abort_operation
      UI.messagebox("Lỗi, chưa đổi gì: #{e.message}")
      return
    end
    UI.messagebox(msg.join("\n") + "\n\nSai ý thì bấm Ctrl+Z hoặc nút Hoàn tác.")
  end
end
PhucSuaLechBT.run

# Dựng bối cảnh địa hình (link với SketchUp)

Tool: **Bộ Tool SketchUp › Mô hình › Dựng bối cảnh địa hình** (v1.0.0, 14.12.2026). Mã ở kho BoToolSketchUp, `MaNguon/phuc_botool/tools/DungBoiCanh/`.
⚠ Đã thử trên SketchUp giả với dữ liệu thật, **chưa chạy trên SketchUp thật**.

## Phúc làm (khoảng 2 phút, không tốn token)
1. Mở Bộ Tool, bấm "Cập nhật ngay".
2. Mở tool, dán link Google Maps (link dài trên thanh địa chỉ) hoặc gõ `vĩ, kinh`; chọn rộng, dài (100–2000 m).
3. Đồng bằng, nội thành: tick "Khu đất bằng". Bấm **Tải và dựng**. Ctrl+Z một lần là gỡ.

Khu đất có file CAD cao độ: nhập CAD vào SketchUp, chọn đường đồng mức hoặc điểm, bấm **Từ đường đồng mức / điểm đang chọn**. Hoặc dùng file `x,y,z` (mét).

## Mức chính xác
| Lớp | Nguồn | Tin được tới đâu |
|---|---|---|
| Đường, nước, cỏ, chân nhà | OpenStreetMap | Theo người đóng góp, có nơi thiếu nhà |
| Chiều cao nhà | OSM `height`/số tầng | Thiếu thì ước 7 m, tên nhóm ghi "(cao ước)" |
| Địa hình từ bản đồ | SRTM 30 m (opentopodata.org) | Chỉ tương đối; đô thị bị gai do nóc nhà |
| Địa hình từ CAD | Số đo của bạn | Chính xác theo file |

Chưa làm: ảnh vệ tinh, mái nhà, cầu, công trình mốc, cây. Cần thì gọi thêm từng món.

## Đọc thêm (chỉ mở khi cần)
- [Bài học từ map UIA Yongding](bai-hoc-UIA.md)
- [Khảo sát công cụ có sẵn](nghien-cuu-cong-cu.md)
- Skill cho AI: `He-thong/skills/dung-boi-canh-dia-hinh/SKILL.md`

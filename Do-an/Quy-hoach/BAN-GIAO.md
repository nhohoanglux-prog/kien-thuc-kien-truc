# Bàn giao: bình khối chung cư đồ án quy hoạch của Nhi (cập nhật 10.12.2026)
Dành cho AI nào đọc tiếp (Claude, Gemini...). Tiếng Việt có dấu. Ghi nguồn, nói rõ chỗ suy luận. KHÔNG xoá file nào trên máy Phúc.

## Bối cảnh
- Phúc (Nho) giúp Nhi đồ án quy hoạch đơn vị ở, Đề 5, Long Sơn, Vũng Tàu, ranh 26,47 ha, 4 người/hộ. Cần chung cư >= 2.158 hộ.
- Đơn nguyên 4 hộ/tầng (32 cái), ellipse 8 hộ/tầng (5 cái). Trệt 4 m, tầng ở 3,3 m (Phúc nói; mái của Nho cho thấy có thể 3,5 m, chưa chốt).

## Luật bình khối (Phúc nói + đo từ .dae của Nho)
- Khối ngoài biên cao nhất, hạ dần mỗi bậc 3 tầng; ellipse giữa cao nhất, đối xứng. Tạo hình trước, rồi cân số hộ.
- Mặc định: tầng = max(5, 16 - 3*bậc), bậc rộng 50 m theo hướng ra ngoài; ellipse 24/21/18. Tổng 2.280 hộ.
- Chưa xác nhận: hướng "ra ngoài" (lô A theo mũi tên Phúc vẽ, lô B = +X), tên cung A1-B3 là do Claude tự gom.

## File (đều trong thư mục Do-an/Quy-hoach/)
- chung-cu.md: số liệu, luật, quy ước của Phúc.
- file-rb/Binh_khoi_Nhi_vi_tri_that.rb: chạy trong SketchUp (tool "Chạy file .rb"), dựng khối đúng toạ độ thật. CHƯA chạy trên SketchUp thật.
- artifact-keo-tang/index.html + README.md: trang kéo số tầng (đăng ở claude.ai/artifact/8ELhfhk63CygUgy1ZLEYjY; mở file index.html bằng trình duyệt cũng chạy).
- Mục In-3D/: đọc LOI-KHONG-DUOC-LAP-LAI.md trước mọi việc in 3D.

## Việc tiếp theo
1. Phúc chốt số tầng bằng trang kéo tầng, copy bảng số tầng.
2. Đưa số tầng vào file .rb (mảng/tham số), chạy thử trên SketchUp.
3. Khi chốt hết: làm một khối kín để in 3D (1/1000, đầu phun 0,4, theo bảng kiểm In-3D). Không nói "in được" khi chưa thử.

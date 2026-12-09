# Bài học sai lầm đã gặp

- Ảnh chụp màn hình qua Chrome bị mờ (giới hạn ~1463×654): dùng action `zoom` với `region` để lấy độ phân giải thật; rê chuột ra vùng trống trước khi chụp.
- Con trỏ chuột lọt vào ảnh: xóa bằng OpenCV inpaint, chỉ tại vị trí đã xác nhận bằng mắt (tự dò dễ nhận nhầm nét bản vẽ). Luôn lưu bản gốc trước.
- Chú thích ảnh chụp công trình không được có chữ "mặt…" (bị phân loại thành bản vẽ).
- Từ chối ảnh theo bản quyền khi Phúc đã cho phép dùng học tập nội bộ ghi nguồn là sai: dùng ảnh, ghi credit, nhắc lại khi trang được chia sẻ công khai.
- PowerShell trên máy Phúc chặn `.ps1`: dùng `npm.cmd`, `codex.cmd`, `gemini.cmd`, không đổi ExecutionPolicy.
- gh GraphQL bị chặn: dùng `gh api` REST; muốn push phải gọi add_repo (push) trước.
- Chỉ làm đủ tiêu chí cho 8 công trình, 16 công trình còn lại (nhóm ChatGPT, ngoài top) chỉ có mô tả ngắn: sai. Mọi công trình phải đủ mục như nhau (xem 5c trong skill case-study).
- Báo "chưa có ảnh" sau khi thử một nguồn: sai. Thử 2–3 nguồn khác loại rồi mới báo (Mường: VTC lỗi, nhưng Tuổi Trẻ News và MIA.vn có ảnh).
- Subagent tự đổi id ảnh (velaz→velazquez) làm ảnh biến mất mà không ai biết: luôn chạy chk.py đếm ảnh theo mục sau mỗi đợt.

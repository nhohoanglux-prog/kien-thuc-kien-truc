# Quy trình đánh giá, quét và cài plugin/MCP/skill (9 bước)

Mục tiêu: Phúc chỉ gửi link/tên; Claude tự làm, Phúc trả lời OK/không trong 1–2 dòng. An toàn đứng đầu.

1. Xác định bản gốc (trang tác giả/GitHub chính thức). Cảnh báo repo trùng tên, gói trùng tên ở PyPI/npm là dự án khác (vd Agent Reach: không dùng gói PyPI `agent-reach`).
2. Đọc mô tả: công dụng, yêu cầu, quyền, ngày cập nhật cuối (quá 6 tháng thì cảnh báo).
3. Tải mã nguồn vào thư mục trống riêng (vd `/tmp/scan/<tên>`), không chạy code trong đó.
4. Quét: `pip install --break-system-packages skillspector`, rồi `skillspector scan <thư mục> --no-llm -f markdown > file.md`. Quét cả repo và riêng phần lõi (SKILL.md, hook, src). Repo lớn có thể quá giờ: quét riêng phần lõi.
5. Đọc lại từng chỗ bị gắn cờ HIGH/CRITICAL (mở đúng dòng). Phân loại báo động giả (benchmarks, tests, tài liệu, danh sách chặn, kết nối nội bộ) và rủi ro thật. Điểm 100/100 khi quét `--no-llm` không đáng tin nếu chưa đọc lại.
6. Kết luận một trong ba: AN TOÀN / CẨN THẬN / KHÔNG CÀI, kèm lý do ngắn.
7. Cài bằng lệnh chính thức của tác giả. Không dùng trình cài trung gian bên thứ ba (vd claudepluginhub, smithery).
8. Ghi vào `cong-cu/cong-cu-da-duyet.md` và `cong-cu/ket-qua-quet-bao-mat.md`; đăng ký file mới ở `MUC-LUC.md`.
9. Hỏi Phúc tối đa 1–2 dòng: "Cài/dùng cái này: OK không?" kèm lý do tóm tắt.

Ghi chú môi trường:
- Phiên cloud của Claude bắt đầu trống: cài lại công cụ khi cần.
- Terminal trên Claude Desktop chỉ cho bấm, không cho Claude gõ: Phúc tự dán lệnh vào PowerShell, mỗi lần 1 khối có chú thích.
- Trên máy Phúc dùng `npm.cmd`, `gemini.cmd` (PowerShell chặn .ps1); không đổi ExecutionPolicy.

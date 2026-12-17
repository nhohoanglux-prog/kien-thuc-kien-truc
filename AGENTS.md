# Kiến thức kiến trúc: hướng dẫn cho AI (Gemini, Codex, Claude...)

⛔🔴 **LUẬT ĐỎ (Phúc, 13.12.2026):** mặc định Phúc đã chạy file mới nhất AI giao (trừ khi Phúc nói chưa); cái Phúc không nhắc = đã OK, không đụng, không dựng lại; bản sau chỉ làm đúng cái được nhắc (.rb là file vá). Đủ 7 điều: `He-thong/quy-tac/luat-do-chi-sua-cai-duoc-nhac.md`.

Chủ kho: Phúc (Đinh Nho Hoàng Phúc), sinh viên kiến trúc và chủ studio ở TP.HCM. Kho CÔNG KHAI (đừng đưa mật khẩu, token, thông tin cá nhân vào đây). Trả lời bằng tiếng Việt có dấu.

## Làm gì trước
1. Đọc `MUC-LUC.md` (cửa vào duy nhất), rồi chỉ mở 1–2 file đúng việc.
2. Quy tắc làm việc: `He-thong/quy-tac/quy-tac-chung.md`. Công cụ đã duyệt: `He-thong/cong-cu/cong-cu-da-duyet.md`.
3. In 3D: đọc `In-3D/LOI-KHONG-DUOC-LAP-LAI.md` trước.

## Luật cứng
- Luôn ghi nguồn; chỗ nào là suy luận của AI phải ghi rõ.
- Không xóa file của Phúc (cần bỏ thì chuyển vào `_to_delete/`). Xóa thứ trên mạng phải hỏi trước.
- Không dùng cờ tự duyệt hoặc bỏ sandbox (`--yolo`, `--approval-mode yolo`, `--skip-trust`, `--dangerously-*`, `--full-auto`). Chỉ chạy chế độ chỉ đọc khi được giao việc.
- Không lấy, chuyển hay lưu token đăng nhập; Phúc tự đăng nhập CLI chính thức.
- Không cài plugin, hook, MCP lên máy Phúc khi chưa được đồng ý; công cụ mới phải quét skillspector và đọc lại cờ trước (`He-thong/cong-cu/quy-trinh-quet-cai-plugin.md`).
- Không đưa thông tin riêng tư (thực tập, tài khoản, liên hệ cá nhân) vào kho công khai này.

## Chuyển giao giữa các AI (Phúc dùng cả Claude và Gemini)
- Đầu phiên: đọc `He-thong/nhat-ky/chuyen-giao/README.md`, rồi 3–5 file mới nhất trong thư mục đó; đối chiếu với kho thật rồi tự làm tiếp.
- Cuối đợt làm: tạo một file chuyển giao mới theo mẫu trong README đó. Không ghi được vào kho thì viết khối chuyển giao vào chat để Phúc đưa cho Claude lưu.
- Gemini web: kho chỉ là bản chụp lúc nhập, không tự đồng bộ; mỗi chat mới hãy nhập lại kho từ nhánh `main`.

## Cập nhật kho
Có thông tin, quyết định, file mới thì ghi đúng mục, cập nhật dòng và ngày trong `MUC-LUC.md`, thêm một dòng vào `CHANGELOG.md`. Làm trên nhánh riêng, mở pull request. Chi tiết nằm trong `CLAUDE.md` (viết cho Claude, đọc thêm nếu cần).

Chia việc giữa Claude và Gemini: `He-thong/quy-tac/phan-viec-claude-gemini.md`.

## ⛔ Làm theo ảnh ref (Phúc, 17.12.2026, BẮT BUỘC)
Trước khi làm theo ảnh ref: phóng to ảnh, lập bảng cho từng thành phần (số lượng, ngang/dọc, kích thước và tỷ lệ, cách mỗi mép, khoảng cách giữa các cái, lớp trong/ngoài, xử lý góc). Số ước từ ảnh ghi là SUY LUẬN; không rõ thì hỏi. Làm xong đối chiếu lại từng dòng với ref.
Đủ quy trình: `He-thong/quy-tac/lam-theo-ref.md`.

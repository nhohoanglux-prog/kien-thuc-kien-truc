# Chuyển giao giữa các AI (Claude, Gemini, ...)

Mục đích: Phúc đổi qua lại giữa Claude và Gemini; AI nào vào sau đọc phần này là biết AI trước làm gì và làm tiếp được.

## Cách làm
1. **Đầu phiên:** liệt kê thư mục này, đọc 3–5 file mới nhất (tên file có ngày giờ), rồi đọc `MUC-LUC.md`. Đối chiếu với kho thật (git log, file đã nêu) trước khi tin: ghi chuyển giao có thể sai hoặc cũ.
2. **Cuối mỗi đợt làm:** tạo MỘT file mới `YYYY-MM-DD-HHMM-<claude|gemini>.md` (không sửa file của AI khác, để khỏi xung đột). Giữ dưới ~1 KB.
3. Nếu không ghi được vào kho (ví dụ Gemini web chỉ đọc): viết khối chuyển giao đúng mẫu dưới đây vào chat để Phúc đưa cho Claude, Claude sẽ lưu vào đây.

## Mẫu một file
```
AI: gemini | Thời gian: 2026-12-10 14:30 | Phiên bản kho đã đọc: <commit hoặc ngày>
Việc đã làm: <1–3 dòng, kèm đường dẫn file>
File đã sửa/thêm: <danh sách>
Việc dở / bước tiếp: <rõ ràng, làm được ngay>
Điều chưa chắc hoặc chưa kiểm: <nêu thẳng>
```
Quy tắc: đánh dấu rõ [Phúc]/[File]/[AI] cho điều gì do ai nói; không ghi mật khẩu, token, thông tin cá nhân.

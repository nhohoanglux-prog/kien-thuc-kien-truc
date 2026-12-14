# Chia việc Claude và Gemini (14.12.2026)

**Mặc định: chỉ dùng Claude** (tiện nhất). Claude dùng Sonnet, mức Medium.
**Thêm Gemini khi:** cần quét rất rộng (vài chục mục), hoặc Claude sắp hết hạn mức. Người dùng tự dán prompt và kết quả; không dán nội dung kho riêng tư.

## Claude tự đánh giá trong lúc làm, không cần hỏi
Chuyển về chỉ Claude, nói 1 dòng lý do, khi gặp một trong các dấu hiệu (ngưỡng do Claude đề xuất):
- Kết quả Gemini thiếu link gốc, hoặc quá 1/3 số mục đã kiểm bị sai.
- Phải viết lại prompt quá 1 lần mà vẫn chưa dùng được.
- Công kiểm và sửa bằng hoặc hơn công tự làm.

Không có dấu hiệu nào thì tiếp tục dùng Gemini.

## Prompt mẫu
```text
Tìm [việc cần tìm]. Điều kiện: [2–3 điều kiện bắt buộc].
Trả về MỘT bảng, tối đa 10 dòng: Tên | Hạn | Điều kiện dự | Link gốc | Đã xác minh (có/chưa).
Không mở bài, không giải thích. Không có link gốc thì ghi "chưa xác minh", không đoán.
```

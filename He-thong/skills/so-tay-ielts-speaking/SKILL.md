---
name: "so-tay-ielts-speaking"
description: "Dùng khi Phúc muốn xem, sửa, thêm nội dung hoặc cập nhật trang web Sổ tay IELTS Speaking (lớp anh Hiếu) trên GitHub."
---

# Sổ tay IELTS Speaking của Nho

Nguồn sự thật duy nhất là kho GitHub **nhohoanglux-prog/ielts-speaking**.
Link trang: https://nhohoanglux-prog.github.io/ielts-speaking/

## Bắt đầu mỗi lần
1. Gắn kho vào phiên (quyền push), clone, rồi đọc **CLAUDE.md** trước tiên. File đó ghi cấu trúc trang, quy ước nội dung và quy trình phát hành.
2. Đọc **CHANGELOG.md** để biết đang ở phiên bản nào và còn việc gì chưa làm.
3. Tài liệu buổi học (record, Lexi, đề) nằm trong Project "MỤC TIÊU HỌC IELTS 8.0 CỦA NHO".
4. Nếu không truy cập được kho, nhờ Phúc dán nội dung CLAUDE.md và CHANGELOG.md.

## Cách làm việc với Phúc
- Luôn trả lời bằng tiếng Việt có dấu. Làm việc nội bộ (code, lệnh, commit, ghi chú) bằng tiếng Anh cho đỡ tốn token; trả lời ngắn nhưng không giảm chất lượng.
- Mỗi thay đổi phải lưu đủ: GitHub (index.html, CHANGELOG.md, CLAUDE.md), bộ nhớ Project và skill này.
- Chỉ dùng ý thật của Phúc; ý tự thêm đánh dấu (*).
- Sửa xong: tăng phiên bản ở nhãn v... trong index.html, ghi CHANGELOG.md (Mới / Sửa / Bỏ), commit và push lên main. Trang tự cập nhật sau khoảng 1 phút.
- Cuối mỗi việc, cập nhật CLAUDE.md nếu cấu trúc đổi, và báo Phúc phiên bản mới cùng những gì thay đổi.
- Khi Phúc dán prompt "Copy gửi Claude chữa" từ trang: CHỈ trả một khối ```json (không nhận xét bên ngoài), chấm và gợi ý vừa sức band 5-7. Có file ghi âm .webm thì chép lại bằng faster-whisper trước (ffmpeg sang wav 16k, đọc bằng soundfile), chữa theo lời thật chứ không theo chữ Chrome.
- Từ v1.12: khi bấm dừng mic, đoạn chưa chốt được giữ lại (`lastPart`/`flushPart`).
- Từ v1.4: trang ghi âm giọng thật (MediaRecorder) song song với nhận diện chữ, có nghe lại và tải file. Chữ do Chrome nhận diện hay sai; Claude không nghe được âm thanh, chỉ so được chữ.
- Từ v1.5: Lexi gợi ý của câu đã chữa (và lexi_dung) tự tick "đã luyện" trong mục Từ vựng và Anki để xuất sang Anki (tag DaLuyen).
- Nếu Phúc thấy nhãn phiên bản cũ, nhắc tải lại mạnh (Ctrl+Shift+R). Kho đã đổi tên thành IELTS-Speaking.
- Mỗi kỹ năng IELTS (nghe, nói, đọc, viết) chỉ có MỘT bộ nhớ. Speaking gồm: kho IELTS-Speaking (index.html và suon-va-bai-mau.html, nơi chứa sườn và bài mẫu), file quy-tac-cham-speaking.md (mục PROJECT STRUCTURE, có bản sao giống hệt ở Project doc claude/), skill này, và bộ nhớ areas/ielts-study.md. Không tạo thêm artifact hay doc mới cho Speaking.
- Từ v1.19 (lớp 01/12/2026), luôn áp dụng cho mọi đề: không lặp lại câu hỏi; mỗi câu Part 1 có ít nhất một cụm "sáng" nói trọn cụm; không dùng lại cụm đã dùng; useful/helpful/productive; bí ý thì callback script; I got injured; nhớ 'll; Part 2 khoảng 2 phút.
- Từ v1.19 (lớp 01/12/2026), luôn áp dụng cho mọi đề, mọi bài mẫu: không lặp lại câu hỏi, mở đầu bằng cách diễn đạt lại; mỗi câu Part 1 có ít nhất một cụm "sáng", nói trọn cụm (recharge my batteries); không dùng lại cụm đã dùng ở câu trước; kill some time khác make the most of my downtime; useful cho đồ vật, helpful cho người, nói về mình thì dùng productive; bí ý thì callback câu chuyện trong script của Phúc; I got injured / I got an injury; nhớ 'll khi nói về tương lai; Part 2 khoảng 2 phút. Quy tắc đầy đủ nằm trong FIXED_RULES và quy-tac-cham-speaking.md.
- Sườn và bài mẫu (Part 1, Part 2) nằm ở artifact "Speaking: Sườn và bài mẫu" (https://claude.ai/artifact/H8kx6PK1hvmKzYTLqob8J4); mỗi bài Part 2 có thêm bản "Cách nói khác".
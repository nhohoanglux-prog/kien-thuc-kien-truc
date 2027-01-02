---
name: chon-dung-skill
description: Dùng ở đầu mỗi việc (trừ hỏi đáp ngắn) để chọn đúng skill đã tải, và ở cuối để kiểm trước khi báo xong.
---
# Việc nào dùng skill nào

## 3 bước, áp cho mọi việc
1. **Chọn:** tìm việc trong bảng dưới, mở đúng 1–2 file. Trong cả kho skill, repo, plugin, connector đã tải chỉ lấy 2–3 thứ tốt nhất cho việc đó (được kết hợp), không nạp cả đống (02.01.2027). Việc nhỏ, rõ thì làm luôn, không nạp skill.
2. **Nói:** một câu "Dùng skill X để làm Y".
3. **Kiểm trước khi báo xong:** vừa chạy phép kiểm và đọc kết quả rồi mới nói "xong". Chưa kiểm được (ví dụ chưa thử trên SketchUp/Photoshop thật) thì nói rõ. Cách làm: `chon-dung-skill/nguon/superpowers/verification-before-completion/SKILL.md`.

Đầu mọi việc vẫn đọc luật đỏ. Luật của Phúc luôn đứng trên mọi skill. Đây là bản công khai: chỉ liệt kê skill có trong kho này.

## Bảng tra
Đường dẫn tính từ `He-thong/skills/`. Cột "Khi nào" là tóm tắt và đánh giá của Claude.

| Việc | Skill | Khi nào |
|---|---|---|
| Tool mới, tính năng nhiều bước | `spec-kit/` | Viết đặc tả trước khi viết mã |
| Lỗi sửa mãi chưa xong | `spec-kit/` (3 bước sửa lỗi); khó quá thì `chon-dung-skill/nguon/superpowers/systematic-debugging/` | Tìm nguyên nhân có bằng chứng rồi mới sửa; sai 3 lần thì xem lại cách làm |
| Tìm skill mới cho một việc | `find-skills/` | Tra kho trước, chưa có mới tìm trên skills.sh |
| Trước khi báo xong | `chon-dung-skill/nguon/superpowers/verification-before-completion/` | Mọi việc có sản phẩm |
| Làm theo ảnh ref | `lam-theo-ref/` | Đếm, đo trước khi làm |
| Tool Photoshop | `bo-tool-photoshop/` + CLAUDE.md kho BoToolPhotoshop | |
| Tool, script SketchUp | CLAUDE.md kho BoToolSketchUp; quy tắc dựng hình | Giao file .rb |
| Dựng bối cảnh, địa hình | `dung-boi-canh-dia-hinh/` | |
| In 3D | `in-3d/` | Đọc file lỗi trước |
| Case study | `case-study-do-an-kien-truc/` | |
| Slide, bản vẽ phân tích đô thị | `slide-phan-tich-do-thi/`; bài của Nho: `nho-slide-phan-tich-do-thi/` | |
| Cuộc thi kiến trúc | `thi-cuoc-kien-truc/` | |
| IELTS Speaking | `so-tay-ielts-speaking/` | |
| Token, so phương án, tra cứu mới | `ecc-chon-loc/` | Lấy 1–2 skill ECC |
| Nhiều file/code, file Office/PDF, đọc kênh công khai | Graphify, MarkItDown, Agent Reach | Xem `../cong-cu/cong-cu-da-duyet.md` |

Thêm skill mới thì quét trước, rồi thêm một dòng vào bảng này.

## Nguồn
- https://github.com/obra/superpowers (commit 522986d, 11.12.2026, giấy phép MIT), lấy về 25.12.2026. Chỉ chép chữ của 2 skill vào `nguon/superpowers/`; **không** cài plugin, hook hay script.
- Trong 2 file đó, chỗ nhắc skill `superpowers:...`, file `.sh`/`.ts` hoặc `condition-based-waiting.md` là phần không chép: bỏ qua.
- Ý "chọn skill trước khi làm, nói ra mình dùng gì" lấy từ skill `using-superpowers`; không chép luật "1% khả năng cũng phải nạp" vì tốn token.

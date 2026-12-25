---
name: spec-kit
description: Dùng khi Phúc giao tool mới, tính năng nhiều bước hoặc lỗi sửa mãi chưa xong, trước khi viết mã.
---
# Spec-kit bản gọn

Nguồn: https://github.com/github/spec-kit (commit 571736d, 22.12.2026, giấy phép MIT, xem `LICENSE`). Lấy về 25.12.2026.
Chỉ chép mẫu chữ, **không cài** `specify-cli`, không chạy script, không dùng extension cộng đồng.
Các bước và cách chọn việc bên dưới là bản rút gọn của Claude (suy luận), không phải nguyên văn spec-kit.

## Khi nào dùng
| Việc | Cách làm |
|---|---|
| Tool mới, tính năng nhiều bước, đổi cấu trúc tool | 4 bước đặc tả |
| Lỗi đã sửa mà vẫn còn, hoặc chưa rõ nguyên nhân | 3 bước sửa lỗi |
| Đổi nút, màu, chữ; file .rb vá; ghi sổ; tra cứu | **Không dùng**, làm luôn |

## 4 bước đặc tả
1. **Đặc tả:** làm gì, vì sao, thế nào là xong. Chưa bàn mã. Chỗ chưa rõ thì hỏi Phúc (tối đa 4–5 câu).
2. **Kế hoạch:** sửa file nào, cách làm, rủi ro, phần nào phải giữ nguyên.
3. **Việc nhỏ:** danh sách đánh dấu, mỗi việc kiểm được.
4. **Làm và đối chiếu:** làm từng việc, soát lại với đặc tả, ghi rõ phần chưa thử trên máy thật.

Gộp 1–3 trong **một file ngắn** `dac-ta/<ten-viec>.md` ở kho của tool đó. Kho công khai: không ghi thông tin riêng.
Phúc chỉ cần đọc phần đặc tả và trả lời OK hay không.

## 3 bước sửa lỗi
Tìm nguyên nhân (có bằng chứng) → sửa đúng phạm vi → thử lại đúng triệu chứng ban đầu. Kết quả: đã kiểm / một phần / chưa được.

## Mẫu gốc (tiếng Anh, chỉ mở khi cần, mỗi lần 1 file)
- `mau/spec-template.md`, `plan-template.md`, `tasks-template.md`, `checklist-template.md`, `constitution-template.md`
- `mau/sdd/*.md` (lệnh từng bước), `mau/sua-loi/*.md`
- Bỏ qua phần nói về hook, script, thư mục `.specify/` và lệnh `/speckit-...` trong các mẫu.

Luật của Phúc (luật đỏ, hỏi trước khi xoá, an toàn tài khoản) luôn đứng trên mẫu.

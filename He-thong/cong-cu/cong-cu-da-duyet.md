# Công cụ đã duyệt / đã cài

| Công cụ | Việc dùng | Ghi chú |
|---|---|---|
| MarkItDown (MCP) | Chuyển file sang Markdown | Không dùng cho bản vẽ, ảnh render |
| skillspector | Quét bảo mật plugin/skill trước khi cài | Bắt buộc trước mọi khuyến nghị cài mới |
| Ponytail | Plugin viết code tối giản (Claude Code) | |
| Agent Reach | Đọc YouTube phụ đề, GitHub, Reddit, V2EX, Bilibili | Cài bằng `uv tool install` từ release chính thức của Panniantong/Agent-Reach; KHÔNG cài gói `agent-reach` trên PyPI; chỉ kênh công khai |
| Node.js LTS 26.14.0 | Chạy CLI | Cài bằng winget 04.12.2026. Trên máy Phúc dùng `npm.cmd`, `gemini.cmd` vì PowerShell chặn file .ps1; KHÔNG đổi ExecutionPolicy |
| Codex CLI 0.174.0 | Đã cài, KHÔNG dùng | Phúc không có ChatGPT; không dùng khóa API tính tiền. Không gỡ |
| ECC (affaan-m/ECC, gói npm ecc-universal 2.2.3) | Chỉ 4 skill: context-budget, token-budget-advisor, research-ops, council (xem mục "ECC: dùng khi nào") | 10.12.2026 Phúc đồng ý; đã dry-run, CHƯA cài (máy Phúc chưa nối cầu thiết bị); KHÔNG cài hồ sơ minimal/full (1.200 thao tác, 68 agent, 94 lệnh) | Lệnh: `npx.cmd --yes --package ecc-universal@2.2.3 ecc-install --target claude --skills context-budget,token-budget-advisor,research-ops,council`. Gói `ecc-install` KHÔNG tồn tại trên npm (404), chỉ là tên lệnh trong ecc-universal. Không cài chồng plugin + install; không dùng /santa-loop. Mã trên GitHub mới hơn gói npm 2.2.3 dù cùng VERSION |
| Unslop (heydamir, CC BY 4.0) | Skill/plugin sửa giao diện web trông "AI làm": chấm 48 dấu hiệu rồi dựng lại; dùng cho trang web, artifact, slide HTML | Duyệt 10.12.2026, CẨN THẬN nhẹ, CHƯA cài | Commit 8091f22. Cần Playwright (và ffmpeg nếu làm video) cài trong thư mục dự án; hỏi Phúc trước khi cài thêm. Lệnh: `claude plugin install unslop --marketplace heydamir/unslop` |
| Elephant-Goldfish Model / EGM (Google, Apache-2.0) | Plugin: một agent viết bản thiết kế, nhiều agent "cá vàng" không có trí nhớ phản biện trước khi làm; dùng cho bản kế hoạch, bản mô tả đồ án, thiết kế phần mềm | Duyệt 10.12.2026, CẨN THẬN nhẹ, CHƯA cài | Commit 4b0b3ba, plugin 0.2.0. Mỗi lần phản biện tốn hạn mức gói (sub-agent). Phải cài cả plugin, không chép riêng thư mục skills. KHÔNG dùng repo trùng tên của vshvedov. Lệnh: `claude plugin marketplace add google/elephant-goldfish-model` rồi `claude plugin install egm@egm` |
| Claude Code Setup (Anthropic, kho claude-plugins-official) | Đọc dự án rồi gợi ý hook, skill, sub-agent, MCP; không sửa file | Duyệt 10.12.2026, AN TOÀN (nguồn chính thức), CHƯA cài | Commit 4f1a475. Chỉ hữu ích khi có thư mục dự án/code. Lệnh trong Claude Code: `/plugin install claude-code-setup@claude-plugins-official` |
| watch-video 0.3.0 | Xem video (đề xuất, CHƯA CÀI) | CẨN THẬN nhẹ |

## Không bao giờ
PAL MCP, Multi-CLI MCP, FreeLLMAPI; công cụ trích/chuyển token đăng nhập gói thuê bao; các cờ `--yolo`, `-y`, `--approval-mode yolo|auto_edit`, `--skip-trust` (Gemini); `--dangerously-bypass-*`, `danger-full-access`, `--full-auto` (Codex).

## Xem thêm
- Kết quả quét từng công cụ: `ket-qua-quet-bao-mat.md`
- Quy trình đánh giá và cài: `quy-trinh-quet-cai-plugin.md`

**Lưu ý 10.12.2026:** Phúc chủ yếu dùng Claude web, không dùng Claude Code trên máy. Các lệnh cài plugin ở trên (ECC, Ponytail, Unslop, EGM, Claude Code Setup) chỉ cần khi Phúc dùng Claude Code; hiện KHÔNG cần cài. Graphify, skillspector, MarkItDown, Agent Reach cài ngay trong phiên làm việc của Claude.

## ECC: dùng khi nào (10.12.2026; mô tả lấy từ SKILL.md trong gói ecc-universal 2.2.3; cột "dùng khi" là suy luận của Claude)
| Skill | Dùng khi | Không dùng khi |
|---|---|---|
| context-budget | Phiên chậm, đầy ngữ cảnh, nghi plugin/skill/MCP chiếm nhiều token | Việc ngắn |
| token-budget-advisor | Phúc muốn câu trả lời ngắn/vừa/chi tiết có ước tính token | Việc cần đầy đủ |
| research-ops | Tra cứu hiện trạng, so sánh phương án từ nguồn mới | Chuyện chắc chắn đã biết |
| council | Quyết định mơ hồ, nhiều hướng (chọn phương án bình khối, công cụ) | Việc đã rõ |
Không cài: architecture-decision-records (ghi vào docs/adr/, trái quy tắc "mọi thứ trong kho này"), knowledge-ops (đồng bộ kho tri thức riêng), prompt-optimizer (khớp lệnh ECC không cài).


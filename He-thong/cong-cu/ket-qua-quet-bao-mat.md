# Kết quả quét bảo mật và đánh giá (04.12.2026)

Công cụ quét: skillspector, chế độ `--no-llm`, rồi tự đọc lại các dòng bị gắn cờ. "Báo động giả" nghĩa là đã mở đúng dòng và xác nhận không độc hại.

| Công cụ | Máy chấm | Sau khi đọc lại | Kết luận |
|---|---|---|---|
| Ponytail (DietrichGebert) | lõi SKILL.md 0/100; cả repo 100/100 | Cờ nằm ở benchmarks/tests/tài liệu; ô webhook mặc định trống; hook chạy mỗi phiên, không thấy kết nối máy chủ lạ | CẨN THẬN nhẹ. JetBrains đo thực: giảm code ~15%, chi phí ~10% (quảng cáo 54% và 20%) |
| Agent Reach 1.6.1 (Panniantong) | 100/100 | SSRF/metadata là danh sách chặn; "env harvesting" là sao chép proxy; CDP là kết nối nội bộ; curl tải trang podcast | CẨN THẬN nhẹ. Chỉ kênh công khai; kênh cần cookie phải hỏi Phúc |
| PAL MCP (Zen) | 100/100 | Gọi Gemini với `--yolo`, Codex với `--dangerously-bypass-approvals-and-sandbox`; commit cuối 15.12.2025 | KHÔNG CÀI |
| Multi-CLI MCP | 100/100 | Không đọc token đăng nhập; nhưng Codex chạy `FULL_AUTO`; thư viện (MCP SDK, cross-spawn…) có CVE đã công bố | KHÔNG CÀI (hiện tại) |
| FreeLLMAPI | chưa quét mã | Cổng gom AI miễn phí, model đổi giữa chừng, giữ nhiều key; bảng điều khoản của dự án xếp vài hãng "tránh/thận trọng" | KHÔNG CÀI |
| jwx-dev-v4 | chưa quét | Plugin cho lập trình viên Go (JWT), không liên quan | KHÔNG CẦN |
| MarkItDown (Microsoft) | chưa quét lại | Hãng lớn, MIT; nhận `file:` và `http(s):` nên đọc được file máy chủ MCP có quyền | AN TOÀN (dùng có chủ đích) |
| agent-eyes, mcp-eyes, Condor Eye, Eye2byte | chưa quét | Có quyền điều khiển chuột/bàn phím và đọc màn hình | CHƯA QUÉT; ưu tiên computer use và Claude in Chrome chính thức |

Công cụ quản lý plugin/MCP có sẵn trên mạng (chưa quét, chưa khuyên cài): mcpm (getmcpm/cli), ccmcp, Claude Code Organizer, toolkit-ai, zskills, plugin-audit.

## giao-viec-gemini (skill tự viết, 04.12.2026)
- Quét `skillspector --no-llm`: 34/100, CAUTION. Đã đọc các chỗ bị gắn cờ:
  - P6 "Direct Prompt Extraction" tại `gemini_delegate.py:36`: dòng đó chỉ in tên mô hình khi chạy `--list-models`, không có system prompt nào bị lộ. Báo nhầm.
  - LP3 "chưa khai báo phạm vi công cụ": đúng là script đọc biến môi trường (khóa API), đọc file được nêu và tạo file kết quả mới; cả ba đều có chủ đích và đã ghi trong SKILL.md.
- Kết luận: **AN TOÀN có điều kiện**: chỉ dùng khóa API riêng, không gắn thanh toán, không gửi thông tin riêng tư (gói miễn phí có thể dùng dữ liệu để cải thiện sản phẩm). Thư viện `google-genai` là gói chính thức của Google.

## ECC 2.2.3 (04.12.2026, commit 4adeee67)
- `scripts/hooks`: 100/100, 24 cờ HIGH, mới đọc mẫu (các mẫu đã đọc là báo nhầm). Chưa quét hết skills, agents, lệnh.
- 11 skill không có cờ HIGH: article-writing, brand-voice, research-ops, market-research, council, context-budget, token-budget-advisor, prompt-optimizer, architecture-decision-records, knowledge-ops, video-editing. strategic-compact, skill-scout: cờ về thư mục ~/.claude, báo nhầm khi chỉ đọc.
- Kết luận: CẨN THẬN; chỉ đọc tham khảo, chưa cài nguyên bộ.

## watch-video 0.3.0 (04.12.2026, commit 399bda3)
- 100/100; 2 cờ HIGH ở CI và dòng hướng dẫn cài. Đã đọc source.py, không thấy dùng cookie; PyPI khớp mã nguồn. Chưa chạy thử.
- Kết luận: CẨN THẬN nhẹ.

## Unslop, EGM, Claude Code Setup (10.12.2026)
Quét `skillspector --no-llm`; cả ba đều bị 96–100/100 nên đã đọc lại cờ HIGH/CRITICAL (nguồn: mã trong /tmp/scan2, README các repo).
- **Unslop** (heydamir/unslop, commit 8091f22): 96/100, 7 cờ HIGH, đã đọc hết. AS1 `README.md:54` là dòng hướng dẫn `cp` skill sang thư mục Gemini; PE3 trong `test/story-path.test.mjs` là bài test tạo symlink trong thư mục tạm. Scripts `snapshot.mjs`/`story.mjs` chỉ dùng Playwright và `ffmpeg` trên máy, không thấy gọi mạng lạ. Kết luận: CẨN THẬN nhẹ (cần cài Playwright).
- **EGM** (google/elephant-goldfish-model, commit 4b0b3ba): 100/100, 1 CRITICAL + 47 HIGH; mới đọc mẫu (CRITICAL, 2 cờ SKILL.md, 1 cờ execution_instructions, install.py, 2 cờ doc). CRITICAL TT3 là `urllib` trong `.github/scripts/review_pr.py` (CI của chính repo, không nằm trong plugin cài). AS1 ở SKILL.md/doc chỉ là luật "đọc file hướng dẫn trong thư mục plugin". PE3 ở `adapters/opencode/install.py` và tests là code cài cho OpenCode, ta không dùng. Chưa đọc hết 47 cờ. Không thấy hook, cờ tự duyệt, hay kết nối lạ trong skills/agents. Kết luận: CẨN THẬN nhẹ.
- **Claude Code Setup** (anthropics/claude-plugins-official, commit 4f1a475): 100/100, 10 cờ HIGH, đã đọc hết. Là ví dụ trong tài liệu (`claude -p ... --allowedTools`, danh sách `.env` cần chặn). Khai báo công cụ Read, Glob, Grep, Bash. Kết luận: AN TOÀN, do Anthropic duy trì.
- Suy luận riêng: điểm số của skillspector `--no-llm` quá nhạy với tài liệu và test, nên kết luận dựa trên việc đọc lại, không dựa vào điểm.

## ECC bản minimal (10.12.2026, commit 4adeee6)
Hồ sơ `minimal` gồm rules-core, agents-core, commands-core, platform-configs, workflow-quality, không có hook (nguồn: manifests/install-profiles.json). Quét `--no-llm` riêng `agents/` (19 cờ HIGH), `commands/` (13), `rules/` (22): đều 100/100. Đã đọc mẫu khoảng 25 cờ ở đủ các loại: là chữ trong tài liệu (danh sách file bí mật cần chặn, ví dụ XSS, `rm -rf` thư mục build Gradle, lệnh git `--force-with-lease`), không thấy cờ tự duyệt hay tải-chạy script ngoài. Chưa đọc hết cờ, chưa quét `platform-configs`, `mcp-configs` và 50 skill của workflow-quality.
- Đáng chú ý 1: `rules/common/git-workflow.md:12` và `scripts/lib/claude-scope-migration.js:406`: bản cài do ECC quản lý đặt `includeCoAuthoredBy: false` trong `~/.claude/settings.json`, tức sửa file cài đặt Claude và bỏ dòng Co-Authored-By khỏi commit. Chưa xác nhận bản minimal có ghi hay không.
- Đáng chú ý 2: `commands/santa-loop.md:121-125` gọi `codex exec --sandbox read-only` và `gemini -p` tự động: không dùng lệnh này (quy tắc an toàn tài khoản).
- Suy luận riêng: rules cho Dart, Kotlin, Swift... không liên quan việc kiến trúc; nếu bị nạp mỗi phiên thì tốn token vô ích. Cài xong nên kiểm bằng `/context`.
- (10.12.2026, bổ sung) Gói npm ecc-universal 2.2.3 KHÁC mã trên GitHub main (agents 10, commands 21, rules 8, manifests 7 chỗ lệch) dù cùng file VERSION. Quét lại bản npm: agents/commands/rules vẫn 100/100 (22/13/21 cờ, cùng loại). 7 skill chọn thử: 22/100 MEDIUM, không có cờ HIGH. Script cài chỉ gọi `git rev-parse`, không gọi mạng. Dry-run hồ sơ minimal: 1.200 thao tác (122 file rules, 68 agent, 94 lệnh); rules theo ngôn ngữ có `paths:` nên chỉ nạp khi mở file khớp (đọc từ frontmatter). Chưa đo token thực.

## openskp 1.8.0 (12.12.2026, thư viện đọc .skp, MIT)
Quét `skillspector --no-llm` gói npm: 19/100 LOW, không có cờ HIGH; cờ nằm ở README và package.json (phiên bản không ghim). Tìm trong `dist/index.mjs` không thấy fetch, XMLHttpRequest, WebSocket, eval, child_process. Kết luận: CẨN THẬN nhẹ (định dạng .skp được dịch ngược, có thể đọc thiếu). Dùng trong tool web, ghim đúng bản 1.8.0.

# Revit + AI qua MCP (tra cứu 14.12.2026)

MCP là cổng để AI gọi công cụ trong Revit. Luồng: **Claude Desktop → máy chủ MCP → add-in trong Revit → mô hình**.
Chưa cài, chưa thử trên Revit thật. "Suy luận" = nhận định của Claude.

## Chọn theo bản Revit (xem ở Help → About)
| Revit | Dùng | Ghi chú |
|---|---|---|
| 2023–2024 | **Horizun Community** (đề xuất, suy luận) | cài bằng file setup, không cần build |
| 2020–2022 | mcp-servers-for-revit | lựa chọn duy nhất tìm được cho bản cũ |
| 2027.2 trở lên | MCP chính thức của Autodesk (Tech Preview) | không dùng được cho ≤2024 |

## So sánh
| Công cụ | Bản Revit | Được | Cần lưu ý | Kết luận |
|---|---|---|---|---|
| [Horizun](https://github.com/HorizunGroup/horizun-revit-mcp) (Apache-2.0) | 2023–2027 | 110 công cụ bản miễn phí (kiến trúc, kết cấu, sheet, thống kê); ghi vào mô hình phải chạy thử rồi xác nhận; chạy Python mặc định tắt; dùng named pipe trong máy | có bản Pro trả phí, công cụ mới chủ yếu vào Pro | CẨN THẬN |
| [mcp-servers-for-revit](https://github.com/mcp-servers-for-revit/mcp-servers-for-revit) (MIT, ~500★) | 2020–2026 | dựng tường, sàn, cửa…; ZIP sẵn theo năm | cổng 8080 mở mọi địa chỉ mạng, không thấy xác thực; có lệnh chạy mã C# tùy ý; cập nhật cuối 05.04.2026 (>6 tháng) | CẨN THẬN |
| [constructelligence](https://github.com/constructelligence-lab/revit-mcp) (MIT) | 2024–2027 | an toàn nhất về thiết kế (chỉ 127.0.0.1, có token) | gần như chỉ đọc; bản 2024 phải tự build | chưa hợp để dựng hình |

Khác (chưa quét): Demolinator/revit-mcp-server (cần pyRevit), LuDattilo, UV-Tech/revit-claude-mcp, bimwright/rvt-mcp.

## Cài Horizun cho Claude Desktop (theo README của dự án)
1. Sao lưu file Revit, đóng Revit.
2. Tải `horizun-mcp-<bản>-setup.exe` và `SHA256SUMS.txt` ở [Releases](https://github.com/HorizunGroup/horizun-revit-mcp/releases/latest). Kiểm mã: PowerShell `Get-FileHash <file>` phải khớp.
3. Chạy setup (cài cho người dùng hiện tại, không cần quyền admin).
4. Claude Desktop → Settings → Extensions → kéo file `.mcpb` trong `Documents\Horizun-Revit-MCP` vào, khởi động lại.
5. Mở Revit; nếu hỏi nạp add-in: kiểm chữ ký rồi chọn Always Load.
6. Mở một file nháp, gõ trong Claude: "gọi horizun_health". Trả về đúng năm Revit là xong.

## Cách cài mcp-servers-for-revit (chỉ khi Revit ≤2022)
Node.js ≥20; chép ZIP đúng năm vào `%AppData%\Autodesk\Revit\Addins\<năm>\`; thêm vào cấu hình Claude Desktop lệnh `npx -y mcp-server-for-revit`; bật lệnh trong Settings của add-in.
Bắt buộc: **tắt `send_code_to_revit`**, không cho qua tường lửa, không dùng Wi-Fi công cộng, dùng xong tắt.

## Codex, ChatGPT
App Codex và ChatGPT trên máy dùng chung `~/.codex/config.toml`, nối được MCP chạy trong máy (`codex mcp add <tên> -- <lệnh>`): [tài liệu](https://learn.chatgpt.com/docs/extend/mcp.md). Horizun ghi Codex được setup tự đăng ký; ChatGPT Work cần Secure MCP Tunnel.

## Cách dùng cho đỡ lỗi, đỡ token (suy luận)
- Làm trên bản sao; mỗi lệnh một việc nhỏ (lưới trục → cao độ → tường → sàn → cửa).
- Nói rõ đơn vị mm, tên Level, tên Family Type.
- Bắt AI nói trước sẽ sửa gì, rồi mới cho chạy.

## Quét bảo mật (skillspector --no-llm)
- mcp-servers-for-revit `server/src`: 0/100. Điểm này không gồm add-in C#; lỗi cổng mạng do đọc `plugin/Core/SocketService.cs` dòng 105.
- constructelligence: 100/100, phần lớn có vẻ cảnh báo phụ thuộc (chưa mở từng dòng).
- Horizun: Server 100/100, Contracts 75/100; mở vài dòng HIGH thấy là mô tả công cụ và đăng nhập đám mây Autodesk/Power BI (chỉ khi tự đặt token). **Phần add-in Revit (17 MB) quét quá giờ, chưa quét được.**

Nguồn chính thức Autodesk: [thông báo](https://www.autodesk.com/blogs/aec/2026/06/17/revit-public-mcp-server/) · [trợ giúp](https://help.autodesk.com/view/ADSKMCP/ENU/?guid=ADSKMCP_RevitMcp_revit_mcp_server_html)

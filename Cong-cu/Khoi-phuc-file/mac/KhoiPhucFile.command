#!/bin/bash
# Recover File van nang - Nho Phuc - ban Mac toi gian (Mac chi la phan phu): mo trang cong cu bang may chu cuc bo 127.0.0.1.
# Khong ghi/xoa file cua ban. KHONG co nut Cap nhat va doc o that tren Mac: dung trang web trong Kien thuc kien truc de co ban moi nhat.
cd "$(dirname "$0")/www" || exit 1
PORT=17890
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null' EXIT
sleep 1
open "http://127.0.0.1:$PORT/index.html"
echo "Dang chay o http://127.0.0.1:$PORT/  (dong cua so Terminal nay de thoat)"
wait $PID

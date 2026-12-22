@echo off
rem Recover File van nang - Nho Phuc - bam doi de mo. Chi doc file goc.
rem Phan chay nen mo AN (khong de lai cua so den); loi mo app hien bang hop thoai va ghi vao loi-mo-app.txt.
rem Moi lenh nam trong mot khoi ( ) de file nay tu cap nhat duoc khi dang chay.
(
  cd /d "%~dp0"
  if exist "launcher.ps1.moi" move /y "launcher.ps1.moi" "launcher.ps1" >nul
  start "" "%SystemRoot%\System32\conhost.exe" powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0launcher.ps1"
  exit /b
)

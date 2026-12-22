@echo off
rem Recover File van nang - Nho Phuc - bam doi de mo. Chi doc file goc; khong cai gi vao may.
rem Moi lenh nam trong mot khoi ( ) de file nay tu cap nhat duoc khi dang chay.
(
  chcp 65001 >nul
  cd /d "%~dp0"
  if exist "launcher.ps1.moi" move /y "launcher.ps1.moi" "launcher.ps1" >nul
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0launcher.ps1"
  if errorlevel 1 (
    echo.
    echo Co loi khi mo. Chup man hinh nay gui cho nguoi ho tro.
    pause
  )
  exit /b
)

@echo off
rem Recover File van nang - Nho Phuc - mo app voi quyen Quan tri de DOC o dia/the nho that (chi doc, khong ghi).
rem Windows se hien hop thoai UAC (Yes/No): bam Yes. Khong cai gi, khong doi cai dat may.
(
  net session >nul 2>&1
  if errorlevel 1 (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  ) else (
    call "%~dp0KhoiPhucFile.bat"
  )
  exit /b
)

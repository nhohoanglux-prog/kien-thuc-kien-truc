@echo off
rem Khoi phuc file van nang - mo app voi quyen Quan tri de DOC o dia/the nho that (chi doc, khong ghi).
rem Windows se hien hop thoai UAC (Yes/No): bam Yes. Khong cai gi, khong doi cai dat may.
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
call "%~dp0KhoiPhucFile.bat"

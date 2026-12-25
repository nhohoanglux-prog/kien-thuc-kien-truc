# Arch Nho Phúc – mở trang studio trong cửa sổ app (PowerShell 5.1 trở lên).
# Máy chủ nhỏ CHỈ trong máy bạn (127.0.0.1). Không ghi/xóa file của bạn.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
trap { try { Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show("Không mở được app: $($_.Exception.Message)", 'Arch Nho Phúc') } catch { }; break }
$www = Join-Path $root 'www'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$token = [guid]::NewGuid().ToString('N')
$lastPing = Get-Date; $seen = $false; $thoat = $null

function Send-Bytes($ctx, [byte[]]$b, $type, $code = 200) {
  $ctx.Response.StatusCode = $code; $ctx.Response.ContentType = $type
  $ctx.Response.Headers['Cache-Control'] = 'no-store'; $ctx.Response.ContentLength64 = $b.Length
  $ctx.Response.OutputStream.Write($b, 0, $b.Length); $ctx.Response.OutputStream.Close()
}
function Send-Text($ctx, $t, $code = 200) { Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($t)) 'text/plain; charset=utf-8' $code }
function Send-Json($ctx, $o) { Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes(($o | ConvertTo-Json -Compress))) 'application/json; charset=utf-8' }

# Chạy tool .jsx trong Photoshop bằng đường chính thức (COM). Lấy bản mới nhất từ kho công khai, không được thì dùng bản đi kèm.
function Invoke-Jsx([string]$file) {
  if ($file -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]*\.jsx$') { return 'Tên tool không hợp lệ.' }
  $run = Join-Path $root (Join-Path 'ps' $file)
  try {
    $moi = Join-Path ([IO.Path]::GetTempPath()) ('tvn-' + $file)
    Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/nhohoanglux-prog/BoToolPhotoshop/main/2_ThuMucTool/$file" -OutFile $moi -TimeoutSec 8
    $run = $moi
  } catch { }
  if (-not (Test-Path $run)) { return 'Chưa có file tool và không tải được (kiểm tra mạng).' }
  try { $ps = New-Object -ComObject Photoshop.Application; [void]$ps.DoJavaScriptFile($run); return 'Đã chạy trong Photoshop.' }
  catch { return "Chưa chạy được trong Photoshop: $($_.Exception.Message). Mở Photoshop rồi chạy từ bảng Tool Launcher." }
}

$port = 0; $listener = $null
foreach ($p in 17920..17939) { try { $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://127.0.0.1:$p/"); $l.Start(); $listener = $l; $port = $p; break } catch { } }
if (-not $listener) { throw 'Không mở được cổng cục bộ 17920-17939.' }
$url = "http://127.0.0.1:$port/"

# Lối tắt ngoài Desktop, biểu tượng riêng. Để thư mục app ở đâu (ổ D: cũng được) thì lối tắt trỏ tới đó.
function Set-LoiTat {
  if ($env:OS -ne 'Windows_NT' -or ($root -like "$env:TEMP*")) { return }
  try {
    $ver = ([string](Get-Content (Join-Path $root 'phien-ban.txt') -TotalCount 1)).Trim()
    $ico = Join-Path $root "app-$ver.ico"   # tên đổi theo bản để Windows nạp lại biểu tượng
    if (-not (Test-Path $ico)) { Copy-Item (Join-Path $root 'app.ico') $ico }
    $desk = [Environment]::GetFolderPath('Desktop')
    $s = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $desk 'Arch Nho Phúc.lnk'))
    $s.TargetPath = Join-Path $env:SystemRoot 'System32\conhost.exe'
    $s.Arguments = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $root 'launcher.ps1') + '"'
    $s.WorkingDirectory = $root; $s.IconLocation = $ico; $s.WindowStyle = 7; $s.Save()
    # tên cũ: chuyển lối tắt cũ vào _to_delete (không xóa)
    $cu = Join-Path $desk 'Studio AI Nho.lnk'
    if (Test-Path $cu) { $bo = Join-Path $root '_to_delete'; [void](New-Item -ItemType Directory -Force -Path $bo); Move-Item $cu (Join-Path $bo ('Studio AI Nho ' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.lnk')) }
  } catch { }
}
Set-LoiTat

# Phúc 25.12: trang tool không có ảnh đồ án. Trang Khôi phục file nằm ngoài nút Cập nhật nên gỡ ảnh ở đây (bản cũ cất vào _cu).
function Remove-AnhKhoiPhuc {
  try {
    $p = Join-Path $root 'khoi-phuc\www\index.html'
    $t = [IO.File]::ReadAllText($p)
    $moi = [regex]::Replace($t, '(\{"|,")anh":\s?\[\["data:image[^\]]*\](,\["data:image[^\]]*\])*\]', '$1anh":[]')
    if ($moi -ne $t) {
      $luu = Join-Path $root '_cu\khoi-phuc'; [void](New-Item -ItemType Directory -Force -Path $luu)
      Copy-Item $p (Join-Path $luu 'index.html') -Force
      [IO.File]::WriteAllText($p, $moi, (New-Object Text.UTF8Encoding $false))
    }
  } catch { }
}
Remove-AnhKhoiPhuc

# Nút Cập nhật: tải giao diện và danh sách tool mới từ kho công khai của chính mình. Bản cũ cất vào _cu, không xóa.
$nguon = @('https://raw.githubusercontent.com/nhohoanglux-prog/kien-thuc-kien-truc/main/studio-app/')
function Update-App {
  $goc = $null; $m = $null
  # ghim theo mã commit: raw của nhánh main lưu đệm tới 5 phút, tải lẫn file cũ với mã mới
  $ds = $nguon
  try { $c = (Invoke-RestMethod -UseBasicParsing -Uri 'https://api.github.com/repos/nhohoanglux-prog/kien-thuc-kien-truc/commits/main' -TimeoutSec 10).sha
        if ($c -match '^[0-9a-f]{40}$') { $ds = @("https://raw.githubusercontent.com/nhohoanglux-prog/kien-thuc-kien-truc/$c/studio-app/") + $nguon } } catch { }
  foreach ($u in $ds) { try { $m = Invoke-RestMethod -UseBasicParsing -Uri ($u + 'capnhat.json?t=' + [guid]::NewGuid()) -TimeoutSec 10; if ($m.files) { $goc = $u; break } } catch { } }
  if (-not $goc) { return @{ moi = $false; thongBao = 'Chưa có nơi cập nhật' } }
  $cu = ([string](Get-Content (Join-Path $root 'phien-ban.txt') -TotalCount 1)).Trim()
  if ([string]$m.ver -notmatch '^\d+(\.\d+){1,3}$') { return @{ moi = $false; thongBao = 'File cập nhật lỗi' } }
  if ([version]$m.ver -le [version]$cu) { return @{ moi = $false; thongBao = "Đang là bản mới nhất ($cu)" } }
  $tam = Join-Path ([IO.Path]::GetTempPath()) ('studio-' + [guid]::NewGuid().ToString('N'))
  foreach ($f in $m.files) {   # tải hết và kiểm mã trước, đủ mới ghi
    if ($f.f -notmatch '^(www/[A-Za-z0-9_/-]+\.(html|js|css|png|jpg|json|wasm)|dich-sach/app/[A-Za-z0-9_-]+\.(py|html)|app\.ico|launcher\.ps1)$') { return @{ moi = $false; thongBao = 'File cập nhật lạ, đã bỏ qua' } }
    $t = Join-Path $tam $f.f; [void](New-Item -ItemType Directory -Force -Path (Split-Path $t))
    Invoke-WebRequest -UseBasicParsing -Uri ($goc + $f.f) -OutFile $t -TimeoutSec 30
    if ((Get-FileHash $t -Algorithm SHA256).Hash -ne $f.sha) { return @{ moi = $false; thongBao = 'Tải chưa đủ, thử lại sau ít phút' } }
  }
  foreach ($f in $m.files) {
    $dich = Join-Path $root $f.f; [void](New-Item -ItemType Directory -Force -Path (Split-Path $dich))
    if (Test-Path $dich) { $luu = Join-Path $root (Join-Path "_cu/$cu" $f.f); [void](New-Item -ItemType Directory -Force -Path (Split-Path $luu)); Copy-Item $dich $luu -Force }
    Copy-Item (Join-Path $tam $f.f) $dich -Force
  }
  Set-Content -Path (Join-Path $root 'phien-ban.txt') -Value $m.ver -Encoding ASCII
  Set-LoiTat
  return @{ moi = $true; thongBao = "Đã cập nhật lên $($m.ver)" }
}

# Gửi file sang máy khác: lần mở đầu tải app từ kho công khai (kiểm mã SHA-256). Về sau app tự có nút Cập nhật của nó.
function Open-ChuyenThuMuc {
  $exe = Join-Path $root 'chuyen-thu-muc\ChuyenThuMuc.exe'
  if (-not (Test-Path $exe)) {
    $goc = $nguon[0] + 'chuyen-thu-muc/'; $ProgressPreference = 'SilentlyContinue'; $t = "$exe.tai"
    try {
      $m = Invoke-RestMethod -UseBasicParsing -Uri ($goc + 'capnhat.json?t=' + [guid]::NewGuid()) -TimeoutSec 10
      [void](New-Item -ItemType Directory -Force -Path (Split-Path $exe))
      Invoke-WebRequest -UseBasicParsing -Uri ($goc + 'ChuyenThuMuc.exe') -OutFile $t -TimeoutSec 600
      if ((Get-FileHash $t -Algorithm SHA256).Hash -ne $m.sha) { return 'Tải chưa đủ, bấm lại sau ít phút.' }
      Move-Item $t $exe -Force
    } catch { return 'Chưa tải được Gửi file sang máy khác. Kiểm tra mạng rồi bấm lại.' }
  }
  Start-Process $exe
  return 'Đang mở Gửi file sang máy khác ở cửa sổ riêng...'
}

if (-not $env:TVN_KHONG_MO) {
  $mo = $false
  foreach ($c in "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe") {
    if (Test-Path $c) { Start-Process $c -ArgumentList "--app=$url"; $mo = $true; break }
  }
  if (-not $mo) { Start-Process $url }
}
Write-Host "Arch Nho Phúc đang chạy ở $url"

$mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json'; '.webmanifest' = 'application/manifest+json'; '.wasm' = 'application/wasm'; '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.css' = 'text/css'; '.jpg' = 'image/jpeg' }
while ($listener.IsListening) {
  $a = $listener.BeginGetContext($null, $null)
  while (-not $a.AsyncWaitHandle.WaitOne(1000)) {
    # trang báo đã đóng thì chờ 30 giây (phòng chuyển trang) rồi tắt; im hẳn 12 giờ cũng tắt
    if (($thoat -and ((Get-Date) - $thoat).TotalSeconds -gt 30) -or ($seen -and ((Get-Date) - $lastPing).TotalHours -gt 12) -or (-not $seen -and ((Get-Date) - $lastPing).TotalSeconds -gt 180)) { $listener.Stop(); return }
  }
  $ctx = $listener.EndGetContext($a)
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if (-not ($ctx.Request.IsLocal -and $ctx.Request.Url.Host -eq '127.0.0.1')) { Send-Text $ctx 'cấm' 403; continue }
    $thoat = $null; $lastPing = Get-Date   # có yêu cầu mới = cửa sổ vẫn đang dùng
    if ($path -eq '/api/ping') { $seen = $true; Send-Json $ctx @{ token = $token }; continue }
    if ($path -eq '/api/thoat') { if ($ctx.Request.QueryString['t'] -eq $token) { $thoat = Get-Date }; Send-Text $ctx 'ok'; continue }
    if ($path -like '/api/*') {
      if ($ctx.Request.Headers['X-TVN'] -ne $token -or $ctx.Request.HttpMethod -ne 'POST') { Send-Text $ctx 'sai mã' 403; continue }
      if ($path -eq '/api/mo' -and $ctx.Request.QueryString['app'] -eq 'khoiphuc') {
        Start-Process (Join-Path $root 'khoi-phuc\KhoiPhucFile.bat') -WindowStyle Hidden
        Send-Json $ctx @{ thongBao = 'Đang mở Khôi phục file ở cửa sổ riêng...' }; continue
      }
      if ($path -eq '/api/mo' -and $ctx.Request.QueryString['app'] -eq 'dichsach') {
        $py = Join-Path $root 'dich-sach\python\pythonw.exe'
        if (Test-Path $py) { Start-Process $py -ArgumentList ('"' + (Join-Path $root 'dich-sach\app\app.py') + '"'); Send-Json $ctx @{ thongBao = 'Đang mở Dịch sách ở cửa sổ riêng...' } }
        else { Send-Json $ctx @{ thongBao = 'Bản này chưa có Dịch sách, tải StudioAI.zip mới một lần.' } }
        continue
      }
      if ($path -eq '/api/mo' -and $ctx.Request.QueryString['app'] -eq 'chuyenthumuc') {
        Send-Json $ctx @{ thongBao = (Open-ChuyenThuMuc) }; $lastPing = Get-Date; continue
      }
      if ($path -eq '/api/capnhat') { Send-Json $ctx (Update-App); continue }
      if ($path -eq '/api/ps') { Send-Json $ctx @{ thongBao = (Invoke-Jsx ([string]$ctx.Request.QueryString['file'])) }; continue }
      Send-Text $ctx 'không có' 404; continue
    }
    $rel = $path.TrimStart('/'); if (-not $rel -or $rel.EndsWith('/')) { $rel += 'index.html' }
    if ($rel -match '\.\.' -or $rel -match '[\\:]') { Send-Text $ctx 'cấm' 403; continue }
    $fp = Join-Path $www $rel; $ext = [IO.Path]::GetExtension($fp).ToLower()
    if ((Test-Path $fp -PathType Leaf) -and $mime.ContainsKey($ext)) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($fp)) $mime[$ext] } else { Send-Text $ctx 'không thấy' 404 }
  } catch { try { Send-Text $ctx ('lỗi: ' + $_.Exception.Message) 500 } catch { } }
}

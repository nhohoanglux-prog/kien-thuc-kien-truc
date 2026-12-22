# Recover File vạn năng – Nho Phúc – trình mở app trên Windows (PowerShell 5.1 trở lên).
# Làm gì: mở một máy chủ nhỏ CHỈ trong máy bạn (127.0.0.1), mở trang công cụ trong cửa sổ Edge/Chrome dạng app.
# Không ghi/xóa file của bạn. Mỗi lần mở sẽ tự kiểm tra bản mới (không có mạng thì mở bản đang có).
# Nút "Cập nhật" tải bản mới từ GitHub (có kiểm SHA-256). Nút "Sức khỏe ổ đĩa" chỉ đọc.
$ErrorActionPreference = 'Stop'
# Mở bằng lối tắt thì không có cửa sổ đen, nên lỗi phải hiện bằng hộp thông báo
trap { try { Add-Content -Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'loi-mo-app.txt') -Value "$(Get-Date -Format s)  $($_.Exception.Message)  $($_.InvocationInfo.PositionMessage)" -Encoding UTF8 } catch { }; try { Add-Type -AssemblyName System.Windows.Forms; [void][System.Windows.Forms.MessageBox]::Show("Không mở được app: $($_.Exception.Message)`n`nChụp màn hình này, hoặc gửi file loi-mo-app.txt trong thư mục app.", 'Recover File') } catch { }; break }
$ProgressPreference = 'SilentlyContinue'   # thanh tiến trình làm PowerShell 5.1 tải rất chậm
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$www  = Join-Path $root 'www'
$cfgF = Join-Path $root 'cau-hinh.json'
if (-not (Test-Path $cfgF)) { throw "Thiếu cau-hinh.json cạnh launcher.ps1" }
$cfg  = Get-Content $cfgF -Raw -Encoding UTF8 | ConvertFrom-Json
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$verF = Join-Path $root 'phien-ban.txt'
function Get-LocalVer { if (Test-Path $verF) { (Get-Content $verF -Raw).Trim() } else { '0.0.0' } }
$script:token = [guid]::NewGuid().ToString('N')
$script:lastPing = Get-Date
$script:seenPing = $false
$script:thoatLuc = $null   # trang báo vừa đóng cửa sổ

function Send-Bytes($ctx, [byte[]]$bytes, $type, $code = 200) {
  $ctx.Response.StatusCode = $code; $ctx.Response.ContentType = $type
  $ctx.Response.Headers['Cache-Control'] = 'no-store'
  $ctx.Response.ContentLength64 = $bytes.Length
  $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); $ctx.Response.OutputStream.Close()
}
function Send-Text($ctx, $text, $type = 'text/plain; charset=utf-8', $code = 200) { Send-Bytes $ctx ([Text.Encoding]::UTF8.GetBytes($text)) $type $code }
function Send-Json($ctx, $obj, $code = 200) { Send-Text $ctx ($obj | ConvertTo-Json -Depth 6 -Compress) 'application/json; charset=utf-8' $code }

# ---- Cập nhật từ GitHub: chỉ host raw.githubusercontent.com, kiểm SHA-256 từng file ----
function Update-App([int]$cho = 25) {
  try { return (Update-AppLoi $cho) }
  catch { return @{ thongBao = "Chưa cập nhật được (không đổi gì). Lỗi Windows báo: $($_.Exception.Message)"; canTaiLai = $false } }
}
function Update-AppLoi([int]$cho) {
  $base = $cfg.nguon.TrimEnd('/') + '/'
  $uri = [Uri]$base
  if ($uri.Host -ne 'raw.githubusercontent.com') { return @{ thongBao = 'Nguồn cập nhật phải là raw.githubusercontent.com'; canTaiLai = $false } }
  try { $man = (Invoke-WebRequest -UseBasicParsing -Uri ($base + 'capnhat.json') -TimeoutSec $cho).Content | ConvertFrom-Json }
  catch { return @{ thongBao = "Không tải được danh sách cập nhật từ GitHub. Lỗi Windows báo: $($_.Exception.Message)"; canTaiLai = $false } }
  $cur = Get-LocalVer
  if ([version]$man.phienBan -le [version]$cur) { return @{ thongBao = "Đang là bản mới nhất ($cur)."; canTaiLai = $false } }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('kp-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $tmp | Out-Null
  $got = @()
  foreach ($f in $man.files) {
    $rel = [string]$f.duongDan
    if ($rel -match '\.\.' -or $rel -match '^[/\\]' -or $rel -notmatch '^[\w\-./]+$') { continue }
    $dst = Join-Path $tmp ($rel -replace '/', '_')
    Invoke-WebRequest -UseBasicParsing -Uri ($base + $rel) -OutFile $dst -TimeoutSec 60
    $sha = (Get-FileHash -Algorithm SHA256 -Path $dst).Hash.ToLower()
    if ($sha -ne ([string]$f.sha256).ToLower()) { Remove-Item $tmp -Recurse -Force; return @{ thongBao = "Tệp $rel tải về bị sai mã SHA-256, đã hủy cập nhật (không đổi gì)."; canTaiLai = $false } }
    # trình mở mới phải đọc được trên máy này thì mới nhận, tránh tự cập nhật thành bản không mở được
    if ($rel -eq 'windows/launcher.ps1') {
      $loi = $null; $tk = $null
      [void][System.Management.Automation.Language.Parser]::ParseFile($dst, [ref]$tk, [ref]$loi)
      if ($loi.Count) { Remove-Item $tmp -Recurse -Force; return @{ thongBao = 'Bản mới có lỗi ở phần mở app, đã hủy cập nhật (không đổi gì).'; canTaiLai = $false } }
    }
    $got += @{ rel = $rel; path = $dst }
  }
  New-Item -ItemType Directory -Path $www -Force | Out-Null
  foreach ($g in $got) {
    switch -Wildcard ($g.rel) {
      'dist/*'                  { Copy-Item $g.path (Join-Path $www (Split-Path $g.rel -Leaf)) -Force }
      'windows/launcher.ps1'    { Copy-Item $g.path (Join-Path $root 'launcher.ps1.moi') -Force }
      'HUONG-DAN.txt'           { Copy-Item $g.path (Join-Path $root 'HUONG-DAN.txt') -Force }
      'windows/KhoiPhucFile.bat' { Copy-Item $g.path (Join-Path $root 'KhoiPhucFile.bat') -Force }
      'windows/Chay-voi-quyen-Quan-tri.bat' { Copy-Item $g.path (Join-Path $root 'Chay-voi-quyen-Quan-tri.bat') -Force }
      default                   { }
    }
  }
  Set-Content -Path $verF -Value $man.phienBan -Encoding ASCII
  Remove-Item $tmp -Recurse -Force
  return @{ thongBao = "Đã cập nhật lên bản $($man.phienBan). Trang sẽ tự tải lại. (Nếu phần mở app có đổi thì dùng từ lần mở sau.)"; canTaiLai = $true }
}

# ---- Tự cập nhật khi mở. Lỗi gì cũng bỏ qua để app vẫn mở. ----
if (-not $env:KP_DA_CAP_NHAT) {
  try {
    Write-Host 'Đang kiểm tra bản mới...'
    $kq = Update-App 6
    Write-Host $kq.thongBao
    $moi = Join-Path $root 'launcher.ps1.moi'
    if (Test-Path $moi) {
      # PowerShell đã đọc hết file này vào bộ nhớ nên thay được ngay, rồi chạy bản mới
      Copy-Item (Join-Path $root 'launcher.ps1') (Join-Path $root 'launcher.ps1.cu') -Force
      Move-Item $moi (Join-Path $root 'launcher.ps1') -Force
      $env:KP_DA_CAP_NHAT = '1'
    }
  } catch { Write-Host "Chưa cập nhật được, mở bản đang có. ($($_.Exception.Message))" }
  if ($env:KP_DA_CAP_NHAT) { try { & (Join-Path $root 'launcher.ps1') } finally { $env:KP_DA_CAP_NHAT = $null }; return }
}

# ---- Thông tin hệ thống: CHỈ ĐỌC ----
function Get-SystemInfo {
  $o = New-Object System.Text.StringBuilder
  function Add($t) { [void]$o.AppendLine($t) }
  function Try-Run($title, [scriptblock]$sb) { Add "== $title =="; try { Add ((& $sb | Out-String).TrimEnd()) } catch { Add "(không đọc được: $($_.Exception.Message))" }; Add '' }
  Try-Run 'Ổ cứng vật lý (tình trạng)' { Get-PhysicalDisk | Select-Object FriendlyName, MediaType, BusType, HealthStatus, OperationalStatus, @{n='GB';e={[math]::Round($_.Size/1GB,1)}} | Format-Table -AutoSize }
  Try-Run 'Độ mòn, nhiệt độ, lỗi đọc/ghi (S.M.A.R.T. cơ bản)' { Get-PhysicalDisk | ForEach-Object { $r = $_ | Get-StorageReliabilityCounter; [pscustomobject]@{ Disk = $_.FriendlyName; NhietDo = $r.Temperature; MonPhanTram = $r.Wear; LoiDoc = $r.ReadErrorsTotal; LoiGhi = $r.WriteErrorsTotal; GioChay = $r.PowerOnHours } } | Format-Table -AutoSize }
  Try-Run 'Phân vùng / ổ logic' { Get-Volume | Select-Object DriveLetter, FileSystemLabel, FileSystem, HealthStatus, @{n='DungLuongGB';e={[math]::Round($_.Size/1GB,1)}}, @{n='ConTrongGB';e={[math]::Round($_.SizeRemaining/1GB,1)}} | Format-Table -AutoSize }
  Try-Run 'Ổ RAW / mất hệ tệp (FileSystem rỗng)' { Get-Volume | Where-Object { -not $_.FileSystem -and $_.Size -gt 0 } | Format-Table -AutoSize }
  Try-Run 'Liên kết mở file (mất liên kết thì mở trắng/không mở)' { foreach ($e in '.pdf','.docx','.xlsx','.pptx','.dwg','.skp','.rvt','.psd','.jpg','.png','.dxf') { $a = (cmd /c "assoc $e" 2>&1); $ft = if ($a -match '=(.+)$') { (cmd /c "ftype $($Matches[1])" 2>&1) } else { '(chưa gán)' }; "$e  $a  |  $ft" } }
  Add 'Gợi ý: nếu ổ báo "Warning/Unhealthy", nhiều LoiDoc, hoặc FileSystem rỗng (RAW) thì NGỪNG dùng ổ, tạo ảnh ổ bằng ddrescue/DiskGenius rồi mới khôi phục trên bản ảnh.'
  $o.ToString()
}


# ---- Đọc ổ thật: CHỈ ĐỌC (FileAccess.Read), cần quyền Quản trị. Chỉ nhận PhysicalDriveN hoặc ký tự ổ ----
function Get-Disks {
  $l = @()
  try { foreach ($d in Get-PhysicalDisk) { $l += @{ dev = "PhysicalDrive$($d.DeviceId)"; ten = [string]$d.FriendlyName; size = [int64]$d.Size } } } catch { }
  try { foreach ($v in (Get-Volume | Where-Object { $_.DriveLetter })) { $l += @{ dev = "$($v.DriveLetter):"; ten = ("Ổ " + $v.DriveLetter + ": " + $v.FileSystemLabel); size = [int64]$v.Size } } } catch { }
  return $l   # KHÔNG dùng ",$l": nơi gọi đã bọc @(), thêm dấu phẩy là thành mảng lồng mảng (trang hiện "undefined")
}
# Đang chạy với quyền Quản trị hay không (đọc ổ thật bắt buộc phải có)
function Test-QuanTri { try { return ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) } catch { return $false } }
# .NET Framework (PowerShell 5.1) không cho FileStream mở thẳng ổ đĩa, nên phải gọi CreateFile của Windows (quyền ĐỌC).
Add-Type -Namespace Kp -Name O -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("kernel32.dll", SetLastError = true, CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
public static extern Microsoft.Win32.SafeHandles.SafeFileHandle CreateFileW(string name, uint access, uint share, System.IntPtr sec, uint disposition, uint flags, System.IntPtr template);
'@
function Read-Raw([string]$dev, [int64]$off, [int]$len) {
  if ($dev -notmatch '^(PhysicalDrive\d{1,2}|[A-Za-z]:)$') { throw 'thiết bị không hợp lệ' }
  if ($len -lt 1 -or $len -gt 16777216 -or $off -lt 0) { throw 'tham số sai' }
  $a = $off - ($off % 4096); $n = [int]([math]::Ceiling(($off + $len - $a) / 4096.0)) * 4096
  try {
    # 0x80000000 = GENERIC_READ (chỉ đọc); 3 = cho phép chia sẻ đọc/ghi với Windows; 3 = OPEN_EXISTING
    $h = [Kp.O]::CreateFileW(('\\.\' + $dev), [uint32]2147483648, 3, [IntPtr]::Zero, 3, 0, [IntPtr]::Zero)
    if ($h.IsInvalid) { throw (New-Object ComponentModel.Win32Exception([Runtime.InteropServices.Marshal]::GetLastWin32Error())) }
    $fs = New-Object IO.FileStream($h, [IO.FileAccess]::Read, 4096)
  }
  catch { throw 'Không mở được ổ để đọc. Cần quyền Quản trị: đóng app rồi bấm đôi Chay-voi-quyen-Quan-tri.bat (Windows sẽ hỏi Yes/No). App chỉ ĐỌC ổ, không ghi gì. (chi tiết: ' + $_.Exception.Message + ')' }
  try { [void]$fs.Seek($a, [IO.SeekOrigin]::Begin); $buf = New-Object byte[] $n; $got = 0; while ($got -lt $n) { $r = $fs.Read($buf, $got, $n - $got); if ($r -le 0) { break }; $got += $r } } finally { $fs.Dispose() }
  $start = [int]($off - $a); $avail = [math]::Max(0, [math]::Min($len, $got - $start)); $out = New-Object byte[] $avail
  if ($avail -gt 0) { [Array]::Copy($buf, $start, $out, 0, $avail) }
  return ,$out
}

# ---- Lối tắt có biểu tượng trên Desktop (tạo MỘT lần; bạn bỏ đi thì app không tạo lại) ----
function New-LoiTat {
  $da = Join-Path $root 'da-tao-loi-tat.txt'
  if ($env:OS -ne 'Windows_NT' -or (Test-Path $da) -or ($root -like "$env:TEMP*")) { return }
  try {
    $ico = Join-Path $www 'app.ico'; if (-not (Test-Path $ico)) { return }
    $lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Recover File - Nho Phuc.lnk'
    if (-not (Test-Path $lnk)) {
      $s = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
      # conhost: để tham số ẩn cửa sổ có tác dụng cả trên Windows 11
      $s.TargetPath = Join-Path $env:SystemRoot 'System32\conhost.exe'
      $s.Arguments = 'powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $root 'launcher.ps1') + '"'
      $s.WorkingDirectory = $root; $s.IconLocation = $ico; $s.WindowStyle = 7; $s.Description = 'Recover File van nang - Nho Phuc'
      $s.Save()
    }
    Set-Content -Path $da -Value $lnk -Encoding UTF8
    Write-Host 'Đã tạo biểu tượng "Recover File - Nho Phuc" trên Desktop: lần sau bấm vào đó là mở.'
  } catch { Write-Host "Chưa tạo được lối tắt ($($_.Exception.Message))" }
}
New-LoiTat

# ---- Máy chủ cục bộ ----
$port = 0; $listener = $null
$may = '127.0.0.1'
foreach ($h in '127.0.0.1', 'localhost') { foreach ($p in 17890..17909) { try { $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://${h}:$p/"); $l.Start(); $listener = $l; $port = $p; $may = $h; break } catch { } }; if ($listener) { break } }
if (-not $listener) { throw 'Không mở được cổng cục bộ 17890-17909.' }
$url = "http://${may}:$port/"
function Open-App {
  $cands = @("$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe")
  foreach ($c in $cands) { if (Test-Path $c) { Start-Process $c -ArgumentList "--app=$url", "--user-data-dir=`"$env:TEMP\kp-hoso$(if (Test-QuanTri) { '-qt' })`"", '--no-first-run' ; return } }
  try { Start-Process $url } catch { Write-Host "Không tự mở được trình duyệt. Hãy mở Edge/Chrome và vào: $url" }
}
Open-App
Write-Host "Recover File vạn năng – Nho Phúc đang chạy ở $url (đóng cửa sổ app thì phần chạy nền tự thoát)."
$mime = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.txt' = 'text/plain; charset=utf-8' }
while ($listener.IsListening) {
  $async = $listener.BeginGetContext($null, $null)
  while (-not $async.AsyncWaitHandle.WaitOne(1000)) {
    # Edge/Chrome hãm đồng hồ khi cửa sổ bị thu nhỏ (còn 1 lần/phút) nên KHÔNG được tắt chỉ vì vài chục giây im lặng.
    # Tắt khi trang báo đã đóng cửa sổ (chờ 10 giây phòng tải lại trang), hoặc im hẳn 12 giờ.
    if ($script:thoatLuc -and ((Get-Date) - $script:thoatLuc).TotalSeconds -gt 10) { $listener.Stop(); return }
    if ($script:seenPing -and ((Get-Date) - $script:lastPing).TotalHours -gt 12) { $listener.Stop(); return }
    if (-not $script:seenPing -and ((Get-Date) - $script:lastPing).TotalSeconds -gt 180) { $listener.Stop(); return }
  }
  $ctx = $listener.EndGetContext($async)
  try {
    $path = $ctx.Request.Url.AbsolutePath
    $hostOk = $ctx.Request.IsLocal -and $ctx.Request.Url.Host -eq $may
    if (-not $hostOk) { Send-Text $ctx 'cấm' 'text/plain; charset=utf-8' 403; continue }
    if ($path -eq '/api/ping') { $script:lastPing = Get-Date; $script:seenPing = $true; $script:thoatLuc = $null; Send-Json $ctx @{ app = $true; version = (Get-LocalVer); token = $script:token; quanTri = (Test-QuanTri) }; continue }
    if ($path -eq '/api/thoat') { if ($ctx.Request.QueryString['t'] -eq $script:token) { $script:thoatLuc = Get-Date }; Send-Text $ctx 'ok'; continue }
    if ($path -like '/api/*') {
      if ($ctx.Request.Headers['X-KP-Token'] -ne $script:token) { Send-Text $ctx 'sai mã' 'text/plain; charset=utf-8' 403; continue }
      if ($path -eq '/api/update' -and $ctx.Request.HttpMethod -eq 'POST') { Send-Json $ctx (Update-App); continue }
      if ($path -eq '/api/he-thong') { Send-Text $ctx (Get-SystemInfo); continue }
      if ($path -eq '/api/o-dia') { Send-Text $ctx ((ConvertTo-Json -InputObject @(Get-Disks) -Depth 4 -Compress)) 'application/json; charset=utf-8'; continue }
      if ($path -eq '/api/quan-tri' -and $ctx.Request.HttpMethod -eq 'POST') {
        try { Start-Process -FilePath (Join-Path $root 'Chay-voi-quyen-Quan-tri.bat') -Verb RunAs; Send-Json $ctx @{ ok = $true; thongBao = 'Đang mở cửa sổ app mới có quyền Quản trị. Dùng cửa sổ mới, đóng cửa sổ này.' } }
        catch { Send-Json $ctx @{ ok = $false; thongBao = 'Chưa mở được (có thể bạn đã bấm No). Bấm lại và chọn Yes, hoặc bấm đôi file Chay-voi-quyen-Quan-tri.bat trong thư mục app.' } }
        continue
      }
      if ($path -eq '/api/doc') { $q = $ctx.Request.QueryString; Send-Bytes $ctx (Read-Raw ([string]$q['d']) ([int64]$q['off']) ([int]$q['len'])) 'application/octet-stream'; continue }
      Send-Text $ctx 'không có' 'text/plain; charset=utf-8' 404; continue
    }
    if ($path -eq '/hinh-nen') {   # ảnh nền riêng: bỏ file hinh-nen.jpg hoặc .png vào thư mục app
      $anh = @('hinh-nen.jpg', 'hinh-nen.png') | ForEach-Object { Join-Path $root $_ } | Where-Object { Test-Path $_ } | Select-Object -First 1
      if ($anh) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($anh)) $(if ($anh -like '*.png') { 'image/png' } else { 'image/jpeg' }) } else { Send-Text $ctx 'không thấy' 'text/plain; charset=utf-8' 404 }
      continue
    }
    $rel = if ($path -eq '/') { 'index.html' } else { $path.TrimStart('/') }
    if ($rel -match '\.\.' -or $rel -match '[\\:]') { Send-Text $ctx 'cấm' 'text/plain; charset=utf-8' 403; continue }
    $fp = Join-Path $www $rel; $ext = [IO.Path]::GetExtension($fp).ToLower()
    if ((Test-Path $fp -PathType Leaf) -and $mime.ContainsKey($ext)) { Send-Bytes $ctx ([IO.File]::ReadAllBytes($fp)) $mime[$ext] } else { Send-Text $ctx 'không thấy' 'text/plain; charset=utf-8' 404 }
  } catch { try { Send-Text $ctx ('lỗi: ' + $_.Exception.Message) 'text/plain; charset=utf-8' 500 } catch { } }
}

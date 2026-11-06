[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13
$url = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.7/VoiceStudio-0.5.7-win-x64.exe'
$outPath = Join-Path $env:TEMP 'VoiceStudio-0.5.7-win-x64.exe'
$expectedHash = '76C6385D404AE9F11B9E47D42996432EA4CD6C065AFB06718C4842B39020CD80'

Write-Host "Target file: $outPath"
$needDownload = $true
if (Test-Path $outPath) {
    $existing = (Get-FileHash -Path $outPath -Algorithm SHA256).Hash.ToUpper()
    if ($existing -eq $expectedHash) {
        Write-Host "Installer already exists and checksum is verified!"
        $needDownload = $false
    } else {
        Write-Host "Existing file has incorrect checksum ($existing). Removing..."
        Remove-Item $outPath -Force -ErrorAction SilentlyContinue
    }
}

if ($needDownload) {
    Write-Host "Downloading VoiceStudio 0.5.7 (222 MB) via System.Net.WebClient..."
    $wc = New-Object System.Net.WebClient
    $wc.Headers.Add('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
    $wc.DownloadFile($url, $outPath)
    Write-Host "Download complete. File size: $((Get-Item $outPath).Length / 1MB) MB"
}

Write-Host "Verifying SHA256..."
$actualHash = (Get-FileHash -Path $outPath -Algorithm SHA256).Hash.ToUpper()
if ($actualHash -ne $expectedHash) {
    throw "Checksum mismatch! Expected: $expectedHash, Actual: $actualHash"
}
Write-Host "Checksum MATCHED: $actualHash"

Write-Host "Starting silent installation..."
$proc = Start-Process -FilePath $outPath -ArgumentList "/S" -Wait -PassThru
Write-Host "Installer finished with exit code: $($proc.ExitCode)"

$installedExe = Join-Path $env:LOCALAPPDATA 'Programs\VoiceStudio\VoiceStudio.exe'
if (Test-Path $installedExe) {
    Write-Host "SUCCESS: VoiceStudio installed at: $installedExe"
} else {
    $found = Get-ChildItem "$env:LOCALAPPDATA\Programs" -Filter "VoiceStudio.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) {
        Write-Host "SUCCESS: Found VoiceStudio at: $($found.FullName)"
    } else {
        Write-Host "Check desktop / start menu for VoiceStudio."
    }
}

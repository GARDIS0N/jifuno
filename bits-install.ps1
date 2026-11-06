[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13
$initialUrl = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.7/VoiceStudio-0.5.7-win-x64.exe'
$outPath = Join-Path $env:TEMP 'VoiceStudio-0.5.7-win-x64.exe'
$expectedHash = '76C6385D404AE9F11B9E47D42996432EA4CD6C065AFB06718C4842B39020CD80'
$expectedSize = 222263756

Write-Host "Target: $outPath"

$skipDownload = $false
if (Test-Path $outPath) {
    $item = Get-Item $outPath
    Write-Host "Found existing file ($($item.Length) bytes)..."
    if ($item.Length -eq $expectedSize) {
        $hash = (Get-FileHash -Path $outPath -Algorithm SHA256).Hash.ToUpper()
        if ($hash -eq $expectedHash) {
            Write-Host "File is already completely downloaded and verified!"
            $skipDownload = $true
        } else {
            Remove-Item $outPath -Force -ErrorAction SilentlyContinue
        }
    } else {
        Write-Host "File size ($($item.Length)) does not match expected $expectedSize bytes. Removing incomplete file..."
        Remove-Item $outPath -Force -ErrorAction SilentlyContinue
    }
}

if (-not $skipDownload) {
    Write-Host "Resolving final download URL from GitHub..."
    $req = [System.Net.HttpWebRequest]::Create($initialUrl)
    $req.AllowAutoRedirect = $true
    $res = $req.GetResponse()
    $downloadUrl = $res.ResponseUri.AbsoluteUri
    $res.Close()
    Write-Host "Direct URL resolved: $($downloadUrl.Substring(0, [Math]::Min(60, $downloadUrl.Length)))..."

    Write-Host "Starting resilient BITS transfer (222 MB)..."
    Import-Module BitsTransfer
    Start-BitsTransfer -Source $downloadUrl -Destination $outPath -DisplayName "VoiceStudio Installer" -Priority Foreground -RetryInterval 60 -RetryTimeout 3600
    Write-Host "BITS transfer complete!"
}

Write-Host "Verifying SHA256 checksum..."
$finalHash = (Get-FileHash -Path $outPath -Algorithm SHA256).Hash.ToUpper()
if ($finalHash -ne $expectedHash) {
    throw "Checksum mismatch! Expected: $expectedHash, Actual: $finalHash"
}
Write-Host "Checksum MATCHED: $finalHash"

Write-Host "Running silent installer..."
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
        Write-Host "Check Start Menu or Desktop for VoiceStudio."
    }
}

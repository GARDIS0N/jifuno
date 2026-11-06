[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13
$url = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.7/VoiceStudio-0.5.7-win-x64.exe'
$outPath = Join-Path $env:TEMP 'VoiceStudio-0.5.7-win-x64.exe'
$expectedHash = '76C6385D404AE9F11B9E47D42996432EA4CD6C065AFB06718C4842B39020CD80'
$expectedSize = 222263756

function Download-WithResume([string]$sourceUrl, [string]$destination, [long]$targetSize) {
    $buffer = New-Object byte[] 65536
    $maxAttempts = 20
    $attempt = 0
    
    while ($attempt -lt $maxAttempts) {
        $attempt++
        $currentLength = 0
        if (Test-Path $destination) {
            $currentLength = (Get-Item $destination).Length
        }
        
        if ($currentLength -ge $targetSize) {
            Write-Host "Target size reached: $currentLength bytes."
            break
        }
        
        Write-Host "Attempt #$attempt - Resuming from $([Math]::Round($currentLength / 1MB, 2)) MB / $([Math]::Round($targetSize / 1MB, 2)) MB..."
        
        try {
            $req = [System.Net.HttpWebRequest]::Create($sourceUrl)
            $req.AllowAutoRedirect = $true
            $req.Timeout = 120000
            $req.ReadWriteTimeout = 120000
            $req.UserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            
            if ($currentLength -gt 0) {
                $req.AddRange([int64]$currentLength)
            }
            
            $resp = $req.GetResponse()
            $stream = $resp.GetResponseStream()
            $fileMode = if ($currentLength -gt 0) { [System.IO.FileMode]::Append } else { [System.IO.FileMode]::Create }
            $fileStream = New-Object System.IO.FileStream($destination, $fileMode, [System.IO.FileAccess]::Write, [System.IO.FileShare]::None)
            
            $lastReport = [DateTime]::UtcNow
            while (($bytesRead = $stream.Read($buffer, 0, $buffer.Length)) -gt 0) {
                $fileStream.Write($buffer, 0, $bytesRead)
                $currentLength += $bytesRead
                if (([DateTime]::UtcNow - $lastReport).TotalSeconds -ge 4) {
                    $lastReport = [DateTime]::UtcNow
                    $pct = [Math]::Round(($currentLength / $targetSize) * 100, 1)
                    Write-Host "Progress: $([Math]::Round($currentLength / 1MB, 1)) MB / $([Math]::Round($targetSize / 1MB, 1)) MB ($pct%)"
                }
            }
            
            $fileStream.Flush()
            $fileStream.Close()
            $stream.Close()
            $resp.Close()
            
            if ($currentLength -ge $targetSize) {
                Write-Host "Download complete: $currentLength bytes!"
                return
            }
        } catch {
            Write-Warning "Attempt $attempt network notice: $_. Retrying in 3 seconds..."
            Start-Sleep -Seconds 3
        }
    }
}

Download-WithResume -sourceUrl $url -destination $outPath -targetSize $expectedSize

Write-Host "Verifying SHA256 checksum..."
$finalHash = (Get-FileHash -Path $outPath -Algorithm SHA256).Hash.ToUpper()
if ($finalHash -ne $expectedHash) {
    throw "Checksum mismatch! Expected: $expectedHash, Actual: $finalHash"
}
Write-Host "Checksum MATCHED: $finalHash"

Write-Host "Starting silent installer..."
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
        Write-Host "Checking Start Menu or Desktop shortcuts..."
        $s = Get-ChildItem -Path "$env:USERPROFILE\Desktop", "$env:APPDATA\Microsoft\Windows\Start Menu\Programs" -Filter "*VoiceStudio*.lnk" -Recurse -ErrorAction SilentlyContinue
        if ($s) {
            Write-Host "Shortcut found: $($s.FullName)"
        }
    }
}

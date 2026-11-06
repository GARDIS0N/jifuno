$ErrorActionPreference = 'Stop'
$url = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.7/VoiceStudio-0.5.7-win-x64.exe'
$out = Join-Path $env:TEMP 'VoiceStudio-0.5.7-win-x64.exe'
$expected = '76c6385d404ae9f11b9e47d42996432ea4cd6c065afb06718c4842b39020cd80'

Write-Host "Downloading VoiceStudio 0.5.7 installer via curl..."
& curl.exe -L --fail --retry 3 --progress-bar -o $out $url

Write-Host "Verifying SHA256 checksum..."
$actual = (Get-FileHash -Path $out -Algorithm SHA256).Hash.ToLower()
if ($actual -ne $expected.ToLower()) {
    throw "Checksum mismatch! Expected: $expected, Actual: $actual"
}
Write-Host "Checksum verified: $actual"

Write-Host "Installing VoiceStudio silently..."
$proc = Start-Process -FilePath $out -ArgumentList '/S' -Wait -PassThru
Write-Host "Setup process exited with code: $($proc.ExitCode)"

$installedExe = Join-Path $env:LOCALAPPDATA 'Programs\VoiceStudio\VoiceStudio.exe'
if (Test-Path $installedExe) {
    Write-Host "VoiceStudio successfully installed at: $installedExe"
} else {
    Write-Host "Checking alternative install locations..."
    $found = Get-ChildItem -Path "$env:LOCALAPPDATA\Programs", "$env:ProgramFiles" -Filter "VoiceStudio.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($found) {
        Write-Host "VoiceStudio found at: $($found.FullName)"
    } else {
        Write-Host "Installation completed; please verify Start Menu or Desktop shortcuts."
    }
}

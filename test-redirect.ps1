[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13
$initialUrl = 'https://github.com/debpalash/VoiceStudio/releases/download/v0.5.7/VoiceStudio-0.5.7-win-x64.exe'
$req = [System.Net.HttpWebRequest]::Create($initialUrl)
$req.AllowAutoRedirect = $false
try {
    $res = $req.GetResponse()
} catch [System.Net.WebException] {
    $res = $_.Exception.Response
}
$loc = $res.Headers['Location']
$res.Close()
Write-Host "Location: $($loc.Substring(0, [Math]::Min(80, $loc.Length)))..."

# Test Range request on direct URL
$currentSize = (Get-Item "C:\Users\Admin\AppData\Local\Temp\VoiceStudio-0.5.7-win-x64.exe").Length
Write-Host "Testing Range request from offset $currentSize..."
$req2 = [System.Net.HttpWebRequest]::Create($loc)
$req2.AddRange([int64]$currentSize)
$res2 = $req2.GetResponse()
Write-Host "StatusCode: $([int]$res2.StatusCode) ($($res2.StatusCode))"
Write-Host "ContentLength: $($res2.ContentLength)"
$res2.Close()

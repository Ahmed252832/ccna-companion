param(
    [Parameter(Mandatory=$true)][string]$ProjectUrl,
    [Parameter(Mandatory=$true)][string]$PublishableKey
)

$ErrorActionPreference = 'Stop'
$url = $ProjectUrl.Trim().TrimEnd('/')
$key = $PublishableKey.Trim()
if ($url -notmatch '^https://[a-zA-Z0-9-]+\.supabase\.co$') { throw 'Enter the HTTPS Supabase project URL.' }
if ($key -match '^sb_secret_' -or $key -eq '') { throw 'Use the publishable/anon key, never a secret key.' }
if ($key -notmatch '^sb_publishable_') {
    $parts = $key.Split('.')
    if ($parts.Count -ne 3) { throw 'The key is not a publishable key or legacy anon JWT.' }
    $payload = $parts[1].Replace('-', '+').Replace('_', '/')
    $payload += '=' * ((4 - $payload.Length % 4) % 4)
    try { $role = ([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($payload)) | ConvertFrom-Json).role }
    catch { throw 'Could not verify the legacy anon key.' }
    if ($role -ne 'anon') { throw 'The legacy key must have the anon role.' }
}

$config = @{supabaseUrl=$url; publishableKey=$key} | ConvertTo-Json -Compress
$webPath = Join-Path $PSScriptRoot 'dist\cloud-config.js'
$androidPath = Join-Path $PSScriptRoot '..\ccna-companion\app\src\main\assets\cloud.json'
if (-not (Test-Path -LiteralPath $webPath) -or -not (Test-Path -LiteralPath $androidPath)) { throw 'Expected web or Android project files were not found.' }
Set-Content -LiteralPath $webPath -Value "window.CCNA_CLOUD_CONFIG = $config;" -Encoding utf8
Set-Content -LiteralPath $androidPath -Value $config -Encoding utf8
$zip = Join-Path $PSScriptRoot 'ccna-companion-site.zip'
Compress-Archive -Path (Join-Path $PSScriptRoot 'dist\*') -DestinationPath $zip -Force
Write-Output "Configured browser and Android clients. Rebuilt $zip. Redeploy dist/ to Vercel and rebuild the Android APK."

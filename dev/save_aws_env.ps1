# Saves the AWS credentials currently set in THIS PowerShell window into .env (gitignored),
# so scripts and Claude can call Bedrock without the keys being pasted again.
# Usage: paste the "Windows (PowerShell)" block from Workshop Studio, then run:  .\save_aws_env.ps1
$envFile = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'  # repo root
# Easiest path: just click the copy icon in Workshop Studio, then run this script. It reads the block from the clipboard.
$clip = (Get-Clipboard -Raw) -as [string]
if ($clip -and $clip -match 'AWS_SESSION_TOKEN') {
    foreach ($m in [regex]::Matches($clip, '\$Env:(AWS_[A-Z_]+)\s*=\s*"([^"]+)"', 'IgnoreCase')) {
        Set-Item -Path ("Env:" + $m.Groups[1].Value.ToUpper()) -Value $m.Groups[2].Value
    }
}
if (-not $Env:AWS_ACCESS_KEY_ID -or -not $Env:AWS_SECRET_ACCESS_KEY -or -not $Env:AWS_SESSION_TOKEN) {
    Write-Host 'No AWS credentials in this window. Paste the Workshop Studio PowerShell block first.' -ForegroundColor Red
    exit 1
}
$region = if ($Env:AWS_DEFAULT_REGION) { $Env:AWS_DEFAULT_REGION } else { 'us-west-2' }
$model = 'us.anthropic.claude-haiku-5-5'
if (Test-Path $envFile) {
    $old = Get-Content $envFile | Where-Object { $_ -match '^BEDROCK_MODEL_ID=(.+)$' } | Select-Object -First 1
    if ($old) { $model = $old.Split('=', 2)[1] }
}
$lines = @(
    "AWS_ACCESS_KEY_ID=$($Env:AWS_ACCESS_KEY_ID)",
    "AWS_SECRET_ACCESS_KEY=$($Env:AWS_SECRET_ACCESS_KEY)",
    "AWS_SESSION_TOKEN=$($Env:AWS_SESSION_TOKEN)",
    "AWS_DEFAULT_REGION=$region",
    "BEDROCK_MODEL_ID=$model",
    "SAVED_AT=$(Get-Date -Format s)"
)
[System.IO.File]::WriteAllLines($envFile, $lines)
Write-Host "Saved AWS credentials to .env (region $region, model $model). Do not commit this file." -ForegroundColor Green

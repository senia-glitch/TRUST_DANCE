# Starts the TrustDans backend for local development:
# PostgreSQL container -> reviewed migrations -> API on http://127.0.0.1:8010
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    Write-Error 'Не найдено окружение backend\.venv. Создайте его по инструкции из README.md.'
}
if (-not (Test-Path (Join-Path $PSScriptRoot '.env'))) {
    & $python -m scripts.configure
}

docker compose up -d db --wait
if ($LASTEXITCODE -ne 0) { Write-Error 'Не удалось запустить PostgreSQL. Проверьте, что Docker Desktop запущен.' }

& $python -m scripts.migrate --database trustdans
if ($LASTEXITCODE -ne 0) { Write-Error 'Миграции не применены.' }

$env:FAT_HOST = '127.0.0.1'
$env:FAT_PORT = '8010'
& $python -m app.main

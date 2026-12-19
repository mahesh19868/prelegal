# Build and start Prelegal in Docker at http://localhost:8000
Set-Location (Join-Path $PSScriptRoot "..")
docker build -t prelegal .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
docker rm -f prelegal *> $null
docker run -d --name prelegal --env-file .env -p 8000:8000 prelegal
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output "Prelegal is running at http://localhost:8000"

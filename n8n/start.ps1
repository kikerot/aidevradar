$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Test-DockerReady {
    docker info --format "{{.ServerVersion}}" 2>$null | Out-Null
    return $LASTEXITCODE -eq 0
}

if (-not (Test-DockerReady)) {
    $dockerDesktop = @(
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
        "$env:LocalAppData\Docker\Docker Desktop.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if (-not $dockerDesktop) {
        throw "Docker Desktop no esta instalado. Instala Docker Desktop y vuelve a ejecutar este script."
    }

    Write-Host "Arrancando Docker Desktop..."
    Start-Process $dockerDesktop
    $deadline = (Get-Date).AddMinutes(5)
    do {
        Start-Sleep -Seconds 5
        if (Test-DockerReady) { break }
        if ((Get-Date) -gt $deadline) {
            throw "Docker Desktop no respondio. Abrelo a mano y vuelve a ejecutar n8n\start.ps1."
        }
    } while ($true)
}

Write-Host "Levantando n8n..."
docker compose up -d --wait

Write-Host "Importando workflows del radar..."
docker compose exec -u node n8n n8n import:workflow --input=/workflows/ai-radar-github-collector.json
docker compose exec -u node n8n n8n import:workflow --input=/workflows/ai-radar-skills-collector.json
docker compose exec -u node n8n n8n import:workflow --input=/workflows/ai-radar-mcp-collector.json
docker compose exec -u node n8n n8n import:workflow --input=/workflows/ai-radar-llm-collector.json
docker compose exec -u node n8n n8n import:workflow --input=/workflows/ai-radar-daily-builder.json

Write-Host ""
Write-Host "n8n listo en http://localhost:5678"
Write-Host "1. Crea la cuenta owner (solo la primera vez)."
Write-Host "2. Crea las credenciales GitHub Token y Supabase Radar (nota del workflow GitHub)."
Write-Host "3. Despliega ai-radar-skills-api en Vercel, activa OIDC y pon SKILLS_PROXY_URL en .env."
Write-Host "4. OpenRouter es publico; opcional: Header Auth OpenRouter API si hay rate limit."
Write-Host "5. Test: collectors y despues AI Radar — Daily Builder (07:30, editor Gemini 2.5 Flash)."
Write-Host "6. Web publica: cd ai-development-radar && npm run dev -> http://localhost:3000"

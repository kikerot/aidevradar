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

Write-Host "Levantando Postgres + n8n..."
docker compose up -d --wait

Write-Host "Importando credenciales (Radar Postgres + tokens del .env)..."
& "$PSScriptRoot\bootstrap-credentials.ps1"

Write-Host "Importando workflows del radar..."
$workflows = @(
    "ai-radar-github-collector.json",
    "ai-radar-skills-collector.json",
    "ai-radar-mcp-collector.json",
    "ai-radar-llm-collector.json",
    "ai-radar-youtube-collector.json",
    "ai-radar-tools-monitor.json",
    "ai-radar-tools-discovery.json",
    "ai-radar-daily-builder.json",
    "ai-radar-developer-news-collector.json",
    "ai-radar-news-signal-refresh.json"
)
foreach ($file in $workflows) {
    docker compose exec -u node n8n n8n import:workflow --input="/workflows/$file"
}

Write-Host ""
Write-Host "Postgres + n8n listos."
Write-Host "  Postgres: 127.0.0.1:55432  (db/user=radar, password en .env o radar_dev_password)"
Write-Host "  n8n:      http://localhost:5678"
Write-Host "1. Crea la cuenta owner (solo la primera vez)."
Write-Host "2. Credencial Radar Postgres ya importada (host=postgres). Activa/ejecuta collectors a mano."
Write-Host "3. Si falta GROQ_API_KEY en .env, anade Groq en n8n o en .env y re-ejecuta bootstrap-credentials.ps1."
Write-Host "4. Skills collector: despliega ai-development-radar en Vercel (OIDC), RADAR_PROXY_SECRET + SKILLS_PROXY_URL en .env."
Write-Host "5. YouTube/Gemini: YOUTUBE_API_KEY y GEMINI_API_KEY en .env. Nunca NEXT_PUBLIC_."
Write-Host "6. Web: DATABASE_URL en ai-development-radar/.env.local y npm run dev."
Write-Host "7. Test collectors y Daily Builder."
Write-Host ""
Write-Host "AVISO: no uses 'docker compose down -v' salvo que quieras borrar workflows y la BD."
Write-Host "Para wipe solo de schema: docker volume rm n8n_postgres_data (deja n8n_data intacto)."

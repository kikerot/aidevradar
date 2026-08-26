# Seeds n8n credentials from root .env (decrypted import → re-encrypted by instance).
# Requires containers up. Idempotent: re-import overwrites by id.
$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent
Set-Location $Root

function Get-DotEnv([string]$Path) {
    $map = @{}
    if (-not (Test-Path $Path)) { return $map }
    Get-Content $Path | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#") -or $line -notmatch "=") { return }
        $k, $v = $line -split "=", 2
        $map[$k.Trim()] = $v.Trim().Trim('"').Trim("'")
    }
    return $map
}

$envMap = Get-DotEnv (Join-Path $Root ".env")
$db = if ($envMap["POSTGRES_DB"]) { $envMap["POSTGRES_DB"] } else { "radar" }
$user = if ($envMap["POSTGRES_USER"]) { $envMap["POSTGRES_USER"] } else { "radar" }
$pass = if ($envMap["POSTGRES_PASSWORD"]) { $envMap["POSTGRES_PASSWORD"] } else { "radar_dev_password" }

$creds = @(
    [ordered]@{
        id   = "radar-postgres-local"
        name = "Radar Postgres"
        type = "postgres"
        data = [ordered]@{
            host      = "postgres"
            port      = 5432
            database  = $db
            user      = $user
            password  = $pass
            ssl       = "disable"
            sshTunnel = $false
        }
    }
)

if ($envMap["GITHUB_TOKEN"]) {
    $creds += [ordered]@{
        id   = "b20a46ae-d529-4370-a599-7169420b2666"
        name = "GitHub Token"
        type = "httpHeaderAuth"
        data = [ordered]@{
            name  = "Authorization"
            value = "Bearer $($envMap['GITHUB_TOKEN'])"
        }
    }
}

if ($envMap["GROQ_API_KEY"]) {
    $creds += [ordered]@{
        id   = "caHhLvh7715Qtow2"
        name = "Groq account"
        type = "groqApi"
        data = [ordered]@{ apiKey = $envMap["GROQ_API_KEY"] }
    }
}

$genDir = Join-Path $PSScriptRoot ".generated"
New-Item -ItemType Directory -Force -Path $genDir | Out-Null
$credFile = Join-Path $genDir "credentials.json"
$json = $creds | ConvertTo-Json -Depth 8
[System.IO.File]::WriteAllText($credFile, $json, [System.Text.UTF8Encoding]::new($false))

docker cp $credFile radar-ai-n8n:/tmp/credentials.json | Out-Null
docker compose -f n8n/docker-compose.yml exec -u node n8n n8n import:credentials --input=/tmp/credentials.json
docker compose -f n8n/docker-compose.yml exec -u root n8n rm -f /tmp/credentials.json 2>$null | Out-Null
Remove-Item $credFile -Force -ErrorAction SilentlyContinue

Write-Host "Credenciales n8n: Radar Postgres$(if ($envMap['GITHUB_TOKEN']) { ', GitHub Token' })$(if ($envMap['GROQ_API_KEY']) { ', Groq' } else { ' (falta GROQ_API_KEY en .env)' })."

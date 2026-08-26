# Postgres en el VPS + cutover desde Supabase

## Arranque producción

```bash
# En el VPS, con .env relleno (POSTGRES_PASSWORD + DATABASE_URL apuntando a @postgres)
docker compose -f docker-compose.prod.yml up -d --build
```

Servicios:

| Servicio | Red | Puerto host |
|---|---|---|
| `postgres` | `radar` | ninguno (solo interno) |
| `web` | `radar` | vía nginx |
| `nginx` | `radar` | 80/443 |
| `n8n` | `radar` | `127.0.0.1:5678` |

`DATABASE_URL` para la web: `postgres://radar:PASSWORD@postgres:5432/radar`

`RADAR_WEB_URL` para n8n: `http://web:3000` (revalidate interno).

## Credencial n8n

`n8n/bootstrap-credentials.ps1` (lo llama `n8n/start.ps1`) importa:

- **Radar Postgres** — host `postgres`, DB/user `radar`, password de `POSTGRES_PASSWORD`
- **GitHub Token** / **Groq** si están en `.env`

Tras el primer deploy (o wipe de `n8n_data`):

```bash
# Local
.\n8n\start.ps1

# VPS — migraciones nuevas sobre un volumen ya inicializado:
bash deploy/apply-migrations.sh supabase/migrations/20260825120000_radar_items_tools.sql
# …

# Workflows (incluye Tools Monitor / Discovery; no el collector combinado):
bash deploy/vps-seed-n8n.sh
# o deploy/import-workflows.sh
```

**No uses `docker compose down -v`** salvo wipe total: borra workflows y Postgres. Para solo schema: `docker volume rm …_postgres_data`.

## Migrar datos desde Supabase Cloud

Cuando el proyecto cloud vuelva a responder:

```bash
# En una máquina con pg_dump y acceso a ambos
export SUPABASE_DB_URL='postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres'
export COMPOSE_FILE=docker-compose.prod.yml
./scripts/db-dump-restore.sh
```

Si el dump no es posible: el init de Docker ya aplicó `supabase/migrations/*`. Reejecuta los collectors; el histórico (`radar_metrics`, `radar_daily`) solo llega con el dump.

## Verificación

1. `curl -sI https://aidevradar.com` → 200
2. Home con filas (no vacía)
3. Un collector a mano en n8n
4. `SELECT public.refresh_radar_seo();` vía nodo Daily Builder o `psql`
5. Daily Builder escribe `radar_daily` y llama `/api/revalidate`

## Local

```powershell
.\n8n\start.ps1
# DATABASE_URL=postgres://radar:radar_dev_password@127.0.0.1:55432/radar
cd ai-development-radar
copy .env.example .env.local
npm run dev
```

## Cutover VPS (sin histórico Supabase)

```bash
# Tras subir código a /opt/radar-ai y configurar POSTGRES_* + DATABASE_URL=@postgres:
docker compose -f docker-compose.prod.yml up -d --build
bash deploy/vps-seed-n8n.sh          # credenciales + import (incl. Tools Monitor/Discovery)
bash deploy/vps-run-collectors.sh    # activa schedules; el kick inmediato no dispara Monitor/Discovery

# Si nginx da 502 tras recrear web: docker compose -f docker-compose.prod.yml restart nginx
# n8n UI (5678 local suele estar ocupado por n8n de desarrollo):
#   ssh -i $env:USERPROFILE\.ssh\id_rsa -o ExitOnForwardFailure=yes -L 127.0.0.1:15678:127.0.0.1:5678 root@VPS
#   Abrir http://127.0.0.1:15678  (HTTP; no uses localhost ni https — cookies de localhost:5678 chocan con el n8n local)
# Owner: /root/.n8n-owner.env en el VPS
```

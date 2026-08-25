#!/usr/bin/env bash
# Emite (o reutiliza) el certificado Let's Encrypt y activa HTTPS.
# Requisito: el A de aidevradar.com debe apuntar a este servidor.
set -euo pipefail
cd "$(dirname "$0")/.."

DOMAIN="${DOMAIN:-aidevradar.com}"
COMPOSE=(docker compose -f docker-compose.prod.yml)

echo ">> Solicitando certificado para ${DOMAIN}"
"${COMPOSE[@]}" --profile certs run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d "$DOMAIN" \
  --agree-tos \
  --register-unsafely-without-email \
  --non-interactive \
  --keep-until-expiring

cp -f deploy/nginx/ssl/https.conf deploy/nginx/conf.d/https.conf
cp -f deploy/nginx/ssl/http-redirect.conf deploy/nginx/conf.d/default.conf

echo ">> Recargando nginx"
"${COMPOSE[@]}" exec -T nginx nginx -t
"${COMPOSE[@]}" exec -T nginx nginx -s reload

echo ">> HTTPS activo en https://${DOMAIN}/"

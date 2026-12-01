# Desplegar Black Seat (PWA + API) en un VPS

Todo queda bajo **un solo dominio** con HTTPS:

```
https://app.TUDOMINIO.com        → la PWA (archivos estáticos de dist/)
https://app.TUDOMINIO.com/v1/... → black-seat-api (NestJS en 127.0.0.1:3000)
```

Como la app y la API comparten el mismo origen, no hay CORS que pelear. Caddy saca el certificado HTTPS solo, y el iPhone lo exige para instalar la PWA y para que Stripe funcione.

Lo que necesitas:
- un VPS con Ubuntu 24.04 (1 vCPU y 2 GB de RAM alcanzan);
- un dominio con acceso al DNS;
- la cuenta de Stripe en modo test.

> En los comandos, reemplaza `app.TUDOMINIO.com` y `IP_DEL_VPS` por tus valores.

---

## 0. Antes de empezar (en tu PC)

1. **Sube todo a GitHub.** El VPS clona desde ahí, así que lo que no esté en GitHub no llega.
   - `black-seat-apk` → rama `main`
   - `black-seat-api` → rama `main` (sube también los cambios de Stripe que están sin commitear)
2. **DNS:** en tu proveedor de dominio crea un registro **A** con nombre `app` que apunte a `IP_DEL_VPS`.
   Para comprobarlo: `nslookup app.TUDOMINIO.com` debe responder con la IP del VPS.
3. **Webhook de Stripe:** en Dashboard → Developers → Webhooks → *Add endpoint*:
   - URL: `https://app.TUDOMINIO.com/v1/webhooks/stripe`
   - Eventos: `payment_intent.succeeded`, `payment_intent.payment_failed`,
     `payment_intent.canceled`, `charge.refunded`
   - Copia el **Signing secret** (`whsec_...`). Lo vas a usar en el paso 4.

---

## 1. Preparar el servidor

```bash
ssh root@IP_DEL_VPS

# Usuario sin privilegios para correr la app
adduser --disabled-password --gecos "" blackseat

# Firewall: solo SSH, HTTP y HTTPS
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

# Paquetes base
apt update && apt upgrade -y
apt install -y git curl postgresql caddy

# Node 24
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
node -v   # debe decir v24.x
```

> Si `apt install caddy` no lo encuentra, instálalo con su repo oficial: https://caddyserver.com/docs/install#debian-ubuntu-raspbian

## 2. Base de datos (Postgres local, sin abrirla a internet)

```bash
DB_PASS=$(openssl rand -hex 24); echo "Guarda esta clave de la BD: $DB_PASS"
sudo -u postgres psql -c "CREATE USER black_seat WITH PASSWORD '$DB_PASS';"
sudo -u postgres psql -c "CREATE DATABASE black_seat OWNER black_seat;"
```

Postgres en Ubuntu solo escucha en `localhost` por defecto, así que no queda expuesto.

## 3. Clonar los repos

Los repos son privados, así que primero inicia sesión en GitHub desde el VPS:

```bash
apt install -y gh
sudo -iu blackseat
gh auth login          # GitHub.com → HTTPS → login con navegador o con un token
gh auth setup-git
git clone https://github.com/jorbinogales/black-seat-api.git
git clone https://github.com/jorbinogales/black-seat-apk.git
```

(Desde aquí sigues como el usuario `blackseat` hasta el paso 6.)

## 4. API: configuración

```bash
cd ~/black-seat-api
nano .env
```

Pega esto y completa los valores marcados:

```dotenv
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://black_seat:CLAVE_DE_LA_BD@localhost:5432/black_seat?schema=public

# Claves nuevas para producción (NO reutilices las de tu PC). Genera cada una con:
#   openssl rand -base64 32
DATA_ENCRYPTION_KEYS=k1:PEGA_AQUI_UNA_CLAVE
DATA_ENCRYPTION_ACTIVE_KEY=k1
BLIND_INDEX_KEY=PEGA_AQUI_OTRA_CLAVE
# Esta se genera con: openssl rand -base64 48
JWT_ACCESS_SECRET=PEGA_AQUI_EL_SECRETO_JWT
JWT_ACCESS_TTL=15m
REFRESH_TOKEN_TTL_DAYS=30

CORS_ORIGINS=https://app.TUDOMINIO.com,capacitor://localhost,https://localhost
TRUST_PROXY=1
SWAGGER_ENABLED=false
THROTTLE_TTL_MS=60000
THROTTLE_LIMIT=60
BODY_LIMIT=100kb

STRIPE_SECRET_KEY=rk_test_...        # la misma de tu .env local
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...      # el del paso 0.3
```

```bash
chmod 600 .env
```

> ⚠️ Guarda `DATA_ENCRYPTION_KEYS` y `BLIND_INDEX_KEY` en un lugar seguro, fuera del VPS. Si las pierdes, los datos cifrados de los clientes ya no se pueden leer.

## 5. API: compilar, migrar, sembrar

```bash
cd ~/black-seat-api
npm ci
npm run build
npx prisma migrate deploy     # crea las tablas
node prisma/seed.ts           # carga paquetes y centros
npm run cli:api-client -- --name pwa
```

El último comando imprime una **key** una sola vez. Cópiala: la vas a usar en el paso 7.

Si quieres un usuario administrador (te pide la contraseña en pantalla):
`npm run cli:create-admin -- --email tu@correo.com --first-name Nombre --last-name Apellido`

## 6. API: dejarla corriendo como servicio

Vuelve a `root` con `exit` y crea el servicio de systemd:

```bash
cat > /etc/systemd/system/black-seat-api.service <<'EOF'
[Unit]
Description=Black Seat API
After=network.target postgresql.service

[Service]
User=blackseat
WorkingDirectory=/home/blackseat/black-seat-api
ExecStart=/usr/bin/node dist/main
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now black-seat-api
systemctl status black-seat-api      # debe decir "active (running)"
journalctl -u black-seat-api -f      # logs en vivo (Ctrl+C para salir)
```

## 7. PWA: compilar

```bash
sudo -iu blackseat
cd ~/black-seat-apk
cat > .env.local <<'EOF'
VITE_API_URL=https://app.TUDOMINIO.com
VITE_API_KEY=LA_KEY_DEL_PASO_5
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
EOF
npm ci
npm run build          # genera dist/
exit
```

## 8. Caddy: HTTPS + servir la PWA + proxy a la API

```bash
chmod 755 /home/blackseat      # para que Caddy pueda leer dist/
cat > /etc/caddy/Caddyfile <<'EOF'
app.TUDOMINIO.com {
	encode zstd gzip

	handle /v1/* {
		reverse_proxy 127.0.0.1:3000
	}

	handle {
		root * /home/blackseat/black-seat-apk/dist
		try_files {path} /index.html
		file_server
	}
}
EOF
systemctl reload caddy
```

## 9. Probar

- En tu PC: `curl -I https://app.TUDOMINIO.com` debe responder `200`.
- En el iPhone, abre **Safari** en `https://app.TUDOMINIO.com` y entra con tu cuenta.
- Luego toca **Compartir → Agregar a pantalla de inicio**. Queda el ícono "BS" y la app abre a pantalla completa.
- Haz un pago de prueba con la tarjeta `4242 4242 4242 4242`. En Stripe → Webhooks el evento debe salir con **200**.

---

## Actualizar después de un cambio

```bash
ssh root@IP_DEL_VPS
sudo -iu blackseat

# API
cd ~/black-seat-api && git pull && npm ci && npm run build && npx prisma migrate deploy
exit
systemctl restart black-seat-api

# PWA (no hace falta reiniciar nada: Caddy sirve los archivos nuevos)
sudo -iu blackseat
cd ~/black-seat-apk && git pull && npm ci && npm run build
```

## Si algo falla

| Síntoma | Dónde mirar |
|---|---|
| La página no carga o el certificado falla | `journalctl -u caddy -e`. Revisa que el DNS apunte al VPS y que los puertos 80/443 estén abiertos |
| La app abre pero el login falla | `journalctl -u black-seat-api -e`. Revisa `VITE_API_URL` y `VITE_API_KEY`, y recompila la PWA |
| La API no arranca | Los logs dicen qué variable de `.env` está mal |
| El pago queda pendiente | Stripe → Webhooks → el endpoint → revisa los intentos fallidos y el `whsec_` |

## Respaldo de la base de datos (recomendado)

```bash
# Como root: respaldo diario a las 3am, guarda los últimos 14 días
mkdir -p /var/backups/black-seat && chown postgres /var/backups/black-seat
cat > /etc/cron.d/black-seat-backup <<'EOF'
0 3 * * * postgres pg_dump black_seat | gzip > /var/backups/black-seat/$(date +\%F).sql.gz && find /var/backups/black-seat -mtime +14 -delete
EOF
```

Estos respaldos quedan en el mismo VPS. Cópialos fuera de vez en cuando con `scp`.

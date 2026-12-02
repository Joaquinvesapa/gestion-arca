# Deploy en un Cloud Server de DonWeb

Todo corre en **un solo servidor** con Docker Compose (`docker/compose.prod.yml`):

| Servicio   | Qué es                                             | Expuesto                           |
| ---------- | -------------------------------------------------- | ---------------------------------- |
| `postgres` | Postgres 18: la DB de producción                   | No: solo la red interna de compose |
| `migrate`  | Corre `prisma migrate deploy` una vez y termina    | No                                 |
| `app`      | Next.js, el sistema (:3001)                        | Solo a través de Caddy             |
| `landing`  | Next.js, sitio público (:3000)                     | Solo a través de Caddy             |
| `worker`   | Cola de pg-boss y Chromium headless                | No                                 |
| `caddy`    | Reverse proxy con HTTPS automático (Let's Encrypt) | 80 / 443                           |

`app` y `worker` arrancan recién cuando `migrate` terminó bien, así que cada
deploy aplica las migraciones pendientes antes de servir tráfico.

## 1. Crear el servidor

- En DonWeb, crear un **Cloud Server** con **Ubuntu 24.04 LTS**, mínimo **2 vCPU
  y 4 GB de RAM**, porque Chromium consume mucha memoria, y 40 GB de disco o más.
- Cargar tu clave SSH pública al crearlo.
- Anotar la IP pública.

## 2. DNS

Crear dos registros **A** que apunten a la IP del servidor:

```
app.<tu-dominio>      A   <IP>     → DOMAIN_APP
www.<tu-dominio>      A   <IP>     → DOMAIN_LANDING (o el dominio raíz)
```

Caddy necesita que el DNS ya resuelva para emitir los certificados.

## 3. Preparar el servidor (una sola vez)

```bash
ssh root@<IP>

# usuario sin root con acceso a docker
adduser deploy && usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# firewall: solo SSH y web
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 443/udp && ufw enable

# Docker (script oficial) + Compose plugin
curl -fsSL https://get.docker.com | sh
usermod -aG docker deploy

# swap de 2 GB, como colchón para Chromium
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Después, en `/etc/ssh/sshd_config`, poner `PermitRootLogin no` y
`PasswordAuthentication no`, y reiniciar con `systemctl restart ssh`. Desde acá
se trabaja como `deploy`.

## 4. Código y variables

```bash
sudo mkdir -p /opt/gestion-arca && sudo chown deploy:deploy /opt/gestion-arca
git clone <url-del-repo> /opt/gestion-arca && cd /opt/gestion-arca
cp docker/prod.env.example docker/prod.env
chmod 600 docker/prod.env
```

Completar `docker/prod.env`. Cada variable está documentada en el template, y el
archivo está en `.gitignore`.

| Variable                                          | Valor                                                                             |
| ------------------------------------------------- | --------------------------------------------------------------------------------- |
| `DOMAIN_APP` / `DOMAIN_LANDING`                   | Los dominios del paso 2                                                           |
| `ACME_EMAIL`                                      | Email para Let's Encrypt                                                          |
| `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_LANDING_URL` | `https://` + cada dominio                                                         |
| `BETTER_AUTH_URL`                                 | Igual que `NEXT_PUBLIC_APP_URL`                                                   |
| `POSTGRES_USER` / `POSTGRES_DB`                   | Por ejemplo, `gestion_arca`                                                       |
| `POSTGRES_PASSWORD`                               | `openssl rand -hex 32`. Tiene que ser URL-safe porque va dentro de `DATABASE_URL` |
| `BETTER_AUTH_SECRET`                              | `openssl rand -base64 32`                                                         |
| `CREDENTIALS_ENCRYPTION_KEY`                      | `openssl rand -base64 32`                                                         |
| `WORKER_CONCURRENCY`                              | `2` para empezar con 4 GB                                                         |

> ⚠️ **`CREDENTIALS_ENCRYPTION_KEY` no se puede perder ni cambiar a la ligera.**
> Sin esa llave, todas las claves fiscales guardadas quedan ilegibles. Guardala
> en un gestor de contraseñas, **aparte** de los backups de la DB.

## 5. Primer deploy

```bash
cd /opt/gestion-arca
docker compose -f docker/compose.prod.yml --env-file docker/prod.env up -d --build
docker compose -f docker/compose.prod.yml --env-file docker/prod.env ps
docker compose -f docker/compose.prod.yml --env-file docker/prod.env logs -f migrate app worker caddy
```

Verificar:

- `https://<DOMAIN_LANDING>` muestra la landing.
- `https://<DOMAIN_APP>/login` muestra el login. No hay registro público: la
  primera cuenta se crea con el servicio `user-create` (ver Operación) y después
  se ingresa con ese usuario y contraseña.

Para no repetir los flags:
`alias dc='docker compose -f /opt/gestion-arca/docker/compose.prod.yml --env-file /opt/gestion-arca/docker/prod.env'`.

## 6. Actualizar (cada deploy)

```bash
cd /opt/gestion-arca
git pull
dc up -d --build          # reconstruye, corre migrate y reinicia app, landing y worker
dc image prune -f         # limpia imágenes viejas
```

Los `NEXT_PUBLIC_*` se incrustan al construir la imagen: si cambian, hace
falta `--build`. **Rollback:** `git checkout <commit-anterior> && dc up -d --build`.
Las migraciones no se revierten solas, así que un cambio de schema destructivo
necesita un backup previo.

## 7. Backups

```bash
docker/scripts/backup.sh                      # dump gzip en ./backups, retención de 14 días
docker/scripts/restore.sh backups/<archivo>   # pide confirmación; restaura en una DB temporal y recién ahí reemplaza la actual
```

Cron diario como `deploy` (`crontab -e`):

```
15 3 * * * /opt/gestion-arca/docker/scripts/backup.sh >> /opt/gestion-arca/backup.log 2>&1
```

Copiar `./backups` **fuera del servidor** (por ejemplo, con `rsync` a otra
máquina o a un storage S3-compatible). Un backup que vive en el mismo VPS no
protege si se pierde el VPS.

Los archivos que descargan las gestiones viven en el volumen `worker_storage`.
Si hay que conservarlos, se respaldan aparte.

## 8. Operación

| Tarea                  | Comando                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| Ver estado             | `dc ps`                                                               |
| Logs                   | `dc logs -f --tail=200 <servicio>`                                    |
| Consola SQL            | `dc exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'` |
| Dump puntual           | `docker/scripts/backup.sh`, y bajarlo con `scp`                       |
| Reiniciar el worker    | `dc restart worker`                                                   |
| Crear una cuenta       | `dc run --rm user-create --username <usuario> [--name "<nombre>"]`    |
| Escalar el paralelismo | Subir `WORKER_CONCURRENCY` en `prod.env` y correr `dc up -d worker`   |

## Del local a producción, en resumen

1. En local: `pnpm db:up`, después `pnpm db:migrate --name <cambio>`. Esto crea la migración en `packages/db/prisma/migrations`, que se commitea.
2. Push y, en el servidor, `git pull && dc up -d --build`.
3. El servicio `migrate` aplica esa migración a la DB de producción antes de levantar `app` y `worker`.

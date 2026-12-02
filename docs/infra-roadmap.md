# Hoja de ruta de infraestructura

Plan por etapas para llevar el proyecto a producción en un **Cloud Server de
DonWeb**. Cada etapa deja algo funcionando. El paso a paso operativo está en
[`deploy.md`](deploy.md); este documento dice qué hacer, en qué orden y por qué.

## Por qué DonWeb

Se eligió en diciembre de 2026, frente a Railway y Vercel.

- **Vercel queda descartado.** El worker es un proceso que corre siempre
  (pg-boss más Chromium headless), y Vercel solo ejecuta funciones serverless.
- **Railway** resolvía entornos, backups y deploy automático, pero cobra por
  uso en dólares, no tiene región en Sudamérica y dejaba dos dudas abiertas:
  si ARCA restringe IPs extranjeras de datacenter, y qué implica la Ley 25.326
  al guardar claves fiscales fuera del país.
- **DonWeb** es más barato, factura en pesos, tiene IP argentina y sirve para
  aprender infraestructura, seguridad y administración de servidores. A cambio,
  el mantenimiento queda a cargo nuestro.

## Etapa 0: Fundamentos (local, sin costo)

- [ ] SSH: claves pública y privada, `~/.ssh/config`.
- [ ] DNS: registros A, TTL, propagación.
- [ ] Linux básico: usuarios, permisos, `systemctl`, `journalctl`, `df -h`,
      `free -h`, `htop`.
- [ ] Levantar `docker/compose.prod.yml` en local para practicar.

## Etapa 1: Servidor seguro

Pasos 1 a 3 de [`deploy.md`](deploy.md), más:

- [ ] Usuario `deploy`, acceso solo por clave SSH, sin login de root ni contraseñas.
- [ ] `ufw` con solo 22, 80 y 443 abiertos.
- [ ] `unattended-upgrades` para que los parches de seguridad se instalen solos.
- [ ] Rotación de logs de Docker (`max-size` y `max-file` en
      `/etc/docker/daemon.json`), para que no llenen el disco.

> ⚠️ **Docker saltea `ufw`.** Todo puerto publicado con `ports:` queda abierto
> aunque el firewall diga lo contrario. Por eso Postgres usa `expose:` y solo
> Caddy publica puertos. Nunca agregar `ports:` a Postgres en producción.

## Etapa 2: Primer deploy manual

- [ ] Seguir [`deploy.md`](deploy.md) tal cual, entendiendo cada comando antes
      de ejecutarlo.
- [ ] Repetirlo a mano un par de veces antes de automatizarlo.

## Etapa 3: Backups

Tres capas. Un backup que vive en el mismo servidor que la base no protege.

- [ ] **Snapshots de DonWeb.** Uno siempre antes de cada cambio riesgoso.
- [ ] **`docker/scripts/backup.sh` por cron** todas las noches.
- [ ] **Copia fuera del servidor** en un storage S3-compatible (Cloudflare R2 o
      Backblaze B2, que tienen capa gratuita).
- [ ] **Simulacro de restore mensual** con `docker/scripts/restore.sh`.
- [ ] `CREDENTIALS_ENCRYPTION_KEY` guardada en un gestor de contraseñas,
      **aparte** de los backups.

## Etapa 4: Deploy automático con GitHub Actions

Un workflow entra por SSH al servidor, hace checkout de la versión, corre
`backup.sh` y después `docker compose up -d --build`.

- [ ] Push a `main` → deploy a **staging**.
- [ ] Tag `v*` (por ejemplo `v1.2.0`) → deploy a **producción**.
- [ ] Clave SSH exclusiva para el deploy, guardada en los Secrets de GitHub junto
      con el host y el usuario.
- [ ] `concurrency:` en el workflow, para que no corran dos deploys a la vez.
- [ ] Correr `pnpm check` antes de deployar.
- [ ] Más adelante, si el build en el servidor se vuelve lento: construir las
      imágenes en GitHub Actions, publicarlas en GHCR y que el servidor solo
      haga `pull`. El rollback pasa a ser cambiar el tag.

## Etapa 5: Staging

- [ ] Un segundo Cloud Server chico (2 vCPU y 2 GB), separado de producción.
      Así Chromium no compite por RAM, y también sirve para probar actualizaciones
      de Ubuntu, Docker o Postgres antes de aplicarlas en producción.
- [ ] Mientras no haya clientes reales, alcanza con producción más el entorno local.
- [ ] Staging **nunca** usa datos reales: ni claves fiscales de clientes ni
      copias de la base de producción.
- [ ] Cada entorno tiene su propio `CREDENTIALS_ENCRYPTION_KEY`.

```
rama feature ──PR──► main ──auto──► STAGING (pruebas)
                                        │ ok
                          tag v* ──► PRODUCCIÓN
```

## Etapa 6: Monitoreo

- [ ] Monitor de uptime (UptimeRobot gratis, o Uptime Kuma instalado por nosotros).
- [ ] Alertas de disco y RAM. Con Chromium, lo primero que se agota es la memoria.

## Costo estimado

Precios de DonWeb en diciembre de 2026, con descuento promocional. Revisar el
precio de lista para cuando termine la promo.

| Concepto                         | ARS por mes        |
| -------------------------------- | ------------------ |
| Producción (4 vCPU, 4 GB, 40 GB) | aprox. 12.200      |
| Staging (2 vCPU, 2 GB), opcional | aprox. 10.100      |
| Storage de backups               | 0 en capa gratuita |
| Dominio                          | costo anual aparte |

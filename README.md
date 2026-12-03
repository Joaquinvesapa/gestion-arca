# gestion-arca

Sistema para contadores: cada contador registra a sus clientes con su clave
fiscal de ARCA y ejecuta **gestiones masivas**, es decir, automatizaciones
headless dentro de ARCA sobre muchos clientes a la vez. La primera operación
prevista es descargar "Mis Comprobantes". Incluye una landing pública, en otro
dominio, para atraer contadores.

> Nombre provisorio. Qué hay que construir y en qué orden: [`docs/PRD.md`](docs/PRD.md).
> Cómo se despliega: [`docs/deploy.md`](docs/deploy.md). Plan de infraestructura
> por etapas: [`docs/infra-roadmap.md`](docs/infra-roadmap.md).

## Arquitectura

```
apps/
  landing/   Next.js — sitio público (dominio A, puerto 3000)
  app/       Next.js — el sistema: auth, clientes, gestiones (dominio B, puerto 3001)
  worker/    Node — consume la cola y ejecuta operaciones en ARCA con Playwright
packages/
  db/        Prisma 7: schema, migraciones y cliente (Postgres)
  ui/        shadcn + design system (tokens de tema en un solo archivo)
  arca/      operaciones de ARCA: interfaz común, registro, login, errores tipados
  crypto/    AES-256-GCM para las claves fiscales
  config/    tsconfig compartidos
docker/      Postgres de desarrollo, imágenes y compose de producción, Caddy, backups
docs/        PRD y guía de deploy
odd/         seguimiento de tareas del desarrollo
```

**Cómo fluye una gestión:** el contador elige una operación y N clientes → la
app crea un `OperationRun` y un `OperationJob` por cliente → encola cada job en
**pg-boss**, que usa la misma Postgres, sin Redis → el **worker** toma el job,
descifra la clave solo en memoria, abre un contexto de Chromium, ingresa a ARCA
y ejecuta la operación → guarda resultado y archivos → recalcula el estado de
la gestión.

## Stack

Node 26 LTS · pnpm 12 · Turborepo · Next.js 16 (App Router) · React 19 ·
TypeScript 7 · Tailwind CSS 4 · shadcn · oxlint · oxfmt · PostgreSQL 18 ·
Prisma 7 · Better Auth · pg-boss · Playwright · Vitest · Zod.

**Siempre pnpm.** npm y yarn quedan bloqueados por `devEngines` y `engine-strict`.

## Requisitos

- Node 26 (`.nvmrc`) y pnpm 12 (`corepack enable` o mise).
- Docker con Docker Compose.

## Arranque local

```bash
pnpm install
cp env.example .env                 # completá CREDENTIALS_ENCRYPTION_KEY y BETTER_AUTH_SECRET:
                                    #   openssl rand -base64 32
pnpm db:up                          # Postgres 18 en localhost:5433
pnpm db:migrate                     # aplica las migraciones
pnpm --filter @gestion-arca/worker exec playwright install chromium   # una vez
pnpm --filter @gestion-arca/app user:create --username <usuario>    # tu usuario
pnpm dev                            # landing :3000, app :3001, worker
```

No hay registro público: se ingresa con **usuario y contraseña**, y las cuentas
las crea un operador con `user:create`, que pide la contraseña dos veces sin
mostrarla. `--name "Estudio Pérez"` es opcional. El usuario admite letras,
números, `.`, `-` y `_` (de 3 a 30 caracteres), y se guarda en minúsculas. Como
Better Auth exige un email único, la cuenta queda con `<usuario>@users.invalid`
hasta que el contador configure el suyo.

Al ingresar por primera vez, la app redirige a `/perfil` hasta que el contador
completa nombre, apellido y un email real (el resto del menú queda deshabilitado).
Ahí también puede cambiar su usuario y su foto: se guarda en la base de datos,
reencodada a WebP 256×256 con `sharp`, y se sirve solo a su dueño en
`/api/avatar/<id>`.

El `.env` de la raíz lo leen todas las apps y paquetes. Si el puerto 5433 está
ocupado: `DB_PORT=5434 pnpm db:up`, y ajustá `DATABASE_URL`.

## Scripts

| Comando                       | Qué hace                                           |
| ----------------------------- | -------------------------------------------------- |
| `pnpm dev`                    | Levanta landing, app y worker en modo watch        |
| `pnpm build`                  | Build de producción de todo (Turborepo)            |
| `pnpm typecheck`              | `tsc` (TypeScript 7) en cada paquete               |
| `pnpm test`                   | Vitest en cada paquete                             |
| `pnpm lint` / `pnpm lint:fix` | oxlint con reglas que usan tipos                   |
| `pnpm fmt` / `pnpm fmt:check` | oxfmt, que también ordena las clases de Tailwind   |
| `pnpm check`                  | fmt:check + lint + typecheck + test                |
| `pnpm db:*`                   | Base de datos: ver [Base de datos](#base-de-datos) |

## Base de datos

En desarrollo, Postgres 18 corre en Docker (`docker/compose.dev.yml`) y sus
datos viven en el volumen `gestion-arca-dev_pgdata`, así que no se pierden al
bajar los contenedores ni al reiniciar la PC.

| Dato       | Valor                                                                |
| ---------- | -------------------------------------------------------------------- |
| Host       | `localhost:5433` (desde pgAdmin: `postgres:5432`)                    |
| Base       | `gestion_arca`                                                       |
| Usuario    | `gestion_arca`                                                       |
| Contraseña | `gestion_arca`                                                       |
| URL        | `postgresql://gestion_arca:gestion_arca@localhost:5433/gestion_arca` |

### Comandos

| Comando           | Qué hace                                                                                                                           | Cuándo usarlo                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `pnpm db:up`      | Levanta solo Postgres en `localhost:5433`. Si ya está corriendo, no hace nada.                                                     | Antes de `pnpm dev`, o después de reiniciar la PC.         |
| `pnpm db:admin`   | Levanta Postgres y pgAdmin. Imprime la URL de pgAdmin (`http://localhost:5050`).                                                   | Cuando querés ver o editar datos con interfaz web.         |
| `pnpm db:cli`     | Abre `pgcli` (consola SQL con autocompletado) conectado a la base. Salís con `\q` o Ctrl+D.                                        | Consultas rápidas desde la terminal.                       |
| `pnpm db:down`    | Baja Postgres y pgAdmin. **No borra datos**: la base y la configuración de pgAdmin quedan en sus volúmenes.                        | Para liberar memoria o puertos cuando no trabajás.         |
| `pnpm db:migrate` | Corre `prisma migrate dev`: aplica las migraciones pendientes y, si cambiaste `schema.prisma`, crea una nueva (te pide el nombre). | Al clonar el repo, al bajar cambios o al editar el schema. |
| `pnpm db:studio`  | Abre Prisma Studio, una vista de las tablas según los modelos de Prisma.                                                           | Para mirar datos con los nombres del modelo.               |

Variables opcionales: `DB_PORT` cambia el puerto de Postgres (por defecto
`5433`; si lo cambiás, ajustá `DATABASE_URL` en `.env`) y `PGADMIN_PORT` el de
pgAdmin (por defecto `5050`). Por ejemplo: `PGADMIN_PORT=5051 pnpm db:admin`.

### pgcli

`pnpm db:cli` necesita `pgcli` instalado una vez: `sudo pacman -S pgcli` o
`uv tool install pgcli`. Algunos comandos útiles adentro:

| Comando      | Qué hace                            |
| ------------ | ----------------------------------- |
| `\dt`        | Lista las tablas                    |
| `\d <tabla>` | Muestra columnas e índices de tabla |
| `\x`         | Alterna la vista vertical de filas  |
| `\q`         | Sale                                |

### pgAdmin

`pnpm db:admin` y abrís `http://localhost:5050`. No pide login y ya trae
registrado el servidor **gestion-arca (dev)** con su contraseña, que se cargan
desde `docker/pgadmin/servers.json` y `docker/pgadmin/pgpass`.

La configuración (servidores, preferencias, queries guardadas) vive en el
volumen `gestion-arca-dev_pgadmin-data`: sobrevive a reinicios y a
`pnpm db:down`, incluidos los servidores que agregues a mano. Los archivos de
`docker/pgadmin/` solo se importan la primera vez; para volver a aplicarlos:

```bash
pnpm db:down
docker volume rm gestion-arca-dev_pgadmin-data   # borra también los servidores agregados a mano
pnpm db:admin
```

### Situaciones comunes

- **Después de reiniciar la PC:** `pnpm db:up` (o `pnpm db:admin` si querés
  pgAdmin). Docker tiene que estar corriendo; con Docker rootless activado por
  socket arranca solo al usarlo.
- **Bajaste cambios con migraciones nuevas:** `pnpm db:migrate`.
- **Empezar con la base vacía** (borra todos los datos de desarrollo):

  ```bash
  pnpm db:down
  docker volume rm gestion-arca-dev_pgdata
  pnpm db:up && pnpm db:migrate
  ```

  Después volvé a crear tu usuario con `user:create`.

- **Producción:** los backups y restores son otra cosa; ver
  [docs/deploy.md](docs/deploy.md).

## Convenciones

- **Agregar una operación de ARCA:** crear `packages/arca/src/operations/<id>/`
  con `defineOperation({ id, label, description, paramsSchema, run })` y
  registrarla en `packages/arca/src/registry.ts`. El worker la toma sin otros
  cambios.
- **Claves fiscales:** solo se guardan cifradas con `@gestion-arca/crypto`
  (`aad` = id del cliente). Nunca se loguean ni vuelven al navegador. Perder
  `CREDENTIALS_ENCRYPTION_KEY` deja todas las claves ilegibles: guardala aparte
  del backup de la DB.
- **Sesión:** `proxy.ts` solo hace una redirección optimista. Cada página y
  cada server action valida la sesión con `getAuth().api.getSession(...)`.
- **Estilos:** el design system (lavanda y violeta, claro y oscuro, Source Serif 4 /
  Inter / IBM Plex Mono) está documentado en [`docs/design-system.md`](docs/design-system.md).
  Los tokens viven en `packages/ui/src/styles/globals.css` y las fuentes en el
  `layout.tsx` de cada app. Componentes nuevos:
  `pnpm dlx shadcn@latest add <componente>` dentro de `packages/ui`.
- **Ramas, issues y PRs:** `development` es la rama por defecto y `main` es
  producción. Todo cambio entra por issue + PR, sin push directo. Ver
  [CONTRIBUTING.md](CONTRIBUTING.md).
- **Commits:** Conventional Commits, con la descripción en español e imperativo.
- **Código:** en inglés. Textos de la UI: en español rioplatense.

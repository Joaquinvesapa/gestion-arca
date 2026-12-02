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
  ui/        shadcn + tokens de tema (paleta y fuentes en un solo archivo)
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

El `.env` de la raíz lo leen todas las apps y paquetes. Si el puerto 5433 está
ocupado: `DB_PORT=5434 pnpm db:up`, y ajustá `DATABASE_URL`.

## Scripts

| Comando                       | Qué hace                                         |
| ----------------------------- | ------------------------------------------------ |
| `pnpm dev`                    | Levanta landing, app y worker en modo watch      |
| `pnpm build`                  | Build de producción de todo (Turborepo)          |
| `pnpm typecheck`              | `tsc` (TypeScript 7) en cada paquete             |
| `pnpm test`                   | Vitest en cada paquete                           |
| `pnpm lint` / `pnpm lint:fix` | oxlint con reglas que usan tipos                 |
| `pnpm fmt` / `pnpm fmt:check` | oxfmt, que también ordena las clases de Tailwind |
| `pnpm check`                  | fmt:check + lint + typecheck + test              |
| `pnpm db:up` / `pnpm db:down` | Postgres de desarrollo en Docker                 |
| `pnpm db:migrate`             | `prisma migrate dev`                             |
| `pnpm db:studio`              | Prisma Studio                                    |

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
- **Estilos:** la paleta y las fuentes viven en `packages/ui/src/styles/globals.css`
  y en el `layout.tsx` de cada app (hoy son placeholders). Componentes nuevos:
  `pnpm dlx shadcn@latest add <componente>` dentro de `packages/ui`.
- **Commits:** Conventional Commits, con la descripción en español e imperativo.
- **Código:** en inglés. Textos de la UI: en español rioplatense.

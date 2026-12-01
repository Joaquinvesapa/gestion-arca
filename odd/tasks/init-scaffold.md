# init-scaffold

Bootstrap the gestion-arca monorepo with the approved stack fully configured, no product features.
Plan approved by the user on 2026-11-30.

## Specs

- S1 Monorepo pnpm + Turborepo: `apps/landing`, `apps/app` (Next.js, separate domains), `apps/worker`, shared packages `db`, `ui`, `arca`, `config` (+ `crypto` for credential encryption). pnpm ALWAYS.
- S2 Stack: Next.js 16.4 (App Router), React 19, Tailwind 4, shadcn, TypeScript 7 (strict), oxlint, oxfmt, Postgres + Prisma, Better Auth, pg-boss, Playwright headless, Vitest, Zod. Node 26 LTS (current LTS; the plan said 24, corrected because 26 became LTS in Oct 2026).
- S3 One accountant per account; ARCA login uses each client's own clave fiscal (CUIT + password), stored encrypted with AES-256-GCM, never logged nor returned to the frontend.
- S4 "un contenedor en docker que me permita armar la DB en local y luego definir bien como tenemos que hacer para levantar ese contenedor en un cloud server para poder tener la app corriendo ahi y conectada a esa DB que va a ser la de produccion." Production on a DonWeb Cloud Server (VPS) with Docker Compose: postgres (not public), app, landing, worker, caddy (HTTPS for both domains), pg_dump backups.
- S5 Styles: shadcn as inspiration; palette and fonts as replaceable theme tokens (placeholders).
- S6 Deliverables: `pnpm dev|build|lint|fmt|typecheck|test` green; one base page per app; initial Prisma schema (accountant/auth, client, encrypted credential, gestion, per-client job) with first migration applied against local Docker Postgres; worker + `packages/arca` skeleton with the operation interface defined, no features; README.md, docs/PRD.md, docs/deploy.md; Engram memories under project `gestion-arca`; git init with commits. "sin hace referencia a este repo" (no reference to the previous prototype repo).

## Tasks

- T1 [S1,S2] Root monorepo config (workspace, turbo, tsconfig/oxlint/oxfmt, pnpm-only) — inline — commit: 4e7f401 ✅
- T2 [S2,S3,S4,S6] packages/db + packages/crypto + local Docker Postgres + first migration — inline — commit: bc8195c ✅
- T3 [S2,S5] packages/ui (shadcn + theme tokens) — inline — commit: 17a0c3b ✅
- T4 [S1,S2,S6] apps/landing + apps/app (Better Auth wiring, base pages) — inline — commit: d69a053 ✅
- T5 [S1,S3,S6] packages/arca + apps/worker skeleton (pg-boss, Playwright) — worker mx43xrzc-1-bkff + parent fix — commit: 066ce8b ✅
- T6 [S4] Production Docker (Dockerfiles, compose.prod, Caddy, backups) — worker mx43y8v3-2-dlye — commit: b18ecb8 ✅
- T7 [S6] Docs (README, PRD, deploy) + Engram memories — inline — commit: this docs commit ✅
- T8 [S3,S4] Independent verification (Risk: item 2 credentials, item 5 delivery/deps) — gentle-ai-verify — commit: n/a

## Log

- L1 (user, original request) "Bueno vamos a hacer una cosa, quiero que definamos todo lo que vamos a usar para el proyecto, sobre lo que se va a tratar, que basicamente es lo que ya vinimos haciendo pero mejor y bien hecho, y una vez definido bien eso, me lo mostras resumido y cuando yo te confirme vamos a crear en ~/work/ una carpeta con todo lo que va a usar ya configurado (framework, librerias y demas) y podemos dejarle memorias en engram y un PRD o un README con lo que se tiene que hacer y lo que se va a trabajar ahi, sin hace referencia a este repo. [...] Lo que vamos a hacer es una app que va a ser un sistema que le va a permitir a un contador registrar sus clientes, anotando sus usuarios y contraseñas de ARCA (sistema de gestion fiscal de argentina) y con ellos va a poder realizar distintas operaciones para sus clientes. Estas operaciones van a ser automatizaciones dentro de ARCA que se van a ir haciendo de manera headless y tiene que permitir hacerlo de manera masiva. Como el caso que ya hicimos para descargar los comprobantes de la seccion 'Mis comprobantes'. [...] La idea es que cada contador pueda ingresar con una clave y contraseña y poder acceder a su cuenta con sus clientes y sus gestiones. La app va a tener una landing por un lado y luego una app que va a ser el sistema principal, pero van a ser dos proyectos NEXT.js por separado porque van a tener dominios distintos. [...] Vamos a hacerlo en next.js, tailwind, shadcn, typescript 7, oxlint, oxfmt, postgress y Prisma. [...] tenemos que usar pnpm SIEMPRE. tenemos que hacer un contenedor en docker que me permita armar la DB en local y luego definir bien como tenemos que hacer para levantar ese contenedor en un cloud server [...] Los estilos no los tengo bien definidos aun, solo la libreria de shadcn porque es una inspiracion pero luego quier hacer algunas modificaiones y detalles, como la paleta, o las fuentes que vamos a usar. [...] vamos a ponerle al proyecto por ahora... 'gestion-arca'"
- L2 (user answers) Monorepo pnpm + Turborepo; one accountant per account; each client's own clave fiscal; production on "un cloud server de don web" (https://donweb.com/es-ar/hosting-cloud-servers-vps).
- L3 (user) "Si te parece bien por ahora vamos con esto, confirmo y vamos a darle con este init"
- L4 (evidence 2026-11-30) next 16.4.6, typescript 7.0.2, tailwindcss 4.3.5, oxlint 1.96.0, oxfmt 0.81.0, prisma 7.10.1 (npm `latest` tag points to 8.0.0-rc, pinned stable 7.10.1), better-auth 1.7.29, pg-boss 12.40.0, playwright 1.65.1, vitest 5.1.2, zod 4.6.7, turbo 2.11.13, Node 26.14.0 LTS.
- L5 (evidence) Gentle safety policy blocks writing `.env*` files: the env template is `env.example` (user copies it to `.env`). Host port 5432 was taken by another local project; dev DB defaults to host port 5433 (`DB_PORT` override). Dropped `exactOptionalPropertyTypes` (incompatible with shadcn-generated code). shadcn CLI resolved the utils alias to the npm package `cn`; removed it and pointed imports to `@gestion-arca/ui/lib/utils`.

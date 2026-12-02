# Cómo trabajamos en el repo

## Ramas

| Rama          | Para qué                                      | Cómo entra código                         |
| ------------- | --------------------------------------------- | ----------------------------------------- |
| `development` | Rama por defecto. Integración del día a día.  | PR desde una rama de trabajo, con squash. |
| `main`        | Producción. Cada tag `vX.Y.Z` es una versión. | PR desde `development`, con merge commit. |

Nadie puede hacer push directo, force push ni borrar `development` o `main`,
tampoco el dueño del repo. Todo entra por PR.

## Flujo de un cambio

1. **Issue.** Creá un issue (funcionalidad o bug) que diga qué hay que lograr.
2. **Rama.** Desde `development` actualizada:
   `git switch development && git pull && git switch -c feat/<algo>`.
   Prefijos: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`.
3. **Commits.** Conventional Commits, con la descripción en español e imperativo.
4. **PR a `development`.** La descripción tiene que tener `Closes #<issue>`
   (el template ya lo trae). El título del PR es el mensaje del commit que
   queda en `development`, así que también va en Conventional Commits.
5. **Checks.** El PR solo se puede mergear con los checks requeridos en verde y
   la rama al día con `development` (botón _Update branch_ si quedó atrás).
6. **Merge.** Squash. La rama se borra sola y el issue se cierra solo.

## Releases

1. Creá un issue con el template **Release** (`release: vX.Y.Z`).
2. Abrí un PR `development` → `main` con `Closes #<issue de release>`.
3. Mergealo con **merge commit** (no squash: así `main` y `development` no divergen).
4. Creá el tag `vX.Y.Z` sobre ese merge commit. El deploy por tag se configura
   con el primer deploy.
5. Cerrá el issue de release a mano: los PRs a `main` no cierran issues solos,
   porque GitHub solo lo hace en la rama por defecto.

## Checks requeridos

- **`pr-policy`** (`.github/workflows/pr-policy.yml`): el PR tiene que cerrar un
  issue abierto de este repo (`Closes`, `Fixes` o `Resolves #N`, en la misma
  línea; no cuentan las referencias dentro de código ni de comentarios HTML).
  A `main` solo entra `development`, y el issue tiene que tener el label
  `release`. Corre con `pull_request_target`: las reglas se toman de la rama
  destino, así que un PR no puede cambiar la versión del check que lo evalúa. Si
  un PR agrega otro job llamado `pr-policy`, no sirve para saltearlo: GitHub
  exige que pasen todas las corridas con ese nombre (verificado). Si editás la
  descripción del PR, el check vuelve a correr solo; cerrar el issue después
  no lo vuelve a correr. Tests: `pnpm test:github`.
- **`ci`** (`.github/workflows/ci.yml`): formato, lint, typecheck, tests, tests
  de los scripts de `.github` y build. En cada PR a `development` corre
  completo, sobre el código tal como quedaría mergeado. En las corridas por
  push (después de un merge) el job se llama `ci (push)`: así un push a
  `development` no puede cumplir el check `ci` del PR de release, que apunta
  al mismo commit.

### Recibos del CI

Cada corrida de `ci` que pasa sube un **recibo** (artifact `ci-receipt`): el
hash del _tree_ de Git que se probó (`git rev-parse HEAD^{tree}`, la huella del
contenido exacto), el commit, el evento, el PR y la corrida. Sirve para no
correr el CI dos veces sobre el mismo código:

- **Después del merge a `development` o `main`:** la corrida busca el PR que
  generó el commit, la corrida de `ci` en verde del último head de ese PR y su
  recibo. Calcula el tree del commit mergeado y exige que sea **igual** al del
  recibo (y que coincidan la corrida, el PR y el head). Si coincide, termina en
  segundos; si falta o no coincide, corre el CI completo.
- **En el PR de release (`development` → `main`):** busca el recibo de la
  corrida en verde de `development` para ese commit y lo compara igual. Como
  `main` solo recibe `development`, el tree es el mismo. Si esa corrida todavía
  está en curso (por ejemplo, porque entró algo a `development` con el PR de
  release abierto), la espera hasta 10 minutos antes de correr el CI completo.

El recibo no se busca por su hash: se llega a él por el origen del commit y
después se compara. Script y tests: `.github/scripts/ci-receipt.mjs`. Límite:
un PR que modifica `ci.yml` o los scripts de `.github` cambia su propio CI; eso
se revisa en el diff como cualquier otro cambio.

## Configuración del repo (referencia)

Vive en GitHub, no en el código. Si hay que rehacerla:

- Repo público (los rulesets en repos privados piden GitHub Pro).
- Rama por defecto `development`. Merge con squash y merge commit; rebase
  deshabilitado. Auto-merge y _Update branch_ habilitados. Borrar ramas al
  mergear.
- Actions: token `GITHUB_TOKEN` de solo lectura por defecto; los PRs de forks
  necesitan aprobación para correr workflows.
- Rulesets `development` y `main`, sin bypass: bloquean borrado y force push,
  exigen PR y los checks `pr-policy` y `ci` (de la app GitHub Actions). `development`:
  solo squash, historial lineal y rama al día. `main`: solo merge commit; no
  exige rama al día porque solo recibe `development`.

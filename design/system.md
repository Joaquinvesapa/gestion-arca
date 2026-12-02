# Design system — gestion-arca

> **Status:** refleja los valores de la spec S1 (`odd/tasks/design-system.md`),
> dirección elegida `design/design-system-directions/07-lavanda-y-violeta.html`.
> Referencia humana: `docs/design-system.md`. Vista: `design/system.html`.
> Fuente de verdad del código: `packages/ui/src/styles/globals.css`.

Light values live in `:root`, dark values in `.dark`. Source palette (coolors):
`e5d9f2 f5efff cdc1ff a594f9 7371fc`. `#7371fc` is reference only (3.9:1 with
white text); actions use `#5652d9`. No pure white or pure black anywhere.

## Colors — light · Superficies y texto

| Token                    | Value     | Usage                                      | Source                               |
| ------------------------ | --------- | ------------------------------------------ | ------------------------------------ |
| `--background`           | `#f8f5ff` | Fondo de página                            | `packages/ui/src/styles/globals.css` |
| `--foreground`           | `#241f4a` | Texto principal                            | `packages/ui/src/styles/globals.css` |
| `--card`                 | `#fdfbff` | Tarjetas                                   | `packages/ui/src/styles/globals.css` |
| `--popover`              | `#fdfbff` | Menús y popovers (igual que `--card`)      | `packages/ui/src/styles/globals.css` |
| `--card-foreground`      | `#241f4a` | Texto sobre tarjeta                        | `packages/ui/src/styles/globals.css` |
| `--popover-foreground`   | `#241f4a` | Texto sobre popover                        | `packages/ui/src/styles/globals.css` |
| `--secondary`            | `#f0eafb` | Fondo de botón secundario y zonas suaves   | `packages/ui/src/styles/globals.css` |
| `--muted`                | `#f0eafb` | Fondos atenuados (igual que `--secondary`) | `packages/ui/src/styles/globals.css` |
| `--secondary-foreground` | `#241f4a` | Texto sobre secundario                     | `packages/ui/src/styles/globals.css` |
| `--muted-foreground`     | `#5b547a` | Texto de apoyo, etiquetas, ayudas          | `packages/ui/src/styles/globals.css` |
| `--accent`               | `#ece6ff` | Hover de ítems y botones fantasma          | `packages/ui/src/styles/globals.css` |
| `--accent-foreground`    | `#241f4a` | Texto sobre acento                         | `packages/ui/src/styles/globals.css` |
| `--border`               | `#e2d9f2` | Bordes finos de tarjetas y separadores     | `packages/ui/src/styles/globals.css` |

## Colors — light · Acción

| Token                      | Value     | Usage                                     | Source                               |
| -------------------------- | --------- | ----------------------------------------- | ------------------------------------ |
| `--primary`                | `#5652d9` | Botón principal, enlaces, énfasis         | `packages/ui/src/styles/globals.css` |
| `--primary-foreground`     | `#fdfbff` | Texto sobre `--primary`                   | `packages/ui/src/styles/globals.css` |
| `--destructive`            | `#b3261e` | Acción destructiva y error de campo       | `packages/ui/src/styles/globals.css` |
| `--destructive-foreground` | `#fdfbff` | Texto sobre `--destructive` (token nuevo) | `packages/ui/src/styles/globals.css` |
| `--input`                  | `#c3b6e3` | Borde de campos (3:1 contra el fondo)     | `packages/ui/src/styles/globals.css` |
| `--ring`                   | `#5652d9` | Anillo de foco                            | `packages/ui/src/styles/globals.css` |

## Colors — light · Estados

| Token                 | Value     | Usage                       | Source                               |
| --------------------- | --------- | --------------------------- | ------------------------------------ |
| `--status-queued`     | `#59537a` | Texto e ícono de En cola    | `packages/ui/src/styles/globals.css` |
| `--status-queued-bg`  | `#ece7f6` | Fondo de En cola            | `packages/ui/src/styles/globals.css` |
| `--status-running`    | `#7a4f00` | Texto e ícono de En curso   | `packages/ui/src/styles/globals.css` |
| `--status-running-bg` | `#fbeac2` | Fondo de En curso           | `packages/ui/src/styles/globals.css` |
| `--status-success`    | `#357a54` | Texto e ícono de Completado | `packages/ui/src/styles/globals.css` |
| `--status-success-bg` | `#e6f4ea` | Fondo de Completado         | `packages/ui/src/styles/globals.css` |
| `--status-failed`     | `#b3261e` | Texto e ícono de Fallido    | `packages/ui/src/styles/globals.css` |
| `--status-failed-bg`  | `#fbe0dc` | Fondo de Fallido            | `packages/ui/src/styles/globals.css` |

## Colors — light · Barra lateral

| Token                          | Value       | Usage                                                  | Source                               |
| ------------------------------ | ----------- | ------------------------------------------------------ | ------------------------------------ |
| `--sidebar`                    | `#e5d9f2`   | Fondo de la barra                                      | `packages/ui/src/styles/globals.css` |
| `--sidebar-foreground`         | `#241f4a`   | Texto de la barra                                      | `packages/ui/src/styles/globals.css` |
| `--sidebar-muted-foreground`   | `#534b73`   | Texto secundario y etiquetas de la barra (token nuevo) | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary`            | `#4f4bd0`   | Marca activa, logo y fondo de insignia                 | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary-foreground` | `#e5d9f2`   | Texto sobre `--sidebar-primary`                        | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent`             | `#cdc1ff`   | Ítem activo                                            | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent-foreground`  | `#241f4a`   | Texto del ítem activo                                  | `packages/ui/src/styles/globals.css` |
| `--sidebar-hover`              | `#dacdf0`   | Hover de ítems (token nuevo)                           | `packages/ui/src/styles/globals.css` |
| `--sidebar-border`             | `#241f4a1f` | Bordes de la barra (con transparencia)                 | `packages/ui/src/styles/globals.css` |
| `--sidebar-ring`               | `#4f4bd0`   | Foco dentro de la barra                                | `packages/ui/src/styles/globals.css` |

## Colors — light · Gráficos

| Token       | Value     | Usage   | Source                               |
| ----------- | --------- | ------- | ------------------------------------ |
| `--chart-1` | `#5652d9` | Serie 1 | `packages/ui/src/styles/globals.css` |
| `--chart-2` | `#a594f9` | Serie 2 | `packages/ui/src/styles/globals.css` |
| `--chart-3` | `#357a54` | Serie 3 | `packages/ui/src/styles/globals.css` |
| `--chart-4` | `#c98a1a` | Serie 4 | `packages/ui/src/styles/globals.css` |
| `--chart-5` | `#b3261e` | Serie 5 | `packages/ui/src/styles/globals.css` |

## Colors — dark · Superficies y texto

| Token                    | Value     | Usage                                      | Source                               |
| ------------------------ | --------- | ------------------------------------------ | ------------------------------------ |
| `--background`           | `#16142b` | Fondo de página                            | `packages/ui/src/styles/globals.css` |
| `--foreground`           | `#f5efff` | Texto principal                            | `packages/ui/src/styles/globals.css` |
| `--card`                 | `#1e1b38` | Tarjetas                                   | `packages/ui/src/styles/globals.css` |
| `--popover`              | `#1e1b38` | Menús y popovers (igual que `--card`)      | `packages/ui/src/styles/globals.css` |
| `--card-foreground`      | `#f5efff` | Texto sobre tarjeta                        | `packages/ui/src/styles/globals.css` |
| `--popover-foreground`   | `#f5efff` | Texto sobre popover                        | `packages/ui/src/styles/globals.css` |
| `--secondary`            | `#27234a` | Fondo de botón secundario y zonas suaves   | `packages/ui/src/styles/globals.css` |
| `--muted`                | `#27234a` | Fondos atenuados (igual que `--secondary`) | `packages/ui/src/styles/globals.css` |
| `--secondary-foreground` | `#f5efff` | Texto sobre secundario                     | `packages/ui/src/styles/globals.css` |
| `--muted-foreground`     | `#b9b1d9` | Texto de apoyo, etiquetas, ayudas          | `packages/ui/src/styles/globals.css` |
| `--accent`               | `#2c2756` | Hover de ítems y botones fantasma          | `packages/ui/src/styles/globals.css` |
| `--accent-foreground`    | `#f5efff` | Texto sobre acento                         | `packages/ui/src/styles/globals.css` |
| `--border`               | `#322d57` | Bordes finos de tarjetas y separadores     | `packages/ui/src/styles/globals.css` |

## Colors — dark · Acción

| Token                      | Value     | Usage                                     | Source                               |
| -------------------------- | --------- | ----------------------------------------- | ------------------------------------ |
| `--primary`                | `#a594f9` | Botón principal, enlaces, énfasis         | `packages/ui/src/styles/globals.css` |
| `--primary-foreground`     | `#16142b` | Texto sobre `--primary`                   | `packages/ui/src/styles/globals.css` |
| `--destructive`            | `#ff9b8f` | Acción destructiva y error de campo       | `packages/ui/src/styles/globals.css` |
| `--destructive-foreground` | `#16142b` | Texto sobre `--destructive` (token nuevo) | `packages/ui/src/styles/globals.css` |
| `--input`                  | `#4a4478` | Borde de campos (3:1 contra el fondo)     | `packages/ui/src/styles/globals.css` |
| `--ring`                   | `#cdc1ff` | Anillo de foco                            | `packages/ui/src/styles/globals.css` |

## Colors — dark · Estados

| Token                 | Value     | Usage                       | Source                               |
| --------------------- | --------- | --------------------------- | ------------------------------------ |
| `--status-queued`     | `#c9c2e3` | Texto e ícono de En cola    | `packages/ui/src/styles/globals.css` |
| `--status-queued-bg`  | `#27234a` | Fondo de En cola            | `packages/ui/src/styles/globals.css` |
| `--status-running`    | `#f2c56b` | Texto e ícono de En curso   | `packages/ui/src/styles/globals.css` |
| `--status-running-bg` | `#3a2f14` | Fondo de En curso           | `packages/ui/src/styles/globals.css` |
| `--status-success`    | `#7cbf98` | Texto e ícono de Completado | `packages/ui/src/styles/globals.css` |
| `--status-success-bg` | `#1a3025` | Fondo de Completado         | `packages/ui/src/styles/globals.css` |
| `--status-failed`     | `#ff9b8f` | Texto e ícono de Fallido    | `packages/ui/src/styles/globals.css` |
| `--status-failed-bg`  | `#47221f` | Fondo de Fallido            | `packages/ui/src/styles/globals.css` |

## Colors — dark · Barra lateral

| Token                          | Value       | Usage                                                  | Source                               |
| ------------------------------ | ----------- | ------------------------------------------------------ | ------------------------------------ |
| `--sidebar`                    | `#100e22`   | Fondo de la barra                                      | `packages/ui/src/styles/globals.css` |
| `--sidebar-foreground`         | `#f5efff`   | Texto de la barra                                      | `packages/ui/src/styles/globals.css` |
| `--sidebar-muted-foreground`   | `#a59dc9`   | Texto secundario y etiquetas de la barra (token nuevo) | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary`            | `#a594f9`   | Marca activa, logo y fondo de insignia                 | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary-foreground` | `#100e22`   | Texto sobre `--sidebar-primary`                        | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent`             | `#2c2756`   | Ítem activo                                            | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent-foreground`  | `#f5efff`   | Texto del ítem activo                                  | `packages/ui/src/styles/globals.css` |
| `--sidebar-hover`              | `#1e1b38`   | Hover de ítems (token nuevo)                           | `packages/ui/src/styles/globals.css` |
| `--sidebar-border`             | `#f5efff1a` | Bordes de la barra (con transparencia)                 | `packages/ui/src/styles/globals.css` |
| `--sidebar-ring`               | `#cdc1ff`   | Foco dentro de la barra                                | `packages/ui/src/styles/globals.css` |

## Colors — dark · Gráficos

| Token       | Value     | Usage   | Source                               |
| ----------- | --------- | ------- | ------------------------------------ |
| `--chart-1` | `#a594f9` | Serie 1 | `packages/ui/src/styles/globals.css` |
| `--chart-2` | `#cdc1ff` | Serie 2 | `packages/ui/src/styles/globals.css` |
| `--chart-3` | `#7cbf98` | Serie 3 | `packages/ui/src/styles/globals.css` |
| `--chart-4` | `#f2c56b` | Serie 4 | `packages/ui/src/styles/globals.css` |
| `--chart-5` | `#ff9b8f` | Serie 5 | `packages/ui/src/styles/globals.css` |

## Typography

| Token                 | Value                                               | Usage                                         | Source                               |
| --------------------- | --------------------------------------------------- | --------------------------------------------- | ------------------------------------ |
| `--font-inter`        | `Inter (next/font)`                                 | Variable de next/font para el cuerpo y la UI  | apps/*/src/app/layout.tsx            |
| `--font-source-serif` | `Source Serif 4 (next/font)`                        | Variable de next/font para títulos            | apps/*/src/app/layout.tsx            |
| `--font-plex-mono`    | `IBM Plex Mono (next/font)`                         | Variable de next/font para CUIT, ids y montos | apps/*/src/app/layout.tsx            |
| `--font-sans`         | `var(--font-inter), ui-sans-serif, system-ui, sans-serif` | Cuerpo y UI                                   | `packages/ui/src/styles/globals.css` |
| `--font-serif`        | `var(--font-source-serif), Georgia, serif` | h1–h3 y títulos de tarjeta                    | `packages/ui/src/styles/globals.css` |
| `--font-mono`         | `var(--font-plex-mono), ui-monospace, monospace`    | CUIT, ids y montos                            | `packages/ui/src/styles/globals.css` |

Numbers in tables use tabular figures (`tabular-nums`). Suggested scale: display 38–40px, h1 24–32px, body 15px, labels 12px uppercase.

## Radius

| Token         | Value                       | Usage                                | Source                               |
| ------------- | --------------------------- | ------------------------------------ | ------------------------------------ |
| `--radius`    | `0.375rem`                  | Base: 6px en controles               | `packages/ui/src/styles/globals.css` |
| `--radius-sm` | `calc(var(--radius) - 4px)` | Detalles chicos                      | `packages/ui/src/styles/globals.css` |
| `--radius-md` | `calc(var(--radius) - 2px)` | Controles compactos                  | `packages/ui/src/styles/globals.css` |
| `--radius-lg` | `var(--radius)`             | Botones e inputs (6px)               | `packages/ui/src/styles/globals.css` |
| `--radius-xl` | `calc(var(--radius) + 4px)` | Tarjetas e ítems de la barra (≈10px) | `packages/ui/src/styles/globals.css` |

## Shadows

| Token        | Value  | Usage                                                                          | Source                               |
| ------------ | ------ | ------------------------------------------------------------------------------ | ------------------------------------ |
| `box-shadow` | `none` | Convención, no es un token CSS: sin sombras, se usan bordes finos (`--border`) | `packages/ui/src/styles/globals.css` |

## Component rules

- **Button** (`packages/ui/src/components/button.tsx`): variantes `default|destructive|outline|secondary|ghost|link`; `destructive` usa `--destructive` + `--destructive-foreground`.
- **Badge**: conserva sus variantes y suma `queued|running|success|failed` (En cola, En curso, Completado, Fallido) con los tokens `--status-*`; forma de píldora, ícono + texto.
- **Card**: sin sombra, borde `--border`, `CardTitle` en serif.
- **Input**: borde `--input`, fondo `--card`, foco `--ring`, inválido con `--destructive`.
- **Toaster** (Sonner): usa los mismos tokens.
- **Icons**: Lucide, trazo 1.5. El estado nunca va solo en color: ícono + texto.
- **Sidebar**: 248px fijada, rail de 72px desplegable por hover o foco con teclado.

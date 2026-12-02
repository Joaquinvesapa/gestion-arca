# Design system

Referencia para quien construye UI en este repo: sobrio, denso para el trabajo diario y con estados que se entienden sin mirar el color. La dirección elegida es la **07 · Lavanda y violeta**. Los tokens viven en un solo archivo: `packages/ui/src/styles/globals.css`.

## Camino rápido

1. Usá las clases de Tailwind que mapean a tokens (`bg-card`, `text-muted-foreground`, `bg-status-success`), nunca hex sueltos.
2. Armá la pantalla con los componentes de `@gestion-arca/ui` (Button, Badge, Card, Input, Sidebar).
3. Mostrá cada estado con ícono + texto. Probá en claro y en oscuro.

| Si necesitás…                          | Andá a                                          |
| -------------------------------------- | ----------------------------------------------- |
| Un color                               | [Tokens](#tokens-por-modo)                      |
| Un componente                          | [Componentes](#componentes)                     |
| Cambiar un valor o sumar un componente | [Cómo cambiar un token](#cómo-cambiar-un-token) |
| Ver todo junto                         | `design/system.html`                            |

## Principios

- **Sobrio.** Superficies lavanda suaves, un solo color de acción, sin decoración.
- **Denso para trabajo diario.** Tablas y listas compactas, texto de cuerpo de 15px.
- **El estado nunca va solo en color.** Siempre ícono + texto.
- **Sin blanco ni negro puros.** El fondo claro es `#f8f5ff` y el texto `#241f4a`.
- **Sin azul genérico.** La acción es un índigo violáceo propio (`#5652d9`).

## Paleta

Origen (coolors): `#e5d9f2` `#f5efff` `#cdc1ff` `#a594f9` `#7371fc`.

`#7371fc` es **solo referencia**: con texto blanco llega a 3.9:1 y no alcanza AA (4.5:1). Por eso las acciones usan `#5652d9`, y en oscuro `#a594f9` con texto `#16142b`.

## Tokens por modo

Los valores claros están en `:root` y los oscuros en `.dark`. Cada token tiene mapeo en `@theme inline`, así que existe como utilidad de Tailwind (`bg-status-success`, `text-sidebar-muted-foreground`).

Tokens nuevos respecto de shadcn: `--destructive-foreground`, `--sidebar-muted-foreground`, `--sidebar-hover` y los ocho `--status-*`.

#### Superficies y texto

| Token                    | Claro     | Oscuro    | Uso                                        |
| ------------------------ | --------- | --------- | ------------------------------------------ |
| `--background`           | `#f8f5ff` | `#16142b` | Fondo de página                            |
| `--foreground`           | `#241f4a` | `#f5efff` | Texto principal                            |
| `--card`                 | `#fdfbff` | `#1e1b38` | Tarjetas                                   |
| `--popover`              | `#fdfbff` | `#1e1b38` | Menús y popovers (igual que `--card`)      |
| `--card-foreground`      | `#241f4a` | `#f5efff` | Texto sobre tarjeta                        |
| `--popover-foreground`   | `#241f4a` | `#f5efff` | Texto sobre popover                        |
| `--secondary`            | `#f0eafb` | `#27234a` | Fondo de botón secundario y zonas suaves   |
| `--muted`                | `#f0eafb` | `#27234a` | Fondos atenuados (igual que `--secondary`) |
| `--secondary-foreground` | `#241f4a` | `#f5efff` | Texto sobre secundario                     |
| `--muted-foreground`     | `#5b547a` | `#b9b1d9` | Texto de apoyo, etiquetas, ayudas          |
| `--accent`               | `#ece6ff` | `#2c2756` | Hover de ítems y botones fantasma          |
| `--accent-foreground`    | `#241f4a` | `#f5efff` | Texto sobre acento                         |
| `--border`               | `#e2d9f2` | `#322d57` | Bordes finos de tarjetas y separadores     |

#### Acción

| Token                      | Claro     | Oscuro    | Uso                                       |
| -------------------------- | --------- | --------- | ----------------------------------------- |
| `--primary`                | `#5652d9` | `#a594f9` | Botón principal, enlaces, énfasis         |
| `--primary-foreground`     | `#fdfbff` | `#16142b` | Texto sobre `--primary`                   |
| `--destructive`            | `#b3261e` | `#ff9b8f` | Acción destructiva y error de campo       |
| `--destructive-foreground` | `#fdfbff` | `#16142b` | Texto sobre `--destructive` (token nuevo) |
| `--input`                  | `#8f84bb` | `#6e66a3` | Borde de campos (3:1 contra el fondo)     |
| `--ring`                   | `#5652d9` | `#cdc1ff` | Anillo de foco                            |

#### Estados

| Token                 | Claro     | Oscuro    | Uso                         |
| --------------------- | --------- | --------- | --------------------------- |
| `--status-queued`     | `#59537a` | `#c9c2e3` | Texto e ícono de En cola    |
| `--status-queued-bg`  | `#ece7f6` | `#27234a` | Fondo de En cola            |
| `--status-running`    | `#7a4f00` | `#f2c56b` | Texto e ícono de En curso   |
| `--status-running-bg` | `#fbeac2` | `#3a2f14` | Fondo de En curso           |
| `--status-success`    | `#357a54` | `#7cbf98` | Texto e ícono de Completado |
| `--status-success-bg` | `#e6f4ea` | `#1a3025` | Fondo de Completado         |
| `--status-failed`     | `#b3261e` | `#ff9b8f` | Texto e ícono de Fallido    |
| `--status-failed-bg`  | `#fbe0dc` | `#47221f` | Fondo de Fallido            |

#### Barra lateral

| Token                          | Claro       | Oscuro      | Uso                                                    |
| ------------------------------ | ----------- | ----------- | ------------------------------------------------------ |
| `--sidebar`                    | `#e5d9f2`   | `#100e22`   | Fondo de la barra                                      |
| `--sidebar-foreground`         | `#241f4a`   | `#f5efff`   | Texto de la barra                                      |
| `--sidebar-muted-foreground`   | `#534b73`   | `#a59dc9`   | Texto secundario y etiquetas de la barra (token nuevo) |
| `--sidebar-primary`            | `#4f4bd0`   | `#a594f9`   | Marca activa, logo y fondo de insignia                 |
| `--sidebar-primary-foreground` | `#e5d9f2`   | `#100e22`   | Texto sobre `--sidebar-primary`                        |
| `--sidebar-accent`             | `#cdc1ff`   | `#2c2756`   | Ítem activo                                            |
| `--sidebar-accent-foreground`  | `#241f4a`   | `#f5efff`   | Texto del ítem activo                                  |
| `--sidebar-hover`              | `#dacdf0`   | `#1e1b38`   | Hover de ítems (token nuevo)                           |
| `--sidebar-border`             | `#241f4a1f` | `#f5efff1a` | Bordes de la barra (con transparencia)                 |
| `--sidebar-ring`               | `#4f4bd0`   | `#cdc1ff`   | Foco dentro de la barra                                |

#### Gráficos

| Token       | Claro     | Oscuro    | Uso     |
| ----------- | --------- | --------- | ------- |
| `--chart-1` | `#5652d9` | `#a594f9` | Serie 1 |
| `--chart-2` | `#a594f9` | `#cdc1ff` | Serie 2 |
| `--chart-3` | `#357a54` | `#7cbf98` | Serie 3 |
| `--chart-4` | `#c98a1a` | `#f2c56b` | Serie 4 |
| `--chart-5` | `#b3261e` | `#ff9b8f` | Serie 5 |

## Tipografía

| Rol         | Fuente                        | Dónde                      |
| ----------- | ----------------------------- | -------------------------- |
| Títulos     | Source Serif 4 (`font-serif`) | h1–h3 y títulos de tarjeta |
| Cuerpo y UI | Inter (`font-sans`)           | Todo el resto              |
| Datos       | IBM Plex Mono (`font-mono`)   | CUIT, ids y montos         |

Los números en tablas usan cifras tabulares (`tabular-nums`) para que las columnas alineen.

| Nivel     | Tamaño sugerido  |
| --------- | ---------------- |
| Display   | 38–40px          |
| h1        | 24–32px          |
| Cuerpo    | 15px             |
| Etiquetas | 12px, mayúsculas |

Las fuentes se cargan con `next/font/google` en el `layout.tsx` de cada app, con variables `--font-inter`, `--font-source-serif` y `--font-plex-mono`, que `globals.css` mapea a `--font-sans`, `--font-serif` y `--font-mono` con fuentes del sistema como respaldo.

## Forma

| Elemento                     | Regla                                         |
| ---------------------------- | --------------------------------------------- |
| Controles (botones, inputs)  | Radio 6px (`--radius: 0.375rem`)              |
| Tarjetas y ítems de la barra | ≈10px (`rounded-xl`, derivado de `--radius`)  |
| Separación                   | Bordes finos (`--border`) en lugar de sombras |

Las tarjetas no tienen sombra.

## Íconos

Lucide, trazo 1.5 en todo el sistema, salvo dentro de los badges, que usan 2 para que se lean bien a 14px. Un ícono va **siempre con texto** o con `aria-label`; un ícono suelto sin nombre accesible no se acepta.

## Componentes

Viven en `packages/ui/src/components/`.

### Button

| Variante      | Cuándo usarla                                           |
| ------------- | ------------------------------------------------------- |
| `default`     | La acción principal de la pantalla (una por vista)      |
| `secondary`   | Acción de apoyo junto a la principal                    |
| `outline`     | Acción neutra con borde, por ejemplo cancelar o filtros |
| `ghost`       | Acciones de baja jerarquía dentro de barras y tablas    |
| `link`        | Navegación dentro de un texto                           |
| `destructive` | Acciones que borran o no se pueden deshacer             |

`destructive` usa `--destructive` con `--destructive-foreground`; no hay `text-white` fijo.

### Badge

Conserva sus variantes y suma cuatro de estado, con forma de píldora y pensadas para ícono + etiqueta:

| Variante  | Etiqueta   | Ícono (Lucide) | Cuándo                       |
| --------- | ---------- | -------------- | ---------------------------- |
| `queued`  | En cola    | `Clock`        | La gestión espera su turno   |
| `running` | En curso   | `LoaderCircle` | El worker la está ejecutando |
| `success` | Completado | `CircleCheck`  | Terminó bien                 |
| `failed`  | Fallido    | `CircleX`      | Terminó con error            |

Usan los tokens `--status-*` y `--status-*-bg`. Siempre mostrá ícono y etiqueta juntos.

### Card

Sin sombra, con borde `--border`. `CardTitle` usa la fuente serif.

### Input

Borde `--input`, fondo `--card`, foco con `--ring`. En estado inválido (`aria-invalid`) el borde y el mensaje usan `--destructive`; el mensaje de error va como texto, no solo como borde rojo.

### Toaster

Sonner funciona con los mismos tokens; no necesita estilos propios.

## Barra lateral

Componente en `packages/ui`, usado por el shell de la app. Solo **Panel** navega; Clientes, Gestiones, Archivos y Configuración aparecen deshabilitados con "Próximamente".

| Aspecto            | Comportamiento                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Por defecto        | Fijada (pinned), 248px, empuja el contenido                                                                         |
| Despinada          | Rail de 72px solo con íconos; el contenido ocupa el ancho                                                           |
| Hover              | Con la barra despinada, a los 120ms abre a 248px **sobre** el contenido, sin moverlo                                |
| Salida             | Se cierra 250ms después de que el mouse se va                                                                       |
| Teclado            | Abre con `:focus-visible` dentro de la barra (no con `:focus-within` a secas)                                       |
| Etiquetas          | Se desvanecen cuando está colapsada                                                                                 |
| Botón de fijar     | Arriba a la derecha, con `aria-pressed`                                                                             |
| Atajo              | `[` alterna fijar; se ignora dentro de campos o con modificadores                                                   |
| Persistencia       | La elección se guarda en `localStorage`                                                                             |
| Pantallas angostas | Sin elección guardada y con viewport menor a 1024px, arranca despinada                                              |
| Movimiento         | Con `prefers-reduced-motion` no hay animación                                                                       |
| Pie                | Botón de tema y bloque de usuario (nombre y usuario, hasta que la sesión tenga nombre de estudio) con cerrar sesión |

Accesibilidad: el botón de fijar expone `aria-pressed`, los ítems deshabilitados se exponen como enlaces con `aria-disabled="true"` (sin foco, con "Próximamente" en el nombre accesible), el foco por teclado abre la barra y siempre se ve.

## Tema

Sigue al sistema, con botón para cambiar. Usa `next-themes` con `attribute="class"`, `defaultTheme="system"`, `enableSystem`, y la elección queda guardada. `<html>` lleva `suppressHydrationWarning`. El botón está en el pie de la barra y dice "Modo oscuro" o "Modo claro". La landing sigue al sistema y no tiene botón.

## Accesibilidad

- Texto: contraste AA, mínimo 4.5:1.
- Controles, bordes de campos y foco: mínimo 3:1.
- Foco siempre visible (anillo `--ring`).
- El estado nunca va solo en color: ícono + texto.
- `prefers-reduced-motion` desactiva animaciones, incluido el giro de `LoaderCircle`.
- Íconos con texto o `aria-label`.

## Cómo cambiar un token

1. Editá el valor en `packages/ui/src/styles/globals.css` (`:root` para claro, `.dark` para oscuro). Es el único archivo con valores.
2. Si el token es nuevo, sumá su mapeo en `@theme inline` (`--color-<nombre>: var(--<nombre>)`) para tener la utilidad de Tailwind.
3. Actualizá este documento y `design/system.md` con el mismo valor.
4. Revisá contraste AA en ambos modos.

**Sumar un componente shadcn:** dentro de `packages/ui`, `pnpm dlx shadcn@latest add <componente>`. Después adaptalo: reemplazá colores fijos por tokens, sin sombras, radio de los tokens, ícono Lucide con trazo 1.5, y agregá el estado con ícono + texto si aplica.

## Artboards

Elegida: [07 · Lavanda y violeta](../design/design-system-directions/07-lavanda-y-violeta.html).

Alternativas: [01 · Cálido papel contable](../design/design-system-directions/01-calido-papel-contable.html), [02 · Frío pino](../design/design-system-directions/02-frio-pino.html), [03 · Mezcla arcilla y agua](../design/design-system-directions/03-mezcla-arcilla-y-agua.html), [04 · Cálido con sidebar](../design/design-system-directions/04-calido-con-sidebar.html), [05 · Lavanda y marino](../design/design-system-directions/05-lavanda-y-marino.html), [06 · Ciruela y rosa](../design/design-system-directions/06-ciruela-y-rosa.html).

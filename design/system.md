# Design system — gestion-arca (current baseline)

> **Status: placeholder.** The source declares these values as the shadcn
> `neutral` defaults "until the visual identity is defined". Proposed
> replacements are being explored in `design/design-system-directions/`.
> Fonts are placeholders too: Geist / Geist Mono via `next/font`
> (`apps/app/src/app/layout.tsx`). Icon library: Lucide (`packages/ui/components.json`).

## Colors — light (`:root`)

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--radius` | `0.625rem` | Base radius | `packages/ui/src/styles/globals.css` |
| `--background` | `oklch(1 0 0)` | background role | `packages/ui/src/styles/globals.css` |
| `--foreground` | `oklch(0.145 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--card` | `oklch(1 0 0)` | card role | `packages/ui/src/styles/globals.css` |
| `--card-foreground` | `oklch(0.145 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--popover` | `oklch(1 0 0)` | popover role | `packages/ui/src/styles/globals.css` |
| `--popover-foreground` | `oklch(0.145 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--primary` | `oklch(0.205 0 0)` | primary role | `packages/ui/src/styles/globals.css` |
| `--primary-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--secondary` | `oklch(0.97 0 0)` | secondary role | `packages/ui/src/styles/globals.css` |
| `--secondary-foreground` | `oklch(0.205 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--muted` | `oklch(0.97 0 0)` | muted role | `packages/ui/src/styles/globals.css` |
| `--muted-foreground` | `oklch(0.556 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--accent` | `oklch(0.97 0 0)` | accent role | `packages/ui/src/styles/globals.css` |
| `--accent-foreground` | `oklch(0.205 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | destructive role | `packages/ui/src/styles/globals.css` |
| `--border` | `oklch(0.922 0 0)` | border role | `packages/ui/src/styles/globals.css` |
| `--input` | `oklch(0.922 0 0)` | input role | `packages/ui/src/styles/globals.css` |
| `--ring` | `oklch(0.708 0 0)` | ring role | `packages/ui/src/styles/globals.css` |
| `--chart-1` | `oklch(0.646 0.222 41.116)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-2` | `oklch(0.6 0.118 184.704)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-3` | `oklch(0.398 0.07 227.392)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-4` | `oklch(0.828 0.189 84.429)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-5` | `oklch(0.769 0.188 70.08)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--sidebar` | `oklch(0.985 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-foreground` | `oklch(0.145 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary` | `oklch(0.205 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent` | `oklch(0.97 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent-foreground` | `oklch(0.205 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-border` | `oklch(0.922 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-ring` | `oklch(0.708 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |

## Colors — dark (`.dark`)

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--background` | `oklch(0.145 0 0)` | background role | `packages/ui/src/styles/globals.css` |
| `--foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--card` | `oklch(0.205 0 0)` | card role | `packages/ui/src/styles/globals.css` |
| `--card-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--popover` | `oklch(0.205 0 0)` | popover role | `packages/ui/src/styles/globals.css` |
| `--popover-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--primary` | `oklch(0.922 0 0)` | primary role | `packages/ui/src/styles/globals.css` |
| `--primary-foreground` | `oklch(0.205 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--secondary` | `oklch(0.269 0 0)` | secondary role | `packages/ui/src/styles/globals.css` |
| `--secondary-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--muted` | `oklch(0.269 0 0)` | muted role | `packages/ui/src/styles/globals.css` |
| `--muted-foreground` | `oklch(0.708 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--accent` | `oklch(0.269 0 0)` | accent role | `packages/ui/src/styles/globals.css` |
| `--accent-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--destructive` | `oklch(0.704 0.191 22.216)` | destructive role | `packages/ui/src/styles/globals.css` |
| `--border` | `oklch(1 0 0 / 10%)` | border role | `packages/ui/src/styles/globals.css` |
| `--input` | `oklch(1 0 0 / 15%)` | input role | `packages/ui/src/styles/globals.css` |
| `--ring` | `oklch(0.556 0 0)` | ring role | `packages/ui/src/styles/globals.css` |
| `--chart-1` | `oklch(0.488 0.243 264.376)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-2` | `oklch(0.696 0.17 162.48)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-3` | `oklch(0.769 0.188 70.08)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-4` | `oklch(0.627 0.265 303.9)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--chart-5` | `oklch(0.645 0.246 16.439)` | Chart series | `packages/ui/src/styles/globals.css` |
| `--sidebar` | `oklch(0.205 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary` | `oklch(0.488 0.243 264.376)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-primary-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent` | `oklch(0.269 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-accent-foreground` | `oklch(0.985 0 0)` | Text on its paired surface | `packages/ui/src/styles/globals.css` |
| `--sidebar-border` | `oklch(1 0 0 / 10%)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |
| `--sidebar-ring` | `oklch(0.556 0 0)` | Sidebar surface/role | `packages/ui/src/styles/globals.css` |

## Theme mapping and radius (`@theme inline`)

| Token | Value | Usage | Source |
| --- | --- | --- | --- |
| `--font-sans` | `var(--font-sans)` | font-sans role | `packages/ui/src/styles/globals.css` |
| `--font-mono` | `var(--font-mono)` | font-mono role | `packages/ui/src/styles/globals.css` |
| `--radius-sm` | `calc(var(--radius) - 4px)` | radius-sm role | `packages/ui/src/styles/globals.css` |
| `--radius-md` | `calc(var(--radius) - 2px)` | radius-md role | `packages/ui/src/styles/globals.css` |
| `--radius-lg` | `var(--radius)` | radius-lg role | `packages/ui/src/styles/globals.css` |
| `--radius-xl` | `calc(var(--radius) + 4px)` | radius-xl role | `packages/ui/src/styles/globals.css` |

## Typography

- `--font-sans`: Geist (placeholder), `apps/app/src/app/layout.tsx`
- `--font-mono`: Geist Mono (placeholder), `apps/app/src/app/layout.tsx`

## Components

shadcn `new-york` style, `packages/ui/src/components/`: badge, button, card, input, label, separator, sonner.

## Spacing and shadows

No custom tokens; Tailwind 4 defaults.

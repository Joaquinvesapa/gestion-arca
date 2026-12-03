import { GuardedLink } from "@/components/guarded-link";

export type BreadcrumbItem = { label: string; href?: string };

/** Breadcrumb trail; the last item is the current page. Links ask before leaving a dirty form. */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Ruta" className="mb-2.5 text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-1.5">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {item.href ? (
              <GuardedLink
                href={item.href}
                className="rounded-sm underline-offset-2 hover:underline"
              >
                {item.label}
              </GuardedLink>
            ) : (
              <span aria-current="page" className="[overflow-wrap:anywhere]">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

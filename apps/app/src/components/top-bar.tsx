import { Badge } from "@gestion-arca/ui/components/badge";

import { GuardedLink } from "@/components/guarded-link";

export type TopBarProps = {
  /** "Nombre Apellido", or "@usuario" while the profile is incomplete. */
  displayName: string;
  initials: string;
  /** Profile photo; initials are shown without it. */
  imageUrl?: string;
  /** Shows the "Perfil incompleto" pill. */
  incomplete?: boolean;
};

/** Top bar of the content area: who is signed in, linking to the profile. */
export function TopBar({ displayName, initials, imageUrl, incomplete = false }: TopBarProps) {
  return (
    <header
      aria-label="Usuario"
      className="flex min-h-[60px] items-center gap-3 border-b border-border px-12"
    >
      <GuardedLink
        href="/perfil"
        className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-3.5 pl-1 font-semibold text-foreground no-underline outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span
          aria-hidden="true"
          className="grid size-8 flex-none place-items-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground"
        >
          {imageUrl ? (
            // oxlint-disable-next-line nextjs/no-img-element -- small authenticated avatar, no optimization needed.
            <img src={imageUrl} alt="" className="size-full object-cover" />
          ) : (
            initials
          )}
        </span>
        <span>{displayName}</span>
      </GuardedLink>
      {incomplete ? <Badge variant="running">Perfil incompleto</Badge> : null}
    </header>
  );
}

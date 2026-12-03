"use client";

import {
  Folder,
  LayoutDashboard,
  Play,
  Sidebar,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarLabel,
  SidebarList,
  SidebarNav,
  SlidersHorizontal,
  User,
  Users,
} from "@gestion-arca/ui/components/sidebar";
import { ThemeToggle } from "@gestion-arca/ui/components/theme-toggle";
import { usePathname } from "next/navigation";

import { GuardedLink } from "@/components/guarded-link";
import { SignOutItem } from "@/components/sign-out-item";

type AppSidebarProps = {
  /** Top bar rendered above the page content. */
  topBar: React.ReactNode;
  /** Pre-paint script rendered by a Server Component. */
  prelude?: React.ReactNode;
  /** Profile not completed yet: every item except "Mi perfil" is disabled (S2). */
  incomplete?: boolean;
  children: React.ReactNode;
};

export function AppSidebar({ topBar, prelude, incomplete = false, children }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar
      prelude={prelude}
      content={
        <div className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)]">
          {topBar}
          <main id="contenido" className="min-w-0 overflow-auto px-12 pt-9 pb-8">
            {children}
          </main>
        </div>
      }
    >
      <SidebarHeader>
        <GuardedLink href="/" className="sb-brand">
          <span className="sb-stamp" aria-hidden="true">
            g
          </span>
          <SidebarLabel>gestión arca</SidebarLabel>
        </GuardedLink>
      </SidebarHeader>
      <SidebarNav aria-label="Principal">
        <SidebarList>
          <SidebarItem
            icon={<LayoutDashboard />}
            label="Panel"
            href="/"
            linkComponent={GuardedLink}
            active={pathname === "/"}
            disabled={incomplete}
            disabledHint="Completá tu perfil"
          />
          <SidebarItem
            icon={<Users />}
            label="Clientes"
            href="/clientes"
            linkComponent={GuardedLink}
            active={pathname === "/clientes" || pathname.startsWith("/clientes/")}
            disabled={incomplete}
            disabledHint="Completá tu perfil"
          />
          <SidebarItem
            icon={<Play />}
            label="Gestiones"
            href="/gestiones"
            linkComponent={GuardedLink}
            active={pathname === "/gestiones" || pathname.startsWith("/gestiones/")}
            disabled={incomplete}
            disabledHint="Completá tu perfil"
          />
          <SidebarItem icon={<Folder />} label="Archivos" disabled />
        </SidebarList>
        <SidebarGroupLabel>Estudio</SidebarGroupLabel>
        <SidebarList>
          <SidebarItem
            icon={<User />}
            label="Mi perfil"
            href="/perfil"
            linkComponent={GuardedLink}
            active={pathname === "/perfil"}
          />
          <SidebarItem icon={<SlidersHorizontal />} label="Configuración" disabled />
        </SidebarList>
      </SidebarNav>
      <SidebarFooter>
        <ThemeToggle />
        <SignOutItem />
      </SidebarFooter>
    </Sidebar>
  );
}

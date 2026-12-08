"use client";

import {
  Folder,
  LayoutDashboard,
  Play,
  Sidebar,
  SidebarFooter,
  SidebarGroupLabel,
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
import { ShellSlotProvider } from "@/components/shell-slot";
import { SignOutItem } from "@/components/sign-out-item";

type AppSidebarProps = {
  /** Top bar content (the shell renders the <header>). */
  topBar: React.ReactNode;
  /** Profile not completed yet: every item except "Mi perfil" is disabled (S2). */
  incomplete?: boolean;
  children: React.ReactNode;
};

export function AppSidebar({ topBar, incomplete = false, children }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <ShellSlotProvider>
      <Sidebar
        brand={
          <GuardedLink href="/" className="sb-brand">
            <span className="sb-stamp" aria-hidden="true">
              g
            </span>
            <SidebarLabel>gestión arca</SidebarLabel>
          </GuardedLink>
        }
        topBar={topBar}
        content={children}
      >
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
    </ShellSlotProvider>
  );
}

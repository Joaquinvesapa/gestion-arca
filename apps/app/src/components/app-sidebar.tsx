"use client";

import {
  Folder,
  LayoutDashboard,
  LogOut,
  Play,
  Sidebar,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarItem,
  SidebarLabel,
  SidebarList,
  SidebarNav,
  SidebarUser,
  SlidersHorizontal,
  Users,
} from "@gestion-arca/ui/components/sidebar";
import { ThemeToggle } from "@gestion-arca/ui/components/theme-toggle";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOutAction } from "@/app/actions";

type AppSidebarProps = {
  userName: string;
  /** Secondary line under the name (username; there is no studio name yet). */
  userDetail?: string;
  /** Pre-paint script rendered by a Server Component. */
  prelude?: React.ReactNode;
  children: React.ReactNode;
};

export function AppSidebar({ userName, userDetail, prelude, children }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar
      prelude={prelude}
      content={
        <main id="contenido" className="min-w-0 overflow-auto px-12 pt-9 pb-8">
          {children}
        </main>
      }
    >
      <SidebarHeader>
        <Link href="/" className="sb-brand">
          <span className="sb-stamp" aria-hidden="true">
            g
          </span>
          <SidebarLabel>gestión arca</SidebarLabel>
        </Link>
      </SidebarHeader>
      <SidebarNav aria-label="Principal">
        <SidebarList>
          <SidebarItem
            icon={<LayoutDashboard />}
            label="Panel"
            href="/"
            linkComponent={Link}
            active={pathname === "/"}
          />
          <SidebarItem icon={<Users />} label="Clientes" disabled />
          <SidebarItem icon={<Play />} label="Gestiones" disabled />
          <SidebarItem icon={<Folder />} label="Archivos" disabled />
        </SidebarList>
        <SidebarGroupLabel>Estudio</SidebarGroupLabel>
        <SidebarList>
          <SidebarItem icon={<SlidersHorizontal />} label="Configuración" disabled />
        </SidebarList>
      </SidebarNav>
      <SidebarFooter>
        <ThemeToggle />
        <SidebarUser
          name={userName}
          detail={userDetail}
          action={
            <form action={signOutAction}>
              <button type="submit" className="sb-user-action" aria-label="Cerrar sesión">
                <LogOut aria-hidden="true" />
              </button>
            </form>
          }
        />
      </SidebarFooter>
    </Sidebar>
  );
}

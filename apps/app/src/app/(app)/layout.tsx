import { SIDEBAR_INIT_SCRIPT } from "@gestion-arca/ui/lib/sidebar-state";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/app-sidebar";
import { TopBar } from "@/components/top-bar";
import { UnsavedChangesProvider } from "@/components/unsaved-changes-provider";
import { getAuth } from "@/lib/auth";
import { initialsFor } from "@/lib/display-name";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  // T2 adds firstName/lastName, the photo and the "Perfil incompleto" state.
  const { name, username } = session.user;
  const displayName = name.trim() || (username ? `@${username}` : "Mi perfil");

  return (
    <UnsavedChangesProvider>
      <AppSidebar
        // Pre-paint script (see @gestion-arca/ui/lib/sidebar-state): rendered by this Server
        // Component so server and client trees match and a stored "unpinned" never flashes.
        prelude={<script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />}
        topBar={<TopBar displayName={displayName} initials={initialsFor(name, username)} />}
      >
        {children}
      </AppSidebar>
    </UnsavedChangesProvider>
  );
}

import { SIDEBAR_INIT_SCRIPT } from "@gestion-arca/ui/lib/sidebar-state";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/app-sidebar";
import { getAuth } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  return (
    <AppSidebar
      // Pre-paint script (see @gestion-arca/ui/lib/sidebar-state): rendered by this Server
      // Component so server and client trees match and a stored "unpinned" never flashes.
      prelude={<script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />}
      userName={session.user.name}
      userDetail={session.user.username ?? undefined}
    >
      {children}
    </AppSidebar>
  );
}

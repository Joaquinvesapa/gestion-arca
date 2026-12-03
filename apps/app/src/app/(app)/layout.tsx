import { PrePaintScript } from "@gestion-arca/ui/components/pre-paint-script";
import { SIDEBAR_INIT_SCRIPT } from "@gestion-arca/ui/lib/sidebar-state";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/app-sidebar";
import { TopBar } from "@/components/top-bar";
import { UnsavedChangesProvider } from "@/components/unsaved-changes-provider";
import { profileInitials } from "@/lib/display-name";
import { getSessionUser, profileComplete } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  // Pages enforce the onboarding redirect themselves; the layout only reflects the state.
  const incomplete = !profileComplete(user);
  const displayName = incomplete
    ? user.username
      ? `@${user.username}`
      : "Mi perfil"
    : user.name.trim();

  return (
    <UnsavedChangesProvider>
      <AppSidebar
        // Pre-paint script (see @gestion-arca/ui/lib/sidebar-state): rendered by this Server
        // Component so server and client trees match and a stored "unpinned" never flashes.
        prelude={<PrePaintScript html={SIDEBAR_INIT_SCRIPT} />}
        incomplete={incomplete}
        topBar={
          <TopBar
            displayName={displayName}
            initials={profileInitials(user.firstName, user.lastName, user.username)}
            imageUrl={user.image ?? undefined}
            incomplete={incomplete}
          />
        }
      >
        {children}
      </AppSidebar>
    </UnsavedChangesProvider>
  );
}

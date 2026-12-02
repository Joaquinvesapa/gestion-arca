import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppSidebar } from "@/components/app-sidebar";
import { getAuth } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  return (
    <AppSidebar userName={session.user.name} userDetail={session.user.username ?? undefined}>
      {children}
    </AppSidebar>
  );
}

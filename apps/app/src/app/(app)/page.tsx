import { Card, CardContent, CardHeader, CardTitle } from "@gestion-arca/ui/components/card";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/lib/auth";

export default async function DashboardPage() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold">Hola, {session.user.name}</h1>
        <p className="text-muted-foreground">Esta es tu base para gestionar tu estudio en ARCA.</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Tu panel</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <p>Acá van a vivir tus clientes y tus gestiones masivas en ARCA.</p>
        </CardContent>
      </Card>
    </div>
  );
}

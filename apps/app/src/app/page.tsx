import { Button } from "@gestion-arca/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@gestion-arca/ui/components/card";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAuth } from "@/lib/auth";

import { signOutAction } from "./actions";

export default async function DashboardPage() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6">
      <Card>
        <CardHeader>
          <CardTitle>Hola, {session.user.name}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-muted-foreground">
          <p>Acá van a vivir tus clientes y tus gestiones masivas en ARCA.</p>
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Cerrar sesión
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

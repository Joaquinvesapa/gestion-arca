import { buenosAiresToday, publicOperations } from "@gestion-arca/arca";

import { GestionLauncher } from "@/components/gestion-launcher";
import { listGestionClients } from "@/lib/gestiones";
import { requireUser } from "@/lib/session";

export default async function NewGestionPage() {
  const user = await requireUser();
  const clients = await listGestionClients(user.id);
  const operations = publicOperations().map(({ id, label }) => ({ id, label }));

  return <GestionLauncher clients={clients} operations={operations} today={buenosAiresToday()} />;
}

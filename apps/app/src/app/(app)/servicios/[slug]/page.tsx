import { buenosAiresToday, getOperation } from "@gestion-arca/arca";
import { notFound } from "next/navigation";

import { GestionLauncher } from "@/components/gestion-launcher";
import { isPublicOperation } from "@/lib/gestion-operations";
import { listGestionClients } from "@/lib/gestiones";
import { requireUser } from "@/lib/session";

export default async function ServicioConfigPage({ params }: PageProps<"/servicios/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  if (!isPublicOperation(slug)) notFound();

  const op = getOperation(slug);
  const clients = await listGestionClients(user.id);

  return (
    <GestionLauncher
      clients={clients}
      operation={{ id: op.id, label: op.label, description: op.description }}
      today={buenosAiresToday()}
    />
  );
}

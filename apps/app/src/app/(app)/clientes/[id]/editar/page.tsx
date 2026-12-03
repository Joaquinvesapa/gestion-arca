import { notFound } from "next/navigation";

import { ClientForm } from "@/components/client-form";
import { formatDate, keyStateTitle } from "@/lib/client-labels";
import { getClient } from "@/lib/clients";
import { formatCuit } from "@/lib/cuit";
import { requireUser } from "@/lib/session";

export default async function EditClientPage({ params }: PageProps<"/clientes/[id]/editar">) {
  const user = await requireUser();
  const { id } = await params;
  const client = await getClient(user.id, id);
  if (!client) notFound();

  const credential = client.credential;
  return (
    <ClientForm
      mode="edit"
      client={{
        id: client.id,
        name: client.name,
        cuit: formatCuit(client.cuit),
        ivaCondition: client.ivaCondition,
        active: client.active,
        loadedOn: formatDate(client.createdAt),
        stored: credential
          ? {
              status: credential.status,
              title: keyStateTitle(credential.status, credential.lastLoginAt),
            }
          : null,
      }}
    />
  );
}

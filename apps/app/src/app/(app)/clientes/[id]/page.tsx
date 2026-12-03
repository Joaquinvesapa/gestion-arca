import { buttonVariants } from "@gestion-arca/ui/components/button";
import { Key, Lock, CircleX, Clock, Pencil } from "@gestion-arca/ui/components/icons";
import { cn } from "@gestion-arca/ui/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/breadcrumb";
import { ClientActiveToggle } from "@/components/client-active-toggle";
import { ActivePill } from "@/components/client-status";
import { formatDate, ivaLabel, keyStateDescription, keyStateTitle } from "@/lib/client-labels";
import { clientEditHref } from "@/lib/client-origin";
import { getClient } from "@/lib/clients";
import { formatCuit } from "@/lib/cuit";
import { requireUser } from "@/lib/session";

const KEY_ICON = { saved: Lock, untested: Clock, rejected: CircleX } as const;
const KEY_ICON_STYLE = {
  saved: "bg-status-success-bg text-status-success",
  untested: "bg-status-queued-bg text-status-queued",
  rejected: "bg-status-failed-bg text-status-failed",
} as const;

export default async function ClientPage({ params }: PageProps<"/clientes/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const client = await getClient(user.id, id);
  if (!client) notFound();

  const status = client.credential?.status ?? "untested";
  const KeyIcon = KEY_ICON[status];
  const cuit = formatCuit(client.cuit);

  return (
    <div className="mx-auto flex max-w-[880px] flex-col pb-10">
      <Breadcrumb items={[{ label: "Clientes", href: "/clientes" }, { label: client.name }]} />
      <header className="flex items-end justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{client.name}</h1>
          <p className="flex flex-wrap items-center gap-2.5 text-muted-foreground">
            <span className="font-mono text-sm tabular-nums">{cuit}</span>
            <span aria-hidden="true">·</span>
            <span>{ivaLabel(client.ivaCondition)}</span>
            <ActivePill active={client.active} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={clientEditHref(client.id, "ficha")}
            className={buttonVariants({ size: "lg" })}
          >
            <Pencil aria-hidden="true" />
            Editar
          </Link>
          <ClientActiveToggle id={client.id} name={client.name} active={client.active} />
        </div>
      </header>

      <div className="mt-7 flex flex-col gap-8">
        <section aria-labelledby="s-datos" className="border-t border-border pt-5">
          <h2 id="s-datos" className="mb-4 text-xl font-semibold">
            Datos
          </h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-[13px] font-semibold text-muted-foreground">
                Nombre o razón social
              </dt>
              <dd className="mt-0.5 [overflow-wrap:anywhere]">{client.name}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-semibold text-muted-foreground">CUIT</dt>
              <dd className="mt-0.5 font-mono text-sm tabular-nums">{cuit}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-semibold text-muted-foreground">
                Condición frente al IVA
              </dt>
              <dd className="mt-0.5">{ivaLabel(client.ivaCondition)}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-semibold text-muted-foreground">Estado</dt>
              <dd className="mt-0.5">{client.active ? "Activo" : "Inactivo"}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-semibold text-muted-foreground">Cargado el</dt>
              <dd className="mt-0.5">{formatDate(client.createdAt)}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby="s-clave" className="border-t border-border pt-5">
          <h2 id="s-clave" className="mb-4 text-xl font-semibold">
            Clave fiscal de ARCA
          </h2>
          <div className="flex items-center gap-3 rounded-lg border border-input bg-card p-3">
            <span
              className={cn(
                "grid size-9 flex-none place-items-center rounded-full",
                KEY_ICON_STYLE[status],
              )}
            >
              <KeyIcon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <b className="block text-sm">
                {keyStateTitle(status, client.credential?.lastLoginAt ?? null)}
              </b>
              <span
                className={cn(
                  "block text-[13px] text-muted-foreground",
                  status === "rejected" && "text-destructive",
                )}
              >
                {keyStateDescription(status)}
              </span>
            </div>
            <Link
              href={clientEditHref(client.id, "ficha")}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Key aria-hidden="true" />
              Cambiar clave
            </Link>
          </div>
          <p className="mt-2.5 text-[13px] text-muted-foreground">
            La clave se guarda cifrada y no se puede ver.
          </p>
        </section>

        <section aria-labelledby="s-gestiones" className="border-t border-border pt-5">
          <h2 id="s-gestiones" className="mb-4 text-xl font-semibold">
            Últimas gestiones de este cliente
          </h2>
          {/* Real data arrives with the Gestiones feature; the user chose to show it empty (S8). */}
          <p className="border border-border bg-card px-5 py-7 text-muted-foreground">
            Todavía no participó en ninguna gestión
          </p>
        </section>
      </div>
    </div>
  );
}

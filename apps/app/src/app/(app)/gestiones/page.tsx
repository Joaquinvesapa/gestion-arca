import { buttonVariants } from "@gestion-arca/ui/components/button";
import { Plus } from "@gestion-arca/ui/components/icons";
import { Play } from "@gestion-arca/ui/components/sidebar";
import Link from "next/link";

import { GestionLive } from "@/components/gestion-live";
import { OverallBadge, ProgressBar, progressTone } from "@/components/gestion-status";
import { formatDateTime } from "@/lib/client-labels";
import {
  CONSTANCIA_OPERATION_ID,
  isoToDisplay,
  kindsLabel,
  operationTitle,
} from "@/lib/gestion-states";
import { listGestiones } from "@/lib/gestiones";
import { requireUser } from "@/lib/session";

const TH = "border-b border-border px-5 py-3 font-semibold";

export default async function GestionesPage() {
  const user = await requireUser();
  const gestiones = await listGestiones(user.id);
  const active = gestiones.some((g) => g.state === "running");

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col">
      <GestionLive active={active} />
      <header className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-semibold">Gestiones</h1>
          <p className="mt-1.5 text-muted-foreground">
            Cada gestión es una operación de ARCA lanzada sobre varios clientes a la vez.
          </p>
        </div>
        <Link href="/gestiones/nueva" className={buttonVariants({ size: "lg" })}>
          <Plus aria-hidden="true" />
          Nueva gestión
        </Link>
      </header>

      {gestiones.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border-strong bg-card px-6 py-14 text-center">
          <span className="mb-2 grid size-14 place-items-center rounded-full bg-accent text-primary">
            <Play className="size-6" aria-hidden="true" />
          </span>
          <h2 className="text-[22px] font-semibold">Todavía no lanzaste ninguna gestión</h2>
          <p className="max-w-[52ch] text-muted-foreground">
            Elegí una operación, los clientes y el período. Nosotros entramos a ARCA por vos, de a
            un cliente por vez, y te dejamos los archivos listos para bajar.
          </p>
          <Link
            href="/gestiones/nueva"
            className={buttonVariants({ size: "lg", className: "mt-3.5" })}
          >
            <Plus aria-hidden="true" />
            Nueva gestión
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-[13px] text-muted-foreground">
            Cada fila es una gestión. Entramos a ARCA de a un cliente por vez, así que una gestión
            grande tarda varios minutos.
          </p>
          <table className="mt-2 w-full border-collapse border border-border bg-card">
            <caption className="sr-only">Gestiones lanzadas</caption>
            <thead>
              <tr className="bg-secondary text-left text-xs tracking-wider text-muted-foreground uppercase">
                <th scope="col" className={TH}>
                  Operación
                </th>
                <th scope="col" className={TH}>
                  Lanzada
                </th>
                <th scope="col" className={TH}>
                  Período
                </th>
                <th scope="col" className={TH}>
                  Tipos
                </th>
                <th scope="col" className={TH}>
                  Progreso
                </th>
                <th scope="col" className={TH}>
                  Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {gestiones.map((g) => (
                <tr key={g.id} className="border-b border-border align-top last:border-b-0">
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/gestiones/${g.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {operationTitle(g.operationId, g.operationLabel)}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                    {formatDateTime(g.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap tabular-nums">
                    {g.dateFrom
                      ? `${isoToDisplay(g.dateFrom)} – ${isoToDisplay(g.dateTo)}`
                      : "Sin período"}
                  </td>
                  <td className="px-5 py-3.5">
                    {g.operationId === CONSTANCIA_OPERATION_ID
                      ? "PDF de ARCA"
                      : kindsLabel(g.kinds)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex min-w-[120px] flex-col gap-1.5">
                      <ProgressBar
                        done={g.progress.done}
                        total={g.progress.total}
                        label="Progreso de la gestión"
                        tone={progressTone(g.state)}
                      />
                      <small className="text-[13px] text-muted-foreground tabular-nums">
                        {g.progress.done} de {g.progress.total} trabajos
                      </small>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <OverallBadge state={g.state} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

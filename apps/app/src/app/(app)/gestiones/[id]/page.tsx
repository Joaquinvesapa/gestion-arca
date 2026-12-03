import { buttonVariants } from "@gestion-arca/ui/components/button";
import { ArrowLeft, Clock, LoaderCircle } from "@gestion-arca/ui/components/icons";
import { cn } from "@gestion-arca/ui/lib/utils";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/breadcrumb";
import { ArchiveIcon, ArrowRightIcon, FileIcon, SheetIcon } from "@/components/gestion-icons";
import { GestionLive } from "@/components/gestion-live";
import { GestionRetry } from "@/components/gestion-retry";
import { OverallBadge, PhaseBadge, ProgressBar, progressTone } from "@/components/gestion-status";
import { formatDateTime } from "@/lib/client-labels";
import { clientEditHref } from "@/lib/client-origin";
import { estimateSeconds, formatEstimate } from "@/lib/gestion-form";
import {
  countByPhase,
  isoToDisplay,
  jobMessage,
  kindsLabel,
  PHASE_LABELS,
  PHASES,
  type Phase,
} from "@/lib/gestion-states";
import { getGestion, type GestionJobView, type GestionKindView } from "@/lib/gestiones";
import { requireUser } from "@/lib/session";

const KIND_TITLES = { emitidos: "Emitidos", recibidos: "Recibidos" } as const;
const TH = "border-b border-border px-5 py-3 font-semibold";
const PILL =
  "inline-flex items-center rounded-full border border-border-strong bg-secondary px-2 py-px text-xs font-semibold whitespace-nowrap text-muted-foreground";

function parseFilter(value: string | string[] | undefined): Phase | "all" {
  const first = Array.isArray(value) ? value[0] : value;
  return PHASES.find((phase) => phase === first) ?? "all";
}

export default async function GestionPage({ params, searchParams }: PageProps<"/gestiones/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const detail = await getGestion(user.id, id);
  if (!detail) notFound();

  const filter = parseFilter((await searchParams).estado);
  const phases = detail.jobs.map((job) => job.phase);
  const counts = countByPhase(phases);
  const { total, done, failed, active } = detail.progress;
  const rows = detail.jobs.filter((job) => filter === "all" || job.phase === filter);
  const [launchedDate = "", launchedTime = ""] = formatDateTime(detail.createdAt).split(" ");
  const blocked = failed - detail.retryableJobs;

  const waiting = detail.jobs.filter((job) => job.phase !== "done" && job.phase !== "fail");
  const remaining = {
    clients: new Set(waiting.map((job) => job.clientId)).size,
    persons: waiting.length,
    kinds: detail.kinds.length || 1,
  };
  const remainingEstimate = estimateSeconds(remaining);

  const help =
    active > 0
      ? remainingEstimate
        ? `Quedan ${formatEstimate(remainingEstimate, remaining)} aproximados`
        : ""
      : failed > 0
        ? `${failed} ${failed === 1 ? "trabajo falló" : "trabajos fallaron"}`
        : "Terminó sin fallas";

  const filterLabels: [Phase | "all", string][] = [
    ["all", "Todos"],
    ["queue", PHASE_LABELS.queue],
    ["turn", PHASE_LABELS.turn],
    ["login", PHASE_LABELS.login],
    ["down", PHASE_LABELS.down],
    ["done", "Listos"],
    ["fail", "Fallaron"],
  ];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col pb-10">
      <GestionLive active={active > 0} />
      <Breadcrumb
        items={[
          { label: "Gestiones", href: "/gestiones" },
          { label: `${detail.operationLabel} · ${launchedDate}` },
        ]}
      />
      <header className="flex items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-semibold">{detail.operationLabel}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2.5 text-muted-foreground">
            <span>
              Lanzada el {launchedDate} a las {launchedTime} por {detail.launchedBy}
            </span>
            <OverallBadge state={detail.state} />
          </p>
        </div>
        <Link href="/gestiones" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ArrowLeft aria-hidden="true" />
          Volver a Gestiones
        </Link>
      </header>

      <section
        aria-labelledby="sum-t"
        className="mt-6 rounded-[10px] border border-border bg-card p-5"
      >
        <h2 id="sum-t" className="sr-only">
          Resumen de la gestión
        </h2>
        <dl className="grid gap-x-7 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[13px] font-semibold text-muted-foreground">Período</dt>
            <dd className="mt-0.5 tabular-nums">
              {isoToDisplay(detail.dateFrom)} – {isoToDisplay(detail.dateTo)}
            </dd>
            <dd className="text-[13px] text-muted-foreground">
              {detail.days} días · ARCA tiene datos hasta ayer
            </dd>
          </div>
          <div>
            <dt className="text-[13px] font-semibold text-muted-foreground">Tipos</dt>
            <dd className="mt-0.5">{kindsLabel(detail.kinds)}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-semibold text-muted-foreground">Clientes</dt>
            <dd className="mt-0.5 tabular-nums">{detail.clients}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-semibold text-muted-foreground">Personas (trabajos)</dt>
            <dd className="mt-0.5 tabular-nums">{total}</dd>
          </div>
        </dl>
        <div className="mt-5 border-t border-border pt-4.5">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-3">
            <b className="text-xl font-semibold tabular-nums">
              {done} de {total} trabajos listos
            </b>
            <span className="text-[13px] text-muted-foreground">{help}</span>
          </div>
          <ProgressBar
            done={done}
            total={total}
            label="Avance de la gestión"
            tone={progressTone(detail.state)}
            thick
          />
        </div>
        {active > 0 ? (
          <div className="mt-4 flex gap-3 rounded-[10px] border border-border-strong bg-accent px-4 py-3.5">
            <Clock className="mt-0.5 size-5 flex-none text-primary" aria-hidden="true" />
            <div>
              <b className="block font-semibold">Esto lleva su tiempo, y es a propósito</b>
              <span className="text-sm text-muted-foreground">
                Entramos a ARCA de a un cliente por vez, con 45 a 120 segundos entre ingresos, para
                que no nos tome como un robot. Podés cerrar esta pantalla: la gestión sigue y los
                archivos quedan guardados.
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          {detail.files > 0 ? (
            <a
              href={`/api/artifacts/runs/${detail.id}/zip`}
              download
              className={buttonVariants({
                variant: active > 0 ? "outline" : "default",
                size: "lg",
              })}
            >
              <ArchiveIcon aria-hidden="true" />
              Descargar todo (ZIP)
            </a>
          ) : (
            <button
              type="button"
              disabled
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <ArchiveIcon aria-hidden="true" />
              Descargar todo (ZIP)
            </button>
          )}
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {active > 0 ? "Por ahora incluye " : "Incluye "}
            {detail.files} {detail.files === 1 ? "archivo" : "archivos"} de los {done} trabajos
            listos: CSV de ARCA y Excel.
          </p>
        </div>
        {failed > 0 && active === 0 ? (
          <div>
            <GestionRetry runId={detail.id} count={detail.retryableJobs} />
            <p className="mt-1.5 max-w-[46ch] text-[13px] text-muted-foreground">
              {blocked > 0
                ? `${blocked} ${blocked === 1 ? "falló por algo que tenés que corregir primero" : "fallaron por algo que tenés que corregir primero"} (clave o relaciones): no se reintentan hasta entonces.`
                : "Solo se vuelven a correr los trabajos que fallaron."}
            </p>
          </div>
        ) : null}
      </div>

      <nav aria-label="Filtrar trabajos por estado" className="mt-4.5 flex flex-wrap gap-2">
        {filterLabels
          .filter(([value]) => value === "all" || counts[value] > 0 || filter === value)
          .map(([value, label]) => (
            <Link
              key={value}
              href={
                value === "all"
                  ? `/gestiones/${detail.id}`
                  : `/gestiones/${detail.id}?estado=${value}`
              }
              aria-current={filter === value ? "true" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center gap-2 rounded-full border border-border-strong bg-card px-3 py-1 text-sm hover:bg-secondary",
                filter === value && "border-primary bg-accent font-semibold",
              )}
            >
              {label} <span className="text-muted-foreground tabular-nums">{counts[value]}</span>
            </Link>
          ))}
      </nav>

      <table className="mt-3.5 w-full table-fixed border-collapse border border-border bg-card">
        <caption className="sr-only">Trabajos de la gestión: uno por cliente y persona</caption>
        <thead>
          <tr className="bg-secondary text-left text-xs tracking-wider text-muted-foreground uppercase">
            <th scope="col" className={cn(TH, "w-[30%]")}>
              Cliente → persona
            </th>
            <th scope="col" className={cn(TH, "w-[30%]")}>
              Estado
            </th>
            <th scope="col" className={TH}>
              Comprobantes y archivos
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((job) => (
            <tr key={job.id} className="border-b border-border align-top last:border-b-0">
              <td className="px-5 py-3.5">
                <Who job={job} />
              </td>
              <td className="px-5 py-3.5">
                <PhaseBadge phase={job.phase} />
                <JobNote job={job} />
                {job.retryable ? (
                  <div className="mt-2">
                    <GestionRetry
                      runId={detail.id}
                      count={1}
                      job={{ id: job.id, label: `${job.clientName} → ${job.personName}` }}
                    />
                  </div>
                ) : null}
              </td>
              <td className="px-5 py-3.5">
                <Results job={job} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3.5 text-[13px] text-muted-foreground">
        Cada trabajo es un cliente y una persona. Los que comparten cliente comparten el ingreso a
        ARCA. El CSV es el original de ARCA; el Excel lo generamos nosotros a partir de él.
      </p>
    </div>
  );
}

function Who({ job }: { job: GestionJobView }) {
  if (job.own) {
    return (
      <div>
        <b className="block font-semibold [overflow-wrap:anywhere]">{job.clientName}</b>
        <span className="font-mono text-[13px] text-muted-foreground tabular-nums">{job.cuit}</span>
      </div>
    );
  }
  return (
    <div>
      <b className="block font-semibold [overflow-wrap:anywhere]">{job.clientName}</b>
      <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        <span>{job.personName}</span>
        <span className={PILL}>Representada</span>
      </span>
      <span className="font-mono text-[13px] text-muted-foreground tabular-nums">{job.cuit}</span>
    </div>
  );
}

function JobNote({ job }: { job: GestionJobView }) {
  const message = jobMessage(job.phase, job.retrying, job.error);
  if (!message) return null;
  const failed = job.phase === "fail";
  return (
    <span
      className={cn(
        "mt-1.5 block max-w-[44ch] text-[13px]",
        failed ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {message}
      {failed && job.advice ? (
        <>
          {" "}
          <Link
            href={
              job.advice === "clave"
                ? clientEditHref(job.clientId, "ficha")
                : `/clientes/${job.clientId}`
            }
            className="font-semibold text-primary underline-offset-2 hover:underline"
          >
            {job.advice === "clave" ? "Ir a la ficha" : "Ir a las relaciones"}
          </Link>
        </>
      ) : null}
    </span>
  );
}

function Results({ job }: { job: GestionJobView }) {
  if (job.phase === "fail") return <span className="text-muted-foreground">Sin archivos</span>;
  return (
    <div className="flex flex-col gap-1.5">
      {job.kinds.map((kind) => (
        <div key={kind.kind} className="flex min-h-[34px] flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="min-w-[72px] font-semibold">{KIND_TITLES[kind.kind]}</span>
          <KindResult job={job} kind={kind} />
        </div>
      ))}
    </div>
  );
}

function DownloadLink({
  id,
  label,
  aria,
  children,
}: {
  id: string;
  label: string;
  aria: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`/api/artifacts/${id}`}
      download
      aria-label={aria}
      className={buttonVariants({ variant: "ghost", size: "sm" })}
    >
      {children}
      {label}
    </a>
  );
}

function KindResult({ job, kind }: { job: GestionJobView; kind: GestionKindView }) {
  const title = KIND_TITLES[kind.kind];
  if (kind.state === "doing") {
    return (
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <LoaderCircle
          className="size-3.5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Descargando…
      </span>
    );
  }
  if (kind.state === "wait")
    return <span className="text-sm text-muted-foreground">Pendiente</span>;
  if (kind.count === 0) {
    return <span className="text-sm text-muted-foreground">Sin comprobantes en el período</span>;
  }
  return (
    <>
      <span className="min-w-[120px] text-sm text-muted-foreground tabular-nums">
        {kind.warning
          ? "No pudimos generar el Excel: ARCA cambió el formato del archivo"
          : kind.count === null
            ? "Listo"
            : `${kind.count} comprobantes`}
      </span>
      <span className="flex flex-wrap gap-1">
        {kind.csvId ? (
          <DownloadLink
            id={kind.csvId}
            label="CSV de ARCA"
            aria={`Descargar CSV de ARCA de ${title}, ${job.personName}`}
          >
            <FileIcon aria-hidden="true" />
          </DownloadLink>
        ) : null}
        {kind.xlsxId ? (
          <DownloadLink
            id={kind.xlsxId}
            label="Excel"
            aria={`Descargar Excel de ${title}, ${job.personName}`}
          >
            <SheetIcon aria-hidden="true" />
          </DownloadLink>
        ) : null}
      </span>
    </>
  );
}

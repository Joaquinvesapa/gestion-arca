import type { Page } from "playwright";
import { z } from "zod";

import { ArcaError } from "../../errors.ts";
import { defineOperation, type OperationContext, type SavedArtifact } from "../../operation.ts";
import { pause, STEP_PAUSE_MS } from "../../pacing.ts";
import { openPortalService } from "../../session/portal.ts";
import { buenosAiresToday } from "../mis-comprobantes/params.ts";
import { parseConstanciaText } from "./parse.ts";

export const CONSTANCIA_INSCRIPCION_OPERATION = "constancia-inscripcion";

export { parseConstanciaText, type ParsedConstancia } from "./parse.ts";

export type ConstanciaTipo = "inscripcion" | "opcion-monotributo";

export interface ConstanciaDocument {
  tipo: ConstanciaTipo;
  /** ISO dates (YYYY-MM-DD); null when the page did not show them (see `warnings`). */
  validFrom: string | null;
  validUntil: string | null;
  verifier: string | null;
  /** HH:MM:SS. */
  issuedAt: string | null;
  file: SavedArtifact;
}

export interface ConstanciaInscripcionResult {
  targetCuit: string;
  /** ARCA's word: the tipo selector only appears for monotributistas. */
  monotributista: boolean;
  /** Inscripción first, then Opción - Monotributo when ARCA offers it. */
  documents: ConstanciaDocument[];
  warnings?: string[];
}

export const constanciaInscripcionParamsSchema = z.object({}).strict();
export type ConstanciaInscripcionParams = z.infer<typeof constanciaInscripcionParamsSchema>;

export interface ConstanciaInscripcionOptions {
  /** Budget for each navigation and wait. */
  timeoutMs?: number;
  /** Pause between page transitions; defaults to a random 1.5-4 s. */
  pauseBetweenSteps?: (signal: AbortSignal) => Promise<void>;
}

const SERVICE_PATH = "/padron-puc-consulta-internet/";
const CHOOSER_TEXT = "Elegí una persona para ingresar";
const CONSTANCIA_TEXT = "CONSTANCIA DE INSCRIPCION";
const SELECTOR = "select[name=tipoCertificado]";
const SUBMIT = "input[type=submit][value=Consultar]";

const TIPOS: Record<
  ConstanciaTipo,
  { option: string; kind: string; filePrefix: string; label: string }
> = {
  inscripcion: {
    option: "1",
    kind: "constancia-inscripcion-pdf",
    filePrefix: "constancia-inscripcion",
    label: "Inscripción",
  },
  "opcion-monotributo": {
    option: "2",
    kind: "constancia-opcion-monotributo-pdf",
    filePrefix: "constancia-opcion-monotributo",
    label: "Opción - Monotributo",
  },
};

const unexpected = (message: string) => new ArcaError("UNEXPECTED_PAGE", message);
const digits = (value: string): string => value.replace(/\D/g, "");
const CUIT_PATTERN = /\d{2}-\d{8}-\d/g;

/**
 * Downloads ARCA's "Constancia de inscripción" (and, for monotributistas, the
 * "Opción - Monotributo" one) for the job's target person by printing the
 * Sistema Registral page to PDF, and reads vigencia and verificador from it.
 * Strictly read-only: it only visits the person index and the constancia pages.
 *
 * Logs never carry CUITs, names or page text.
 */
export function createConstanciaInscripcion(options: ConstanciaInscripcionOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 30_000;
  const pauseStep =
    options.pauseBetweenSteps ??
    ((signal: AbortSignal) => pause(STEP_PAUSE_MS.min, STEP_PAUSE_MS.max, signal));

  const bodyText = (page: Page) => page.locator("body").innerText({ timeout: timeoutMs });

  /** Picks the target in the chooser by CUIT, navigating to its link; never by position. */
  async function pickPerson(popup: Page, targetCuit: string): Promise<void> {
    const links = popup.locator('a[href*="ResponsiveIndexInternetAction.do?idPersona="]');
    const hrefs = await links.evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.getAttribute("href") ?? ""),
    );
    const href = hrefs.find((candidate) => {
      const id = /idPersona=(\d+)/.exec(candidate);
      return id !== null && id[1] === targetCuit;
    });
    if (href === undefined) {
      throw new ArcaError(
        "SERVICE_NOT_ENABLED",
        "La persona no tiene habilitado el servicio Sistema Registral en ARCA",
      );
    }
    try {
      await popup.goto(new URL(href, popup.url()).toString(), {
        waitUntil: "domcontentloaded",
        timeout: timeoutMs,
      });
    } catch {
      throw unexpected("ARCA no abrió la persona elegida en Sistema Registral");
    }
  }

  /** Safety check: the "Representando a" header must name the target before anything is printed. */
  async function assertRepresenting(popup: Page, targetCuit: string): Promise<void> {
    let text: string;
    try {
      text = await bodyText(popup);
    } catch {
      throw unexpected("ARCA no mostró a quién representa el ingreso");
    }
    // Live header: "Representando a <name> CUIT <logged-in user> CUIT <represented>
    // Salir". The represented CUIT is the last one before "Salir" (both are equal
    // when the user represents themselves).
    const block = /Representando\s+a([\s\S]{0,300}?)(?:Salir|$)/i.exec(text);
    const cuits = block ? (block[1] ?? "").match(/\d{2}-\d{8}-\d/g) : null;
    const represented = cuits?.at(-1);
    if (!represented) throw unexpected("ARCA no mostró a quién representa el ingreso");
    if (digits(represented) !== targetCuit) {
      throw new ArcaError(
        "WRONG_PERSON",
        "ARCA está operando sobre otra persona: no se descargó nada",
      );
    }
  }

  /** GET ConstanciaForwardAction.do and wait for the constancia or the tipo selector. */
  async function openConstancia(popup: Page): Promise<"constancia" | "selector"> {
    try {
      await popup.goto(
        new URL(`${SERVICE_PATH}ConstanciaForwardAction.do`, popup.url()).toString(),
        {
          waitUntil: "domcontentloaded",
          timeout: timeoutMs,
        },
      );
      await popup
        .locator(SELECTOR)
        .or(popup.getByText(CONSTANCIA_TEXT))
        .first()
        .waitFor({ state: "visible", timeout: timeoutMs });
    } catch {
      throw unexpected("ARCA no mostró la constancia de inscripción");
    }
    return (await popup.locator(SELECTOR).count()) > 0 ? "selector" : "constancia";
  }

  async function submitType(popup: Page, tipo: ConstanciaTipo): Promise<void> {
    try {
      await popup.locator(SELECTOR).selectOption(TIPOS[tipo].option, { timeout: timeoutMs });
      await popup.locator(SUBMIT).first().click({ timeout: timeoutMs });
      // The old form is gone once the constancia page replaces it.
      await popup.locator(SELECTOR).waitFor({ state: "detached", timeout: timeoutMs });
      await popup.waitForLoadState("domcontentloaded", { timeout: timeoutMs });
    } catch {
      throw unexpected(`ARCA no mostró la constancia de ${TIPOS[tipo].label}`);
    }
  }

  /** The constancia on screen must be the target's before it is printed. */
  async function readConstancia(popup: Page, targetCuit: string): Promise<string> {
    const text = await bodyText(popup).catch(() => {
      throw unexpected("ARCA no mostró la constancia");
    });
    const labeled = /CUIT:\s*(\d{2}-\d{8}-\d)/i.exec(text);
    const found = labeled ? [labeled[1]!] : (text.match(CUIT_PATTERN) ?? []);
    if (found.length === 0 || found.some((cuit) => digits(cuit) !== targetCuit)) {
      throw new ArcaError(
        "WRONG_PERSON",
        "La constancia de ARCA es de otra persona: no se descargó nada",
      );
    }
    return text;
  }

  async function printPdf(popup: Page): Promise<Uint8Array> {
    try {
      await popup.emulateMedia({ media: "print" });
      return await popup.pdf({ format: "A4", printBackground: true });
    } catch {
      throw unexpected("No se pudo imprimir la constancia");
    } finally {
      await popup.emulateMedia({ media: "screen" }).catch(() => undefined);
    }
  }

  return defineOperation<ConstanciaInscripcionParams, ConstanciaInscripcionResult>({
    id: CONSTANCIA_INSCRIPCION_OPERATION,
    label: "Descargar constancia de inscripción",
    description:
      "Descarga la constancia de inscripción de ARCA en PDF, con su vigencia y verificador; a los monotributistas también la constancia de opción.",
    paramsSchema: constanciaInscripcionParamsSchema,
    async run(context: OperationContext) {
      const targetCuit = digits(context.target.cuit);
      const { signal } = context;
      const popup = await openPortalService(context.page, {
        serviceId: "padron-puc-consulta-internet",
        serviceLabel: "Sistema Registral",
        timeoutMs,
        pauseStep,
        signal,
      });
      try {
        context.log("service opened");
        const chooser = popup.getByText(CHOOSER_TEXT);
        const header = popup.getByText(/Representando\s+a/i);
        try {
          await chooser.or(header).first().waitFor({ state: "visible", timeout: timeoutMs });
        } catch {
          throw unexpected("Sistema Registral mostró una pantalla desconocida");
        }
        if ((await chooser.count()) > 0) {
          await pauseStep(signal);
          await pickPerson(popup, targetCuit);
          context.log("person selected");
        }
        await assertRepresenting(popup, targetCuit);

        const documents: ConstanciaDocument[] = [];
        const warnings: string[] = [];
        const date = buenosAiresToday();

        async function printDocument(tipo: ConstanciaTipo): Promise<void> {
          const text = await readConstancia(popup, targetCuit);
          const parsed = parseConstanciaText(text);
          const complete =
            parsed.validFrom !== null && parsed.validUntil !== null && parsed.verifier !== null;
          if (!complete && tipo === "inscripcion") {
            throw new ArcaError(
              "EXPORT_FORMAT_CHANGED",
              "ARCA cambió el formato de la constancia: no se encontró la vigencia o el verificador",
            );
          }
          const data = await printPdf(popup);
          const spec = TIPOS[tipo];
          const file = await context.saveArtifact({
            kind: spec.kind,
            fileName: `${spec.filePrefix}_${targetCuit}_${date}.pdf`,
            mimeType: "application/pdf",
            data,
          });
          if (complete) {
            context.log(`printed: ${tipo}`);
            documents.push({ tipo, ...parsed, file });
          } else {
            context.log(`printed: ${tipo}, vigencia or verificador not found`);
            warnings.push(
              `No se pudo leer la vigencia o el verificador de la constancia de ${spec.label}: se guardó el PDF sin esos datos`,
            );
            documents.push({
              tipo,
              validFrom: null,
              validUntil: null,
              verifier: null,
              issuedAt: null,
              file,
            });
          }
        }

        await pauseStep(signal);
        const shape = await openConstancia(popup);
        if (shape === "constancia") {
          await printDocument("inscripcion");
        } else {
          await submitType(popup, "inscripcion");
          await printDocument("inscripcion");
          await pauseStep(signal);
          if ((await openConstancia(popup)) !== "selector") {
            throw unexpected("ARCA no volvió a mostrar el selector de constancias");
          }
          await submitType(popup, "opcion-monotributo");
          await printDocument("opcion-monotributo");
        }
        return {
          targetCuit,
          monotributista: shape === "selector",
          documents,
          ...(warnings.length > 0 ? { warnings } : {}),
        };
      } finally {
        await popup.close().catch(() => undefined);
      }
    },
  });
}

export const constanciaInscripcion = createConstanciaInscripcion();

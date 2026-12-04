import type { BrowserContext, Request, Route } from "playwright";

/**
 * Offline stand-in for the ARCA portal's service list and Sistema Registral
 * (padron-puc-consulta-internet) on seti.afip.gob.ar, served through Playwright
 * routing. Follows the flow observed live on 2026-12-04. The "Opción -
 * Monotributo" page layout was never observed: it reuses the Inscripción one.
 * Synthetic data only.
 */
export interface FakePerson {
  name: string;
  /** 11 digits. */
  cuit: string;
}

export interface FakeSistemaRegralOptions {
  /** Persons the chooser lists, in order. One person: no chooser, straight to the index. */
  persons: FakePerson[];
  /** CUITs of persons ARCA shows as monotributista (the tipo selector appears). */
  monotributistas?: string[];
  /** CUIT shown in the "Representando a" header instead of the selected person's. */
  headerCuit?: string;
  /** CUIT printed on the constancia instead of the selected person's. */
  constanciaCuit?: string;
  /** The constancia page lacks the IMPRIMIR PANTALLA button. */
  withoutPrintButton?: boolean;
  /** Constancias that omit the vigencia and verificador lines. */
  withoutVerifier?: Array<"inscripcion" | "opcion-monotributo">;
}

export interface FakeSistemaRegral {
  /** `idPersona` of every ResponsiveIndexInternetAction.do request. */
  pickedPersons: string[];
  /** Every path under /padron-puc-consulta-internet/ the page requested. */
  requested: string[];
  /** `tipoCertificado` values submitted, in order. */
  submittedTypes: string[];
  /** Requests that tried to leave the fake (aborted). Must stay empty. */
  escaped: string[];
}

const escapedByFake: FakeSistemaRegral[] = [];

/** Every request that tried to leave a fake installed since the last call. */
export function takeEscapedSistemaRegistralRequests(): string[] {
  const escaped = escapedByFake.flatMap((fake) => fake.escaped);
  escapedByFake.length = 0;
  return escaped;
}

function format(cuit: string): string {
  return `${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}`;
}

function html(body: string): string {
  return `<!doctype html><html><head><title>fake</title></head><body>${body}</body></html>`;
}

const BASE = "https://seti.afip.gob.ar/padron-puc-consulta-internet/";

export async function installFakeSistemaRegistral(
  context: BrowserContext,
  options: FakeSistemaRegralOptions,
): Promise<FakeSistemaRegral> {
  const state: FakeSistemaRegral = {
    pickedPersons: [],
    requested: [],
    submittedTypes: [],
    escaped: [],
  };
  escapedByFake.push(state);
  const fulfilled = new WeakSet<Request>();
  context.on("requestfinished", (request) => {
    if (!fulfilled.has(request)) state.escaped.push(request.url());
  });
  context.on("requestfailed", (request) => {
    if (!fulfilled.has(request)) state.escaped.push(request.url());
  });

  const multiple = options.persons.length > 1;
  let current: FakePerson | undefined = multiple ? undefined : options.persons[0];

  const ok = (route: Route, body: string) => {
    fulfilled.add(route.request());
    return route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body,
    });
  };

  await context.route("**/*", (route) => route.abort("blockedbyclient"));

  await context.route("https://portalcf.cloud.afip.gob.ar/**", (route) => {
    const panel = `<a class="panel panel-default" title="padron-puc-consulta-internet" role="button" onclick="window.open('${BASE}AccessPointAction.do')"><div class="media p-a-2"><div class="media-body"><h3>SISTEMA REGISTRAL</h3></div></div></a>`;
    return ok(
      route,
      html(
        `<nav><a class="navbar-brand" title="Ir al portal de ARCA" href="http://www.afip.gob.ar"></a></nav><h1>Mis servicios</h1><div id="list"></div><script>setTimeout(function(){document.getElementById("list").innerHTML=${JSON.stringify(panel)};},300);</script>`,
      ),
    );
  });

  // Live layout (2026-12-04): the logged-in user's name, then "Representando a", the
  // represented name, the logged-in user's CUIT and only then the represented CUIT.
  const login = options.persons[0];
  const header = () => {
    const represented = options.headerCuit ?? current?.cuit ?? "";
    return `<div class="header"><span>${login?.name ?? ""}</span><span>Representando a</span> <b>${current?.name ?? ""}</b><div>CUIT ${format((login?.cuit ?? "").padEnd(11, "0"))}</div> <div>CUIT ${format(represented.padEnd(11, "0"))}</div><a>Salir</a> <a>Cambiar representado</a></div>`;
  };
  const index = () =>
    html(
      `${header()}<ul><li><a href="ConstanciaForwardAction.do">Constancia de Inscripción</a></li><li><a href="ModificarDatosAction.do">Modificar datos</a></li></ul>`,
    );
  const chooser = () =>
    html(
      `<h1>Elegí una persona para ingresar</h1>${options.persons
        .map(
          (person) =>
            `<a href="ResponsiveIndexInternetAction.do?idPersona=${person.cuit}">${person.name} ${format(person.cuit)}</a>`,
        )
        .join("")}`,
    );

  const constancia = (tipo: "inscripcion" | "opcion-monotributo") => {
    const cuit = format((options.constanciaCuit ?? current?.cuit ?? "").padEnd(11, "0"));
    const title =
      tipo === "inscripcion" ? "CONSTANCIA DE INSCRIPCION" : "CONSTANCIA DE OPCION MONOTRIBUTO";
    const verifier = options.withoutVerifier?.includes(tipo)
      ? ""
      : `<p>Vigencia de la presente constancia:&nbsp; 01-12-2026 &nbsp;a&nbsp; 31-12-2026</p><table><tr><td>Hora</td><td>10:20:30</td><td>Verificador</td><td>${tipo === "inscripcion" ? "111111111111" : "222222222222"}</td></tr></table>`;
    return html(
      `<a href="javascript:history.back()">VOLVER</a>${options.withoutPrintButton ? "" : '<a href="javascript:self.print()">IMPRIMIR PANTALLA</a>'}<h1>${title}</h1><p>CUIT: ${cuit}</p>${verifier}`,
    );
  };
  const selector = () =>
    html(`<form method="post" action="ConstanciaDispatcherAction.do?cuit=${current?.cuit}">
<select name="tipoCertificado"><option value="1">Inscripción</option><option value="2">Opción - Monotributo</option></select>
<input type="submit" value="Consultar"></form>`);

  await context.route(`${BASE}**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace("/padron-puc-consulta-internet/", "");
    state.requested.push(path);
    if (path === "AccessPointAction.do") return ok(route, multiple ? chooser() : index());
    if (path === "ResponsiveIndexInternetAction.do") {
      const id = url.searchParams.get("idPersona") ?? "";
      state.pickedPersons.push(id);
      current = options.persons.find((person) => person.cuit === id);
      return ok(route, index());
    }
    // ARCA redirects Forward to Dispatcher; a request that follows a fulfilled redirect skips
    // routing, so the fake serves the same page from both paths.
    if (path === "ConstanciaForwardAction.do" || path === "ConstanciaDispatcherAction.do") {
      const isMonotributista = options.monotributistas?.includes(current?.cuit ?? "") ?? false;
      if (!isMonotributista) return ok(route, constancia("inscripcion"));
      if (request.method() !== "POST") return ok(route, selector());
      const type = new URLSearchParams(request.postData() ?? "").get("tipoCertificado") ?? "";
      state.submittedTypes.push(type);
      return ok(route, constancia(type === "2" ? "opcion-monotributo" : "inscripcion"));
    }
    return route.abort("blockedbyclient");
  });

  return state;
}

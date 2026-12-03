import type { BrowserContext, Route } from "playwright";

/**
 * Offline stand-in for ARCA's login, served through Playwright routing. The
 * markup mirrors the real ids observed on 2026-12-03 (form F1, F1:username,
 * F1:btnSiguiente, F1:password, F1:btnIngresar, F1:msg). Synthetic data only.
 */
export type FakeArcaScenario =
  | "ok"
  | "wrong-password"
  | "locked"
  | "captcha"
  | "otp"
  | "unknown-page"
  | "server-error";

export const FAKE_PORTAL_URL = "https://portalcf.cloud.afip.gob.ar/portal/app/";
export const FAKE_LOGIN_URL = "https://auth.afip.gob.ar/contribuyente_/login.xhtml";

function page(body: string): string {
  return `<!doctype html><html><head><title>Acceso con Clave Fiscal - ARCA</title></head><body>${body}</body></html>`;
}

const cuitForm = page(`
<form id="F1" name="F1" method="post" action="/contribuyente_/login.xhtml">
  <label for="F1:username">CUIT/CUIL</label>
  <input id="F1:username" name="F1:username" type="number">
  <span id="F1:msg"></span>
  <input id="F1:btnSiguiente" name="F1:btnSiguiente" type="submit" value="Siguiente">
  <input type="hidden" name="javax.faces.ViewState" value="1:1">
</form>`);

function passwordForm(message = ""): string {
  return page(`
<form id="F1" name="F1" method="post" action="/contribuyente_/login.xhtml">
  <input id="F1:username" name="F1:username" type="text" value="20111111112" readonly>
  <label for="F1:password">TU CLAVE</label>
  <input id="F1:password" name="F1:password" type="password">
  <span id="F1:msg">${message}</span>
  <input id="F1:btnIngresar" name="F1:btnIngresar" type="submit" value="Ingresar">
  <input type="hidden" name="javax.faces.ViewState" value="1:2">
</form>`);
}

const captchaForm = page(`
<form id="F1" name="F1" method="post" action="/contribuyente_/loginCaptcha.xhtml">
  <input id="F1:password" name="F1:password" type="password">
  <div class="g-recaptcha" data-sitekey="test"></div>
  <input id="F1:btnIngresar" name="F1:btnIngresar" type="submit" value="Ingresar">
</form>`);

const otpForm = page(`
<form id="F1" name="F1" method="post" action="/contribuyente_/loginClaveOTP.xhtml">
  <label for="F1:otp">TU TOKEN</label><input id="F1:otp" name="F1:otp" type="text">
</form>`);

export interface FakeArca {
  /** POST bodies ARCA received, so tests can count password submissions. */
  passwordSubmissions: number;
}

export async function installFakeArca(
  context: BrowserContext,
  scenario: FakeArcaScenario,
  password: string,
): Promise<FakeArca> {
  const state: FakeArca = { passwordSubmissions: 0 };
  const html = (route: Route, body: string, status = 200) =>
    route.fulfill({ status, contentType: "text/html; charset=utf-8", body });

  await context.route("https://auth.afip.gob.ar/**", async (route) => {
    const request = route.request();
    if (scenario === "server-error") return html(route, page("<h1>503</h1>"), 503);
    if (request.method() === "GET") return html(route, cuitForm);
    const form = new URLSearchParams(request.postData() ?? "");
    if (!form.has("F1:password")) {
      if (scenario === "captcha") return html(route, captchaForm);
      if (scenario === "unknown-page")
        return html(route, page("<h1>Mantenimiento programado</h1>"));
      return html(route, passwordForm());
    }
    state.passwordSubmissions += 1;
    if (scenario === "otp") return html(route, otpForm);
    if (scenario === "locked") {
      return html(route, passwordForm("Tu clave fiscal se encuentra bloqueada temporalmente."));
    }
    if (scenario === "wrong-password" || form.get("F1:password") !== password) {
      return html(route, passwordForm("Clave o usuario incorrecto."));
    }
    return route.fulfill({ status: 302, headers: { location: FAKE_PORTAL_URL } });
  });
  await context.route("https://portalcf.cloud.afip.gob.ar/**", (route) =>
    html(route, page("<h1>Portal de servicios</h1><p>Bienvenido</p>")),
  );
  return state;
}

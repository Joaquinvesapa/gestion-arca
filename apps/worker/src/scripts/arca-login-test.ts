/**
 * Manual ARCA login test for one client (odd/tasks/arca-login.md, S4).
 *
 *   pnpm --filter @gestion-arca/worker arca:login-test --client <clientId> [--headless]
 *
 * Logs in once with the client's stored clave fiscal, prints the outcome and
 * the session cookies' names and expiry (never their values), and saves
 * lastLoginOk/lastLoginAt for definitive results. A captcha or token prompt is
 * recorded as an outcome, never solved. No tracing, no HAR.
 */
import { parseArgs } from "node:util";

import { ArcaError, browserLaunchOptions, loginToArca } from "@gestion-arca/arca";
import { credentialsKeyFromEnv, decryptSecret } from "@gestion-arca/crypto";
import { prisma } from "@gestion-arca/db";
import { chromium } from "playwright";

import { loadEnv } from "../env.ts";

const { values } = parseArgs({
  options: { client: { type: "string" }, headless: { type: "boolean", default: false } },
});
if (!values.client) {
  console.error("Uso: arca:login-test --client <clientId> [--headless]");
  process.exit(2);
}

loadEnv();
const client = await prisma.client.findUnique({
  where: { id: values.client },
  include: { credential: true },
});
if (!client?.credential) {
  console.error("El cliente no existe o no tiene clave fiscal cargada");
  process.exit(2);
}
const { credential } = client;
const password = decryptSecret(credential.passwordCiphertext, credentialsKeyFromEnv(), client.id);

const browser = await chromium.launch(browserLaunchOptions({ headless: values.headless }));
const context = await browser.newContext();
const page = await context.newPage();
const started = Date.now();
let exitCode = 0;
try {
  const { landingUrl } = await loginToArca(
    page,
    { cuit: credential.loginCuit, password },
    new AbortController().signal,
  );
  await prisma.arcaCredential.update({
    where: { id: credential.id },
    data: { lastLoginOk: true, lastLoginAt: new Date() },
  });
  const cookies = (await context.cookies()).map((c) => ({
    name: c.name,
    domain: c.domain,
    expires: c.expires > 0 ? new Date(c.expires * 1000).toISOString() : "session",
  }));
  console.log(`OK en ${Date.now() - started} ms -> ${landingUrl}`);
  console.log("Cookies (sin valores):");
  console.table(cookies);
} catch (error) {
  exitCode = 1;
  if (error instanceof ArcaError) {
    console.log(`${error.code} en ${Date.now() - started} ms: ${error.message}`);
    if (error.code === "INVALID_CREDENTIALS") {
      await prisma.arcaCredential.update({
        where: { id: credential.id },
        data: { lastLoginOk: false, lastLoginAt: new Date() },
      });
    }
  } else {
    console.log(`Error inesperado: ${error instanceof Error ? error.message : String(error)}`);
  }
  const url = new URL(page.url());
  console.log(`Pantalla final: ${url.origin}${url.pathname}`);
} finally {
  await browser.close();
  await prisma.$disconnect();
}
process.exit(exitCode);

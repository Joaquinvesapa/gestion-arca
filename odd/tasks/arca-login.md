# arca-login

Real ARCA login with each client's clave fiscal, built on the conservative behavior profile from `docs/arca-automation-research.md`, and a manual live test with one client.
Approved by the user on 2026-12-03 ("Si arranca con la feature"), accepting the Disposición 74/2022 risk (Engram `decision/arca-automation-strategy`).

## Specs

- S1 Browser base (proposal point 1): "lanzar con el canal `chromium` en lugar de `headless-shell`; que una caída de Chromium cuente como error reintentable; una cola nueva `singleton`, con un solo trabajo activo por cliente."
  - Launch with `channel: "chromium"`; `HEADLESS=false` runs headful (Xvfb in the Docker image). No custom flags, no user-agent spoofing, no stealth plugins.
  - A browser crash or disconnect during a job is a retryable error.
  - New pg-boss queue (policy cannot change on the existing one) with `policy: "singleton"`; every job is sent with `singletonKey` = client id; heartbeat on.
- S2 Real login (proposal point 2): "paso de CUIT y después contraseña; detectar captcha, pedido de token, clave incorrecta y bloqueo, y convertirlos en errores que no se reintentan; la traza arranca recién después del login; test 'canario' que confirme que la clave no aparece en ningún archivo generado."
  - Observed DOM (2026-12-03): `login.xhtml` form `F1` with `F1:username` + `F1:btnSiguiente`; then `F1:password` + `F1:btnIngresar`; messages in `F1:msg`. Variants: `loginCaptcha.xhtml` (reCAPTCHA v2) and `loginClaveOTP.xhtml` (token).
  - Captcha, token, wrong clave, lockout, anomaly/blanqueo and unknown pages are non-retryable errors; the password is submitted at most once per job.
- S3 Session reuse (proposal point 3): "`storageState` cifrado por cliente, con vencimiento de 12 horas."
- S4 Live test (proposal point 4): "se lanza a mano; guarda `lastLoginOk` / `lastLoginAt`; si aparece el captcha, lo registramos como dato, no intentamos resolverlo." Client: the one owned by userId `NWC80g8T12FJWoDoAs0hVKX09YHtzZLX` (client `01a239e1-9605-7236-8a33-88341b9db0e3`, the user's own CUIT).
- S5 Behavior profile (`docs/arca-automation-research.md` §5): one ARCA session at a time (worker concurrency default 1), logins spaced 45–120 s at random, 1.5–4 s between page transitions, stop signals mark the job as needing a human and never retry.

## Tasks

- T1 [S1, S5] Browser + queue base: launch options, crash = retryable, singleton queue, error codes for stop signals, pacing helper, concurrency default 1. Route: inline. Commit: 37fa787 (research doc: 37ce571) ✅
- T2 [S2, S5] `loginToArca`: steps, page classification, fixture tests, canary test, tracing after login. Route: inline. Risk: item 2 (credentials). Commit: 382bff5 ✅
- T3 [S4] Manual login test command + live run with the S4 client. Route: inline. Commit: see L6 (this commit) ✅
- T4 [S3] Encrypted per-client session store with 12 h TTL + logged-in probe, used by run-job. Route: inline. Risk: item 2 (session cookies). Commit: see L7 (this commit) ✅
- T5 [S1–S5] Independent verification (Risk: item 2). Route: gentle-ai-verify. Commit: —

## Log

- L1 (user, 2026-12-03) "Si arranca con la feature y si queres poder usar el cliente con userId = NWC80g8T12FJWoDoAs0hVKX09YHtzZLX"
- L2 (approved proposal) "1. Base del navegador: lanzar con el canal `chromium` en lugar de `headless-shell`; que una caída de Chromium cuente como error reintentable; una cola nueva `singleton`, con un solo trabajo activo por cliente. 2. `loginToArca` real: paso de CUIT y después contraseña; detectar captcha, pedido de token, clave incorrecta y bloqueo, y convertirlos en errores que no se reintentan; la traza arranca recién después del login; test 'canario' que confirme que la clave no aparece en ningún artefacto. 3. Sesión reutilizable: `storageState` cifrado por cliente, con vencimiento de 12 horas. 4. Prueba en vivo con un solo cliente: se lanza a mano; guarda `lastLoginOk` / `lastLoginAt`; si aparece el captcha, lo registramos como dato, no intentamos resolverlo."
- L3 (user decision) Strategy "Asumir el riesgo y automatizar el portal"; client claves "Mantener por ahora, revisar luego"; research doc "Sí, en docs/".
- L4 (evidence 2026-12-03) `channel: "chromium"` headless still reports `HeadlessChrome/159` in the user agent and `navigator.webdriver === true`; headful under Xvfb is the only honest way to drop the headless marker. No producer enqueues `operation-job` yet (only the worker consumes it), so the queue can be replaced without draining.
- L5 (decision 2026-12-03) Stop signals (captcha, token, lockout) fail the job with an explanatory message instead of a new job status, to avoid a migration now; the UI state comes with the Gestiones feature. CI now installs Chromium for the login tests. Slice boundary: 37ce571 (docs) + 37fa787 (T1) + 382bff5 (T2, own commit for Risk item 2) already exceed ~400 lines; decide single PR vs chained PRs when publishing.
- L6 (live evidence 2026-12-03, T3) `arca:login-test` with the S4 client, headful `channel: "chromium"`: OK in 8022 ms, no captcha, landing `https://portalcf.cloud.afip.gob.ar/portal/app/`; `lastLoginOk=true` saved. Cookies are all session cookies (no expiry): JSESSIONID, AFIPBG, TS018f13ac, TS0177b0b0 on auth.afip.gob.ar; AFIPSID, TS01bd882d on portalcf.cloud.afip.gob.ar. `TS01…` cookies are the F5 BIG-IP ASM/Advanced WAF pattern (inference: ARCA sits behind F5). Session lifetime is server-side, so S3 reuse must probe the portal instead of trusting the 12 h TTL.
- L7 (evidence 2026-12-03, T4) Migration `20261203110350_arca_session` adds nullable `arca_credential.sessionCiphertext` (aad `arca-session:<client id>`) and `sessionSavedAt`. Live: run 1 without a saved session logged in (4664 ms) and saved it; run 2 reused it without sending the clave (2525 ms). Session is dropped on INVALID_CREDENTIALS or any stop signal. Probe caveat: "alive" = still on the portal host 2 s after load; a slower client-side redirect would read as alive and surface later as UNEXPECTED_PAGE.
- L8 (incident 2026-12-03) Fake-ARCA tests reached the real ARCA: Playwright does not route the request that follows a fulfilled 3xx, so the fake's 302 to the portal loaded the real portal and login page (unauthenticated GETs only; every password POST was served by the fake). Fixed: test browsers launch with a dead proxy (`OFFLINE_LAUNCH_OPTIONS`), the fake redirects via script, and every request not fulfilled by the fake fails the test. Mutation check (re-adding the 302) now fails with "Requests left the fake ARCA".

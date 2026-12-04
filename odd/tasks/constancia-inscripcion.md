# constancia-inscripcion

Second gestión: download ARCA's official "Constancia de inscripción" (with vigencia and verificador) for the chosen clients and their persons, printed to PDF from Sistema Registral.
Diagnosed on 2026-12-04 with a live read-only reconnaissance over Murias (monotributista) and her representee Sucesión (Engram `arca/constancia-recon`). Builds on the Mis Comprobantes gestión (`odd/tasks/mis-comprobantes.md`).

## Specs

- S1 Goal (L2): "quiero hacer la impresion de esta pantalla, la de la imagen tres, que se accede a traves d ela pantalla del sistema registral de arca, entonces croe que no lo podemos hacer con los datos que se obtendrian del web service"
  - Source: the ARCA portal with the client's clave fiscal (the web service returns data but no verificador). Same behavior profile and pacing as Mis Comprobantes.
  - Observed flow: portal `/portal/app/mis-servicios` → card `a.panel[role="button"][title="padron-puc-consulta-internet"]` (SISTEMA REGISTRAL) opens a popup on `seti.afip.gob.ar/padron-puc-consulta-internet/AccessPointAction.do` "Elegí una persona para ingresar" with links `ResponsiveIndexInternetAction.do?idPersona=<CUIT>` (pick by CUIT). Only persons holding the Sistema Registral service are listed.
  - Constancia: GET `/padron-puc-consulta-internet/ConstanciaForwardAction.do` → `ConstanciaDispatcherAction.do?cuit=<CUIT>`. Not a monotributista: the constancia shows directly. Monotributista: a form with `select[name=tipoCertificado]` (`1` Inscripción, `2` Opción - Monotributo) and `input[type=submit][value=Consultar]`. No captcha observed.
  - Change person in the same session: `ResponsiveIndexInternetAction.do?idPersona=<other CUIT>`, then the constancia again.
- S2 Launch (L3): "Gestión elegida por cliente" — launched like Mis Comprobantes: the accountant picks the operation and the clients/persons; no period.
- S3 Deliverable (L3): "PDF + vigencia y verificador (Recomendado)" — the PDF is ARCA's page printed (print media, A4, one page, without the VOLVER / IMPRIMIR PANTALLA buttons); vigencia ("Vigencia de la presente constancia:  DD-MM-YYYY  a  DD-MM-YYYY") and verificador ("Hora  HH:MM:SS  Verificador  <digits>") are read from the page and stored, to show "vigente hasta" per client and warn before it expires.
- S4 Scope (L3): "No, solo la de inscripción" — the "Constancia de trámites efectuados" is out of scope.
- S5 Monotributistas (L4): "Inscripción y además la de Opción para monotributistas" — a monotributista gets two PDFs: Inscripción and Opción - Monotributo; everyone else gets the Inscripción only.
- S6 Marked condition vs ARCA (L7): "No solo lo sabriamos por una corrid anterior sino que puede ser que el contador haya marcado ese cliente como 'Monotributista', ahi primero hay que validar que eso sea asi y luego podemos bajar las 2 constancias, sino solo la de inscripcion"
  - ARCA decides (the tipo selector appears only for monotributistas). The marking is the client's `ivaCondition` (`MONOTRIBUTISTA`), which only describes the client's own person; represented persons have no marking.
  - Not marked but ARCA shows monotributista (L7): "Bajar las dos y avisar (Recomendado)" — both PDFs plus a warning that the client is not marked as monotributista.
  - Marked but ARCA does not (L7): "Sí: solo Inscripción y aviso" — Inscripción only plus a warning: "Marcado como monotributista, pero ARCA no lo muestra como monotributista".
  - The launcher shows the "Monotributista" pill from the marking or from the last constancia run.
- S7 Expiry and history (L7): "Vence pronto" = 7 days or fewer before the vigencia ends ("7 días (propuesto)"); older constancias "Siguen en el detalle de su gestión" (the client view shows the latest per person); a single-person request from the client view "Crea una gestión normal (propuesto)".

## Tasks

- T1 [S2, S3, S5] Design under `design/constancia-inscripcion/` (launcher with operation choice, gestión detail with PDFs and vigencia, client view with "vigente hasta"); user approval before any UI code. Route: worker (design). Status: approved (L7) with the S6 adjustments pending in the artboards.
- T2 [S1, S3, S5, S6] Operation `constancia-inscripcion` in `packages/arca/src/operations/constancia-inscripcion/` (`defineOperation`, registered): open Sistema Registral, pick the person by CUIT, safety check "Representando a" = target CUIT, constancia (tipo 1, plus tipo 2 when the selector shows), print to PDF, parse vigencia and verificador, report `monotributista` from ARCA; fake Sistema Registral fixtures; the worker stores each PDF as an artifact. Route: gentle-ai-worker (parallel with T3). Risk: item 6 until fake-site tests cover the flow.
- T3 [S3, S6, S7] Data: per-PDF record (job, client, target CUIT, tipo, vigencia desde/hasta, verificador, artifact) queryable for "latest per person"; new table name plural English camelCase. Route: gentle-ai-worker (parallel with T2). Risk: item 1 (migration) → independent verify.
- T4 [S2, S6, S7] App launcher (artboard 01): operation choice, persons holding "Sistema registral", Monotributista pill from `ivaCondition` or the last run, no period; single-person request from the client view creates a normal gestión. Route: inline or worker by size.
- T5 [S3, S5, S6] App gestión detail (artboard 02): PDFs with vigencia and verificador, mismatch warnings, ZIP. Route: with T4 or worker.
- T6 [S3, S6, S7] App client view block (artboard 03): latest constancia per person, Vigente / Vence pronto (≤ 7 days) / Vencida / Nunca descargada, mismatch notice. Route: with T5 or worker.
- T7 [S1–S7] Independent verification of risk items, live run with Murias and Sucesión, docs (PRD, README operations). Route: gentle-ai-verify + inline.

## Log

- L1 (user, 2026-12-03, pending list): "Mis Comprobantes + constancia de inscripción (conditional per client)".
- L2 (user, 2026-12-04, with screenshots of Sistema Registral → Constancias → the printed constancia): "quiero hacer la impresion de esta pantalla, la de la imagen tres, que se accede a traves d ela pantalla del sistema registral de arca, entonces croe que no lo podemos hacer con los datos que se obtendrian del web service"
- L3 (user, 2026-12-04, decisions): condicional = "Gestión elegida por cliente"; datos = "PDF + vigencia y verificador (Recomendado)"; trámites = "No, solo la de inscripción"; recon = "Sí, con Murias".
- L4 (user, 2026-12-04): monotributistas = "Inscripción y además la de Opción para monotributistas".
- L5 (evidence, 2026-12-04): live recon on Murias 27160336922 and Sucesión 20143923410: both constancias reached, printed with `page.emulateMedia({ media: "print" })` + `page.pdf({ format: "A4", printBackground: true })` → 1 page, buttons hidden, vigencia 04-12-2026 a 03-01-2027 and verificador present. CUIT 30709829943 has no Sistema Registral service. Recon script and data deleted.
- L6 (evidence, 2026-12-04): T1 design written by a worker: `design/constancia-inscripcion/` 01 nueva gestión con elección de operación (S2, S3, S5), 02 gestión con PDF, vigencia y verificador por persona (S2, S3, S5), 03 ficha del cliente con la constancia por persona (S3, S5). Inline JS passes `node --check`; screenshots reviewed in headless Chromium. Not exercised: dark mode, narrow screens. Open UX questions for the user: «vence pronto» threshold (7 days proposed), history of older PDFs, monotributista hint in the launcher, single-person request from the ficha. Awaiting approval.
- L7 (user, 2026-12-04, UX answers): vence pronto = "7 días (propuesto)"; history = "Siguen en el detalle de su gestión"; launcher monotributista = "No solo lo sabriamos por una corrid anterior sino que puede ser que el contador haya marcado ese cliente como 'Monotributista', ahi primero hay que validar que eso sea asi y luego podemos bajar las 2 constancias, sino solo la de inscripcion"; not marked but ARCA monotributista = "Bajar las dos y avisar (Recomendado)"; marked but ARCA not = "Sí: solo Inscripción y aviso"; single request = "Crea una gestión normal (propuesto)"; design = "Aprobado, con estos ajustes".

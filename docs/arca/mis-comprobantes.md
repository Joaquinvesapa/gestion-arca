# Mis Comprobantes — ARCA screen map

How the `mis-comprobantes` operation downloads emitidos and recibidos for a period. Read before
changing `packages/arca/src/operations/mis-comprobantes/`. Template and rules:
`.agents/skills/arca-new-service/`.

| Field         | Value                                                                     |
| ------------- | ------------------------------------------------------------------------- |
| Operation id  | `mis-comprobantes`                                                        |
| Portal card   | `a.panel[title="mcmp"]` in Mis servicios                                  |
| Opens in      | popup `https://fes.afip.gob.ar/mcmp/jsp/index.do`                         |
| Person picker | `form[name="seleccionaEmpresaForm"]`, cards `a.hoverazul` matched by CUIT |
| Output        | ARCA's CSV (always) and our `.xlsx` copy of ARCA's Excel export, per kind |
| Last verified | 2026-12-03, monotributista with represented persons                       |

## Flow

| #   | Page                                                      | Action                                                    | Selector                                       |
| --- | --------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| 1   | portal `/portal/app/mis-servicios`                        | wait for the rendered list, open the card                 | `a.panel[role="button"][title="mcmp"]`         |
| 2   | `/mcmp/jsp/index.do`                                      | choose the person (only when the clave represents others) | `a.hoverazul` containing the CUIT              |
| 3   | `comprobantesEmitidos.do` / `comprobantesRecibidos.do`    | set the period through the jQuery daterangepicker         | `#fechaEmision`                                |
| 4   | same                                                      | check the person                                          | header «REPRESENTANDO A: …», `#cuitConsultada` |
| 5   | same                                                      | search                                                    | `#buscarComprobantes`                          |
| 6   | `descargarComprobantes.do?id=<idConsulta>&tc=E\|R&tf=csv` | download the CSV zip                                      | —                                              |

## Variants

- The picker is skipped when the clave represents nobody. The picker index is positional:
  always match by CUIT. Changing person: `seleccionIngreso.do?s`.
- Period: at most 365 days, data until yesterday.
- Excel and PDF buttons exist only for small results (`!serverSide`); the CSV always exists.

## Empty and error states

- Zero results: ARCA renders an empty result page; the operation handles it as a valid outcome.
- An expired session lands on `/portal/app/expiredSession` before redirecting to the login.

## Never touch

Nothing in this service writes; the Administrador de Relaciones (used by `sync-relations`) has
«Revocar», «Nueva Relación» and «Adherir Servicio».

## Open questions

- CSV layout changes are detected by column name (parser v2); ARCA changed it in Sep 2025.

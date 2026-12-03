# PRD-001: gestion-arca — Gestiones masivas en ARCA para estudios contables

> Estado: **borrador v0**. Contiene solo lo pedido explícitamente. Antes de
> implementar features, pasarlo por el loop de auditoría (skill `create-prd`):
> los RNF con `[a definir]` necesitan un número acordado.
> Nombre provisorio: `gestion-arca`.

## Contexto y Problema

Un contador gestiona muchos clientes (contribuyentes) en ARCA, el sistema de
gestión fiscal de Argentina. Hoy tiene que entrar cliente por cliente con su
clave fiscal y repetir a mano las mismas operaciones, por ejemplo descargar los
comprobantes de "Mis Comprobantes". Con muchos clientes, ese trabajo es
repetitivo, lento y propenso a errores.

**Personas**

- **Contador:** tiene su propia cuenta en el sistema. Carga a sus clientes con
  sus credenciales de ARCA y quiere ejecutar operaciones sobre muchos clientes
  a la vez, sin entrar a ARCA uno por uno.
- **Contador interesado (visitante de la landing):** todavía no es usuario y
  quiere entender qué puede hacer el sistema antes de contratarlo.

## Objetivos

- Que un contador pueda ejecutar una operación de ARCA sobre muchos clientes
  con una sola acción (gestión masiva), sin intervención manual por cliente.
- Que cada contador acceda solo a su cuenta, sus clientes y sus gestiones.
- Que la landing comunique qué permite hacer el sistema, para sumar contadores
  que quieran contratar el servicio.
- Que agregar una operación nueva de ARCA no requiera rediseñar el sistema: las
  operaciones se van a desarrollar de a una, sobre la marcha.

## Requerimientos Funcionales

**Cuenta del contador**

- RF-01: El sistema debe permitir que un contador cree una cuenta con email y contraseña.
- RF-02: El sistema debe permitir que un contador ingrese con su email y contraseña.
- RF-03: El sistema debe permitir que un contador cierre su sesión.

**Clientes**

- RF-04: El sistema debe permitir que el contador registre un cliente con su CUIT (11 dígitos, dígito verificador válido), nombre o razón social y condición frente al IVA (Monotributista o Responsable Inscripto); la condición es opcional: puede quedar sin seleccionar («No aplica»).
- RF-05: El sistema debe permitir que el contador guarde la clave fiscal de ARCA de un cliente.
- RF-06: El sistema debe permitir que el contador vea el listado de sus clientes.
- RF-07: El sistema debe permitir que el contador edite los datos y la clave fiscal de un cliente, y lo active o desactive (los clientes inactivos se conservan, pero no se ofrecen al armar una gestión).

**Gestiones (operaciones masivas)**

- RF-08: El sistema debe permitir que el contador lance una operación de ARCA sobre varios clientes seleccionados a la vez.
- RF-09: El sistema debe ejecutar cada operación en ARCA de forma automática y headless, con la clave fiscal de cada cliente.
- RF-10: El sistema debe mostrar el estado de cada cliente dentro de una gestión (en cola, en curso, completado, fallido).
- RF-11: El sistema debe permitir que el contador descargue los archivos que produjo una gestión.
- RF-12: El sistema debe ofrecer la operación "Descargar Mis Comprobantes" como primera operación.

**Landing**

- RF-13: El sistema debe tener una landing pública, en un dominio distinto al de la app, que describa las operaciones disponibles.
- RF-14: La landing debe tener un acceso al ingreso de la app.

## Requerimientos No Funcionales

- RNF-01 (seguridad): el 100% de las claves fiscales se guardan cifradas (AES-256-GCM). Cero claves en texto plano en la DB, en los logs o en las respuestas al navegador.
- RNF-02 (seguridad): el 100% de las páginas y acciones de la app validan la sesión del contador en el servidor.
- RNF-03 (escalabilidad): una gestión debe aceptar `[a definir]` clientes por ejecución, con `[a definir]` clientes procesándose en paralelo por worker (configurable con `WORKER_CONCURRENCY`).
- RNF-04 (resiliencia): un fallo transitorio de ARCA se reintenta hasta 2 veces con backoff. Una clave rechazada por ARCA no se reintenta.
- RNF-05 (operación): backup diario de la DB, con retención de 14 días.
- RNF-06 (rendimiento): `[a definir]` (por ejemplo, tiempo máximo por cliente en "Mis Comprobantes").
- RNF-07 (tooling): todas las dependencias se manejan con pnpm. npm y yarn quedan bloqueados.

## Criterios de Aceptación

- AC-01 (RF-01): Dado un email no registrado, cuando el contador se registra con una contraseña de 10 o más caracteres, entonces queda logueado y ve su panel.
- AC-02 (RF-02): Dado un contador registrado, cuando ingresa con una contraseña incorrecta, entonces recibe un error y no se crea ninguna sesión.
- AC-03 (RF-03): Dado un contador logueado, cuando cierra sesión, entonces al volver a `/` es redirigido a `/login`.
- AC-04 (RF-04): Dado un contador logueado, cuando registra un CUIT que ya tiene cargado, entonces el sistema lo rechaza y no crea un duplicado.
- AC-05 (RF-05, RNF-01): Dado un cliente con clave guardada, cuando se inspecciona la tabla `arca_credential`, entonces la columna de la clave no contiene el texto original.
- AC-06 (RF-06): Dado un contador A con clientes, cuando el contador B lista sus clientes, entonces no ve ningún cliente de A (control de acceso).
- AC-07 (RF-07): Dado un cliente existente, cuando el contador cambia su clave fiscal, entonces la siguiente gestión usa la clave nueva.
- AC-08 (RF-08, RF-10): Dado un contador con 3 clientes seleccionados, cuando lanza una gestión, entonces se crea un job por cliente y cada uno muestra su estado.
- AC-09 (RF-09): Dado un job en cola, cuando el worker lo procesa, entonces ingresa a ARCA con la clave de ese cliente sin intervención manual.
- AC-10 (RF-10, RNF-04): Dado un cliente cuya clave fue rechazada por ARCA, cuando termina su job, entonces queda "fallido" con un mensaje que no incluye la clave, y el resto de la gestión sigue.
- AC-11 (RF-11): Dado un job completado con archivos, cuando el contador los descarga, entonces recibe el archivo. Un contador distinto recibe un error de acceso.
- AC-12 (RF-12): Dado un cliente con clave válida y un período, cuando se ejecuta "Descargar Mis Comprobantes", entonces la gestión deja disponibles los comprobantes de ese período.
- AC-13 (RF-13, RF-14): Dado un visitante en la landing, cuando hace clic en "Ingresar", entonces llega al login de la app en su dominio.

## Fuera de Alcance

- Estudios contables con varios usuarios u organizaciones. Por ahora es un contador por cuenta.
- Operar en ARCA con la clave del contador y relaciones delegadas. Por ahora se usa la clave fiscal de cada cliente.
- Cobro y suscripciones (pagos, planes, facturación del servicio).
- Operaciones de ARCA distintas de "Descargar Mis Comprobantes". Se agregan de a una, cada una con su propio PRD o anexo.
- Marca (logo) y nombre definitivo del producto. La paleta y las tipografías ya están definidas en [`docs/design-system.md`](design-system.md).
- Recuperación de contraseña por email y verificación de email.
- App mobile.

## Riesgos y Dependencias

- **ARCA cambia su interfaz** → las automatizaciones se rompen. Mitigación: cada operación es un módulo aislado (`packages/arca`), con errores tipados (`UNEXPECTED_PAGE`) que se ven en la gestión.
- **ARCA lento o caído** → jobs fallidos. Mitigación: cola con reintentos y backoff (pg-boss) y concurrencia limitada.
- **Filtración de claves fiscales** → impacto legal y de confianza muy alto. Mitigación: cifrado AES-256-GCM con la llave fuera de la DB, nunca se loguean ni se devuelven al navegador, y la DB no se expone a internet.
- **Pérdida de la llave de cifrado** → todas las claves quedan ilegibles. Mitigación: guardar la llave aparte del backup de la DB.
- **Recursos del servidor** → Chromium consume mucha memoria. Mitigación: VPS de 4 GB de RAM como mínimo y concurrencia configurable.
- **Dependencias:** ARCA (servicio externo sin API para "Mis Comprobantes"), Cloud Server de DonWeb, dos dominios con DNS apuntando al servidor.

# Consultas personales de Nexo MCP

## Piloto con datos ficticios

El contrato `/api/nexo/piloto/{perfil}/openapi.json` admite los perfiles `admin`, `docente`, `ana` y `pablo`. Cada perfil es la base de un servidor privado distinto en Nexo. Las rutas REST del simulador son públicas, solo contienen ejemplos inventados y nunca consultan PocketBase. Las credenciales de Nexo se guardan en el cliente MCP, sin enviarlas al simulador.

Las herramientas comparten con el adaptador personal las comprobaciones de curso y autoría. En el piloto, omitir el curso devuelve las entregas visibles en todos los cursos del perfil. El alumno de Power BI no puede consultar Excel desde su herramienta. El perfil se fija en la URL base y no se admite como argumento. Esta práctica comprueba la delegación de herramientas en una cuenta de Nexo. No acredita el aislamiento entre sesiones reales.

## Vincular una cuenta real en una instalación habilitada

1. Iniciar sesión con una cuenta verificada en Datastack y abrir **Mi perfil → Nexo MCP → Autorizar lectura en Nexo**. Copiar el código de un solo uso. Vence en cinco minutos.
2. Entrar en **Mis servidores → Vincular Datastack** de Nexo con el mismo correo verificado y autorizado. Pegar el código y confirmar. Nunca pegar el token de sesión de PocketBase.
3. Revisar el agente, probar las consultas y autorizar la ejecución periódica. El borrador propone observar cambios de entregas cada 15 minutos para entre uno y cinco cursos. Si no hay cursos o hay más de cinco, propone observar el total de cursos. Revisar las consultas al cambiar de curso.
4. Para un cliente externo, crear una conexión de lectura en el propio servidor y guardar su credencial solo en la cuenta personal del cliente. Quien tenga ese token puede actuar como su titular dentro del alcance concedido. Nunca mezclar cuentas reales en un cliente compartido.
5. En **Mi perfil** se puede actualizar el estado y revocar el vínculo, incluso si quedó pendiente. Una revocación bloquea las siguientes lecturas. No borra avisos anteriores ni detiene el calendario del agente. Para dejar de hacer intentos, pausarlo en Nexo. La sesión web puede cerrarse sin interrumpir las consultas autorizadas.
6. Para renovar, revocar, generar otro código y elegir **Renovar vínculo** en Nexo. Se conserva la configuración del agente. Volver a probar y autorizar y sustituir conexiones externas. Si el canje se interrumpió, revisar el estado en ambos sitios antes de repetir.

## Contrato personal

| Ruta | Alcance |
| --- | --- |
| POST /api/nexo/vinculo | Sesión web y origen de Datastack. Acciones `status`, `authorize` y `revoke` |
| POST /api/nexo/canje | Solo el servidor de Nexo autenticado, con código y titular |
| GET /api/nexo/openapi.json | Contrato de las dos herramientas |
| GET /api/nexo/cursos | `mis_cursos` devuelve el total y los campos `id`, `title` y `status` |
| GET /api/nexo/entregas?curso={id} | `mis_entregas` devuelve el total y los campos `id`, `assignment` y `status` |

El código y la credencial usan JWE con audiencias separadas. La sesión delegada de PocketBase está cifrada dentro del JWE y solo Datastack posee la clave para abrirlo. El canje requiere el correo verificado coincidente. La credencial de lectura queda ligada al ID de Nexo y a ese correo, al usuario de Datastack, su rol y una marca de canje. Vence como máximo en siete días y nunca después de la sesión delegada. Los GET rechazan tokens crudos de PocketBase. No se usa un superusuario.

En cada lectura se verifica la sesión con PocketBase, el vínculo, el rol y la pertenencia actual. El administrador ve todos los cursos. El docente debe figurar en `teachers`. El estudiante debe figurar en `students` y ser autor de la entrega. Se incluyen entregas de estudiantes actuales y de tareas que identifican un único curso. Se excluyen las que no pueden atribuirse sin ambigüedad.

## Controles de despliegue

- Aplicar el esquema por separado, sin migraciones automáticas. Revisar el esquema de `scripts/nexo-schema.mjs`, la unicidad por titular y la transición de canje. La función instaladora solo acepta loopback.
- Antes de habilitar cuentas reales, revisar las altas de usuarios. Restringir el rol inicial público a estudiante y reservar los cambios de rol al administrador. Probar también los recorridos de Google, matrícula e importación. Auditar roles existentes. El importador de CSV requiere una sesión de administrador verificado y la cabecera `X-Confirm-Import` con valor `students`. Las reglas actuales de lectura directa de PocketBase y el catálogo general quedan fuera del alcance de este conector.
- Configurar en Datastack `DATASTACK_ORIGIN` con el origen web exacto sin barra final y `NEXO_POCKETBASE_URL` con el PocketBase de la aplicación. Guardar `NEXO_SEAL_KEY` solo en Datastack y `DATASTACK_EXCHANGE_KEY` en ambos servidores. Usar dos valores aleatorios diferentes de 32 bytes hexadecimales en minúsculas. Nunca exponerlos al cliente ni en registros. Rotar la clave de sellado invalida las delegaciones.
- Nexo muestra la opción cuando el servidor tiene configurada la clave de canje. Las cuentas de Nexo deben estar autorizadas. No se crean usuarios de Google, tokens externos ni agentes activos automáticamente.

## Ensayo reproducible

Compilar con `npm run build`. En el repositorio hermano de Nexo, preparar PocketBase según `docs/local.md` y ejecutar `npm run test:datastack`. Si las carpetas no son hermanas, definir `DATASTACK_DIR`. Se usan dos PocketBase efímeros y cuatro identidades sintéticas. Los clientes del SDK MCP pasan por el manejador de Nexo con transporte local. El ensayo no inicia sesiones reales de Google ni de Claude.

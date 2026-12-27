# Consultas personales de Nexo MCP

## Piloto con datos ficticios

El contrato `/api/nexo/piloto/{perfil}/openapi.json` admite los perfiles `admin`, `docente`, `ana` y `pablo`. Cada perfil es la base de un servidor privado distinto en Nexo. Las rutas REST del simulador son públicas, solo contienen ejemplos inventados y nunca consultan PocketBase. Las credenciales de Nexo se guardan en el cliente MCP, sin enviarlas al simulador.

Las herramientas comparten con el adaptador personal las comprobaciones de curso y autoría. En el piloto, omitir el curso devuelve las entregas visibles en todos los cursos del perfil. El alumno de Power BI no puede consultar Excel desde su herramienta. El perfil se fija en la URL base y no se admite como argumento. Esta práctica comprueba la delegación de herramientas en una cuenta de Nexo. No acredita el aislamiento entre sesiones reales.

## Adaptador personal

El ensayo agrega un contrato separado del catálogo público. El destino de PocketBase se configura en el servidor mediante `NEXO_POCKETBASE_URL`. La prueba le asigna una base efímera en 127.0.0.1. Sin configuración, las consultas autenticadas fallan con HTTP 503.

| GET | Resultado |
| --- | --- |
| `/api/nexo/openapi.json` | Contrato de las dos herramientas |
| `/api/nexo/cursos` | `mis_cursos` devuelve el total y los campos `id`, `title` y `status` |
| `/api/nexo/entregas?curso={id}` | `mis_entregas` devuelve el total y los campos `id`, `assignment` y `status` |

Nexo envía un token personal de PocketBase como Bearer y deriva `X-Nexo-Titular` del correo normalizado de su cuenta. Datastack comprueba la sesión en la colección de usuarios, verifica la coincidencia del correo y consulta la inscripción actual. La huella del correo permite comparar cuentas. Por sí sola no otorga acceso.

El administrador de Datastack puede consultar cualquier curso. El docente debe figurar en `teachers`. El estudiante debe figurar en `students` y ser autor de la entrega. Se cuentan solo entregas de estudiantes actuales y de tareas que identifican un único curso. Si se requiere contar entregas históricas o admitir tareas compartidas, hace falta identificar el curso directamente en la entrega.

## Ensayo reproducible

1. Compilar este proyecto con `npm run build`.
2. En el repositorio de Nexo, preparar PocketBase local según `docs/local.md` y ejecutar `npm run test:datastack`. Si las carpetas de ambos proyectos no son hermanas, configurar `DATASTACK_DIR` con la ruta absoluta de este proyecto.

El ensayo usa cuatro cuentas sintéticas y cuatro agentes. Las sesiones personales se guardan cifradas en la base temporal de Nexo. No se cambian las reglas de las rutas anteriores. Para usar este diseño con cuentas reales, revisar los permisos de creación de usuarios, la asignación de roles y el alcance de las credenciales de PocketBase antes de habilitarlo.

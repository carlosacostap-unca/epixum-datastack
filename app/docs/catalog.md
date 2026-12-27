# API de Epixum Datastack

**Servidor de PocketBase** · `https://pocketbase-datastack.epixum.com`

Las rutas incluyen `/api`. Reemplazá `{id}` por el identificador del registro y `{colección}` por el nombre o ID de la colección. Las dos rutas de Next.js usan `https://datastack.epixum.com`.

Esta referencia pública reúne 160 operaciones. Cada solicitud sigue sujeta a los permisos de la aplicación y de PocketBase. La disponibilidad de las funciones estándar depende de la versión y configuración del servidor.

**OpenAPI 3.0** · [Catálogo completo (160 operaciones)](/openapi.json) · [Solo PocketBase (158 operaciones)](/openapi-pocketbase.json)

Para importar en Nexo MCP, usá el servidor de PocketBase como URL base, sin agregar `/api`. En el campo del documento OpenAPI pegá el enlace de **Solo PocketBase**. Elegí **Sin credencial** para la descarga.

Seleccioná **Parámetros y ejemplos** debajo de cada ruta para consultar los campos y copiar los ejemplos en JSON. Los datos son ficticios. Abrir los ejemplos no ejecuta solicitudes.

## Registros de la aplicación

Hay 14 colecciones con cinco operaciones cada una. Para las consultas con sesión, enviá el token en la cabecera `Authorization`. El listado admite `page`, `perPage`, `filter`, `sort`, `fields` y `expand`.

Ejemplo de consulta pública de cursos

```http
GET /api/collections/courses/records?page=1&perPage=10&fields=id,title HTTP/1.1
Host: pocketbase-datastack.epixum.com
```

**Cómo leer los permisos.** “Admin” es el rol de la aplicación. Un superusuario de PocketBase puede omitir las reglas de colección. “Público” indica que la regla admite solicitudes sin sesión. Las reglas también filtran los resultados y siguen aplicándose las validaciones de campos. Ver [reglas de acceso](https://pocketbase.io/docs/api-rules-and-filters/) y [API de registros](https://pocketbase.io/docs/api-records/).

### Usuarios · `users`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/users/records` | Listar | Titular, docente o admin |
| `GET` | `/api/collections/users/records/{id}` | Ver | Titular, docente o admin |
| `POST` | `/api/collections/users/records` | Crear | Público solo para estudiante. Otros roles requieren admin verificado |
| `PATCH` | `/api/collections/users/records/{id}` | Modificar | Titular sin enviar el campo `role`, o admin |
| `DELETE` | `/api/collections/users/records/{id}` | Eliminar | Titular o admin |

### Cursos · `courses`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/courses/records` | Listar | Público |
| `GET` | `/api/collections/courses/records/{id}` | Ver | Público |
| `POST` | `/api/collections/courses/records` | Crear | Admin |
| `PATCH` | `/api/collections/courses/records/{id}` | Modificar | Admin o docente asignado según la condición sobre `teachers` |
| `DELETE` | `/api/collections/courses/records/{id}` | Eliminar | Admin |

### Clases · `classes`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/classes/records` | Listar | Público |
| `GET` | `/api/collections/classes/records/{id}` | Ver | Público |
| `POST` | `/api/collections/classes/records` | Crear | Admin o docente |
| `PATCH` | `/api/collections/classes/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/classes/records/{id}` | Eliminar | Admin o docente |

### Trabajos prácticos · `assignments`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/assignments/records` | Listar | Público |
| `GET` | `/api/collections/assignments/records/{id}` | Ver | Público |
| `POST` | `/api/collections/assignments/records` | Crear | Admin o docente |
| `PATCH` | `/api/collections/assignments/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/assignments/records/{id}` | Eliminar | Admin o docente |

### Enlaces y recursos · `links`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/links/records` | Listar | Público |
| `GET` | `/api/collections/links/records/{id}` | Ver | Público |
| `POST` | `/api/collections/links/records` | Crear | Admin o docente |
| `PATCH` | `/api/collections/links/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/links/records/{id}` | Eliminar | Admin o docente |

### Entregas · `deliveries`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/deliveries/records` | Listar | Estudiante de la entrega, docente o admin |
| `GET` | `/api/collections/deliveries/records/{id}` | Ver | Estudiante de la entrega, docente o admin |
| `POST` | `/api/collections/deliveries/records` | Crear | Estudiante autenticado |
| `PATCH` | `/api/collections/deliveries/records/{id}` | Modificar | Estudiante de la entrega, docente o admin |
| `DELETE` | `/api/collections/deliveries/records/{id}` | Eliminar | Estudiante de la entrega o admin |

### Intentos de entrega · `delivery_attempts`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/delivery_attempts/records` | Listar | Estudiante de la entrega, docente o admin |
| `GET` | `/api/collections/delivery_attempts/records/{id}` | Ver | Estudiante de la entrega, docente o admin |
| `POST` | `/api/collections/delivery_attempts/records` | Crear | `student` coincide con el ID de la sesión, o docente o admin |
| `PATCH` | `/api/collections/delivery_attempts/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/delivery_attempts/records/{id}` | Eliminar | Admin |

### Consultas · `inquiries`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/inquiries/records` | Listar | Usuario autenticado |
| `GET` | `/api/collections/inquiries/records/{id}` | Ver | Usuario autenticado |
| `POST` | `/api/collections/inquiries/records` | Crear | Usuario autenticado |
| `PATCH` | `/api/collections/inquiries/records/{id}` | Modificar | Autor, docente o admin |
| `DELETE` | `/api/collections/inquiries/records/{id}` | Eliminar | Autor, docente o admin |

### Respuestas a consultas · `inquiry_responses`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/inquiry_responses/records` | Listar | Usuario autenticado |
| `GET` | `/api/collections/inquiry_responses/records/{id}` | Ver | Usuario autenticado |
| `POST` | `/api/collections/inquiry_responses/records` | Crear | Usuario autenticado |
| `PATCH` | `/api/collections/inquiry_responses/records/{id}` | Modificar | Autor, docente o admin |
| `DELETE` | `/api/collections/inquiry_responses/records/{id}` | Eliminar | Autor, docente o admin |

### Equipos · `teams`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/teams/records` | Listar | Usuario autenticado |
| `GET` | `/api/collections/teams/records/{id}` | Ver | Usuario autenticado |
| `POST` | `/api/collections/teams/records` | Crear | Admin o docente |
| `PATCH` | `/api/collections/teams/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/teams/records/{id}` | Eliminar | Admin o docente |

### Mensajes · `messages`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/messages/records` | Listar | Miembro autenticado del equipo |
| `GET` | `/api/collections/messages/records/{id}` | Ver | Miembro autenticado del equipo |
| `POST` | `/api/collections/messages/records` | Crear | Usuario autenticado |
| `PATCH` | `/api/collections/messages/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/messages/records/{id}` | Eliminar | Solo superusuario |

### Solicitudes de inscripción · `enrollment_requests`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/enrollment_requests/records` | Listar | Admin o docente |
| `GET` | `/api/collections/enrollment_requests/records/{id}` | Ver | Admin o docente |
| `POST` | `/api/collections/enrollment_requests/records` | Crear | Público |
| `PATCH` | `/api/collections/enrollment_requests/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/enrollment_requests/records/{id}` | Eliminar | Admin o docente |

### Solicitudes de cuenta · `account_requests`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/account_requests/records` | Listar | Admin o docente |
| `GET` | `/api/collections/account_requests/records/{id}` | Ver | Admin o docente |
| `POST` | `/api/collections/account_requests/records` | Crear | Público |
| `PATCH` | `/api/collections/account_requests/records/{id}` | Modificar | Admin o docente |
| `DELETE` | `/api/collections/account_requests/records/{id}` | Eliminar | Admin |

### Respuestas de Power BI nivel 3 · `power_bi_level3_responses`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/power_bi_level3_responses/records` | Listar | Estudiante titular, docente del curso de referencia o admin |
| `GET` | `/api/collections/power_bi_level3_responses/records/{id}` | Ver | Estudiante titular, docente del curso de referencia o admin |
| `POST` | `/api/collections/power_bi_level3_responses/records` | Crear | Estudiante del curso de referencia para su propia cuenta |
| `PATCH` | `/api/collections/power_bi_level3_responses/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/power_bi_level3_responses/records/{id}` | Eliminar | Solo superusuario |

## Autenticación

Los [métodos de autenticación](https://pocketbase.io/docs/api-records/) se definen por colección. Ambas admiten correo y contraseña. Google está configurado para `users`. OTP y MFA están desactivados en ambas. La entrega de correos depende de la configuración del servidor.

### Usuarios

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/collections/users/auth-methods` | Listar métodos de autenticación |
| `POST` | `/api/collections/users/auth-with-password` | Iniciar sesión con correo y contraseña |
| `POST` | `/api/collections/users/auth-refresh` | Renovar una sesión válida |
| `POST` | `/api/collections/users/auth-with-oauth2` | Canjear el código OAuth 2.0 · Google |
| `POST` | `/api/collections/users/request-otp` | Solicitar un código temporal · desactivado |
| `POST` | `/api/collections/users/auth-with-otp` | Validar un código temporal · desactivado |
| `POST` | `/api/collections/users/request-password-reset` | Solicitar correo de recuperación |
| `POST` | `/api/collections/users/confirm-password-reset` | Cambiar contraseña con el token recibido |
| `POST` | `/api/collections/users/request-verification` | Solicitar verificación de correo |
| `POST` | `/api/collections/users/confirm-verification` | Confirmar correo con token |
| `POST` | `/api/collections/users/request-email-change` | Solicitar cambio de correo con sesión válida |
| `POST` | `/api/collections/users/confirm-email-change` | Confirmar cambio de correo |
| `POST` | `/api/collections/users/impersonate/{id}` | Generar una sesión para otra cuenta · solo superusuario |

### Superusuarios

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/collections/_superusers/auth-methods` | Listar métodos de autenticación |
| `POST` | `/api/collections/_superusers/auth-with-password` | Iniciar sesión con correo y contraseña |
| `POST` | `/api/collections/_superusers/auth-refresh` | Renovar una sesión válida |
| `POST` | `/api/collections/_superusers/auth-with-oauth2` | Canjear el código OAuth 2.0 · desactivado |
| `POST` | `/api/collections/_superusers/request-otp` | Solicitar un código temporal · desactivado |
| `POST` | `/api/collections/_superusers/auth-with-otp` | Validar un código temporal · desactivado |
| `POST` | `/api/collections/_superusers/request-password-reset` | Solicitar correo de recuperación |
| `POST` | `/api/collections/_superusers/confirm-password-reset` | Cambiar contraseña con el token recibido |
| `POST` | `/api/collections/_superusers/request-verification` | Solicitar verificación de correo |
| `POST` | `/api/collections/_superusers/confirm-verification` | Confirmar correo con token |
| `POST` | `/api/collections/_superusers/request-email-change` | Solicitar cambio de correo con sesión válida |
| `POST` | `/api/collections/_superusers/confirm-email-change` | Confirmar cambio de correo |
| `POST` | `/api/collections/_superusers/impersonate/{id}` | Generar una sesión para otra cuenta · solo superusuario |

## Archivos, estado y servicios auxiliares

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/health` | Consultar el estado del servicio. |
| `HEAD` | `/api/health` | Comprobar el estado sin descargar el cuerpo. |
| `GET` | `/api/files/{colección}/{id}/{archivo}` | Descargar un archivo por su nombre almacenado. |
| `POST` | `/api/files/token` | Solicitar un token para archivos protegidos con sesión válida. |
| `POST` | `/api/batch` | Procesar operaciones en lote si el servidor lo permite. |
| `GET` | `/api/oauth2-redirect` | Recibir la redirección de OAuth 2.0. |
| `POST` | `/api/oauth2-redirect` | Recibir la respuesta del proveedor por formulario. |
| `GET` | `/api/realtime` | Abrir un flujo de eventos del servidor (SSE). |
| `POST` | `/api/realtime` | Configurar las suscripciones del cliente. |

Los campos de archivo son `users.avatar`, `links.file`, `deliveries.file` y `delivery_attempts.file`. Se cargan mediante creación o actualización del registro con `multipart/form-data`. El método `PUT` para crear o actualizar registros por ID se admite dentro de un lote. El flujo en tiempo real usa SSE.

Referencias de [archivos](https://pocketbase.io/docs/api-files/), [estado](https://pocketbase.io/docs/api-health/), [tiempo real](https://pocketbase.io/docs/api-realtime/) y [retorno OAuth 2.0](https://github.com/pocketbase/pocketbase/blob/master/apis/record_auth.go).

## Rutas propias de Next.js

**Ambas ejecutan acciones mediante GET.** Evitá abrirlas para comprobar conectividad. Usá `GET /api/health` en PocketBase.

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/import` | Importa estudiantes desde un CSV y actualiza inscripciones. Requiere admin verificado y confirmación explícita. |
| `GET` | `/api/resend-emails` | Reenvía correos a solicitudes de inscripción aprobadas. Requiere sesión de admin o docente. |

Las Server Actions de la interfaz no tienen rutas REST públicas estables.

## Colecciones internas de PocketBase

### Orígenes de autenticación · `_authOrigins`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/_authOrigins/records` | Listar | Titular de la cuenta y de la colección de origen |
| `GET` | `/api/collections/_authOrigins/records/{id}` | Ver | Titular de la cuenta y de la colección de origen |
| `POST` | `/api/collections/_authOrigins/records` | Crear | Solo superusuario |
| `PATCH` | `/api/collections/_authOrigins/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/_authOrigins/records/{id}` | Eliminar | Titular de la cuenta y de la colección de origen |

### Cuentas externas · `_externalAuths`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/_externalAuths/records` | Listar | Titular de la cuenta y de la colección de origen |
| `GET` | `/api/collections/_externalAuths/records/{id}` | Ver | Titular de la cuenta y de la colección de origen |
| `POST` | `/api/collections/_externalAuths/records` | Crear | Solo superusuario |
| `PATCH` | `/api/collections/_externalAuths/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/_externalAuths/records/{id}` | Eliminar | Titular de la cuenta y de la colección de origen |

### Autenticación multifactor · `_mfas`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/_mfas/records` | Listar | Titular de la cuenta y de la colección de origen |
| `GET` | `/api/collections/_mfas/records/{id}` | Ver | Titular de la cuenta y de la colección de origen |
| `POST` | `/api/collections/_mfas/records` | Crear | Solo superusuario |
| `PATCH` | `/api/collections/_mfas/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/_mfas/records/{id}` | Eliminar | Solo superusuario |

### Códigos de un solo uso · `_otps`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/_otps/records` | Listar | Titular de la cuenta y de la colección de origen |
| `GET` | `/api/collections/_otps/records/{id}` | Ver | Titular de la cuenta y de la colección de origen |
| `POST` | `/api/collections/_otps/records` | Crear | Solo superusuario |
| `PATCH` | `/api/collections/_otps/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/_otps/records/{id}` | Eliminar | Solo superusuario |

### Superusuarios · `_superusers`

| Método | Ruta | Función | Acceso según la regla |
|---|---|---|---|
| `GET` | `/api/collections/_superusers/records` | Listar | Solo superusuario |
| `GET` | `/api/collections/_superusers/records/{id}` | Ver | Solo superusuario |
| `POST` | `/api/collections/_superusers/records` | Crear | Solo superusuario |
| `PATCH` | `/api/collections/_superusers/records/{id}` | Modificar | Solo superusuario |
| `DELETE` | `/api/collections/_superusers/records/{id}` | Eliminar | Solo superusuario |

## Administración de PocketBase

Estas rutas provienen de la referencia oficial. Requieren autorización de superusuario o un token de descarga específico. Su disponibilidad depende de la versión y configuración del servidor.

### [Esquema de colecciones](https://pocketbase.io/docs/api-collections/)

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/collections` | Listar colecciones |
| `GET` | `/api/collections/{colección}` | Consultar esquema |
| `POST` | `/api/collections` | Crear colección |
| `PATCH` | `/api/collections/{colección}` | Modificar esquema |
| `DELETE` | `/api/collections/{colección}` | Eliminar colección |
| `DELETE` | `/api/collections/{colección}/truncate` | Vaciar registros |
| `PUT` | `/api/collections/import` | Importar esquemas |
| `GET` | `/api/collections/meta/scaffolds` | Obtener plantillas |
| `POST` | `/api/collections/meta/dry-run-view` | Validar una vista |
| `GET` | `/api/collections/meta/oauth2-providers` | Listar proveedores OAuth 2.0 |

### [Configuración](https://pocketbase.io/docs/api-settings/)

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/settings` | Consultar configuración |
| `PATCH` | `/api/settings` | Actualizar configuración |
| `POST` | `/api/settings/test/s3` | Probar almacenamiento S3 |
| `POST` | `/api/settings/test/email` | Probar el envío de correo |
| `POST` | `/api/settings/apple/generate-client-secret` | Generar secreto de cliente de Apple |

### [Registros del servidor](https://pocketbase.io/docs/api-logs/)

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/logs` | Listar eventos |
| `GET` | `/api/logs/{id}` | Ver evento |
| `GET` | `/api/logs/stats` | Consultar estadísticas |
| `DELETE` | `/api/logs` | Borrar eventos |

### [Copias de seguridad](https://pocketbase.io/docs/api-backups/)

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/backups` | Listar copias |
| `POST` | `/api/backups` | Crear copia |
| `POST` | `/api/backups/upload` | Subir copia |
| `DELETE` | `/api/backups/{key}` | Eliminar copia |
| `POST` | `/api/backups/{key}/restore` | Restaurar copia |
| `GET` | `/api/backups/{key}` | Descargar copia con token autorizado |

### [Tareas programadas](https://pocketbase.io/docs/api-crons/)

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/crons` | Listar tareas |
| `POST` | `/api/crons/{jobId}` | Ejecutar tarea |

### [Consultas SQL](https://pocketbase.io/docs/api-sql/)

| Método | Ruta | Función |
|---|---|---|
| `POST` | `/api/sql` | Ejecutar una consulta administrativa si está habilitada |

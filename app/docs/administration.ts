import {
  empty, exampleId, fields, filter, input, pageOf, pageQuery, pagination, query,
  root, skipTotal, type Spec,
} from "./parameters";

const collection = { id: "pbc_1234567890", name: "notas_demo", type: "base" };
const definition = { name: collection.name, type: collection.type, fields: [{ name: "texto", type: "text" }] };
const projection = { fields: "id,name,type" };
const log = { id: exampleId, created: "2027-04-08 15:30:00.000Z", level: 0, message: "GET /api/health" };
const backup = "ejemplo.zip";
const abbreviated = "Ejemplo abreviado. La respuesta real puede incluir más propiedades según la versión del servidor.";

function schemaChange(create: boolean): Spec {
  const options = [
    ["authAlert", "Avisos de acceso y plantilla de correo."],
    ["oauth2", "Proveedores, campos asociados y estado de OAuth 2.0."],
    ["passwordAuth", "Estado de la autenticación por contraseña e identityFields."],
    ["mfa", "Estado, duración y regla del segundo factor."],
    ["otp", "Estado, duración, longitud y plantilla del código temporal."],
    ...["authToken", "passwordResetToken", "emailChangeToken", "verificationToken", "fileToken"]
      .map(key => [key, "Configuración del token con duration y secret."]),
    ...["verificationTemplate", "resetPasswordTemplate", "confirmEmailChangeTemplate"]
      .map(key => [key, "Plantilla con subject y body."]),
  ];
  const parameters = [
    root, fields,
    ...(create ? [input("id", "Identificador único. El servidor puede generarlo.", "texto", false),
      input("type", "base por defecto, auth para cuentas o view para vistas.", "texto", false),
      input("system", "Marca la colección como interna del sistema.", "booleano", false)] : []),
    input("name", "Nombre único de la colección.", "texto", create),
    input("fields", "Definiciones con name, type y opciones del campo. Se derivan de la consulta en las vistas.", "objeto[]", create ? "Condicional" : false),
    input("indexes", "Definiciones de índices para colecciones base y auth.", "texto[]", false),
    input("viewQuery", "Consulta SELECT que define la vista. Obligatoria al crear una vista.", "texto", create ? "Condicional" : false),
    ...["listRule", "viewRule", "createRule", "updateRule", "deleteRule", "authRule", "manageRule"]
      .map(name => input(name, name === "authRule" || name === "manageRule"
        ? "Regla para colecciones de tipo auth." : "Regla de acceso a los registros.", "texto o null", false)),
    ...options.map(([name, description]) => input(name, "Solo auth. " + description, "objeto", false)),
  ];
  const name = create ? collection.name : "notas_del_curso";
  return { parameters, query: projection, body: create ? definition : { name }, response: { ...collection, name } };
}

function settingsChange(): Spec {
  const options = {
    meta: "Datos de la aplicación. Incluye appName, appUrl, senderName, senderAddress y hideControls.",
    logs: "Registro de eventos con maxDays, minLevel, logIP y logAuthId.",
    backups: "Programación cron, cronMaxKeep y almacenamiento s3.",
    smtp: "Correo con enabled, host, port, username, password, tls, authMethod y localName. Al habilitarlo se requieren host y port.",
    s3: "Al habilitarlo con enabled, indicá bucket, region, endpoint, accessKey y secret. forcePathStyle es opcional.",
    batch: "Al habilitarlo con enabled, indicá maxRequests y timeout. maxBodySize es opcional.",
    rateLimits: "Límites con enabled y rules. Cada regla incluye label, maxRequests y duration.",
    trustedProxy: "Cabeceras de confianza en headers y selector useLeftmostIP.",
  };
  const body = { logs: { maxDays: 14 } };
  return {
    parameters: [root, fields, ...Object.entries(options).map(([key, description]) => input(key, description, "objeto", false))],
    query: { fields: "logs.maxDays" }, body, response: body, note: "Enviá solo los grupos que necesites actualizar.",
  };
}

export function administration(key: string): Spec {
  switch (key) {
    case "GET /api/collections":
      return { parameters: [root, ...pagination, skipTotal], query: { ...pageQuery, ...projection }, response: pageOf(collection) };
    case "GET /api/collections/{colección}":
      return { parameters: [root, fields], query: projection, response: collection };
    case "POST /api/collections": return schemaChange(true);
    case "PATCH /api/collections/{colección}": return schemaChange(false);
    case "DELETE /api/collections/{colección}":
      return { parameters: [root], ...empty, note: "Elimina la colección y los registros que contiene." };
    case "DELETE /api/collections/{colección}/truncate":
      return { parameters: [root], ...empty, note: "Elimina todos los registros y conserva el esquema." };
    case "PUT /api/collections/import":
      return {
        parameters: [root, input("collections", "Esquemas completos con name, type, fields y opciones de cada colección.", "objeto[]"),
          input("deleteMissing", "Si es true, elimina campos y colecciones ausentes del envío.", "booleano", false)],
        body: { collections: [definition], deleteMissing: false }, ...empty,
      };
    case "GET /api/collections/meta/scaffolds":
      return { parameters: [root], response: { base: { type: "base", name: "" }, auth: { type: "auth", name: "" }, view: { type: "view", name: "" } }, note: abbreviated };
    case "POST /api/collections/meta/dry-run-view":
      return { parameters: [root, input("query", "Consulta SELECT de la vista con una columna id.")],
        body: { query: "SELECT 'registro0000001' AS id" },
        response: { fields: [{ name: "id", type: "text", primaryKey: true }], sample: [{ id: exampleId }] }, note: abbreviated };
    case "GET /api/collections/meta/oauth2-providers":
      return { parameters: [root], response: [{ name: "google", displayName: "Google", logo: "<SVG>" }], note: abbreviated };
    case "GET /api/settings":
      return { parameters: [root, fields], query: { fields: "meta.appName,meta.appUrl" },
        response: { meta: { appName: "Campus de prueba", appUrl: "https://example.com" } } };
    case "PATCH /api/settings": return settingsChange();
    case "POST /api/settings/test/s3":
      return { parameters: [root, input("filesystem", "storage para archivos o backups para copias.")], body: { filesystem: "storage" }, ...empty };
    case "POST /api/settings/test/email":
      return { parameters: [root, input("email", "Destinatario del correo de prueba.", "correo"),
        input("template", "Usá verification, password-reset o email-change."),
        input("collection", "Nombre o ID de la colección de cuentas. Por defecto, _superusers.", "texto", false)],
        body: { email: "luna@example.com", template: "verification", collection: "users" }, ...empty };
    case "POST /api/settings/apple/generate-client-secret":
      return { parameters: [root, input("clientId", "Identificador del servicio de Apple."),
        input("teamId", "Identificador de equipo de 10 caracteres."), input("keyId", "Identificador de clave de 10 caracteres."),
        input("privateKey", "Clave privada de la aplicación. Mantenela en el servidor."),
        input("duration", "Duración en segundos, hasta 15777000.", "entero")],
        body: { clientId: "com.example.campus", teamId: "<TEAM_ID>", keyId: "<KEY_ID>", privateKey: "<CLAVE_PRIVADA>", duration: 3600 },
        response: { secret: "<SECRETO_GENERADO>" } };
    case "GET /api/logs":
      return { parameters: [root, ...pagination], query: { ...pageQuery, fields: "id,created,level,message" }, response: pageOf(log) };
    case "GET /api/logs/{id}":
      return { parameters: [root, fields], query: { fields: "id,created,level,message" }, response: log };
    case "GET /api/logs/stats":
      return { parameters: [root, filter, fields], query: { filter: "level >= 0" },
        response: [{ total: 12, date: "2027-04-08 15:00:00.000Z" }] };
    case "DELETE /api/logs":
      return { parameters: [root], ...empty, note: "Elimina los eventos almacenados del servidor." };
    case "GET /api/backups":
      return { parameters: [root, fields], response: [{ key: backup, size: 20480, modified: "2027-04-08 15:00:00.000Z" }] };
    case "POST /api/backups":
      return { parameters: [root, input("name", "Nombre del ZIP en minúsculas, números, guiones o guiones bajos. Se genera si se omite.", "texto", false)],
        body: { name: backup }, ...empty };
    case "POST /api/backups/upload":
      return { parameters: [root, input("file", "Archivo ZIP de respaldo.", "archivo")], encoding: "multipart/form-data",
        body: { file: "<ejemplo.zip>" }, ...empty, note: "El nombre ilustra la parte file. Adjuntá el archivo binario y dejá que el cliente genere el boundary." };
    case "DELETE /api/backups/{key}":
      return { parameters: [root], ...empty, note: "Elimina la copia seleccionada." };
    case "POST /api/backups/{key}/restore":
      return { parameters: [root], ...empty, note: "Restaura la copia y reemplaza los datos actuales del servidor." };
    case "GET /api/backups/{key}":
      return { parameters: [query("token", "Token de archivo generado por un superusuario.", "texto", true)],
        query: { token: "<TOKEN_DE_ARCHIVO>" }, format: "Archivo ZIP", response: null };
    case "GET /api/crons":
      return { parameters: [root, fields], response: [{ id: "reporte_diario", expression: "0 8 * * *" }] };
    case "POST /api/crons/{jobId}":
      return { parameters: [root], ...empty, note: "Lanza la tarea indicada sin esperar al próximo horario." };
    case "POST /api/sql":
      return { parameters: [root, input("query", "Sentencia SQL. La respuesta corresponde a la última sentencia.")],
        body: { query: "SELECT 1 AS ejemplo" }, response: { execTime: 0, affectedRows: 0, columns: [{ name: "ejemplo", type: "", nullable: true }], rows: [["1"]] },
        note: "Disponible desde PocketBase 0.39. El ejemplo es una consulta de lectura sin datos del proyecto." };
    default: throw new Error("Operación sin documentar: " + key);
  }
}

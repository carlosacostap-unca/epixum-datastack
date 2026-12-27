import { administration } from "./administration";
import { authSpec, recordSpec } from "./records";
import {
  empty, exampleId, fields, header, input, query, root, session, type Parameter, type Spec,
} from "./parameters";

export type Operation = { verb: string; path: string; access?: string };
export const host = "https://pocketbase-datastack.epixum.com";
export const appHost = "https://datastack.epixum.com";

function describe({ verb, path, access }: Operation): Spec {
  const match = path.match(/^\/api\/collections\/([^/]+)\/(.+)$/);
  if (match) {
    const [, name, action] = match;
    if (action === "records" || action === "records/{id}") {
      return recordSpec(verb, name, verb === "GET" && action === "records", access ?? "");
    }
    if (name === "users" || name === "_superusers") return authSpec(name, action);
  }
  switch (path) {
    case "/api/health":
      return verb === "HEAD" ? { parameters: [fields], format: "Solo encabezados", response: null }
        : { parameters: [fields], response: { message: "API is healthy.", code: 200, data: {} } };
    case "/api/files/{colección}/{id}/{archivo}":
      return { parameters: [
        query("thumb", "Tamaño de miniatura configurado para imágenes, por ejemplo 100x100."),
        query("download", "Usá 1 para descargar el archivo.", "booleano"),
        query("token", "Token de archivo si el recurso está protegido.", "texto", "Condicional")],
        query: { download: "1" }, format: "Archivo binario", response: null };
    case "/api/files/token":
      return { parameters: [session], response: { token: "<TOKEN_DE_ARCHIVO>" } };
    case "/api/batch": {
      const item = { title: "Datos abiertos" };
      return {
        parameters: [
          header("Authorization", "Una sola sesión para todas las operaciones. Depende de los permisos de cada solicitud.", false),
          input("requests", "Lista ordenada de operaciones de escritura sobre registros.", "objeto[]"),
          input("requests[].method", "POST crea, PATCH actualiza, DELETE elimina y PUT crea o actualiza por ID."),
          input("requests[].url", "Ruta relativa con los parámetros de consulta."),
          input("requests[].headers", "Encabezados adicionales, excepto Authorization.", "objeto", false),
          input("requests[].body", "Campos de la operación. PUT necesita id. Se omite para DELETE.", "objeto", "Condicional")],
        body: { requests: [{ method: "POST", url: "/api/collections/classes/records?fields=id,title", body: item }] },
        response: [{ status: 200, body: { id: exampleId, ...item } }],
        note: "Requiere lotes habilitados y permisos para cada operación. El ejemplo usa una sesión docente o de administrador.",
      };
    }
    case "/api/oauth2-redirect": {
      const post = verb === "POST";
      const param = post ? input : query;
      const values = { state: "<ESTADO>", code: "<CÓDIGO>" };
      return {
        parameters: [param("state", "Estado asociado al inicio de sesión.", "texto", true),
          param("code", "Código enviado por el proveedor si se concedió el acceso.", "texto", "Condicional"),
          param("error", "Motivo de rechazo si la autorización falló.", "texto", "Condicional"),
          param("user", "Datos de usuario que puede enviar Apple.", "texto", false)],
        ...(post ? { body: values, encoding: "application/x-www-form-urlencoded" } : { query: values }),
        status: post ? 303 : 307, response: null, format: "Redirección HTTP",
        note: "El proveedor completa esta solicitud. En POST se envían campos de formulario. Según la configuración del panel, el servidor también puede devolver una página HTML con estado 200.",
      };
    }
    case "/api/realtime":
      return verb === "GET" ? {
        parameters: [header("Accept", "Para recibir eventos, indicá text/event-stream.", false)],
        format: "Evento SSE · PB_CONNECT", response: { clientId: "cliente00000001" },
        note: "La conexión queda abierta. Se muestra el JSON del campo data del evento inicial.",
      } : {
        parameters: [header("Authorization", "Sesión para suscripciones protegidas.", false),
          input("clientId", "Identificador del evento PB_CONNECT."),
          input("subscriptions", "Temas colección/* o colección/id. La lista reemplaza las suscripciones anteriores.", "texto[]", false)],
        body: { clientId: "cliente00000001", subscriptions: ["courses/*"] }, ...empty,
      };
    case "/api/import":
      return { parameters: [header("Cookie", "Sesión pb_auth de administrador verificado."), header("X-Confirm-Import", "Enviá students para confirmar el alta y la matrícula.")], note: "Esta operación modifica datos. El archivo y el curso se configuran en el servidor. No adjuntes un CSV.",
        response: { total: 1, success: 1, failed: 0, details: [
          { email: "luna@example.com", status: "User created", id: exampleId },
          { status: "Course updated", newStudentsCount: 1 },
        ] } };
    case "/api/resend-emails":
      return { parameters: [header("Cookie", "Sesión pb_auth de administrador o docente. El navegador la envía automáticamente.")],
        note: "Reenvía correos reales a todas las solicitudes aprobadas.",
        response: { success: true, message: "Emails procesados: 1",
          results: [{ email: "luna@example.com", name: "Luna", result: { success: true } }] } };
    default: return administration(verb + " " + path);
  }
}

const pathValues: Record<string, [string, string]> = {
  id: [exampleId, "Identificador del registro."],
  colección: ["notas_demo", "Nombre o ID de la colección."],
  archivo: ["material_demo.pdf", "Nombre completo del archivo guardado."],
  key: ["ejemplo.zip", "Nombre de la copia de seguridad."],
  jobId: ["reporte_diario", "Identificador de la tarea programada."],
};

export function exampleFor(operation: Operation) {
  const { path, verb } = operation;
  const spec = describe(operation);
  const parameters: Parameter[] = [];
  const route = path.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const [value, description] = pathValues[name];
    parameters.push({ name, description, type: "texto", location: "Ruta", required: true });
    return name === "colección" && path.startsWith("/api/files/") ? "links" : value;
  });
  const app = path === "/api/import" || path === "/api/resend-emails";
  const url = new URL(route, app ? appHost : host);
  for (const [key, value] of Object.entries(spec.query ?? {})) url.searchParams.set(key, value);

  const headers: Record<string, string> = {};
  for (const param of spec.parameters) {
    if (param.location !== "Encabezado") continue;
    if (param.name === "Authorization") headers.Authorization = param === root ? "<TOKEN_SUPERUSUARIO>" : "<TOKEN_SESIÓN>";
    if (param.name === "Cookie") headers.Cookie = "pb_auth=<SESIÓN>";
    if (param.name === "X-Confirm-Import") headers[param.name] = "students";
    if (param.name === "Accept") headers.Accept = "text/event-stream";
  }
  if (spec.body) {
    headers["Content-Type"] = spec.encoding ?? "application/json";
    const needsBody = verb === "PATCH" || spec.parameters.some(p => p.location === "Cuerpo" && p.required === true);
    parameters.push(header("Content-Type", "El ejemplo usa " + headers["Content-Type"] + ".", needsBody));
  }
  parameters.push(...spec.parameters);
  const status = spec.status ?? 200;
  const format = spec.format ?? (status === 204 ? "Sin contenido" : "JSON");
  return {
    parameters, note: spec.note, format,
    request: { method: verb, url: url.toString(), headers, body: spec.body ?? null },
    response: { status, ...(format === "JSON" || status === 204 ? {} : { format }), body: spec.response },
  };
}

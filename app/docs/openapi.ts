import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "./catalog";
import { appHost, exampleFor, host } from "./examples";
import { fieldsOf } from "./fields";
import { root, type Parameter } from "./parameters";

type Scope = "all" | "pocketbase";
type Example = ReturnType<typeof exampleFor>;
type Schema = Record<string, unknown>;
const string = { type: "string" };
const integer = { type: "integer" };
const boolean = { type: "boolean" };
const binary = { ...string, format: "binary" };
const array = (items: Schema) => ({ type: "array", items });
const object = (properties: Record<string, Schema>, required: string[] = []) =>
  ({ type: "object", properties, ...(required.length ? { required } : {}) });

// These nested settings are open to additional, version-specific PocketBase options.
const field = object({ name: string, type: string, required: boolean });
const template = object({ subject: string, body: string });
const s3 = object({ enabled: boolean, bucket: string, region: string, endpoint: string,
  accessKey: string, secret: string, forcePathStyle: boolean });
const nested: Record<string, Schema> = {
  fields: field,
  collections: object({ name: string, type: string, fields: array(field), indexes: array(string) }),
  authAlert: object({ enabled: boolean, emailTemplate: template }),
  oauth2: object({ enabled: boolean, providers: array(object({ name: string, clientId: string, clientSecret: string })) }),
  passwordAuth: object({ enabled: boolean, identityFields: array(string) }),
  mfa: object({ enabled: boolean, duration: integer, rule: string }),
  otp: object({ enabled: boolean, duration: integer, length: integer, emailTemplate: template }),
  meta: object({ appName: string, appUrl: string, senderName: string, senderAddress: string, hideControls: boolean }),
  logs: object({ maxDays: integer, minLevel: integer, logIP: boolean, logAuthId: boolean }),
  backups: object({ cron: string, cronMaxKeep: integer, s3 }),
  smtp: object({ enabled: boolean, host: string, port: integer, username: string, password: string,
    tls: boolean, authMethod: string, localName: string }),
  s3,
  batch: object({ enabled: boolean, maxRequests: integer, timeout: integer, maxBodySize: integer }),
  rateLimits: object({ enabled: boolean, rules: array(object({ label: string, maxRequests: integer, duration: integer })) }),
  trustedProxy: object({ headers: array(string), useLeftmostIP: boolean }),
};

function schemaFor(name: string, type: string, path: string): Schema {
  if (type.endsWith("[]")) return array(schemaFor(name, type.slice(0, -2), path));
  switch (type) {
    case "entero": return integer;
    case "número": return { type: "number" };
    case "booleano": return boolean;
    case "archivo": return binary;
    case "correo": return { ...string, format: "email" };
    case "URL": return { ...string, format: "uri" };
    case "texto o null": return { ...string, nullable: true };
    case "objeto":
      if (name.endsWith("Template")) return template;
      if (name.endsWith("Token")) return object({ duration: integer, secret: string });
      if (name === "createData") {
        const fields = fieldsOf(path.split("/")[3]).filter(f => f.type !== "archivo");
        return object(Object.fromEntries(fields.map(f => [f.name, schemaFor(f.name, f.type, path)])));
      }
      if (name === "headers") return { type: "object", additionalProperties: string };
      return nested[name] ?? { type: "object" };
    default: return string;
  }
}

function description(p: Parameter) {
  return (p.required === "Condicional" ? "Condicional. " : "") + p.description;
}

function bodySchema(params: Parameter[], path: string): Schema {
  const top = params.filter(p => !p.name.includes("[]."));
  const properties = top.map(p => {
    const prefix = p.name + "[].";
    const children = params.filter(c => c.name.startsWith(prefix))
      .map(c => ({ ...c, name: c.name.slice(prefix.length) }));
    const schema = children.length ? array(bodySchema(children, path)) : schemaFor(p.name, p.type, path);
    return [p.name, { ...schema, description: description(p) }];
  });
  return object(Object.fromEntries(properties), top.filter(p => p.required === true).map(p => p.name));
}

function requestBody({ parameters, request }: Example, path: string) {
  const params = parameters.filter(p => p.location === "Cuerpo");
  if (!params.length) return undefined;
  const content: Record<string, { schema: Schema; example?: unknown }> = {};
  const encoding = request.headers["Content-Type"];
  if (encoding !== "multipart/form-data") {
    content[encoding] = { schema: bodySchema(params.filter(p => p.type !== "archivo"), path), example: request.body };
  }
  if (params.some(p => p.type === "archivo")) {
    content["multipart/form-data"] = { schema: bodySchema(params, path) };
  }
  return { required: request.method === "PATCH" || params.some(p => p.required === true), content };
}

// A projected response illustrates visible fields without requiring them on every request.
function projection(value: unknown): Schema {
  if (value == null) return {};
  if (Array.isArray(value)) return array(projection(value[0]));
  if (typeof value !== "object") return { type: typeof value };
  return object(Object.fromEntries(Object.entries(value).map(([key, item]) => [key, projection(item)])));
}

function responses({ format, response: { status, body } }: Example) {
  const result: { description: string; content?: Record<string, unknown> } = { description: format };
  if (format === "JSON") result.content = { "application/json": { schema: projection(body), example: body } };
  if (format.startsWith("Evento SSE")) result.content = { "text/event-stream": {
    schema: string, example: "event: PB_CONNECT\ndata: " + JSON.stringify(body) + "\n\n",
  } };
  if (format.startsWith("Archivo")) {
    result.content = { [format === "Archivo ZIP" ? "application/zip" : "application/octet-stream"]: { schema: binary } };
  }
  return { [status]: result };
}

function security(params: Parameter[]) {
  const auth = params.find(p => p.location === "Encabezado" && p.name === "Authorization");
  if (auth === root) return [{ Superusuario: [] }];
  if (auth) return auth.required ? [{ Sesion: [] }] : [{}, { Sesion: [] }];
  if (params.some(p => p.location === "Encabezado" && p.name === "Cookie")) return [{ CuentaDatastack: [] }];
  return [];
}

function operation(row: { verb: string; description: string; access?: string }, path: string, tag: string, example: Example) {
  const url = new URL(example.request.url);
  const parts = url.pathname.split("/");
  const segments = path.split("/");
  const parameters = example.parameters.filter(p => p.location === "Ruta" || p.location === "Consulta").map(p => {
    const name = p.name.replace("colección", "coleccion");
    const route = p.location === "Ruta";
    const raw = route ? parts[segments.indexOf("{" + name + "}")] : url.searchParams.get(name);
    const schema = schemaFor(name, p.type, path);
    const value = raw == null ? undefined : schema.type === "integer" ? Number(raw)
      : schema.type === "boolean" ? ["1", "true"].includes(raw) : raw;
    return { name, in: route ? "path" : "query", description: description(p),
      required: p.required === true, schema, example: value };
  });
  return {
    operationId: row.verb.toLowerCase() + path.replace(/^\/api/, "").replace(/[{}]/g, "").replace(/[/-]/g, "_"),
    tags: [tag], summary: row.description,
    description: [row.access && "Acceso · " + row.access, example.note].filter(Boolean).join("\n\n") || undefined,
    ...(url.origin === appHost ? { servers: [{ url: appHost }] } : {}),
    security: security(example.parameters), parameters: path === "/api/import"
      ? [...parameters, { name: "X-Confirm-Import", in: "header", required: true,
          schema: { type: "string", enum: ["students"] }, example: "students" }] : parameters,
    requestBody: requestBody(example, path), responses: responses(example),
  };
}

export function openApiDocument(markdown: string, scope: Scope) {
  const paths: Record<string, Record<string, ReturnType<typeof operation>>> = {};
  for (const group of parse(markdown).groups) {
    for (const { heading, rows } of group.tables) {
      const tag = (heading || group.title).replace(/\[(.*?)\]\(.*?\)/g, "$1").replaceAll("`", "");
      for (const row of rows) {
        const example = exampleFor(row);
        if (scope === "pocketbase" && new URL(example.request.url).origin !== host) continue;
        const path = row.path.replace("{colección}", "{coleccion}");
        paths[path] ??= {};
        paths[path][row.verb.toLowerCase()] = operation(row, path, tag, example);
      }
    }
  }
  const token = { type: "apiKey", in: "header", name: "Authorization" };
  return {
    openapi: "3.0.3",
    info: {
      title: scope === "all" ? "Epixum Datastack" : "Epixum Datastack · PocketBase",
      version: "1.0.0",
      description: "Ejemplos ficticios. Cada operación conserva sus permisos." + (scope === "all"
        ? " Las dos operaciones de Next.js usan su propio servidor y tienen efectos sobre datos o correos aunque sean GET." : ""),
    },
    servers: [{ url: host }],
    components: { securitySchemes: {
      Sesion: { ...token, description: "Token de sesión de PocketBase." },
      Superusuario: { ...token, description: root.description },
      ...(scope === "all" ? { CuentaDatastack: { type: "apiKey", in: "cookie", name: "pb_auth" } } : {}),
    } },
    paths,
  };
}

export async function openApiResponse(scope: Scope) {
  const markdown = await readFile(join(process.cwd(), "app/docs/catalog.md"), "utf8");
  return Response.json(openApiDocument(markdown, scope), { headers: { "Access-Control-Allow-Origin": "*" } });
}

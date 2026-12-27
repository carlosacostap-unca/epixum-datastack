import { createHash } from "node:crypto";
import PocketBase, { ClientResponseError, type RecordModel } from "pocketbase";
import { visibleCourse, visibleDelivery } from "../policy";

const base = "https://datastack.epixum.com/api/nexo/";
const id = /^[a-z0-9]{15}$/;
const security = [{ SesionDatastack: [], TitularNexo: [] }];
const responses = {
  200: { description: "Total y lista de registros visibles para la cuenta." },
  401: { description: "Sesión inválida o vencida." },
  403: { description: "Identidad no autorizada o curso fuera del alcance." },
};
const contract = {
  openapi: "3.0.3",
  info: { title: "Datastack · Mi actividad", version: "1.0.0" },
  servers: [{ url: base }],
  components: { securitySchemes: {
    SesionDatastack: { type: "http", scheme: "bearer" },
    TitularNexo: { type: "apiKey", in: "header", name: "X-Nexo-Titular" },
  } },
  paths: {
    "/cursos": { get: {
      operationId: "mis_cursos", summary: "Mis cursos · identificador, título y estado",
      tags: ["Datastack"], security, responses,
    } },
    "/entregas": { get: {
      operationId: "mis_entregas", summary: "Entregas visibles de un curso · total y estado",
      tags: ["Datastack"], security, responses,
      parameters: [{ name: "curso", in: "query", required: true,
        description: "Identificador obtenido de mis_cursos.",
        schema: { type: "string", minLength: 15, maxLength: 15 } }],
    } },
  },
};

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}
const deny = (status: number) => json({ error: "Consulta no disponible." }, status);

async function courses(pb: PocketBase, user: RecordModel, course: string | null) {
  const relation = user.role === "docente" ? "teachers" : "students";
  const scope = user.role === "admin" ? "" : pb.filter(relation + " ~ {:user}", { user: user.id });
  const filter = [scope, course && pb.filter("id = {:id}", { id: course })].filter(Boolean).join(" && ");
  const fields = new Set(course ? ["id", "students", "assignments"] : ["id", "title", "status"]);
  if (scope) fields.add(relation);
  const rows = await pb.collection("courses").getFullList({ filter, sort: "id", fields: [...fields].join(",") });
  return rows.filter(row => (!course || row.id === course) && visibleCourse({ id: user.id, role: user.role }, row));
}

async function deliveries(pb: PocketBase, user: RecordModel, course: RecordModel) {
  const student = user.role === "estudiante";
  // A delivery has no course ID. Require every course referencing its assignment
  // to be this course, and check membership again before projecting results.
  const filter = pb.filter("assignment.courses_via_assignments.id = {:course}" +
    (student ? " && student = {:student}" : ""), { course: course.id, student: user.id });
  const rows = await pb.collection("deliveries").getFullList({
    filter, sort: "id", fields: "id,assignment,student,status",
  });
  return rows.filter(row => visibleDelivery({ id: user.id, role: user.role }, course,
    { assignment: row.assignment, student: row.student }))
    .map(({ id, assignment, status }) => ({ id, assignment, status }));
}

export async function GET(request: Request, context: { params: Promise<{ recurso: string }> }) {
  const { recurso } = await context.params;
  if (recurso === "openapi.json") return json(contract);
  if (recurso !== "cursos" && recurso !== "entregas") return deny(404);
  const query = new URL(request.url).searchParams;
  const course = query.get("curso");
  if (recurso === "cursos" ? query.size !== 0 : query.size !== 1 || !course || !id.test(course)) {
    return deny(400);
  }
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  const owner = request.headers.get("X-Nexo-Titular");
  if (!token || !owner) return deny(401);
  // Explicit opt-in. The local exercise must never inherit the public app's database.
  const url = URL.parse(process.env.NEXO_POCKETBASE_URL ?? "");
  if (!url || url.username || url.password || url.href !== url.origin + "/" ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1"))) {
    return deny(503);
  }
  // Never use a shared client, a cookie from the web app or a superuser.
  const pb = new PocketBase(url.origin);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)]);
  pb.beforeSend = (url, options) => ({
    url, options: { ...options, cache: "no-store", redirect: "error", signal },
  });
  pb.authStore.save(token);
  try {
    const { record: user } = await pb.collection("users").authRefresh();
    if (user.collectionName !== "users" || !user.verified || !user.email ||
        !["admin", "docente", "estudiante"].includes(user.role) ||
        createHash("sha256").update(user.email.trim().toLowerCase()).digest("hex") !== owner) {
      return deny(403);
    }
    const visible = await courses(pb, user, course);
    if (course && visible.length !== 1) return deny(403);
    const items = course ? await deliveries(pb, user, visible[0])
      : visible.map(({ id, title, status }) => ({ id, title, status }));
    return json({ total: items.length, items });
  } catch (error) {
    if (error instanceof ClientResponseError && [401, 403].includes(error.status)) return deny(error.status);
    return deny(502);
  }
}

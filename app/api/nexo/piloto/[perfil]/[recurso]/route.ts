import { visibleCourse, visibleDelivery } from "../../../policy";

// Isolated demonstration. No PocketBase credentials, cookies or production records.
const profiles = [
  { id: "admin", role: "admin", label: "Administrador" },
  { id: "docente", role: "docente", label: "Docente Excel" },
  { id: "ana", role: "estudiante", label: "Ana Excel" },
  { id: "pablo", role: "estudiante", label: "Pablo Power BI" },
];
const courses = [
  { id: "excel", title: "Excel", teachers: ["docente"], students: ["ana", "otra"], assignments: ["planilla"] },
  { id: "powerbi", title: "Power BI", teachers: [], students: ["pablo"], assignments: ["informe"] },
];
const deliveries = [
  { id: "E1", assignment: "planilla", student: "ana", status: "published" },
  { id: "E2", assignment: "planilla", student: "otra", status: "pending" },
  { id: "P1", assignment: "informe", student: "pablo", status: "pending" },
];

function contract(profile: typeof profiles[number]) {
  const responses = { 200: { description: "Datos ficticios del perfil, total e items." },
    403: { description: "Curso fuera del alcance del perfil." } };
  return {
    openapi: "3.0.3",
    info: { title: "Piloto · " + profile.label, version: "1.0.0" },
    servers: [{ url: "https://datastack.epixum.com/api/nexo/piloto/" + profile.id + "/" }],
    paths: {
      "/cursos": { get: {
        operationId: "mis_cursos", summary: "Cursos ficticios visibles para " + profile.label,
        tags: ["Piloto"], security: [], responses,
      } },
      "/entregas": { get: {
        operationId: "mis_entregas", summary: "Entregas ficticias visibles para " + profile.label,
        tags: ["Piloto"], security: [], responses,
        parameters: [{ name: "curso", in: "query", required: false,
          description: "Omitir para obtener el total visible de todos los cursos.",
          schema: { type: "string", enum: ["excel", "powerbi"] } }],
      } },
    },
  };
}

export async function GET(request: Request, context: { params: Promise<{ perfil: string; recurso: string }> }) {
  const { perfil, recurso } = await context.params;
  const profile = profiles.find(p => p.id === perfil);
  const reject = (status: number) => Response.json({ error: "Consulta de prueba no disponible." }, { status });
  if (!profile || !["openapi.json", "cursos", "entregas"].includes(recurso)) return reject(404);
  const query = new URL(request.url).searchParams;
  const course = query.get("curso");
  if (query.size && (recurso !== "entregas" || query.size !== 1 || !course)) return reject(400);
  if (recurso === "openapi.json") return Response.json(contract(profile));
  const visible = courses.filter(c => (!course || c.id === course) && visibleCourse(profile, c));
  if (course && !visible.length) return reject(403);
  const items = recurso === "cursos" ? visible.map(({id, title}) => ({id, title}))
    : visible.flatMap(c => deliveries.filter(d => visibleDelivery(profile, c, d))
      .map(({ id, status }) => ({ id, status, curso: c.id })));
  return Response.json({ piloto: true, perfil: profile.label, total: items.length, items },
    { headers: { "Cache-Control": "private, no-store" } });
}

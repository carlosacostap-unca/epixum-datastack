// Esquema de escritura de PocketBase. Los valores son ficticios y no provienen de registros.
export type Field = {
  name: string;
  type: string;
  required: boolean;
  description: string;
  value: string | string[] | number | boolean | null;
};

type FieldSpec = [name: string, type: string, required: boolean, description: string, value: Field["value"]];

const schema: Record<string, FieldSpec[]> = {
  _authOrigins: [
    ["collectionRef", "texto", true, "Colección de autenticación de origen.", "_pb_users_auth_"],
    ["recordRef", "texto", true, "ID de la cuenta de origen.", "usuario00000001"],
    ["fingerprint", "texto", true, "Identificador del dispositivo.", "navegador-demo"],
  ],
  _externalAuths: [
    ["collectionRef", "texto", true, "Colección de autenticación de origen.", "_pb_users_auth_"],
    ["recordRef", "texto", true, "ID de la cuenta de origen.", "usuario00000001"],
    ["provider", "texto", true, "Proveedor de identidad.", "google"],
    ["providerId", "texto", true, "Identificador de la cuenta externa.", "cuenta-demo"],
  ],
  _mfas: [
    ["collectionRef", "texto", true, "Colección de autenticación de origen.", "_pb_users_auth_"],
    ["recordRef", "texto", true, "ID de la cuenta de origen.", "usuario00000001"],
    ["method", "texto", true, "Método de autenticación.", "password"],
  ],
  _otps: [
    ["collectionRef", "texto", true, "Colección de autenticación de origen.", "_pb_users_auth_"],
    ["recordRef", "texto", true, "ID de la cuenta de origen.", "usuario00000001"],
    ["password", "texto", true, "Código temporal de un solo uso. Solo escritura.", "<CÓDIGO_TEMPORAL>"],
    ["sentTo", "texto", false, "Destino del código. Oculto en la respuesta.", "luna@example.com"],
  ],
  _superusers: [
    ["password", "texto", true, "Solo escritura. Al menos 8 caracteres.", "<CONTRASEÑA_DE_EJEMPLO>"],
    ["email", "correo", true, "Correo de la cuenta.", "admin@example.com"],
    ["emailVisibility", "booleano", false, "Permite mostrar el correo a otros usuarios.", false],
    ["verified", "booleano", false, "Estado de verificación. Requiere permisos de gestión.", false],
  ],
  account_requests: [
    ["lastName", "texto", true, "Apellido.", "Ríos"],
    ["firstName", "texto", true, "Nombre de pila.", "Luna"],
    ["dni", "texto", true, "Documento como texto, sin separadores.", "00000000"],
    ["googleEmail", "correo", true, "Correo de Google que se quiere vincular.", "luna@example.com"],
    ["status", "texto", false, "Admite pendiente, resuelto.", "pendiente"],
  ],
  assignments: [
    ["title", "texto", true, "Título.", "Informe de ventas"],
    ["description", "HTML", false, "Descripción.", "Informe mensual"],
    ["dueDate", "fecha UTC", false, "Fecha límite.", "2027-04-30 18:00:00.000Z"],
    ["systemPrompt", "texto", false, "Instrucciones para la evaluación.", "Revisá las medidas del informe."],
  ],
  classes: [
    ["title", "texto", true, "Título.", "Modelo de datos"],
    ["description", "texto", false, "Descripción.", "Informe mensual"],
    ["date", "fecha UTC", false, "Fecha de la clase.", "2027-04-08 15:00:00.000Z"],
  ],
  courses: [
    ["title", "texto", true, "Título.", "Power BI inicial"],
    ["description", "HTML", false, "Descripción.", "Informe mensual"],
    ["startDate", "fecha UTC", false, "Inicio del curso.", "2027-04-01 00:00:00.000Z"],
    ["endDate", "fecha UTC", false, "Fin del curso.", "2027-05-31 23:59:00.000Z"],
    ["status", "texto", false, "Admite borrador, en curso, finalizado.", "en curso"],
    ["students", "ID[]", false, "Hasta 999 IDs de users.", ["usuario00000001"]],
    ["teachers", "ID[]", false, "Hasta 999 IDs de users.", ["docente00000001"]],
    ["classes", "ID[]", false, "Hasta 999 IDs de classes.", ["clase0000000001"]],
    ["assignments", "ID[]", false, "Hasta 999 IDs de assignments.", ["tarea0000000001"]],
    ["inquiries", "ID[]", false, "Hasta 999 IDs de inquiries.", ["consulta0000001"]],
  ],
  deliveries: [
    ["assignment", "ID", true, "ID de assignments.", "tarea0000000001"],
    ["student", "ID", true, "ID de users.", "usuario00000001"],
    ["repositoryUrl", "URL", false, "Dirección del repositorio.", "https://example.com/proyectos/ventas"],
    ["grade", "número", false, "Calificación. Mínimo 0. Máximo 10.", 9],
    ["feedback", "texto", false, "Comentarios de la evaluación.", "Buena selección de métricas."],
    ["verdict", "texto", false, "Admite Aprobado, Desaprobado, Corregir y reenviar.", "Aprobado"],
    ["status", "texto", false, "Admite pending, draft, published.", "published"],
    ["file", "archivo", false, "Archivo adjunto. Usá multipart/form-data.", null],
  ],
  delivery_attempts: [
    ["delivery", "ID", true, "ID de deliveries.", "entrega00000001"],
    ["assignment", "ID", true, "ID de assignments.", "tarea0000000001"],
    ["student", "ID", true, "ID de users.", "usuario00000001"],
    ["version", "entero", true, "Número de intento. Mínimo 1. Máximo 999999.", 1],
    ["repositoryUrl", "URL", false, "Dirección del repositorio.", "https://example.com/proyectos/ventas"],
    ["file", "archivo", false, "Archivo adjunto. Usá multipart/form-data.", null],
    ["submittedAt", "fecha UTC", true, "Fecha de entrega.", "2027-04-15 17:30:00.000Z"],
    ["grade", "número", false, "Calificación. Mínimo 0. Máximo 10.", 9],
    ["feedback", "texto", false, "Comentarios de la evaluación.", "Buena selección de métricas."],
    ["verdict", "texto", false, "Admite Aprobado, Desaprobado, Corregir y reenviar.", "Aprobado"],
    ["status", "texto", false, "Admite pending, draft, published.", "published"],
    ["evaluatedAt", "fecha UTC", false, "Fecha de evaluación.", "2027-04-16 09:00:00.000Z"],
  ],
  enrollment_requests: [
    ["firstName", "texto", true, "Nombre de pila.", "Luna"],
    ["lastName", "texto", true, "Apellido.", "Ríos"],
    ["dni", "texto", true, "Documento como texto, sin separadores.", "00000000"],
    ["birthDate", "fecha UTC", true, "Fecha de nacimiento.", "2000-01-01 12:00:00.000Z"],
    ["email", "correo", true, "Correo de la cuenta.", "luna@example.com"],
    ["phone", "texto", true, "Teléfono de contacto.", "+540000000000"],
    ["courses", "ID[]", false, "Hasta 999 IDs de courses.", ["curso0000000001"]],
    ["status", "texto", true, "Admite pending, approved, rejected.", "pending"],
  ],
  inquiries: [
    ["title", "texto", true, "Título.", "Datos de práctica"],
    ["description", "texto", true, "Descripción.", "¿Qué archivo usamos?"],
    ["status", "texto", false, "Admite Pendiente, Resuelta.", "Pendiente"],
    ["author", "ID", true, "ID de users.", "usuario00000001"],
    ["class", "ID", false, "ID de classes.", "clase0000000001"],
    ["assignment", "ID", false, "ID de assignments.", "tarea0000000001"],
    ["course", "ID", false, "ID de courses.", "curso0000000001"],
  ],
  inquiry_responses: [
    ["inquiry", "ID", true, "ID de inquiries.", "consulta0000001"],
    ["author", "ID", true, "ID de users.", "usuario00000001"],
    ["content", "texto", true, "Texto de la respuesta.", "Usá el archivo de la primera clase."],
  ],
  links: [
    ["title", "texto", true, "Título.", "Datos de ventas"],
    ["url", "URL", false, "Dirección del recurso.", "https://example.com/material"],
    ["class", "ID", false, "ID de classes.", "clase0000000001"],
    ["assignment", "ID", false, "ID de assignments.", "tarea0000000001"],
    ["file", "archivo", false, "Archivo adjunto. Usá multipart/form-data.", null],
    ["type", "texto", false, "Admite link, file.", "link"],
  ],
  messages: [
    ["text", "texto", true, "Mensaje.", "Ya está listo el tablero."],
    ["sender", "ID", true, "ID de users.", "usuario00000001"],
    ["team", "ID", true, "ID de teams.", "equipo000000001"],
  ],
  power_bi_level3_responses: [
    ["student", "ID", true, "ID de users.", "usuario00000001"],
    ["answer", "texto", true, "Admite yes, no.", "yes"],
  ],
  teams: [
    ["name", "texto", true, "Nombre para mostrar.", "Equipo Norte"],
    ["members", "ID[]", false, "Hasta 999 IDs de users.", ["usuario00000001"]],
  ],
  users: [
    ["password", "texto", true, "Solo escritura. Al menos 8 caracteres.", "<CONTRASEÑA_DE_EJEMPLO>"],
    ["email", "correo", true, "Correo de la cuenta.", "luna@example.com"],
    ["emailVisibility", "booleano", false, "Permite mostrar el correo a otros usuarios.", false],
    ["verified", "booleano", false, "Estado de verificación. Requiere permisos de gestión.", false],
    ["name", "texto", false, "Nombre para mostrar. Máximo 255.", "Luna Ríos"],
    ["avatar", "archivo", false, "Imagen JPEG, PNG, SVG, GIF o WebP. Usá multipart/form-data.", null],
    ["role", "texto", true, "Admite admin, docente, estudiante.", "estudiante"],
    ["firstName", "texto", true, "Nombre de pila.", "Luna"],
    ["lastName", "texto", true, "Apellido.", "Ríos"],
    ["dni", "texto", false, "Documento como texto, sin separadores.", "00000000"],
    ["birthDate", "fecha UTC", false, "Fecha de nacimiento.", "2000-01-01 12:00:00.000Z"],
    ["phone", "texto", false, "Teléfono de contacto.", "+540000000000"],
  ],
};

export function fieldsOf(collection: string): Field[] {
  return schema[collection].map(([name, type, required, description, value]) =>
    ({ name, type, required, description, value }));
}

import { fieldsOf } from "./fields";
import {
  empty, exampleId, expand, fields, input, pageOf, pageQuery, pagination, root,
  session, skipTotal, type Parameter, type Spec,
} from "./parameters";

const confirmation = input("passwordConfirm", "Repetí la contraseña.");
const password = "<CONTRASEÑA_DE_EJEMPLO>";
const confirmationToken = input("token", "Token del correo de confirmación.");
const emailToken = "<TOKEN_DEL_CORREO>";

// Use projections to keep examples short and never include credentials in records.
const edits: Record<string, string> = {
  users: "name", _superusers: "emailVisibility", account_requests: "status",
  enrollment_requests: "status", deliveries: "repositoryUrl", delivery_attempts: "grade",
  inquiries: "status", power_bi_level3_responses: "answer", _externalAuths: "providerId",
  _authOrigins: "fingerprint", _mfas: "method", _otps: "sentTo",
};

export function recordSpec(verb: string, collection: string, list: boolean, access: string): Spec {
  const auth = collection === "users" && verb === "POST"
    ? [{ ...session, required: false, description: "Sesión de admin verificado para crear roles distintos de estudiante." }]
    : access === "Público" ? [] : [access === "Solo superusuario" ? root : session];
  if (verb === "DELETE") return { parameters: auth, ...empty };

  const schema = fieldsOf(collection);
  const isAuth = collection === "users" || collection === "_superusers";
  const create = verb === "POST";
  const write = create || verb === "PATCH";
  const parameters: Parameter[] = [...auth, ...(list ? [...pagination, skipTotal] : [fields]), expand];
  const data = Object.fromEntries(schema.map(f => [f.name, f.value]));
  const edit = edits[collection] ?? schema[0].name;
  const visible = schema.filter(f => !["password", "sentTo"].includes(f.name) && f.value != null);
  const selected = visible.filter((f, i) => i < 4 || f.name === edit || f.name === "title");
  const record = { id: exampleId, ...Object.fromEntries(selected.map(f => [f.name, f.value])) };
  const spec: Spec = {
    parameters,
    query: { ...(list ? pageQuery : {}), fields: Object.keys(record).join(",") },
    response: list ? pageOf(record) : record,
  };

  if (!write) return spec;
  if (create) parameters.push(input("id", "15 letras minúsculas o dígitos. Se genera si se omite.", "texto", false));
  for (const f of schema) {
    let description = f.description;
    if (!create && isAuth && f.name === "password") description += " Enviá también passwordConfirm.";
    if (!create && collection === "users" && f.name === "role") description += " Solo el administrador puede cambiarlo.";
    parameters.push(input(f.name, description, f.type, create && f.required));
  }
  if (isAuth) {
    parameters.push({ ...confirmation, required: create || "Condicional" });
    if (!create) parameters.push(input("oldPassword", "Contraseña actual al cambiarla, salvo permisos de gestión.", "texto", "Condicional"));
  }

  if (create) {
    const submitted = schema.filter(f => f.required ||
      ["title", "description", "name", "url", "repositoryUrl", "startDate", "endDate", "date", "dueDate", "course", "courses", "members"].includes(f.name));
    spec.body = Object.fromEntries(submitted.map(f => [f.name, f.value]));
    if (isAuth) spec.body.passwordConfirm = password;
    // A newly created record can't contain values omitted from the request.
    const projection = { id: exampleId, ...Object.fromEntries(submitted
      .filter(f => !["password", "sentTo"].includes(f.name)).map(f => [f.name, f.value])) };
    spec.response = projection;
    spec.query = { fields: Object.keys(projection).join(",") };
  } else {
    spec.body = { [edit]: data[edit] };
    spec.note = "Actualización parcial. Enviá solo los campos que cambian. Las restricciones de la colección siguen vigentes.";
  }
  if (collection.startsWith("_")) spec.note = "Colección interna de PocketBase. Ejemplo ilustrativo de mantenimiento, sujeto a restricciones del sistema.";
  return spec;
}

export function authSpec(collection: string, action: string): Spec {
  const system = collection === "_superusers";
  const email = system ? "admin@example.com" : "luna@example.com";
  const emailParam = input("email", "Correo de la cuenta.", "correo");
  const credentials = input("password", "Contraseña de la cuenta.");
  const login: Spec = {
    parameters: [fields, expand],
    query: { fields: "token,record.id,record.email" },
    response: { token: "<TOKEN_DE_SESIÓN>", record: { id: exampleId, email } },
  };
  const disabled = "Método desactivado en esta colección. El ejemplo muestra el contrato si se habilita.";
  switch (action) {
    case "auth-methods":
      return {
        parameters: [fields],
        response: {
          password: { enabled: true, identityFields: ["email"] },
          oauth2: { enabled: !system, providers: system ? [] : [{ name: "google", displayName: "Google", state: "<ESTADO>", authURL: "<URL_DEL_PROVEEDOR>", codeVerifier: "<VERIFICADOR>" }] },
          otp: { enabled: false }, mfa: { enabled: false },
        },
        note: "Respuesta abreviada. Los valores de OAuth se generan para cada inicio de sesión.",
      };
    case "auth-with-password":
      return { ...login, parameters: [...login.parameters,
        input("identity", "Correo de la cuenta.", "correo"), credentials,
        input("identityField", "Campo que identifica la cuenta. En Datastack se usa email.", "texto", false)],
        body: { identity: email, password } };
    case "auth-refresh":
      return { ...login, parameters: [system ? root : session, ...login.parameters] };
    case "auth-with-oauth2":
      return { ...login, parameters: [...login.parameters,
        input("provider", "Nombre del proveedor habilitado."), input("code", "Código de autorización recibido."),
        input("codeVerifier", "Verificador de la solicitud inicial."), input("redirectUrl", "URL de retorno registrada.", "URL"),
        input("createData", "Campos para crear la cuenta en el primer ingreso.", "objeto", false)],
        body: { provider: "google", code: "<CÓDIGO>", codeVerifier: "<VERIFICADOR>", redirectUrl: "https://example.com/retorno" },
        note: system ? disabled : "El proveedor debe aceptar la misma URL de retorno que se usó al iniciar el flujo." };
    case "request-otp":
      return { parameters: [emailParam], body: { email }, response: { otpId: "<ID_OTP>" }, note: disabled };
    case "auth-with-otp":
      return { ...login, parameters: [...login.parameters, input("otpId", "ID devuelto por request-otp."), input("password", "Código temporal.")],
        body: { otpId: "<ID_OTP>", password: "<CÓDIGO_TEMPORAL>" }, note: disabled };
    case "request-verification":
    case "request-password-reset":
      return { parameters: [emailParam], body: { email }, ...empty };
    case "confirm-verification":
      return { parameters: [confirmationToken], body: { token: emailToken }, ...empty };
    case "confirm-password-reset":
      return { parameters: [confirmationToken, input("password", "Contraseña nueva de al menos 8 caracteres."), confirmation],
        body: { token: emailToken, password, passwordConfirm: password }, ...empty };
    case "request-email-change":
      return { parameters: [system ? root : session, input("newEmail", "Dirección nueva que recibirá la confirmación.", "correo")],
        body: { newEmail: "nueva@example.com" }, ...empty };
    case "confirm-email-change":
      return { parameters: [confirmationToken, credentials], body: { token: emailToken, password }, ...empty };
    case "impersonate/{id}":
      return { ...login, parameters: [root, ...login.parameters, input("duration", "Vigencia en segundos. El valor 0 usa la duración predeterminada.", "entero", false)],
        body: { duration: 300 }, note: "Solo para superusuarios. El token de esta operación no se puede renovar." };
    default: throw new Error("Acción de autenticación sin documentar: " + action);
  }
}

export type Parameter = {
  name: string;
  location: "Ruta" | "Consulta" | "Encabezado" | "Cuerpo";
  type: string;
  required: boolean | "Condicional";
  description: string;
};

export type Spec = {
  parameters: Parameter[];
  query?: Record<string, string>;
  body?: Record<string, unknown>;
  encoding?: string;
  note?: string;
  response: unknown;
  status?: number;
  format?: string;
};

export function input(name: string, description: string, type = "texto",
  required: Parameter["required"] = true): Parameter {
  return { name, description, type, required, location: "Cuerpo" };
}

export function query(name: string, description: string, type = "texto",
  required: Parameter["required"] = false): Parameter {
  return { name, description, type, required, location: "Consulta" };
}

export function header(name: string, description: string, required = true): Parameter {
  return { name, description, type: "texto", required, location: "Encabezado" };
}

export const session = header("Authorization", "Token de la cuenta autenticada.");
export const root = header("Authorization", "Token de superusuario de PocketBase.");
export const fields = query("fields", "Campos de respuesta separados por comas. Por defecto se devuelven todos los visibles.");
export const expand = query("expand", "Relaciones separadas por comas, hasta seis niveles. Se respetan los permisos de lectura.");
export const filter = query("filter", "Expresión para filtrar resultados, por ejemplo id = 'registro0000001'.");
export const pagination = [
  query("page", "Página solicitada. Empieza en 1.", "entero"),
  query("perPage", "Tamaño de página. Por defecto, 30.", "entero"),
  query("sort", "Campos separados por comas. Usá - antes del nombre para ordenar de mayor a menor."),
  filter, fields,
];
export const skipTotal = query("skipTotal", "Si es true, totalItems y totalPages valen -1.", "booleano");
export const pageQuery = { page: "1", perPage: "10" };
export const pageOf = (item: unknown) => ({ page: 1, perPage: 10, totalItems: 1, totalPages: 1, items: [item] });
export const exampleId = "registro0000001";
export const empty = { status: 204, response: null };

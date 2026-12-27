// Preparación explícita para bases de prueba. No usa .env ni una cuenta productiva.
const admin = '(@request.auth.verified = true && @request.auth.role = "admin")';
export const createStudentRule = '@request.body.role = "estudiante" || ' + admin;
export const updateUserRule = '(id = @request.auth.id && @request.body.role:isset = false) || ' + admin;

export function linkSchema(usersId) {
  const own = '@request.auth.id != "" && titular = @request.auth.id';
  return {
    name: "nexo_vinculos", type: "base",
    fields: [
      { name: "titular", type: "relation", collectionId: usersId, required: true, maxSelect: 1, cascadeDelete: true },
      { name: "canje", type: "text", max: 64, pattern: "^[0-9a-f]{64}$" },
      { name: "vence", type: "number", required: true, onlyInt: true },
      { name: "created", type: "autodate", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_nexo_titular ON nexo_vinculos (titular)"],
    listRule: own, viewRule: own, deleteRule: own,
    createRule: '@request.auth.verified = true && @request.body.titular = @request.auth.id && @request.body.canje:isset = false',
    updateRule: own + ' && canje = "" && @request.body.canje != "" && @request.body.titular:isset = false && @request.body.vence:isset = false',
  };
}

export async function installLocalLinks(root) {
  const url = new URL(root.baseURL);
  if (url.hostname !== "127.0.0.1") throw Error("Solo para PocketBase local.");
  const users = await root.collections.getOne("users");
  await root.collections.update(users.id, {
    createRule: createStudentRule,
    updateRule: updateUserRule,
  });
  return root.collections.create(linkSchema(users.id));
}

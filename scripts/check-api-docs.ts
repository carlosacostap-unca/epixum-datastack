// Run with tsx scripts/check-api-docs.ts or compile separately with tsc (CommonJS).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { exampleFor } from "../app/docs/examples";
import { openApiDocument } from "../app/docs/openapi";

const markdown = readFileSync("app/docs/catalog.md", "utf8");
const rows = markdown.split(/\r?\n/).filter(line => line.startsWith("| `"));
const operations = new Set<string>();
for (const line of rows) {
  const [verb, path, , access] = line.split("|").slice(1, -1).map(s => s.trim().replaceAll("`", ""));
  const key = verb + " " + path;
  assert(!operations.has(key), key);
  operations.add(key);
  const { request, response, parameters } = exampleFor({ verb, path, access });
  assert.deepEqual(JSON.parse(JSON.stringify(request)), request, key);
  assert.deepEqual(JSON.parse(JSON.stringify(response)), response, key);
  assert(request.method === verb && response.status >= 200 && response.status < 400, key);
  const url = new URL(request.url);
  assert.equal(url.hostname, ["/api/import", "/api/resend-emails"].includes(path)
    ? "datastack.epixum.com" : "pocketbase-datastack.epixum.com", key);
  assert(!/[{}]/.test(decodeURIComponent(url.pathname)), key);
  if (["GET", "HEAD", "DELETE"].includes(verb)) assert.equal(request.body, null, key);
  if (response.status === 204 || verb === "HEAD") assert.equal(response.body, null, key);

  const supplied = {
    Ruta: [...path.matchAll(/\{([^}]+)\}/g)].map(match => match[1]),
    Consulta: [...url.searchParams.keys()],
    Encabezado: Object.keys(request.headers),
    Cuerpo: Object.keys(request.body ?? {}),
  };
  for (const [location, names] of Object.entries(supplied)) {
    for (const name of names) {
      assert(parameters.some(p => p.name === name && p.location === location), key + " " + name);
    }
  }
  const unique = new Set<string>();
  for (const p of parameters) {
    const identifier = p.location + "/" + p.name;
    assert(!unique.has(identifier) && p.description && p.type, key + " " + identifier);
    unique.add(identifier);
    if (p.required === true && !p.name.includes("[]")) {
      assert(supplied[p.location].includes(p.name), key + " " + identifier);
    }
  }
  if (path.includes("/records")) {
    assert.equal("Authorization" in request.headers, access !== "Público", key);
    if (verb === "PATCH") assert(Object.keys(request.body ?? {}).length === 1, key);
    assert(!/"(?:password|passwordConfirm|tokenKey|sentTo)":/.test(JSON.stringify(response)), key);
  }
}
assert.equal(operations.size, 160);
console.log("OK · " + operations.size + " operaciones con parámetros y ejemplos JSON");

const complete = openApiDocument(markdown, "all");
const pocketbase = openApiDocument(markdown, "pocketbase");
const ids = new Set<string>();
for (const [path, methods] of Object.entries(complete.paths)) {
  const app = ["/api/import", "/api/resend-emails"].includes(path);
  assert.deepEqual(pocketbase.paths[path], app ? undefined : methods);
  for (const [verb, op] of Object.entries(methods)) {
    const key = verb.toUpperCase() + " " + path.replace("{coleccion}", "{colección}");
    assert(operations.has(key), key);
    assert(!ids.has(op.operationId), op.operationId);
    ids.add(op.operationId);
    assert.equal((op.servers ?? complete.servers)[0].url, app
      ? "https://datastack.epixum.com" : "https://pocketbase-datastack.epixum.com", key);
    assert.deepEqual(op.parameters.filter(p => p.in === "path" && p.required).map(p => p.name),
      [...path.matchAll(/\{(\w+)\}/g)].map(m => m[1]), key);
    for (const option of op.security) {
      for (const scheme of Object.keys(option)) assert(scheme in complete.components.securitySchemes, key);
    }
    if (verb === "head" || op.responses[204]) assert.equal(Object.values(op.responses)[0].content, undefined, key);
  }
}
assert.equal(ids.size, 160);
assert.equal(Object.values(pocketbase.paths).flatMap(Object.keys).length, 158);
assert.deepEqual(pocketbase.paths["/api/collections/courses/records"].get.security, []);
assert.deepEqual(pocketbase.paths["/api/settings"].patch.security, [{ Superusuario: [] }]);
assert.deepEqual(complete.paths["/api/resend-emails"].get.security, [{ CuentaDatastack: [] }]);
assert.deepEqual(complete.paths["/api/import"].get.security, [{ CuentaDatastack: [] }]);
assert(complete.paths["/api/import"].get.parameters.some(p => p.name === "X-Confirm-Import" && p.required));
assert.deepEqual(pocketbase.paths["/api/collections/users/records"].post.security, [{}, { Sesion: [] }]);
assert(pocketbase.paths["/api/backups/upload"].post.requestBody?.content["multipart/form-data"]);
assert(pocketbase.paths["/api/collections/users/records"].post.requestBody?.content["application/json"].example);
console.log("OK · OpenAPI completo (160) y PocketBase (158)");

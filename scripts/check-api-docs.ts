// Run with tsx scripts/check-api-docs.ts or compile separately with tsc (CommonJS).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { exampleFor } from "../app/docs/examples";

const rows = readFileSync("app/docs/catalog.md", "utf8").split(/\r?\n/).filter(line => line.startsWith("| `"));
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

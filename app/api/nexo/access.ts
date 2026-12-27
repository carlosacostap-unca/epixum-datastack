import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import PocketBase, { ClientResponseError, getTokenPayload } from "pocketbase";

export const links = "nexo_vinculos";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const hex = /^[0-9a-f]{64}$/;
const minutes = 60_000;
type Grant = {
  id: string; created: string; subject: string; emailHash: string; role: string;
  session: string; until: number; owner?: string; nonce?: string;
};

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export class Denied extends Error {
  constructor(readonly status: number) { super(); }
}
export function failure(e: unknown) {
  const status = e instanceof Denied ? e.status :
    e instanceof ClientResponseError && [401, 403, 404].includes(e.status) ? (e.status === 404 ? 403 : e.status) : 502;
  return json({ error: "Consulta no disponible." }, status);
}

function config() {
  const url = URL.parse(process.env.NEXO_POCKETBASE_URL ?? "");
  const key = process.env.NEXO_SEAL_KEY ?? "";
  const service = process.env.DATASTACK_EXCHANGE_KEY ?? "";
  if (!url || url.username || url.password || url.href !== url.origin + "/" ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && url.hostname === "127.0.0.1")) ||
      !hex.test(key) || !hex.test(service) || service === key) throw new Denied(503);
  return { url: url.origin, key: Buffer.from(key, "hex"), service };
}

export async function session(token: string, request: Request) {
  if (!token) throw new Denied(401);
  const pb = new PocketBase(config().url);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)]);
  pb.beforeSend = (url, options) => ({
    url, options: { ...options, cache: "no-store", redirect: "error", signal },
  });
  pb.authStore.save(token);
  const { record: user } = await pb.collection("users").authRefresh();
  if (user.collectionName !== "users" || !user.verified || !user.email ||
      !["admin", "docente", "estudiante"].includes(user.role)) throw new Denied(403);
  return { pb, user, emailHash: hash(user.email.trim().toLowerCase()) };
}

const audience = (purpose: string) => "datastack:" + config().url + ":" + purpose;
function seal(data: Grant, purpose: string, until: number) {
  return new EncryptJWT({ data }).setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(audience(purpose)).setExpirationTime(Math.floor(until / 1000))
    .encrypt(config().key);
}

async function open(value: string, purpose: string) {
  const { key } = config();
  if (!value || value.length > 4096) throw new Denied(401);
  try {
    const { payload } = await jwtDecrypt(value, key, {
      audience: audience(purpose), keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"], requiredClaims: ["exp", "data"],
    });
    return payload.data as Grant;
  } catch { throw new Denied(401); }
}

export async function issue(account: Awaited<ReturnType<typeof session>>) {
  const { pb, user, emailHash } = account;
  const token = pb.authStore.token;
  const until = Math.min(getTokenPayload(token).exp * 1000, Date.now() + 7 * 86400000);
  if (!Number.isSafeInteger(until) || until <= Date.now()) throw new Denied(401);
  const grants = pb.collection(links);
  if ((await grants.getList(1, 1)).items.length) throw new Denied(409);
  const { id, created } = await grants.create({ titular: user.id, vence: until });
  const expires = Math.min(until, Date.now() + 5 * minutes);
  const code = await seal({ id, created, subject: user.id, role: user.role,
    emailHash, session: token, until }, "code", expires);
  return { code, expires, until, id };
}

async function validate(data: Grant, request: Request) {
  const account = await session(data.session, request);
  const { user, emailHash, pb } = account;
  if (data.subject !== user.id || data.role !== user.role || data.emailHash !== emailHash)
    throw new Denied(403);
  const row = await pb.collection(links).getOne(data.id);
  if (row.titular !== user.id || row.created !== data.created || row.vence !== data.until ||
      row.vence <= Date.now() || row.canje !== (data.nonce ?? "")) throw new Denied(403);
  return account;
}

export async function exchange(request: Request) {
  const { service } = config();
  const proof = request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!proof || !timingSafeEqual(Buffer.from(service), Buffer.from(proof))) throw new Denied(401);
  const { code, actor, emailHash } = await request.json();
  if (typeof code !== "string" || typeof actor !== "string" || !/^[a-z0-9]{15}$/.test(actor) ||
      typeof emailHash !== "string" || !hex.test(emailHash)) throw new Denied(400);
  const data = await open(code, "code");
  if (data.emailHash !== emailHash) throw new Denied(403);
  const { pb } = await validate(data, request);
  const nonce = randomBytes(32).toString("hex");
  const owner = hash(actor + ":" + emailHash);
  // PocketBase only allows the transition from an empty redemption marker.
  await pb.collection(links).update(data.id, { canje: nonce });
  return { credential: await seal({ ...data, nonce, owner }, "read", data.until), until: data.until };
}

export async function personal(request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  const owner = request.headers.get("X-Nexo-Titular");
  if (!token || !owner) throw new Denied(401);
  const data = await open(token, "read");
  if (!data.nonce || data.owner !== owner) throw new Denied(403);
  return validate(data, request);
}

import type { NextRequest } from "next/server";
import { Denied, failure, issue, json, links, session } from "../access";

export async function POST(request: NextRequest) {
  try {
    if (!process.env.DATASTACK_ORIGIN || request.headers.get("origin") !== process.env.DATASTACK_ORIGIN ||
        request.headers.get("content-type") !== "application/json") throw new Denied(403);
    const account = await session(request.cookies.get("pb_auth")?.value ?? "", request);
    const body = await request.json();
    if (body.action === "authorize") return json(await issue(account));
    const collection = account.pb.collection(links);
    if (body.action === "status") {
      const row = (await collection.getList(1, 1)).items[0];
      return json(row ? { id: row.id, linked: Boolean(row.canje), until: row.vence } : {});
    }
    if (body.action !== "revoke" || typeof body.id !== "string" || !/^[a-z0-9]{15}$/.test(body.id))
      throw new Denied(400);
    await collection.delete(body.id);
    return json({});
  } catch (error) {
    return failure(error);
  }
}

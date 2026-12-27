import { openApiResponse } from "../docs/openapi";

export const dynamic = "force-static";

export function GET() {
  return openApiResponse("pocketbase");
}

import { exchange, failure, json } from "../access";

export async function POST(request: Request) {
  try {
    return json(await exchange(request));
  } catch (error) {
    return failure(error);
  }
}

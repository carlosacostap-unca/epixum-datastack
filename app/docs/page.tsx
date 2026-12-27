import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Reference from "./Reference";

export const metadata = {
  title: "API REST · Epixum Datastack",
  description: "Consultá las rutas, los métodos HTTP y los permisos de la API de Epixum Datastack.",
};

export default async function DocsPage() {
  const markdown = await readFile(join(process.cwd(), "app/docs/catalog.md"), "utf8");
  return <Reference markdown={markdown} />;
}

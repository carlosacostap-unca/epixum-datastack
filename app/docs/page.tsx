import { notFound, redirect } from "next/navigation";
import { API_DOCS_ID, createServerClient } from "@/lib/pocketbase-server";
import Reference from "./Reference";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "API REST · Epixum Datastack",
  robots: { index: false, follow: false },
};

export default async function DocsPage() {
  const pb = await createServerClient();
  const user = pb.authStore.record;
  if (!user || !pb.authStore.isValid) redirect("/?next=%2Fdocs");
  if (user.collectionName !== "users" || user.role !== "admin") notFound();

  // PocketBase also checks the document's allowlist with this user's session.
  const doc = await pb.collection("api_documentation")
    .getOne<{ markdown: string }>(API_DOCS_ID, {
      fields: "markdown",
      cache: "no-store",
    })
    .catch((error: { status?: number }) => {
      if (error.status === 401) redirect("/?next=%2Fdocs");
      if (error.status === 403 || error.status === 404) notFound();
      throw new Error("No se pudo cargar la referencia de la API.");
    });

  return <Reference markdown={doc.markdown} />;
}

"use client";

import { useEffect, useState } from "react";

type Link = { id?: string; code?: string; expires?: number; linked?: boolean; until?: number };

async function requestLink(action: string, id?: string): Promise<Link> {
  const r = await fetch("/api/nexo/vinculo", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, id }), cache: "no-store", redirect: "error",
  });
  if (!r.ok) throw Error();
  return r.json();
}

export default function NexoLink() {
  const [link, setLink] = useState<Link>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let current = true;
    requestLink("status").then(s => { if (current) setLink(s); })
      .catch(() => { if (current) setMessage("No se pudo consultar el vínculo. Verificá tu cuenta e intentá de nuevo."); });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    if (!link?.expires) return;
    const timer = setTimeout(() => setLink({ id: link.id, until: link.until }), Math.max(0, link.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [link]);
  async function run(action: string) {
    setBusy(true);
    setMessage("");
    try {
      const next = await requestLink(action, link?.id);
      setLink(previous => action === "status" && previous?.code && previous.id === next.id && !next.linked
        ? previous : next);
      if (action === "revoke") setMessage("Vínculo revocado. Nexo ya no puede realizar nuevas lecturas.");
    } catch {
      setMessage("No se pudo confirmar la operación. Actualizá el estado del vínculo.");
    } finally { setBusy(false); }
  }
  return (
    <section className="max-w-3xl mx-auto mt-6 bg-white dark:bg-zinc-900 rounded-lg shadow-md p-6 md:p-8 space-y-4">
      <h2 className="font-semibold text-xl">Nexo MCP</h2>
      <p>Autorizá la lectura de tus cursos y las entregas que podés ver. La conexión dura hasta siete días y sigue disponible cuando cerrás sesión.</p>
      {link?.linked ? <p>Cuenta vinculada hasta el {new Date(link.until!).toLocaleString("es-AR")}.</p>
        : link?.id && <p>Vínculo pendiente. Si perdiste el código o venció, revocá el vínculo y generá otro.</p>}
      {link?.code && <>
        <p>Copiá el código antes de las {new Date(link.expires!).toLocaleTimeString("es-AR")}. En <a className="underline" href="https://tesis.epixum.com/" target="_blank" rel="noreferrer">Nexo</a>, elegí Mis servidores → Vincular Datastack con tu mismo correo verificado. No compartas el código.</p>
        <button disabled={busy} className="underline" onClick={async () => {
          try { await navigator.clipboard.writeText(link.code!); setMessage("Código copiado."); }
          catch { setMessage("El navegador no permitió copiar. Habilitá el portapapeles para este sitio."); }
        }}>Copiar código de un solo uso</button>
      </>}
      <div className="flex gap-4 flex-wrap">
        {link && !link.id && <button className="rounded-lg bg-blue-700 text-white px-4 py-2" disabled={busy} onClick={() => run("authorize")}>Autorizar lectura en Nexo</button>}
        {link?.id && <button className="text-red-600 dark:text-red-400" disabled={busy} onClick={() => run("revoke")}>Revocar vínculo</button>}
        <button disabled={busy} className="underline" onClick={() => run("status")}>Actualizar estado</button>
      </div>
      <p role="status">{busy ? "Consultando…" : message}</p>
    </section>
  );
}

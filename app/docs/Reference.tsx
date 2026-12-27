"use client";

import { useId, useMemo, useState } from "react";
import Markdown from "react-markdown";
import { exampleFor, type Operation } from "./examples";
import styles from "./reference.module.css";

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Each Markdown table has one operation per line, grouped by ## and ### headings.
function parse(markdown: string) {
  const [intro, ...sections] = markdown.split(/^## /m);
  const groups = sections.map((section) => {
    const [title, ...lines] = section.split("\n");
    const slug = normalize(title).replace(/\s+/g, "-");
    const notes = lines.filter(line => !line.startsWith("|") && !line.startsWith("### ")).join("\n");
    const tables = lines.join("\n").split(/^### /m).map((part, index) => {
      const heading = index ? part.split("\n")[0] : "";
      const rows = part.split("\n").filter(line => line.startsWith("| `")).map(line => {
        const [verb, path, description, access] = line.split("|").slice(1, -1)
          .map(cell => cell.trim().replaceAll("`", ""));
        return { verb, path, description, access, text: normalize([title, heading, line].join(" ")) };
      });
      return { heading, rows };
    }).filter(table => table.rows.length);
    return { title, slug, notes, tables };
  });
  const rows = groups.flatMap(group => group.tables.flatMap(table => table.rows));
  return { intro, groups, total: rows.length, methods: [...new Set(rows.map(row => row.verb))] };
}

function JsonExample({ title, value }: { title: string; value: unknown }) {
  const [label, setLabel] = useState("Copiar");
  const text = JSON.stringify(value, null, 2);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copiado");
    } catch {
      setLabel("Seleccioná el texto para copiarlo");
    }
    setTimeout(() => setLabel("Copiar"), 2500);
  }
  return (
    <div className={styles.example}>
      <div>
        <h5>{title}</h5>
        <button type="button" onClick={copy} aria-live="polite">{label}</button>
      </div>
      <pre><code>{text}</code></pre>
    </div>
  );
}

function Details({ operation }: { operation: Operation }) {
  const { parameters, request, response, format, note } = exampleFor(operation);
  return (
    <div className={styles.details}>
      <h4>Parámetros</h4>
      {parameters.length ? (
        <dl>
          {parameters.map(p => (
            <div key={p.location + p.name}>
              <dt><code>{p.name}</code></dt>
              <dd>{p.location} · {p.type}</dd>
              <dd>{p.required === true ? "Obligatorio" : p.required || "Opcional"}</dd>
              <dd>{p.description}</dd>
            </div>
          ))}
        </dl>
      ) : <p>Esta operación no recibe parámetros.</p>}
      {note && <p>{note}</p>}
      <h4>Ejemplos en JSON</h4>
      <p>Los ejemplos representan el intercambio HTTP. En la petición y la respuesta, <code>body</code> contiene los datos y <code>null</code> indica que no hay cuerpo JSON.</p>
      {format !== "JSON" && <p>Formato de la respuesta · {format}</p>}
      <div className={styles.examples}>
        <JsonExample title="Petición" value={request} />
        <JsonExample title={`Respuesta · HTTP ${response.status}`} value={response} />
      </div>
    </div>
  );
}

function OperationRow({ row }: { row: Operation & { description: string } }) {
  const { verb, path, description, access } = row;
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <tr>
        <td><b data-verb={verb}>{verb}</b></td>
        <td>
          <button
            type="button" className={styles.route}
            aria-expanded={open} aria-controls={open ? id : undefined}
            aria-label={`Parámetros y ejemplos de ${verb} ${path}`}
            onClick={() => setOpen(!open)}
          >
            <code>{path}</code>
            <span>{open ? "Ocultar detalles" : "Parámetros y ejemplos"}</span>
          </button>
        </td>
        <td>{description}</td>
        {access && <td>{access}</td>}
      </tr>
      {open && (
        <tr id={id} className={styles.expanded}>
          <td colSpan={access ? 4 : 3}><Details operation={row} /></td>
        </tr>
      )}
    </>
  );
}

export default function Reference({ markdown }: { markdown: string }) {
  const { intro, groups, total, methods } = useMemo(() => parse(markdown), [markdown]);
  const [query, setQuery] = useState("");
  const [method, setMethod] = useState("");
  const words = normalize(query.trim()).split(/\s+/);
  const matches = groups.map(group => {
    const tables = group.tables.map(table => ({
      ...table,
      rows: table.rows.filter(row => (!method || row.verb === method) &&
        words.every(word => row.text.includes(word))),
    })).filter(table => table.rows.length);
    return { ...group, tables, count: tables.reduce((n, table) => n + table.rows.length, 0) };
  }).filter(group => group.count);
  const count = matches.reduce((n, group) => n + group.count, 0);

  return (
    <main className={styles.docs}>
      <nav aria-label="Secciones de la API">
        {matches.map(group => (
          <a href={`#${group.slug}`} key={group.slug}>{group.title}<span>{group.count}</span></a>
        ))}
      </nav>
      <div className="min-w-0">
        <Markdown skipHtml>{intro}</Markdown>
        <div className={styles.toolbar}>
          <input type="search" aria-label="Buscar operaciones" placeholder="Buscar ruta, colección o permiso"
            value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Método HTTP" value={method} onChange={e => setMethod(e.target.value)}>
            <option value="">Todos los métodos</option>
            {methods.map(verb => <option key={verb}>{verb}</option>)}
          </select>
          <output>{count} de {total}</output>
        </div>
        {!count && <p>Sin coincidencias. Probá con otro término o método.</p>}
        {matches.map(group => (
          <section id={group.slug} key={group.slug}>
            <h2>{group.title}</h2>
            <Markdown skipHtml>{group.notes}</Markdown>
            {group.tables.map(({ heading, rows }) => (
              <article key={heading}>
                {heading && <Markdown skipHtml>{`### ${heading}`}</Markdown>}
                <table>
                  <thead><tr>
                    <th>Método</th><th>Ruta</th><th>Función</th>{rows[0].access && <th>Acceso</th>}
                  </tr></thead>
                  <tbody>
                    {rows.map(row => <OperationRow key={row.verb + row.path} row={row} />)}
                  </tbody>
                </table>
              </article>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}

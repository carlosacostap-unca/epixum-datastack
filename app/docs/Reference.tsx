"use client";

import { useMemo, useState } from "react";
import Markdown from "react-markdown";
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
                    {rows.map(({ verb, path, description, access }) => (
                      <tr key={verb + path}>
                        <td><b data-verb={verb}>{verb}</b></td>
                        <td><code>{path}</code></td>
                        <td>{description}</td>
                        {access && <td>{access}</td>}
                      </tr>
                    ))}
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

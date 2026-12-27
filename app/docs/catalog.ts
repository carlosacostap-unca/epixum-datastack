export function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Each Markdown table has one operation per line, grouped by ## and ### headings.
export function parse(markdown: string) {
  const [intro, ...sections] = markdown.replaceAll("\r\n", "\n").split(/^## /m);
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

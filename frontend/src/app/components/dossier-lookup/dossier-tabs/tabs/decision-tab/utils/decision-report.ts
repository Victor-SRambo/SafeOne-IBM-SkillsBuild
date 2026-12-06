const esc = (s: unknown) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        }) as Record<string, string>
      )[c],
  );

export function renderReportMarkdown(text: string) {
  const lines = String(text || '')
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const inline = (value: string) =>
    esc(value)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>');

  const out: string[] = [];
  let list = false;

  const closeList = () => {
    if (list) {
      out.push('</ul>');
      list = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      closeList();
      continue;
    }
    let separatorIndex = i + 1;
    while (separatorIndex < lines.length && !lines[separatorIndex].trim()) separatorIndex++;
    if (
      /^\|/.test(line) &&
      separatorIndex < lines.length &&
      /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[separatorIndex])
    ) {
      closeList();

      const cells = (row: string) =>
        row
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((cell) => cell.trim());

      const header = cells(line).map(inline);
      i = separatorIndex;
      let table = `<table><thead><tr>${header.map((cell) => `<th>${cell}</th>`).join('')}</tr></thead><tbody>`;
      while (i + 1 < lines.length) {
        let next = i + 1;
        while (next < lines.length && !lines[next].trim()) next++;
        if (next >= lines.length || !/^\s*\|/.test(lines[next])) break;
        i = next;
        const row = cells(lines[i].trim());
        table += `<tr>${header.map((_, index) => `<td>${inline(row[index] || '')}</td>`).join('')}</tr>`;
      }
      out.push(`${table}</tbody></table>`);
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      closeList();
      out.push(`<h4>${inline(heading[1])}</h4>`);
      continue;
    }
    const boldHeading = line.match(
      /^\*\*(Dossiê do caso[^*]*|Evidências(?: identificadas)?|Rastro do dinheiro|Para onde foi o dinheiro que entrou|Conclusão(?: da investigação)?)\*\*\s*$/i,
    );
    if (boldHeading) {
      closeList();
      out.push(`<h4>${inline(boldHeading[1])}</h4>`);
      continue;
    }
    if (
      /^(?:Dossiê do caso\b|Evidências(?: identificadas)?\s*$|Rastro(?:reamento)? do dinheiro\s*$|Para onde foi o dinheiro que entrou\s*$|Ações(?: propostas)?\s*$|Conclusão(?: da investigação)?\s*$|Resumo quantitativo(?: das ações)?\s*$)/i.test(
        line,
      )
    ) {
      closeList();
      out.push(`<h4>${inline(line)}</h4>`);
      continue;
    }
    const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (item) {
      if (!list) {
        out.push('<ul>');
        list = true;
      }
      out.push(`<li>${inline(item[1])}</li>`);
      continue;
    }
    closeList();
    if (/^[-*_]{3,}$/.test(line)) {
      out.push('<hr>');
      continue;
    }
    out.push(`<p>${inline(line)}</p>`);
  }

  closeList();
  return out.join('');
}

export function editorToMarkdown(editor: HTMLElement) {
  function convert(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as Element;
    const tag = element.tagName.toLowerCase();

    const children = () => Array.from(node.childNodes, convert).join('');

    if (tag === 'br') return '\n';
    if (tag === 'strong' || tag === 'b') return `**${children()}**`;
    if (/^h[1-6]$/.test(tag)) return `\n\n## ${children().trim()}\n\n`;
    if (tag === 'li') return `- ${children().trim()}\n`;
    if (tag === 'ul' || tag === 'ol') return `\n${children()}\n`;
    if (tag === 'table') {
      const rows = Array.from(element.querySelectorAll('tr')).map((row) =>
        Array.from(row.children)
          .filter((cell) => /^(TH|TD)$/.test(cell.tagName))
          .map((cell) => convert(cell).trim().replace(/\|/g, '\\|').replace(/\n/g, ' ')),
      );
      if (!rows.length) return '';

      const line = (cells: string[]) => `| ${cells.join(' | ')} |`;

      return `\n\n${line(rows[0])}\n${line(rows[0].map(() => '---'))}\n${rows.slice(1).map(line).join('\n')}\n\n`;
    }
    if (tag === 'p' || tag === 'div') return `\n\n${children()}\n\n`;
    return children();
  }

  return Array.from(editor.childNodes, convert)
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

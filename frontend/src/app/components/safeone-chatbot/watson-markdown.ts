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

const ACC_RE = /\bACC-\d{3,6}\b/g;

export function renderMarkdown(text: string) {
  const lines = esc(text)
    .replace(/[█▓▒░▉▊▋▌▍▎▏■□]+/g, '')
    .split(/\r?\n/);
  const out: string[] = [];
  let table: string[] = [];

  const inline = (s: string) =>
    s
      .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(ACC_RE, (id) => `<button type="button" class="watson__acc" data-watson-acc="${id}">${id}</button>`);

  const flushTable = () => {
    if (!table.length) return;
    const rows = table;

    const cells = (row: string) =>
      row
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim());

    const headings = cells(rows[0]).map((heading) => heading.replace(/\*\*/g, '').toLocaleLowerCase('pt-BR'));
    if (
      headings.length === 3 &&
      headings[0] === 'sinal' &&
      headings[1] === 'intensidade' &&
      headings[2] === 'evidência'
    ) {
      const signals = rows.slice(1).map(cells);
      if (signals.length && signals.every((signal) => signal.length === 3)) {
        out.push(
          `<div class="watson__signals">${signals
            .map(([name, strength, evidence]) => {
              const value = strength.replace(/[█▓▒░▉▊▋▌▍▎▏■□]+/g, '').trim();
              return `<div class="watson__signal"><div class="watson__signal-head"><strong>${inline(name)}</strong>${value ? `<span class="watson__signal-strength">${inline(value)}</span>` : ''}</div><p>${inline(evidence)}</p></div>`;
            })
            .join('')}</div>`,
        );
        table = [];
        return;
      }
    }
    out.push(
      `<div class="watson__table-wrap"><table class="watson__table">${rows
        .map((r, i) => {
          const cells = r
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => inline(c.trim()));
          const tag = i === 0 ? 'th' : 'td';
          return `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
        })
        .join('')}</table></div>`,
    );
    table = [];
  };

  for (const line of lines) {
    if (/^\s*\|.*\|\s*$/.test(line)) {
      if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) table.push(line.trim());
      continue;
    }
    flushTable();
    if (/^\s*\d+(?:[.,]\d+)?%?\s*$/.test(line)) {
      const value = line.trim();
      if (!out.length || !out[out.length - 1].includes(value.replace(/%$/, ''))) out.push(`<p>${inline(value)}</p>`);
      continue;
    }
    if (/^\s*#{1,6}\s/.test(line)) out.push(`<p class="watson__h">${inline(line.replace(/^\s*#{1,6}\s/, ''))}</p>`);
    else if (/^\s*[-*•]\s/.test(line)) out.push(`<p class="watson__li">${inline(line.replace(/^\s*[-*•]\s/, ''))}</p>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  flushTable();
  return out.join('');
}

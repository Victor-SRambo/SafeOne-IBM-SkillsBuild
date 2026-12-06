export const normalizeSearch = (value: unknown): string =>
  String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim();

export const approximateName = (actual: string, query: string): boolean => {
  const source = normalizeSearch(actual),
    target = normalizeSearch(query);
  if (source.includes(target)) return true;
  const words = source.match(/[a-z0-9]+/g) || [],
    wanted = target.match(/[a-z0-9]+/g) || [];

  const near = (a: string, b: string): boolean => {
    if (a === b) return true;
    if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0,
      j = 0,
      differences = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++differences > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
    return differences + (i < a.length || j < b.length ? 1 : 0) <= 1;
  };

  return wanted.length > 0 && wanted.every((word) => words.some((candidate) => near(candidate, word)));
};

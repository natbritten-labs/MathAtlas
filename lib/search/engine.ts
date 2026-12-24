export interface SearchDocument {
  href: string;
  moduleId: string;
  moduleTitle: string;
  /** The module whose feature flag gates this page (lib/modules.ts), or empty. */
  flag: string;
  kind: string;
  title: string;
  description: string;
  text: string;
}
export interface SearchResult {
  document: SearchDocument;
  score: number;
  excerpt: string;
  relatedTo?: string;
}

// Common mathematical names and abbreviations, not inferred topic relationships.
const aliases = [
  ['random matrix', 'random matrices', 'random matrix theory'],
  ['fluid dynamics', 'fluid mechanics'],
  ['quantum mechanics', 'quantum physics', 'quantum theory'],
  ['quantum computing', 'quantum computer', 'quantum computers', 'quantum computation'],
  ['rings and fields', 'rings fields'],
  ['p adic', 'p adic numbers'],
  ['pca', 'principal component analysis'],
  ['tda', 'topological data analysis'],
  ['lqg', 'loop quantum gravity'],
  ['hott', 'homotopy type theory'],
  ['ml', 'machine learning'],
  ['bst', 'binary search tree'],
  ['fft', 'fast fourier transform'],
  ['gcd', 'greatest common divisor'],
  ['ode', 'ordinary differential equations'],
  ['pde', 'partial differential equations'],
  ['mobius', 'moebius'],
  ['bezout', 'bezouts'],
  ['eigenvalue', 'eigenvalues'],
  ['eigenvector', 'eigenvectors'],
  ['colour', 'color'],
  ['colouring', 'coloring'],
  ['rubik', 'rubiks'],
];

export function normalize(text: string): string {
  return text.replace(/[\u00ad\u200b-\u200d\ufeff]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function variants(query: string): string[] {
  const normalized = normalize(query);
  const group = aliases.find(names => names.includes(normalized));
  return [...new Set([normalized, ...(group || [])])];
}
function hasTerm(text: string, term: string): boolean {
  // Normalized terms contain only letters and digits, so no regexp escaping is needed.
  return new RegExp(`(?:^| )${term}${term.length < 3 ? '(?: |$)' : ''}`, 'u').test(text);
}
function matches(text: string, query: string): boolean {
  return query.split(' ').every(term => hasTerm(text, term));
}
function excerpt(document: SearchDocument, queries: string[]): string {
  // Prefer evidence in the lesson itself over its module label.
  const passages = [document.description, document.text].filter(Boolean);
  for (const passage of passages) {
    const sentences = passage.split(/(?<=[.!?])\s+/);
    const sentence = sentences.find(s => queries.some(q => matches(normalize(s), q)));
    if (sentence) {
      const words = sentence.split(/\s+/);
      const terms = queries.flatMap(q => q.split(' '));
      const at = words.findIndex(word => terms.some(term => hasTerm(normalize(word), term)));
      const start = Math.max(0, at - 12);
      return `${start ? '… ' : ''}${words.slice(start, start + 44).join(' ')}${words.length > start + 44 ? ' …' : ''}`;
    }
  }
  return (document.description || document.text).slice(0, 240);
}

const prepared = new WeakMap<SearchDocument, { title: string; description: string; body: string; moduleTitle: string; all: string }>();
function prepare(document: SearchDocument) {
  let data = prepared.get(document);
  if (!data) {
    const title = normalize(document.title);
    const description = normalize(document.description);
    const body = normalize(document.text);
    const moduleTitle = normalize(document.moduleTitle);
    data = { title, description, body, moduleTitle, all: `${title} ${description} ${moduleTitle} ${body}` };
    prepared.set(document, data);
  }
  return data;
}

export function searchDocuments(
  documents: SearchDocument[],
  query: string,
  edges: readonly { source: string; target: string }[] = [],
): SearchResult[] {
  if (!normalize(query)) return [];
  const queries = variants(query.slice(0, 200));
  const directModules = documents.filter(d => d.kind === 'module' && queries.some(q => matches(normalize(d.title), q)));
  const results: SearchResult[] = [];
  for (const document of documents) {
    const { title, description, body, moduleTitle, all } = prepare(document);
    let score = 0;
    for (const q of queries) {
      if (!matches(all, q)) continue;
      score = Math.max(score, 10 +
        (matches(title, q) ? 80 : 0) + (title === q ? 160 : 0) +
        (matches(description, q) ? 30 : 0) + (matches(body, q) ? 20 : 0) +
        (title.includes(q) ? 20 : 0) + (title.startsWith(`${q} `) ? (document.kind === 'module' ? 60 : 10) : 0) + (body.includes(q) ? 10 : 0) +
        (matches(moduleTitle, q) ? 15 : 0));
    }
    if (score) results.push({ document, score, excerpt: excerpt(document, queries) });
    else if (document.kind === 'module') {
      const related = directModules.find(module => edges.some(edge =>
        (edge.source === module.moduleId && edge.target === document.moduleId) ||
        (edge.target === module.moduleId && edge.source === document.moduleId)));
      if (related) results.push({ document, score: 1, excerpt: document.description, relatedTo: related.title });
    }
  }
  return results.sort((a, b) => b.score - a.score || a.document.title.localeCompare(b.document.title));
}

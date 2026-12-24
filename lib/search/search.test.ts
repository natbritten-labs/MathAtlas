import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import corpus from './generated-index.json';
import { normalize, searchDocuments, type SearchDocument } from './engine';
import { enabledDocuments, searchAtlas } from './index';

const document = (overrides: Partial<SearchDocument> = {}): SearchDocument => ({
  href: '/example', moduleId: 'example', moduleTitle: 'Example', flag: '',
  kind: 'lesson', title: 'A lesson', description: '', text: '', ...overrides,
});

describe('atlas search', () => {
  it('ranks a module title first and includes references across other modules', () => {
    const results = searchAtlas('Fourier');
    expect(results[0].document.href).toBe('/fourier');
    expect(results.some(r => r.document.moduleId !== 'fourier' && r.document.kind === 'lesson')).toBe(true);
  });

  it('tells quantum mechanics from quantum computing', () => {
    for (const query of ['quantum mechanics', 'quantum physics', 'quantum theory']) expect(searchAtlas(query)[0].document.href, query).toBe('/quantum-mechanics');
    for (const query of ['quantum computing', 'quantum computer', 'quantum']) expect(searchAtlas(query)[0].document.href, query).toMatch(/^\/quantum/);
    expect(searchAtlas('quantum computing')[0].document.href).toBe('/quantum');
    expect(searchAtlas('hydrogen atom')[0].document.href).toBe('/quantum-mechanics/the-hydrogen-atom');
  });

  it('puts modules named after the query ahead of lessons', () => {
    expect(searchAtlas('quantum').slice(0, 3).map(r => r.document.href)).toEqual(expect.arrayContaining(['/quantum', '/quantum-mechanics']));
    expect(searchAtlas('set')[0].document.href).toBe('/set-theory');
    expect(searchAtlas('knot')[0].document.href).toBe('/knot-theory');
  });

  it('finds body-only content with a useful passage', () => {
    const result = searchDocuments([document({ text: 'An introduction. The Riemann zeta function encodes prime numbers. More detail.' })], 'zeta')[0];
    expect(result.excerpt).toContain('Riemann zeta');
  });

  it('finds demo and narration content, not just overview descriptions', () => {
    const results = searchAtlas('Hardy');
    expect(results.some(r => r.document.href === '/random-matrix/riemannium')).toBe(true);
    const narrated = corpus.find(d => d.href === '/random-matrix/riemannium')!;
    const narration = fs.readFileSync(path.resolve('narrations/random-matrix/riemannium.txt'), 'utf8');
    expect(narrated.text).toContain(narration.replace(/\s+/g, ' ').trim());
  });

  it('supports accents, punctuation, abbreviations, and multiword queries', () => {
    expect(normalize('Möbius — p-adic')).toBe('mobius p adic');
    expect(normalize('Electro\u00admagnetism')).toBe('electromagnetism');
    expect(searchAtlas('random matrix theory')[0].document.href).toBe('/random-matrix');
    expect(searchAtlas('PCA').some(r => r.document.href === '/machine-learning/pca')).toBe(true);
    expect(searchAtlas('principal component analysis').some(r => r.document.href === '/random-matrix/beyond-the-semicircle')).toBe(true);
    expect(searchAtlas('eigenvalues').some(r => r.document.moduleId === 'linear-algebra')).toBe(true);
    expect(searchDocuments([document({ text: 'A lone eigenvalue.' })], 'eigenvalues')).toHaveLength(1);
    expect(searchDocuments([document({ text: 'An unrelated topic.' })], 'eigenvalue entropy')).toHaveLength(0);
  });

  it('labels curated relationships separately from literal matches', () => {
    const docs = [document({ moduleId: 'fourier', kind: 'module', title: 'Fourier' }), document({ moduleId: 'signals', href: '/signals', kind: 'module', title: 'Signals' })];
    const result = searchDocuments(docs, 'Fourier', [{ source: 'fourier', target: 'signals' }]);
    expect(result[1].relatedTo).toBe('Fourier');
    expect(result[0].relatedTo).toBeUndefined();
  });

  it('hides disabled modules and their lessons, including related results', () => {
    vi.stubEnv('NEXT_PUBLIC_RANDOM_MATRIX_ENABLED', 'false');
    try {
      expect(enabledDocuments().some(d => d.moduleId === 'random-matrix')).toBe(false);
      expect(searchAtlas('random matrix').some(r => r.document.moduleId === 'random-matrix')).toBe(false);
    } finally { vi.unstubAllEnvs(); }
    expect(enabledDocuments([document({ flag: 'removed-module' })])).toHaveLength(0);
  });

  it('indexes every registered page with real routes, metadata, and no duplicates', () => {
    expect(corpus.filter(d => d.kind === 'module').length).toBeGreaterThan(0);
    expect(new Set(corpus.map(d => d.href)).size).toBe(corpus.length);
    // Check both directions so a new lesson cannot silently disappear from search.
    for (const overview of corpus.filter(d => d.kind !== 'lesson')) {
      const dir = path.resolve(`app${overview.href}`);
      for (const file of fs.readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('page.tsx'))) {
        const href = `${overview.href}/${file.replace(/\/?page\.tsx$/, '')}`.replace(/\/$/, '');
        expect(corpus.some(d => d.href === href), href).toBe(true);
      }
    }
    for (const item of corpus) {
      expect(fs.existsSync(path.resolve(`app${item.href}/page.tsx`))).toBe(true);
      expect(item.title).not.toBe('');
      expect(item.text.length).toBeGreaterThan(0);
      expect(item.text).not.toContain('use client');
      expect(item.text).not.toContain('use server');
    }
  });

  it('includes public cube lessons and the solver outside the homepage catalog', () => {
    const results = searchAtlas('cube');
    expect(results.some(r => r.document.href === '/solve')).toBe(true);
    expect(results.some(r => r.document.href === '/the-cube/basics')).toBe(true);
  });

  it('returns nothing for empty or punctuation-only queries', () => {
    expect(searchAtlas('  ')).toEqual([]);
    expect(searchAtlas('???')).toEqual([]);
  });
});

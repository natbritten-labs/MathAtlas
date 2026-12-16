import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, within } from '@testing-library/react';
import { SearchResults } from '@/components/search/SearchResults';
import type { SearchResult } from '@/lib/search/engine';

describe('SearchResults', () => {
  const result = (href: string, title: string, kind: string, relatedTo?: string): SearchResult => ({
    document: { href, moduleId: 'linear-algebra', moduleTitle: 'Linear Algebra', flag: '', kind, title, description: '', text: '' },
    score: 1,
    excerpt: `${title} and the eigenvalues that describe it.`,
    relatedTo,
  });
  const results = [
    result('/linear-algebra', 'Linear Algebra', 'module'),
    result('/linear-algebra/eigenvalues', 'Eigenvalues and Eigenvectors', 'lesson'),
    result('/statistics/pca', 'Principal Component Analysis', 'lesson', 'Linear Algebra'),
  ];

  it('gives each result card exactly one link, named by the title', () => {
    const { container } = render(<SearchResults results={results} />);
    const items = container.querySelectorAll('li');
    expect(items).toHaveLength(results.length);
    items.forEach((item, i) => {
      const links = within(item).getAllByRole('link');
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAccessibleName(results[i].document.title);
      expect(links[0]).toHaveAttribute('href', results[i].document.href);
    });
    expect(container.querySelector('a a')).toBeNull();
  });

  it('stretches the title link over its positioned card', () => {
    const { container } = render(<SearchResults results={results.slice(0, 1)} />);
    const link = within(container).getByRole('link');
    expect(link.className).toMatch(/after:absolute/);
    expect(link.className).toMatch(/after:inset-0/);
    expect(link.closest('[data-slot="card"]')?.className).toMatch(/\brelative\b/);
  });
});

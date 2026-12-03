import { afterEach, describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';

afterEach(() => vi.unstubAllEnvs());

describe('metadata URLs', () => {
  it.each([
    ['https://mathatlas.app\n', 'https://mathatlas.app'],
    [' \thttps://mathatlas.app/\r\n', 'https://mathatlas.app'],
    ['https://example.com/', 'https://example.com'],
    ['https://example.com', 'https://example.com'],
    ['', 'https://mathatlas.app'],
    [' \n\t', 'https://mathatlas.app'],
    [undefined, 'https://mathatlas.app'],
  ])('normalizes site URL %j', (configured, expected) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', configured);
    const entries = sitemap();
    expect(entries[0].url).toBe(expected);
    expect(entries.some(({ url }) => url === `${expected}/group-theory`)).toBe(true);
    expect(entries.some(({ url }) => url === `${expected}/algebraic-topology/homology`)).toBe(true);
    for (const { url } of entries) {
      expect(url).not.toMatch(/\s/);
      expect(url).toBe(`${expected}${new URL(url).pathname === '/' ? '' : new URL(url).pathname}`);
      expect(new URL(url).pathname).not.toContain('//');
      expect(new URL(url).pathname).not.toBe('/search');
    }
    expect(robots().sitemap).toBe(`${expected}/sitemap.xml`);
    expect(robots().rules).toEqual([{ userAgent: '*', allow: '/' }]);
  });
});

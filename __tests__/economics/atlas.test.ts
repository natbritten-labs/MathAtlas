import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { getAudioPath, narrationModule } from '@/lib/audio-config';
import { ECONOMICS_MODULES, economicsLessonNavigation, economicsModuleRoute } from '@/lib/economics/atlas';
import sitemap from '@/app/sitemap';

const ROOT = process.cwd();

describe('narrationModule', () => {
  it('leaves single-segment math routes alone', () => {
    expect(narrationModule('/billiards')).toBe('billiards');
    expect(getAudioPath('/billiards', 'outer-billiards')).toMatch(/\/audio\/billiards\/outer-billiards\.mp3$/);
  });

  it('flattens nested economics routes into one narration folder', () => {
    expect(narrationModule('/economics/supply-and-demand')).toBe('economics-supply-and-demand');
    expect(getAudioPath('/economics/supply-and-demand', 'demand')).toMatch(
      /\/audio\/economics-supply-and-demand\/demand\.mp3$/
    );
  });
});

describe('Economics Atlas', () => {
  it.each(ECONOMICS_MODULES.map((m) => [m.id, m] as const))('%s has unique lesson slugs and linear navigation', (id, m) => {
    const slugs = m.pages.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const nav = economicsLessonNavigation(id);
    expect(nav.getPreviousPage(slugs[0])).toBeNull();
    expect(nav.getNextPage(slugs[slugs.length - 1])).toBeNull();
    for (let i = 1; i < slugs.length; i++) {
      expect(nav.getNextPage(slugs[i - 1])?.slug).toBe(slugs[i]);
      expect(nav.getPreviousPage(slugs[i])?.slug).toBe(slugs[i - 1]);
    }
  });

  it.each(ECONOMICS_MODULES.map((m) => [m.id] as const))('%s has an overview page', (id) => {
    expect(existsSync(path.join(ROOT, 'app', economicsModuleRoute(id), 'page.tsx'))).toBe(true);
  });

  it('stays out of the sitemap and search while unlisted', () => {
    expect(sitemap().some(({ url }) => new URL(url).pathname.startsWith('/economics'))).toBe(false);
    const index: { href: string }[] = JSON.parse(readFileSync(path.join(ROOT, 'lib/search/generated-index.json'), 'utf8'));
    expect(index.some(({ href }) => href.startsWith('/economics'))).toBe(false);
  });
});

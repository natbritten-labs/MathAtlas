import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { ELECTROMAGNETISM_PAGES } from '@/lib/electromagnetism-config';
import { MATH_MODULES } from '@/lib/modules';

const page = (slug: string) => readFileSync(`app/electromagnetism/${slug}/page.tsx`, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.tsx') ? [`${dir}/${f.name}`] : []));

describe('the lessons', () => {
  it.each(ELECTROMAGNETISM_PAGES.map((p) => [p.slug, p.demoCount] as const))('%s mounts as many demos as it advertises', (slug, count) => {
    expect(ids.filter((id) => id.startsWith(`electromagnetism--${slug}--`))).toHaveLength(count);
    expect(page(slug).match(/demo=\{</g)).toHaveLength(count);
  });

  it('links only to modules and lessons that exist', () => {
    const paths = new Set(MATH_MODULES.flatMap((m) => [`/${m.id}`, ...m.pages.map((p) => `/${m.id}/${p.slug}`)]));
    for (const file of [...files('app/electromagnetism'), ...files('components/Electromagnetism')]) {
      for (const [, href] of readFileSync(file, 'utf8').matchAll(/href="(\/[^"#]*)/g)) expect(paths.has(href), `${file}: ${href}`).toBe(true);
    }
  });
});

describe('the narrations', () => {
  it.each(ELECTROMAGNETISM_PAGES.map((p) => p.slug))('%s runs to between 200 and 400 words, with no symbols left to pronounce', (slug) => {
    const text = readFileSync(`narrations/electromagnetism/${slug}.txt`, 'utf8');
    const words = text.trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(200);
    expect(words).toBeLessThanOrEqual(400);
    expect(text).not.toMatch(/[=ψλħεμρ₀∂×/%²^_<>{}*]/);
  });
});

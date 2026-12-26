import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { HOW_LANGUAGE_MODELS_WORK_PAGES as PAGES } from '@/lib/how-language-models-work-config';

describe('the module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`how-language-models-work--${slug}--`)).length;
    for (const p of PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
    expect(PAGES).toHaveLength(16);
  });

  it('has a page and a narration of 200 to 400 words for every lesson', () => {
    for (const { slug } of PAGES) {
      expect(existsSync(`app/how-language-models-work/${slug}/page.tsx`), slug).toBe(true);
      const words = readFileSync(`narrations/how-language-models-work/${slug}.txt`, 'utf8').trim().split(/\s+/).length;
      expect(words, slug).toBeGreaterThanOrEqual(200);
      expect(words, slug).toBeLessThanOrEqual(400);
    }
  });

  it('says on every lesson that typed text stays on the device', () => {
    const kit = readFileSync('components/LanguageModels/shared/Kit.tsx', 'utf8');
    expect(readFileSync('components/LanguageModels/LanguageModelsPageLayout.tsx', 'utf8')).toContain('never sent anywhere');
    expect(kit).toContain('Nothing you type leaves your device');
  });
});

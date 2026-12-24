import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import { PNP_PAGES } from '@/lib/p-versus-np-config';

describe('the P versus NP module', () => {
  it('mounts as many demos in each lesson as it advertises', () => {
    const mounted = (slug: string) => ids.filter((id) => id.startsWith(`p-versus-np--${slug}--`)).length;
    for (const p of PNP_PAGES) expect(mounted(p.slug), p.slug).toBe(p.demoCount);
  });
});

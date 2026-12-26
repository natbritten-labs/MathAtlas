import { describe, expect, it } from 'vitest';
import { ConverterDemo } from '@/components/NumberSystems/Writing/ConverterDemo';
import { layout } from '@/components/NumberSystems/Writing/glyphs';
import { OldSumsDemo } from '@/components/NumberSystems/Writing/OldSumsDemo';
import { TabletDemo } from '@/components/NumberSystems/Writing/TabletDemo';
import { marks } from '@/lib/number-systems/numerals';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('writing numbers down', { ConverterDemo, OldSumsDemo, TabletDemo });
describe('the drawn signs', () => {
  it('are as many as the counter says', () => {
    for (const id of ['egypt', 'babylon', 'maya', 'china'] as const) for (let n = 1; n < 5000; n += 7) expect(layout(id, n).signs.length, `${id} ${n}`).toBe(marks(id, n));
  });
  it('stay inside their box', () => {
    for (const id of ['egypt', 'babylon', 'maya', 'china', 'rome', 'india'] as const) for (let n = 1; n < 4000; n += 11) { const b = layout(id, n); for (const s of b.signs) { expect(s.x).toBeGreaterThanOrEqual(-0.01); expect(s.x + s.w, `${id} ${n}`).toBeLessThanOrEqual(b.w + 0.01); expect(s.y + s.h, `${id} ${n}`).toBeLessThanOrEqual(b.h + 0.01); } }
  });
});

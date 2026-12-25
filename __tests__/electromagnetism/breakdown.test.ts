import { describe, expect, it } from 'vitest';
import { grow, mainChannel, startBolt } from '@/lib/electromagnetism/breakdown';
import { mulberry } from '@/lib/electromagnetism/random';

describe('breakdown', () => {
  it('reaches the ground, and prefers the tall thing', () => {
    let tower = 0;
    for (let s = 0; s < 6; s++) {
      const heights = Array.from({ length: 40 }, (_, i) => (i === 27 ? 20 : 2));
      const b = startBolt(40, 40, heights, 20, 2, mulberry(s + 1));
      grow(b, 1500);
      expect(b.struck).not.toBeNull();
      if ((b.struck as number) % 40 === 27) tower++;
      const path = mainChannel(b);
      expect(Math.floor(path[path.length - 1] / 40)).toBe(0);
    }
    expect(tower).toBeGreaterThanOrEqual(4);
  });
});

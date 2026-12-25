import { describe, expect, it } from 'vitest';
import { MirrorTriangles } from '@/components/GroupTheory/Rules/MirrorTriangles';
import { RulesToGroup, groupFrom } from '@/components/GroupTheory/Rules/RulesToGroup';
import { SurfaceLoops, hidden, walk } from '@/components/GroupTheory/Rules/SurfaceLoops';
import { describe as nameOf } from '@/lib/group-theory/catalogue';
import { dehn } from '@/lib/group-theory/dehn';
import { PRESETS, enumerate, parseRule } from '@/lib/group-theory/enumerate';
import { discApply } from '@/lib/group-theory/growing';
import { corners, fold, insideTriangle, mirrors, paintMirrors, partOf, settle, side, slide, under } from '@/lib/group-theory/mirrors';
import { seeded } from '@/lib/group-theory/perm';
import { Replay } from '@/lib/group-theory/replay';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: groups from rules', { RulesToGroup, SurfaceLoops, MirrorTriangles });

const words = (p: (typeof PRESETS)[number]) => p.rules.map((r) => (parseRule(r, p.gens) as { word: number[] }).word);

describe('groups from rules', () => {
  it('replaying the steps ends with the finished diagram', () => {
    for (const p of PRESETS) {
      const E = enumerate(p.gens.length, words(p), { cap: 260 });
      const r = new Replay(E.steps);
      while (r.next());
      expect(r.alive.size, p.name).toBe(E.size);
      if (!E.complete) continue;
      expect(r.arrows.size, p.name).toBe(E.size * p.gens.length);
      const at = new Map(E.names.map((v, i) => [v, i]));
      for (const a of r.arrows.values()) expect(E.table[at.get(a.from)!][2 * a.letter]).toBe(at.get(a.to));
    }
  });
  it('names the groups that the presets describe', () => {
    const names = PRESETS.filter((p) => p.order).map((p) => nameOf(groupFrom(enumerate(p.gens.length, words(p)))));
    expect(names).toEqual(['D_4', 'A_4', 'S_4', 'A_5', 'Q_8', 'S_4 × Z_2', 'the trivial group'].map((n) => (names.includes(n) ? n : n.split(' × ').reverse().join(' × '))));
  });
  it('a word equals e exactly when its path comes home', () => {
    const r = seeded(6);
    const home = (w: number[]) => Math.hypot(...discApply(walk(w).at(-1)!, [0, 0])) < 1e-5;
    for (let k = 0; k < 40; k++) {
      const w = hidden(r);
      expect(home(w)).toBe(true);
      expect(dehn(w).trivial).toBe(true);
      const v = Array.from({ length: 6 }, () => Math.floor(r() * 8));
      expect(home(v)).toBe(dehn(v).trivial);
    }
  });
});

describe('the mirror pictures', () => {
  it('each part of the triangle holds its own corner, and the picture agrees with folding', () => {
    for (const [p, q, r] of [[2, 3, 5], [2, 4, 4], [2, 3, 7]]) {
      const m = mirrors(p, q, r);
      const seed = insideTriangle(m);
      const at = corners(m);
      at.forEach((c, i) => {
        // On the two mirrors it should be on, and in front of the third.
        expect([0, 1, 2].map((j) => Math.round(side(m, j, c) * 1e6) / 1e6 > 0)).toEqual([0, 1, 2].map((j) => j === i));
        const near = settle(m, [0, 1, 2].map((d) => 0.9 * c[d] + 0.1 * seed[d]));
        expect(partOf(m, seed, near)).toBe(i);
      });
      const [w, h] = [60, 40];
      const out = new Uint8ClampedArray(4 * w * h);
      const colours = [[200, 0, 0], [0, 200, 0], [0, 0, 200]] as const;
      paintMirrors(out, w, h, 0, h, { mirrors: m, seed, colours, lines: colours, outside: [9, 9, 9] }, [1, 0, 0, 0, 1, 0, 0, 0, 1], 0.9);
      let checked = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = under(m, ((x + 0.5 - w / 2) / 20) * 0.9, ((h / 2 - y - 0.5) / 20) * 0.9, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
        if (!v || Math.hypot((x + 0.5 - w / 2) / 20, (h / 2 - y - 0.5) / 20) > 0.6) continue;
        const f = fold(m, v);
        // Away from lines, dots and cuts, where colours mix.
        if (Math.min(...[0, 1, 2].map((i) => side(m, i, f.point))) < 0.16) continue;
        if (Math.hypot(f.point[0] - seed[0], f.point[1] - seed[1]) < 0.15) continue;
        const c = [out[4 * (y * w + x)], out[4 * (y * w + x) + 1], out[4 * (y * w + x) + 2]];
        expect(c.indexOf(Math.max(...c))).toBe(partOf(m, seed, f.point));
        checked++;
      }
      if (p === 2 && q === 4) expect(checked).toBeGreaterThan(5);
    }
  });
  it('sliding keeps the hyperboloid', () => {
    const L = slide(0.4, -0.3);
    const v = [0, 3, 6].map((i) => L[i + 2]);
    expect(v[2] ** 2 - v[0] ** 2 - v[1] ** 2).toBeCloseTo(1, 9);
    expect([v[0] / (1 + v[2]), v[1] / (1 + v[2])].map((x) => Number(x.toFixed(6)))).toEqual([0.4, -0.3]);
  });
});

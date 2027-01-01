import { describe, expect, it } from 'vitest';
import { GAME, headsOf, STORY } from '@/components/Logic/Room/words';
import { bare, COPIES, drawing, GREAT, named, necks, pick, sever, SMALL, wholeGame, type Knot } from '@/lib/logic/beast';
import { choose, compare, cut, heads, headSpots, height, HYDRAS, nodes, type Hydra, type Spot } from '@/lib/logic/hydra';
import { mulberry32 } from '@/lib/logic/random';

const names = () => { let n = 0; return () => n++; };
/** A hydra written as brackets, with its branches in order, so that two that differ only in order look the same */
const written = (h: Hydra): string => `(${h.map(written).sort().join('')})`;
/** The same cut, worked out on the brackets of each branch and not with `cut` */
function byHand(h: Hydra, spot: Spot, copies: number): string {
  const inside = (x: Hydra, path: Spot): string[] => {
    const parts = x.map(written);
    if (path.length === 1) { parts.splice(path[0], 1); return parts; }
    const below = `(${inside(x[path[0]], path.slice(1)).sort().join('')})`;
    parts.splice(path[0], 1, ...Array<string>(path.length === 2 ? copies + 1 : 1).fill(below));
    return parts;
  };
  return `(${inside(h, spot).sort().join('')})`;
}

describe('the whole game of the opening', () => {
  const spots = wholeGame();
  const states: Hydra[] = [SMALL];
  for (const s of spots) states.push(cut(states.at(-1)!, s, COPIES));
  const counts = states.map(heads);

  it('is legal from the first hydra to the last head', () => {
    let h = SMALL;
    for (const [i, s] of spots.entries()) {
      expect(headSpots(h).some((t) => t.join() === s.join())).toBe(true);
      if (i % 7 === 0) expect(written(cut(h, s, COPIES))).toBe(byHand(h, s, COPIES));
      h = cut(h, s, COPIES);
    }
    expect(h).toEqual([]);
  });
  it('has the numbers that the words give', () => {
    expect([heads(SMALL), spots.length, Math.max(...counts)]).toEqual([GAME.start, GAME.cuts, GAME.most]);
    expect(counts.indexOf(GAME.most)).toBe(GAME.top);
    const told = STORY.map(([, words]) => words).join(' ');
    for (const n of [GAME.start, GAME.top, GAME.most]) expect(told).toContain(`${n}`);
    expect(told).toContain(GAME.cuts.toLocaleString('en'));
  });
  it('brings the ordinal down with every cut', () => {
    for (let i = 1; i < states.length; i++) expect(compare(states[i], states[i - 1])).toBe(-1);
  });
  it('never gets taller, and loses its tall necks first, then the middle ones', () => {
    const tall = states.map(height);
    for (let i = 1; i < tall.length; i++) expect(tall[i]).toBeLessThanOrEqual(tall[i - 1]);
    expect(tall[GAME.top]).toBe(3);
    const gone = [3, 2, 1].map((k) => tall.findIndex((t) => t < k));
    expect(gone[0]).toBeGreaterThan(GAME.top);
    expect(gone[1]).toBeGreaterThan(gone[0]);
    expect(gone[2]).toBe(spots.length);
    // At the end many low heads are left, and nothing else
    expect(counts[gone[1]]).toBeGreaterThan(200);
  });
});

it('no cut makes any of the hydras taller', () => {
  for (const h of [GREAT, SMALL, ...Object.values(HYDRAS).map((x) => x.hydra)]) for (const s of headSpots(h)) expect(height(cut(h, s, 3))).toBeLessThanOrEqual(height(h));
});

describe('the necks with names', () => {
  it('are cut in the same way, and what is left keeps its names', () => {
    const random = mulberry32(4);
    for (const start of [GREAT, HYDRAS.old.hydra, HYDRAS.tall.hydra]) {
      const next = names();
      let h = start, k = named(h, next);
      for (let i = 0; i < 60 && h.length && nodes(h) < 3000; i++) {
        const spots = headSpots(h), s = spots[Math.floor(random() * spots.length)], copies = 1 + (i % 3);
        const all = (x: Knot): number[] => [x.id, ...x.kids.flatMap(all)];
        const before = all(k), gone = s.reduce((x, n) => x.kids[n], k).id;
        h = cut(h, s, copies);
        k = sever(k, s, copies, next);
        expect(bare(k)).toEqual(h);
        const after = all(k);
        expect(new Set(after).size).toBe(after.length);
        expect(before.filter((n) => !after.includes(n))).toEqual([gone]);
      }
    }
  });
  it('are drawn once each, and every head has a flower', () => {
    const h = GREAT, plan = drawing(named(h, names()), 900);
    expect(plan.length).toBe(nodes(h) - 1);
    expect(plan.filter((n) => n.tall === 0).length).toBe(heads(h));
    expect(plan.filter((n) => n.tall === 0).map((n) => n.spot)).toEqual(headSpots(h));
    expect(Math.max(...plan.map((n) => n.depth))).toBe(height(h));
  });
  it('are all real when there are too many to draw', () => {
    const random = mulberry32(9);
    const next = names();
    let k = named(GREAT, next);
    while (necks(k) < 6000) { const all = headSpots(bare(k)).filter((s) => s.length > 1); k = sever(k, all[Math.floor(random() * all.length)], 3, next); }
    for (const most of [40, 300, 900]) {
      const plan = drawing(k, most);
      expect(plan.length).toBeLessThanOrEqual(most);
      expect(plan.length).toBeGreaterThan(most * 0.6);
      for (const n of plan) {
        const real = n.spot.reduce((x, i) => x.kids[i], k);
        expect(real.id).toBe(n.id);
        // What looks like a head is one
        expect(n.tall === 0).toBe(real.kids.length === 0);
        expect(n.heads).toBe(plan.filter((m) => m.tall === 0 && n.spot.every((i, d) => m.spot[d] === i)).length);
      }
    }
    expect(headsOf(6000, 500)).toBe('6,000 heads, 500 of them drawn');
  });
});

it('the quick choice is as good as the one of the lesson', () => {
  for (const { hydra } of Object.values(HYDRAS)) for (const copies of [1, 2]) {
    let h = hydra;
    for (let i = 0; i < 14 && h.length && heads(h) < 45; i++) {
      const mine = cut(h, pick(h, 'greedy', copies)!, copies);
      expect(compare(mine, cut(h, choose(h, 'greedy', copies)!, copies))).toBe(0);
      for (const s of ['nearest', 'furthest'] as const) expect(pick(h, s, copies)).toEqual(choose(h, s, copies));
      h = mine;
    }
  }
});

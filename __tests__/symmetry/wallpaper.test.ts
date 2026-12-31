import { describe, expect, it } from 'vitest';
import { away, classify, compose, gestureOf, move, placeOf, rulesNear, symmetries, WALLPAPER_GROUPS, type Motion, type Rule } from '@/lib/symmetry/wallpaper';

/**
 * The standard table (as in the International Tables for Crystallography, or Conway's signatures), typed in by hand:
 * order of the point group; the different kinds of turning point, by order; whether there are mirrors; whether there are
 * glides whose line is not a mirror; and which turning points lie on a mirror.
 */
const KNOWN: Record<string, { order: number; turns: number[]; mirrors: boolean; glides: boolean; onMirror: number[]; offMirror: number[] }> = {
  p1: { order: 1, turns: [], mirrors: false, glides: false, onMirror: [], offMirror: [] },
  p2: { order: 2, turns: [2, 2, 2, 2], mirrors: false, glides: false, onMirror: [], offMirror: [2, 2, 2, 2] },
  pm: { order: 2, turns: [], mirrors: true, glides: false, onMirror: [], offMirror: [] },
  pg: { order: 2, turns: [], mirrors: false, glides: true, onMirror: [], offMirror: [] },
  cm: { order: 2, turns: [], mirrors: true, glides: true, onMirror: [], offMirror: [] },
  pmm: { order: 4, turns: [2, 2, 2, 2], mirrors: true, glides: false, onMirror: [2, 2, 2, 2], offMirror: [] },
  pmg: { order: 4, turns: [2, 2], mirrors: true, glides: true, onMirror: [], offMirror: [2, 2] },
  pgg: { order: 4, turns: [2, 2], mirrors: false, glides: true, onMirror: [], offMirror: [2, 2] },
  cmm: { order: 4, turns: [2, 2, 2], mirrors: true, glides: true, onMirror: [2, 2], offMirror: [2] },
  p4: { order: 4, turns: [2, 4, 4], mirrors: false, glides: false, onMirror: [], offMirror: [2, 4, 4] },
  p4m: { order: 8, turns: [2, 4, 4], mirrors: true, glides: true, onMirror: [2, 4, 4], offMirror: [] },
  p4g: { order: 8, turns: [2, 4], mirrors: true, glides: true, onMirror: [2], offMirror: [4] },
  p3: { order: 3, turns: [3, 3, 3], mirrors: false, glides: false, onMirror: [], offMirror: [3, 3, 3] },
  p3m1: { order: 6, turns: [3, 3, 3], mirrors: true, glides: true, onMirror: [3, 3, 3], offMirror: [] },
  p31m: { order: 6, turns: [3, 3], mirrors: true, glides: true, onMirror: [3], offMirror: [3] },
  p6: { order: 6, turns: [2, 3, 6], mirrors: false, glides: false, onMirror: [], offMirror: [2, 3, 6] },
  p6m: { order: 12, turns: [2, 3, 6], mirrors: true, glides: true, onMirror: [2, 3, 6], offMirror: [] },
};

const AREA = 1.7;
const key = (m: Motion) => [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => (Math.round(v * 1e5) / 1e5 + 0).toFixed(5)).join();
const still = key({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
const near = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;

describe.each(WALLPAPER_GROUPS)('$name', (group) => {
  const known = KNOWN[group.name];
  const point: [number, number] = [0.13, 0.29];
  const small = symmetries(group, AREA, point, [0, 0], 6, 6);
  const large = symmetries(group, AREA, point, [0, 0], 30, 30);
  const rules = small.map(classify);

  it('keeps every length', () => {
    for (const m of group.motions.map((_, i) => small[i])) {
      expect(m.a * m.a + m.c * m.c).toBeCloseTo(1, 9);
      expect(m.b * m.b + m.d * m.d).toBeCloseTo(1, 9);
      expect(m.a * m.b + m.c * m.d).toBeCloseTo(0, 9);
    }
  });

  it('is closed: one symmetry after another, or undone, is again a symmetry', () => {
    const all = new Set(large.map(key));
    const close = symmetries(group, AREA, point, [0, 0], 4, 4);
    expect(close.length).toBeGreaterThan(8);
    for (const m of close) {
      for (const n of close) expect(all.has(key(compose(m, n)))).toBe(true);
      expect(large.some((n) => key(compose(m, n)) === still)).toBe(true);
    }
  });

  it('has a point group of the right order, and gives each copy the same share of the plane', () => {
    const linear = new Set(small.map((m) => key({ ...m, e: 0, f: 0 })));
    expect(linear.size).toBe(known.order);
    // Copies near the edge of the window are counted whole or not at all
    expect(Math.abs((large.length * AREA) / 3600 - 1)).toBeLessThan(0.12);
  });

  // Turning points that no symmetry carries onto one another, with the order of each
  const centres: { at: [number, number]; order: number; mirrored: boolean }[] = [];
  const mirrors = large.map(classify).filter((r) => r.kind === 'mirror');
  for (const r of rules) {
    if (r.kind !== 'turn') continue;
    const same = large.map(classify).filter((s) => s.kind === 'turn' && near(s.at, r.at)).map((s) => (s.kind === 'turn' ? s.order : 0));
    if (centres.some((c) => large.some((m) => near(move(m, c.at), r.at)))) continue;
    centres.push({ at: r.at, order: Math.max(...same), mirrored: mirrors.some((m) => away(m, r.at) < 1e-6) });
  }
  const orders = (list: typeof centres) => list.map((c) => c.order).sort();

  it('has the right turning points, on and off the mirrors', () => {
    expect(orders(centres)).toEqual(known.turns);
    expect(orders(centres.filter((c) => c.mirrored))).toEqual(known.onMirror);
    expect(orders(centres.filter((c) => !c.mirrored))).toEqual(known.offMirror);
  });

  it('has mirrors and glides exactly when it should', () => {
    expect(mirrors.length > 0).toBe(known.mirrors);
    const glides = rules.filter((r) => r.kind === 'glide'
      && !mirrors.some((m) => m.kind === 'mirror' && away(m, r.at) < 1e-6 && Math.abs(m.along[0] * r.along[1] - m.along[1] * r.along[0]) < 1e-6));
    expect(glides.length > 0).toBe(known.glides);
  });

  it('performs each rule, and places each copy, exactly as the motion says', () => {
    const [p, q]: [number, number][] = [[0.7, -0.2], [-1.1, 0.45]];
    const spin = ([x, y]: number[], a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    for (const rule of rulesNear(group, AREA, [0.4, -0.3], 1.5)) {
      const { at, line, turn, over, slide } = gestureOf(rule, [0.4, -0.3]);
      for (const r of [p, q]) {
        const [dx, dy] = [r[0] - at[0], r[1] - at[1]];
        const [along, beside] = [dx * line[0] + dy * line[1], (dy * line[0] - dx * line[1]) * Math.cos(over)];
        const [x, y] = spin([along * line[0] - beside * line[1], along * line[1] + beside * line[0]], turn);
        expect(near([x + at[0] + slide * line[0], y + at[1] + slide * line[1]], move(rule.motion, r))).toBe(true);
      }
    }
    for (const m of small) {
      const [x, y, turn, over] = placeOf(m);
      for (const r of [p, q]) { const [u, v] = spin([r[0] * Math.cos(over), r[1]], turn); expect(near([u + x, v + y], move(m, r))).toBe(true); }
    }
  });

  it('shows only rules that land the pattern exactly on itself', () => {
    // A lopsided set of dots, copied by the group, and then moved by each rule in turn
    const dots: [number, number][] = [[0.1, 0.2], [0.35, 0.22], [0.31, 0.61]];
    const cast = (list: Motion[]) => list.flatMap((m) => dots.map((d) => move(m, d)));
    const pattern = new Set(cast(large).map((p) => p.map((v) => Math.round(v * 1e4) + 0).join()));
    const has = ([x, y]: number[]) => [0, 1, -1].some((i) => [0, 1, -1].some((j) => pattern.has(`${Math.round(x * 1e4) + i + 0},${Math.round(y * 1e4) + j + 0}`)));
    const shown = rulesNear(group, AREA, [0.4, -0.3], 1.5);
    expect(shown.length).toBeGreaterThan(1);
    for (const rule of shown) for (const p of cast(small)) expect(has(move(rule.motion, p))).toBe(true);
    // Glides on a mirror line are not shown, since the mirror says more
    const drawn = shown.filter((r): r is Extract<Rule, { kind: 'glide' }> => r.kind === 'glide');
    for (const g of drawn) for (const m of mirrors) if (m.kind === 'mirror') expect(away(m, g.at) < 1e-6 && Math.abs(m.along[0] * g.along[1] - m.along[1] * g.along[0]) < 1e-6).toBe(false);
    // and each turning point is shown with its smallest turn
    for (const r of shown) if (r.kind === 'turn') expect(r.order).toBe(centres.find((c) => large.some((m) => near(move(m, c.at), r.at)))!.order);
  });
});

it('has seventeen groups, and no two are alike', () => {
  expect(WALLPAPER_GROUPS.map((g) => g.name)).toEqual(Object.keys(KNOWN));
  expect(new Set(Object.values(KNOWN).map((k) => JSON.stringify(k))).size).toBe(17);
});

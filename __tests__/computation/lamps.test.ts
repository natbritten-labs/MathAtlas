import { describe, expect, it } from 'vitest';
import { bbToText, parseTM, TmRun } from '@/lib/computation/turing';
import { History, Walker, writeRow } from '@/lib/computation/lamps';
import { LONG, MACHINES } from '@/components/TheoryOfComputation/Room/words';

/** A second, plain machine: the lamps are a Map, and the rules are read straight from the text */
function plain(code: string, most: number, visit?: (step: number, lit: Map<number, number>, at: number, state: string) => void) {
  const rules = code.split('_');
  const lamps = new Map<number, number>();
  let [at, state, steps] = [0, 'A', 0];
  while (steps < most && state !== 'Z') {
    visit?.(steps, lamps, at, state);
    const [write, way, next] = rules[state.charCodeAt(0) - 65].slice(lamps.get(at) ? 3 : 0);
    lamps.set(at, +write);
    at += way === 'R' ? 1 : -1;
    state = next;
    steps++;
  }
  return { steps, at, state, lamps, ones: [...lamps.values()].reduce((a, b) => a + b, 0) };
}
const code = (id: string) => MACHINES.find((m) => m.id === id)!.code;
const walk = (c: string, steps: number) => { const w = new Walker(c); w.run(steps); return w; };
const litIn = (w: Walker) => { const out: number[] = []; for (let i = w.lo; i <= w.hi; i++) if (w.lit(i)) out.push(i); return out; };
const litOf = (m: Map<number, number>) => [...m].filter(([, v]) => v).map(([k]) => k).sort((a, b) => a - b);

describe('the machines on the lake', () => {
  it.each([['2', 6, 4], ['3', 21, 5], ['4', 107, 13], ['5', 47_176_870, 4098]])('the %s-rule champion stops', (id, steps, ones) => {
    const w = walk(code(id), 5e7);
    expect([w.stopped, w.steps, w.ones, litIn(w).length]).toEqual([true, steps, ones, ones]);
    expect(code(id).split('_')).toHaveLength(+id);
  });

  it('agrees with a plain machine that keeps its lamps in a map, to the very end', () => {
    for (const id of ['2', '3', '4', '5']) {
      const [a, b] = [walk(code(id), 5e7), plain(code(id), 5e7)];
      expect([a.steps, a.at, a.ones]).toEqual([b.steps, b.at, b.ones]);
      expect(litIn(a)).toEqual(litOf(b.lamps));
    }
  }, 60_000);

  it('agrees with the module’s own Turing machines, step by step', () => {
    for (const { code: c } of MACHINES) {
      const run = new TmRun(parseTM(bbToText(c)));
      const w = new Walker(c);
      for (let i = 0; i < 1500 && !w.stopped; i++) { w.run(1); run.step(); expect(w.at).toBe(run.head()); }
      expect(litIn(w)).toHaveLength(run.marks(0, '1'));
    }
  });

  it('three rules can leave six lamps lit, but the machine that does so stops sooner', () => {
    const w = walk('1RB1RZ_0RC1RB_1LC1LA', 100);
    expect([w.steps, w.ones]).toEqual([14, 6]);
  });

  it('the last journey of the champion crosses the whole row and puts out two lamps in three', () => {
    const w = walk(code('5'), 47_176_870 - 11_980);
    const before = w.ones;
    expect(w.at).toBeGreaterThan(-300);
    w.run(1e6);
    expect([w.lo, w.at]).toEqual([-12_243, -12_242]);
    expect(Math.abs(w.ones / before - 1 / 3)).toBeLessThan(0.01);
    for (let i = -12_000; i < -300; i += 3) expect(w.lit(i) + w.lit(i + 1) + w.lit(i + 2)).toBe(1);
  });
});

describe('the loop', () => {
  it('is back where it began after 38 steps, with every lamp dark, so it can never stop', () => {
    const moments: string[] = [];
    plain(code('loop'), 39, (_, lamps, at, state) => moments.push(`${litOf(lamps)}|${at}|${state}`));
    expect(moments[0]).toBe('|0|A');
    expect(moments[38]).toBe(moments[0]);
    expect(new Set(moments.slice(0, 38)).size).toBe(38);
    const w = walk(code('loop'), 38_000);
    expect([w.stopped, w.ones, w.at, w.state, w.hi - w.lo + 1]).toEqual([false, 0, 0, 0, 6]);
  });
});

describe('the history', () => {
  const build = (id: string, finest = 2048, ends = [1024, 2048]) => {
    const m = MACHINES.find((x) => x.id === id)!;
    const h = new History(m.code, m.pace, m.most, finest, ends);
    while (!h.ready) h.work(1000);
    return h;
  };
  /** The step at which each asked-for line should be: when the plain machine first turns round after n × n steps */
  const turns = (c: string, lines: number[]) => lines.map((n) => {
    let [before, last] = [0, 0], found = 0;
    plain(c, n * n + 40_000, (step, _, at) => {
      const way = at - last;
      if (!found && step > n * n && step > 1 && way === -before) found = step;
      [before, last] = [way, at];
    });
    return found;
  });

  it('draws the line it says: the first turn after n × n steps', () => {
    const lines = [1, 2, 3, 10, 101, 640, 1500];
    for (const id of ['5', 'open']) {
      const h = build(id, 256, []);
      expect(lines.map((n) => h.stepOf(n))).toEqual(turns(h.code, lines));
      // Never later than the next square, so no line is missing or drawn twice
      for (let n = 1; n < h.lines; n++) { expect(h.stepOf(n)).toBeGreaterThan(n * n); expect(h.stepOf(n)).toBeLessThanOrEqual((n + 1) ** 2); }
    }
    expect(build('4', 256, []).stepOf(40)).toBe(40);
  }, 30_000);

  it('has 6,868 lines for the champion, and the last is the row on which it stops', () => {
    const h = build('5', 256, []);
    expect([h.lines, h.stepOf(h.lines)]).toEqual([6868, 47_176_870]);
    expect(h.lineOf(h.stepOf(1234))).toBe(1234);
    expect(h.lineOf(h.stepOf(1234) + 1)).toBeGreaterThan(1234);
  });

  it('keeps true moments: every line is the row of a fresh run up to its step', () => {
    for (const id of ['4', '5', 'open']) {
      const h = build(id);
      for (const s of h.sheets) {
        for (const r of [0, 1, 2, 9, 107, 500, 1023, 2047, 5000]) {
          if (r >= s.lines) continue;
          const lit = litOf(plain(h.code, h.stepOf(r)).lamps);
          const row = s.data.subarray(r * s.columns * 2, (r + 1) * s.columns * 2);
          const total = row.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
          // Each texel is the share of its lamps that are lit, to the nearest 1/255
          expect(Math.abs((total * s.each) / 255 - lit.length)).toBeLessThan(0.002 * s.columns * s.each + 0.01);
          if (s.each === 1) lit.forEach((i) => expect(row[(i - s.from) * 2]).toBe(255));
        }
      }
    }
  }, 60_000);

  it('goes to any step exactly, forwards or back', () => {
    const h = build('5', 256, []);
    for (const step of [3_000_000, 17, 0, 2_999_999, 1_234_567]) {
      h.seek(step);
      const p = plain(h.code, step);
      expect([h.walker.steps, h.walker.at, h.walker.ones]).toEqual([step, p.at, p.ones]);
      expect(litIn(h.walker)).toEqual(litOf(p.lamps));
    }
    h.seek(h.last);
    expect([h.last, h.stops, h.walker.stopped, h.walker.ones]).toEqual([47_176_870, true, true, 4098]);
  }, 30_000);

  it('has nothing to say about a machine that is still running', () => {
    const h = build('open', 256, []);
    expect([h.last, h.stops]).toEqual([LONG, false]);
  });

  it('evens out one lamp in three, which would otherwise shimmer', () => {
    const w = walk(code('5'), 47_176_870);
    for (const each of [2, 4, 8]) {
      const row = new Uint8Array(2 * 200);
      writeRow(w, { from: -9000, each }, 200, row);
      expect(new Set(row.filter((_, i) => i % 2 === 0))).toEqual(new Set([85]));
    }
  });

  it('stops at a lamp it is asked to look for', () => {
    const w = walk(code('5'), 1e6);
    w.run(1e5, -1500, -1);
    expect(w.at).toBe(-1500);
    expect(w.steps).toBeLessThan(1.1e6);
  });
});

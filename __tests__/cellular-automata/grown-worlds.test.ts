import { describe, expect, it } from 'vitest';
import { CREATURE, CREATURE_RULE, creature, fateOf, newSmooth, quarterTurns, stamp, stepSmooth, weigh } from '@/lib/cellular-automata/lenia';
import { BOARD, CHANNELS, difference, growTissue, newTissue, plantSeed, stepTissue, unpack, unpackDrawing, wound } from '@/lib/cellular-automata/nca';
import { DRAWINGS, TRAINED } from '@/lib/cellular-automata/nca-weights';
import { mulberry } from '@/lib/cellular-automata/random';
import { BUILDER, COPIER, FIRST, childOfMachine, lineage, lineageByLooking } from '@/lib/cellular-automata/tape';
import { TUNNEL, inShape, serve } from '@/lib/cellular-automata/wind-tunnel';

const butterfly = unpackDrawing(DRAWINGS.butterfly);
const tree = unpackDrawing(DRAWINGS.tree);

describe('shapes that grow', () => {
  it('unpacks four sets of 4,160 numbers and two drawings', () => {
    for (const p of Object.values(TRAINED)) {
      const w = unpack(p);
      expect(w.into.length + w.offset.length + w.out.length).toBe(4160);
      expect([...w.into, ...w.offset, ...w.out].every(Number.isFinite)).toBe(true);
    }
    expect(butterfly).toHaveLength(BOARD * BOARD * 4);
    expect(tree).toHaveLength(BOARD * BOARD * 4);
  });
  it('grows the butterfly from one cell under all three trainings', () => {
    for (const kind of ['grow', 'keep', 'heal'] as const) expect(difference(growTissue(unpack(TRAINED[kind]), BOARD, 90, 5), butterfly), kind).toBeLessThan(0.006);
  });
  it('falls apart if it was only trained to grow', () => {
    expect(difference(growTissue(unpack(TRAINED.grow), BOARD, 400, 5), butterfly)).toBeGreaterThan(0.03);
  });
  it('heals a torn butterfly and a torn tree', () => {
    for (const [kind, picture, close] of [['heal', butterfly, 0.002], ['tree', tree, 0.008]] as const) {
      const w = unpack(TRAINED[kind]);
      const t = growTissue(w, BOARD, 200, 9);
      expect(difference(t, picture), kind).toBeLessThan(close);
      wound(t, 14, 17, 8);
      const torn = difference(t, picture);
      expect(torn, kind).toBeGreaterThan(close * 1.5);
      const random = mulberry(4);
      for (let k = 0; k < 300; k++) stepTissue(t, w, random);
      expect(difference(t, picture), kind).toBeLessThan(close);
    }
  });
  it('makes nothing out of an empty board', () => {
    const t = newTissue(BOARD);
    const random = mulberry(1);
    for (let k = 0; k < 20; k++) stepTissue(t, unpack(TRAINED.heal), random);
    expect(t.cells.every((v) => v === 0)).toBe(true);
    plantSeed(t, 5, 5);
    expect(t.cells[(5 * BOARD + 5) * CHANNELS + 3]).toBe(1);
  });
});

describe('the swimmer', () => {
  it('swims, whichever way it is turned', () => {
    const c = creature();
    expect(c).toHaveLength(CREATURE * CREATURE);
    for (const turns of [0, 1, 2, 3]) expect(fateOf(quarterTurns(c, turns), CREATURE, CREATURE_RULE).fate).toBe('swims');
  });
  it('turns back to itself after four quarter turns', () => {
    expect(quarterTurns(creature(), 4)).toEqual(creature());
  });
  it('keeps its mass for a long time', () => {
    const s = newSmooth(96, 96);
    stamp(s, creature(), CREATURE, 48, 48);
    const before = weigh(s).mass;
    for (let k = 0; k < 600; k++) stepSmooth(s, CREATURE_RULE);
    expect(Math.abs(weigh(s).mass / before - 1)).toBeLessThan(0.05);
  });
});

describe('a machine with a tape', () => {
  const first = { body: FIRST, tape: FIRST };
  const flip = (a: readonly number[], i: number) => a.map((v, k) => (k === i ? 1 - v : v));
  const free = FIRST.findIndex((_, i) => !BUILDER.includes(i) && !COPIER.includes(i));
  it('has children like itself for ever', () => {
    const line = lineage(first, 6);
    expect(line).toHaveLength(7);
    for (const m of line) expect(m).toEqual(first);
  });
  it('does not inherit a scar, and does inherit a change of the tape', () => {
    expect(childOfMachine({ body: flip(FIRST, free), tape: FIRST })!.body).toEqual(FIRST);
    const line = lineage({ body: FIRST, tape: flip(FIRST, free) }, 4);
    expect(line).toHaveLength(5);
    for (const m of line.slice(1)) expect(m.body).toEqual(flip(FIRST, free));
  });
  it('dies out when an organ is missing from the plan, or the tape is not copied', () => {
    expect(lineage({ body: FIRST, tape: flip(FIRST, BUILDER[0]) }, 6)).toHaveLength(2);
    expect(lineage({ body: FIRST, tape: flip(FIRST, COPIER[0]) }, 6)).toHaveLength(3);
    expect(lineage(first, 6, false)).toHaveLength(2);
  });
  it('passes every scar on when it copies by looking', () => {
    for (const m of lineageByLooking(flip(FIRST, free), 4)) expect(m.body).toEqual(flip(FIRST, free));
  });
});

describe('the wind tunnel', () => {
  it('blows round a disc, and answers as a worker would', () => {
    let runner = serve(null, { kind: 'start', speed: 0.3, shape: 'disc', seed: 1, grown: false }).runner;
    expect(serve(null, { kind: 'run', steps: 1 }).frame).toBeNull();
    ({ runner } = serve(runner, { kind: 'wall', x: 400, y: 100, radius: 6, solid: true }));
    const { frame } = serve(runner, { kind: 'run', steps: 60 });
    expect(frame!.step).toBe(60);
    expect(frame!.walls.reduce((a, b) => a + b, 0)).toBeGreaterThan(300);
    const mean = frame!.vx.reduce((a, b) => a + b, 0) / frame!.vx.length;
    expect(mean).toBeGreaterThan(0.2);
    expect(mean).toBeLessThan(0.35);
    expect([...frame!.spin, ...frame!.vy].every(Number.isFinite)).toBe(true);
  });
  it('keeps every obstacle clear of the walls', () => {
    for (const shape of ['disc', 'plate', 'wing'] as const) {
      let n = 0;
      for (let y = 0; y < TUNNEL.height; y++) for (let x = 0; x < TUNNEL.width; x++) if (inShape(shape, x, y)) {
        n++;
        expect(y > 60 && y < TUNNEL.height - 60 && x > 60 && x < 360, shape).toBe(true);
      }
      expect(n, shape).toBeGreaterThan(500);
    }
    expect(inShape('none', 170, 160)).toBe(false);
  });
});

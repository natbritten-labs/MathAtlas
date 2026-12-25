import { describe as suite, expect, it } from 'vitest';
import {
  CUBE_ORDER, FACES, SOLVED, TURN, canBeSolved, doMoves, faults, fromPieces, groupOf, invertMoves, movePerm, movesText, parseMoves, pieceCycles, scramble, toPieces, type Move,
} from '@/lib/group-theory/cube';
import { movePieces, prepare, solve } from '@/lib/group-theory/cube-solver';
import { compose, identity, isIdentity, permOrder, seeded, shuffled } from '@/lib/group-theory/perm';
import { StabiliserChain } from '@/lib/group-theory/chain';

const read = (s: string): Move[] => {
  const r = parseMoves(s);
  if ('error' in r) throw new Error(r.error);
  return r.moves;
};
const order = (s: string) => permOrder(doMoves(read(s)));

suite('the cube', () => {
  it('moves 20 stickers per turn, in five four-cycles', () => {
    for (const f of FACES) {
      expect(TURN[f].filter((v, i) => v !== i)).toHaveLength(20);
      expect(permOrder(TURN[f])).toBe(4);
    }
  });
  it('has known orders for known sequences', () => {
    expect(order("R U R' U'")).toBe(6);
    expect(order('R U')).toBe(105);
    expect(order("R U'")).toBe(63);
    expect(order('R2 U2')).toBe(6);
    // The largest order any position has.
    expect(order("R U2 D' B D'")).toBe(1260);
  });
  it('has 43,252,003,274,489,856,000 positions, by the stabiliser chain and by counting pieces', () => {
    const chain = groupOf(FACES.map((face) => ({ face, quarters: 1 })));
    expect(chain.order).toBe(CUBE_ORDER);
    const f = (n: number): bigint => (n < 2 ? BigInt(1) : BigInt(n) * f(n - 1));
    expect(CUBE_ORDER).toBe((f(8) * BigInt(3) ** BigInt(8) * f(12) * BigInt(2) ** BigInt(12)) / BigInt(12));
    // Five faces are enough.
    expect(groupOf(FACES.slice(0, 5).map((face) => ({ face, quarters: 1 }))).order).toBe(CUBE_ORDER);
    expect(groupOf([{ face: 'U', quarters: 1 }, { face: 'R', quarters: 1 }]).order).toBe(BigInt(73483200));
    expect(groupOf([{ face: 'U', quarters: 2 }, { face: 'R', quarters: 2 }]).order).toBe(BigInt(12));
    // The subgroup of the solver's second phase, and the one made by half-turns alone.
    expect(groupOf([...'UD'].map((face) => ({ face, quarters: 1 }) as Move).concat([...'RLFB'].map((face) => ({ face, quarters: 2 }) as Move))).order).toBe(BigInt(19508428800));
    expect(groupOf(FACES.map((face) => ({ face, quarters: 2 }))).order).toBe(BigInt(663552));
  });
  it('knows which reassembled cubes can be solved', () => {
    const chain = groupOf(FACES.map((face) => ({ face, quarters: 1 })));
    const random = seeded(2);
    let solvable = 0;
    for (let k = 0; k < 240; k++) {
      const q = { cp: shuffled(8, random), co: identity(8).map(() => Math.floor(random() * 3)), ep: shuffled(12, random), eo: identity(12).map(() => Math.floor(random() * 2)) };
      const p = fromPieces(q);
      expect(toPieces(p)).toEqual(q);
      expect(chain.has(p)).toBe(canBeSolved(q));
      if (canBeSolved(q)) solvable++;
      else expect(solve(p)).toBeNull();
    }
    expect(solvable).toBeGreaterThan(8);
    expect(solvable).toBeLessThan(40);
    expect(faults(toPieces(SOLVED)!)).toEqual({ corners: 0, edges: 0, parity: 0 });
  });
  it('moves pieces and stickers alike', () => {
    const random = seeded(9);
    const moves = scramble(random, 30);
    let q = toPieces(SOLVED)!;
    for (const m of moves) q = movePieces(q, FACES.indexOf(m.face) * 3 + m.quarters - 1);
    expect(q).toEqual(toPieces(doMoves(moves)));
    expect(isIdentity(doMoves([...moves, ...invertMoves(moves)]))).toBe(true);
  });
  it('sees what a commutator disturbs', () => {
    const c = pieceCycles(doMoves(read("R U R' U'")));
    expect([c.corners.map((x) => x.length), c.edges.map((x) => x.length), c.order]).toEqual([[2, 2], [3], 6]);
    // One corner cycle of three and nothing else.
    const n = pieceCycles(doMoves(read("R U' L' U R' U' L U")));
    expect([n.corners.map((x) => x.length), n.edges, n.twisted, n.flipped, n.order]).toEqual([[3], [], [], [], 3]);
  });
  it('reads moves, or says what is wrong', () => {
    expect(movesText(read("R U2 R’ F3"))).toBe('R U2 R′ F′');
    expect(parseMoves('')).toEqual({ moves: [] });
    for (const bad of ['r', 'X', 'R4', "'", 'R U '.repeat(40)]) expect(parseMoves(bad), bad).toHaveProperty('error');
  });
});

suite('the two-phase solver', () => {
  it('solves scrambles in a short number of moves', () => {
    prepare();
    const random = seeded(4);
    const chain = new StabiliserChain(48, FACES.map((f) => TURN[f]));
    const lengths: number[] = [];
    for (let k = 0; k < 25; k++) {
      const p = k % 2 ? doMoves(scramble(random)) : chain.random(random);
      const s = solve(p, 60_000)!;
      expect(isIdentity(compose(p, doMoves(s.moves)))).toBe(true);
      // The first phase ends in the subgroup of the second.
      expect(s.moves.slice(s.split).every((m) => 'UD'.includes(m.face) || m.quarters === 2)).toBe(true);
      lengths.push(s.moves.length);
    }
    expect(Math.max(...lengths)).toBeLessThanOrEqual(26);
  });
  it('finds one move for one move, and none for a solved cube', () => {
    expect(solve(SOLVED)!.moves).toEqual([]);
    for (const face of FACES) expect(solve(movePerm({ face, quarters: 1 }))!.moves).toEqual([{ face, quarters: 3 }]);
  });
});

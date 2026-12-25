import { describe, expect, it } from 'vitest';
import { ChosenTurns, listOut } from '@/components/GroupTheory/CubePuzzle/ChosenTurns';
import { CommutatorLab, wrapped } from '@/components/GroupTheory/CubePuzzle/CommutatorLab';
import { CubePuzzle } from '@/components/GroupTheory/CubePuzzle/CubePuzzle';
import { TakenApart, atRandom } from '@/components/GroupTheory/CubePuzzle/TakenApart';
import { asFarAsItGoes, remainder } from '@/lib/group-theory/tasks';
import { canBeSolved, doMoves, faults, fromPieces, groupOf, movePerm, parseMoves, pieceCycles, toPieces, type Move } from '@/lib/group-theory/cube';
import { compose, samePerm, seeded } from '@/lib/group-theory/perm';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: the cube puzzle', { CubePuzzle, CommutatorLab, ChosenTurns, TakenApart });

const read = (s: string) => (parseMoves(s) as { moves: Move[] }).moves;

describe('the cube puzzle', () => {
  it('commutators do what the presets say, and setting up changes only which pieces', () => {
    const kind = (g: string, x: string, y: string) => {
      const c = pieceCycles(doMoves(wrapped(read(g), read(x), read(y))));
      return [c.corners.map((k) => k.length), c.edges.map((k) => k.length), c.twisted.length, c.flipped.length];
    };
    for (const g of ['', 'F', 'L D2 B']) {
      expect(kind(g, "R' D R", 'U')).toEqual([[3], [], 0, 0]);
      expect(kind(g, "R L' F R' L", 'U2')).toEqual([[], [3], 0, 0]);
      expect(kind(g, "R' D R F D F'", 'U')).toEqual([[], [], 2, 0]);
      expect(kind(g, 'R', 'L')).toEqual([[], [], 0, 0]);
    }
  });
  it('lists small groups in full', () => {
    for (const s of ['U2 R2', 'U', 'U D', 'U2 D2 R2 L2']) {
      const gens = read(s);
      expect(BigInt(listOut(gens.map(movePerm)).depth.length)).toBe(groupOf(gens).order);
    }
  });
  it('a cube put together at random can be brought down to its faults and no further', () => {
    const r = seeded(11);
    for (let k = 0; k < 14; k++) {
      const q = atRandom(r);
      const p = fromPieces(q);
      const rest = remainder(q);
      expect(faults(toPieces(rest)!)).toEqual(faults(q));
      const s = asFarAsItGoes(p, 30_000)!;
      expect(s).not.toBeNull();
      expect(samePerm(compose(p, doMoves(s.moves)), rest)).toBe(true);
      expect(canBeSolved(q)).toBe(rest.every((v, i) => v === i));
    }
  });
});

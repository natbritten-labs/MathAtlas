import { describe, expect, it } from 'vitest';
import { boxOf, claimOf, createTally, depth, rowPieces, runFrom, TILE, type Layout, type Piece } from '@/lib/proofs/dominoes';
import { filmOf, lineFall, PLACE, reaches } from '@/lib/proofs/dominoFall';
import { checkSumFormula, evaluate, formatRational, parseExpression } from '@/lib/proofs/inductionAlgebra';
import { runDominoes, SUM_PRESETS } from '@/lib/proofs/induction';

const FLAT = Math.PI / 2;
const pieces = (layout: Layout, rows: number): Piece[] => Array.from({ length: rows }, (_, n) => [...rowPieces(layout, n)]).flat();

describe('the layout and its sums', () => {
  it('counts the nth odd number in the nth L, and a square in the first n', () => {
    const tally = createTally('odds');
    let sum = 0;
    for (let n = 1; n <= 300; n++) {
      sum += 2 * n - 1;
      expect(tally.size(n - 1)).toBe(2 * n - 1);
      expect(tally.total(n)).toBe(sum);
      expect(tally.total(n)).toBe(n * n);
      expect(tally.total(n) - tally.total(n - 1)).toBe((n - 1) + (n - 1) + 1);
    }
  });

  it('agrees with the closed formulas of the lesson', () => {
    for (const [layout, id] of [['odds', 'odds'], ['triangle', 'naturals']] as const) {
      const closed = parseExpression(SUM_PRESETS.find((p) => p.id === id)!.closed);
      if (!closed.ok) throw new Error(closed.error);
      const tally = createTally(layout);
      for (const n of [1, 2, 5, 40, 173]) expect(String(tally.total(n))).toBe(formatRational(evaluate(closed.expr, n)));
    }
  });

  it('covers every square of the board once when the Ls have fallen', () => {
    const seen = new Set(pieces('odds', 12).map((p) => {
      const { middle } = boxOf('odds', p, FLAT, 1);
      return `${Math.floor(middle[0])},${Math.floor(middle[2])}`;
    }));
    expect(seen.size).toBe(144);
    for (let u = 0; u < 12; u++) for (let v = 0; v < 12; v++) expect(seen.has(`${u},${v}`)).toBe(true);
  });
});

describe('no two dominoes share a place', () => {
  for (const layout of ['odds', 'triangle'] as const) for (const [name, angle] of [['standing', 0], ['fallen', FLAT]] as const) for (const pitch of [1, 1.03, 1.16]) {
    it(`${layout}, ${name}, rows ${pitch} apart`, () => {
      const boxes = pieces(layout, 6).map((p) => boxOf(layout, p, angle, pitch));
      let worst = -Infinity;
      for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) worst = Math.max(worst, depth(boxes[i], boxes[j]));
      expect(worst).toBeLessThan(1e-9);
    });
  }

  it('nor while the wave goes through them', () => {
    for (const layout of ['odds', 'triangle'] as const) {
      const film = filmOf(layout, 1);
      let worst = 0;
      const all = pieces(layout, 9);
      for (let t = 0; t < 0.9; t += 0.004) {
        const boxes = all.map((p) => boxOf(layout, p, p.arm === 'corner' ? film.corner(p.row, t, false) : film.arm(p.row, t, false), 1));
        for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) if (Math.abs(all[i].row - all[j].row) < 2 && Math.hypot(boxes[i].middle[0] - boxes[j].middle[0], boxes[i].middle[2] - boxes[j].middle[2]) < 1.9) worst = Math.max(worst, depth(boxes[i], boxes[j]));
      }
      expect(worst).toBeLessThan(1e-3);
    }
  });
});

describe('the fall', () => {
  // J. M. J. van Leeuwen, arXiv:physics/0401018, Table 1, frictionless column, thickness 0.179 of the height
  it.each([[0.2, 1.95534], [0.4, 1.74231], [0.6, 1.62447], [0.8, 1.53779], [0.9, 1.47984]])('runs at the published speed for a gap of %s', (gap, speed) => {
    const shape = { tall: 1, thick: 0.179, pitch: gap + 0.179 };
    const count = 40;
    const { starts } = lineFall(shape, count, 32 * shape.pitch / speed + 3, 1, 0.5, 1 / 1500);
    const measured = (10 * shape.pitch) / (starts[30] - starts[20]);
    expect(Math.abs(measured / speed - 1)).toBeLessThan(0.03);
  });

  it('never gains energy', () => {
    const { energy } = lineFall({ tall: TILE.tall, thick: TILE.thick, pitch: 1 }, 12, 1.2, 9.81 / PLACE, 4);
    let rise = 0;
    for (let k = 1; k < energy.length; k++) rise = Math.max(rise, energy[k] - energy[k - 1]);
    expect(rise).toBeLessThan(2e-3 * energy[0]);
  });

  it('a slab tips only when its weight has passed its edge', () => {
    const shape = { tall: TILE.tall, thick: TILE.thick, pitch: 2 };
    const at = (push: number) => lineFall(shape, 1, 1.5, 9.81 / PLACE, push).angles[0].at(-1)!;
    // Energy needed to lift the middle over the edge
    const inertia = (TILE.tall ** 2 + TILE.thick ** 2) / 3;
    const need = Math.sqrt((9.81 / PLACE) * (Math.hypot(TILE.tall, TILE.thick) - TILE.tall) / inertia);
    expect(at(need * 0.9)).toBeLessThan(0.11);
    expect(at(need * 1.1)).toBeCloseTo(FLAT, 5);
  });

  it('reaches the next row for the gaps on offer and not for the wide one', () => {
    for (const layout of ['odds', 'triangle'] as const) {
      for (const pitch of [1, 1.03]) {
        const film = filmOf(layout, pitch);
        expect(film.reaches).toBe(true);
        // The geometry says the same: a next row that stayed upright would be run into
        expect(rowPiecesHit(layout, pitch)).toBe(true);
        for (let m = 0; m < 200; m++) expect(film.arm(m, film.start(m) + 0.6, false)).toBeCloseTo(FLAT, 2);
      }
      expect(filmOf(layout, 1.16).reaches).toBe(false);
      expect(rowPiecesHit(layout, 1.16)).toBe(false);
    }
    expect(reaches({ tall: 1, thick: 0.1, pitch: 1.11 })).toBe(false);
  });
});

/** Is every domino of row 3 run into by some domino of row 2, or by one of its own row that is? */
function rowPiecesHit(layout: Layout, pitch: number): boolean {
  const before = [...rowPieces(layout, 2)];
  const own = [...rowPieces(layout, 3)];
  const sweep = (by: Piece, other: Piece) => {
    for (let a = 0; a <= FLAT; a += 0.01) if (depth(boxOf(layout, by, a, pitch), boxOf(layout, other, 0, pitch)) > 1e-6) return true;
    return false;
  };
  const struck = new Set(own.filter((p) => before.some((b) => sweep(b, p))));
  return own.every((p) => struck.has(p) || [...struck].some((q) => sweep(q, p)));
}

describe('which rows fall', () => {
  /** The same question, answered one row at a time */
  const slowly = (start: number, reach: boolean, blocked: Set<number>, rows: number) => {
    const down = new Set<number>();
    for (let n = start; n < rows && !blocked.has(n) && (n === start || (reach && down.has(n - 1))); n++) down.add(n);
    return down;
  };
  it('exactly those from the pushed one on, up to a missing row', () => {
    for (let start = 0; start < 12; start++) for (const reach of [true, false]) for (const blocked of [[], [7], [3, 9], [0]]) {
      const run = runFrom(start, reach, blocked);
      const down = slowly(start, reach, new Set(blocked), 40);
      for (let n = 0; n < 40; n++) expect(!!run && n >= run.from && n < (run.to ?? Infinity), `${start} ${reach} ${blocked} ${n}`).toBe(down.has(n));
    }
  });

  it('agrees with the rows of dominoes in the lesson', () => {
    const lesson = runDominoes('factorial-beats-power', { b: 2, p: 2, tenths: 0 }, 4, 30);
    const run = runFrom(4, true, [])!;
    lesson.fallen.forEach((down, n) => expect(down).toBe(n >= run.from));
  });

  it('rows far out fall when a full calculation of the whole line says so', () => {
    const film = filmOf('odds', 1);
    const whole = lineFall({ tall: TILE.tall, thick: TILE.thick, pitch: 1 }, 60, 3.6, 9.81 / PLACE, 4);
    for (const m of [5, 20, 35, 50]) expect(Math.abs(film.start(m) - whole.starts[m])).toBeLessThan(0.1 * film.beat);
    // The speed told on the card, in metres a second
    expect(PLACE / film.beat).toBeCloseTo(1.03, 2);
  });

  it('the far picture follows the same clock as the near one', () => {
    const film = filmOf('odds', 1);
    for (const time of [1, 5, 30]) {
      const front = Array.from({ length: 2000 }, (_, m) => m).findIndex((m) => film.arm(m, time, false) === 0);
      const byBeat = (time - film.start(40)) / film.beat + 40;
      expect(Math.abs(front - byBeat)).toBeLessThan(1.5);
    }
  });
});

describe('the claims', () => {
  it('have the verdicts of the lesson', () => {
    for (const id of ['odds', 'naturals', 'base-fails'] as const) {
      const preset = SUM_PRESETS.find((p) => p.id === id)!;
      const [term, closed] = [parseExpression(preset.summand), parseExpression(preset.closed)];
      if (!term.ok || !closed.ok) throw new Error(id);
      const check = checkSumFormula(term.expr, closed.expr, preset.start);
      expect(claimOf(id)).toMatchObject({ first: check.firstFailure !== 1, step: check.stepHolds });
    }
    expect(claimOf('odds')).toMatchObject({ first: true, step: true, layout: 'odds' });
    expect(claimOf('base-fails')).toMatchObject({ first: false, step: true });
  });
});

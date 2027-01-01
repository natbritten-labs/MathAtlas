import { describe, expect, it } from 'vitest';
import { competitiveOutcome, monopolyOutcome, monopolyProfit } from '@/lib/firms-and-markets/monopoly';
import { cartelCheat, cournotEquilibrium, cournotPath } from '@/lib/firms-and-markets/oligopoly';
import {
  basinLevel, bestAnswer, BRIM, commonHill, crowd, duel, goldenBalls, jetHeight, MOST_SPRINGS, nextAnswer, overflow,
  priceAtLevel, profitOf, shareOfCompetition, SPRING_MARKET as M, sum, totalAtLevel, type Turn,
} from '@/lib/firms-and-markets/springs';

const OWNERS = Array.from({ length: MOST_SPRINGS }, (_, i) => i + 1);
/** Profit from first principles, without the library */
const gain = (own: number, rivals: number, c = 20) => own * Math.max(0, 100 - own - rivals) - c * own;
const play = (start: number[], turns: Turn[]) => turns.reduce((q, { owner, amount }) => { q[owner] = amount; return q; }, [...start]);

/** Answers in turn until nobody wants to move by more than `near` */
function settle(start: number[], held = -1, near = 1e-9) {
  const q = [...start];
  let last = q.length - 1;
  for (let count = 0; count < 20000; count++) {
    const next = nextAnswer(M, q, last, held, near);
    if (!next) return { q, count };
    q[(last = next.owner)] = next.amount;
  }
  throw new Error('did not settle');
}

describe('Cournot’s springs', () => {
  it('finds the best amount that a search over every amount finds', () => {
    for (const rivals of [0, 13, 26.7, 40, 66, 79, 95]) {
      let [best, most] = [0, -Infinity];
      for (let q = 0; q <= 100; q += 0.001) { const g = gain(q, rivals); if (g > most) [best, most] = [q, g]; }
      expect(Math.abs(bestAnswer(M, [5, rivals], 0) - best)).toBeLessThan(0.0011);
    }
  });

  it('gives one owner the lesson’s monopoly: 40 at $60, for $1,600', () => {
    const q = settle([3]).q;
    const lesson = monopolyOutcome({ ...M, d: 0 });
    expect(q[0]).toBeCloseTo(lesson.quantity, 9);
    expect(q[0]).toBe(40);
    expect(priceAtLevel(M, basinLevel(40))).toBeCloseTo(60, 9);
    expect(profitOf(M, q, 0)).toBeCloseTo(monopolyProfit({ ...M, d: 0 }, 40), 9);
    expect(profitOf(M, q, 0)).toBe(1600);
  });

  it('settles when owners answer in turn, for every number of springs and from rough starts', () => {
    for (const n of OWNERS) for (const start of [OWNERS.slice(0, n).map(() => 0), OWNERS.slice(0, n).map((i) => (i * 37) % 61)]) {
      const { q } = settle(start);
      for (const amount of q) expect(amount).toBeCloseTo(80 / (n + 1), 5);
      expect(sum(q)).toBeCloseTo(cournotEquilibrium(M, n).total, 5);
    }
  });

  it('would not settle for three or more if all answered at once', () => {
    const swing = (n: number) => {
      let q = Array.from({ length: n }, () => 80 / (n + 1) + 0.01);
      for (let k = 0; k < 8; k++) q = q.map((_, i) => bestAnswer(M, q, i));
      return Math.abs(q[0] - 80 / (n + 1));
    };
    expect(swing(2)).toBeLessThan(0.001);
    expect(swing(3)).toBeCloseTo(0.01, 9);
    for (const n of [4, 12, 24]) expect(swing(n)).toBeGreaterThan(0.2);
  });

  it('leaves no owner anything to gain by changing alone', () => {
    for (const n of OWNERS) {
      const q = 80 / (n + 1);
      const now = gain(q, (n - 1) * q);
      for (let other = 0; other <= 100; other += 0.05) expect(gain(other, (n - 1) * q)).toBeLessThanOrEqual(now + 1e-9);
      expect(cournotEquilibrium(M, n).profitPerFirm).toBeCloseTo(now, 8);
    }
  });

  it('climbs one hill, which changes by as much as the profit of whoever moves', () => {
    const q = [22, 9, 14, 3];
    for (let i = 0; i < 4; i++) {
      const to = q.map((v, k) => (k === i ? v + 6.5 : v));
      expect(commonHill(M, to) - commonHill(M, q)).toBeCloseTo(profitOf(M, to, i) - profitOf(M, q, i), 9);
    }
  });

  it('answers an owner who will not move, and the rest settle round that amount', () => {
    for (const n of [2, 5, 12, 24]) for (const mine of [0, 10, 55]) {
      const { q } = settle(Array.from({ length: n }, (_, i) => (i === 1 ? mine : 7)), 1);
      expect(q[1]).toBe(mine);
      for (let i = 0; i < n; i++) if (i !== 1) expect(q[i]).toBeCloseTo((80 - mine) / n, 5);
    }
  });

  it('sells n/(n + 1) of the competitive amount, and the price sinks to the cost without reaching it', () => {
    const competitive = competitiveOutcome({ ...M, d: 0 }).quantity;
    let price = Infinity;
    for (const n of OWNERS) {
      const eq = cournotEquilibrium(M, n);
      expect(shareOfCompetition(M, n)).toBeCloseTo(n / (n + 1), 12);
      expect(eq.total / competitive).toBeCloseTo(n / (n + 1), 12);
      expect(eq.price).toBeLessThan(price);
      expect(eq.price).toBeGreaterThan(20);
      price = eq.price;
    }
    expect(competitive - cournotEquilibrium(M, 1e6).total).toBeLessThan(1e-4);
  });

  it('tempts one owner to leave an agreement', () => {
    for (const n of OWNERS.slice(1)) {
      const { quota, quotaProfit, cheatQuantity, cheatProfit } = cartelCheat(M, n);
      const q = Array.from({ length: n }, () => quota);
      expect(sum(q)).toBeCloseTo(40, 9);
      expect(quotaProfit).toBeCloseTo(1600 / n, 9);
      expect(cheatQuantity).toBeCloseTo(bestAnswer(M, q, 0), 12);
      expect(cheatProfit).toBeCloseTo(gain(cheatQuantity, 40 - quota), 9);
      expect(cheatProfit).toBeGreaterThan(quotaProfit);
      expect(quotaProfit).toBeGreaterThanOrEqual(cournotEquilibrium(M, n).profitPerFirm);
    }
  });
});

describe('the opening', () => {
  const two = duel(M, 10, 0.8, 9);
  it('lets two owners take the turns of the lesson’s zig-zag', () => {
    const path = cournotPath(M, [0, 40], 9);
    const q = [40, 0];
    two.forEach(({ owner, amount }, k) => {
      q[owner] = amount;
      expect(q[0]).toBeCloseTo(path[k + 1][1], 12);
      expect(q[1]).toBeCloseTo(path[k + 1][0], 12);
    });
    const steps = two.slice(2).map(({ amount }, k) => Math.abs(amount - two[k].amount));
    steps.slice(1).forEach((s, k) => expect(s).toBeLessThan(steps[k]));
  });

  it('ends with twelve springs at 80/13 each, over the brim', () => {
    const turns = crowd(M, play([40, 0], two), 12, 20, 27);
    const q = play([40, 0], [...two, ...turns]);
    expect(q).toHaveLength(12);
    for (const amount of q) expect(Math.abs(amount - 80 / 13)).toBeLessThan(0.1);
    expect(sum(q)).toBeCloseTo((80 * 12) / 13, 1);
    expect(overflow(sum(q))).toBeGreaterThan(3);
    expect(turns[turns.length - 1].at).toBeLessThan(27 + 6); // settled before the visitor takes over
    turns.slice(1).forEach((t, k) => expect(t.at).toBeGreaterThanOrEqual(turns[k].at));
    // Each newcomer lowers the others and raises the whole
    let before = 80 * (2 / 3);
    for (let n = 3; n <= 12; n++) {
      const open = play([40, 0], [...two, ...turns.filter((t) => t.at < 20 + (n - 2) * 0.7 - 1e-9)]);
      expect(sum(open)).toBeGreaterThan(before);
      before = sum(open);
    }
  });
});

describe('the picture', () => {
  it('draws amounts and totals in proportion, and hangs the price on the level', () => {
    expect(jetHeight(30) / jetHeight(10)).toBeCloseTo(3, 12);
    for (const n of OWNERS) {
      const { total, price } = cournotEquilibrium(M, n);
      expect(totalAtLevel(basinLevel(total))).toBeCloseTo(total, 12);
      expect(priceAtLevel(M, basinLevel(total))).toBeCloseTo(price, 10);
      expect(overflow(total) > 1e-9).toBe(n > 7); // seven springs fill it exactly to the brim
    }
    expect(cournotEquilibrium(M, 7).total).toBeCloseTo(BRIM, 9);
  });

  it('floats a golden ball for every ten dollars of profit', () => {
    expect(goldenBalls(1600)).toBe(160);
    expect(goldenBalls(profitOf(M, [26, 27], 0))).toBeCloseTo(gain(26, 27) / 10, 12);
    expect(goldenBalls(-5)).toBe(0);
  });
});

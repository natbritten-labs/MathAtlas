import { describe, expect, it } from 'vitest';
import { contagionPoint, type Network } from '@/lib/bubbles-and-panics/contagion';
import {
  BANKS, CUSHIONS, cushionsLeft, failuresAfter, FIRST, LINKS, liquidHeight, RISK, sheet, systems,
} from '@/lib/bubbles-and-panics/glass-banks';
import { createShow } from '@/components/BubblesAndPanics/Room/show';

const nets = systems();
const at = (links: number) => nets[LINKS.indexOf(links as (typeof LINKS)[number])];
const sizes = (links: number, cushion = 0.04) => failuresAfter(at(links), [], FIRST, sheet(cushion)).map((r) => r.length);

/**
 * The cascade again, written another way: a queue of failures, each of which
 * is charged to its lenders in whole hundredths of a percent of a loan book.
 * Returns the round in which each bank fails, or −1.
 */
function byQueue(net: Network, bank: number, cushion: number): number[] {
  const lenders: number[][] = Array.from({ length: net.n }, () => []);
  net.lends.forEach((loans, i) => loans.forEach((j) => lenders[j].push(i)));
  const lost = new Array<number>(net.n).fill(0);
  const round = new Array<number>(net.n).fill(-1);
  round[bank] = 0;
  let wave = [bank];
  for (let r = 1; wave.length; r++) {
    for (const b of wave) for (const l of lenders[b]) lost[l]++;
    // 20% · lost / loans > cushion, in whole numbers
    wave = lost.flatMap((k, i) => (round[i] < 0 && 20 * k > Math.round(100 * cushion) * net.lends[i].length ? [i] : []));
    for (const b of wave) round[b] = r;
  }
  return round;
}

describe('the glass banks', () => {
  it('fail in the same rounds by a separate method, whoever goes first', () => {
    for (const net of nets) for (const c of CUSHIONS) for (let bank = 0; bank < BANKS; bank += 7) {
      const round = new Array<number>(BANKS).fill(-1);
      failuresAfter(net, [], bank, sheet(c)).forEach((r, k) => r.forEach((b) => { round[b] = k; }));
      expect(round).toEqual(byQueue(net, bank, c));
    }
  });

  it('only fail through a loan to a bank that went in the round before, and when their cushion is gone', () => {
    for (const net of nets) for (const c of CUSHIONS) {
      const rounds = failuresAfter(net, [], FIRST, sheet(c));
      const gone = new Set<number>();
      rounds.forEach((round, k) => {
        const left = cushionsLeft(net, gone, sheet(c));
        if (k) {
          for (const b of round) {
            expect(net.lends[b].some((j) => rounds[k - 1].includes(j))).toBe(true);
            expect(left[b]).toBeLessThan(-1e-12);
          }
          // and nobody else has run out
          expect(left.filter((x, b) => x < -1e-12 && !gone.has(b))).toHaveLength(round.length);
        }
        for (const b of round) gone.add(b);
      });
    }
  });

  it('lose a fifth of their assets divided by the number of loans, for each loan lost', () => {
    const net: Network = { n: 6, lends: [[1, 2, 3, 4, 5], [], [], [], [], []] };
    expect(cushionsLeft(net, new Set([3]), sheet(0.05))[0]).toBeCloseTo(0.01, 12);
    expect(cushionsLeft(net, new Set([1, 3]), sheet(0.05))[0]).toBeCloseTo(-0.03, 12);
    expect(cushionsLeft(net, new Set([3]), sheet(0.05))[1]).toBe(0.05);
  });

  it('go on from where a cascade stands when another bank is knocked out', () => {
    const net = at(1);
    const first = failuresAfter(net, [], FIRST, sheet(0.04)).flat();
    const other = net.lends.findIndex((_, i) => !first.includes(i));
    const both = [...first, ...failuresAfter(net, first, other, sheet(0.04)).flat()];
    expect(new Set(both).size).toBe(both.length);
    expect(cushionsLeft(net, new Set(both), sheet(0.04)).every((x, i) => x >= -1e-12 || both.includes(i))).toBe(true);
  });

  it('keep every loan when more are added, and average the number promised', () => {
    nets.forEach((net, k) => {
      if (k) nets[k - 1].lends.forEach((loans, i) => loans.forEach((j) => expect(net.lends[i]).toContain(j)));
      expect(Math.abs(net.lends.flat().length / BANKS / LINKS[k] - 1)).toBeLessThan(0.2);
    });
  });

  it('do what the opening says', () => {
    expect(BANKS).toBe(120);
    expect(sizes(1)).toEqual([1, 2, 2, 1]);
    expect(sizes(3)).toEqual([1, 4, 14, 25, 40, 23, 7, 1]);
    expect(sizes(3).reduce((a, b) => a + b) - 1).toBe(114);
    expect(sizes(6).reduce((a, b) => a + b)).toBe(120);
    expect(sizes(7)).toEqual([1]);
  });

  it.each(CUSHIONS)('have the risk that the simulations give with a cushion of %s', (c) => {
    LINKS.forEach((z, k) => {
      const { frequency, extent } = contagionPoint(BANKS, z, 1000, sheet(c), 7);
      expect(RISK[c][k]).toEqual([Math.round(frequency * 1000), Math.round(extent * 100)]);
    });
  }, 30000);

  it('hold oil in proportion to their capital', () => {
    for (const share of [0, 0.1, 0.24, 0.5, 0.9, 1]) {
      const top = liquidHeight(share);
      let volume = 0;
      const steps = 4000;
      for (let k = 0; k < steps; k++) { const y = -1 + ((top + 1) * (k + 0.5)) / steps; volume += (1 - y * y) * ((top + 1) / steps); }
      expect(volume / (4 / 3)).toBeCloseTo(share, 5);
    }
  });
});

describe('the show', () => {
  it('breaks exactly the banks the model says, and hangs them all again', () => {
    const show = createShow();
    show.banks.forEach((_, i) => show.blow(i, -5));
    show.setLinks(LINKS.indexOf(3));
    const run = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) show.advance(0.05); };
    run(5);
    const doomed = new Set(show.shock(FIRST).flat());
    while (show.busy) show.advance(0.05);
    expect(new Set(show.banks.flatMap((b, i) => (b.standing ? [] : [i])))).toEqual(doomed);
    run(1.5);
    const left = cushionsLeft(at(3), doomed, sheet(0.04));
    show.banks.forEach((b, i) => { if (b.standing) expect(b.oil).toBeCloseTo(left[i], 6); });
    show.mend();
    run(9);
    expect(show.banks.every((b) => b.standing && Math.abs(b.oil - 0.04) < 1e-9)).toBe(true);
  });
});

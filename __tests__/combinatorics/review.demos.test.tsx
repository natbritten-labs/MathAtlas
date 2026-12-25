import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { elbowOf } from '@/components/Combinatorics/Juggling/figure';
import { RiffleShuffle } from '@/components/Combinatorics/Permutations/RiffleShuffle';
import { ForbiddenSquares } from '@/components/Combinatorics/InclusionExclusion/ForbiddenSquares';
import { OddMeetsDistinct } from '@/components/Combinatorics/Partitions/OddMeetsDistinct';
import { ChoiceTree } from '@/components/Combinatorics/Principles/ChoiceTree';
import { NoThreeInLine } from '@/components/Combinatorics/Extremes/NoThreeInLine';
import { RanksInFive } from '@/components/Combinatorics/Partitions/RanksInFive';
import { StarsAndBarsDemo } from '@/components/Combinatorics/Identities/StarsAndBarsDemo';
import { pullTo, allWords } from '@/lib/combinatorics/catalan';
import { aztecCount, direction, emptyAztec, shuffleStep, turnMany, type Aztec } from '@/lib/combinatorics/dominoes';
import { makeRng } from '@/lib/combinatorics/random';
import { installBrowser } from './browser';

beforeAll(installBrowser);
afterEach(cleanup);

const text = () => document.body.textContent ?? '';
const button = (name: RegExp) => screen.getAllByRole('button', { name })[0];

/** How often the dominoes cover each square of the board. */
const cover = ({ order, tiles }: Aztec) => {
  const s = 2 * order;
  const seen = new Array<number>(s * s).fill(0);
  tiles.forEach((code, i) => {
    if (!code) return;
    seen[i]++;
    seen[i + (direction(code) <= 2 ? 1 : s)]++;
  });
  return seen;
};

describe('large random tilings', () => {
  it('stay tilings of the same diamond after many turns, and leave the old one alone', () => {
    const rng = makeRng(5);
    let a = emptyAztec();
    while (a.order < 30) a = shuffleStep(a, rng);
    const before = a.tiles.join();
    const b = turnMany(a, 5000, rng);
    expect(a.tiles.join()).toBe(before);
    expect(b.tiles.join()).not.toBe(before);
    expect(cover(b)).toEqual(cover(a));
    expect(Math.max(...cover(b))).toBe(1);
    expect(cover(b).reduce((x, y) => x + y)).toBe(2 * 30 * 31);
    expect(aztecCount(3)).toBe(BigInt(64));
  });
});

describe('pulling a mountain path', () => {
  it('always gives a path that starts and ends on the ground and never dips below it', () => {
    for (const w of allWords(5)) for (let i = 0; i <= 10; i++) for (let h = -2; h <= 8; h++) {
      const next = pullTo(w, i, h);
      let y = 0;
      for (const up of next) {
        y += up ? 1 : -1;
        expect(y).toBeGreaterThanOrEqual(0);
      }
      expect(next.length).toBe(10);
      expect(y).toBe(0);
    }
  });
});

describe('the figure that juggles', () => {
  it('keeps both arm bones the same length wherever the hand is within reach', () => {
    for (const side of [-1, 1] as const) for (const [dx, dy] of [[0, 0.3], [0.12, 0.28], [-0.15, 0.2], [0.25, 0.1]]) {
      const shoulder: [number, number] = [side * 0.2, 0];
      const hand: [number, number] = [shoulder[0] + dx, shoulder[1] + dy];
      const e = elbowOf(shoulder, hand, side);
      expect(Math.hypot(e[0] - shoulder[0], e[1] - shoulder[1])).toBeCloseTo(0.235, 6);
      expect(Math.hypot(e[0] - hand[0], e[1] - hand[1])).toBeCloseTo(0.225, 6);
    }
  });
});

describe('what the demos say and do in odd corners', () => {
  it('does not credit a random order to the shuffles before it', () => {
    render(<RiffleShuffle />);
    fireEvent.click(button(/truly random/));
    expect(text()).toContain('picked evenly from all');
  });

  it('does not say that two people are as good as a million', () => {
    render(<ForbiddenSquares />);
    for (let i = 0; i < 6; i++) {
      const fewer = button(/Board: one fewer/) as HTMLButtonElement;
      if (!fewer.disabled) fireEvent.click(fewer);
    }
    expect(text()).toContain('1/e');
    expect(text()).not.toContain('a million');
  });

  it('hands the focus on when a key joins the bar that had it', () => {
    render(<OddMeetsDistinct />);
    const bar = button(/Bar of 1, join/);
    bar.focus();
    fireEvent.keyDown(bar, { key: 'Enter' });
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Bar of/);
  });

  it('has nothing to multiply when there is one choice', () => {
    render(<ChoiceTree />);
    fireEvent.click(button(/Remove the last/));
    fireEvent.click(button(/Remove the last/));
    expect(text()).toContain('nothing to multiply');
  });

  it('says an 8 by 8 grid', () => {
    render(<NoThreeInLine />);
    fireEvent.click(button(/^Clear/));
    fireEvent.click(button(/Finish it/));
    expect(text()).not.toMatch(/\ba 8 by/);
  });

  it('never recommends the rank for eleven boxes, where it fails', () => {
    render(<RanksInFive />);
    fireEvent.click(screen.getByRole('radio', { name: '11' }));
    fireEvent.click(screen.getByRole('radio', { name: /Number of parts/ }));
    expect(text()).not.toContain('Try the rank');
  });

  it('shows one stripe for each way of sharing', () => {
    render(<StarsAndBarsDemo />);
    expect(text()).toContain('147 of 220');
  });
});

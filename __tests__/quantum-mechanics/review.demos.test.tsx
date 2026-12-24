import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DiffractionDemo } from '@/components/QuantumMechanics/WaveFunction/DiffractionDemo';
import { DrawWellDemo } from '@/components/QuantumMechanics/Wells/DrawWellDemo';
import { ShootingDemo } from '@/components/QuantumMechanics/Wells/ShootingDemo';
import { isTunnelPair, levels, makeLine } from '@/lib/quantum-mechanics/line';
import { RED_END } from '@/lib/quantum-mechanics/units';
import { wavelengthColour } from '@/lib/waves/colour';

/** The words beside a demo must agree with what it shows. */

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(cleanup);
const says = (text: RegExp) => expect(document.body.textContent).toMatch(text);
const never = (text: RegExp) => expect(document.body.textContent).not.toMatch(text);

describe('what the demos say', () => {
  it('does not claim that the wave of C₆₀ cannot be seen', () => {
    render(<DiffractionDemo />);
    fireEvent.click(screen.getByText('C₆₀ molecule'));
    says(/interference of C₆₀ in 1999/);
    never(/bounces like a ball/);
    fireEvent.click(screen.getByText('Speck of dust'));
    says(/bounces like a ball/);
  });
  it('speaks of two hollows only when there are two', () => {
    render(<DrawWellDemo />);
    says(/With two hollows/);
    for (const name of ['Flat bottom', 'Bowl', 'V', 'Lopsided']) {
      fireEvent.click(screen.getByText(name));
      never(/With two hollows/);
    }
  });
  it('finds a level that fits, and counts the crossings of a wave that runs away', () => {
    render(<ShootingDemo />);
    // Between levels 2 and 3 the wave has turned over twice before it leaves.
    says(/2crossings of zero/);
    fireEvent.click(screen.getByText('Find the next one for me'));
    says(/This one fits/);
  });
});

describe('a pair of levels split by tunnelling', () => {
  const pair = (V: (x: number) => number) => {
    const g = makeLine(-2, 2, 700, V);
    return isTunnelPair(g.V, levels(g, 10, 8).map((l) => l.E));
  };
  it('needs a hill between two hollows', () => {
    expect(pair(() => 0)).toBe(false);
    expect(pair((x) => 1.6 * x * x)).toBe(false);
    expect(pair((x) => (Math.abs(x) < 0.4 ? 3 : 0))).toBe(true);
  });
});

describe('the colour of far red light', () => {
  it('stays bright', () => {
    const [r, g, b] = wavelengthColour(RED_END).match(/\d+/g)!.map(Number);
    expect(r).toBeGreaterThan(250);
    expect(Math.max(g, b)).toBeLessThan(110);
  });
});

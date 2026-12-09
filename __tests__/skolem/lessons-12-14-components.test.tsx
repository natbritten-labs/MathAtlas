import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { CertificateBuilder } from '@/components/SkolemProblem/Schanuel/CertificateBuilder';
import { LocalSide } from '@/components/SkolemProblem/Schanuel/LocalSide';
import { PrimeSweep } from '@/components/SkolemProblem/Schanuel/PrimeSweep';
import { ContinuousZeros } from '@/components/SkolemProblem/Cousins/ContinuousZeros';
import { SamplingDemo } from '@/components/SkolemProblem/Cousins/SamplingDemo';
import { MarkovReach } from '@/components/SkolemProblem/Cousins/MarkovReach';
import { StatusBoard } from '@/components/SkolemProblem/Status/StatusBoard';
import { ReadingTheClaim } from '@/components/SkolemProblem/Status/ReadingTheClaim';
import { Timeline } from '@/components/SkolemProblem/Status/Timeline';

/**
 * Smoke tests for the demos of Skolem Meets Schanuel, The Continuous Problem and Other Cousins, and
 * Where It Stands: each mounts, every slider is pushed to both ends after each of the first buttons
 * is clicked, and no readout ever shows NaN or Infinity. (Canvas drawing is skipped in jsdom.)
 */

beforeAll(() => {
  if (!('ResizeObserver' in globalThis)) {
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(cleanup);

const demos: [string, React.FC][] = [
  ['CertificateBuilder', CertificateBuilder],
  ['LocalSide', LocalSide],
  ['PrimeSweep', PrimeSweep],
  ['ContinuousZeros', ContinuousZeros],
  ['SamplingDemo', SamplingDemo],
  ['MarkovReach', MarkovReach],
  ['StatusBoard', StatusBoard],
  ['ReadingTheClaim', ReadingTheClaim],
  ['Timeline', Timeline],
];

const bad = /NaN|Infinity|undefined/;

describe('lesson 12–14 demos stay finite at every extreme', () => {
  for (const [name, Demo] of demos) {
    it(name, () => {
      const { container } = render(<Demo />);
      expect(container.textContent).not.toMatch(bad);
      const sliders = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'));
      const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).slice(0, 24);
      for (const b of buttons) {
        fireEvent.click(b);
        expect(container.textContent, `${name} ${b.textContent}`).not.toMatch(bad);
        for (const s of sliders) {
          for (const v of [s.min, s.max]) {
            fireEvent.change(s, { target: { value: v } });
            expect(container.textContent, `${name} ${b.textContent} ${v}`).not.toMatch(bad);
          }
        }
      }
    }, 120_000);
  }

  it('the ODE editor accepts extreme values', () => {
    const { container } = render(<ContinuousZeros />);
    const inputs = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="number"]'));
    for (const inp of inputs) {
      for (const v of ['-99', '99', '0']) {
        fireEvent.change(inp, { target: { value: v } });
        expect(container.textContent).not.toMatch(bad);
      }
    }
  });
});

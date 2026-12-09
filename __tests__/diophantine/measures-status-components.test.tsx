import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { ConvergentExponents } from '@/components/DiophantineApproximation/Measures/ConvergentExponents';
import { RecordsChart } from '@/components/DiophantineApproximation/Measures/RecordsChart';
import { AperyDemo } from '@/components/DiophantineApproximation/Measures/AperyDemo';
import { LittlewoodSweep } from '@/components/DiophantineApproximation/Littlewood/LittlewoodSweep';
import { TorusOrbit } from '@/components/DiophantineApproximation/Littlewood/TorusOrbit';
import { PadicLittlewood } from '@/components/DiophantineApproximation/Littlewood/PadicLittlewood';
import { StatusBoard } from '@/components/DiophantineApproximation/Status/StatusBoard';
import { ReadingTheClaim } from '@/components/DiophantineApproximation/Status/ReadingTheClaim';
import { TwoRaces } from '@/components/DiophantineApproximation/Status/TwoRaces';

/**
 * Smoke tests for the demos of Irrationality Measures, Littlewood's Conjecture and Where It Stands:
 * each mounts, every slider is pushed to both ends and every button clicked, and no readout ever
 * shows NaN or Infinity. (Canvas drawing is skipped in jsdom.)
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
  ['ConvergentExponents', ConvergentExponents],
  ['RecordsChart', RecordsChart],
  ['AperyDemo', AperyDemo],
  ['LittlewoodSweep', LittlewoodSweep],
  ['TorusOrbit', TorusOrbit],
  ['PadicLittlewood', PadicLittlewood],
  ['StatusBoard', StatusBoard],
  ['ReadingTheClaim', ReadingTheClaim],
  ['TwoRaces', TwoRaces],
];

const bad = /NaN|Infinity|undefined/;

describe('lesson 11, 13 and 14 demos stay finite at every extreme', () => {
  for (const [name, Demo] of demos) {
    it(name, () => {
      const { container } = render(<Demo />);
      expect(container.textContent).not.toMatch(bad);
      const sliders = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'));
      const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
      for (const b of buttons) {
        fireEvent.click(b);
        for (const s of sliders) {
          for (const v of [s.min, s.max]) {
            fireEvent.change(s, { target: { value: v } });
            expect(container.textContent, `${name} ${b.textContent} ${v}`).not.toMatch(bad);
          }
        }
      }
    });
  }
});

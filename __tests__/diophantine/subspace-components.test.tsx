import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { SimultaneousApproximation } from '@/components/DiophantineApproximation/Subspace/SimultaneousApproximation';
import { LllStepper } from '@/components/DiophantineApproximation/Subspace/LllStepper';
import { SubspaceUses } from '@/components/DiophantineApproximation/Subspace/SubspaceUses';

/**
 * Smoke tests for the demos of The Subspace Theorem: each mounts, every button is clicked and, after
 * each click, every slider is pushed to both ends; no readout shows NaN or Infinity.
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

const bad = /NaN|Infinity|undefined/;

describe('subspace demos stay finite at every extreme', () => {
  for (const [name, Demo] of [
    ['SimultaneousApproximation', SimultaneousApproximation],
    ['LllStepper', LllStepper],
    ['SubspaceUses', SubspaceUses],
  ] as [string, React.FC][]) {
    it(name, () => {
      const { container } = render(<Demo />);
      expect(container.textContent).not.toMatch(bad);
      const count = container.querySelectorAll('button').length;
      for (let i = 0; i < count; i++) {
        const b = container.querySelectorAll<HTMLButtonElement>('button')[i];
        if (!b) continue;
        fireEvent.click(b);
        for (const s of Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'))) {
          for (const v of [s.min, s.max]) {
            fireEvent.change(s, { target: { value: v } });
            expect(container.textContent, `${name} ${b.textContent} ${v}`).not.toMatch(bad);
          }
        }
      }
      // The Ridout tab adds its own controls: exercise them too.
      const ridout = Array.from(container.querySelectorAll('button')).find((x) => x.textContent?.includes('Ridout'));
      if (ridout) {
        fireEvent.click(ridout);
        for (const b of Array.from(container.querySelectorAll<HTMLButtonElement>('button'))) {
          fireEvent.click(b);
          for (const s of Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]'))) {
            for (const v of [s.min, s.max]) {
              fireEvent.change(s, { target: { value: v } });
              expect(container.textContent, `${name} ridout ${b.textContent} ${v}`).not.toMatch(bad);
            }
          }
        }
      }
    }, 120_000);
  }
});

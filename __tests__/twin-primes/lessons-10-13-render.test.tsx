import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { act, render } from '@testing-library/react';
import { MkOptimiser } from '@/components/TwinPrimes/Maynard/MkOptimiser';
import { BoundRace } from '@/components/TwinPrimes/Maynard/BoundRace';
import { TupleTranslates } from '@/components/TwinPrimes/Maynard/TupleTranslates';
import { GapChampions } from '@/components/TwinPrimes/Gaps/GapChampions';
import { MaximalGaps } from '@/components/TwinPrimes/Gaps/MaximalGaps';
import { CramerModel } from '@/components/TwinPrimes/Gaps/CramerModel';
import { ProthTester } from '@/components/TwinPrimes/Records/ProthTester';
import { TwinSearch } from '@/components/TwinPrimes/Records/TwinSearch';
import { RecordTable } from '@/components/TwinPrimes/Records/RecordTable';
import { TwinPolyCounter } from '@/components/TwinPrimes/FunctionField/TwinPolyCounter';
import { LocalFactors } from '@/components/TwinPrimes/FunctionField/LocalFactors';
import { PrimePolynomials } from '@/components/TwinPrimes/FunctionField/PrimePolynomials';

beforeAll(() => {
  // jsdom has no ResizeObserver; the canvases only need it to exist.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe('the demos of lessons 10–13 render without NaN', () => {
  const demos = { MkOptimiser, BoundRace, TupleTranslates, GapChampions, MaximalGaps, CramerModel, ProthTester, TwinSearch, RecordTable, TwinPolyCounter, LocalFactors, PrimePolynomials };
  for (const [name, Demo] of Object.entries(demos)) {
    it(name, async () => {
      const { container, unmount } = render(<Demo />);
      // Let ClientOnly mount and any zero-delay work run.
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
      expect(container.textContent!.length).toBeGreaterThan(50);
      unmount();
    });
  }
});

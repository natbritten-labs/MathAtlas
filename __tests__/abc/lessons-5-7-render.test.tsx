import React from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { PolynomialTriples } from '@/components/AbcConjecture/Polynomials/PolynomialTriples';
import { WronskianSteps } from '@/components/AbcConjecture/Polynomials/WronskianSteps';
import { FermatPolynomials } from '@/components/AbcConjecture/Polynomials/FermatPolynomials';
import { FermatQuality } from '@/components/AbcConjecture/Fermat/FermatQuality';
import { FermatCatalanTable } from '@/components/AbcConjecture/Fermat/FermatCatalanTable';
import { CatalanSearch } from '@/components/AbcConjecture/Fermat/CatalanSearch';
import { PowerGaps } from '@/components/AbcConjecture/Powers/PowerGaps';
import { HallSearch } from '@/components/AbcConjecture/Powers/HallSearch';
import { PowerfulNeighbours } from '@/components/AbcConjecture/Powers/PowerfulNeighbours';

beforeAll(() => {
  // jsdom has no ResizeObserver; the canvases only need it to exist.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

describe('the demos of lessons 5–7 render without NaN', () => {
  const demos = { PolynomialTriples, WronskianSteps, FermatPolynomials, FermatQuality, FermatCatalanTable, CatalanSearch, PowerGaps, HallSearch, PowerfulNeighbours };
  for (const [name, Demo] of Object.entries(demos)) {
    it(name, () => {
      const { container, unmount } = render(<Demo />);
      expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
      expect(container.textContent!.length).toBeGreaterThan(50);
      unmount();
    });
  }
});

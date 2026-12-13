import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PatternBreaker } from '@/components/ProofTechniques/WhatIsAProof/PatternBreaker';
import { CircleRegions } from '@/components/ProofTechniques/WhatIsAProof/CircleRegions';
import { PolyaRace } from '@/components/ProofTechniques/WhatIsAProof/PolyaRace';
import { driveOptions, exerciseDemo, expectFinite, pressButtons } from './driveDemo';

afterEach(cleanup);

describe('What Is a Proof? demos', () => {
  it('breaks each pattern at its first failure', () => {
    const { container } = render(<PatternBreaker />);
    expect(container.textContent).toMatch(/Every value so far is prime/);
    const slider = container.querySelector('input[type="range"]')!;
    fireEvent.change(slider, { target: { value: '41' } });
    expect(container.textContent).toMatch(/1681 = 41 × 41/);
    fireEvent.click(screen.getByRole('radio', { name: /2\^?\(?2/ }));
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '6' } });
    expect(container.textContent).toMatch(/641 × 6700417/);
    fireEvent.click(screen.getByRole('radio', { name: /gcd/ }));
    fireEvent.click(screen.getByRole('button', { name: /Test n/ }));
    expect(container.textContent).toMatch(/8936582237915716659950962253358945635793453256935559/);
    exerciseDemo(container);
  });

  it('counts circle regions from the drawing and reacts to six points', () => {
    const { container } = render(<CircleRegions />);
    expect(container.textContent).toMatch(/so far the count doubles/);
    fireEvent.change(container.querySelector('input[type="range"]')!, { target: { value: '6' } });
    expect(container.textContent).toMatch(/31 regions, not 32/);
    fireEvent.click(screen.getByRole('radio', { name: 'Evenly spaced points' }));
    expect(container.textContent).toMatch(/only 30 regions/);
    exerciseDemo(container);
  });

  it('runs the Liouville sieve in chunks and switches conjectures', async () => {
    const { container, unmount } = render(<PolyaRace />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400));
    });
    // Only the short run to 10⁶ starts by itself.
    expect(container.textContent).toMatch(/1,000,000/);
    expect(container.textContent).not.toMatch(/10,000,000/);
    expect(container.textContent).toMatch(/never rises above it/);
    // L(1) = 1 is not a counterexample, so nothing on the chart is rose before n = 906,150,257.
    expect(container.querySelector('svg rect[fill="#fb7185"]')).toBeNull();
    driveOptions(container, false);
    fireEvent.click(screen.getByRole('radio', { name: 'Mertens: |M(n)| < √n' }));
    expect(container.textContent).toMatch(/Odlyzko/);
    fireEvent.click(screen.getByRole('radio', { name: '10⁶' }));
    pressButtons(container);
    expectFinite(container);
    unmount();
  });
});

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MirrorInverse } from '@/components/Functions/Inverses/MirrorInverse';
import { UndoTheChain } from '@/components/Functions/Inverses/UndoTheChain';
import { SolveByHalving } from '@/components/Functions/Inverses/SolveByHalving';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Inverse Functions demos', () => {
  it('survive every control', () => {
    for (const Demo of [MirrorInverse, UndoTheChain, SolveByHalving]) exerciseComponent(Demo);
  });

  it('mirror: x² has an inverse only on half the line', () => {
    const { container } = render(<MirrorInverse />);
    expect(container.textContent).toMatch(/The output 2\.25 comes from 2 inputs here: −1\.5, 1\.5/);
    press('Keep 0 to 3 only');
    expect(container.textContent).toMatch(/only rises.*f\(1\.5\) = 2\.25, and the inverse takes 2\.25 back to 1\.5/);
    press('1/x');
    press('Everything on the chart');
    expect(container.textContent).toMatch(/does not simply rise or fall/);
  });

  it('chain: temperatures come back, and a square forgets a sign', () => {
    const { container } = render(<UndoTheChain />);
    expect(container.textContent).toMatch(/68 comes back to 20/);
    press('With a square');
    expect(container.textContent).toMatch(/18 comes back to 8/);
    slide('Start with', 3);
    expect(container.textContent).toMatch(/Going back gave 7 instead of 3\. Squaring turned −2 into 4/);
  });

  it('halving: the cube root of 2, and refuses a stretch that misses the target', () => {
    const { container } = render(<SolveByHalving />);
    slide('Guesses', 30);
    const [, lo, hi] = /pinned between ([\d.]+) and ([\d.]+),/.exec(container.textContent ?? '')!.map(Number);
    expect(lo).toBeLessThanOrEqual(1.259921051);
    expect(hi).toBeGreaterThanOrEqual(1.259921049);
    fireEvent.change(screen.getByLabelText('y, the target'), { target: { value: '100' } });
    expect(container.textContent).toMatch(/on the same side of 100/);
  });
});

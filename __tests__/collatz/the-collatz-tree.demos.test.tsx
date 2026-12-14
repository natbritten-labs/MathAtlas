import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TreeGrower } from '@/components/CollatzConjecture/CollatzTree/TreeGrower';
import { ResidueBranches } from '@/components/CollatzConjecture/CollatzTree/ResidueBranches';
import { CoralDemo } from '@/components/CollatzConjecture/CollatzTree/CoralDemo';
import { exerciseComponent, expectFinite } from '../proofs/driveDemo';

afterEach(cleanup);

// jsdom has no canvas: stand in a context that accepts every drawing call, so the drawing code runs.
const realGetContext = HTMLCanvasElement.prototype.getContext;
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = function () {
    const store: Record<string | symbol, unknown> = {};
    return new Proxy(store, {
      get: (t, p) => (p in t ? t[p] : () => undefined),
      set: (t, p, v) => ((t[p] = v), true),
    });
  } as unknown as HTMLCanvasElement['getContext'];
});
afterAll(() => {
  HTMLCanvasElement.prototype.getContext = realGetContext;
});

const SmallCoral = () => <CoralDemo counts={[50, 300]} />;

describe('The Collatz Tree demos', () => {
  it('survives every control', () => {
    for (const Demo of [TreeGrower, ResidueBranches, SmallCoral]) exerciseComponent(Demo);
  });

  it('tree: finds 7 on level 16 and counts the levels', () => {
    const { container } = render(<TreeGrower />);
    expect(container.textContent).toMatch(/7 takes 16 steps to reach 1, so it first appears on level 16/);
    fireEvent.change(screen.getByLabelText('Levels (steps from 1)'), { target: { value: '16' } });
    expect(container.textContent).toMatch(/7 sits on level 16/);
    expect(container.textContent).toMatch(/Level 16 holds the 29 numbers that take exactly 16 steps/);
    fireEvent.change(screen.getByLabelText('Find a number'), { target: { value: '27' } });
    expect(container.textContent).toMatch(/27 takes 111 steps to reach 1.*deeper than this drawing goes/);
    expect(container.textContent).toMatch(/by level 40 the ratio is 1\.26/);
    fireEvent.change(screen.getByLabelText('Levels (steps from 1)'), { target: { value: '26' } });
    expectFinite(container);
  });

  it('residues: multiples of 3 never branch and pruning keeps every branch point', () => {
    const { container } = render(<ResidueBranches />);
    expect(container.textContent).toMatch(/is a branch point \(0 found\)/);
    fireEvent.click(screen.getByRole('button', { name: 'Prune the multiples of 3' }));
    const text = container.textContent ?? '';
    const m = /all (\d+) of the (\d+) branch points are still there/.exec(text);
    expect(m).not.toBeNull();
    expect(m![1]).toBe(m![2]);
    expectFinite(container);
  });

  it('coral: computes and draws real orbits, and highlights the reader’s', async () => {
    const { container } = render(<CoralDemo counts={[50, 300]} />);
    await waitFor(() => expect(container.textContent).toMatch(/299 real orbits/), { timeout: 10_000 });
    expect(container.textContent).toMatch(/The longest is 231 \(\d+ steps of T\)/);
    expect(container.textContent).toMatch(/Your 27 is the yellow path, 70 steps long/);
    fireEvent.change(screen.getByLabelText('Highlight an orbit'), { target: { value: '1000000' } });
    expect(container.textContent).toMatch(/drawn although it lies beyond the range/);
    fireEvent.click(screen.getByRole('button', { name: 'Straight halvings' }));
    await waitFor(() => expect(container.textContent).toMatch(/With no turn at halvings/), { timeout: 10_000 });
    expectFinite(container);
  });
});

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CycleEquation } from '@/components/CollatzConjecture/HuntForCycles/CycleEquation';
import { ContinuedFraction } from '@/components/CollatzConjecture/HuntForCycles/ContinuedFraction';
import { CycleLengthBound } from '@/components/CollatzConjecture/HuntForCycles/CycleLengthBound';
import { CycleSearch } from '@/components/CollatzConjecture/HuntForCycles/CycleSearch';
import { driveSliders, exerciseComponent, expectFinite, pressButtons } from '../proofs/driveDemo';

afterEach(cleanup);

const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe('The Hunt for Cycles demos', () => {
  it('survives every control', () => {
    for (const Demo of [CycleEquation, ContinuedFraction, CycleLengthBound]) exerciseComponent(Demo);
  });

  it('cycle equation: presets give 1, −1, −5 and −17, and flipping a step gives a fraction', () => {
    const { container } = render(<CycleEquation />);
    expect(container.textContent).toMatch(/5\/7/);
    fireEvent.click(screen.getByRole('button', { name: '1 → 2' }));
    expect(container.textContent).toMatch(/n = 1: this is the trivial cycle 1 → 2 → 1, with .* = 1 and S = 1\./);
    fireEvent.click(screen.getByRole('button', { name: '−1' }));
    expect(container.textContent).toMatch(/n = −1, a negative whole number/);
    fireEvent.click(screen.getByRole('button', { name: 'the −17 cycle' }));
    expect(container.textContent).toMatch(/n = −17, a negative whole number/);
    fireEvent.click(screen.getByRole('button', { name: '1 → 2' }));
    fireEvent.click(screen.getByRole('button', { name: 'Step 2: even' }));
    expect(container.textContent).toMatch(/negative fraction|n = −1/);
    driveSliders(container);
    pressButtons(container, /Random pattern/, 5);
    expectFinite(container);
  });

  it('cycle equation: the all-even pattern gives 0, not a "positive fraction", and odd, even rotated gives 2', () => {
    const { container } = render(<CycleEquation />);
    // Default pattern O O E E: shrink it to one step (O, the −1 cycle), then flip that step to E.
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Step 1: odd' }));
    expect(container.textContent).toMatch(/S = 0, so n = 0/);
    expect(container.textContent).not.toMatch(/is positive, but it is a fraction/);
    // E, O: the trivial cycle entered at 2.
    fireEvent.change(slider, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Step 2: even' }));
    expect(container.textContent).toMatch(/n = 2: this is the trivial cycle 1 → 2 → 1, entered at 2/);
    expectFinite(container);
  });

  it('continued fraction: agrees with OEIS at every precision', () => {
    const { container } = render(<ContinuedFraction />);
    expect(container.textContent).toMatch(/1\.5849625007211561814537389439478165/);
    expect(container.textContent).toMatch(/agree with the published table/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '4000' } });
    expect(container.textContent).toMatch(/200\/200/);
    expect(container.textContent).toMatch(/301994\/190537/);
    fireEvent.change(slider, { target: { value: '64' } });
    expectFinite(container);
  });

  it('cycle length bound: Eliahou at 2⁴⁰ and Barina and Hercher at 2⁷¹', () => {
    const { container } = render(<CycleLengthBound />);
    expect(container.textContent).toMatch(/17,087,915/);
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '71' } });
    expect(container.textContent).toMatch(/355,504,839,929/);
    expect(container.textContent).toMatch(/72,057,431,991/);
    fireEvent.change(slider, { target: { value: '120' } });
    expectFinite(container);
  });

  it('cycle search: finds the cycles of 3n + 1 among negative and positive starts, and survives its controls', async () => {
    const { container } = render(<CycleSearch />);
    for (let i = 0; i < 60 && /running/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/finds 5 cycles/);
    expect(container.textContent).toMatch(/−17/);
    const sliders = container.querySelectorAll('input[type="range"]');
    fireEvent.change(sliders[0], { target: { value: '5' } });
    fireEvent.change(sliders[2], { target: { value: '100' } });
    for (let i = 0; i < 60 && /running/.test(container.textContent ?? ''); i++) await wait(20);
    expect(container.textContent).toMatch(/passed 10¹²/);
    driveSliders(container);
    expectFinite(container);
  });
});

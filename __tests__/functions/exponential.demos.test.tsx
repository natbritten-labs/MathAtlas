import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DoublingRace } from '@/components/Functions/Exponential/DoublingRace';
import { CompoundingToE } from '@/components/Functions/Exponential/CompoundingToE';
import { RandomDecay } from '@/components/Functions/Exponential/RandomDecay';
import { YeastInAJar } from '@/components/Functions/Exponential/YeastInAJar';
import { eBySeries } from '@/lib/functions/growth';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Exponential Growth demos', () => {
  it('survive every control', () => {
    for (const Demo of [DoublingRace, CompoundingToE, RandomDecay, YeastInAJar]) exerciseComponent(Demo);
  });

  it('2ˣ passes x⁵ for good at 23', () => {
    const { container } = render(<DoublingRace />);
    expect(container.textContent).toMatch(/power is still ahead.*in front for good from x = 23/);
    slide('See further', 1);
    expect(container.textContent).toMatch(/exponential leads at the edge/);
    expect(2 ** 22).toBeLessThan(22 ** 5);
    expect(2 ** 23).toBeGreaterThan(23 ** 5);
  });

  it('compounding closes in on e from below', () => {
    const { container } = render(<CompoundingToE />);
    expect(container.textContent).toMatch(/2 payments of 50% each turn \$1 into \$2\.250000/);
    slide('How often interest is added', 7);
    expect(container.textContent).toMatch(/into \$2\.71828179/);
    // The claim in the lesson: ten or so terms give seven correct figures.
    expect(Math.abs(eBySeries(10) - Math.E)).toBeLessThan(5e-7);
  });

  it('decay: about half are left after one half-life', () => {
    const { container } = render(<RandomDecay />);
    const left = Number(/, (\d+) of 400 atoms are left/.exec(container.textContent ?? '')?.[1]);
    expect(Math.abs(left - 200)).toBeLessThan(40);
    fireEvent.click(screen.getByRole('radio', { name: 'Iodine-131' }));
    expect(container.textContent).toMatch(/After 8\.02 days, or 1 half-life/);
    slide('Time', 0);
    expect(container.textContent).toMatch(/nothing to read an age from/);
  });

  it('yeast: the exponential overshoots, the full logistic does not', () => {
    const { container } = render(<YeastInAJar />);
    const predicted = () => Number(/predicts ([\d,.]+) at hour 18/.exec(container.textContent ?? '')?.[1].replace(',', ''));
    expect(predicted()).toBeGreaterThan(10_000);
    slide('Fit to the first', 18);
    const limit = Number(/levels off at ([\d.]+)\. The/.exec(container.textContent ?? '')?.[1]);
    expect(limit).toBeGreaterThan(655);
    expect(limit).toBeLessThan(670);
  });
});

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PowerFamily } from '@/components/Functions/Powers/PowerFamily';
import { ExponentLadder } from '@/components/Functions/Powers/ExponentLadder';
import { ScaleABody } from '@/components/Functions/Powers/ScaleABody';
import { KleiberLab } from '@/components/Functions/Powers/KleiberLab';
import { powerThrough } from '@/lib/functions/powers';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Powers and Roots demos', () => {
  it('survive every control', () => {
    for (const Demo of [PowerFamily, ExponentLadder, ScaleABody, KleiberLab]) exerciseComponent(Demo);
  });

  it('power family: words and values agree', () => {
    const { container } = render(<PowerFamily />);
    expect(container.textContent).toMatch(/This is the square root of x\. At x = 2\.25 it is 1\.5/);
    slide('Top of the exponent, p', -2);
    expect(container.textContent).toMatch(/1 divided by x itself\. At x = 2\.25 it is 0\.44444/);
    fireEvent.click(screen.getByRole('radio', { name: 'over 3' }));
    expect(container.textContent).toMatch(/1 divided by the square of the cube root of x/);
  });

  it('ladder: two halves of a step of 4 multiply by 2', () => {
    const { container } = render(<ExponentLadder />);
    fireEvent.click(screen.getByRole('radio', { name: 'Halves' }));
    slide('Exponent', 3);
    expect(container.textContent).toMatch(/4 × 2 = 8, which is 4 to the power 3\/2/);
  });

  it('a giant ten times as tall carries ten times the load', () => {
    const { container } = render(<ScaleABody />);
    expect(container.textContent).toMatch(/18 m tall and weigh 80 tonnes\. Each square centimetre of leg bone would carry 10 times/);
    press('Life size');
    expect(container.textContent).toMatch(/Life size: 1\.8 m and 80 kg/);
  });

  it('Kleiber: the best exponents with and without cattle and sheep', () => {
    const { container } = render(<KleiberLab />);
    const best = () => Number(/groups is ([\d.]+),/.exec(container.textContent ?? '')?.[1]);
    const misses = () => [.../misses by ([\d.]+)%.*misses by ([\d.]+)%/.exec(container.textContent ?? '')!].slice(1).map(Number);
    expect(best()).toBeCloseTo(0.74, 1);
    const withAll = best();
    press('Leave out cattle and sheep');
    expect(best()).not.toBe(withAll);
    expect(misses()[0]).toBeGreaterThan(misses()[1]);
    press('Best fit');
    expect(misses()[0]).toBe(misses()[1]);
  });

  it('powerThrough is exact on an exact power law', () => {
    const { a, spread } = powerThrough([1, 2, 5, 40].map((x) => [x, 3 * x ** 0.75] as const), 0.75);
    expect(a).toBeCloseTo(3, 12);
    expect(spread).toBeCloseTo(1, 12);
  });
});

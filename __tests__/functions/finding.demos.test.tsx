import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FamilyFitter } from '@/components/Functions/FindingTheFormula/FamilyFitter';
import { CensusForecast } from '@/components/Functions/FindingTheFormula/CensusForecast';
import { SprintForecast } from '@/components/Functions/FindingTheFormula/SprintForecast';
import { DrawYourOwn } from '@/components/Functions/FindingTheFormula/DrawYourOwn';
import { fitText, signChanges } from '@/components/Functions/FindingTheFormula/families';
import { fitFamily } from '@/lib/functions/fit';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Finding the Formula demos', () => {
  it('survive every control', () => {
    for (const Demo of [FamilyFitter, CensusForecast, SprintForecast, DrawYourOwn]) exerciseComponent(Demo);
  });

  it('families: the right one misses least and leaves no pattern', () => {
    const { container } = render(<FamilyFitter />);
    expect(container.textContent).toMatch(/best line typically misses.*long runs on one side/);
    choose('Logistic');
    expect(container.textContent).toMatch(/no long runs.*misses least/);
    choose('Power');
    expect(container.textContent).toMatch(/data include a zero/);
    choose('Squeezed air');
    expect(container.textContent).toMatch(/misses least\. A power of about −1/);
    choose('Planets');
    expect(container.textContent).toMatch(/misses least/);
    choose('Carbon dioxide');
    choose('Quadratic');
    expect(container.textContent).toMatch(/misses least/);
  });

  it('census: 1860 and the forecast of 1920', () => {
    const { container } = render(<CensusForecast />);
    expect(container.textContent).toMatch(/exponential curve gives 3620 million for 2020/);
    press('The forecast of 1920');
    expect(container.textContent).toMatch(/never pass 199 million/);
    expect(container.textContent).toMatch(/The count was 331\.4 million/);
  });

  it('sprint: the lines cross near 2156 and end in nonsense', () => {
    const { container } = render(<SprintForecast />);
    expect(container.textContent).toMatch(/cross in about 215\d/);
    press('2700');
    expect(container.textContent).toMatch(/over before it has started/);
    choose('Races to 2024');
    slide('Run the lines on to', 2100);
    expect(container.textContent).toMatch(/have moved the crossing/);
  });

  it('your own points: doubling is recognised', () => {
    const { container } = render(<DrawYourOwn />);
    expect(container.textContent).toMatch(/Simplest good fit: Exponential/);
    press('Levelling off');
    expect(container.textContent).toMatch(/Simplest good fit: Logistic/);
    press('There and back');
    expect(container.textContent).toMatch(/Simplest good fit: Quadratic/);
  });

  it('words for a fit', () => {
    const line = fitFamily('line', [[0, 1], [1, 3], [2, 5]]);
    expect(line && fitText(line)).toBe('y = 2x + 1');
    expect(signChanges([1, 2, -1, 0, -2, 3])).toBe(2);
  });
});

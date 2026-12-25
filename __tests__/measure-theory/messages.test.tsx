import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SplitTheMass } from '@/components/MeasureTheory/Building/SplitTheMass';
import { GapRace } from '@/components/MeasureTheory/Integral/GapRace';
import { StretchTheSet } from '@/components/MeasureTheory/Lebesgue/StretchTheSet';
import { InequalitiesDemo } from '@/components/MeasureTheory/Lp/InequalitiesDemo';
import { ParitySwitch } from '@/components/MeasureTheory/NonMeasurable/ParitySwitch';
import { EndlessUnions } from '@/components/MeasureTheory/Sigma/EndlessUnions';
import { SqueezeBar } from '@/components/MeasureTheory/shared/kit';

afterEach(cleanup);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (name: RegExp, value: number) => fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });
const text = () => document.body.textContent!;

describe('what the demos say at the ends of their ranges', () => {
  it('rounds bounds outwards', () => {
    render(<SqueezeBar lower={0.123456} upper={0.654321} />);
    expect(text()).toContain('at least 0.12345');
    expect(text()).toContain('at most 0.65433');
  });

  it('denies Riemann’s integral only to functions that have none', () => {
    render(<GapRace />);
    const type = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });
    pick('Your formula');
    for (const [formula, said] of [['3', 'level'], ['sin(2000*x)', 'wider than the wiggles'], ['x^2', 'integrals exist']]) {
      type(formula);
      expect(text(), formula).toContain(said);
      expect(text(), formula).not.toContain('does not exist here');
    }
    type('1/x');
    expect(screen.getByRole('alert')).toBeTruthy();
    for (const name of ['1 on a fat Cantor set', '1 at fractions, 0 elsewhere', 'Endless spikes']) {
      pick(name);
      expect(text(), name).toContain('does not exist here');
    }
  });

  it('advises a change that really gives a new kind of set', () => {
    render(<EndlessUnions />);
    pick('Open intervals');
    expect(text()).toContain('A union of open intervals is open');
    pick('Intersection');
    pick('Closed intervals');
    expect(text()).toContain('An intersection of closed intervals is closed');
  });

  it('tells turns, mirrors and flat maps from the rest', () => {
    render(<StretchTheSet />);
    pick('Turn');
    expect(text()).toContain('only turns the plane');
    pick('Mirror');
    expect(text()).toContain('only mirrors the plane');
    pick('Slant');
    expect(text()).toContain('but no area');
    pick('Flatten');
    expect(text()).toContain('pressed flat');
  });

  it('sees that one-sided splits end in points with mass', () => {
    render(<SplitTheMass />);
    slide(/Share given/, 0);
    expect(text()).toContain('closes in on a single point');
  });

  it('forgets a flipped digit when the number of digits changes', () => {
    render(<ParitySwitch />);
    press('digit 2');
    expect(text()).toContain('Flipping digit 2');
    slide(/Digits read/, 1);
    expect(text()).not.toContain('Flipping digit 2');
  });

  it('never makes a bar that is not a number', () => {
    render(<InequalitiesDemo />);
    press('Never both at once');
    slide(/^p, from/, 1.6);
    expect((screen.getByRole('button', { name: 'Make them equal' }) as HTMLButtonElement).disabled).toBe(true);
    slide(/^p, from/, 0.4);
    press('Make them equal');
    expect(text()).toContain('Equality.');
    expect(text()).not.toContain('NaN');
  });
});

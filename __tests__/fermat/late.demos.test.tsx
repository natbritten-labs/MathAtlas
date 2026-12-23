import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { PointCounter } from '@/components/Fermat/TwoWorlds/PointCounter';
import { EtaExpander } from '@/components/Fermat/TwoWorlds/EtaExpander';
import { BlindMatch } from '@/components/Fermat/TwoWorlds/BlindMatch';
import { FreyBuilder } from '@/components/Fermat/FreyCurve/FreyBuilder';
import { LevelStripper } from '@/components/Fermat/FreyCurve/LevelStripper';
import { HolesOfX0 } from '@/components/Fermat/FreyCurve/HolesOfX0';

afterEach(cleanup);
const text = () => document.body.textContent ?? '';

describe('Two Worlds demos', () => {
  it.each([
    ['PointCounter', PointCounter],
    ['EtaExpander', EtaExpander],
    ['BlindMatch', BlindMatch],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('the finished product agrees with the curve at every prime', () => {
    render(<EtaExpander />);
    fireEvent.click(screen.getByText('Multiply them all'));
    expect(text()).toContain('11 of 11');
  });

  it('matches a curve to its form, admits when there is none, and rejects a singular cubic', () => {
    render(<BlindMatch />);
    expect(text()).toContain('pick out the form of level 11');
    fireEvent.click(screen.getByText('x³ − 16x + 16'));
    expect(text()).toContain('the conductor is 37');
    for (const n of ['a', 'b', 'c']) fireEvent.change(screen.getByLabelText(n), { target: { value: '0' } });
    expect(text()).toContain('repeated root');
  });
});

describe('Frey Curve demos', () => {
  it.each([
    ['FreyBuilder', FreyBuilder],
    ['LevelStripper', LevelStripper],
    ['HolesOfX0', HolesOfX0],
  ])('%s survives every control', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('normalising 3 + 125 makes the curve semistable', () => {
    render(<FreyBuilder />);
    expect(text()).toContain('not semistable');
    fireEvent.click(screen.getByText('Put the even term second and fix the signs'));
    expect(text()).toContain('so the curve is semistable');
    fireEvent.change(screen.getByLabelText('A'), { target: { value: '4' } });
    expect(text()).toContain('share a factor');
  });

  it('a supposed solution always strips to level 2, a real sum does not', () => {
    render(<LevelStripper />);
    for (const q of [3, 13, 19]) {
      fireEvent.click(screen.getByLabelText(`${q} divides abc`));
      expect(text()).toMatch(/→ 2(?!\d)/);
    }
    fireEvent.click(screen.getByText('32 + 211 = 3⁵'));
    expect(text()).toContain('→ 422');
  });
});

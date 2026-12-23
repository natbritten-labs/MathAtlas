import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { installStrictCanvas } from './strictCanvas';
import { TurnAndStretch } from '@/components/ComplexAnalysis/Basics/TurnAndStretch';
import { PowersAndRoots } from '@/components/ComplexAnalysis/Basics/PowersAndRoots';
import { CubicsForcedThem } from '@/components/ComplexAnalysis/Basics/CubicsForcedThem';
import { ReadAPortrait } from '@/components/ComplexAnalysis/Portraits/ReadAPortrait';
import { PortraitStudio } from '@/components/ComplexAnalysis/Portraits/PortraitStudio';
import { CountTheTurns } from '@/components/ComplexAnalysis/Portraits/CountTheTurns';
import { DragTheRoots } from '@/components/ComplexAnalysis/Portraits/DragTheRoots';
import { WalkRoundABranchPoint } from '@/components/ComplexAnalysis/ManyValued/WalkRoundABranchPoint';
import { ChooseTheCut } from '@/components/ComplexAnalysis/ManyValued/ChooseTheCut';
import { RiemannSurfaceWalk } from '@/components/ComplexAnalysis/ManyValued/RiemannSurfaceWalk';
import { EveryDirection } from '@/components/ComplexAnalysis/Derivative/EveryDirection';
import { SmallShapes } from '@/components/ComplexAnalysis/Derivative/SmallShapes';
import { TinyCircles } from '@/components/ComplexAnalysis/Derivative/TinyCircles';

let drawn: ReturnType<typeof installStrictCanvas>;
beforeAll(() => {
  drawn = installStrictCanvas();
});
afterEach(cleanup);

const text = () => document.body.textContent ?? '';
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
/** The figure shown above a caption. */
const stat = (label: string) => screen.getByText(label).previousElementSibling?.textContent ?? '';

describe('every demo survives every control', () => {
  it.each([
    ['TurnAndStretch', TurnAndStretch],
    ['PowersAndRoots', PowersAndRoots],
    ['CubicsForcedThem', CubicsForcedThem],
    ['ReadAPortrait', ReadAPortrait],
    ['PortraitStudio', PortraitStudio],
    ['CountTheTurns', CountTheTurns],
    ['DragTheRoots', DragTheRoots],
    ['WalkRoundABranchPoint', WalkRoundABranchPoint],
    ['ChooseTheCut', ChooseTheCut],
    ['RiemannSurfaceWalk', RiemannSurfaceWalk],
    ['EveryDirection', EveryDirection],
    ['SmallShapes', SmallShapes],
    ['TinyCircles', TinyCircles],
  ])('%s', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('and the drawing code ran', () => expect(drawn.calls).toBeGreaterThan(1000));
});

describe('what the demos say', () => {
  it('Bombelli’s cubic: the square root of −121 on the way to 4', () => {
    render(<CubicsForcedThem />);
    expect(text()).toContain('121');
    expect(text()).toContain('4');
  });
  it('a loop round 0 meets the double zero, and a wide one meets everything', () => {
    render(<CountTheTurns />);
    slide('radius', 0.3);
    expect(stat('whole turns of f(z), zeros inside minus poles inside')).toBe('2');
    slide('radius', 2.4);
    expect(stat('whole turns of f(z), zeros inside minus poles inside')).toBe('0');
  });
  it('conj(z) has a different slope in every direction', () => {
    render(<EveryDirection />);
    const before = text();
    fireEvent.click(screen.getByText('conj(z)'));
    expect(text()).not.toBe(before);
  });
});

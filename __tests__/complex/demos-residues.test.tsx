import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { installStrictCanvas } from './strictCanvas';
import { ThreeKinds } from '@/components/ComplexAnalysis/Singularities/ThreeKinds';
import { EndlessZoom } from '@/components/ComplexAnalysis/Singularities/EndlessZoom';
import { FindAnyValue } from '@/components/ComplexAnalysis/Singularities/FindAnyValue';
import { LoopBooks } from '@/components/ComplexAnalysis/Residues/LoopBooks';
import { AnyRadius } from '@/components/ComplexAnalysis/Residues/AnyRadius';
import { ResiduesOnTheSphere } from '@/components/ComplexAnalysis/Residues/ResiduesOnTheSphere';
import { CloseTheContour } from '@/components/ComplexAnalysis/RealIntegrals/CloseTheContour';
import { WrongHalfPlane } from '@/components/ComplexAnalysis/RealIntegrals/WrongHalfPlane';
import { OntoTheCircle } from '@/components/ComplexAnalysis/RealIntegrals/OntoTheCircle';
import { KeyholeContour } from '@/components/ComplexAnalysis/RealIntegrals/KeyholeContour';
import { TurnsOfTheImage } from '@/components/ComplexAnalysis/Counting/TurnsOfTheImage';
import { DogOnALead } from '@/components/ComplexAnalysis/Counting/DogOnALead';
import { NyquistTest } from '@/components/ComplexAnalysis/Counting/NyquistTest';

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
    ['ThreeKinds', ThreeKinds],
    ['EndlessZoom', EndlessZoom],
    ['FindAnyValue', FindAnyValue],
    ['LoopBooks', LoopBooks],
    ['AnyRadius', AnyRadius],
    ['ResiduesOnTheSphere', ResiduesOnTheSphere],
    ['CloseTheContour', CloseTheContour],
    ['WrongHalfPlane', WrongHalfPlane],
    ['OntoTheCircle', OntoTheCircle],
    ['KeyholeContour', KeyholeContour],
    ['TurnsOfTheImage', TurnsOfTheImage],
    ['DogOnALead', DogOnALead],
    ['NyquistTest', NyquistTest],
  ])('%s', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('and the drawing code ran', () => expect(drawn.calls).toBeGreaterThan(1000));
});

describe('what the demos say', () => {
  it('counts turns as zeros minus poles', () => {
    render(<TurnsOfTheImage />);
    expect(stat('turns of f(z) round 0')).toBe('2');
    expect(stat('zeros inside, with order')).toBe('2');
    fireEvent.click(screen.getByText('z²(z + 1)/(z − 1)³'));
    expect(stat('turns of f(z) round 0')).toBe('−1');
    expect(stat('poles inside, with order')).toBe('3');
  });
  it('Rouché: two zeros in the unit disc, and the lead too long just outside', () => {
    render(<DogOnALead />);
    expect(stat('zeros of f + g inside')).toBe('2');
    expect(text()).toContain('go round it as often as you do: twice');
    slide('radius of the circle', 2.5);
    expect(stat('zeros of f + g inside')).toBe('5');
    expect(stat('zeros of f inside')).toBe('2');
    expect(text()).toContain('does not apply');
  });
  it('Nyquist’s count agrees with the poles on both sides of the critical gain', () => {
    render(<NyquistTest />);
    expect(text()).toContain('the loop is stable');
    slide('gain k', 1.2);
    expect(stat('Z = N + P: unstable poles of the loop')).toBe('2');
    expect(text()).toContain('2 in the right half-plane');
  });
});

import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { installStrictCanvas } from './strictCanvas';
import { TurnTheSphere } from '@/components/ComplexAnalysis/Mobius/TurnTheSphere';
import { ThreePointsDecide } from '@/components/ComplexAnalysis/Mobius/ThreePointsDecide';
import { FourFlows } from '@/components/ComplexAnalysis/Mobius/FourFlows';
import { AnglesSurvive } from '@/components/ComplexAnalysis/Conformal/AnglesSurvive';
import { MapYourShape } from '@/components/ComplexAnalysis/Conformal/MapYourShape';
import { WhatCannotBeMapped } from '@/components/ComplexAnalysis/Conformal/WhatCannotBeMapped';
import { CylinderToWing } from '@/components/ComplexAnalysis/Wings/CylinderToWing';
import { WindTunnel } from '@/components/ComplexAnalysis/Wings/WindTunnel';
import { FlowPastYourShape } from '@/components/ComplexAnalysis/Wings/FlowPastYourShape';
import { CapacitorEdge } from '@/components/ComplexAnalysis/Wings/CapacitorEdge';
import { ChainOfDiscs } from '@/components/ComplexAnalysis/Continuation/ChainOfDiscs';
import { GammaStepByStep } from '@/components/ComplexAnalysis/Continuation/GammaStepByStep';
import { ZetaPastTheEdge } from '@/components/ComplexAnalysis/Continuation/ZetaPastTheEdge';
import { NaturalBoundary } from '@/components/ComplexAnalysis/Continuation/NaturalBoundary';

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
    ['TurnTheSphere', TurnTheSphere],
    ['ThreePointsDecide', ThreePointsDecide],
    ['FourFlows', FourFlows],
    ['AnglesSurvive', AnglesSurvive],
    ['MapYourShape', MapYourShape],
    ['WhatCannotBeMapped', WhatCannotBeMapped],
    ['CylinderToWing', CylinderToWing],
    ['WindTunnel', WindTunnel],
    ['FlowPastYourShape', FlowPastYourShape],
    ['CapacitorEdge', CapacitorEdge],
    ['ChainOfDiscs', ChainOfDiscs],
    ['GammaStepByStep', GammaStepByStep],
    ['ZetaPastTheEdge', ZetaPastTheEdge],
    ['NaturalBoundary', NaturalBoundary],
  ])('%s', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('and the drawing code ran', () => expect(drawn.calls).toBeGreaterThan(1000));
});

describe('what the demos say', () => {
  it('the equator turned a quarter turn about the real axis is a straight line', () => {
    render(<TurnTheSphere />);
    expect(text()).toContain('The shadow is a circle');
    slide('turn of the sphere', 90);
    expect(text()).toContain('its shadow is a straight line');
  });
  it('names the four kinds of Möbius map from the matrix alone', () => {
    render(<FourFlows />);
    for (const kind of ['elliptic', 'hyperbolic', 'loxodromic', 'parabolic']) {
      fireEvent.click(screen.getByRole('radio', { name: kind }));
      expect(stat('kind, worked out from a, b, c, d')).toBe(kind);
    }
    expect(stat('(a + d)²/(ad − bc)')).toBe('4');
  });
  it('the lift is the circulation, and vanishes without it', () => {
    render(<CylinderToWing />);
    expect(stat('lift, added up round the wing')).toBe(stat('circulation Γ, with density and wind speed 1'));
    expect(stat('drag, added up round the wing')).toBe('0.000');
    fireEvent.click(screen.getByRole('radio', { name: 'no circulation' }));
    expect(stat('lift, added up round the wing')).toBe('0.000');
    expect(stat('speed of the air at the sharp edge')).toBe('huge');
  });
  it('the measured wing stalls and the ideal one does not', () => {
    render(<WindTunnel />);
    slide('measurement', 15);
    expect(stat('lift coefficient, measured')).toBe('0.997');
    expect(Number(stat('lift coefficient, ideal'))).toBeGreaterThan(2);
    expect(text()).toContain('The wing has stalled');
  });
  it('√z carried over the top and underneath arrives with opposite signs', async () => {
    render(<ChainOfDiscs />);
    expect(stat('value carried to the last centre')).toBe('1.140i');
    fireEvent.click(screen.getByRole('radio', { name: 'underneath' }));
    await waitFor(() => expect(stat('value carried to the last centre')).toBe('−1.140i'));
    fireEvent.click(screen.getByRole('radio', { name: 'once round' }));
    await waitFor(() => expect(text()).toContain('arrived on another branch'));
    fireEvent.click(screen.getByRole('radio', { name: 'twice round' }));
    await waitFor(() => expect(text()).toContain('has come back to it'));
    fireEvent.click(screen.getByRole('radio', { name: 'straight at 0' }));
    await waitFor(() => expect(text()).toContain('cannot get past it'));
  });
  it('Γ(−½) comes out of the integral and one division', () => {
    render(<GammaStepByStep />);
    fireEvent.click(screen.getByRole('radio', { name: 'z = −½' }));
    expect(text()).toContain('−3.544908');
  });
  it('ζ(−1) is −1/12 though neither series converges', () => {
    render(<ZetaPastTheEdge />);
    fireEvent.click(screen.getByRole('radio', { name: 's = −1' }));
    expect(stat('ζ(s)')).toBe('−0.0833');
  });
});

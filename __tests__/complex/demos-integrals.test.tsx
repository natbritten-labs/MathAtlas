import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { exerciseComponent } from '../proofs/driveDemo';
import { installStrictCanvas } from './strictCanvas';
import { LevelCurves } from '@/components/ComplexAnalysis/Harmonic/LevelCurves';
import { MeanOnACircle } from '@/components/ComplexAnalysis/Harmonic/MeanOnACircle';
import { PaintTheEdge } from '@/components/ComplexAnalysis/Harmonic/PaintTheEdge';
import { AddSmallArrows } from '@/components/ComplexAnalysis/Contours/AddSmallArrows';
import { CountTurns } from '@/components/ComplexAnalysis/Contours/CountTurns';
import { DeformThePath } from '@/components/ComplexAnalysis/Contours/DeformThePath';
import { RebuildTheInside } from '@/components/ComplexAnalysis/CauchyFormula/RebuildTheInside';
import { EveryDerivative } from '@/components/ComplexAnalysis/CauchyFormula/EveryDerivative';
import { ZerosMustExist } from '@/components/ComplexAnalysis/CauchyFormula/ZerosMustExist';
import { GrowTheDisc } from '@/components/ComplexAnalysis/Series/GrowTheDisc';
import { WhyItStops } from '@/components/ComplexAnalysis/Series/WhyItStops';
import { LaurentRings } from '@/components/ComplexAnalysis/Series/LaurentRings';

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
    ['LevelCurves', LevelCurves],
    ['MeanOnACircle', MeanOnACircle],
    ['PaintTheEdge', PaintTheEdge],
    ['AddSmallArrows', AddSmallArrows],
    ['CountTurns', CountTurns],
    ['DeformThePath', DeformThePath],
    ['RebuildTheInside', RebuildTheInside],
    ['EveryDerivative', EveryDerivative],
    ['ZerosMustExist', ZerosMustExist],
    ['GrowTheDisc', GrowTheDisc],
    ['WhyItStops', WhyItStops],
    ['LaurentRings', LaurentRings],
  ])('%s', (_, Demo) => exerciseComponent(Demo), 60_000);

  it('and the drawing code ran', () => expect(drawn.calls).toBeGreaterThan(1000));
});

describe('what the demos say', () => {
  it('a harmonic function is its own average, and |z|² is not', () => {
    render(<MeanOnACircle />);
    expect(stat('average of u round the circle')).toBe(stat('u at the centre'));
    fireEvent.click(screen.getByText('|z|², not harmonic'));
    expect(stat('average of u round the circle')).not.toBe(stat('u at the centre'));
  });
  it('bending the path over the pole changes the integral, and back again restores it', () => {
    render(<DeformThePath />);
    const start = stat('integral along your path');
    expect(start).toBe(stat('integral along the fixed path'));
    fireEvent.click(screen.getByText('over the top'));
    expect(stat('integral along your path')).not.toBe(start);
    fireEvent.click(screen.getByText('far underneath'));
    expect(stat('integral along your path')).toBe(start);
  });
});

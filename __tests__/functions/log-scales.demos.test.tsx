import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RatioRuler } from '@/components/Functions/LogScales/RatioRuler';
import { PaperChooser } from '@/components/Functions/LogScales/PaperChooser';
import { PowerLawLab } from '@/components/Functions/LogScales/PowerLawLab';
import { bend, onPaper } from '@/lib/functions/paper';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

describe('Log Scales demos', () => {
  it('survive every control', () => {
    for (const Demo of [RatioRuler, PaperChooser, PowerLawLab]) exerciseComponent(Demo);
  });

  it('ruler: the four scales', () => {
    const { container } = render(<RatioRuler />);
    expect(container.textContent).toMatch(/From 60 dB to 100 dB the sound intensity is multiplied by 10,000.*together make 103 dB/);
    choose('Acidity');
    expect(container.textContent).toMatch(/From pH 7\.0 to pH 2\.0 the hydrogen-ion concentration is multiplied by 100,000/);
    choose('Earthquake magnitude');
    expect(container.textContent).toMatch(/energy released is multiplied by 1000.*goes up about 100 times/);
    choose('Musical pitch');
    expect(container.textContent).toMatch(/From 261\.6 Hz to 440 Hz.*9 semitones/);
  });

  it('paper: each family is straight on its own paper', () => {
    const { container } = render(<PaperChooser />);
    expect(container.textContent).toMatch(/strays from a straight line/);
    choose('Log up the side');
    expect(container.textContent).toMatch(/this is exponential. Adding 1 to x always multiplies y by 1\.5\./);
    choose('Log both ways');
    press('2x^1.5');
    expect(container.textContent).toMatch(/power law\. The slope is the power: 1\.5\./);
    press('x^2 + 50');
    expect(container.textContent).toMatch(/None of the three papers/);
    expect(bend(onPaper((x) => 4 * x ** -2.5, { logX: true, logY: true }, 1, 50))).toBeLessThan(1e-12);
  });

  it('laboratory: best exponents', () => {
    const { container } = render(<PowerLawLab />);
    press('Best fit');
    expect(container.textContent).toMatch(/exponent 1\.50.*three halves/);
    choose('Earthquakes');
    press('Best fit');
    expect(container.textContent).toMatch(/exponent −1\.09.*about ten times as rare/);
  });
});

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { WaveBuilder } from '@/components/Functions/Waves/WaveBuilder';
import { DaylightFit } from '@/components/Functions/Waves/DaylightFit';
import { TideTaker } from '@/components/Functions/Waves/TideTaker';
import { exerciseComponent } from '../proofs/driveDemo';

afterEach(cleanup);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (name: string, value: number) => fireEvent.change(screen.getByLabelText(name), { target: { value: String(value) } });

describe('Waves and Periodic Functions demos', () => {
  it('survive every control', () => {
    for (const Demo of [WaveBuilder, DaylightFit, TideTaker]) exerciseComponent(Demo);
  });

  it('builder: the crest handle sets the period and amplitude', () => {
    const { container } = render(<WaveBuilder />);
    expect(container.textContent).toContain('y = 1 + 2 sin(2π(x − 1) / 6)');
    const crest = container.querySelector('[data-handle="First crest"]')!;
    fireEvent.keyDown(crest, { key: 'ArrowRight' });
    fireEvent.keyDown(crest, { key: 'ArrowUp' });
    expect(container.textContent).toContain('y = 1 + 2.25 sin(2π(x − 1) / 7)');
    expect(container.textContent).toMatch(/swings between −1\.25 and 3\.25/);
  });

  it('daylight: how well one wave does in each city', () => {
    const { container } = render(<DaylightFit />);
    const least = () => Number(/one year misses by ([\d.]+)\./.exec(container.textContent ?? '')?.[1]);
    press('Best wave for Boston');
    expect(least()).toBeCloseTo(4.1, 1);
    expect(container.textContent).toMatch(/within a few minutes/);
    choose('Anchorage');
    expect(least()).toBeCloseTo(17.7, 1);
    press('Best wave for Anchorage');
    expect(container.textContent).toMatch(/but not quite one/);
    choose('Punta Arenas');
    press('Best wave for Punta Arenas');
    expect(container.textContent).toMatch(/turned over/);
  });

  it('tides: the best single period is the Moon’s, and more waves miss less', () => {
    const { container } = render(<TideTaker />);
    const lone = (p: number) => {
      slide('Try a single wave of period', p);
      return Number(/hours misses by ([\d.]+) cm/.exec(container.textContent ?? '')?.[1]);
    };
    expect(lone(12.42)).toBeLessThan(31);
    expect(lone(12)).toBeGreaterThan(80);
    expect(container.textContent).toMatch(/switched on misses by 30\.2 cm/);
    for (const name of ['Moon near and far', 'Sun, twice a day', 'Daily, 23.93 hours', 'Daily, 25.82 hours']) press(name);
    expect(container.textContent).toMatch(/5 waves switched on together miss by 9\.81 cm/);
  });
});

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CoolingRod } from '@/components/Fourier/Heat/CoolingRod';
import { GridVsFourier } from '@/components/Fourier/Heat/GridVsFourier';
import { RingAndRod } from '@/components/Fourier/Heat/RingAndRod';
import { exerciseComponent, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

const slider = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe('Heat equation demos', () => {
  it('survives every control', () => {
    for (const Demo of [CoolingRod, GridVsFourier, RingAndRod]) exerciseComponent(Demo);
  });

  it('cooling rod: reports how much of each mode survives', () => {
    const { container } = render(<CoolingRod />);
    expect(container.textContent).toMatch(/Draw a temperature/);
    fireEvent.change(slider('time t'), { target: { value: '0.2' } });
    // e^(−0.2) = 81.9%, and modes up to √(ln 100 / 0.2) ≈ 4.8 are above 1%
    expect(container.textContent).toMatch(/mode 1 keeps 81\.9%/);
    expect(container.textContent).toMatch(/Only modes up to 4 still hold/);
    fireEvent.click(screen.getByRole('radio', { name: 'Insulated ends' }));
    fireEvent.change(slider('time t'), { target: { value: '2' } });
    expect(container.textContent).toMatch(/mode 1 keeps 13\.5%/);
    fireEvent.change(slider('time t'), { target: { value: '0' } });
    fireEvent.change(slider('modes used'), { target: { value: '3' } });
    expect(container.textContent).toMatch(/only the first 3 modes/);
  });

  it('cooling rod: drawing on the rod changes the start', () => {
    const { container } = render(<CoolingRod />);
    const surface = screen.getAllByLabelText('Draw the starting temperature')[0];
    fireEvent.pointerDown(surface, { clientX: 10, clientY: 10, pointerId: 1, buttons: 1 });
    fireEvent.pointerMove(surface, { clientX: 400, clientY: 300, pointerId: 1, buttons: 1 });
    fireEvent.pointerUp(surface);
    expect(container.textContent).toMatch(/Your drawing/);
    expectFinite(container);
  });

  it('grid: stable steps stay close to Fourier, unstable ones explode', () => {
    const { container } = render(<GridVsFourier />);
    for (let i = 0; i < 20; i++) fireEvent.click(screen.getByRole('button', { name: 'One step' }));
    expect(container.textContent).toMatch(/After 20 steps .* within 0\.0\d+ of Fourier/);
    fireEvent.change(slider('r = αΔt/Δx²'), { target: { value: '0.7' } });
    expect(container.textContent).toMatch(/is above ½/);
    act(() => {
      for (let i = 0; i < 200; i++) fireEvent.click(screen.getByRole('button', { name: 'One step' }));
    });
    expect(container.textContent).toMatch(/It exploded after \d+ steps/);
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(container.textContent).not.toMatch(/exploded/);
  });

  it('grid: a growing zigzag stays on the chart until it is declared exploded', () => {
    const { container } = render(<GridVsFourier />);
    fireEvent.change(slider('r = αΔt/Δx²'), { target: { value: '0.6' } });
    act(() => {
      for (let i = 0; i < 12; i++) fireEvent.click(screen.getByRole('button', { name: 'One step' }));
    });
    expect(container.textContent).not.toMatch(/exploded/);
    const svg = container.querySelector('svg[aria-label*="exact temperature"]')!;
    const height = Number(svg.getAttribute('viewBox')!.split(' ')[3]);
    for (const path of svg.querySelectorAll('path')) {
      const ys = Array.from((path.getAttribute('d') ?? '').matchAll(/[ML]\s*-?[\d.]+[ ,]+(-?[\d.]+)/g), (m) => Number(m[1]));
      for (const y of ys) expect(y >= 0 && y <= height).toBe(true);
    }
    expectFinite(container);
  });

  it('ring and rods: the ring and the insulated rod keep their heat', () => {
    const { container } = render(<RingAndRod />);
    fireEvent.change(slider('time t'), { target: { value: '6' } });
    expect(container.textContent).toMatch(/the ring is level at/);
    expect(container.textContent).toMatch(/100\.0%heat left: ring/);
    expect(container.textContent).toMatch(/100\.0%heat left: insulated rod/);
  });
});

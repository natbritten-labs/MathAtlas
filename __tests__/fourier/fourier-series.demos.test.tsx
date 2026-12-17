import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CoefficientIntegral } from '@/components/Fourier/FourierSeries/CoefficientIntegral';
import { PartialSums } from '@/components/Fourier/FourierSeries/PartialSums';
import { SmoothnessDecay } from '@/components/Fourier/FourierSeries/SmoothnessDecay';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Scribble on a drawing surface: jsdom has no layout, so give it a box first. */
function scribble(svg: Element, points: [number, number][]) {
  (svg as SVGSVGElement).getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 210, right: 600, bottom: 210, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.pointerDown(svg, { clientX: points[0][0], clientY: points[0][1], pointerId: 1 });
  for (const [x, y] of points.slice(1)) fireEvent.pointerMove(svg, { clientX: x, clientY: y, pointerId: 1 });
  fireEvent.pointerUp(svg, { pointerId: 1 });
}

describe('Fourier Series demos survive every control', () => {
  it('coefficient integral: symmetry, sweeping and drawing', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const { container } = render(<CoefficientIntegral />);
    exerciseDemo(container);
    // Pressing every button started a sweep; let it finish.
    act(() => vi.advanceTimersByTime(5000));
    fireEvent.click(screen.getByRole('radio', { name: 'Square' }));
    fireEvent.click(screen.getByRole('radio', { name: /cos nx/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'harmonic n' }), { target: { value: 3 } });
    expect(screen.getByText(/an odd wave has no cosines/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /sin nx/ }));
    expect(screen.getByText(/the formula gives 0.4244/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sweep the integral' }));
    expect(screen.getByText(/Sweeping/)).toBeTruthy();
    act(() => vi.advanceTimersByTime(5000));
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Clear the drawing' }));
    expect(screen.getByText(/The drawing is flat/)).toBeTruthy();
    scribble(screen.getByRole('img', { name: /which you can draw on/ }), [
      [40, 100],
      [300, 20],
      [590, 200],
      [1e6, -1e6],
    ]);
    expect((screen.getByRole('radio', { name: 'Your drawing' }) as HTMLElement).getAttribute('data-state')).toBe('on');
    expectFinite(container);
  });

  it('partial sums: zero terms, the energy counter, and a single-point drawing', () => {
    const { container } = render(<PartialSums />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Sawtooth' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start again' }));
    expect(screen.getByText(/With no harmonics the sum is just the average value/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Smooth bump' }));
    fireEvent.change(screen.getByRole('slider', { name: 'number of harmonics N' }), { target: { value: 20 } });
    expect(screen.getByText(/hard to tell from the violet one/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear the drawing' }));
    scribble(screen.getByRole('img', { name: /which you can draw on/ }), [[300, 50]]);
    expectFinite(container);
  });

  it('smoothness and decay: each preset’s exponent matches its formula', () => {
    const { container } = render(<SmoothnessDecay />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Square' }));
    expect(screen.getByText(/fall like 1\/n¹/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Triangle' }));
    expect(screen.getByText(/fall like 1\/n²/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Smooth arches' }));
    expect(screen.getByText(/fall like 1\/n³/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Smooth bump' }));
    expect(screen.getByText(/geometric decay/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear the drawing' }));
    expect(screen.getByText(/A flat drawing has no harmonics/)).toBeTruthy();
    scribble(screen.getByRole('img', { name: /which you can draw on/ }), [
      [36, 150],
      [200, 150],
      [201, 30],
      [400, 30],
      [401, 150],
    ]);
    expect(screen.getByText(/Your drawing’s coefficients fall like/)).toBeTruthy();
    expectFinite(container);
  });

  it('coefficient integral: a₀ is explained as twice the average, not as an amount of cos 0x', () => {
    render(<CoefficientIntegral />);
    fireEvent.click(screen.getByRole('radio', { name: 'Pulse' }));
    fireEvent.click(screen.getByRole('radio', { name: /cos nx/ }));
    fireEvent.change(screen.getByRole('slider', { name: 'harmonic n' }), { target: { value: 0 } });
    expect(screen.getByText(/twice its average value/)).toBeTruthy();
    expect(screen.queryByText(/of cos 0x/)).toBeNull();
  });
});

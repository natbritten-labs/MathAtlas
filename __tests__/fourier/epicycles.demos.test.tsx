import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DrawEpicycles } from '@/components/Fourier/Epicycles/DrawEpicycles';
import { CircleSpectrum } from '@/components/Fourier/Epicycles/CircleSpectrum';
import { ErrorCurve } from '@/components/Fourier/Epicycles/ErrorCurve';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';
import { seededRandom } from '@/lib/fourier/random';

installBrowserStubs();
afterEach(cleanup);

/** Give an SVG a 400 × 400 box (jsdom has no layout) and drag the pointer through the points. */
function draw(svg: Element, points: [number, number][]) {
  (svg as SVGSVGElement).getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.pointerDown(svg, { clientX: points[0][0], clientY: points[0][1], pointerId: 1 });
  for (const [x, y] of points.slice(1)) fireEvent.pointerMove(svg, { clientX: x, clientY: y, pointerId: 1 });
  fireEvent.pointerUp(svg, { pointerId: 1 });
}

const pad = () => screen.getAllByRole('img', { name: /drag to draw/ })[0];

describe('Epicycles demos survive every control and every drawing', () => {
  it('draw with circles: empty, one point, a figure-eight scribble and a huge drawing', () => {
    const { container } = render(<DrawEpicycles />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Your drawing' }));
    expect(screen.getByText(/Nothing to draw yet/)).toBeTruthy();
    draw(pad(), [[200, 200]]);
    expect(screen.getByText(/A single point is one circle of radius 0/)).toBeTruthy();
    expectFinite(container);
    // A self-intersecting bow tie.
    draw(pad(), [
      [100, 100],
      [300, 300],
      [300, 100],
      [100, 300],
    ]);
    fireEvent.change(screen.getByRole('slider', { name: 'number of circles' }), { target: { value: 256 } });
    expect(screen.getByText(/crosses itself 1 time/)).toBeTruthy();
    // Ten thousand random points, some far outside the box.
    const r = seededRandom(3);
    draw(
      pad(),
      Array.from({ length: 10000 }, () => [r() * 4000 - 2000, r() * 4000 - 2000] as [number, number]),
    );
    expectFinite(container);
  });

  it('circle spectrum: largest-first beats slowest-first', () => {
    const { container } = render(<CircleSpectrum />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Heart' }));
    fireEvent.change(screen.getByRole('slider', { name: 'circles kept' }), { target: { value: 6 } });
    expect(screen.getByText(/Largest-first always wins/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Circle' }));
    fireEvent.change(screen.getByRole('slider', { name: 'circles kept' }), { target: { value: 2 } });
    expectFinite(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Your drawing' }));
    expect(screen.getByText(/Draw a closed curve, or pick one/)).toBeTruthy();
    expectFinite(container);
  });

  it('error curve: smooth versus cornered, and a degenerate drawing', () => {
    const { container } = render(<ErrorCurve />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Figure-eight' }));
    fireEvent.change(screen.getByRole('slider', { name: 'circles' }), { target: { value: 30 } });
    expect(screen.getByText(/faster than any power law/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Star' }));
    expect(screen.getByText(/corners or sharp turns are slowing it down/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Your drawing' }));
    draw(pad(), [
      [50, 50],
      [50, 50],
    ]);
    expect(screen.getByText(/A curve with no size/)).toBeTruthy();
    expectFinite(container);
  });

  it('error curve: the square’s error vanishes once its few circles are in, and is not called smooth', () => {
    render(<ErrorCurve />);
    fireEvent.click(screen.getByRole('radio', { name: 'Square' }));
    fireEvent.change(screen.getByRole('slider', { name: 'circles' }), { target: { value: 30 } });
    expect(screen.queryByText(/mark of a smooth curve/)).toBeNull();
    expect(screen.getByText(/symmetry rules out every other frequency/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: 'circles' }), { target: { value: 100 } });
    expect(screen.getByText(/the error is gone, up to rounding/)).toBeTruthy();
  });
});

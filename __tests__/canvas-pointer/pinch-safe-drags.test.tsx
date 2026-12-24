import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { KuratowskiTheorem } from '@/components/GraphTheory/KuratowskiTheorem';
import { PlanarityTester } from '@/components/GraphTheory/PlanarityTester';
import { GameOfLife } from '@/components/Fractals/CellularAutomata/GameOfLife';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';

// Drag canvases keep two-finger pinch-zoom (touch-action: pinch-zoom), so a
// pinch can start in the middle of a one-finger drag. It must end the drag
// cleanly: the second finger or a pointercancel cancels it.

const context = new Proxy({}, { get: (_t, prop: string) => (prop === 'measureText' ? () => ({ width: 6 }) : () => {}), set: () => true });
let displayScale = 1;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (type: string) {
    return (type === '2d' ? context : null) as never; // no WebGL: the Mandelbrot explorer shows its fallback
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLCanvasElement) {
    const width = this.width * displayScale;
    const height = this.height * displayScale;
    return { left: 0, top: 0, right: width, bottom: height, x: 0, y: 0, width, height, toJSON: () => ({}) } as DOMRect;
  });
});
afterAll(() => vi.restoreAllMocks());
afterEach(() => {
  cleanup();
  displayScale = 1;
  vi.useRealTimers();
});

// Pointer events at drawing point (x, y), as a touch pointer. Finger 1 is the
// lone first finger (primary); other ids are extra fingers unless stated.
const at = (x: number, y: number, pointerId = 1, isPrimary = pointerId === 1) => ({
  clientX: x * displayScale,
  clientY: y * displayScale,
  pointerId,
  isPrimary,
  button: 0,
  pointerType: 'touch',
});

describe('useSinglePointerDrag', () => {
  function Harness({ log }: { log: string[] }) {
    const drag = useSinglePointerDrag({
      onStart: (e) => (log.push(`start ${e.pointerId}`), { id: e.pointerId }),
      onMove: (e, s) => log.push(`move ${e.pointerId} of ${s.id}`),
      onEnd: (s) => log.push(`end ${s.id}`),
      onCancel: (s) => log.push(`cancel ${s.id}`),
    });
    return <canvas data-testid="c" {...drag} />;
  }

  it('ends on pointerup and ignores the lostpointercapture that follows', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, at(1, 1));
    fireEvent.pointerMove(c, at(2, 2));
    fireEvent.pointerUp(c, at(2, 2));
    fireEvent.lostPointerCapture(c, at(2, 2));
    fireEvent.pointerMove(c, at(3, 3));
    expect(log).toEqual(['start 1', 'move 1 of 1', 'end 1']);
  });

  it('cancels on pointercancel, and later moves do nothing', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, at(1, 1));
    fireEvent.pointerCancel(c, at(1, 1));
    fireEvent.pointerMove(c, at(3, 3));
    fireEvent.pointerUp(c, at(3, 3));
    expect(log).toEqual(['start 1', 'cancel 1']);
  });

  it('cancels when capture is lost mid-drag', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, at(1, 1));
    fireEvent.lostPointerCapture(c, at(1, 1));
    expect(log).toEqual(['start 1', 'cancel 1']);
  });

  it('treats a second pointer as a pinch: cancels and does not start a new drag', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, at(1, 1, 1));
    fireEvent.pointerDown(c, at(5, 5, 2));
    fireEvent.pointerMove(c, at(6, 6, 2));
    fireEvent.pointerMove(c, at(2, 2, 1));
    expect(log).toEqual(['start 1', 'cancel 1']);
    // Once both fingers lift, a new one-finger drag works.
    fireEvent.pointerUp(c, at(2, 2, 1));
    fireEvent.pointerUp(c, at(6, 6, 2));
    fireEvent.pointerDown(c, at(1, 1, 3, true));
    expect(log.at(-1)).toBe('start 3');
  });
});

describe('drag canvases keep pinch-zoom', () => {
  it.each([
    ['Kuratowski', () => render(<KuratowskiTheorem />)],
    ['Planarity', () => render(<PlanarityTester />)],
    ['Game of Life', () => render(<GameOfLife initialPattern="clear" />)],
  ])('%s', (_name, mount) => {
    const { container } = mount();
    const canvas = container.querySelector('canvas')!;
    expect(canvas.style.touchAction).toBe('pinch-zoom');
  });

  // The Mandelbrot explorer handles pinches itself. One finger scrolls the page until a button gives it the picture.
  it('Mandelbrot', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('coarse'), media: query, addEventListener() {}, removeEventListener() {} }));
    const { container } = render(<MandelbrotExplorer />);
    const canvas = container.querySelector('canvas')!;
    expect(canvas.style.touchAction).toBe('pan-y');
    fireEvent.click(screen.getByRole('button', { name: 'Move the picture with one finger' }));
    expect(canvas.style.touchAction).toBe('none');
    vi.unstubAllGlobals();
  });
});

describe('Planarity tester drag', () => {
  // Preset K4 draws A–C across B–D: one crossing. Moving A to (200, 180) removes it.
  const crossings = () => screen.getByText('Edge Crossings').previousElementSibling!.textContent;

  it.each([1, 0.75])('a pinch mid-drag puts the vertex back (display scale %s)', (scale) => {
    displayScale = scale;
    render(<PlanarityTester />);
    const canvas = screen.getByLabelText('Planarity tester - drag vertices');
    expect(crossings()).toBe('1');
    fireEvent.pointerDown(canvas, at(200, 50));
    fireEvent.pointerMove(canvas, at(200, 180));
    expect(crossings()).toBe('0');
    fireEvent.pointerCancel(canvas, at(200, 180));
    expect(crossings()).toBe('1');
    fireEvent.pointerMove(canvas, at(200, 180)); // no stale drag
    expect(crossings()).toBe('1');
  });

  it('a normal release keeps the move', () => {
    render(<PlanarityTester />);
    const canvas = screen.getByLabelText('Planarity tester - drag vertices');
    fireEvent.pointerDown(canvas, at(200, 50));
    fireEvent.pointerMove(canvas, at(200, 180));
    fireEvent.pointerUp(canvas, at(200, 180));
    fireEvent.lostPointerCapture(canvas, at(200, 180));
    expect(crossings()).toBe('0');
  });
});

describe('Game of Life painting', () => {
  // A horizontal blinker at cells (10..12, 10); cells are 6 px, so centres at x = 63, 69, 75.
  const status = () => {
    const text = screen.getByText(/^Generation:/).parentElement!.textContent!;
    return { generation: Number(/Generation: (\d+)/.exec(text)![1]), population: Number(/Population: (\d+)/.exec(text)![1]) };
  };
  function paintBlinker(canvas: HTMLElement) {
    fireEvent.pointerDown(canvas, at(63, 63));
    fireEvent.pointerMove(canvas, at(69, 63));
    fireEvent.pointerMove(canvas, at(75, 63));
  }
  const mount = () => {
    const { container } = render(<GameOfLife initialPattern="clear" />);
    return container.querySelector('canvas')!;
  };

  it('a normal release keeps the paint', () => {
    displayScale = 0.5;
    const canvas = mount();
    paintBlinker(canvas);
    fireEvent.pointerUp(canvas, at(75, 63));
    fireEvent.lostPointerCapture(canvas, at(75, 63));
    expect(status()).toEqual({ generation: 0, population: 3 });
  });

  it('paused: a second finger takes back the stroke', () => {
    const canvas = mount();
    paintBlinker(canvas);
    expect(status().population).toBe(3);
    fireEvent.pointerDown(canvas, at(300, 300, 2));
    expect(status()).toEqual({ generation: 0, population: 0 });
  });

  it('paused: after a Step, cancelling keeps the stepped grid', () => {
    const canvas = mount();
    paintBlinker(canvas);
    fireEvent.click(screen.getByRole('button', { name: 'Step' }));
    // The blinker is now vertical; reverting the painted cells would remove its middle cell.
    expect(status()).toEqual({ generation: 1, population: 3 });
    fireEvent.pointerCancel(canvas, at(75, 63));
    expect(status()).toEqual({ generation: 1, population: 3 });
  });

  it('a preset loaded mid-stroke stays; only cells painted after it are taken back', () => {
    const canvas = mount();
    paintBlinker(canvas);
    fireEvent.click(screen.getByRole('button', { name: 'glider' }));
    expect(status().population).toBe(5);
    fireEvent.pointerMove(canvas, at(63, 99));
    fireEvent.pointerMove(canvas, at(69, 99));
    expect(status().population).toBe(7);
    fireEvent.pointerCancel(canvas, at(69, 99));
    expect(status()).toEqual({ generation: 0, population: 5 });
  });

  it('running: a tick mid-stroke is never rolled back and generations keep counting', () => {
    vi.useFakeTimers();
    const canvas = mount();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    paintBlinker(canvas);
    act(() => vi.advanceTimersByTime(100)); // one tick at the default speed
    expect(status()).toEqual({ generation: 1, population: 3 });
    fireEvent.pointerDown(canvas, at(300, 300, 2)); // pinch
    expect(status()).toEqual({ generation: 1, population: 3 });
    act(() => vi.advanceTimersByTime(100));
    expect(status()).toEqual({ generation: 2, population: 3 });
  });
});

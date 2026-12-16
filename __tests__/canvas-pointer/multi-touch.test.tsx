import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { PlanarityTester } from '@/components/GraphTheory/PlanarityTester';
import { GameOfLife } from '@/components/Fractals/CellularAutomata/GameOfLife';

// Multi-touch on a drag canvas that keeps pinch-zoom: only a lone first finger
// may drag. A pinch's other fingers, wherever the first one landed, must never
// start a drag, and nothing new starts until every finger has lifted.

const context = new Proxy({}, { get: (_t, prop: string) => (prop === 'measureText' ? () => ({ width: 6 }) : () => {}), set: () => true });
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLCanvasElement) {
    return { left: 0, top: 0, right: this.width, bottom: this.height, x: 0, y: 0, width: this.width, height: this.height, toJSON: () => ({}) } as DOMRect;
  });
});
afterAll(() => vi.restoreAllMocks());
afterEach(cleanup);

const touch = (x: number, y: number, pointerId: number, isPrimary: boolean) => ({
  clientX: x, clientY: y, pointerId, isPrimary, button: 0, pointerType: 'touch',
});
const mouse = (x: number, y: number) => ({ clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, pointerType: 'mouse' });

function Harness({ log }: { log: string[] }) {
  const drag = useSinglePointerDrag({
    onStart: (e) => (log.push(`start ${e.pointerId}`), e.pointerId),
    onMove: (e, s) => log.push(`move ${e.pointerId} of ${s}`),
    onEnd: (s) => log.push(`end ${s}`),
    onCancel: (s) => log.push(`cancel ${s}`),
  });
  return <canvas data-testid="c" {...drag} />;
}

describe('useSinglePointerDrag with several fingers', () => {
  it('ignores a pinch whose first finger landed outside the element', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    // Finger 1 is on the page text, so the canvas never sees it; finger 2 lands on the canvas.
    fireEvent.pointerDown(c, touch(5, 5, 2, false));
    fireEvent.pointerMove(c, touch(9, 9, 2, false));
    fireEvent.pointerUp(c, touch(9, 9, 2, false));
    expect(log).toEqual([]);
  });

  it('starts nothing new mid-pinch after the second finger cancelled the drag', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, touch(1, 1, 1, true));
    fireEvent.pointerDown(c, touch(5, 5, 2, false)); // pinch: cancels
    fireEvent.pointerDown(c, touch(7, 7, 3, false)); // third finger while both are down
    fireEvent.pointerMove(c, touch(8, 8, 3, false));
    fireEvent.pointerUp(c, touch(1, 1, 1, true)); // finger 1 lifts; 2 and 3 stay
    fireEvent.pointerDown(c, touch(2, 2, 4, false)); // a re-press while others are down
    fireEvent.pointerMove(c, touch(3, 3, 4, false));
    expect(log).toEqual(['start 1', 'cancel 1']);
  });

  it('drags normally again once every finger has lifted', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, touch(1, 1, 1, true));
    fireEvent.pointerDown(c, touch(5, 5, 2, false));
    fireEvent.pointerCancel(c, touch(1, 1, 1, true));
    fireEvent.pointerUp(c, touch(5, 5, 2, false));
    fireEvent.pointerDown(c, touch(3, 3, 5, true));
    fireEvent.pointerMove(c, touch(4, 4, 5, true));
    fireEvent.pointerUp(c, touch(4, 4, 5, true));
    expect(log).toEqual(['start 1', 'cancel 1', 'start 5', 'move 5 of 5', 'end 5']);
  });

  it('is not stuck when lifts happened off the element: a fresh primary finger drags', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, touch(1, 1, 1, true));
    fireEvent.pointerDown(c, touch(5, 5, 2, false));
    // Both fingers lift somewhere the element never hears about.
    fireEvent.pointerDown(c, touch(3, 3, 6, true));
    expect(log).toEqual(['start 1', 'cancel 1', 'start 6']);
  });

  it('keeps mouse drags as they were: left button only', () => {
    const log: string[] = [];
    render(<Harness log={log} />);
    const c = screen.getByTestId('c');
    fireEvent.pointerDown(c, { ...mouse(1, 1), button: 2 });
    fireEvent.pointerUp(c, { ...mouse(1, 1), button: 2 });
    fireEvent.pointerDown(c, mouse(1, 1));
    fireEvent.pointerMove(c, mouse(2, 2));
    fireEvent.pointerUp(c, mouse(2, 2));
    expect(log).toEqual(['start 1', 'move 1 of 1', 'end 1']);
  });
});

describe('multi-touch on the demos', () => {
  it('Game of Life: a pinch starting off the canvas paints nothing', () => {
    const { container } = render(<GameOfLife initialPattern="clear" />);
    const canvas = container.querySelector('canvas')!;
    fireEvent.pointerDown(canvas, touch(63, 63, 2, false));
    fireEvent.pointerMove(canvas, touch(123, 63, 2, false));
    expect(screen.getByText(/Population:/).textContent).toBe('Population: 0');
    fireEvent.pointerDown(canvas, touch(63, 123, 3, false));
    fireEvent.pointerMove(canvas, touch(123, 123, 3, false));
    expect(screen.getByText(/Population:/).textContent).toBe('Population: 0');
  });

  it('Planarity: a pinch starting off the canvas moves no vertex', () => {
    render(<PlanarityTester />);
    const canvas = screen.getByLabelText('Planarity tester - drag vertices');
    const crossings = () => screen.getByText('Edge Crossings').previousElementSibling!.textContent;
    // A second finger on vertex A, which would remove the crossing if dragged to (200, 180).
    fireEvent.pointerDown(canvas, touch(200, 50, 2, false));
    fireEvent.pointerMove(canvas, touch(200, 180, 2, false));
    fireEvent.pointerUp(canvas, touch(200, 180, 2, false));
    expect(crossings()).toBe('1');
  });

  it('Planarity: a third finger after the cancel moves no vertex', () => {
    render(<PlanarityTester />);
    const canvas = screen.getByLabelText('Planarity tester - drag vertices');
    const crossings = () => screen.getByText('Edge Crossings').previousElementSibling!.textContent;
    fireEvent.pointerDown(canvas, touch(320, 150, 1, true)); // vertex B
    fireEvent.pointerDown(canvas, touch(10, 10, 2, false)); // pinch
    fireEvent.pointerDown(canvas, touch(200, 50, 3, false)); // third finger on vertex A
    fireEvent.pointerMove(canvas, touch(200, 180, 3, false));
    expect(crossings()).toBe('1');
  });
});

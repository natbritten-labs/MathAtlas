import React, { useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';

// A 400 × 300 canvas whose 2D context accepts every call, so the board draws and its handlers run.
// The view below maps world (0, 0) to screen (200, 150) at 50 px per unit.
const context = new Proxy(
  {},
  {
    get: (_t, prop: string) =>
      prop === 'measureText'
        ? (s: string) => ({ width: s.length * 6 })
        : prop === 'getTransform'
          ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 })
          : () => {},
    set: () => true,
  },
);
beforeAll(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 400, height: 300 } as DOMRect);
  if (!('ResizeObserver' in window))
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} };
});
afterAll(() => vi.restoreAllMocks());
afterEach(cleanup);

const VIEW = { xMin: -4, xMax: 4, yMin: -3, yMax: 3 };
const screen = (p: Vec) => [200 + 50 * p.x, 150 - 50 * p.y] as const;

type Spy = { points?: Record<string, Vec> };

function Board<K extends string>({ spy, ...options }: Parameters<typeof useBoard<K>>[0] & { spy: Spy }) {
  const { ref, points, bind } = useBoard<K>(options);
  spy.points = points;
  return <canvas ref={ref} data-testid="board" {...bind} />;
}

function press(canvas: HTMLElement, at: readonly [number, number], to?: readonly [number, number]) {
  fireEvent.pointerDown(canvas, { clientX: at[0], clientY: at[1], pointerId: 1, pointerType: 'mouse' });
  if (to) fireEvent.pointerMove(canvas, { clientX: to[0], clientY: to[1], pointerId: 1, pointerType: 'mouse' });
  fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'mouse' });
}

describe('dragging on the board', () => {
  it('only runs the constraint while a point is being moved, never on hover or press', () => {
    // Some demos update their own state inside the constraint, so hovering must not call it.
    const spy: Spy = {};
    const constrain = vi.fn((_id: 'P', p: Vec) => ({ x: p.x, y: 0 }));
    const { getByTestId } = render(
      <Board<'P'> spy={spy} view={VIEW} initial={{ P: { x: 1, y: 0 } }} constrain={constrain} draw={() => {}} />,
    );
    const canvas = getByTestId('board');
    fireEvent.pointerMove(canvas, { clientX: 250, clientY: 150, pointerId: 1, pointerType: 'mouse' });
    fireEvent.pointerDown(canvas, { clientX: 250, clientY: 150, pointerId: 1, pointerType: 'mouse' });
    expect(constrain).not.toHaveBeenCalled();
    fireEvent.pointerMove(canvas, { clientX: 300, clientY: 100, pointerId: 1, pointerType: 'mouse' });
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'mouse' });
    expect(constrain).toHaveBeenCalledTimes(1);
    expect(spy.points!.P.x).toBeCloseTo(2, 9);
    expect(spy.points!.P.y).toBe(0);
  });

  it('moves a whole-number-snapped point one step per arrow key', () => {
    const spy: Spy = {};
    const { getByTestId } = render(
      <Board<'P'>
        spy={spy}
        view={VIEW}
        initial={{ P: { x: 1, y: 1 } }}
        constrain={(_id, p) => ({ x: Math.round(p.x), y: Math.round(p.y) })}
        draw={() => {}}
      />,
    );
    const canvas = getByTestId('board');
    fireEvent.keyDown(canvas, { key: 'ArrowRight' });
    expect(spy.points!.P).toEqual({ x: 2, y: 1 });
    fireEvent.keyDown(canvas, { key: 'ArrowDown' });
    expect(spy.points!.P).toEqual({ x: 2, y: 0 });
  });

  it('keeps working after the point the arrow keys last moved is removed', () => {
    const spy: Spy = {};
    let remove: () => void = () => {};
    function Polygon() {
      const [initial] = useState<Record<string, Vec>>({ A: { x: 0, y: 0 }, B: { x: 1, y: 0 }, C: { x: 0, y: 1 } });
      const { ref, points, setPoints, bind } = useBoard<string>({ view: VIEW, initial, draw: () => {} });
      spy.points = points;
      remove = () =>
        setPoints((old) => {
          const next = { ...old };
          delete next.C;
          return next;
        });
      return <canvas ref={ref} data-testid="board" {...bind} />;
    }
    const { getByTestId } = render(<Polygon />);
    const canvas = getByTestId('board');
    press(canvas, screen({ x: 0, y: 1 }));
    act(() => remove());
    expect(() => fireEvent.keyDown(canvas, { key: 'ArrowRight' })).not.toThrow();
    expect(spy.points!.A.x).toBeGreaterThan(0);
    expect(spy.points!.C).toBeUndefined();
  });
});

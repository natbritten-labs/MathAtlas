import React, { useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GraphBoard, frame } from '@/components/GraphTheory/shared/GraphBoard';
import type { Pt } from '@/lib/graph-theory/graph';

// The board every hand-drawn graph uses: a vertex is found under the finger at any size, a pinch puts back
// what it interrupted, and the keyboard reaches everything the pointer does.

let [W, H] = [400, 300];
const context = new Proxy({}, { get: (_t, p: string) => (p === 'measureText' ? () => ({ width: 6 }) : p.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => W);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => H);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ left: 0, top: 0, right: W, bottom: H, x: 0, y: 0, width: W, height: H, toJSON: () => ({}) }) as DOMRect);
});
afterAll(() => (vi.restoreAllMocks(), vi.unstubAllGlobals()));
afterEach(() => (cleanup(), ([W, H] = [400, 300])));

const start: Pt[] = [[-0.8, -0.8], [0.8, -0.8], [0, 0.8]];
function Board({ log, link = false }: { log: string[]; link?: boolean }) {
  const [at, setAt] = useState<readonly Pt[]>(start);
  return (
    <>
      <GraphBoard
        graph={{ n: 3, edges: [[0, 1], [1, 2]] }}
        at={at}
        node={(v) => ({ label: 'ABC'[v] })}
        onMove={(v, p) => setAt(at.map((q, i) => (i === v ? p : q)))}
        onVertex={(v) => log.push(`vertex ${v}`)}
        onEdge={(k) => log.push(`edge ${k}`)}
        onGround={() => log.push('ground')}
        onLink={link ? (a, b) => log.push(`link ${a}${b}`) : undefined}
        label="Test."
      />
      <output>{at[0].map((v) => v.toFixed(2)).join()}</output>
    </>
  );
}
const px = (p: Pt) => {
  const f = frame(W, H);
  return [f.x(p[0]), f.y(p[1])];
};
const touch = ([clientX, clientY]: number[], pointerId = 1, isPrimary = pointerId === 1) => ({ clientX, clientY, pointerId, isPrimary, button: 0, pointerType: 'touch' });
const board = () => screen.getByLabelText(/^Test\./);
const first = () => document.querySelector('output')!.textContent;

describe('GraphBoard', () => {
  it.each([[400, 300], [860, 520], [340, 360]])('finds vertices, edges and empty ground at %s × %s', (w, h) => {
    [W, H] = [w, h];
    const log: string[] = [];
    render(<Board log={log} />);
    for (const p of [start[2], [0, -0.8], [-0.9, 0.9]] as Pt[]) {
      fireEvent.pointerDown(board(), touch(px(p)));
      fireEvent.pointerUp(board(), touch(px(p)));
    }
    expect(log).toEqual(['vertex 2', 'edge 0', 'ground']);
  });
  it('moves a vertex, and puts it back when a second finger lands', () => {
    render(<Board log={[]} />);
    const drag = () => (fireEvent.pointerDown(board(), touch(px(start[0]))), fireEvent.pointerMove(board(), touch(px([0, 0]))));
    drag();
    expect(first()).toBe('0.00,0.00');
    fireEvent.pointerDown(board(), touch([5, 5], 2, false));
    expect(first()).toBe('-0.80,-0.80');
    fireEvent.pointerMove(board(), touch([50, 50]));
    expect(first()).toBe('-0.80,-0.80');
    fireEvent.pointerUp(board(), touch([50, 50]));
    fireEvent.pointerUp(board(), touch([5, 5], 2, false));
    drag();
    fireEvent.pointerUp(board(), touch(px([0, 0])));
    expect(first()).toBe('0.00,0.00');
  });
  it('leaves a pinch to the page', () => {
    render(<Board log={[]} />);
    expect(board().style.touchAction).toBe('pinch-zoom');
  });
  it('ignores a finger that is not the first', () => {
    render(<Board log={[]} />);
    fireEvent.pointerDown(board(), touch(px(start[0]), 2, false));
    fireEvent.pointerMove(board(), touch(px([0, 0]), 2, false));
    expect(first()).toBe('-0.80,-0.80');
  });
  it('joins two vertices by dragging or by choosing both', () => {
    const log: string[] = [];
    render(<Board log={log} link />);
    fireEvent.pointerDown(board(), touch(px(start[0])));
    fireEvent.pointerMove(board(), touch(px(start[2])));
    fireEvent.pointerUp(board(), touch(px(start[2])));
    for (const key of ['Enter', 'ArrowRight', 'Enter']) fireEvent.keyDown(board(), { key });
    expect(log[0]).toBe('link 02');
    expect(log[1]).toBe('link 01');
  });
  it('works from the keyboard and says where it is', () => {
    const log: string[] = [];
    render(<Board log={log} />);
    fireEvent.keyDown(board(), { key: 'ArrowRight', shiftKey: true });
    expect(first()).toBe('-0.75,-0.80');
    fireEvent.keyDown(board(), { key: 'ArrowRight' });
    expect(screen.getByText('Vertex B')).toBeInTheDocument();
    fireEvent.keyDown(board(), { key: 'e' });
    expect(screen.getByText('Vertex B, edge to A')).toBeInTheDocument();
    for (const key of ['Delete', 'Enter', 'n']) fireEvent.keyDown(board(), { key });
    expect(log).toEqual(['edge 0', 'vertex 1', 'ground']);
  });
});

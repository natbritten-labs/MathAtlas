import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ChromaticNumberExplorer } from '@/components/GraphTheory/ChromaticNumberExplorer';
import { DirectedVsUndirected } from '@/components/GraphTheory/DirectedVsUndirected';
import { BifurcationDiagram } from '@/components/Fractals/Bifurcation/BifurcationDiagram';

// Regression tests for demos whose canvases CSS resizes (`w-full`). A click at a
// vertex's displayed centre must hit that vertex whether the canvas is shown
// larger (desktop) or smaller (phone) than its drawing size.

const context = new Proxy(
  {},
  {
    get: (_t, prop: string) =>
      prop === 'createImageData'
        ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
        : prop === 'measureText'
          ? (s: string) => ({ width: s.length * 6 })
          : () => {},
    set: () => true,
  },
);

// The displayed size for every canvas in a test, as a multiple of its drawing size.
let displayScale = 1;

beforeAll(() => {
  // The Fractals canvases watch their own size, which jsdom cannot report.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLCanvasElement) {
    const width = this.width * displayScale;
    const height = this.height * displayScale;
    return { left: 0, top: 0, right: width, bottom: height, x: 0, y: 0, width, height, toJSON: () => ({}) } as DOMRect;
  });
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
afterEach(() => {
  cleanup();
  displayScale = 1;
});

// Click a canvas at the displayed position of drawing point (x, y).
function clickAt(canvas: HTMLElement, x: number, y: number) {
  fireEvent.click(canvas, { clientX: x * displayScale, clientY: y * displayScale });
}

const SIZES = [
  ['stretched (desktop)', 2],
  ['shrunk (phone)', 0.75],
] as const;

describe.each(SIZES)('Chromatic Number Explorer, canvas %s', (_name, scale) => {
  it('colours the vertex under the pointer', () => {
    displayScale = scale;
    render(<ChromaticNumberExplorer />);
    const canvas = screen.getByLabelText('Graph coloring canvas');
    // C5 vertices A (200, 40), B (320, 100) and E (80, 100) were unreachable when stretched.
    clickAt(canvas, 200, 40);
    expect(screen.getByRole('button', { name: /^Vertex A, Red\./ })).toBeInTheDocument();
    clickAt(canvas, 320, 100);
    clickAt(canvas, 80, 100);
    expect(screen.getByRole('button', { name: /^Vertex B, Red\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Vertex E, Red\./ })).toBeInTheDocument();
    expect(screen.getByText('Colors Used').previousElementSibling).toHaveTextContent('1');
  });
});

describe('Chromatic Number Explorer without a pointer', () => {
  it('colours vertices from the vertex buttons and announces the result', () => {
    render(<ChromaticNumberExplorer />);
    fireEvent.click(screen.getByRole('button', { name: 'Blue' }));
    fireEvent.click(screen.getByRole('button', { name: /^Vertex A, uncoloured/ }));
    expect(screen.getByRole('button', { name: /^Vertex A, Blue\./ })).toBeInTheDocument();
    expect(screen.getByText('A coloured Blue. 1 colour used, 0 conflicts.')).toBeInTheDocument();
  });
});

describe.each(SIZES)('Directed vs Undirected, canvases %s', (_name, scale) => {
  it.each([
    ['Undirected graph', /^Edges: 5 \| Edge notation: \{u, v\}/],
    ['Directed graph', /^Edges: 5 \| Edge notation: \(u, v\)/],
  ])('adds the A–C diagonal on the %s', (label, expected) => {
    displayScale = scale;
    render(<DirectedVsUndirected />);
    const canvas = screen.getByLabelText(label);
    // A is drawn at (80, 60) and C at (200, 160).
    clickAt(canvas, 80, 60);
    clickAt(canvas, 200, 160);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});

describe('Directed vs Undirected without a pointer', () => {
  it('adds an edge from two vertex buttons on the same graph', () => {
    render(<DirectedVsUndirected />);
    const group = screen.getByRole('group', { name: 'Directed graph vertices' });
    const [a, , c] = Array.from(group.querySelectorAll('button'));
    fireEvent.click(c);
    fireEvent.click(a);
    expect(screen.getByText(/^Edges: 5 \| Edge notation: \(u, v\)/)).toBeInTheDocument();
    expect(screen.getByText(/^Edges: 4 \| Edge notation: \{u, v\}/)).toBeInTheDocument();
  });
});

describe('Bifurcation diagram on a narrow screen', () => {
  it('selects r at the clicked position on the axis', () => {
    displayScale = 0.44; // 800 px drawn into a 352 px column
    render(<BifurcationDiagram />);
    const canvas = screen.getByLabelText('Bifurcation diagram of the logistic map');
    const { width } = canvas.getBoundingClientRect();
    const press = (share: number) => {
      fireEvent.pointerDown(canvas, { pointerId: 1, isPrimary: true, button: 0, clientX: share * width, clientY: 100 });
      fireEvent.pointerUp(canvas, { pointerId: 1, isPrimary: true, clientX: share * width, clientY: 100 });
    };
    // Full view spans r = 2.5 to 4.0, so the visual midpoint is r = 3.25.
    press(0.5);
    expect(screen.getByText(/Selected: r = 3\.2500/)).toBeInTheDocument();
    // The right edge reaches the chaotic end of the range.
    press(799 / 800);
    expect(screen.getByText(/Selected: r = 3\.998/)).toBeInTheDocument();
  });

  it('says when the selected r is outside the zoomed view', () => {
    render(<BifurcationDiagram />);
    expect(screen.queryByText(/outside this view/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Period-3 window' }));
    expect(screen.getByText(/Selected: r = 3\.7000/)).toHaveTextContent('Selected: r = 3.70000, outside this view');
  });
});

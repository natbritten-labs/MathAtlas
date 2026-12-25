import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BifurcationDiagram } from '@/components/Fractals/Bifurcation/BifurcationDiagram';

// Regression tests for demos whose canvases CSS resizes (`w-full`): a click must
// land where the reader sees it, whether the canvas is shown larger (desktop) or
// smaller (phone) than its drawing size.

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

import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Associahedron } from '@/components/Combinatorics/Catalan/Associahedron';
import { BinomialTheoremDemo } from '@/components/Combinatorics/Combinations/BinomialTheoremDemo';
import { PaintTheCube } from '@/components/Combinatorics/Symmetry/PaintTheCube';
import { exerciseDemo } from '../proofs/driveDemo';

/** The solid demos need WebGL. Without it they say so, and their controls go on working. */
describe('demos in three dimensions without a graphics card', () => {
  beforeAll(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
  });
  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  afterEach(cleanup);
  it.each(Object.entries({ Associahedron, BinomialTheoremDemo, PaintTheCube }))('%s', (_name, Demo: React.ComponentType) => {
    const { container } = render(<Demo />);
    expect(container.textContent).toMatch(/WebGL/);
    exerciseDemo(container);
    expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
  }, 60000);
});

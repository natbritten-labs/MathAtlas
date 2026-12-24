import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MengerSponge } from '@/components/Fractals/Geometry/MengerSponge';
import { LorenzAttractor3D } from '@/components/Fractals/Lorenz/LorenzAttractor3D';
import { AttractorGallery } from '@/components/Fractals/Attractors/AttractorGallery';
import { Mountains } from '@/components/Fractals/Random/Mountains';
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
  it.each(Object.entries({ MengerSponge, LorenzAttractor3D, AttractorGallery, Mountains }))('%s', (_name, Demo: React.ComponentType) => {
    const { container } = render(<Demo />);
    expect(container.textContent).toMatch(/WebGL|3D/);
    exerciseDemo(container);
    expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
  }, 60000);
});

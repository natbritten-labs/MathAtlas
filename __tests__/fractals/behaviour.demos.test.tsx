import React from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { opposite } from '@/components/Fractals/ChaosGame/ChaosGame';
import { DamageSpreading } from '@/components/Fractals/CellularAutomata/DamageSpreading';
import { OneBorder } from '@/components/Fractals/Coastline/OneBorder';
import { facing } from '@/components/Fractals/Random/Mountains';
import { paintDeep, type PaintReport } from '@/components/Fractals/shared/deepPainter';
import { FRACTAL_PALETTES } from '@/lib/fractals/coloring';
import { fixedPoint } from '@/lib/fractals/fixed';
import { landscape } from '@/lib/fractals/random';
import type { Scene } from '@/lib/fractals/scene';

describe('corners opposite each other', () => {
  const across = (m: number, j: number) => Array.from({ length: m }, (_, i) => i).filter((i) => opposite(i, j, m));
  it('are none in a triangle, one with an even number of corners and two with an odd number', () => {
    expect(across(3, 0)).toEqual([]);
    expect(across(4, 1)).toEqual([3]);
    expect(across(5, 0)).toEqual([2, 3]);
    expect(across(6, 5)).toEqual([2]);
  });
  it('are opposite both ways round', () => {
    for (const m of [3, 4, 5, 6]) for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) expect(opposite(i, j, m)).toBe(opposite(j, i, m));
  });
});

describe('the ground', () => {
  it('has its high side turned to the back, by the same amount at every roughness', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const turns = [0.1, 0.5, 0.95].map((H) => {
        const { side, heights } = landscape(4, H, seed);
        const a = facing(heights, side);
        // Height summed against position along the line of sight, which runs from the camera at (1, −1).
        let lean = 0;
        for (const i of [0, 1]) for (const j of [0, 1]) {
          const [x, y] = [2 * i - 1, 2 * j - 1];
          const [u, v] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
          lean += heights[(j * side + i) * (side - 1)] * (v - u);
        }
        expect(lean).toBeGreaterThan(0);
        return a;
      });
      expect(new Set(turns).size).toBe(1);
    }
  });
});

describe('what the demos say', () => {
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
  });
  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  afterEach(cleanup);
  it('tells a change that moves along from one that stays', () => {
    const { container } = render(<DamageSpreading />);
    fireEvent.click(screen.getByText('184: Drifts'));
    expect(container.textContent).toMatch(/moved \d+ cells to the (left|right)/);
    fireEvent.click(screen.getByText('108: Stays local'));
    expect(container.textContent).toMatch(/stays where it was made/);
    fireEvent.click(screen.getByText('168: Dies out'));
    for (let k = 0; k < 20; k++) {
      expect(container.textContent).toMatch(/died out/);
      fireEvent.click(screen.getByText('New random row'));
    }
  });
  it('credits the finer dividers whichever surveyor holds them', () => {
    const { container } = render(<OneBorder />);
    const [first, second] = screen.getAllByRole('slider');
    expect(container.textContent).toMatch(/The finer dividers give/);
    fireEvent.keyDown(first, { key: 'Home' });
    fireEvent.keyDown(second, { key: 'End' });
    expect(container.textContent).toMatch(/The finer dividers give \d+% more/);
    expect(container.textContent).not.toMatch(/-\d+%|−\d+%/);
  });
});

/** A 2D context that does nothing, for a painter that only needs somewhere to put its pictures. */
const plain = (canvas: HTMLCanvasElement) => ({
  canvas,
  createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(4 * width * height) }),
  putImageData() {},
  drawImage() {},
});

describe('painting when the browser lets us down', () => {
  const scene: Scene = { family: { kind: 'mandelbrot' }, view: { centre: fixedPoint(-0.5, 0), half: 1.5 }, steps: 60 };
  const look = { palette: FRACTAL_PALETTES[0], shading: 'smooth' } as const;
  const canvas = () => Object.assign(document.createElement('canvas'), { width: 96, height: 64 });
  /** Paint and wait for a finished picture. */
  const painted = (paint: typeof paintDeep, target: HTMLCanvasElement) =>
    new Promise<PaintReport>((resolve, reject) => {
      const stop = paint(target, scene, look, (r) => r.done && resolve(r));
      setTimeout(() => (stop(), reject(new Error('the picture was never finished'))), 8000);
    });
  beforeEach(() => {
    vi.stubGlobal('ImageData', class {
      data: Uint8ClampedArray;
      constructor(public width: number, public height: number) {
        this.data = new Uint8ClampedArray(4 * width * height);
      }
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  /** The painter keeps its card and its workers for the life of the page, so each test takes a new one. */
  const fresh = async () => (await import('@/components/Fractals/shared/deepPainter')).paintDeep;

  it.each([
    ['at once', 0],
    ['after the first, coarse picture', 1],
  ])('finishes the picture itself if the workers fail %s', async (_when, passes) => {
    let ended = 0;
    let seen = 0;
    vi.stubGlobal('Worker', class {
      onmessage: ((e: unknown) => void) | null = null;
      onerror: (() => void) | null = null;
      width = 0;
      done = false;
      postMessage(m: { id: number; row?: number; rows?: number; width?: number }) {
        if (m.width) {
          this.width = m.width;
          if (seen < passes) return;
        }
        setTimeout(() => {
          if (this.done) return;
          if (seen >= passes) return this.onerror?.();
          if (m.row === undefined) return;
          this.onmessage?.({ data: { id: m.id, row: m.row, rows: m.rows, values: new Float32Array(2 * this.width * m.rows!) } });
          if (m.row + m.rows! >= 48) {
            seen++;
            setTimeout(() => !this.done && this.onerror?.(), 5);
          }
        }, 0);
      }
      terminate() {
        this.done = true;
        ended++;
      }
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
      return (kind === '2d' ? plain(this) : null) as never;
    });
    expect((await painted(await fresh(), canvas())).arithmetic).toBe('cpu');
    expect(ended).toBeGreaterThan(0);
  });

  it('starts again without the graphics card if the browser takes it away', async () => {
    let lost = false;
    const gl = new Proxy({ isContextLost: () => lost } as Record<string, unknown>, {
      get: (t, key: string) => t[key] ?? (/^[A-Z0-9_]+$/.test(key) ? 1 : () => (key === 'drawArrays' ? void (lost = true) : {})),
    });
    vi.stubGlobal('Worker', undefined);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement, kind: string) {
      return (kind === '2d' ? plain(this) : lost ? null : gl) as never;
    });
    const big = Object.assign(document.createElement('canvas'), { width: 700, height: 460 });
    const paint = await fresh();
    const reports: PaintReport[] = [];
    await new Promise<void>((resolve, reject) => {
      const stop = paint(big, { ...scene, steps: 20000 }, look, (r) => (reports.push(r), r.arithmetic === 'cpu' && (stop?.(), resolve())));
      setTimeout(() => reject(new Error('never restarted')), 8000);
    });
    expect(reports[0].arithmetic).toBe('gpu');
  });
});

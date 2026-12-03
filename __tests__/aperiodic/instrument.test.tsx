import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TilingCanvas } from '@/components/Aperiodic/Instrument/TilingCanvas';
import {
  DEFAULT_STATE,
  MAX_GENERATIONS,
  STORAGE_KEY,
  applyCapabilities,
  sanitiseState,
  useTilingState,
} from '@/components/Aperiodic/Instrument/useTilingState';

/**
 * jsdom has no 2D canvas, so the component's renderer bails out on a null
 * context. Everything below is about state, capabilities and persistence, which
 * is where the behaviour that matters across lessons lives.
 */
function stubCanvas() {
  const noop = () => {};
  const context = {
    setTransform: noop,
    fillRect: noop,
    clearRect: noop,
    fill: noop,
    stroke: noop,
    drawImage: noop,
    lineWidth: 0,
    fillStyle: '',
    strokeStyle: '',
    lineJoin: '',
    lineCap: '',
  } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
}

/**
 * This environment's `window.localStorage` is a bare object with no methods, so
 * the tests supply one. It is also the cheapest way to be sure the hook only
 * touches storage through the API it claims to.
 */
function stubStorage() {
  const entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
    removeItem: (key: string) => void entries.delete(key),
    clear: () => entries.clear(),
    key: (index: number) => Array.from(entries.keys())[index] ?? null,
    get length() {
      return entries.size;
    },
  });
}

beforeEach(() => {
  stubStorage();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('reading stored state back', () => {
  it('falls back to the defaults for anything it does not recognise', () => {
    expect(sanitiseState(null)).toEqual(DEFAULT_STATE);
    expect(sanitiseState('nonsense')).toEqual(DEFAULT_STATE);
    expect(sanitiseState({ seed: 'Z', generations: 'lots', colourMode: 'rainbow' })).toEqual(
      DEFAULT_STATE,
    );
    expect(sanitiseState({ overlays: 'yes' })).toEqual(DEFAULT_STATE);
  });

  it('keeps the fields that do make sense', () => {
    const state = sanitiseState({
      seed: 'T',
      generations: 4,
      colourMode: 'hierarchy',
      hierarchyLevel: 2,
      overlays: { supertiles: true, matchingRules: 'maybe' },
      view: { x: 1, y: -2, scale: 8 },
    });
    expect(state.seed).toBe('T');
    expect(state.generations).toBe(4);
    expect(state.colourMode).toBe('hierarchy');
    expect(state.hierarchyLevel).toBe(2);
    expect(state.overlays).toEqual({ supertiles: true, matchingRules: false, corners: false });
    expect(state.view).toEqual({ x: 1, y: -2, scale: 8 });
  });

  it('clamps a generation the current build will not build', () => {
    expect(sanitiseState({ generations: 99 }).generations).toBe(MAX_GENERATIONS);
    expect(sanitiseState({ generations: 99 }, 2).generations).toBe(2);
    expect(sanitiseState({ generations: -4 }).generations).toBe(0);
    // and a level cannot outrun the generation it refers to
    expect(sanitiseState({ generations: 2, hierarchyLevel: 9 }).hierarchyLevel).toBe(2);
  });

  it('refuses a view that would divide by zero or overflow', () => {
    expect(sanitiseState({ view: { x: 0, y: 0, scale: 0 } }).view).toBeNull();
    expect(sanitiseState({ view: { x: 0, y: 0, scale: -3 } }).view).toBeNull();
    expect(sanitiseState({ view: { x: 0, y: 0, scale: 1e12 } }).view).toBeNull();
    expect(sanitiseState({ view: { x: NaN, y: 0, scale: 4 } }).view).toBeNull();
    expect(sanitiseState({ view: { x: 0, y: 0, scale: 1e-9 } }).view).toBeNull();
  });

  it('drops settings a lesson has not unlocked', () => {
    const stored = sanitiseState({
      seed: 'F',
      colourMode: 'hierarchy',
      overlays: { supertiles: true, matchingRules: true, corners: true },
    });
    const limited = applyCapabilities(
      stored,
      { seed: false, colouring: ['type', 'flat'], overlays: ['corners'] },
      DEFAULT_STATE,
    );
    expect(limited.seed).toBe(DEFAULT_STATE.seed);
    expect(limited.colourMode).toBe('type');
    expect(limited.overlays).toEqual({ supertiles: false, matchingRules: false, corners: true });
  });
});

describe('the state hook', () => {
  it('starts from the defaults, so the server and the client agree', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ seed: 'P', generations: 5, colourMode: 'flat' }),
    );
    const { result } = renderHook(() => useTilingState());
    // By the time renderHook returns, the hydrating effect has run — but the
    // very first render used the defaults, which is what hydration needs.
    expect(result.current.hydrated).toBe(true);
    expect(result.current.state.seed).toBe('P');
    expect(result.current.state.generations).toBe(5);
    expect(result.current.state.colourMode).toBe('flat');
  });

  it('writes changes back', () => {
    const { result } = renderHook(() => useTilingState());
    act(() => result.current.set('seed', 'T'));
    act(() => result.current.toggleOverlay('corners'));
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!);
    expect(stored.seed).toBe('T');
    expect(stored.overlays.corners).toBe(true);
  });

  it('shares one key between lessons, which is the point of it', () => {
    const first = renderHook(() => useTilingState());
    act(() => first.result.current.setView({ x: 3, y: 4, scale: 12 }));
    first.unmount();
    const second = renderHook(() => useTilingState());
    expect(second.result.current.state.view).toEqual({ x: 3, y: 4, scale: 12 });
  });

  it('does not carry a setting into a lesson that has not introduced it', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ generations: 5, seed: 'F' }));
    const { result } = renderHook(() =>
      useTilingState({ capabilities: { generations: false }, defaults: { generations: 0 } }),
    );
    expect(result.current.state.generations).toBe(0);
    expect(result.current.state.seed).toBe('F');
  });

  it('keeps the hierarchy level inside the generations it has', () => {
    const { result } = renderHook(() => useTilingState({ defaults: { generations: 4, hierarchyLevel: 3 } }));
    act(() => result.current.set('generations', 1));
    expect(result.current.state.hierarchyLevel).toBe(1);
    act(() => result.current.set('hierarchyLevel', 9));
    expect(result.current.state.hierarchyLevel).toBe(1);
  });

  it('survives storage being unreadable', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const { result } = renderHook(() => useTilingState());
    expect(result.current.state).toEqual(DEFAULT_STATE);
    expect(result.current.hydrated).toBe(true);
  });

  it('forgets nothing and remembers nothing when persistence is off', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ seed: 'T' }));
    const { result } = renderHook(() => useTilingState({ persist: false }));
    expect(result.current.state.seed).toBe('H');
    act(() => result.current.set('seed', 'P'));
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).seed).toBe('T');
  });

  it('resets to the lesson defaults and drops the view', () => {
    const { result } = renderHook(() => useTilingState({ defaults: { seed: 'P' } }));
    act(() => result.current.setView({ x: 1, y: 1, scale: 5 }));
    act(() => result.current.set('seed', 'F'));
    act(() => result.current.reset());
    expect(result.current.state.seed).toBe('P');
    expect(result.current.state.view).toBeNull();
  });
});

describe('the canvas', () => {
  beforeEach(stubCanvas);

  it('renders, and shows how big the patch it built is', () => {
    render(<TilingCanvas defaults={{ generations: 2 }} />);
    expect(screen.getByText('tiles in the patch')).toBeTruthy();
    // An H seed at generation 2 is 100 metatiles.
    expect(screen.getByText('100')).toBeTruthy();
  });

  it('shows only the controls the lesson has unlocked', () => {
    render(
      <TilingCanvas
        capabilities={{
          seed: false,
          generations: false,
          hierarchyLevel: false,
          colouring: false,
          overlays: false,
        }}
        defaults={{ generations: 1 }}
      />,
    );
    expect(screen.getByText('Fit to view')).toBeTruthy();
    expect(screen.queryByText('seed')).toBeNull();
    expect(screen.queryByText('generations')).toBeNull();
    expect(screen.queryByText('colour by')).toBeNull();
    expect(screen.queryByText('overlay')).toBeNull();
  });

  it('offers exactly the colouring modes it was given', () => {
    render(
      <TilingCanvas
        capabilities={{ colouring: ['type', 'flat'], overlays: false }}
        defaults={{ generations: 1 }}
      />,
    );
    expect(screen.getByText('metatile')).toBeTruthy();
    expect(screen.getByText('flat')).toBeTruthy();
    expect(screen.queryByText('generation')).toBeNull();
  });
});

/**
 * The renderer must not build paths one vertex at a time.
 *
 * `Path2D.moveTo` and `lineTo` cross into C++ on every call, at roughly seven
 * microseconds each in Chrome. An earlier version of the canvas called them
 * once per vertex, so a generation-6 frame — two million vertices — spent 47.6
 * seconds building its paths and froze the tab. The fix is to assemble the
 * geometry as SVG path text and let one native parse do the work.
 *
 * Nothing about that is visible to a test that never draws, and the original
 * measurements were taken under jsdom where `Path2D` does nothing at all, which
 * is exactly how a 47-second frame got recorded as 27.4 milliseconds. So this
 * test draws: it gives the canvas a real width, installs a `Path2D` that counts
 * what is asked of it, and requires the per-vertex calls to stay at zero.
 */
function stubDrawingCanvas() {
  const calls = { moveTo: 0, lineTo: 0, arc: 0, constructed: 0, textLength: 0 };
  class CountingPath2D {
    constructor(source?: string) {
      calls.constructed++;
      if (typeof source === 'string') calls.textLength += source.length;
    }
    moveTo() {
      calls.moveTo++;
    }
    lineTo() {
      calls.lineTo++;
    }
    arc() {
      calls.arc++;
    }
    closePath() {}
    addPath() {}
  }
  vi.stubGlobal('Path2D', CountingPath2D);

  const noop = () => {};
  const context = {
    setTransform: noop,
    fillRect: noop,
    clearRect: noop,
    fill: noop,
    stroke: noop,
    drawImage: noop,
    getContext: noop,
    lineWidth: 0,
    fillStyle: '',
    strokeStyle: '',
    lineJoin: '',
    lineCap: '',
  } as unknown as CanvasRenderingContext2D;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);

  // The renderer bails out unless the container has measured itself, so give
  // every element a width and let the ResizeObserver fire once with it.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly callback: ResizeObserverCallback) {}
      observe() {
        this.callback(
          [{ contentRect: { width: 900, height: 460 } } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
  return calls;
}

describe('building paths', () => {
  it('draws without a single per-vertex canvas call', () => {
    const calls = stubDrawingCanvas();
    render(
      <TilingCanvas
        persist={false}
        defaults={{ generations: 3, view: { x: 0, y: 0, scale: 4 } }}
        capabilities={{ colouring: ['type'], overlays: ['supertiles'] }}
      />,
    );

    // It really did draw: a patch's worth of path text was handed to Path2D.
    expect(calls.constructed).toBeGreaterThan(0);
    expect(calls.textLength).toBeGreaterThan(1000);

    // And not one vertex went through the binding one call at a time.
    expect(calls.moveTo).toBe(0);
    expect(calls.lineTo).toBe(0);
  });

  it('keeps the path text far smaller than the calls it replaces', () => {
    const calls = stubDrawingCanvas();
    render(
      <TilingCanvas
        persist={false}
        defaults={{ generations: 4, view: { x: 0, y: 0, scale: 2 } }}
        capabilities={{ colouring: ['type'], overlays: false }}
      />,
    );
    // A generation-4 patch is 5,104 tiles of nine vertices. One Path2D per
    // colour class — four here — rather than one construction per tile.
    expect(calls.constructed).toBeLessThan(20);
    expect(calls.moveTo + calls.lineTo).toBe(0);
  });
});

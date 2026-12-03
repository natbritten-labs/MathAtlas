'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  advance,
  cloneState,
  cosineInterpolant,
  fromProfile,
  polarProfile,
  rescaleToVolume,
  volume,
  type FlowStatus,
  type RicciState,
} from '@/lib/poincare/ricci';
import { curvatureColour, useAnimationLoop } from '../shared/canvas';

/**
 * Pieces shared by the three Ricci-flow demos: shapes given by polar radii, a hook that runs the
 * tested solver in `lib/poincare/ricci.ts` frame by frame, number formatting, and colours.
 */

/** Polar angles of the control radii: 0°, 30°, …, 180° from the top pole. */
export const CONTROL_COUNT = 7;
export const controlAngle = (j: number) => (Math.PI * j) / (CONTROL_COUNT - 1);

/** Smallest and largest control radius the reader can drag to. */
export const RADIUS_MIN = 0.3;
export const RADIUS_MAX = 1.75;

export interface Preset {
  id: string;
  label: string;
  radii: number[];
}

/** Surfaces of revolution given by their polar radii at 0°, 30°, …, 180°. */
export const SURFACE_PRESETS: Preset[] = [
  { id: 'peanut', label: 'Peanut', radii: [1.45, 1.2, 0.75, 0.55, 0.75, 1.2, 1.45] },
  { id: 'egg', label: 'Egg', radii: [1.3, 1.15, 0.95, 0.85, 0.8, 0.8, 0.85] },
  { id: 'bump', label: 'Sphere with a bump', radii: [1, 1, 1, 1.05, 1.35, 1.05, 1] },
  { id: 'dumbbell', label: 'Dumbbell', radii: [1.6, 1.3, 0.6, 0.35, 0.6, 1.3, 1.6] },
];

/** Meridian edges used by the demos (the tests use the same solver at other resolutions). */
const GRID = 80;

/** A rotationally symmetric Sⁿ⁺¹ from control radii (a smooth cosine interpolant through them). */
export function stateFromRadii(n: number, radii: readonly number[], N = GRID): RicciState | null {
  const rho = cosineInterpolant(radii);
  if (!rho) return null;
  const p = polarProfile(rho);
  return p ? fromProfile(n, p.s, p.r, N) : null;
}

/**
 * Whether control radii give a shape the profile editor accepts: a smooth outline that stays away from
 * the centre and never overhangs (its height falls steadily from the top pole to the bottom one), so the
 * flowing surface, which is drawn with its height falling the same way, starts exactly as dragged.
 */
export function radiiAreDrawable(radii: readonly number[]): boolean {
  const rho = cosineInterpolant(radii);
  const p = rho && polarProfile(rho);
  if (!p) return false;
  for (let i = 1; i < p.z.length; i++) if (p.z[i] > p.z[i - 1] + 1e-12) return false;
  return true;
}

/** A rotationally symmetric Sⁿ⁺¹ from a polar radius function. */
export function stateFromPolar(n: number, rho: (theta: number) => number, N = GRID): RicciState | null {
  const p = polarProfile(rho);
  return p ? fromProfile(n, p.s, p.r, N) : null;
}

/** A number for a readout: "—" when it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 3): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) return x.toExponential(2).replace('e+', 'e').replace(/-/g, '−');
  return x.toFixed(digits).replace(/-/g, '−');
}

/** curvatureColour as three numbers in [0, 1], for vertex colours. */
export function curvatureRgb(k: number, scale: number): [number, number, number] {
  const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(curvatureColour(k, scale));
  return m ? [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255] : [0.6, 0.6, 0.6];
}

export interface RicciRun {
  /** The state on screen: the running copy once there is one, else the starting state. */
  state: RicciState | null;
  status: FlowStatus;
  /** Bumped on every change, for canvases and scenes to redraw. */
  tick: number;
  /** Advance by a few steps (the Step button). */
  stepOnce: () => void;
  /** Back to the starting state. */
  reset: () => void;
}

/**
 * Run Ricci flow on a copy of `initial`: `stepsPerFrame` solver steps per animation frame while
 * `running`, rescaled to the starting volume after every step when `fixedVolume` is on (the shape then
 * stays the same size and rounds out instead of shrinking). Turning `fixedVolume` off mid-run scales
 * the shape back to its true size. A new `initial` resets the run. `onStop` fires when a stopping rule
 * ends the flow (extinction, a pinching neck, a failure).
 */
export function useRicciRun(
  initial: RicciState | null,
  { running, fixedVolume, stepsPerFrame, onStop }: { running: boolean; fixedVolume: boolean; stepsPerFrame: number; onStop: () => void }
): RicciRun {
  const ref = useRef<RicciState | null>(null);
  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState<FlowStatus>('running');
  const volume0 = useMemo(() => (initial ? volume(initial) : 0), [initial]);
  const onStopRef = useRef(onStop);
  onStopRef.current = onStop;

  useEffect(() => {
    ref.current = initial ? cloneState(initial) : null;
    setStatus('running');
    setTick((t) => t + 1);
  }, [initial]);

  useEffect(() => {
    const s = ref.current;
    if (!s) return;
    if (fixedVolume) rescaleToVolume(s, volume0);
    else if (s.scale !== 1) rescaleToVolume(s, volume(s) / s.scale ** (s.n + 1));
    setTick((t) => t + 1);
  }, [fixedVolume, volume0]);

  const run = useCallback(
    (steps: number) => {
      const s = ref.current;
      if (!s) return;
      const st = advance(s, { maxSteps: steps, fixedVolume: fixedVolume ? volume0 : null });
      setTick((t) => (t + 1) % 1_000_000);
      if (st !== 'running') {
        setStatus(st);
        onStopRef.current();
      }
    },
    [fixedVolume, volume0]
  );

  useAnimationLoop(() => {
    if (status === 'running') run(stepsPerFrame);
  }, running && status === 'running');

  const reset = useCallback(() => {
    ref.current = initial ? cloneState(initial) : null;
    if (ref.current && fixedVolume) rescaleToVolume(ref.current, volume0);
    setStatus('running');
    setTick((t) => t + 1);
  }, [initial, fixedVolume, volume0]);

  return {
    state: ref.current ?? initial,
    status,
    tick,
    stepOnce: () => {
      if (status === 'running') run(stepsPerFrame * 4);
    },
    reset,
  };
}

'use client';

import { useRef, useState } from 'react';
import { type CartParams, type CartState, contactTime, startCarts, stepCarts } from '@/lib/mechanics/collisions';
import { sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, label, useAnimationLoop } from '../shared/canvas';
import { box, ground, useRedraw } from '../Newton/shared';

/** Small pieces shared by the three "Momentum and Collisions" demos. */

/** Slow motion runs at this fraction of real time (the shared buttons say ¼×). */
export const SLOW = 0.25;

/** The track is drawn 8 m wide; the facing bumpers start 1.5 m either side of the middle. */
export const TRACK_WIDTH = 8;
const START = 1.5;
/** With the zoom on, the clock slows so that the contact lasts about this long on screen, s. */
const ZOOM_SECONDS = 1.6;

export const LIGHT_MOMENTUM = '#f5d0fe';

const cartWidth = (mass: number): number => 0.45 + 0.13 * mass;

/** A distance that ought to vanish: rounding noise is reported as a bound, not as digits. */
export const tiny = (value: number): string => (Math.abs(value) < 1e-9 ? '< 10⁻⁹' : sig(value, 2));

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/**
 * Two carts on a track, stepped by `stepCarts`: exact free flight, and a
 * contact resolved in time. Returns the live state and the usual transport
 * controls. `zoom` slows the clock while the carts are touching.
 */
export function useCartRun(p: CartParams, u1: number, u2: number, zoom: boolean) {
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const sim = useRef<CartState>(startCarts(-START, u1, START, u2));
  /** [t, x1, x2] once per frame, for position–time charts. */
  const history = useRef<[number, number, number][]>([[0, -START, START]]);

  const finished = (s: CartState) =>
    s.t >= 6 || (s.phase === 'after' && s.t > s.contactEnd + 2.2) || (s.phase === 'before' && s.v1 <= s.v2 && s.t >= 3);

  const reset = (play: boolean, v1 = u1, v2 = u2) => {
    sim.current = startCarts(-START, v1, START, v2);
    history.current = [[0, -START, START]];
    setRunning(play);
    redraw();
  };

  const advance = (dt: number) => {
    const s = sim.current;
    let budget = dt * (slow ? SLOW : 1);
    for (let guard = 0; guard < 8 && budget > 0; guard++) {
      const scale = zoom && s.phase === 'contact' ? Math.min(1, contactTime(p) / ZOOM_SECONDS) : 1;
      budget = stepCarts(p, s, budget * scale) / scale;
    }
    history.current.push([s.t, s.x1, s.x2]);
    if (finished(s)) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  return {
    sim,
    history,
    tick,
    running,
    slow,
    setSlow,
    reset,
    step: () => advance(1 / 30),
    toggle: () => {
      if (finished(sim.current)) reset(true);
      else setRunning((r) => !r);
    },
  };
}

/**
 * Draw the track and both carts, with the view shifted by `shift` metres (to
 * ride along with a moving frame). Returns where each cart is on screen.
 */
export function drawCarts(
  ctx: CanvasRenderingContext2D,
  width: number,
  floor: number,
  s: CartState,
  p: CartParams,
  shift = 0,
): { c1: number; c2: number; top1: number; top2: number; ppm: number } {
  const ppm = width / TRACK_WIDTH;
  const cx = width / 2;
  ground(ctx, 0, width, floor, shift * ppm);
  const cart = (face: number, mass: number, side: -1 | 1, colour: string, fill: string, name: string) => {
    const w = cartWidth(mass) * ppm;
    const h = 22 + mass * 4;
    const facePx = cx + (face - shift) * ppm;
    const left = side < 0 ? facePx - w : facePx;
    box(ctx, left, floor - 7 - h, w, h, colour, fill);
    disc(ctx, left + w * 0.25, floor - 5, 4.5, colour);
    disc(ctx, left + w * 0.75, floor - 5, 4.5, colour);
    label(ctx, name, left + w / 2, floor - 7 - h / 2, INK.text, 'center');
    return { centre: left + w / 2, top: floor - 7 - h };
  };
  const a = cart(s.x1, p.m1, -1, INK.body, INK.bodySoft, '1');
  const b = cart(s.x2, p.m2, 1, INK.other, 'rgba(163, 230, 53, 0.2)', '2');
  return { c1: a.centre, c2: b.centre, top1: a.top, top2: b.top, ppm };
}

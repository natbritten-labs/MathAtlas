'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Flow2D, type FlowDiagnostics, type FlowOptions } from '@/lib/navier-stokes/flow2d';
import { addDye, advectDye } from '@/lib/navier-stokes/dye';
import { useStepper } from './useStepper';

export type FlowStart = { kind: 'vorticity'; w: Float64Array } | { kind: 'velocity'; u: Float64Array; v: Float64Array };

export interface FlowSimSetup extends FlowOptions {
  start: (n: number) => FlowStart;
  /** Starting dye, if the demo shows dye. */
  dye?: (n: number) => Float64Array;
  /** Stop advancing at this time (default: run for ever). */
  until?: number;
  /** Asked at every sample: true ends the run (until reset), for example when the grid is outrun. */
  stop?: (flow: Flow2D) => boolean;
  /** Called after every step, for particles and other passengers. */
  onStep?: (flow: Flow2D, dt: number) => void;
  /** Most simulated time per second of watching, so a fast computer does not rush past the action. */
  rate?: number;
}

/**
 * A 2D Navier–Stokes run owned by a demo: the solver, optional dye, a history of diagnostics, and a
 * frame loop that advances it while it is running and on screen. Parameter changes (viscosity,
 * terms, forcing) apply to the running flow; `reset` starts again from the setup.
 */
export function useFlowSim(ref: RefObject<Element | null>, setup: FlowSimSetup, running: boolean, sampleEvery = 0.05, budgetMs = 10) {
  const flow = useRef<Flow2D | null>(null);
  const dye = useRef<Float64Array | null>(null);
  const history = useRef<FlowDiagnostics[]>([]);
  const nextSample = useRef(0);
  const allowance = useRef(0);
  const stopped = useRef(false);
  const [version, setVersion] = useState(0);
  const setupRef = useRef(setup);
  setupRef.current = setup;

  const build = useCallback(() => {
    const s = setupRef.current;
    const f = new Flow2D(s);
    const start = s.start(s.n);
    if (start.kind === 'vorticity') f.setVorticity(start.w);
    else f.setVelocity(start.u, start.v);
    flow.current = f;
    dye.current = s.dye ? s.dye(s.n) : null;
    history.current = [f.diagnostics()];
    nextSample.current = sampleEvery;
    stopped.current = false;
    setVersion((v) => v + 1);
  }, [sampleEvery]);

  if (flow.current === null) {
    // Build synchronously on first render so the first frame has something to draw.
    const s = setup;
    const f = new Flow2D(s);
    const start = s.start(s.n);
    if (start.kind === 'vorticity') f.setVorticity(start.w);
    else f.setVelocity(start.u, start.v);
    flow.current = f;
    dye.current = s.dye ? s.dye(s.n) : null;
    history.current = [f.diagnostics()];
    nextSample.current = sampleEvery;
  }

  // Live parameters.
  useEffect(() => {
    const f = flow.current;
    if (!f) return;
    f.nu = Math.max(0, setup.nu);
    f.drag = Math.max(0, setup.drag ?? 0);
    f.advection = setup.advection ?? true;
    f.pressure = setup.pressure ?? true;
    f.forcing = setup.forcing ?? { kind: 'none' };
  }, [setup.nu, setup.drag, setup.advection, setup.pressure, setup.forcing]);

  const advance = useCallback(() => {
    const f = flow.current;
    if (!f || f.broken || stopped.current) return false;
    const until = setupRef.current.until;
    if (until !== undefined && f.t >= until) return false;
    const dt = f.step();
    if (dye.current && dt > 0) {
      const { u, v } = f.velocity();
      dye.current = advectDye(dye.current, u, v, f.n, dt);
    }
    if (dt > 0) setupRef.current.onStep?.(f, dt);
    if (f.t >= nextSample.current) {
      history.current.push(f.diagnostics());
      if (setupRef.current.stop?.(f)) stopped.current = true;
      if (history.current.length > 1200) history.current = history.current.filter((_, i) => i % 2 === 0);
      nextSample.current = f.t + sampleEvery;
    }
    return true;
  }, [sampleEvery]);

  const paced = useCallback(() => {
    if (allowance.current <= 0) return false;
    const before = flow.current?.t ?? 0;
    const did = advance();
    allowance.current -= (flow.current?.t ?? 0) - before;
    return did;
  }, [advance]);
  const earn = useCallback((dt: number) => {
    const rate = setupRef.current.rate ?? 2;
    allowance.current = Math.min(allowance.current + dt * rate, 0.1 * rate);
  }, []);
  const tick = useStepper(ref, running, paced, budgetMs, earn);

  const stir = useCallback((x: number, y: number, dx: number, dy: number, strength = 6, radius = 0.4) => {
    const f = flow.current;
    if (!f) return;
    const len = Math.hypot(dx, dy);
    const cap = 0.6;
    const k = len > cap ? cap / len : 1;
    f.stir(x, y, dx * k * strength, dy * k * strength, radius);
    if (dye.current) addDye(dye.current, f.n, x, y, radius * 0.8, 0.6);
    setVersion((v) => v + 1);
  }, []);

  /** Run synchronously for a duration (used by tests and by "skip ahead" buttons). */
  const runFor = useCallback(
    (duration: number, maxSteps = 2000) => {
      const f = flow.current;
      if (!f) return;
      const end = f.t + duration;
      let k = 0;
      while (f.t < end && k < maxSteps && advance()) k++;
      setVersion((v) => v + 1);
    },
    [advance],
  );

  return { flow: flow.current!, dye: dye.current, history: history.current, stopped: stopped.current, tick: tick + version * 1_000_000, reset: build, stir, runFor };
}

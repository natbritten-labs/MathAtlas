'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec } from '@/lib/geometry/core';
import { curvatureRatio, embedProfile, predictedExtinction, profile, range, volume } from '@/lib/poincare/ricci';
import { INK, curvatureColour } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CONTROL_COUNT, RADIUS_MAX, RADIUS_MIN, SURFACE_PRESETS, controlAngle, fmt, radiiAreDrawable, stateFromRadii, useRicciRun } from './flowKit';
import { RevolutionScene } from './RevolutionScene';

/**
 * Curvature spreads out. The reader shapes a sphere of revolution by dragging seven radii (or picks a
 * preset); Ricci flow, run by the tested solver in lib/poincare/ricci.ts, evens out its Gaussian curvature
 * while the area falls at exactly 8π per unit time. Optionally the shape is rescaled to keep its area,
 * so it visibly becomes round instead of only shrinking.
 */

const HEIGHT = 340;
const VIEW = { xMin: -1.95, xMax: 1.95, yMin: -1.85, yMax: 1.85 };
type Id = `p${number}`;
const IDS: Id[] = Array.from({ length: CONTROL_COUNT }, (_, j) => `p${j}` as Id);

const direction = (j: number): Vec => ({ x: Math.sin(controlAngle(j)), y: Math.cos(controlAngle(j)) });

function pointsFromRadii(radii: readonly number[]): Record<Id, Vec> {
  const out = {} as Record<Id, Vec>;
  IDS.forEach((id, j) => {
    const d = direction(j);
    out[id] = { x: radii[j] * d.x, y: radii[j] * d.y };
  });
  return out;
}

const radiiFromPoints = (pts: Record<Id, Vec>) => IDS.map((id) => Math.hypot(pts[id].x, pts[id].y));

const SPEEDS = [
  { value: 20, label: 'Normal' },
  { value: 80, label: 'Fast' },
];

export function CurvatureSpreads() {
  const [running, setRunning] = useState(false);
  const [fixedArea, setFixedArea] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [preset, setPreset] = useState<string | null>('peanut');
  const [radii, setRadii] = useState<number[]>(SURFACE_PRESETS[0].radii);

  const initial = useMemo(() => stateFromRadii(1, radii), [radii]);
  const run = useRicciRun(initial, { running, fixedVolume: fixedArea, stepsPerFrame: speed, onStop: () => setRunning(false) });
  const s = run.state;

  // Everything the picture and the readouts need, from the state on screen.
  const view = useMemo(() => {
    if (!s) return null;
    const p = profile(s);
    const e = embedProfile(s);
    const area = volume(s);
    const k = range(p.kRad);
    return { p, e, area, k, ratio: curvatureRatio(s), vanish: predictedExtinction(s), kScale: (2 * 4 * Math.PI) / area };
    // run.tick changes whenever the solver has moved the (mutated) state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, run.tick]);

  const started = !!s && s.t > 0;
  // Line the flowing shape up with the polar picture: its poles' midpoint sits where the starting shape's did.
  const offset = (radii[0] - radii[CONTROL_COUNT - 1]) / 2;

  const { ref, bind, setPoints } = useBoard<Id>({
    view: VIEW,
    initial: pointsFromRadii(SURFACE_PRESETS[0].radii),
    // Each handle slides along its own spoke; moving one reshapes the surface and restarts the flow.
    constrain: (id, p, all) => {
      const j = IDS.indexOf(id);
      const d = direction(j);
      const wanted = Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, p.x * d.x + p.y * d.y));
      const next = radiiFromPoints(all);
      const old = next[j];
      next[j] = wanted;
      // The outline may not pass through the centre or fold back over itself: stop the handle at the limit.
      if (!radiiAreDrawable(next)) {
        let good = old;
        let bad = wanted;
        for (let k = 0; k < 18; k++) {
          next[j] = (good + bad) / 2;
          if (radiiAreDrawable(next)) good = next[j];
          else bad = next[j];
        }
        next[j] = good;
      }
      const rho = next[j];
      setRadii(next);
      setPreset(null);
      setRunning(false);
      return { x: rho * d.x, y: rho * d.y };
    },
    draw: (b: Board, pts) => {
      b.line({ x: 0, y: -1 }, { x: 0, y: 1 }, { colour: INK.grid, dash: [4, 4] });
      // The starting shape, dashed, once the flow has moved it.
      if (started && initial) {
        const e0 = embedProfile(initial);
        for (const sign of [1, -1]) b.path(Array.from(e0.r, (r, i) => ({ x: sign * r, y: e0.z[i] + offset })), { colour: INK.dim, width: 1, dash: [5, 4] });
      }
      if (view) {
        const { e, p, kScale } = view;
        const right = Array.from(e.r, (r, i) => ({ x: r, y: e.z[i] + offset }));
        const left = right.map((q) => ({ x: -q.x, y: q.y })).reverse();
        b.polygon([...right, ...left], { colour: 'transparent', fill: INK.surfaceSoft, closed: true });
        for (const sign of [1, -1])
          for (let i = 0; i < right.length - 1; i++) {
            const kMid = (p.kRad[i] + p.kRad[i + 1]) / 2;
            b.segment({ x: sign * right[i].x, y: right[i].y }, { x: sign * right[i + 1].x, y: right[i + 1].y }, { colour: curvatureColour(kMid, kScale), width: 3.5 });
          }
      }
      // Spokes and handles for the radii the reader drags.
      IDS.forEach((id) => {
        b.segment({ x: 0, y: 0 }, pts[id], { colour: 'rgba(251, 113, 133, 0.25)', width: 1 });
        b.handle(pts[id], undefined, INK.handle);
      });
      b.point({ x: 0, y: 0 }, INK.dim, 2.5);
    },
    deps: [view, started, offset, initial],
  });

  const pick = (id: string) => {
    const p = SURFACE_PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setRadii(p.radii);
    setPoints(pointsFromRadii(p.radii));
    setRunning(false);
  };

  const status = run.status;
  const message =
    status === 'extinct'
      ? `The surface has shrunk to a point at t ≈ ${fmt(s?.t)}, just as t + A/8π predicted. Run it again with the area kept fixed to see that it was perfectly round by the end.`
      : status === 'failed'
        ? 'The solver could not continue from this shape. Press Reset or pick another shape.'
        : started
          ? fixedArea
            ? 'Rescaled to keep its area, the shape stops shrinking and simply becomes rounder: orange evens out and the cyan waist disappears.'
            : 'The flow shrinks curved parts fastest. The waist, curved like a saddle (cyan), fills out first; then the whole thing heads towards a round point.'
          : 'Drag the pink dots to shape the surface, or pick a preset, then press Play.';

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-2">
        <div className="relative border-b md:border-b-0 md:border-r">
          <canvas ref={ref} {...bind} className="block w-full touch-none" style={{ height: HEIGHT }} aria-label="Profile of the surface; drag the dots to change its shape" />
          <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">Profile: drag the dots</div>
        </div>
        <div className="relative">
          <RevolutionScene state={s} colourBy="radial" colourScale={view?.kScale ?? 2} height={HEIGHT} frame={1.6} />
          <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-slate-200">The surface: drag to turn</div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Shape" options={SURFACE_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset ?? ''} onValueChange={pick} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={running} onToggle={() => setRunning((r) => !r && status === 'running')} onStep={run.stepOnce} onReset={() => { setRunning(false); run.reset(); }} />
          <ToggleButton pressed={fixedArea} onPressedChange={setFixedArea}>
            Rescale to keep the area fixed
          </ToggleButton>
          <OptionGroup aria-label="Speed" options={SPEEDS} value={speed} onValueChange={setSpeed} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={fmt(s?.t, 4)} label="flow time t" />
          <DemoStat value={fmt(view?.area, 3)} label={fixedArea ? 'area (held fixed)' : 'area A'} />
          <DemoStat value={fmt(view?.k?.max, 2)} label="largest curvature K" tone="orange" />
          <DemoStat value={fmt(view?.k?.min, 2)} label="smallest curvature K" tone={view?.k && view.k.min < 0 ? 'cyan' : 'orange'} />
          <DemoStat value={view?.ratio ? fmt(view.ratio, 3) : '—'} label={view?.ratio ? 'largest K ÷ smallest K (1 is round)' : 'K ratio: — while some K ≤ 0'} />
          <DemoStat value={fmt(view?.vanish, 4)} label="vanishes at t + A/8π" tone="violet" />
        </div>
        <DemoCallout tone={status === 'extinct' ? 'emerald' : undefined}>{message}</DemoCallout>
        {view && !view.e.embeddable && (
          <DemoCallout tone="amber">
            Part of this shape is now too steep to sit in ordinary space as a surface of revolution; the picture flattens that part, but the solver works with the true shape.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.positive}>positive curvature (like a sphere)</Key>
          <Key colour={INK.negative}>negative curvature (like a saddle)</Key>
          <Key colour={INK.flat}>flat</Key>
          <Key colour={INK.dim} dashed>
            where you started
          </Key>
        </Legend>
        <DemoNote>
          Colours are scaled to the surface’s size, so they show how uneven the curvature is, not how small the surface has become. The last readout is t + A/8π: the area
          falls at exactly 8π per unit time, so that prediction stays put while the flow runs. A dot stops where the outline would fold back over itself. The
          flow is computed live by a finite-difference solver on 80 slices.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

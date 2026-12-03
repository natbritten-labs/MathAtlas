'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { coexistence, stableVolume, vdwEnthalpy } from '@/lib/thermo/van-der-waals';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { PHASE, heading } from './shared';

/** Two ways from liquid to gas: straight across the boiling line, or round the end of it without ever boiling. */

const T: [number, number] = [0.75, 1.2];
const P: [number, number] = [0.15, 1.7];
const MARGIN = { left: 46, right: 12, top: 26, bottom: 38 };
type Point = [number, number];
const LIQUID: Point = [0.88, 1];
const GAS: Point = [0.88, 0.3];
const ACROSS: Point[] = [LIQUID, GAS];
const ROUND: Point[] = [LIQUID, [0.88, 1.5], [1.12, 1.5], [1.12, 0.3], GAS];

const BOILING: Point[] = [];
for (let t = 0.7; t < 1; t += 0.01) {
  const c = coexistence(t);
  if (c) BOILING.push([t, c.p]);
}
BOILING.push([1, 1]);

interface Visit {
  t: number;
  p: number;
  density: number;
  heat: number;
  /** Distance walked so far, in widths of the chart. */
  s: number;
}

function visit(t: number, p: number, s: number): Visit {
  const v = stableVolume(p, t);
  return { t, p, density: 1 / v, heat: vdwEnthalpy(v, t), s };
}

/** Points along a route, a fixed small step apart. */
function pointAt(route: Point[], s: number): { at: Point; end: boolean } {
  let left = s;
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]];
    const d = length(a, b);
    if (left <= d) return { at: [a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d], end: false };
    left -= d;
  }
  return { at: route[route.length - 1], end: true };
}
const length = (a: Point, b: Point) => Math.hypot((b[0] - a[0]) / (T[1] - T[0]), (b[1] - a[1]) / (P[1] - P[0]));

export function RoundPanel() {
  const [trail, setTrail] = useState<Visit[]>(() => [visit(LIQUID[0], LIQUID[1], 0)]);
  const [route, setRoute] = useState<'across' | 'round' | null>('round');
  const [kept, setKept] = useState<{ name: string; trail: Visit[] }[]>([]);
  const [visible, watch] = useVisible();
  const walked = useRef(0);
  const here = trail[trail.length - 1];

  const go = (name: 'across' | 'round') => {
    walked.current = 0;
    setTrail([visit(LIQUID[0], LIQUID[1], 0)]);
    setRoute(name);
  };
  useAnimationLoop((dt) => {
    if (!route) return;
    walked.current += dt * 0.35;
    const { at, end } = pointAt(route === 'across' ? ACROSS : ROUND, walked.current);
    const next = [...trail, visit(at[0], at[1], walked.current)];
    setTrail(next);
    if (end) {
      setKept((old) => [...old.filter((k) => k.name !== route), { name: route, trail: next }]);
      setRoute(null);
    }
  }, route !== null && visible);

  // Density over the whole map, painted once.
  const tile = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => {
    const wide = 120;
    const tall = 120;
    const canvas = document.createElement('canvas');
    canvas.width = wide;
    canvas.height = tall;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    for (let i = 0; i < wide; i++) {
      for (let j = 0; j < tall; j++) {
        const t = T[0] + ((T[1] - T[0]) * (i + 0.5)) / wide;
        const p = P[0] + ((P[1] - P[0]) * (j + 0.5)) / tall;
        const u = clamp(1 / stableVolume(p, t) / 2.2, 0, 1);
        ctx.fillStyle = `rgba(34, 211, 238, ${0.04 + 0.5 * u})`;
        ctx.fillRect(i, tall - 1 - j, 1, 1);
      }
    }
    tile.current = canvas;
    setReady(1);
  }, []);

  const plotFor = (w: number, h: number) => makePlot(w, h, T, P, MARGIN);
  const mapRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      if (tile.current) ctx.drawImage(tile.current, plot.left, plot.top, plot.width, plot.height);
      drawAxes(ctx, plot, [0.8, 0.9, 1, 1.1, 1.2], [0.5, 1, 1.5], { xLabel: 'temperature ÷ critical', yLabel: 'pressure ÷ critical', fmtX: (v) => fixed(v, 1), fmtY: (v) => fixed(v, 1) });
      heading(ctx, plot, 'drag the point; brighter is denser');
      drawCurve(ctx, plot, BOILING, PHASE.gas, 2.5);
      disc(ctx, plot.x(1), plot.y(1), 5, INK.text);
      label(ctx, 'critical point', plot.x(1) + 9, plot.y(1), INK.text);
      label(ctx, 'liquid', plot.x(0.83), plot.y(1.2), PHASE.liquid, 'center');
      label(ctx, 'gas', plot.x(1.05), plot.y(0.45), PHASE.gas, 'center');
      drawCurve(ctx, plot, trail.map((v) => [v.t, v.p]), INK.accent, 2);
      disc(ctx, plot.x(here.t), plot.y(here.p), 8, INK.accent);
    },
    [trail, ready],
  );
  const drag = useDrag(
    (x, y) => {
      const el = mapRef.current;
      if (!el) return;
      const plot = plotFor(el.clientWidth, el.clientHeight);
      const to: Point = [clamp(plot.xInv(x), T[0], T[1]), clamp(P[0] + ((plot.top + plot.height - y) / plot.height) * (P[1] - P[0]), P[0], P[1])];
      setTrail((old) => {
        const last = old[old.length - 1];
        const d = length([last.t, last.p], to);
        if (d < 0.004) return old;
        // Fill in the steps of a quick drag, so that the line is seen to be crossed.
        const steps = Math.min(60, Math.ceil(d / 0.01));
        const more: Visit[] = [];
        for (let k = 1; k <= steps; k++) more.push(visit(last.t + ((to[0] - last.t) * k) / steps, last.p + ((to[1] - last.p) * k) / steps, last.s + (d * k) / steps));
        return [...old, ...more].slice(-1500);
      });
    },
    (x, y) => {
      const el = mapRef.current;
      setRoute(null);
      if (!el) return;
      const plot = plotFor(el.clientWidth, el.clientHeight);
      // Grab the point if it is near; otherwise start a new walk where the finger is.
      if (Math.hypot(plot.x(here.t) - x, plot.y(here.p) - y) < 30) return;
      const t = clamp(plot.xInv(x), T[0], T[1]);
      const p = clamp(P[0] + ((plot.top + plot.height - y) / plot.height) * (P[1] - P[0]), P[0], P[1]);
      setTrail([visit(t, p, 0)]);
    },
  );

  const jump = largestJump(trail);
  const spanS = Math.max(0.4, here.s);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const s0 = trail[0].s;
      const plot = makePlot(w, h, [s0, Math.max(s0 + 0.4, spanS)], [0, 2.6], MARGIN);
      drawAxes(ctx, plot, [], [0, 0.5, 1, 1.5, 2, 2.5], { xLabel: 'distance walked on the map', yLabel: 'density ÷ critical', fmtY: (v) => fixed(v, 1) });
      heading(ctx, plot, 'density along the walk');
      drawCurve(ctx, plot, trail.map((v) => [v.s, v.density]), PHASE.liquid, 2.5);
      disc(ctx, plot.x(here.s), plot.y(Math.min(2.6, here.density)), 5, INK.accent);
      if (jump.size > 0.15) label(ctx, `jump of ${fixed(jump.size, 2)}`, clamp(plot.x(jump.s), plot.left + 60, plot.left + plot.width - 60), plot.top + 14, INK.hot, 'center');
    },
    [trail, jump.size],
  );
  const heatRef = useCanvas(
    (ctx, w, h) => {
      const from = trail[0].heat;
      const values = trail.map((v) => v.heat - from);
      const lo = Math.min(-1, ...values);
      const hi = Math.max(3, ...values) * 1.1;
      const s0 = trail[0].s;
      const plot = makePlot(w, h, [s0, Math.max(s0 + 0.4, spanS)], [lo, hi], MARGIN);
      drawAxes(ctx, plot, [], niceTicks(lo, hi, 4), { xLabel: 'distance walked on the map', yLabel: 'heat content gained' });
      heading(ctx, plot, 'heat content, in units of critical p × v');
      drawCurve(ctx, plot, trail.map((v) => [v.s, v.heat - from]), INK.energy, 2.5);
      disc(ctx, plot.x(here.s), plot.y(here.heat - from), 5, INK.accent);
    },
    [trail],
  );
  const gained = (name: string) => {
    const k = kept.find((q) => q.name === name);
    return k ? fixed(k.trail[k.trail.length - 1].heat - k.trail[0].heat, 3) : 'not yet walked';
  };
  const supercritical = here.t > 1 && here.p > 1;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={mapRef} className="h-[340px] w-full cursor-move touch-none" role="img" aria-label="Pressure against temperature for a van der Waals fluid, shaded by density, with the boiling line ending at the critical point." {...drag} />
        <div className="grid md:grid-cols-2">
          <canvas ref={chartRef} className="h-[220px] w-full" role="img" aria-label="Density along the walk." />
          <canvas ref={heatRef} className="h-[220px] w-full" role="img" aria-label="Heat content along the walk." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go('across')} primary={route === null}>
            Straight across the line
          </ActionButton>
          <ActionButton onClick={() => go('round')} primary={route === null}>
            Round the critical point
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(here.density, 3)} label="density here ÷ critical" tone="cyan" />
          <DemoStat value={jump.size > 0.15 ? fixed(jump.size, 2) : 'none'} label="largest jump in density on this walk" tone="rose" />
          <DemoStat value={gained('across')} label="heat content gained, straight across" tone="orange" />
          <DemoStat value={gained('round')} label="heat content gained, the long way round" tone="orange" />
        </div>
        <DemoCallout>
          {route === 'across'
            ? 'Watch the density as the point crosses the line: it falls all at once. That is boiling, with bubbles.'
            : jump.size > 0.15
              ? 'This walk crossed the boiling line, and somewhere on it the substance was two things at once. Now go round the end of the line.'
              : supercritical
                ? 'Past the end of the line. Is it a liquid or a gas? There is nothing left for the question to mean.'
                : 'No jump so far: the density slides. A liquid can be carried to a gas with never a bubble, so the two are one kind of thing, a fluid, which below the critical temperature happens to come in two densities.'}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.gas}>boiling line</Key>
          <Key colour={INK.accent}>your walk</Key>
          <Key colour={PHASE.liquid}>density</Key>
          <Key colour={INK.energy}>heat content</Key>
        </Legend>
        <DemoNote>
          A van der Waals fluid (monatomic, so that its heat content is 3/2 RT − a/v + pv), always in whichever phase has the lower free energy. Both buttons go from the same liquid to the same gas, so the heat content
          changes by the same amount either way; only how it is spread along the walk differs. The line of melting does not end like this in any known substance: a crystal has a
          pattern and a fluid has none, and there is no half of a pattern.
        </DemoNote>
      </DemoControls>
    </div>
  );
}

/** The biggest change of density from one step of a walk to the next. */
function largestJump(trail: Visit[]): { size: number; s: number } {
  let size = 0;
  let s = 0;
  for (let i = 1; i < trail.length; i++) {
    const d = Math.abs(trail[i].density - trail[i - 1].density);
    if (d > size) {
      size = d;
      s = trail[i].s;
    }
  }
  return { size, s };
}

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type Vec, vec } from '@/lib/geometry/core';
import {
  type PlanarField, bumpGradient, constantCurl, distanceToPolygon, lineIntegral, shoelaceArea, source, sumFields, whirl, windingNumber,
} from '@/lib/hodge/periods';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '@/components/Geometry/shared/board';
import { INK, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, sci } from './surfaces';

/**
 * A flow in the plane with one or two punctures and a closed polygon the reader drags. The integral
 * round the polygon is computed by quadrature; the winding numbers round the punctures by adding
 * angles; for a flow with no swirl the two agree (Σ k·winding), wherever the loop is dragged. For a
 * flow with swirl everywhere the integral follows the enclosed area instead (Green's theorem).
 */

type Id = 'V0' | 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7';
const IDS: Id[] = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7'];
type Preset = 'one' | 'two' | 'mixed' | 'curl';

const VIEW: View = { xMin: -4.6, xMax: 4.6, yMin: -2.9, yMax: 2.9 };
const H1: Vec = vec(-1.6, 0);
const H2: Vec = vec(1.6, 0);
const BUMP: Vec = vec(0, 1.5);
/** Handles stay this far from a puncture; a side closer than THROUGH counts as running through it. */
const KEEP = 0.2;
const THROUGH = 0.03;

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'one', label: 'A whirl round one hole' },
  { value: 'two', label: 'Whirls round two holes' },
  { value: 'mixed', label: 'Whirl, source and gradient' },
  { value: 'curl', label: 'Swirl everywhere' },
];

interface Hole {
  at: Vec;
  name: string;
  /** circulation per anticlockwise turn (0 for a source) */
  k: number;
  kind: 'whirl' | 'source';
}

interface Flow {
  field: PlanarField;
  holes: Hole[];
  colour: string;
}

function makeFlow(preset: Preset, k1: number, k2: number, c: number): Flow {
  switch (preset) {
    case 'one':
      return { field: whirl(H1, k1), holes: [{ at: H1, name: '1', k: k1, kind: 'whirl' }], colour: INK.harmonic };
    case 'two':
      return {
        field: sumFields([whirl(H1, k1), whirl(H2, k2)]),
        holes: [
          { at: H1, name: '1', k: k1, kind: 'whirl' },
          { at: H2, name: '2', k: k2, kind: 'whirl' },
        ],
        colour: INK.harmonic,
      };
    case 'mixed':
      return {
        field: sumFields([whirl(H1, k1), source(H2, 2), bumpGradient(BUMP, 2.5, 0.7)]),
        holes: [
          { at: H1, name: '1', k: k1, kind: 'whirl' },
          { at: H2, name: '2', k: 0, kind: 'source' },
        ],
        colour: INK.harmonic,
      };
    case 'curl':
      return { field: constantCurl(c), holes: [], colour: INK.coexact };
  }
}

const ring = (centre: Vec, r: number, n = 8, twist = 0.2, wobble = 0.12): Record<Id, Vec> =>
  Object.fromEntries(
    IDS.slice(0, n).map((id, k) => {
      const t = (2 * Math.PI * k) / n + twist;
      const rr = r * (1 + wobble * Math.cos(3 * t));
      return [id, vec(centre.x + rr * Math.cos(t), centre.y + 0.85 * rr * Math.sin(t))];
    }),
  ) as Record<Id, Vec>;

const SHAPES: { name: string; points: Record<Id, Vec> }[] = [
  { name: 'Round hole 1', points: ring(H1, 1.1) },
  { name: 'Round both', points: ring(vec(0, 0), 2.7, 8, 0.2, 0.06) },
  { name: 'Round neither', points: ring(vec(0, -1.75), 0.75, 8, 0.2, 0.1) },
  {
    name: 'Twice round hole 1',
    points: Object.fromEntries(
      IDS.map((id, k) => {
        const t = (k * Math.PI) / 2 + 0.3;
        const r = k < 4 ? 0.75 : 1.35;
        return [id, vec(H1.x + r * Math.cos(t), H1.y + 0.9 * r * Math.sin(t))];
      }),
    ) as Record<Id, Vec>,
  },
  {
    name: 'Figure eight',
    points: { V0: vec(0, 0.3), V1: vec(-1.6, 1.25), V2: vec(-2.9, 0), V3: vec(-1.6, -1.25), V4: vec(0, -0.3), V5: vec(1.6, 1.25), V6: vec(2.9, 0), V7: vec(1.6, -1.25) },
  },
  { name: 'Shrink to a point', points: Object.fromEntries(IDS.map((id) => [id, vec(0, -1.9)])) as Record<Id, Vec> },
];

const START = SHAPES[0].points;

/** Keep a dragged corner on the board and out of the punctures. */
function constrainPoint(p: Vec, holes: Hole[]): Vec {
  let q = vec(Math.max(VIEW.xMin + 0.1, Math.min(VIEW.xMax - 0.1, p.x)), Math.max(VIEW.yMin + 0.1, Math.min(VIEW.yMax - 0.1, p.y)));
  for (const h of holes) {
    const dx = q.x - h.at.x;
    const dy = q.y - h.at.y;
    const d = Math.hypot(dx, dy);
    if (d < KEEP) q = d > 1e-9 ? vec(h.at.x + (dx / d) * KEEP, h.at.y + (dy / d) * KEEP) : vec(h.at.x, h.at.y + KEEP);
  }
  return q;
}

interface Reading {
  integral: number | null;
  windings: (number | null)[];
  prediction: number | null;
  area: number;
  through: boolean;
}

function read(flow: Flow, preset: Preset, c: number, poly: Vec[]): Reading {
  const area = shoelaceArea(poly);
  const through = flow.holes.some((h) => distanceToPolygon(poly, h.at) < THROUGH);
  if (through) return { integral: null, windings: flow.holes.map(() => null), prediction: null, area, through };
  const integral = lineIntegral(flow.field, poly);
  const windings = flow.holes.map((h) => windingNumber(poly, h.at));
  let prediction: number | null;
  if (preset === 'curl') prediction = c * area;
  else prediction = windings.every((w) => w !== null) ? flow.holes.reduce((s, h, i) => s + h.k * (windings[i] as number), 0) : null;
  return { integral, windings, prediction, area, through };
}

function drawFlow(b: Board, flow: Flow) {
  const { visible } = b;
  const step = 0.42;
  const samples: { p: Vec; u: number; v: number; m: number }[] = [];
  for (let x = Math.ceil(visible.xMin / step) * step; x <= visible.xMax; x += step)
    for (let y = Math.ceil(visible.yMin / step) * step; y <= visible.yMax; y += step) {
      if (flow.holes.some((h) => Math.hypot(x - h.at.x, y - h.at.y) < 0.28)) continue;
      const [u, v] = flow.field(x, y);
      const m = Math.hypot(u, v);
      if (Number.isFinite(m)) samples.push({ p: vec(x, y), u, v, m });
    }
  const sorted = samples.map((s) => s.m).sort((a, c) => a - c);
  const ref = sorted[Math.floor(sorted.length / 2)] || 1;
  const rgb = flow.colour === INK.coexact ? '251, 113, 133' : '52, 211, 153';
  for (const s of samples) {
    if (!(s.m > 1e-12)) continue;
    const strength = Math.tanh(s.m / (1.5 * ref));
    const len = step * (0.3 + 0.45 * strength);
    const dx = (s.u / s.m) * len;
    const dy = (s.v / s.m) * len;
    b.arrow(vec(s.p.x - dx / 2, s.p.y - dy / 2), vec(s.p.x + dx / 2, s.p.y + dy / 2), `rgba(${rgb}, ${(0.18 + 0.5 * strength).toFixed(3)})`, 1.2);
  }
}

export function WindRoundALoop() {
  const [preset, setPreset] = useState<Preset>('one');
  const [k1, setK1] = useState(1);
  const [k2, setK2] = useState(-0.5);
  const [c, setC] = useState(1);
  const flow = useMemo(() => makeFlow(preset, k1, k2, c), [preset, k1, k2, c]);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: START,
    constrain: (_id, p) => constrainPoint(p, flow.holes),
    draw: (b, pts) => {
      b.grid(1, 'rgba(148, 163, 184, 0.08)');
      drawFlow(b, flow);
      const poly = IDS.map((id) => pts[id]);
      if (preset === 'curl') b.polygon(poly, { colour: 'none', fill: INK.coexactSoft });
      if (preset === 'mixed') b.text(BUMP, 'bump', { colour: INK.exact, align: 'center', dy: -2 });
      b.polygon(poly, { colour: INK.loopA, width: 2.5 });
      // Small arrows along the loop show which way round it runs.
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const q = poly[(i + 1) % poly.length];
        const len = Math.hypot(q.x - a.x, q.y - a.y);
        if (len < 0.35) continue;
        const ux = (q.x - a.x) / len;
        const uy = (q.y - a.y) / len;
        const m = vec((a.x + q.x) / 2, (a.y + q.y) / 2);
        b.arrow(vec(m.x - 0.12 * ux, m.y - 0.12 * uy), vec(m.x + 0.12 * ux, m.y + 0.12 * uy), INK.loopA, 2.5);
      }
      for (const h of flow.holes) {
        b.circle(h.at, 0.13, { colour: INK.text, width: 1.5, fill: INK.background });
        b.text(h.at, h.kind === 'source' ? `hole ${h.name}: source` : `hole ${h.name}: k = ${fmt(h.k, 1)}`, { colour: INK.text, align: 'center', dy: 26 });
      }
      for (const id of IDS) b.handle(pts[id], undefined, INK.handle);
    },
    deps: [flow, preset],
  });

  // A new flow may have holes where corners now sit: move those corners off them.
  useEffect(() => {
    setPoints((old) => {
      const next = Object.fromEntries(IDS.map((id) => [id, constrainPoint(old[id], flow.holes)])) as Record<Id, Vec>;
      return IDS.every((id) => next[id].x === old[id].x && next[id].y === old[id].y) ? old : next;
    });
  }, [flow, setPoints]);

  // Residuals at the level of rounding can differ between the server and the browser: show them after mounting.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const poly = IDS.map((id) => points[id]);
  const r = read(flow, preset, c, poly);

  // The integral as the loop is dragged: a trace that stays flat for flows with no swirl.
  const [trace, setTrace] = useState<{ integral: number | null; prediction: number | null }[]>([]);
  const traceKey = useRef('');
  useEffect(() => {
    const key = `${preset}|${k1}|${k2}|${c}`;
    const reset = traceKey.current !== key;
    traceKey.current = key;
    const entry = { integral: r.integral, prediction: r.prediction };
    setTrace((old) => (reset ? [entry] : [...old.slice(-199), entry]));
    // r is computed from exactly these
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, preset, k1, k2, c]);

  const traceRef = useCanvas(
    (ctx, width, height) => {
      const pad = { l: 44, r: 10, t: 16, b: 10 };
      const values = trace.flatMap((t) => [t.integral, t.prediction]).filter((x): x is number => x !== null && Number.isFinite(x));
      ctx.fillStyle = INK.muted;
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('the integral as you drag (newest on the right)', pad.l, 11);
      if (values.length === 0) return;
      let lo = Math.min(...values);
      let hi = Math.max(...values);
      if (hi - lo < 0.5) {
        const mid = (hi + lo) / 2;
        lo = mid - 0.25;
        hi = mid + 0.25;
      }
      const X = (i: number) => pad.l + ((width - pad.l - pad.r) * i) / 199;
      const Y = (v: number) => height - pad.b - ((height - pad.t - pad.b) * (v - lo)) / (hi - lo);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, pad.t);
      ctx.lineTo(pad.l, height - pad.b);
      ctx.stroke();
      ctx.fillStyle = INK.muted;
      ctx.textAlign = 'right';
      ctx.fillText(fmt(hi, 2), pad.l - 6, pad.t + 8);
      ctx.fillText(fmt(lo, 2), pad.l - 6, height - pad.b);
      const offset = 200 - trace.length;
      const line = (pick: (t: (typeof trace)[number]) => number | null, colour: string, dash: number[], w: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.setLineDash(dash);
        ctx.beginPath();
        let pen = false;
        trace.forEach((t, i) => {
          const v = pick(t);
          if (v === null || !Number.isFinite(v)) {
            pen = false;
            return;
          }
          const [x, y] = [X(i + offset), Y(v)];
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };
      line((t) => t.prediction, INK.harmonic, [5, 4], 1.5);
      line((t) => t.integral, INK.loopA, [], 2);
    },
    [trace],
  );

  const curl = preset === 'curl';
  const diff = r.integral !== null && r.prediction !== null ? Math.abs(r.integral - r.prediction) : null;
  const windingText = (i: number) => (r.windings[i] === null || r.windings[i] === undefined ? '—' : String(r.windings[i]).replace('-', '−'));

  let story: React.ReactNode;
  if (r.through) story = 'A side of the loop runs through a hole, where the flow is not defined, so the integral has no value: drag the loop off it.';
  else if (curl)
    story = (
      <>
        This flow swirls by {fmt(c, 1)} at every point, so it is not closed. The integral, {fmt(r.integral, 4)}, is the swirl times the
        signed area inside the loop ({fmt(r.area, 4)}): Green’s theorem. Every move of a corner changes it.
      </>
    );
  else if (poly.every((p) => p.x === poly[0].x && p.y === poly[0].y))
    story = 'The loop has shrunk to a point: it goes round nothing, and the integral is 0.';
  else
    story = (
      <>
        The integral is {fmt(r.integral, 6)}, and the strengths times the winding numbers give {fmt(r.prediction, 6)}. Drag any corner:
        the integral stays put until the loop is pulled across a hole, and then it jumps by that hole’s strength.
        {preset === 'mixed' && ' The gradient and the source add nothing round any loop.'}
      </>
    );

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup options={PRESETS} value={preset} onValueChange={setPreset} aria-label="Which flow" />
      </DemoControls>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="A flow drawn as faint arrows in the plane, with punctures marked as small circles and a closed amber loop with eight draggable corners. Drag the corners, or focus the picture and use the arrow keys, with Space to switch corners."
      />
      <canvas ref={traceRef} className="h-[90px] w-full border-t" aria-label="A trace of the integral round the loop as it is dragged, with the predicted value dashed." />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SHAPES.map((s) => (
            <ActionButton key={s.name} size="sm" onClick={() => setPoints(Object.fromEntries(IDS.map((id) => [id, constrainPoint(s.points[id], flow.holes)])) as Record<Id, Vec>)}>
              {s.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {curl ? (
            <LabeledSlider label="Swirl c at every point" value={c} min={-2} max={2} step={0.1} displayValue={fmt(c, 1)} onValueChange={setC} tone="rose" />
          ) : (
            <>
              <LabeledSlider label="Strength k of the whirl round hole 1" value={k1} min={-2} max={2} step={0.1} displayValue={fmt(k1, 1)} onValueChange={setK1} tone="emerald" />
              {preset === 'two' && (
                <LabeledSlider label="Strength k of the whirl round hole 2" value={k2} min={-2} max={2} step={0.1} displayValue={fmt(k2, 1)} onValueChange={setK2} tone="emerald" />
              )}
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(r.integral, 6)} label="integral round the loop (quadrature)" tone="amber" />
          {curl ? (
            <>
              <DemoStat value={fmt(r.area, 6)} label="signed area inside (shoelace)" />
              <DemoStat value={fmt(r.prediction, 6)} label="swirl × signed area" tone="rose" />
            </>
          ) : (
            <>
              <DemoStat
                value={flow.holes.map((_, i) => windingText(i)).join(' and ')}
                label={flow.holes.length > 1 ? 'turns round holes 1 and 2 (from angles)' : 'turns round hole 1 (from angles)'}
              />
              <DemoStat value={fmt(r.prediction, 6)} label="Σ strength × turns" tone="emerald" />
            </>
          )}
          <DemoStat value={mounted ? sci(diff) : '—'} label="difference between the two routes" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.loopA}>the loop, and the integral round it</Key>
          <Key colour={curl ? INK.coexact : INK.harmonic}>{curl ? 'a flow with swirl' : 'a flow with no swirl'}</Key>
          <Key colour={INK.harmonic} dashed>
            the prediction
          </Key>
        </Legend>
        <DemoNote>
          Arrows show the direction of the flow, brighter where it is stronger. The integral adds up the flow along the loop, by
          adaptive Gauss–Legendre quadrature on each side; the turns round each hole are counted separately from the angles the
          sides subtend, positive anticlockwise. A strength k means k per anticlockwise turn. A source pushes straight outwards and
          has strength 0 in this sense.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

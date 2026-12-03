'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { addPoints, curve, negate, rpoint, toFloat, type Curve, type FPoint, type RPoint } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { digitCount, formatQ } from '@/lib/bsd/rational';
import { nagellLutzRun } from '@/lib/bsd/torsion-families';
import { INK, MONO, disc, drawCurve, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawCurveWindow, formatPoint, type Window } from '../Generators/plot';
import { fitWindow } from './shared';

/**
 * Points that come back: add a point to itself again and again. The line through P and kP meets
 * the curve at −(k + 1)P; reflecting gives (k + 1)P. A point of finite order returns to O after n
 * steps and its orbit closes into a polygon; a point of infinite order wanders for ever and its
 * coordinates need more and more digits.
 */

interface DemoCurve {
  id: string;
  label: string;
  curve: Curve;
  equation: string;
  note: string;
}

const CURVES: DemoCurve[] = [
  {
    id: 'z7',
    label: 'ℤ/7',
    curve: curve(-1, -4, -4, 0, 0),
    equation: 'y² − xy − 4y = x³ − 4x²',
    note: 'Kubert’s ℤ/7 family (Tate normal form with b = 4, c = 2)',
  },
  {
    id: 'z9',
    label: 'ℤ/9',
    curve: curve(-3, -12, -12, 0, 0),
    equation: 'y² − 3xy − 12y = x³ − 12x²',
    note: 'Kubert’s ℤ/9 family (Tate normal form with b = 12, c = 4)',
  },
  {
    id: 'z12',
    label: 'ℤ/12',
    curve: curve(-3, -30, -90, 0, 0),
    equation: 'y² − 3xy − 90y = x³ − 30x²',
    note: 'Kubert’s ℤ/12 family at t = 2/3 (Tate normal form with b = 30, c = 4)',
  },
  { id: '14a1', label: '14a1', curve: getEntry('14a1').curve, equation: getEntry('14a1').equation, note: 'Cremona’s 14a1, conductor 14' },
  { id: '15a1', label: '15a1', curve: getEntry('15a1').curve, equation: getEntry('15a1').equation, note: 'Cremona’s 15a1, conductor 15' },
  {
    id: '37a1',
    label: '37a1 (infinite order)',
    curve: getEntry('37a1').curve,
    equation: getEntry('37a1').equation,
    note: 'Cremona’s 37a1, rank 1 and no torsion: for contrast',
  },
];

/** Multiples computed for a point of infinite order (digits grow quadratically). */
const CAP = 40;
/** Seconds between steps when playing. */
const STEP_SECONDS = 0.7;

interface Chip {
  point: RPoint;
  /** 0 for infinite order. */
  order: number;
}

function chipsFor(c: DemoCurve): Chip[] {
  if (c.id === '37a1') return [{ point: rpoint(0, 0), order: 0 }];
  return nagellLutzRun(c.curve)
    .torsion.filter((t) => t.point !== null)
    .map((t) => ({ point: t.point, order: t.order }));
}

/** P, 2P, 3P, … up to O (included) or CAP multiples. */
function orbitOf(E: Curve, P: RPoint, order: number): RPoint[] {
  const out: RPoint[] = [P];
  const limit = order > 0 ? order : CAP;
  while (out.length < limit) out.push(addPoints(E, out[out.length - 1], P));
  return out;
}

const digitsOf = (P: RPoint) => (P === null ? 0 : digitCount(P.x.num) + digitCount(P.x.den));

export function PointsThatComeBack() {
  const [curveId, setCurveId] = useState('z7');
  const demo = CURVES.find((c) => c.id === curveId)!;
  const chips = useMemo(() => chipsFor(demo), [demo]);
  const defaultChip = (cs: Chip[]) => cs.reduce((best, c, i) => (c.order === 0 || c.order > cs[best].order ? i : best), 0);
  const [chipIndex, setChipIndex] = useState(() => defaultChip(chipsFor(CURVES[0])));
  const chip = chips[Math.min(chipIndex, chips.length - 1)];
  const orbit = useMemo(() => orbitOf(demo.curve, chip.point, chip.order), [demo, chip]);
  // How many multiples are shown: P … kP. Starts with the whole orbit so the closed polygon shows.
  const [shown, setShown] = useState(CAP);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const view = useMemo(
    () => (demo.id === '37a1' ? { x: [-2, 7] as [number, number], y: [-16, 16] as [number, number], xTicks: [-2, 0, 2, 4, 6], yTicks: [-15, -10, -5, 0, 5, 10, 15] } : fitWindow(demo.curve, chips.map((c) => c.point))),
    [demo, chips],
  );

  const k = Math.min(shown, orbit.length);
  const done = k >= orbit.length;
  const current = orbit[k - 1];
  const closed = chip.order > 0 && done;

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t < STEP_SECONDS) {
      setClock(t);
      return;
    }
    setClock(0);
    if (k >= orbit.length) {
      setRunning(false);
      return;
    }
    setShown(k + 1);
    if (k + 1 >= orbit.length) setRunning(false);
  }, running);

  const chooseCurve = (id: string) => {
    const next = CURVES.find((c) => c.id === id)!;
    const nextChips = chipsFor(next);
    const i = defaultChip(nextChips);
    setCurveId(id);
    setChipIndex(i);
    setShown(1);
    setRunning(true);
    setClock(0);
  };
  const chooseChip = (i: number) => {
    setChipIndex(i);
    setShown(1);
    setClock(0);
    setRunning(true);
  };
  const toggle = () => {
    if (running) return setRunning(false);
    if (done) setShown(1);
    setClock(0);
    setRunning(true);
  };
  const step = () => {
    setRunning(false);
    if (!done) setShown(k + 1);
  };
  const reset = () => {
    setRunning(false);
    setShown(1);
  };

  const chipOptions = chips.map((c, i) => ({
    value: i,
    label: `${formatPoint(c.point)} · ${c.order > 0 ? `order ${c.order}` : 'infinite order'}`,
    tone: c.order > 0 ? ('violet' as const) : ('blue' as const),
  }));

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Curve" options={CURVES.map((c) => ({ value: c.id, label: c.label }))} value={curveId} onValueChange={chooseCurve} />
        <div>
          <div className="mb-1 text-xs text-muted-foreground">Starting point P</div>
          <OptionGroup aria-label="Starting point" options={chipOptions} value={Math.min(chipIndex, chips.length - 1)} onValueChange={chooseChip} />
        </div>
        <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <OrbitCanvas demo={demo} view={view} orbit={orbit} k={k} infinite={chip.order === 0} />
        <div className="space-y-3">
          <div className="text-sm">
            <div className="font-semibold text-foreground">{demo.equation}</div>
            <div className="text-xs text-muted-foreground">{demo.note}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={closed ? `${k}P = O` : `k = ${k}`} label={closed ? 'back at the point at infinity' : 'multiples taken so far'} tone={closed ? 'violet' : undefined} />
            <DemoStat value={digitsOf(current)} label="digits in x(kP), top and bottom" tone={chip.order === 0 ? 'blue' : 'violet'} />
          </div>
          <div className="relative overflow-x-auto rounded-lg border p-2 font-mono text-xs">
            <div className="font-sans text-[10px] text-muted-foreground">kP, exactly</div>
            <div className="break-all" style={{ color: current === null ? INK.torsion : chip.order === 0 ? INK.point : INK.torsion }}>
              {current === null ? 'O, the point at infinity' : formatPoint(current, 40)}
            </div>
          </div>
          <OrbitTable orbit={orbit} k={k} infinite={chip.order === 0} />
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>the real curve</Key>
          <Key colour={INK.torsion}>multiples of a point of finite order</Key>
          <Key colour={INK.point}>multiples of a point of infinite order</Key>
          <Key colour={INK.sum}>the newest multiple</Key>
          <Key colour={INK.chord} dashed>line through P and kP, then the reflection</Key>
        </Legend>
        <OrbitCallout order={chip.order} k={k} done={done} digits={digitsOf(current)} />
        <DemoNote>
          Each step draws the line through P and kP (the tangent at P for the first step); it meets the curve at −(k + 1)P, and reflecting
          gives (k + 1)P. On an equation with whole-number coefficients, Nagell and Lutz’s theorem says a point of finite order has
          whole-number coordinates, except that a point of order 2, 4 or 8 may have a 4 under x and an 8 under y (15a1 has (−13/4, 9/8),
          of order 2). Either way its coordinates never grow, while those of a point of infinite order need more and more digits: that is how
          the picture tells them apart. Points of infinite order are followed for {CAP} multiples.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function OrbitCallout({ order, k, done, digits }: { order: number; k: number; done: boolean; digits: number }) {
  if (order > 0) {
    if (done)
      return (
        <DemoCallout tone="violet">
          Order {order}: after {order} steps the line through P and {order - 1}P is vertical, and it meets the curve again only at the point at
          infinity, so {order}P = O. The orbit closes, and adding P again would go round the same {order} points.
        </DemoCallout>
      );
    return (
      <DemoCallout tone="violet">
        {k} of {order} multiples so far. Every one has small coordinates; press Step or Play to see whether the orbit closes.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="blue">
      {done
        ? `${CAP} multiples and no return: x(${CAP}P) needs ${digits} digits. On 37a1 the point (0, 0) has infinite order, and in fact it generates every rational point of the curve.`
        : `${k} multiples so far, and x(kP) already needs ${digits} digits. The orbit never closes; the multiples spread over the whole real curve.`}
    </DemoCallout>
  );
}

function OrbitCanvas({ demo, view, orbit, k, infinite }: { demo: DemoCurve; view: Window; orbit: RPoint[]; k: number; infinite: boolean }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = drawCurveWindow(ctx, width, height, demo.curve, view, width < 480);
      const E = demo.curve;
      const colour = infinite ? INK.point : INK.torsion;
      const pts = orbit.slice(0, k).map(toFloat);
      const P = pts[0];
      const inside = (f: FPoint) =>
        f !== null && f.x >= view.x[0] && f.x <= view.x[1] && f.y >= view.y[0] && f.y <= view.y[1];
      const line = (a: { x: number; y: number }, dir: { x: number; y: number }, alpha: number, dash: number[]) => {
        const far = (view.x[1] - view.x[0] + view.y[1] - view.y[0]) * 4;
        const n = Math.hypot(dir.x, dir.y) || 1;
        const ux = dir.x / n;
        const uy = dir.y / n;
        ctx.save();
        ctx.globalAlpha = alpha;
        drawCurve(ctx, plot, [[a.x - ux * far, a.y - uy * far], [a.x + ux * far, a.y + uy * far]], INK.chord, 1.2, dash);
        ctx.restore();
      };
      // The orbit polygon P → 2P → … → kP (→ back to P once closed).
      if (pts.length > 1) {
        const poly = pts.filter((f): f is { x: number; y: number } => f !== null).map((f) => [f.x, f.y] as [number, number]);
        if (!infinite && orbit[k - 1] === null && poly.length > 1) poly.push(poly[0]);
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawCurve(ctx, plot, poly, colour, 1.5);
        ctx.restore();
      }
      // The construction of the newest multiple: the line through P and (k − 1)P meets the curve at −kP; reflect.
      if (k >= 2 && P) {
        const prev = orbit[k - 2];
        const next = orbit[k - 1];
        const pf = toFloat(prev)!;
        if (next === null) {
          // The line is vertical: it meets the curve again only at O.
          line(pf, { x: 0, y: 1 }, 0.9, [5, 4]);
          label(ctx, '↑ to O', plot.x(pf.x) + 6, plot.top + 12, INK.dim);
        } else {
          const third = toFloat(negate(E, next))!;
          const nf = toFloat(next)!;
          const dir = k === 2 ? tangentDirection(E, P) : { x: pf.x - P.x, y: pf.y - P.y };
          line(P, dir, 0.9, [5, 4]);
          // The reflection, vertical, from −kP to kP.
          drawCurve(ctx, plot, [[third.x, third.y], [nf.x, nf.y]], INK.chord, 1.2, [2, 3]);
          if (inside(third)) {
            ctx.save();
            ctx.strokeStyle = INK.chord;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(plot.x(third.x), plot.y(third.y), 4, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.restore();
            label(ctx, `−${k}P`, plot.x(third.x) + 7, plot.y(third.y) + 10, INK.dim);
          }
        }
      }
      // The multiples, numbered.
      let outside = 0;
      pts.forEach((f, i) => {
        if (f === null) return;
        if (!inside(f)) {
          outside++;
          return;
        }
        const newest = i === k - 1;
        const x = plot.x(f.x);
        const y = plot.y(f.y);
        if (newest) {
          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.restore();
        }
        disc(ctx, x, y, newest ? 5.5 : 4.5, newest ? INK.sum : colour);
        label(ctx, i === 0 ? 'P' : `${i + 1}P`, x + 8, y - 9, newest ? INK.sum : INK.text, 'left', MONO);
      });
      const status = orbit[k - 1] === null ? `${k}P = O: order ${k}` : infinite ? `${k} multiples` : `${k} multiples so far`;
      label(ctx, status, plot.left + 8, plot.top + 14, INK.dim);
      if (outside > 0) label(ctx, `${outside} outside the picture`, plot.left + 8, plot.top + 30, INK.dim);
    },
    [demo, view, orbit, k, infinite],
  );
  return (
    <canvas
      ref={ref}
      className="h-[360px] w-full rounded-lg"
      aria-label={`The real curve ${demo.equation} with the first ${k} multiples of the chosen point marked and numbered, and the line used to make the newest one.`}
    />
  );
}

/** Direction of the tangent at P (float), from the implicit derivative. */
function tangentDirection(E: Curve, P: { x: number; y: number }): { x: number; y: number } {
  const fx = 3 * P.x * P.x + 2 * E.a2 * P.x + E.a4 - E.a1 * P.y;
  const fy = 2 * P.y + E.a1 * P.x + E.a3;
  return { x: fy, y: fx };
}

function OrbitTable({ orbit, k, infinite }: { orbit: RPoint[]; k: number; infinite: boolean }) {
  return (
    <div className="relative max-h-[220px] overflow-auto rounded-lg border">
      <table className="w-full text-left font-mono text-xs tabular-nums">
        <thead className="sticky top-0 bg-card">
          <tr className="text-muted-foreground">
            <th className="px-2 py-1 font-sans font-normal">k</th>
            <th className="px-2 py-1 font-sans font-normal">x(kP)</th>
            <th className="px-2 py-1 text-right font-sans font-normal">digits</th>
          </tr>
        </thead>
        <tbody>
          {orbit.slice(0, k).map((P, i) => (
            <tr key={i} className="border-t border-border/50">
              <td className="px-2 py-1">{i + 1}</td>
              <td className="break-all px-2 py-1" style={{ color: P === null ? INK.torsion : infinite ? INK.point : INK.torsion }}>
                {P === null ? 'O' : formatQ(P.x, 16)}
              </td>
              <td className="px-2 py-1 text-right">{digitsOf(P)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


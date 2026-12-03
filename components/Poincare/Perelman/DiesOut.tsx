'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { advanceSurgeryRun, modelExtinctionTime, modelFlow, startSurgeryRun, surgeryVolumeAt, type ModelSpace, type SurgeryRun } from '@/lib/poincare/monotone';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';
import { threeSphere } from './kit';

/**
 * Simply connected means it dies out. Four closed 3-manifolds under Ricci flow on one clock: a
 * 3-sphere (a lopsided dumbbell, flowed by the tested solver, cut and capped when its neck pinches, or
 * the round one), S² × S¹, a flat 3-torus and a hyperbolic manifold (exact solutions from
 * lib/poincare/monotone.ts). The first two vanish in finite time; the last two live for ever.
 */

const T_MAX = 0.3;
const Y_MAX = 3.5;
const CARD_HEIGHT = 190;
const SPHERE_R0 = 1;
const SPHERE_CIRCLE_PSI0 = 0.55;
const DUMBBELL = [1.7, 1.4, 0.7, 0.3, 0.6, 1.1, 1.3];

type FirstKind = 'surgery' | 'round';

interface CardSpec {
  id: 'first' | ModelSpace;
  title: string;
  pi1: string;
  colour: string;
}

const CARDS: CardSpec[] = [
  { id: 'first', title: 'The 3-sphere', pi1: 'π₁ = 0: simply connected', colour: INK.spherical },
  { id: 'sphereCircle', title: 'S² × S¹', pi1: 'π₁ ≅ ℤ', colour: INK.positive },
  { id: 'torus', title: 'Flat 3-torus', pi1: 'π₁ ≅ ℤ³', colour: INK.flat },
  { id: 'hyperbolic', title: 'A hyperbolic manifold', pi1: 'π₁ infinite', colour: INK.hyperbolic },
];

const SIZE: Record<ModelSpace, number> = { sphere: SPHERE_R0, sphereCircle: SPHERE_CIRCLE_PSI0, torus: 1, hyperbolic: 1 };

/** Volume relative to the start at time t, or 0 once vanished, or null if unknown. */
function relativeVolume(kind: ModelSpace, t: number): number | null {
  const v0 = modelFlow(kind, 0, SIZE[kind]);
  if (!v0) return null;
  const v = modelFlow(kind, t, SIZE[kind]);
  return v ? v.volume / v0.volume : 0;
}

export function DiesOut() {
  const [first, setFirst] = useState<FirstKind>('surgery');
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  const [computeTick, setComputeTick] = useState(0);

  // The surgery run is computed in slices after mount (about a fifth of a second of work).
  const runRef = useRef<SurgeryRun | null>(null);
  const [computing, setComputing] = useState(false);
  useEffect(() => {
    const start = threeSphere(DUMBBELL, 60);
    runRef.current = start ? startSurgeryRun(start, { lifetime: T_MAX }) : null;
    setComputing(!!runRef.current);
  }, []);
  useChunkedLoop(
    (budget) => {
      const run = runRef.current;
      if (!run) return false;
      const t0 = performance.now();
      while (performance.now() - t0 < budget && advanceSurgeryRun(run, 400) === 'running');
      setComputeTick((k) => k + 1);
      return run.status === 'running';
    },
    computing,
    { budgetMs: 12, onDone: () => setComputing(false) }
  );

  const run = runRef.current;
  const runReady = !!run && run.status !== 'running';

  useAnimationLoop((dt) => {
    const next = Math.min(T_MAX, t + dt * 0.04);
    setT(next);
    if (next >= T_MAX) setRunning(false);
  }, running);

  // Volume curves for each card, over the whole clock.
  const curves = useMemo(() => {
    const out: Record<string, [number, number][]> = {};
    const M = 240;
    for (const kind of ['sphere', 'sphereCircle', 'torus', 'hyperbolic'] as ModelSpace[]) {
      out[kind] = [];
      for (let i = 0; i <= M; i++) {
        const tt = (T_MAX * i) / M;
        const v = relativeVolume(kind, tt);
        if (v !== null) out[kind].push([tt, v]);
      }
    }
    if (run && runReady) {
      const v0 = run.history[0].volume;
      out.surgery = [];
      for (let i = 0; i <= M; i++) {
        const tt = (T_MAX * i) / M;
        const v = surgeryVolumeAt(run, tt);
        if (v !== null) out.surgery.push([tt, v / v0]);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runReady]);

  const firstKey = first === 'surgery' ? 'surgery' : 'sphere';
  const firstEnd = first === 'surgery' ? (runReady && run ? run.t : null) : modelExtinctionTime('sphere', SPHERE_R0);

  const reset = () => {
    setRunning(false);
    setT(0);
  };

  const allGone = firstEnd !== null && t >= firstEnd && t >= (modelExtinctionTime('sphereCircle', SPHERE_CIRCLE_PSI0) ?? Infinity);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((card) => (
          <SpaceCard
            key={card.id}
            card={card}
            t={t}
            curve={curves[card.id === 'first' ? firstKey : card.id] ?? null}
            first={first}
            run={runReady ? run : null}
            computing={computing}
            computeTick={computeTick}
          />
        ))}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="First space"
            options={[
              { value: 'surgery', label: 'Dumbbell 3-sphere, with surgery' },
              { value: 'round', label: 'Round 3-sphere' },
            ]}
            value={first}
            onValueChange={(v) => setFirst(v)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons
            running={running}
            onToggle={() => {
              if (!running && t >= T_MAX) setT(0);
              setRunning((r) => !r);
            }}
            onStep={() => setT((x) => Math.min(T_MAX, x + 0.01))}
            onReset={reset}
          />
        </div>
        <LabeledSlider
          label="Flow time t (the same clock for all four)"
          value={t}
          displayValue={t.toFixed(3)}
          min={0}
          max={T_MAX}
          step={0.001}
          onValueChange={(v) => {
            setRunning(false);
            setT(v);
          }}
        />
        <DemoCallout tone={allGone ? 'emerald' : undefined}>
          {allGone
            ? 'The 3-sphere and S² × S¹ have flowed away to nothing; the torus and the hyperbolic manifold are still here and always will be. Finite extinction is the signature of the 3-sphere and its few relatives; spaces with a hyperbolic or flat piece survive.'
            : 'Press Play. The 3-sphere and S² × S¹ shrink and vanish in finite time; the flat torus does not change, and the hyperbolic manifold grows for ever.'}
        </DemoCallout>
        <div className="grid gap-4 text-sm text-muted-foreground md:grid-cols-2">
          <div className="rounded-lg border p-3">
            <p className="mb-1 font-medium text-foreground">Why simply connected forces extinction</p>
            <p>
              If every loop shrinks, there is a family of 2-spheres (or of discs spanning loops) that sweeps across the whole space and cannot be pulled off it. Under the
              flow, the area needed to sweep it out falls at a rate that drives it to zero in finite time, so the space must vanish. Every piece that disappears is a
              3-sphere, or a quotient of one, which is how the proof concludes that the space was S³ all along.
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="mb-1 font-medium text-foreground">What survives is geometry</p>
            <p>
              When the flow runs for ever, Perelman showed that for large times the space splits into thick parts that look hyperbolic and thin parts that are graph
              manifolds, built from circles over surfaces. That is Thurston’s geometrisation conjecture, proved along the way. S² × S¹ also dies out although its π₁ is
              not trivial: extinction happens exactly when no hyperbolic, flat or similar aspherical piece is present.
            </p>
          </div>
        </div>
        <DemoNote>
          The dumbbell 3-sphere is flowed by the same solver as the earlier lessons; when its neck is an eighth of the smaller bulb it is cut and both sides are capped
          with round hemispheres (a cartoon of real surgery, which cuts at a much smaller scale). The other three are exact solutions: S² × S¹ with ψ² = ψ₀² − 2t,
          a static flat torus, and a hyperbolic metric that grows as (1 + 4t) g₀. Volumes are relative to the start.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SpaceCard({
  card,
  t,
  curve,
  first,
  run,
  computing,
  computeTick,
}: {
  card: CardSpec;
  t: number;
  curve: [number, number][] | null;
  first: FirstKind;
  run: SurgeryRun | null;
  computing: boolean;
  computeTick: number;
}) {
  const kind: ModelSpace | 'surgery' = card.id === 'first' ? (first === 'surgery' ? 'surgery' : 'sphere') : card.id;
  const end = kind === 'surgery' ? (run ? run.t : null) : modelExtinctionTime(kind, SIZE[kind]);
  const vNow =
    kind === 'surgery' ? (run ? (surgeryVolumeAt(run, t) ?? 0) / run.history[0].volume : null) : relativeVolume(kind, t);
  const gone = end !== null && t >= end;

  const canvas = useCanvas(
    (ctx, w, h) => {
      const iconH = Math.round(h * 0.5);
      const cx = w / 2;
      const cy = iconH / 2 + 6;
      const unit = Math.min(w * 0.2, iconH * 0.36);
      if (kind === 'surgery') {
        if (!run) {
          label(ctx, computing ? 'working…' : '—', cx, cy, INK.muted, 'center');
        } else {
          // The nearest sample of the run: each piece drawn on its side, axis horizontal.
          const h0 = run.history;
          let k = 0;
          while (k < h0.length - 1 && h0[k + 1].t <= t) k++;
          const sample = h0[k];
          if (sample && !gone) {
            const scale = unit / 1.25;
            const widths = sample.shapes.map((sh) => (sh.z[0] - sh.z[sh.z.length - 1]) * scale);
            const gap = 14;
            let x = cx - (widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)) / 2;
            sample.shapes.forEach((sh, i) => {
              const z0 = sh.z[0];
              ctx.beginPath();
              for (let j = 0; j < sh.r.length; j++) ctx.lineTo(x + (z0 - sh.z[j]) * scale, cy - sh.r[j] * scale);
              for (let j = sh.r.length - 1; j >= 0; j--) ctx.lineTo(x + (z0 - sh.z[j]) * scale, cy + sh.r[j] * scale);
              ctx.closePath();
              ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
              ctx.fill();
              ctx.strokeStyle = card.colour;
              ctx.lineWidth = 1.8;
              ctx.stroke();
              x += widths[i] + gap;
            });
          }
          const recent = run.surgeries.find((ts) => t >= ts && t - ts < 0.012);
          if (recent !== undefined) label(ctx, 'surgery: neck cut and capped', cx, iconH - 4, INK.cut, 'center');
        }
      } else if (kind === 'sphere') {
        const m = modelFlow('sphere', t, SPHERE_R0);
        if (m) {
          const r = unit * m.scale;
          const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, Math.max(r, 0.5));
          g.addColorStop(0, 'rgba(251, 113, 133, 0.55)');
          g.addColorStop(1, 'rgba(251, 113, 133, 0.12)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(r, 0.5), 0, 2 * Math.PI);
          ctx.fill();
          ctx.strokeStyle = card.colour;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      } else if (kind === 'sphereCircle') {
        // A ring of 2-spheres: the circle keeps its length while each sphere shrinks.
        const m = modelFlow('sphereCircle', t, SPHERE_CIRCLE_PSI0);
        const R = unit * 1.15;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, R, R * 0.42, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.setLineDash([]);
        if (m) {
          const r = unit * 0.42 * m.scale;
          const order = Array.from({ length: 12 }, (_, i) => (2 * Math.PI * i) / 12).sort((a, b) => Math.sin(a) - Math.sin(b));
          for (const a of order) {
            const x = cx + R * Math.cos(a);
            const y = cy + R * 0.42 * Math.sin(a);
            ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
            ctx.beginPath();
            ctx.arc(x, y, Math.max(r, 0.4), 0, 2 * Math.PI);
            ctx.fill();
            ctx.strokeStyle = card.colour;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      } else if (kind === 'torus') {
        // A cube with opposite faces glued (matching colours), unchanged by the flow.
        const a = unit * 0.85;
        const d = a * 0.45;
        const front: [number, number][] = [
          [cx - a / 2 - d / 2, cy - a / 2 + d / 2],
          [cx + a / 2 - d / 2, cy - a / 2 + d / 2],
          [cx + a / 2 - d / 2, cy + a / 2 + d / 2],
          [cx - a / 2 - d / 2, cy + a / 2 + d / 2],
        ];
        const back = front.map(([x, y]) => [x + d, y - d] as [number, number]);
        const face = (pts: [number, number][], fill: string) => {
          ctx.beginPath();
          for (const [x, y] of pts) ctx.lineTo(x, y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.8)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        };
        face(back, 'rgba(56, 189, 248, 0.10)');
        face([front[0], front[1], back[1], back[0]], 'rgba(251, 191, 36, 0.28)');
        face([front[1], front[2], back[2], back[1]], 'rgba(232, 121, 249, 0.28)');
        face(front, 'rgba(56, 189, 248, 0.22)');
        label(ctx, 'opposite faces glued', cx, iconH - 4, INK.muted, 'center');
      } else {
        // A hyperbolic polygon (edges bowed inwards), growing as √(1 + 4t).
        const m = modelFlow('hyperbolic', t, 1);
        const R = unit * 0.62 * (m ? m.scale : 1);
        const k = 7;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, iconH);
        ctx.clip();
        ctx.beginPath();
        for (let i = 0; i <= k; i++) {
          const a0 = -Math.PI / 2 + (2 * Math.PI * i) / k;
          const a1 = -Math.PI / 2 + (2 * Math.PI * (i + 1)) / k;
          const p0: [number, number] = [cx + R * Math.cos(a0), cy + R * Math.sin(a0)];
          const p1: [number, number] = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)];
          const am = (a0 + a1) / 2;
          if (i === 0) ctx.moveTo(...p0);
          if (i < k) ctx.quadraticCurveTo(cx + R * 0.55 * Math.cos(am), cy + R * 0.55 * Math.sin(am), p1[0], p1[1]);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
        ctx.fill();
        ctx.strokeStyle = card.colour;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      if (gone) label(ctx, `vanished at t = ${fmt(end, 3)}`, cx, cy, INK.good, 'center');

      // The volume plot.
      ctx.save();
      ctx.translate(0, iconH);
      const plot = makePlot(w, h - iconH, [0, T_MAX], [0, Y_MAX], { left: 34, right: 10, top: 8, bottom: 26 });
      drawAxes(ctx, plot, [0, 0.1, 0.2, 0.3], [0, 1, 2, 3], { fmtX: (v) => v.toFixed(1) });
      if (curve) {
        drawCurve(ctx, plot, curve, 'rgba(148, 163, 184, 0.35)', 1.5);
        drawCurve(ctx, plot, curve.filter(([x]) => x <= t + 1e-9), card.colour, 2.5);
      }
      if (kind === 'surgery' && run) for (const ts of run.surgeries) drawCurve(ctx, plot, [[ts, 0], [ts, Y_MAX]], INK.cut, 1, [3, 3]);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plot.x(t), plot.top);
      ctx.lineTo(plot.x(t), plot.top + plot.height);
      ctx.stroke();
      label(ctx, 'volume ÷ start', plot.left + 4, plot.top + 9, INK.muted);
      ctx.restore();
    },
    [t, curve, kind, run, computing, computeTick, gone, end]
  );

  const status =
    kind === 'surgery' && !run
      ? 'working…'
      : end !== null
        ? gone
          ? `vanished at t ≈ ${fmt(end, 3)}`
          : `vanishes at t ≈ ${fmt(end, 3)}`
        : kind === 'torus'
          ? 'never changes: lives for ever'
          : `grows for ever: volume ×${fmt(vNow, 2)} so far`;

  return (
    <div className="bg-card">
      <div className="px-3 pt-3">
        <div className="text-sm font-medium">{card.title}</div>
        <div className="text-xs text-muted-foreground">{card.pi1}</div>
      </div>
      <canvas ref={canvas} className="block w-full" style={{ height: CARD_HEIGHT }} aria-label={`${card.title} under Ricci flow, with its volume against time`} />
      <div className={`px-3 pb-3 text-xs ${gone ? 'text-emerald-500' : 'text-muted-foreground'}`}>
        {status}
        {kind === 'surgery' && run && run.surgeries.length > 0 && ` · cut at t ≈ ${run.surgeries.map((x) => fmt(x, 3)).join(', ')}`}
      </div>
    </div>
  );
}

'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cigarCurvature, cigarDiscArea, cigarFlow, cigarMarker, cigarRadius } from '@/lib/poincare/neck';
import { INK, curvatureColour, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';

/**
 * Hamilton's cigar soliton: the plane with metric (dx² + dy²)/(1 + x² + y²), a surface of revolution
 * with ψ(s) = tanh s. Ricci flow, solved numerically (lib/poincare/neck.ts), only slides its points
 * towards the tip: the shape never changes. Its discs grow like a cylinder's far out, which is why
 * Perelman's no-local-collapsing theorem rules it out as a blow-up limit in three dimensions.
 */

const HEIGHT = 230;
const CHART_HEIGHT = 250;
const T_MAX = 0.5;
const FRAMES = 51;
const S_VIEW = 2;
/** Fixed coordinate radii of the painted rings. */
const MARKS = [1, 2, 3, 4, 5, 6, 8, 10];
const NUMERIC = '#e879f9';
const SECONDS_PER_FRAME = 0.12;

/** The cigar's meridian, ψ = tanh s, laid out in the plane: axis position against arclength. */
function axisPosition(s: number): number {
  // dz = √(1 − ψ_s²) ds with ψ_s = sech² s; Simpson's rule on a fine grid.
  const M = 200;
  const h = s / M;
  let sum = 0;
  for (let k = 0; k <= M; k++) {
    const u = k * h;
    const c = 1 / Math.cosh(u) ** 2;
    const f = Math.sqrt(Math.max(0, 1 - c * c));
    sum += (k === 0 || k === M ? 1 : k % 2 ? 4 : 2) * f;
  }
  return (sum * h) / 3;
}

export function CigarPanel() {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [rho, setRho] = useState(3);

  const snaps = useMemo(() => cigarFlow(Array.from({ length: FRAMES }, (_, i) => (T_MAX * i) / (FRAMES - 1))), []);
  const snap = snaps?.[frame] ?? null;
  const t = snap?.t ?? 0;

  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < SECONDS_PER_FRAME) return;
    clock.current = 0;
    setFrame((f) => {
      if (f >= FRAMES - 1) {
        setPlaying(false);
        return f;
      }
      return f + 1;
    });
  }, playing);

  const outline = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= 120; k++) {
      const s = (S_VIEW * k) / 120;
      pts.push([s, axisPosition(s), cigarRadius(s)]);
    }
    return pts;
  }, []);

  const stats = useMemo(() => {
    if (!snap) return null;
    let shape = 0;
    for (let i = 1; i < snap.r.length; i++) if (snap.s[i] <= S_VIEW) shape = Math.max(shape, Math.abs(snap.psi[i] - cigarRadius(snap.s[i])));
    const i5 = snap.r.findIndex((r) => r >= 5);
    return { shape, s5: snap.s[i5], exact5: cigarMarker(snap.r[i5], snap.t) };
  }, [snap]);

  // --- The cigar, side on, with painted rings at fixed coordinates. ---
  const picture = useCanvas(
    (ctx, w, h) => {
      if (!snap) return;
      const zEnd = outline[outline.length - 1][1];
      const scale = Math.min((w - 70) / zEnd, (h - 60) / 2.4);
      const x0 = 30;
      const cy = h / 2 + 6;
      ctx.beginPath();
      for (const [, z, r] of outline) ctx.lineTo(x0 + z * scale, cy - r * scale);
      for (let k = outline.length - 1; k >= 0; k--) ctx.lineTo(x0 + outline[k][1] * scale, cy + outline[k][2] * scale);
      ctx.fillStyle = INK.surfaceSoft;
      ctx.fill();
      ctx.strokeStyle = INK.surface;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Rings at fixed coordinate radius r, placed where the numerical solution puts them now.
      for (const r of MARKS) {
        const i = snap.r.findIndex((v) => v >= r - 1e-9);
        if (i < 0) continue;
        const s = snap.s[i];
        if (s > S_VIEW) continue;
        const z = axisPosition(s);
        const rad = snap.psi[i] * scale;
        ctx.strokeStyle = curvatureColour(snap.k[i], 2);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(x0 + z * scale, cy, Math.max(1, rad * 0.28), Math.max(1, rad), 0, 0, 2 * Math.PI);
        ctx.stroke();
        if (r === 1 || r === 5 || r === 10) label(ctx, `r = ${r}`, x0 + z * scale, cy - rad - 10, INK.muted, 'center');
      }
      label(ctx, 'tip', x0 - 4, cy + 18, INK.muted, 'center');
      label(ctx, 'continues as a cylinder of radius 1 →', w - 8, cy + scale * 1.05 + 14, INK.muted, 'right');
    },
    [snap, outline]
  );

  // --- ψ and K against distance from the tip: exact (lines) and numerical (dots). ---
  const chart = useCanvas(
    (ctx, w, h) => {
      if (!snap) return;
      const plot = makePlot(w, h, [0, S_VIEW], [0, 2.1], { left: 40, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [0, 1, 2], { xLabel: 'distance from the tip, s', fmtX: (v) => String(v) });
      const exactPsi: [number, number][] = [];
      const exactK: [number, number][] = [];
      for (let k = 0; k <= 100; k++) {
        const s = (S_VIEW * k) / 100;
        exactPsi.push([s, cigarRadius(s)]);
        exactK.push([s, cigarCurvature(s)]);
      }
      drawCurve(ctx, plot, exactPsi, INK.surface, 2);
      drawCurve(ctx, plot, exactK, INK.positive, 2);
      for (let i = 0; i < snap.r.length; i++) {
        if (snap.s[i] > S_VIEW) break;
        ctx.fillStyle = NUMERIC;
        for (const v of [snap.psi[i], snap.k[i]]) {
          ctx.beginPath();
          ctx.arc(plot.x(snap.s[i]), plot.y(v), 2.2, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      label(ctx, 'circle radius ψ = tanh s', plot.x(1.05), plot.y(0.62), INK.surface);
      label(ctx, 'curvature K = 2 sech² s', plot.x(0.42), plot.y(1.75), INK.positive);
    },
    [snap]
  );

  const areaRatio = cigarDiscArea(rho) / (rho * rho);

  return (
    <>
      <div className="grid md:grid-cols-2">
        <canvas ref={picture} className="block w-full border-b md:border-b-0 md:border-r" style={{ height: HEIGHT }} aria-label="The cigar soliton seen from the side, with painted rings that slide towards the tip as the flow runs" />
        <canvas ref={chart} className="block w-full" style={{ height: CHART_HEIGHT }} aria-label="The cigar’s circle radius and curvature against distance from the tip: exact curves and the numerical solution" />
      </div>
      <DemoControls>
        <LabeledSlider label="Flow time t" value={frame} displayValue={t.toFixed(2)} min={0} max={FRAMES - 1} step={1} onValueChange={(v) => { setFrame(v); setPlaying(false); }} />
        <SimButtons
          running={playing}
          onToggle={() => {
            if (!playing && frame >= FRAMES - 1) setFrame(0);
            setPlaying((p) => !p);
          }}
          onStep={() => setFrame((f) => Math.min(FRAMES - 1, f + 1))}
          onReset={() => {
            setPlaying(false);
            setFrame(0);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={t.toFixed(2)} label="flow time t" />
          <DemoStat value={fmt(stats?.shape, 4)} label="largest change in shape, |ψ − tanh s|" tone="violet" />
          <DemoStat value={stats ? `${fmt(stats.s5, 3)} (exact ${fmt(stats.exact5, 3)})` : '—'} label="ring r = 5: distance from the tip" />
          <DemoStat value={fmt(areaRatio, 3)} label={`disc area ÷ ρ² at ρ = ${rho.toFixed(1)} (flat plane: π ≈ 3.142)`} tone="rose" />
        </div>
        <LabeledSlider label="Disc radius ρ around the tip" value={rho} displayValue={rho.toFixed(1)} min={0.2} max={20} step={0.1} onValueChange={setRho} />
        <DemoCallout>
          {t === 0
            ? 'Press Play or drag the time slider. Watch the rings and the outline.'
            : `The painted rings have slid towards the tip, but the outline and the curvature have not changed: the flow only moves points around. The cigar is a steady soliton.`}{' '}
          {rho >= 5 ? `Far out the disc area grows like a cylinder’s, about 2πρ, so area ÷ ρ² falls towards 0: the cigar is collapsed at large scales.` : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.surface}>circle radius ψ, exact</Key>
          <Key colour={INK.positive}>curvature K, exact</Key>
          <Key colour={NUMERIC}>numerical Ricci flow (dots)</Key>
        </Legend>
        <DemoNote>
          The rings are painted at fixed coordinates r = |(x, y)| and coloured by curvature. The flow is solved numerically on the coordinate disc r ≤ 10, with the
          outer edge held at the exact solution; exactly, the ring at r sits at distance asinh(r e<sup>−2t</sup>) from the tip.
        </DemoNote>
      </DemoControls>
    </>
  );
}

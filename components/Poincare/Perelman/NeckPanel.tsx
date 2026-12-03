'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { advance, cloneState, profile, runToEnd, type RicciState } from '@/lib/poincare/ricci';
import { cylinderRatio, noncollapsingRatio, type NoncollapsingReading } from '@/lib/poincare/monotone';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmt } from '../RicciFlow/flowKit';
import { plotTitle, silhouetteFrame, threeSphere, tickText } from './kit';

/**
 * A neck pinches, but does not collapse. A 3-sphere dumbbell flows towards its neckpinch; at every frame
 * the ratio Vol B(x, r)/r³ at the curvature scale r = |Rm|^{−1/2} is computed at a point x of the neck
 * (geodesic balls in lib/poincare/monotone.ts). The neck becomes as thin as you like, yet the ratio
 * stays near the value for a round cylinder: zoomed in to the scale r, the neck always looks fat.
 */

const PICTURE_HEIGHT = 250;
const CHART_HEIGHT = 230;
/** How far into the pinch the run goes: the neck is followed to time T(1 − 2^{−P_MAX}). */
const P_MAX = 9;
const CYLINDER = cylinderRatio();
const EUCLID = (4 * Math.PI) / 3;

interface Sample {
  neck: number;
  ratio: number;
}

export function NeckPanel() {
  const [waist, setWaist] = useState(0.3);
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const [tick, setTick] = useState(0);

  const initial = useMemo(() => threeSphere([1.7, 1.35, 0.65, waist, 0.65, 1.35, 1.7], 80), [waist]);
  // When this neck pinches (to a thousandth of the bulbs): the run approaches that time in halvings.
  const pinch = useMemo(() => (initial ? runToEnd(initial, { neckRatio: 1e-3 }) : null), [initial]);

  const stateRef = useRef<RicciState | null>(null);
  const progress = useRef(0);
  const history = useRef<Sample[]>([]);
  const reading = useRef<NoncollapsingReading | null>(null);

  const measure = () => {
    const s = stateRef.current;
    reading.current = s ? noncollapsingRatio(s) : null;
    if (reading.current) history.current.push({ neck: reading.current.sliceRadius, ratio: reading.current.ratio });
  };

  const restart = () => {
    stateRef.current = initial ? cloneState(initial) : null;
    progress.current = 0;
    history.current = [];
    measure();
    setTick((t) => t + 1);
  };
  useEffect(() => {
    restart();
    setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const ok = !!pinch && pinch.status === 'neckPinch';
  const finished = progress.current >= P_MAX;

  const advanceBy = (dp: number) => {
    const s = stateRef.current;
    if (!s || !pinch || !ok || progress.current >= P_MAX) return false;
    progress.current = Math.min(P_MAX, progress.current + dp);
    const target = pinch.time * (1 - 2 ** -progress.current);
    const status = advance(s, { untilTime: target, maxSteps: 200_000, neckRatio: 1e-3 });
    measure();
    setTick((t) => (t + 1) % 1_000_000);
    return status === 'running' && progress.current < P_MAX;
  };

  useAnimationLoop((dt) => {
    if (!advanceBy(dt * (fast ? 2.4 : 0.8))) setRunning(false);
  }, running);

  const s = stateRef.current;
  const r = reading.current;

  // --- The whole 3-sphere, and the neck zoomed in to the curvature scale. ---
  const pictureCanvas = useCanvas(
    (ctx, w, h) => {
      if (!s) return;
      const p = profile(s);
      const N = p.s.length - 1;
      const twoUp = w >= 560;
      const boxes = twoUp
        ? [
            { x: 14, y: 30, w: w / 2 - 28, h: h - 44 },
            { x: w / 2 + 14, y: 30, w: w / 2 - 28, h: h - 44 },
          ]
        : [
            { x: 12, y: 26, w: w - 24, h: h / 2 - 34 },
            { x: 12, y: h / 2 + 22, w: w - 24, h: h / 2 - 34 },
          ];
      if (twoUp) {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(w / 2, 10);
        ctx.lineTo(w / 2, h - 10);
        ctx.stroke();
      } else {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(10, h / 2);
        ctx.lineTo(w - 10, h / 2);
        ctx.stroke();
      }
      const outline = (X: (v: number) => number, Y: (v: number) => number, from = 0, to = N) => {
        ctx.beginPath();
        for (let i = from; i <= to; i++) ctx.lineTo(X(p.s[i]), Y(p.psi[i]));
        for (let i = to; i >= from; i--) ctx.lineTo(X(p.s[i]), Y(-p.psi[i]));
        ctx.closePath();
      };
      // Whole sphere.
      const A = silhouetteFrame(p.s, p.psi, boxes[0]);
      outline(A.X, A.Y);
      ctx.fillStyle = INK.surfaceSoft;
      ctx.fill();
      ctx.strokeStyle = INK.surface;
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, 'the whole 3-sphere', boxes[0].x, boxes[0].y - 12, INK.muted);
      if (r) {
        const s0 = p.s[r.index];
        const rs = r.scale * s.scale;
        ctx.save();
        outline(A.X, A.Y);
        ctx.clip();
        ctx.fillStyle = INK.accentSoft;
        ctx.fillRect(A.X(s0 - rs), boxes[0].y, Math.max(1.5, A.X(s0 + rs) - A.X(s0 - rs)), boxes[0].h);
        ctx.restore();
        disc(ctx, A.X(s0), A.Y(p.psi[r.index]), 4, INK.accent);
        // Zoomed: the neck in units of the curvature scale r.
        const B = boxes[1];
        const unit = Math.min(B.w / 7, B.h / 3.2);
        const cx = B.x + B.w / 2;
        const cy = B.y + B.h / 2;
        const X = (v: number) => cx + ((v - s0) / rs) * unit;
        const Y = (v: number) => cy - (v / rs) * unit;
        let from = r.index;
        let to = r.index;
        while (from > 0 && p.s[from] > s0 - 3.6 * rs) from--;
        while (to < N && p.s[to] < s0 + 3.6 * rs) to++;
        ctx.save();
        ctx.beginPath();
        ctx.rect(B.x, B.y, B.w, B.h);
        ctx.clip();
        outline(X, Y, from, to);
        ctx.fillStyle = INK.surfaceSoft;
        ctx.fill();
        ctx.strokeStyle = INK.surface;
        ctx.lineWidth = 2;
        ctx.stroke();
        // The ball of radius r about x, sketched as a disc in this picture.
        outline(X, Y, from, to);
        ctx.clip();
        ctx.fillStyle = INK.accentSoft;
        ctx.beginPath();
        ctx.arc(X(s0), Y(p.psi[r.index]), unit, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X(s0) - unit, B.y + B.h - 4);
        ctx.lineTo(X(s0) + unit, B.y + B.h - 4);
        ctx.stroke();
        label(ctx, 'length 2r', X(s0) + unit + 6, B.y + B.h - 4, INK.accent);
        disc(ctx, X(s0), Y(p.psi[r.index]), 4, INK.accent);
        label(ctx, 'zoomed in to the curvature scale r', B.x, B.y - 12, INK.muted);
        label(ctx, `×${tickText(Math.round(unit / (rs * A.scale)))}`, B.x + B.w, B.y - 12, INK.muted, 'right');
      }
    },
    [tick, s]
  );

  // --- The ratio against the neck radius (thinner to the right, log scale). ---
  const chartCanvas = useCanvas(
    (ctx, w, h) => {
      const hist = history.current;
      if (!hist.length) return;
      const n0 = Math.log10(hist[0].neck);
      const n1 = Math.min(n0 - 1, Math.log10(Math.min(...hist.map((q) => q.neck))), Math.log10(1.2e-3 * 1.7));
      const plot = makePlot(w, h, [-n0, -n1], [0, 5.5], { left: 44, right: 14, top: 26, bottom: 36 });
      const ticks: number[] = [];
      for (let e = Math.ceil(n1); e <= Math.floor(n0); e++) ticks.push(-e);
      drawAxes(ctx, plot, ticks, [0, 1, 2, 3, 4, 5], { xLabel: 'neck radius (log scale, thinner →)', fmtX: (v) => tickText(10 ** -v) });
      drawCurve(ctx, plot, [[-n0, EUCLID], [-n1, EUCLID]], INK.flat, 1, [2, 4]);
      drawCurve(ctx, plot, [[-n0, CYLINDER], [-n1, CYLINDER]], INK.surface, 1.2, [6, 4]);
      drawCurve(ctx, plot, hist.map((q) => [-Math.log10(q.neck), q.ratio] as [number, number]), INK.good, 3);
      const last = hist[hist.length - 1];
      disc(ctx, plot.x(-Math.log10(last.neck)), plot.y(last.ratio), 4, INK.good);
      plotTitle(ctx, plot, 'Vol B(x, r) ÷ r³ at the neck');
      label(ctx, 'collapse would drive this to 0', plot.left + plot.width - 6, plot.y(0.45), INK.bad, 'right');
    },
    [tick]
  );

  const message = !ok
    ? 'This neck does not pinch: the whole sphere shrinks first. Choose a thinner waist.'
    : finished
      ? `The neck is now ${fmt(r?.sliceRadius, 4)} across, ${fmt(history.current.length ? history.current[0].neck / (r?.sliceRadius ?? 1) : null, 0)} times thinner than at the start, and the ratio is still ${fmt(r?.ratio, 2)}: at its own scale, the neck is a fat round cylinder.`
      : progress.current > 0
        ? 'The neck is thinning, and its curvature is blowing up. Measured at the scale of that curvature, the ball around the neck keeps a healthy volume: the green line stays level.'
        : 'Press Play to run the flow into the neckpinch. Each halving of the time left is one step of the run.';

  return (
    <>
      <canvas ref={pictureCanvas} className="block w-full" style={{ height: PICTURE_HEIGHT }} aria-label="The dumbbell 3-sphere, and its neck zoomed in to the curvature scale" />
      <canvas ref={chartCanvas} className="block w-full border-t" style={{ height: CHART_HEIGHT }} aria-label="The noncollapsing ratio against the neck radius" />
      <DemoControls>
        <LabeledSlider
          label="Starting waist (polar radius at the middle)"
          value={waist}
          displayValue={waist.toFixed(2)}
          min={0.2}
          max={0.45}
          step={0.01}
          onValueChange={(v) => {
            setRunning(false);
            setWaist(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v && ok && !finished)}
            onStep={() => advanceBy(0.5)}
            onReset={() => {
              setRunning(false);
              restart();
            }}
          />
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(r?.sliceRadius, 4)} label="neck radius" />
          <DemoStat value={fmt(r?.curvature, 1)} label="|Rm| at the neck" tone="orange" />
          <DemoStat value={fmt(r?.scale, 4)} label="curvature scale r = |Rm|^(−1/2)" tone="rose" />
          <DemoStat value={fmt(r?.ratio, 3)} label="Vol B(x, r) ÷ r³" tone="emerald" />
        </div>
        <DemoCallout tone={finished ? 'emerald' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.good}>Vol B ÷ r³ at the neck</Key>
          <Key colour={INK.surface} dashed>
            round cylinder S² × ℝ: {CYLINDER.toFixed(3)}
          </Key>
          <Key colour={INK.flat} dashed>
            flat space: 4π/3 ≈ {EUCLID.toFixed(3)}
          </Key>
          <Key colour={INK.accent}>the point x and its ball</Key>
        </Legend>
        <DemoNote>
          x is a point on the thinnest slice; |Rm| is its largest sectional curvature. The ball’s volume is computed exactly for this rotationally symmetric metric, by
          shooting geodesics from x (checked against fast marching and against round spheres). In the zoomed picture the ball is sketched as a disc.
        </DemoNote>
      </DemoControls>
    </>
  );
}

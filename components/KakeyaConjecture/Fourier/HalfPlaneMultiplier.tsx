'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type RectangleExperiment, halfLineValue, rectangleExperiment } from '@/lib/kakeya/fourier';
import { INK, drawAxes, drawCurve, label, makePlot, makeView, niceTicks, segment, tracePolygon, useCanvas } from '../shared/canvas';
import { fixed } from '../shared/format';
import { drawHeatGrid } from '../MaximalFunction/heatImage';

/**
 * The half-plane multiplier applied to the indicator of a long thin rectangle R, computed with a
 * 256 × 256 FFT. Its modulus stays above a fixed constant on the translate of R by its own length:
 * Fefferman's lemma.
 */

const N = 256;
const S = 64;
const LINE_CONSTANT = Math.log(2) / (2 * Math.PI);
const CLIP = 0.5;

export function HalfPlaneMultiplier() {
  const [angleDeg, setAngleDeg] = useState(30);
  const [length, setLength] = useState(8);
  const [width, setWidth] = useState(1);
  const [offsetDeg, setOffsetDeg] = useState(0);
  const angle = (angleDeg * Math.PI) / 180;
  const phi = angle + (offsetDeg * Math.PI) / 180;
  const exp = useMemo(() => rectangleExperiment(N, S, angle, length, width, phi), [angle, length, width, phi]);

  const ref = useCanvas(
    (ctx, width_, height) => {
      const half = Math.min(S / 2, 1.35 * length);
      const view = makeView(width_, height, [-half, half], [-half, half], 8);
      const h = S / N;
      const i0 = Math.max(0, Math.floor((-half + S / 2) / h));
      const i1 = Math.min(N - 1, Math.ceil((half + S / 2) / h));
      const w = i1 - i0 + 1;
      const values = new Float64Array(w * w);
      for (let r = 0; r < w; r++) {
        const j = i1 - r;
        for (let c = 0; c < w; c++) values[r * w + c] = Math.min(CLIP, exp.output[j * N + i0 + c]);
      }
      const x0 = -S / 2 + i0 * h;
      const x1 = -S / 2 + (i1 + 1) * h;
      drawHeatGrid(ctx, { w, h: w, values }, { x: view.x(x0), y: view.y(x1), w: view.x(x1) - view.x(x0), h: view.y(x0) - view.y(x1) }, CLIP);
      tracePolygon(ctx, view, exp.rect);
      ctx.strokeStyle = INK.area;
      ctx.lineWidth = 2;
      ctx.stroke();
      tracePolygon(ctx, view, exp.next);
      ctx.strokeStyle = INK.gap;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      // The half-plane's normal, drawn from the corner.
      const cx = -half * 0.78;
      const cy = -half * 0.78;
      const len = half * 0.18;
      segment(ctx, view, [cx, cy], [cx + len * Math.cos(phi), cy + len * Math.sin(phi)], INK.text, 2);
      segment(ctx, view, [cx - len * Math.sin(phi), cy + len * Math.cos(phi)], [cx + len * Math.sin(phi), cy - len * Math.cos(phi)], INK.dim, 1, [3, 3]);
      label(ctx, 'ξ·e > 0', view.x(cx + len * Math.cos(phi)) + 6, view.y(cy + len * Math.sin(phi)), INK.text);
    },
    [exp, length, phi]
  );

  const profile = useMemo(() => axisProfile(exp, angle, length), [exp, angle, length]);
  const refProfile = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-1.5, 2.5], [0, 0.8], { left: 40, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, [-1, 0, 1, 2], niceTicks(0, 0.8, 4), { xLabel: 'position along the long side, in lengths ℓ (R is 0 to 1)' });
      ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
      ctx.fillRect(plot.x(1), plot.top, plot.x(2) - plot.x(1), plot.height);
      const theory: [number, number][] = [];
      for (let t = -1.5; t <= 2.5; t += 0.01) {
        const v = halfLineValue(t * length, length);
        if (Number.isFinite(v)) theory.push([t, Math.min(0.8, v)]);
        else if (theory.length && theory[theory.length - 1][0] < 0) {
          drawCurve(ctx, plot, theory.splice(0), INK.dim, 1.5, [5, 4]);
        }
      }
      drawCurve(ctx, plot, theory, INK.dim, 1.5, [5, 4]);
      drawCurve(ctx, plot, profile, INK.tube, 2);
      drawCurve(ctx, plot, [[1, LINE_CONSTANT], [2, LINE_CONSTANT]], INK.gap, 1.5);
      // Below the level, inside the shaded translate, so it never runs off the canvas.
      label(ctx, 'log 2 / 2π', plot.x(1.5), plot.y(LINE_CONSTANT) + 14, INK.gap, 'center');
    },
    [profile, length]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <canvas
            ref={ref}
            className="h-[300px] w-full rounded"
            role="img"
            aria-label="Heat map of the half-plane multiplier applied to a rectangle outlined in sky blue, with its translate outlined in rose, and the half-plane's normal arrow"
          />
          <canvas
            ref={refProfile}
            className="h-[300px] w-full rounded"
            role="img"
            aria-label="Profile of the output along the rectangle's long axis, measured in amber, with the exact real-line formula dashed"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(exp.minOnNext, 3)} label="smallest |T_H χ_R| on the translate" tone="rose" />
          <DemoStat value={fixed(exp.meanOnNext, 3)} label="mean on the translate" tone="rose" />
          <DemoStat value={fixed(LINE_CONSTANT, 3)} label="log 2 / 2π (the real line)" />
          <DemoStat value={fixed(exp.meanOnRect, 3)} label="mean on R itself" tone="cyan" />
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Rectangle direction" min={0} max={179} value={angleDeg} displayValue={`${angleDeg}°`} onValueChange={setAngleDeg} />
          <LabeledSlider label="Half-plane turned from the long side" min={-90} max={90} value={offsetDeg} displayValue={`${offsetDeg}°`} onValueChange={setOffsetDeg} />
          <LabeledSlider label="Length ℓ" min={4} max={14} step={0.5} value={length} displayValue={fixed(length, 1)} onValueChange={setLength} />
          <LabeledSlider label="Width" min={0.5} max={2} step={0.25} value={width} displayValue={fixed(width, 2)} onValueChange={setWidth} />
        </div>
        <Legend>
          <Key colour={INK.area}>R</Key>
          <Key colour={INK.gap} dashed>
            R translated by ℓ
          </Key>
          <Key colour={INK.tube}><span>|T<sub>H</sub> χ<sub>R</sub>| along the axis</span></Key>
          <Key colour={INK.dim} dashed>
            |log(x/(x − ℓ))| / 2π
          </Key>
        </Legend>
        <HalfPlaneCallout offsetDeg={offsetDeg} exp={exp} length={length} width={width} />
        <DemoNote>
          A 256 × 256 FFT on a periodic square of side 64; the rectangle is sampled with 3 × 3 points per cell. The multiplier is 1 where ξ·e &gt; 0, ½ on the
          boundary line, 0 elsewhere. The smallest value skips the cells cut by the translate&rsquo;s edges, which see only part of R. The FFT is periodic, so for the
          longest rectangles along the grid axes the far images of R pull the smallest value below the real-line constant log 2 / 2π ≈ 0.110, to about 0.06 at
          length 14. On the real line the mean over the translate would be 2 log 2 / 2π ≈ 0.221.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** |T_H χ_R| sampled along the long axis of R, in units of the length (R occupies 0 to 1). */
function axisProfile(exp: RectangleExperiment, angle: number, length: number): [number, number][] {
  const out: [number, number][] = [];
  const n = exp.n;
  const h = exp.S / n;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  for (let t = -1.5; t <= 2.5; t += 0.02) {
    // R runs from −ℓ to 0 along the axis through the origin.
    const s = (t - 1) * length;
    const x = s * ux;
    const y = s * uy;
    const i = Math.floor((x + exp.S / 2) / h);
    const j = Math.floor((y + exp.S / 2) / h);
    if (i < 0 || j < 0 || i >= n || j >= n) continue;
    out.push([t, Math.min(0.8, exp.output[j * n + i])]);
  }
  return out;
}

function HalfPlaneCallout({ offsetDeg, exp, length, width }: { offsetDeg: number; exp: RectangleExperiment; length: number; width: number }) {
  const tilt = Math.abs(offsetDeg);
  const critical = (Math.atan(width / length) * 180) / Math.PI;
  if (tilt === 0) {
    return (
      <DemoCallout tone="rose">
        The half-plane&rsquo;s edge is perpendicular to the long side, so along every line parallel to that side the multiplier acts as ½(1 + iH), with H the
        Hilbert transform. The Hilbert transform of an interval decays only like the logarithm, so on the translate the output stays at least{' '}
        {fixed(exp.minOnNext, 3)}, close to log 2 / 2π, and changing the length or the width barely moves it. A thin rectangle, and a fixed fraction of its mass spilling into the next one along: that is
        Fefferman&rsquo;s lemma.
      </DemoCallout>
    );
  }
  if (tilt < critical) {
    return (
      <DemoCallout>
        Turned by {tilt}°, the lines along which the multiplier acts still pass through R from most of the translate, and the smallest value is{' '}
        {fixed(exp.minOnNext, 3)}. Beyond about {fixed(critical, 1)}° (the angle whose tangent is width over length) they start to miss R.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      Turned by {tilt}°, the half-plane no longer lines up with the rectangle: lines in its direction through the far part of the translate miss R altogether, and
      the smallest value there drops to {fixed(exp.minOnNext, 3)}. The lemma needs the half-plane matched to the rectangle&rsquo;s direction, which is why a
      Kakeya set, with rectangles in every direction, needs half-planes in every direction: exactly what a disc provides.
    </DemoCallout>
  );
}

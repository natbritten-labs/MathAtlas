'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { INK, MONO, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fmt, frobenius, matSub, type Matrix } from '@/lib/linear-algebra/dense';
import { lowRank, svd, type SVD } from '@/lib/linear-algebra/decompositions';
import { bytesToMatrix, compression, errorCurve, rankOneLayer } from '@/lib/linear-algebra/svd-apps';
import { PHOTO_HEIGHT, PHOTO_WIDTH, photoBytes } from '@/lib/linear-algebra/data/photo';

/**
 * Compress a photograph: the Apollo 17 Blue Marble as a 128 × 128 matrix of grey levels, beside its
 * best rank-k approximation (the first k layers σᵢuᵢvᵢᵀ added up). The chart shows the singular
 * values on a log scale (kept ones highlighted) and, below, the Eckart–Young error curve against
 * the storage cost. A toggle shows the k-th layer by itself, with uₖ and vₖ drawn along its edges
 * so its outer-product stripes are visible.
 */

const M = PHOTO_HEIGHT;
const N = PHOTO_WIDTH;
const FULL = Math.min(M, N);
const STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 64, 80, 100, 128].filter((k) => k <= FULL);
const BREAK_EVEN = (M * N) / (M + N + 1);
const pct = (x: number, digits = 1) => `${fmt(100 * x, digits)}%`;

const nearestStep = (k: number) => {
  let best = 0;
  STEPS.forEach((s, i) => {
    if (Math.abs(s - k) < Math.abs(STEPS[best] - k)) best = i;
  });
  return best;
};

/** Paint an m × n grid of colours into the box (x, y, w, h), one cell per entry, without smoothing. */
function paint(ctx: CanvasRenderingContext2D, m: number, n: number, colourAt: (i: number, j: number) => [number, number, number], x: number, y: number, w: number, h: number) {
  const off = document.createElement('canvas');
  off.width = n;
  off.height = m;
  const octx = off.getContext('2d');
  if (!octx) return;
  const img = octx.createImageData(n, m);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const [r, g, b] = colourAt(i, j);
      const p = 4 * (i * n + j);
      img.data[p] = r;
      img.data[p + 1] = g;
      img.data[p + 2] = b;
      img.data[p + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, x, y, w, h);
  ctx.restore();
}

const grey = (v: number): [number, number, number] => {
  const c = Math.round(255 * Math.min(1, Math.max(0, v)));
  return [c, c, c];
};

// INK.positive (sky #38bdf8) and INK.negative (rose #fb7185), fading to the background at 0.
const SKY: [number, number, number] = [56, 189, 248];
const ROSE: [number, number, number] = [251, 113, 133];
const BG: [number, number, number] = [10, 10, 26];
const signed = (v: number, scale: number): [number, number, number] => {
  const t = scale > 0 ? Math.min(1, Math.abs(v) / scale) : 0;
  const c = v >= 0 ? SKY : ROSE;
  return [0, 1, 2].map((q) => Math.round(BG[q] + (c[q] - BG[q]) * t)) as [number, number, number];
};

function squareBox(width: number, height: number, top = 26, bottom = 8, side = 8) {
  const size = Math.max(10, Math.min(width - 2 * side, height - top - bottom));
  return { x: (width - size) / 2, y: top + (height - top - bottom - size) / 2, size };
}

function OriginalPicture({ photo }: { photo: Matrix }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const box = squareBox(width, height);
      paint(ctx, M, N, (i, j) => grey(photo[i][j]), box.x, box.y, box.size, box.size);
      label(ctx, `Original: ${M} × ${N} = ${M * N} numbers`, width / 2, 14, INK.text, 'center');
    },
    [photo],
  );
  return <canvas ref={ref} className="h-[300px] w-full bg-[#0a0a1a]" aria-label="The original photograph of Earth, 128 by 128 grey pixels" />;
}

function ApproxPicture({ approx, k, working }: { approx: Matrix | null; k: number; working: boolean }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const box = squareBox(width, height);
      if (!approx) {
        label(ctx, working ? 'Working out the SVD…' : '—', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      paint(ctx, M, N, (i, j) => grey(approx[i][j]), box.x, box.y, box.size, box.size);
      label(ctx, `Rank ${k}: the first ${k} layer${k === 1 ? '' : 's'} added up`, width / 2, 14, INK.text, 'center');
    },
    [approx, k, working],
  );
  return <canvas ref={ref} className="h-[300px] w-full bg-[#0a0a1a]" aria-label={`The best rank ${k} approximation of the photograph`} />;
}

function LayerPicture({ d, k }: { d: SVD | null; k: number }) {
  const layer = useMemo(() => (d ? rankOneLayer(d, k) : null), [d, k]);
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!d || !layer) {
        label(ctx, 'Working out the SVD…', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const strip = 10;
      const gap = 4;
      const box = squareBox(width - 2 * (strip + gap), height - (strip + gap), 26 + strip + gap);
      const x0 = box.x + strip + gap;
      const y0 = box.y;
      let scale = 0;
      for (const row of layer) for (const v of row) scale = Math.max(scale, Math.abs(v));
      paint(ctx, M, N, (i, j) => signed(layer[i][j], scale), x0, y0, box.size, box.size);
      // uₖ down the left edge, vₖ along the top: the layer is their outer product times σₖ
      const u = d.U.map((r) => r[k - 1]);
      const v = d.V.map((r) => r[k - 1]);
      const us = Math.max(...u.map(Math.abs));
      const vs = Math.max(...v.map(Math.abs));
      paint(ctx, M, 1, (i) => signed(u[i], us), x0 - gap - strip, y0, strip, box.size);
      paint(ctx, 1, N, (_i, j) => signed(v[j], vs), x0, y0 - gap - strip, box.size, strip);
      label(ctx, `Layer ${k} alone: σ_{${k}}u_{${k}}v_{${k}}ᵀ, σ_{${k}} = ${fmt(d.S[k - 1], 3)}`, width / 2, 14, INK.text, 'center');
    },
    [d, layer, k],
  );
  return <canvas ref={ref} className="h-[300px] w-full bg-[#0a0a1a]" aria-label={`Layer ${k} of the photograph by itself, with the vectors u and v along its edges`} />;
}

function SpectrumChart({ S, k, onPick }: { S: number[] | null; k: number; onPick: (k: number) => void }) {
  const curve = useMemo(() => (S ? errorCurve(S) : null), [S]);
  const layout = (width: number, height: number) => {
    const half = Math.floor(height / 2);
    const margin = { left: 52, right: 16, top: 22, bottom: 28 };
    return {
      top: makePlot(width, half, [0.5, FULL + 0.5], [-5, 2], margin),
      bottom: makePlot(width, height - half, [0, FULL], [0, 1], margin),
      half,
    };
  };
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!S || !curve) {
        label(ctx, 'Working out the SVD…', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const { top, bottom, half } = layout(width, height);
      // singular values, log scale
      drawAxes(ctx, top, [1, 32, 64, 96, 128].filter((t) => t <= FULL), [-4, -2, 0, 2], {
        fmtY: (v) => (v === 0 ? '1' : `10^{${fmt(v, 0)}}`),
      });
      const barW = Math.max(1, top.width / FULL - 0.5);
      S.forEach((s, i) => {
        const y = Math.log10(Math.max(s, 1e-5));
        const px = top.x(i + 1);
        ctx.fillStyle = i < k ? INK.accent : 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(px - barW / 2, top.y(y), barW, top.y(-5) - top.y(y));
      });
      label(ctx, 'singular values σ_i (log scale): the kept ones in indigo', top.left, 12, INK.text, 'left');
      // error and storage against k
      ctx.save();
      ctx.translate(0, half);
      drawAxes(ctx, bottom, [0, 32, 64, 96, 128].filter((t) => t <= FULL), [0, 0.5, 1], { fmtY: (v) => `${v * 100}%` });
      drawCurve(ctx, bottom, curve.map((e, i) => [i, e]), INK.error, 2);
      drawCurve(ctx, bottom, curve.map((_, i) => [i, compression(S, i, M, N).storageRatio]), INK.accent, 1.5, [5, 4]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(bottom.x(k), bottom.top);
      ctx.lineTo(bottom.x(k), bottom.top + bottom.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = INK.error;
      ctx.beginPath();
      ctx.arc(bottom.x(k), bottom.y(curve[k]), 4, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, 'relative error (red) and storage (dashed), against k', bottom.left, 12, INK.text, 'left');
      label(ctx, `k = ${k}`, Math.min(bottom.x(k) + 6, width - 60), bottom.top + 12, INK.text, 'left', MONO);
      ctx.restore();
    },
    [S, curve, k],
  );
  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!S) return;
    const [x] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const { bottom } = layout(width, e.currentTarget.clientHeight);
    const raw = Math.round(bottom.xInv(x));
    onPick(Math.min(FULL, Math.max(1, raw)));
  };
  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      onPointerMove={(e) => {
        if (e.buttons === 1) pick(e);
      }}
      className="h-[320px] w-full cursor-pointer touch-pan-y touch-pinch-zoom bg-[#0a0a1a]"
      aria-label="The singular values of the photograph on a log scale, and the relative error and storage cost against the rank k; click to choose k"
    />
  );
}

export function CompressPhoto() {
  const photo = useMemo(() => bytesToMatrix(photoBytes(), N, M), []);
  const [d, setD] = useState<SVD | null>(null);
  const [k, setK] = useState(10);
  const [layers, setLayers] = useState(false);

  // The SVD takes a few tens of milliseconds on a laptop and longer on a phone: do it after the
  // first paint, showing "working" meanwhile, so server and client render the same first frame.
  useEffect(() => {
    const id = window.setTimeout(() => setD(svd(photo)), 30);
    return () => window.clearTimeout(id);
  }, [photo]);

  const approx = useMemo(() => (d ? lowRank(d, k) : null), [d, k]);
  const stats = d ? compression(d.S, k, M, N) : null;
  const measured = useMemo(() => (approx ? frobenius(matSub(photo, approx) as Matrix) / frobenius(photo) : null), [approx, photo]);

  const stepIndex = nearestStep(k);
  const setFromSlider = (i: number) => setK(STEPS[Math.round(i)]);
  const nudge = (delta: number) => setK((cur) => Math.min(FULL, Math.max(1, cur + delta)));

  const note = !stats
    ? null
    : k >= FULL
      ? `All ${FULL} layers: the picture is exact (error 0), but storing U, Σ and V takes ${pct(stats.storageRatio, 0)} of the original. Truncating only saves space while k < mn/(m + n + 1) ≈ ${fmt(BREAK_EVEN, 1)}.`
      : layers
        ? k <= 4
          ? 'The first layers are broad, blurry stripes: each is one column pattern uₖ times one row pattern vₖ, so a single layer can only be a plaid of horizontal and vertical bands.'
          : k >= 40
            ? 'A late layer is faint, fine-grained detail: σₖ is small, and dropping it costs very little error.'
            : null
        : k > BREAK_EVEN
          ? `Past k ≈ ${fmt(BREAK_EVEN, 1)} the three factors take more numbers than the picture itself; the error is tiny but there is no saving any more.`
          : null;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-slate-800 sm:grid-cols-2">
        <OriginalPicture photo={photo} />
        {layers ? <LayerPicture d={d} k={k} /> : <ApproxPicture approx={approx} k={k} working={!d} />}
      </div>
      <SpectrumChart S={d ? d.S : null} k={k} onPick={setK} />
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[220px] flex-1"
            label={layers ? 'Which layer k' : 'Rank k (layers kept)'}
            value={stepIndex}
            displayValue={`k = ${k}`}
            min={0}
            max={STEPS.length - 1}
            step={1}
            onValueChange={setFromSlider}
          />
          <ActionButton size="sm" onClick={() => nudge(-1)} disabled={k <= 1}>
            k − 1
          </ActionButton>
          <ActionButton size="sm" onClick={() => nudge(1)} disabled={k >= FULL}>
            k + 1
          </ActionButton>
          <ToggleButton pressed={layers} onPressedChange={setLayers}>
            Show layer k by itself
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label={`storage: k(m + n + 1) = ${stats ? stats.stored : '—'} numbers`} value={stats ? pct(stats.storageRatio) : '—'} alarming={!!stats && stats.storageRatio > 1} />
          <DemoStat label="relative error √(σ²ₖ₊₁ + …) / ‖A‖" value={stats ? pct(stats.relativeError, 2) : '—'} />
          <DemoStat label="error measured from the pixels" value={measured === null ? '—' : pct(measured, 2)} />
          <DemoStat label="share of σ₁² + σ₂² + … kept" value={stats ? pct(stats.energy, 2) : '—'} />
        </div>
        {note && <DemoCallout>{note}</DemoCallout>}
        <Legend>
          <Key colour={INK.accent}>kept singular values</Key>
          <Key colour={INK.error}>relative error of the best rank-k picture</Key>
          <Key colour={INK.accent} dashed>
            storage, as a share of the original
          </Key>
          {layers && <Key colour={INK.positive}>positive entries</Key>}
          {layers && <Key colour={INK.negative}>negative entries</Key>}
        </Legend>
        <DemoNote>
          Drag the slider, use k ± 1, or click the chart to choose k. The two error readouts are computed independently (one from the singular values, one by
          comparing pixels) and agree, as the Eckart–Young theorem says. Grey levels outside black to white are clipped for display; in the layer view, u and v are
          drawn along the edges. See also the{' '}
          <Link href="/machine-learning/pca" className="text-primary underline underline-offset-2">
            Machine Learning module’s PCA lesson
          </Link>
          , which compresses a small synthetic picture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

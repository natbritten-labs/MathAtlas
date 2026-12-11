'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Point } from '@/lib/kakeya/geometry';
import { type PacketMode, CAP_COUNT, ExtensionJob, capAngles, capSpecs, cellCentre, gridNorm } from '@/lib/kakeya/fourier';
import { INK, label, makeView, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed } from '../shared/format';
import { drawHeatGrid } from '../MaximalFunction/heatImage';

/**
 * The Fourier extension of a function on the unit circle, Ef(x) = ∫ f(ξ) e^(2πi x·ξ) dσ(ξ), summed
 * directly on a grid. Each cap of the circle produces a wave packet along a tube normal to the cap.
 * Aim them all through one point and they interfere constructively there.
 */

const N = 160;
const S = 48;
const SPREAD = 14;
const ALL = Array.from({ length: CAP_COUNT }, (_, i) => i);

const MODES: { value: PacketMode; label: string }[] = [
  { value: 'one', label: 'One cap' },
  { value: 'focused', label: 'Focused (a bush)' },
  { value: 'random-phases', label: 'Through one point, random phases' },
  { value: 'random-offsets', label: 'Scattered tubes' },
];

interface Norms {
  l2: number;
  l4: number;
  l6: number;
  max: number;
}

const normsOf = (j: ExtensionJob): Norms => ({
  l2: gridNorm(j.re, j.im, S, N, 2),
  l4: gridNorm(j.re, j.im, S, N, 4),
  l6: gridNorm(j.re, j.im, S, N, 6),
  max: gridNorm(j.re, j.im, S, N, Infinity),
});

/** Snap a world point to the nearest grid-cell centre, so a focus lands exactly on a sample. */
function snap([x, y]: Point): Point {
  const h = S / N;
  const i = Math.max(0, Math.min(N - 1, Math.floor((x + S / 2) / h)));
  const j = Math.max(0, Math.min(N - 1, Math.floor((y + S / 2) / h)));
  return cellCentre(i, j, N, S);
}

export function WavePackets() {
  const [mode, setMode] = useState<PacketMode>('focused');
  const [chosen, setChosen] = useState<number[]>(ALL);
  const [single, setSingle] = useState(4);
  const [focus, setFocus] = useState<Point>(() => snap([6, 4]));
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);
  const caps = useMemo(() => (mode === 'one' ? [single] : chosen), [mode, single, chosen]);
  const specs = useMemo(() => capSpecs(mode, caps, focus, SPREAD, seed), [mode, caps, focus, seed]);
  const job = useRef<ExtensionJob | null>(null);
  const specKey = useRef<unknown>(null);
  if (specKey.current !== specs) {
    specKey.current = specs;
    job.current = new ExtensionJob(specs, N, S);
  }
  const j = job.current as ExtensionJob;

  useChunkedLoop(
    (ms) => {
      const jb = job.current;
      if (!jb) return false;
      jb.step(ms);
      if (jb.done) {
        setTick((t) => (t + 1) % 1_000_000);
        return false;
      }
      return true;
    },
    !j.done,
    { budgetMs: 12 }
  );

  const statsCache = useRef<{ job: ExtensionJob; stats: Norms } | null>(null);
  if (j.done && statsCache.current?.job !== j) statsCache.current = { job: j, stats: normsOf(j) };
  const stats = j.done && statsCache.current?.job === j ? statsCache.current.stats : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const view = makeView(width, height, [-S / 2, S / 2], [-S / 2, S / 2], 6);
      if (j.done && stats) {
        const values = new Float64Array(N * N);
        for (let r = 0; r < N; r++) {
          const row = N - 1 - r;
          for (let c = 0; c < N; c++) values[r * N + c] = Math.hypot(j.re[row * N + c], j.im[row * N + c]);
        }
        drawHeatGrid(ctx, { w: N, h: N, values }, { x: view.x(-S / 2), y: view.y(S / 2), w: view.x(S / 2) - view.x(-S / 2), h: view.y(-S / 2) - view.y(S / 2) }, stats.max, (v) =>
          Math.sqrt(v / stats.max)
        );
      } else label(ctx, `Summing ${Math.round(100 * j.progress)}%…`, 12, 20, INK.dim);
      if (mode === 'focused' || mode === 'one') {
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(view.x(focus[0]), view.y(focus[1]), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [j, j.done, stats, focus, mode]
  );

  const refRing = useCanvas(
    (ctx, width, height) => {
      const r = Math.min(width, height) / 2 - 18;
      const cx = width / 2;
      const cy = height / 2;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.stroke();
      const angles = capAngles();
      const dth = (2 * Math.PI) / CAP_COUNT;
      angles.forEach((a, i) => {
        const on = caps.includes(i);
        ctx.strokeStyle = on ? INK.needle : 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = on ? 6 : 3;
        ctx.beginPath();
        // Canvas y points down, so negate the angles.
        ctx.arc(cx, cy, r, -(a + dth / 2) + 0.03, -(a - dth / 2) - 0.03);
        ctx.stroke();
      });
      label(ctx, 'caps of the circle', cx, height - 8, INK.dim, 'center');
    },
    [caps]
  );

  const onRing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const a = Math.atan2(-(py - el.clientHeight / 2), px - el.clientWidth / 2);
    const i = ((Math.round(a / ((2 * Math.PI) / CAP_COUNT)) % CAP_COUNT) + CAP_COUNT) % CAP_COUNT;
    if (mode === 'one') setSingle(i);
    else setChosen((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i].sort((x, y) => x - y)));
  };

  const onField = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const el = e.currentTarget;
    const view = makeView(el.clientWidth, el.clientHeight, [-S / 2, S / 2], [-S / 2, S / 2], 6);
    const [x, y] = view.inv(px, py);
    if (Math.abs(x) <= S / 2 && Math.abs(y) <= S / 2) setFocus(snap([x, y]));
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
          <canvas
            ref={ref}
            onClick={onField}
            className="h-[340px] w-full cursor-crosshair rounded"
            role="img"
            aria-label="Heat map of the modulus of the Fourier extension Ef over a square of side 48 wavelengths. Click to move the focus."
          />
          <div className="space-y-3">
            <canvas
              ref={refRing}
              onClick={onRing}
              className="h-[180px] w-full cursor-pointer rounded"
              role="img"
              aria-label="The unit circle split into 32 caps; chosen caps are fuchsia. Click a cap to toggle it."
            />
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={fixed(j.fL2, 3)} label="‖f‖₂ on the circle" tone="fuchsia" />
              <DemoStat value={stats ? fixed(stats.max, 3) : '…'} label={`max |Ef| (‖f‖₁ = ${fixed(j.fL1, 3)})`} tone="amber" />
              <DemoStat value={stats ? fixed(stats.l2, 2) : '…'} label="‖Ef‖₂ on the square" />
              <DemoStat value={stats ? fixed(stats.l6, 3) : '…'} label="‖Ef‖₆ on the square" tone="violet" />
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="How the wave packets are aimed" />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setChosen(ALL)} disabled={mode === 'one'}>
            All caps
          </ActionButton>
          <ActionButton onClick={() => setChosen(ALL.filter((i) => i % 4 === 0))} disabled={mode === 'one'}>
            Every fourth cap
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={mode === 'one' || mode === 'focused'}>
            New random phases
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.needle}>chosen caps</Key>
          <Key colour="rgb(254, 249, 195)">large |Ef|</Key>
          <Key colour={INK.text}>the focus (click the square to move it)</Key>
        </Legend>
        <PacketCallout mode={mode} caps={caps.length} stats={stats} fL1={j.fL1} />
        <DemoNote>
          f is a smooth bump on each chosen cap (32 caps of width 2π/32), multiplied by e<sup>−2πi b·ξ</sup> to aim its packet through the point b, and Ef is
          summed directly over 10 frequencies per cap on a 160 × 160 grid with spacing 0.3 (the circle has radius 1, so the wavelength is 1). Norms are integrals
          over the square; the heat scale is √|Ef| relative to its maximum, so that faint packets stay visible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function PacketCallout({
  mode,
  caps,
  stats,
  fL1,
}: {
  mode: PacketMode;
  caps: number;
  stats: Norms | null;
  fL1: number;
}) {
  if (!stats) return <DemoCallout>Summing the waves…</DemoCallout>;
  if (caps === 0) return <DemoCallout>No caps chosen: f = 0 and so Ef = 0. Click the ring to add caps.</DemoCallout>;
  if (mode === 'one') {
    return (
      <DemoCallout>
        One cap gives one wave packet: a tube about 1/Δ wide (Δ the cap&rsquo;s angular width) running in the direction normal to the circle at the cap, with
        stripes of wavelength 1 across it. Click another cap to turn the tube. This is why the restriction problem is a Kakeya problem in disguise.
      </DemoCallout>
    );
  }
  if (mode === 'focused') {
    return (
      <DemoCallout tone="amber">
        Every packet passes through the focus with the same phase, so they add up there: max |Ef| = {fixed(stats.max, 3)} against the most it could be, ‖f‖₁ ={' '}
        {fixed(fL1, 3)}. A bush of tubes plus constructive interference concentrates Ef, which shows in the high norm ‖Ef‖₆ = {fixed(stats.l6, 3)}. Compare with
        random phases.
      </DemoCallout>
    );
  }
  if (mode === 'random-phases') {
    return (
      <DemoCallout>
        The same bush of tubes through one point, but with random phases: the packets no longer agree at the centre, the peak falls to {fixed(stats.max, 3)}, and
        ‖Ef‖₆ to {fixed(stats.l6, 3)}, while ‖Ef‖₂ hardly changes. The restriction problem has to control both the geometry of the tubes and how their phases
        interfere.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="violet">
      Packets shifted across their own directions spread out like the tubes of a Kakeya configuration; where several cross, they interfere. With {caps} caps the
      peak is {fixed(stats.max, 3)} and ‖Ef‖₆ = {fixed(stats.l6, 3)}. How much such tubes can overlap is exactly what the Kakeya maximal conjecture bounds.
    </DemoCallout>
  );
}

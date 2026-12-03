'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type SourceShape,
  meanDistortion,
  quantizerRate,
  runLloyd,
  sampleSource,
} from '@/lib/information-theory/rate_distortion';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 540;
const CANVAS_H = 420;

const SHAPES: { key: SourceShape; label: string }[] = [
  { key: 'gaussian', label: 'Gaussian blob' },
  { key: 'ring', label: 'Ring' },
  { key: 'blobs', label: 'Four blobs' },
];

// World coordinates run roughly from -0.6 to +0.6 in both x and y.
const WORLD_MIN = -0.6;
const WORLD_MAX = 0.6;

function worldToScreenX(x: number) {
  return ((x - WORLD_MIN) / (WORLD_MAX - WORLD_MIN)) * CANVAS_W;
}
function worldToScreenY(y: number) {
  return CANVAS_H - ((y - WORLD_MIN) / (WORLD_MAX - WORLD_MIN)) * CANVAS_H;
}

// A small fixed palette of 16 distinct hues; we wrap if k > 16.
const PALETTE: [number, number, number][] = [
  [251, 191, 36],
  [99, 102, 241],
  [16, 185, 129],
  [244, 114, 182],
  [56, 189, 248],
  [248, 113, 113],
  [167, 139, 250],
  [132, 204, 22],
  [251, 146, 60],
  [45, 212, 191],
  [217, 70, 239],
  [250, 204, 21],
  [96, 165, 250],
  [248, 180, 217],
  [156, 163, 175],
  [110, 231, 183],
];

export function VectorQuantizationDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState<SourceShape>('gaussian');
  const [k, setK] = useState(8);
  const [seed, setSeed] = useState(1);
  const [showVoronoi, setShowVoronoi] = useState(true);

  // Source samples (regenerate when shape or seed changes).
  const samples = useMemo(() => sampleSource(shape, 800, seed), [shape, seed]);

  // Run Lloyd to quantize.
  const { centers, assignments, distortion, rate } = useMemo(() => {
    const { centers, assignments } = runLloyd(samples, k, 14, seed);
    const distortion = meanDistortion(samples, centers, assignments);
    const rate = quantizerRate(centers.length);
    return { centers, assignments, distortion, rate };
  }, [samples, k, seed]);

  // Render the Voronoi diagram by direct nearest-center per-pixel lookup.
  // We downsample to a 90×70 grid and upscale with image-rendering: pixelated
  // analogue (drawing rectangles) — fast enough and looks deliberately blocky.
  const VORONOI_W = 90;
  const VORONOI_H = 70;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (showVoronoi && centers.length > 0) {
      const cellW = CANVAS_W / VORONOI_W;
      const cellH = CANVAS_H / VORONOI_H;
      for (let py = 0; py < VORONOI_H; py++) {
        for (let px = 0; px < VORONOI_W; px++) {
          const wx = WORLD_MIN + ((px + 0.5) / VORONOI_W) * (WORLD_MAX - WORLD_MIN);
          const wy = WORLD_MIN + ((py + 0.5) / VORONOI_H) * (WORLD_MAX - WORLD_MIN);
          let bestJ = 0;
          let bestD = Infinity;
          for (let j = 0; j < centers.length; j++) {
            const dx = centers[j][0] - wx;
            const dy = centers[j][1] - wy;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              bestD = d;
              bestJ = j;
            }
          }
          const c = PALETTE[bestJ % PALETTE.length];
          ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.12)`;
          ctx.fillRect(
            px * cellW,
            (VORONOI_H - 1 - py) * cellH,
            cellW + 0.5,
            cellH + 0.5
          );
        }
      }
    }

    // Samples — colour by their nearest-center index
    for (let i = 0; i < samples.length; i++) {
      const j = assignments[i];
      const c = PALETTE[j % PALETTE.length];
      const sx = worldToScreenX(samples[i][0]);
      const sy = worldToScreenY(samples[i][1]);
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.85)`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centers
    for (let j = 0; j < centers.length; j++) {
      const c = PALETTE[j % PALETTE.length];
      const sx = worldToScreenX(centers[j][0]);
      const sy = worldToScreenY(centers[j][1]);
      // White outer ring
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.stroke();
      // Filled centre
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Frame
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, CANVAS_W - 1, CANVAS_H - 1);

    // Readout
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(10, 10, 230, 64);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`k = ${centers.length} centres`, 20, 28);
    ctx.fillText(
      `rate  = log₂ k ≈ ${rate.toFixed(3)} bits / sample`,
      20,
      46
    );
    ctx.fillText(`distortion = ${distortion.toFixed(5)}`, 20, 64);
  }, [centers, assignments, samples, distortion, rate, showVoronoi]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Track the rate-distortion frontier traced by sweeping k. We compute it
  // lazily for the current source so the user sees the full curve and where
  // their current k sits on it.
  const frontier = useMemo(() => {
    const ks = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
    return ks.map((kk) => {
      const { centers, assignments } = runLloyd(samples, kk, 12, seed);
      return {
        k: kk,
        rate: quantizerRate(kk),
        distortion: meanDistortion(samples, centers, assignments),
      };
    });
  }, [samples, seed]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-1">source:</span>
        {SHAPES.map((s) => (
          <ToggleButton
            pressed={shape === s.key}
            onPressedChange={() => setShape(s.key)}
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setSeed((s) => s + 1)} className="ml-auto">
          Resample
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono">k centers</span>
          <RangeInput
            min={1}
            max={32}
            step={1}
            value={k}
            onChange={(e) => setK(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-10 text-right">{k}</span>
        </label>
        <label className="flex items-center gap-1 text-xs text-gray-400">
          <input
            type="checkbox"
            checked={showVoronoi}
            onChange={(e) => setShowVoronoi(e.target.checked)}
            className="accent-primary"
          />
          show Voronoi
        </label>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">rate</div>
          <div className="font-mono text-amber-300 text-base">
            {rate.toFixed(3)} bits
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">distortion (MSE)</div>
          <div className="font-mono text-gray-200 text-base">
            {distortion.toFixed(5)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">codebook size</div>
          <div className="font-mono text-gray-200 text-base">{centers.length}</div>
        </div>
      </div>

      <FrontierMiniPlot
        frontier={frontier}
        currentRate={rate}
        currentDistortion={distortion}
      />

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Lloyd&apos;s algorithm — better known as k-means — finds a set of k
        centres so the average squared distance from each sample to its nearest
        centre is locally minimised. The rate is log₂ k bits per sample because
        you only have to send the index of the chosen centre. As k grows, rate
        rises and distortion falls — this is rate-distortion in discrete form.
        Sweep the slider and watch your operating point trace the empirical R(D)
        curve below.
      </p>
    </div>
  );
}

// -- Small inline plot of the (rate, distortion) frontier swept over k ------

function FrontierMiniPlot({
  frontier,
  currentRate,
  currentDistortion,
}: {
  frontier: { k: number; rate: number; distortion: number }[];
  currentRate: number;
  currentDistortion: number;
}) {
  const W = 540;
  const H = 130;
  const PAD_L = 50;
  const PAD_R = 14;
  const PAD_T = 14;
  const PAD_B = 30;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const rates = frontier.map((p) => p.rate);
    const dists = frontier.map((p) => p.distortion);
    const rMax = Math.max(...rates, currentRate, 0.5);
    const dMax = Math.max(...dists, currentDistortion, 0.001);

    const x = (r: number) => PAD_L + (r / rMax) * plotW;
    const y = (d: number) => PAD_T + (1 - d / dMax) * plotH;

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Curve
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < frontier.length; i++) {
      const sx = x(frontier[i].rate);
      const sy = y(frontier[i].distortion);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Sample dots
    for (const p of frontier) {
      ctx.fillStyle = 'rgba(251,191,36,0.85)';
      ctx.beginPath();
      ctx.arc(x(p.rate), y(p.distortion), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Current operating point
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x(currentRate), y(currentDistortion), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x(currentRate), y(currentDistortion), 9, 0, Math.PI * 2);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('rate (bits / sample)', PAD_L + plotW / 2 - 50, H - 8);
    ctx.save();
    ctx.translate(12, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('distortion', -28, 0);
    ctx.restore();
    ctx.fillText('0', PAD_L - 12, PAD_T + plotH + 14);
    ctx.fillText(rMax.toFixed(2), PAD_L + plotW - 24, PAD_T + plotH + 14);
    ctx.fillText(dMax.toFixed(3), 14, PAD_T + 8);
  }, [frontier, currentRate, currentDistortion, plotW, plotH]);

  return (
    <div className="mt-3">
      <div className="text-[10px] text-gray-500 uppercase mb-1">
        empirical R(D) frontier — swept over k
      </div>
      <canvas ref={ref} width={W} height={H} className="w-full rounded-md" />
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  concentricCircles,
  describeKernel,
  predictRaw,
  trainKernelRidge,
  twoMoons,
  type KernelKind,
  type KernelSpec,
  type LabeledPoint,
  type Vec2D,
} from '@/lib/machine-learning/kernels';
import {
  worldToScreen,
  type Viewport,
} from '@/lib/machine-learning/render';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;

type DatasetKey = 'circles' | 'moons';

const DATASETS: { key: DatasetKey; label: string }[] = [
  { key: 'circles', label: 'Concentric circles' },
  { key: 'moons', label: 'Two moons' },
];

const KERNEL_OPTIONS: { key: KernelKind; label: string }[] = [
  { key: 'linear', label: 'Linear' },
  { key: 'poly', label: 'Polynomial' },
  { key: 'rbf', label: 'RBF (Gaussian)' },
];

function buildDataset(key: DatasetKey): LabeledPoint[] {
  return key === 'circles' ? concentricCircles(20) : twoMoons(25);
}

export function KernelDecisionBoundary({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [datasetKey, setDatasetKey] = useState<DatasetKey>('circles');
  const [kernelKind, setKernelKind] = useState<KernelKind>('rbf');
  const [degree, setDegree] = useState<number>(2);
  const [gamma, setGamma] = useState<number>(2);
  const [lambda, setLambda] = useState<number>(0.05);

  const data = useMemo(() => buildDataset(datasetKey), [datasetKey]);

  // Bounds chosen so both datasets sit comfortably inside.
  const view = useMemo<Viewport>(
    () => ({ width: CANVAS_W, height: CANVAS_H, bounds: [-2.4, 2.6, -1.8, 2.0] }),
    []
  );

  const spec: KernelSpec = useMemo(
    () => ({ kind: kernelKind, degree, gamma }),
    [kernelKind, degree, gamma]
  );

  const model = useMemo(() => {
    const X = data.map((p) => p.x);
    const y = data.map((p) => p.y);
    return trainKernelRidge(X, y, spec, lambda);
  }, [data, spec, lambda]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background gradient: signed decision-function value, blue (−) to rose (+),
    // white near the boundary. We sample on a coarse grid for speed.
    const step = 4;
    const img = ctx.createImageData(CANVAS_W, CANVAS_H);
    const data8 = img.data;

    for (let py = 0; py < CANVAS_H; py += step) {
      for (let px = 0; px < CANVAS_W; px += step) {
        const wx = view.bounds[0] + (px / CANVAS_W) * (view.bounds[1] - view.bounds[0]);
        const wy = view.bounds[3] - (py / CANVAS_H) * (view.bounds[3] - view.bounds[2]);
        const f = model ? predictRaw(model, [wx, wy] as Vec2D) : 0;
        // Squash f for visualization
        const t = Math.tanh(f * 1.5);
        // t in [-1, 1]: −1 = teal (class B), +1 = rose (class A)
        const r = Math.floor(20 + 200 * Math.max(0, t));
        const g = Math.floor(40 + 80 * (1 - Math.abs(t)));
        const b = Math.floor(60 + 200 * Math.max(0, -t));
        for (let dy = 0; dy < step && py + dy < CANVAS_H; dy++) {
          for (let dx = 0; dx < step && px + dx < CANVAS_W; dx++) {
            const idx = ((py + dy) * CANVAS_W + (px + dx)) * 4;
            data8[idx] = r;
            data8[idx + 1] = g;
            data8[idx + 2] = b;
            data8[idx + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Boundary: trace cells where sign changes. Crude but adequate.
    if (model) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5;
      const grid = 6;
      ctx.beginPath();
      for (let py = 0; py < CANVAS_H - grid; py += grid) {
        for (let px = 0; px < CANVAS_W - grid; px += grid) {
          const corners = [
            [px, py],
            [px + grid, py],
            [px, py + grid],
            [px + grid, py + grid],
          ];
          const vals = corners.map(([sx, sy]) => {
            const wx = view.bounds[0] + (sx / CANVAS_W) * (view.bounds[1] - view.bounds[0]);
            const wy = view.bounds[3] - (sy / CANVAS_H) * (view.bounds[3] - view.bounds[2]);
            return predictRaw(model, [wx, wy] as Vec2D);
          });
          const cellMin = Math.min(...vals);
          const cellMax = Math.max(...vals);
          if (cellMin <= 0 && cellMax >= 0) {
            ctx.moveTo(px, py + grid / 2);
            ctx.lineTo(px + grid, py + grid / 2);
          }
        }
      }
      ctx.stroke();
    }

    // Training points
    for (const pt of data) {
      const [sx, sy] = worldToScreen(view, pt.x[0], pt.x[1]);
      ctx.fillStyle = pt.y > 0 ? '#fb7185' : '#5eead4';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Status overlay
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(8, 8, 320, 30);
    ctx.fillStyle = '#fff';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(describeKernel(spec), 16, 27);
  }, [model, data, spec, view]);

  useEffect(() => {
    draw();
  }, [draw]);

  const accuracy = useMemo(() => {
    if (!model) return null;
    let correct = 0;
    for (const pt of data) {
      const f = predictRaw(model, pt.x);
      if ((f >= 0 ? 1 : -1) === pt.y) correct++;
    }
    return correct / data.length;
  }, [model, data]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-3 mb-3">
        <div className="flex gap-2">
          {DATASETS.map((d) => (
            <ToggleButton
              pressed={datasetKey === d.key}
              onPressedChange={() => setDatasetKey(d.key)}
              key={d.key}
            >
              {d.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex gap-2">
          {KERNEL_OPTIONS.map((k) => (
            <ToggleButton
              pressed={kernelKind === k.key}
              onPressedChange={() => setKernelKind(k.key)}
              key={k.key}
            >
              {k.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-300">
        {kernelKind === 'poly' && (
          <label className="flex items-center gap-2">
            <span className="font-mono w-16">degree</span>
            <RangeInput
              min={1}
              max={5}
              step={1}
              value={degree}
              onChange={(e) => setDegree(parseInt(e.target.value, 10))}
              className="flex-1"
            />
            <span className="font-mono w-8 text-right">{degree}</span>
          </label>
        )}
        {kernelKind === 'rbf' && (
          <label className="flex items-center gap-2">
            <span className="font-mono w-16">γ</span>
            <RangeInput
              min={0.1}
              max={10}
              step={0.1}
              value={gamma}
              onChange={(e) => setGamma(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-12 text-right">{gamma.toFixed(1)}</span>
          </label>
        )}
        <label className="flex items-center gap-2">
          <span className="font-mono w-16">λ (ridge)</span>
          <RangeInput
            min={-3}
            max={1}
            step={0.05}
            value={Math.log10(lambda)}
            onChange={(e) => setLambda(Math.pow(10, parseFloat(e.target.value)))}
            className="flex-1"
          />
          <span className="font-mono w-16 text-right">{lambda.toExponential(1)}</span>
        </label>
        <div className="flex items-center gap-2">
          <span className="font-mono w-16">accuracy</span>
          <span className="font-mono text-emerald-300">
            {accuracy === null ? '—' : `${(accuracy * 100).toFixed(0)}%`}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        We train a kernel-ridge classifier α = (K + λI)⁻¹ y on the displayed
        points. The coloured background is the continuous decision function f(x);
        the white curve is f(x) = 0. Switch from <strong>linear</strong> to{' '}
        <strong>polynomial</strong> or <strong>RBF</strong> and the boundary
        morphs from a straight line into circles, lobes, and contours — all
        without ever computing φ explicitly.
      </p>
    </div>
  );
}

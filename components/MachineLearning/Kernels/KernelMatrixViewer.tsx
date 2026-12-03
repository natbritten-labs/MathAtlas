'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  concentricCircles,
  describeKernel,
  gramMatrix,
  twoMoons,
  type KernelKind,
  type KernelSpec,
  type LabeledPoint,
  type Vec2D,
} from '@/lib/machine-learning/kernels';
import {
  screenToWorld,
  worldToScreen,
  type Viewport,
} from '@/lib/machine-learning/render';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const POINTS_W = 320;
const POINTS_H = 320;
const MATRIX_SIZE = 320;

type DatasetKey = 'circles' | 'moons' | 'custom';

const DATASETS: { key: DatasetKey; label: string }[] = [
  { key: 'circles', label: 'Circles' },
  { key: 'moons', label: 'Moons' },
  { key: 'custom', label: 'Custom (drag dots)' },
];

const KERNEL_OPTIONS: { key: KernelKind; label: string }[] = [
  { key: 'linear', label: 'Linear' },
  { key: 'poly', label: 'Polynomial' },
  { key: 'rbf', label: 'RBF' },
];

function presetData(key: DatasetKey): LabeledPoint[] {
  if (key === 'circles') return concentricCircles(8, 0.6, 1.4, 0.05, 3);
  if (key === 'moons') return twoMoons(10, 0.1, 5);
  // custom: a small grid the reader can rearrange
  const pts: LabeledPoint[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      pts.push({
        x: [-1.3 + j * 0.85, -1.3 + i * 0.85],
        y: i + j < 3 ? 1 : -1,
      });
    }
  }
  return pts;
}

/**
 * Map a similarity value in [0, 1] to a colour string. We pick a green-on-dark
 * ramp so high similarity glows and low similarity recedes.
 */
function similarityColor(t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const r = Math.floor(15 + 60 * c);
  const g = Math.floor(20 + 215 * c);
  const b = Math.floor(40 + 90 * (1 - c));
  return `rgb(${r}, ${g}, ${b})`;
}

export function KernelMatrixViewer({ className = '' }: { className?: string }) {
  const pointsCanvasRef = useRef<HTMLCanvasElement>(null);
  const matrixCanvasRef = useRef<HTMLCanvasElement>(null);

  const [datasetKey, setDatasetKey] = useState<DatasetKey>('circles');
  const [points, setPoints] = useState<LabeledPoint[]>(() => presetData('circles'));
  const [kernelKind, setKernelKind] = useState<KernelKind>('rbf');
  const [degree, setDegree] = useState(2);
  const [gamma, setGamma] = useState(2);
  const [hovered, setHovered] = useState<{ i: number; j: number } | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  // When the dataset preset changes, replace the points (preserve them when
  // the user edits the custom dataset, of course).
  useEffect(() => {
    setPoints(presetData(datasetKey));
  }, [datasetKey]);

  const view = useMemo<Viewport>(
    () => ({ width: POINTS_W, height: POINTS_H, bounds: [-2.0, 2.0, -1.6, 1.6] }),
    []
  );

  const spec: KernelSpec = useMemo(
    () => ({ kind: kernelKind, degree, gamma }),
    [kernelKind, degree, gamma]
  );

  const K = useMemo(
    () => gramMatrix(points.map((p) => p.x), spec),
    [points, spec]
  );

  // Normalise K to [0, 1] for colour mapping. RBF is already in (0, 1];
  // linear and polynomial can be negative or unbounded, so we max-normalise.
  const Knorm = useMemo(() => {
    const n = K.length;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = K[i][j];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    const span = Math.max(1e-9, hi - lo);
    return K.map((row) => row.map((v) => (v - lo) / span));
  }, [K]);

  /* ----- Points canvas ----- */
  const drawPoints = useCallback(() => {
    const canvas = pointsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, POINTS_W, POINTS_H);

    // Subtle grid
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let g = -2; g <= 2; g++) {
      const [sx] = worldToScreen(view, g, 0);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, POINTS_H);
    }
    for (let g = -1; g <= 1; g++) {
      const [, sy] = worldToScreen(view, 0, g);
      ctx.moveTo(0, sy);
      ctx.lineTo(POINTS_W, sy);
    }
    ctx.stroke();

    // Highlight the hovered pair: draw a line between i and j in the kernel cell
    if (hovered) {
      const a = points[hovered.i];
      const b = points[hovered.j];
      if (a && b) {
        const [ax, ay] = worldToScreen(view, a.x[0], a.x[1]);
        const [bx, by] = worldToScreen(view, b.x[0], b.x[1]);
        ctx.strokeStyle = 'rgba(250,204,21,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }

    // Points themselves
    points.forEach((pt, i) => {
      const [sx, sy] = worldToScreen(view, pt.x[0], pt.x[1]);
      ctx.fillStyle = pt.y > 0 ? '#fb7185' : '#5eead4';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Index label
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillText(String(i), sx + 7, sy - 7);
    });
  }, [points, view, hovered]);

  useEffect(() => {
    drawPoints();
  }, [drawPoints]);

  /* ----- Matrix canvas ----- */
  const drawMatrix = useCallback(() => {
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, MATRIX_SIZE, MATRIX_SIZE);
    const n = Knorm.length;
    if (n === 0) return;
    const cell = MATRIX_SIZE / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = similarityColor(Knorm[i][j]);
        ctx.fillRect(j * cell, i * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    if (hovered) {
      ctx.strokeStyle = 'rgba(250,204,21,0.95)';
      ctx.lineWidth = 2;
      ctx.strokeRect(hovered.j * cell, hovered.i * cell, cell, cell);
    }
  }, [Knorm, hovered]);

  useEffect(() => {
    drawMatrix();
  }, [drawMatrix]);

  /* ----- Interactions ----- */
  const onMatrixHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * MATRIX_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * MATRIX_SIZE;
    const n = Knorm.length;
    const cell = MATRIX_SIZE / n;
    const j = Math.floor(x / cell);
    const i = Math.floor(y / cell);
    if (i >= 0 && i < n && j >= 0 && j < n) setHovered({ i, j });
  };

  const onMatrixLeave = () => setHovered(null);

  const onPointsDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (datasetKey !== 'custom') return;
    const canvas = pointsCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * POINTS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * POINTS_H;
    // Find the nearest point within 14 px
    let best = -1;
    let bestDist = 14;
    points.forEach((pt, i) => {
      const [px, py] = worldToScreen(view, pt.x[0], pt.x[1]);
      const d = Math.hypot(sx - px, sy - py);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    if (best >= 0) setDraggingIdx(best);
  };

  const onPointsMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingIdx === null) return;
    const canvas = pointsCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * POINTS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * POINTS_H;
    const w: Vec2D = screenToWorld(view, sx, sy);
    setPoints((prev) =>
      prev.map((pt, i) => (i === draggingIdx ? { ...pt, x: w } : pt))
    );
  };

  const onPointsUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointsCanvasRef.current?.releasePointerCapture(e.pointerId);
    setDraggingIdx(null);
  };

  const hoveredValue =
    hovered && K[hovered.i] && K[hovered.i][hovered.j] !== undefined
      ? K[hovered.i][hovered.j]
      : null;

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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">Points</p>
          <canvas
            ref={pointsCanvasRef}
            width={POINTS_W}
            height={POINTS_H}
            className={`w-full rounded-md border border-gray-800 select-none ${
              datasetKey === 'custom' ? 'cursor-grab' : 'cursor-default'
            }`}
            onPointerDown={onPointsDown}
            onPointerMove={onPointsMove}
            onPointerUp={onPointsUp}
            onPointerCancel={onPointsUp}
          />
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide">
            Kernel matrix K (n = {points.length})
          </p>
          <canvas
            ref={matrixCanvasRef}
            width={MATRIX_SIZE}
            height={MATRIX_SIZE}
            className="w-full rounded-md border border-gray-800 select-none cursor-crosshair"
            onMouseMove={onMatrixHover}
            onMouseLeave={onMatrixLeave}
          />
        </div>
      </div>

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
        <div className="flex items-center gap-2 sm:col-span-2">
          <span className="font-mono text-gray-400">{describeKernel(spec)}</span>
        </div>
      </div>

      <div className="mt-3 bg-gray-800 rounded-md p-3 text-xs">
        {hovered ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-300 font-mono">
            <span>cell:</span>
            <span>K[{hovered.i}, {hovered.j}]</span>
            <span>value:</span>
            <span>{hoveredValue !== null ? hoveredValue.toFixed(4) : '—'}</span>
            <span>geometry:</span>
            <span>
              ⟨φ(x<sub>{hovered.i}</sub>), φ(x<sub>{hovered.j}</sub>)⟩
            </span>
          </div>
        ) : (
          <p className="text-gray-400">
            Hover any cell in the matrix — the corresponding pair of points lights
            up on the left.
          </p>
        )}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Every kernel is a similarity score on pairs of inputs. Switch kernels and
        the matrix repaints: linear is dominated by the rank-2 outer product
        xᵀy, polynomial sharpens it nonlinearly, and RBF is a band-diagonal
        glow that decays with distance. Same points, three different geometries
        — none of which require knowing φ.
      </p>
    </div>
  );
}

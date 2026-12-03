'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  complex,
  mobiusFromThreePoints,
  classifyIsometry,
  findFixedPoints,
  poincareDiskGeodesic,
} from '@/lib/hyperbolic-geometry';
import type {
  PoincareDiskPoint,
  Complex,
  Matrix2x2,
  IsometryClassification,
} from '@/lib/hyperbolic-geometry';
import {
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
  drawGeodesicOnCanvas,
} from '@/lib/hyperbolic-geometry/visualization';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 500;
const HEIGHT = 500;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_R = 210;

const SOURCE_COLORS = ['#ef4444', '#f59e0b', '#22c55e'];
const TARGET_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899'];

function formatComplex(z: Complex): string {
  const re = z.re.toFixed(4);
  const im = z.im >= 0 ? `+${z.im.toFixed(4)}i` : `${z.im.toFixed(4)}i`;
  return `${re}${im}`;
}

export function IsometryClassifier() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<PoincareDiskPoint[]>([]);
  const [result, setResult] = useState<{
    matrix: Matrix2x2;
    classification: IsometryClassification;
    fixedPts: Complex[];
  } | null>(null);
  const [isDark, setIsDark] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    const handler = () =>
      setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    mq.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(
        mq.matches || document.documentElement.classList.contains('dark'),
      );
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mq.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // Compute transformation when we have 6 points
  useEffect(() => {
    if (points.length < 6) {
      setResult(null);
      return;
    }

    const z1 = complex.fromPoint(points[0]);
    const w1 = complex.fromPoint(points[1]);
    const z2 = complex.fromPoint(points[2]);
    const w2 = complex.fromPoint(points[3]);
    const z3 = complex.fromPoint(points[4]);
    const w3 = complex.fromPoint(points[5]);

    const matrix = mobiusFromThreePoints(z1, z2, z3, w1, w2, w3);
    const classification = classifyIsometry(matrix);
    const fixedPts = findFixedPoints(matrix);

    setResult({ matrix, classification, fixedPts });
  }, [points]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#1f2937' : '#ffffff';
    const diskBg = isDark ? '#111827' : '#f9fafb';
    const borderColor = isDark ? '#4b5563' : '#d1d5db';
    const textColor = isDark ? '#e5e7eb' : '#1f2937';
    const subTextColor = isDark ? '#9ca3af' : '#6b7280';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk background
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = diskBg;
    ctx.fill();
    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_R, borderColor);

    // Origin
    ctx.beginPath();
    ctx.arc(CX, CY, 2, 0, 2 * Math.PI);
    ctx.fillStyle = subTextColor;
    ctx.fill();

    // Draw placed points
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const cp = diskToCanvas(p, CX, CY, DISK_R);
      const pairIndex = Math.floor(i / 2);
      const isSource = i % 2 === 0;
      const color = isSource ? SOURCE_COLORS[pairIndex] : TARGET_COLORS[pairIndex];

      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = bgColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 11px monospace';
      const label = isSource ? `S${pairIndex + 1}` : `T${pairIndex + 1}`;
      ctx.fillText(label, cp.x + 10, cp.y - 4);

      // Draw arrow from source to target
      if (!isSource && i >= 1) {
        const sp = diskToCanvas(points[i - 1], CX, CY, DISK_R);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = `${TARGET_COLORS[pairIndex]}80`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(cp.x, cp.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        const dx = cp.x - sp.x;
        const dy = cp.y - sp.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 10) {
          const nx = dx / len;
          const ny = dy / len;
          const ax = cp.x - nx * 10;
          const ay = cp.y - ny * 10;
          ctx.beginPath();
          ctx.moveTo(cp.x, cp.y);
          ctx.lineTo(ax - ny * 5, ay + nx * 5);
          ctx.lineTo(ax + ny * 5, ay - nx * 5);
          ctx.closePath();
          ctx.fillStyle = `${TARGET_COLORS[pairIndex]}80`;
          ctx.fill();
        }
      }
    }

    // Draw fixed points if available
    if (result) {
      for (const fp of result.fixedPts) {
        const fpPoint = complex.toPoint(fp);
        const fpNorm = Math.sqrt(fpPoint.x * fpPoint.x + fpPoint.y * fpPoint.y);
        if (fpNorm > 1.1) continue;
        const cp = diskToCanvas(fpPoint, CX, CY, DISK_R);

        // Diamond marker
        ctx.save();
        ctx.translate(cp.x, cp.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = isDark ? '#111827' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();

        ctx.fillStyle = '#fbbf24';
        ctx.font = '10px monospace';
        ctx.fillText('fixed', cp.x + 12, cp.y - 4);

        // For hyperbolic type, draw the axis geodesic through fixed points
        if (
          result.classification.type === 'hyperbolic' &&
          result.fixedPts.length >= 2
        ) {
          const fp1 = complex.toPoint(result.fixedPts[0]);
          const fp2 = complex.toPoint(result.fixedPts[1]);
          const norm1 = Math.sqrt(fp1.x * fp1.x + fp1.y * fp1.y);
          const norm2 = Math.sqrt(fp2.x * fp2.x + fp2.y * fp2.y);
          if (norm1 < 1.2 && norm2 < 1.2) {
            const geo = poincareDiskGeodesic(fp1, fp2);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            drawGeodesicOnCanvas(ctx, geo, CX, CY, DISK_R);
            ctx.setLineDash([]);
          }
        }
      }
    }

    // Instructions
    const nextIndex = points.length;
    if (nextIndex < 6) {
      const pairIndex = Math.floor(nextIndex / 2);
      const isSource = nextIndex % 2 === 0;
      const label = isSource
        ? `Click to place Source ${pairIndex + 1}`
        : `Click to place Target ${pairIndex + 1}`;
      ctx.fillStyle = textColor;
      ctx.font = '12px monospace';
      ctx.fillText(label, 14, HEIGHT - 14);
    }
  }, [points, result, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (points.length >= 6) return;
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const p = canvasToDisk(px, py, CX, CY, DISK_R);
      const r2 = p.x * p.x + p.y * p.y;
      if (r2 >= 0.95) return;
      setPoints((prev) => [...prev, p]);
    },
    [points.length],
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Canvas */}
        <div className="relative overflow-hidden rounded-lg border border-border shrink-0">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className="w-full max-w-[500px] cursor-crosshair"
            style={{ imageRendering: 'auto' }}
            onClick={handleClick}
          />
        </div>

        {/* Info panel */}
        <div className="flex-1 min-w-[280px] rounded-lg border border-border bg-card p-4 text-sm font-mono overflow-auto">
          <h3 className="text-base font-semibold text-foreground mb-3">
            Isometry Info
          </h3>

          {!result ? (
            <div className="text-muted-foreground">
              <p className="mb-2">
                Place 3 source&ndash;target pairs by clicking in the disk:
              </p>
              <ul className="space-y-1 text-xs">
                {[0, 1, 2].map((i) => (
                  <li key={i}>
                    <span style={{ color: SOURCE_COLORS[i] }}>S{i + 1}</span>
                    {' \u2192 '}
                    <span style={{ color: TARGET_COLORS[i] }}>T{i + 1}</span>
                    {points.length > i * 2 + 1
                      ? ' \u2714'
                      : points.length > i * 2
                        ? ' (need target)'
                        : ''}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                ({points.length}/6 points placed)
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {/* Matrix */}
              <div>
                <p className="text-muted-foreground mb-1">Matrix [a,b;c,d]:</p>
                <div className="grid grid-cols-2 gap-1">
                  <div className="text-module">
                    a: {formatComplex(result.matrix.a)}
                  </div>
                  <div className="text-module">
                    b: {formatComplex(result.matrix.b)}
                  </div>
                  <div className="text-module">
                    c: {formatComplex(result.matrix.c)}
                  </div>
                  <div className="text-module">
                    d: {formatComplex(result.matrix.d)}
                  </div>
                </div>
              </div>

              {/* Trace */}
              <div>
                <p className="text-muted-foreground mb-1">Trace:</p>
                <p className="text-violet-600 dark:text-violet-400">
                  tr = {formatComplex(result.classification.trace)}
                </p>
                <p className="text-violet-600 dark:text-violet-400">
                  |tr| = {complex.abs(result.classification.trace).toFixed(6)}
                </p>
              </div>

              {/* Classification */}
              <div>
                <p className="text-muted-foreground mb-1">Classification:</p>
                <p
                  className={`text-lg font-bold ${
                    result.classification.type === 'elliptic'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : result.classification.type === 'hyperbolic'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {result.classification.type.toUpperCase()}
                </p>
              </div>

              {/* Type-specific info */}
              {result.classification.type === 'elliptic' && (
                <div>
                  <p className="text-muted-foreground mb-1">Rotation angle:</p>
                  <p className="text-emerald-600 dark:text-emerald-400">
                    {((result.classification.parameter * 180) / Math.PI).toFixed(2)}&deg;
                    ({result.classification.parameter.toFixed(4)} rad)
                  </p>
                </div>
              )}
              {result.classification.type === 'hyperbolic' && (
                <div>
                  <p className="text-muted-foreground mb-1">
                    Translation distance:
                  </p>
                  <p className="text-red-600 dark:text-red-400">
                    d = {result.classification.parameter.toFixed(4)}
                  </p>
                  <p className="text-muted-foreground mt-1 mb-1">
                    Axis geodesic drawn through fixed points (dashed gold line)
                  </p>
                </div>
              )}

              {/* Fixed points */}
              <div>
                <p className="text-muted-foreground mb-1">
                  Fixed points ({result.fixedPts.length}):
                </p>
                {result.fixedPts.map((fp, i) => {
                  const norm = complex.abs(fp);
                  return (
                    <p key={i} className="text-amber-600 dark:text-amber-400">
                      z{i + 1} = {formatComplex(fp)}{' '}
                      <span className="text-gray-400">
                        (|z| = {norm.toFixed(4)})
                        {norm > 1.01 && ' [outside disk]'}
                      </span>
                    </p>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton
          onClick={() => {
            setPoints([]);
            setResult(null);
          }}
        >
          Clear Points
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          Click alternating source/target points: S1, T1, S2, T2, S3, T3
        </span>
      </div>
    </div>
  );
}

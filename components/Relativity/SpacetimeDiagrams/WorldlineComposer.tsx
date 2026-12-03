'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { spacetimeInterval, classifyInterval, properTime } from '@/lib/relativity/lorentz';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;
const PADDING = 50;

// Spacetime range: ct in [0, CT_MAX], x in [-X_RANGE, X_RANGE]
const CT_MAX = 10;
const X_RANGE = 5;

interface WorldlinePoint {
  x: number; // spacetime x
  ct: number; // spacetime ct
}

interface Segment {
  from: WorldlinePoint;
  to: WorldlinePoint;
  ds2: number;
  classification: 'timelike' | 'lightlike' | 'spacelike';
  tau: number; // proper time along this segment (0 if spacelike)
}

/**
 * Worldline Composer
 *
 * Click to place points on a Minkowski diagram and draw freehand worldlines.
 * Each segment between consecutive points is analyzed: timelike segments
 * (inside the light cone) are colored cyan, spacelike segments (outside)
 * are colored red. The total proper time along the path is computed.
 * Light cones at 45 degrees provide a visual reference.
 */
export function WorldlineComposer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<WorldlinePoint[]>([]);

  // Convert spacetime coords to pixel coords
  const spacetimeToPixel = useCallback((x: number, ct: number) => {
    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    const px = PADDING + ((x + X_RANGE) / (2 * X_RANGE)) * plotW;
    const py = PADDING + ((CT_MAX - ct) / CT_MAX) * plotH;
    return { px, py };
  }, []);

  // Convert pixel coords to spacetime coords
  const pixelToSpacetime = useCallback((px: number, py: number) => {
    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;
    const x = ((px - PADDING) / plotW) * (2 * X_RANGE) - X_RANGE;
    const ct = CT_MAX - ((py - PADDING) / plotH) * CT_MAX;
    return { x, ct };
  }, []);

  // Compute segments from points
  const computeSegments = useCallback((pts: WorldlinePoint[]): Segment[] => {
    const segs: Segment[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const from = pts[i];
      const to = pts[i + 1];
      const e1 = { t: from.ct, x: from.x, y: 0 };
      const e2 = { t: to.ct, x: to.x, y: 0 };
      const ds2 = spacetimeInterval(e1, e2);
      const classification = classifyInterval(ds2);
      const tau = classification === 'timelike' ? properTime(e1, e2) : 0;
      segs.push({ from, to, ds2, classification, tau });
    }
    return segs;
  }, []);

  const drawDiagram = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const plotW = WIDTH - 2 * PADDING;
    const plotH = HEIGHT - 2 * PADDING;

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grid
    ctx.strokeStyle = 'rgba(75, 85, 99, 0.25)';
    ctx.lineWidth = 0.5;
    for (let xv = -X_RANGE; xv <= X_RANGE; xv++) {
      const { px } = spacetimeToPixel(xv, 0);
      ctx.beginPath();
      ctx.moveTo(px, PADDING);
      ctx.lineTo(px, PADDING + plotH);
      ctx.stroke();
    }
    for (let tv = 0; tv <= CT_MAX; tv++) {
      const { py } = spacetimeToPixel(0, tv);
      ctx.beginPath();
      ctx.moveTo(PADDING, py);
      ctx.lineTo(PADDING + plotW, py);
      ctx.stroke();
    }

    // Light cone reference lines from origin at 45 degrees
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    // From bottom-center (x=0, ct=0), draw 45-degree lines upward
    const { px: ox, py: oy } = spacetimeToPixel(0, 0);
    const { px: lrx, py: lry } = spacetimeToPixel(CT_MAX, CT_MAX);
    const { px: llx, py: lly } = spacetimeToPixel(-CT_MAX, CT_MAX);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(lrx, lry);
    ctx.moveTo(ox, oy);
    ctx.lineTo(llx, lly);
    ctx.stroke();

    // Also draw light cone from center of diagram for reference
    const midCT = CT_MAX / 2;
    const { px: mx, py: my } = spacetimeToPixel(0, midCT);
    const { px: mr1x, py: mr1y } = spacetimeToPixel(CT_MAX / 2, CT_MAX);
    const { px: ml1x, py: ml1y } = spacetimeToPixel(-CT_MAX / 2, CT_MAX);
    const { px: mr2x, py: mr2y } = spacetimeToPixel(CT_MAX / 2, 0);
    const { px: ml2x, py: ml2y } = spacetimeToPixel(-CT_MAX / 2, 0);
    ctx.beginPath();
    // Future cone
    ctx.moveTo(mx, my);
    ctx.lineTo(mr1x, mr1y);
    ctx.moveTo(mx, my);
    ctx.lineTo(ml1x, ml1y);
    // Past cone
    ctx.moveTo(mx, my);
    ctx.lineTo(mr2x, mr2y);
    ctx.moveTo(mx, my);
    ctx.lineTo(ml2x, ml2y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label light cones
    ctx.fillStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('45\u00b0 light cone', mx, my - 8);

    // Axes
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    // x-axis (ct = 0)
    const { py: xAxisY } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(PADDING, xAxisY);
    ctx.lineTo(PADDING + plotW, xAxisY);
    ctx.stroke();
    // ct-axis (x = 0)
    const { px: ctAxisX } = spacetimeToPixel(0, 0);
    ctx.beginPath();
    ctx.moveTo(ctAxisX, PADDING);
    ctx.lineTo(ctAxisX, PADDING + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', PADDING + plotW + 20, xAxisY + 5);
    ctx.fillText('ct', ctAxisX, PADDING - 14);

    // Tick labels
    ctx.font = '10px monospace';
    ctx.fillStyle = '#6b7280';
    for (let xv = -X_RANGE; xv <= X_RANGE; xv += 2) {
      if (xv === 0) continue;
      const { px } = spacetimeToPixel(xv, 0);
      ctx.textAlign = 'center';
      ctx.fillText(String(xv), px, xAxisY + 16);
    }
    for (let tv = 0; tv <= CT_MAX; tv += 2) {
      if (tv === 0) continue;
      const { py } = spacetimeToPixel(0, tv);
      ctx.textAlign = 'right';
      ctx.fillText(String(tv), ctAxisX - 10, py + 4);
    }

    // Draw segments
    const segments = computeSegments(points);
    for (const seg of segments) {
      const { px: x1, py: y1 } = spacetimeToPixel(seg.from.x, seg.from.ct);
      const { px: x2, py: y2 } = spacetimeToPixel(seg.to.x, seg.to.ct);

      let color: string;
      if (seg.classification === 'timelike') {
        color = '#06b6d4'; // cyan
      } else if (seg.classification === 'lightlike') {
        color = '#f59e0b'; // amber
      } else {
        color = '#f43f5e'; // red/rose
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Proper time label on segment midpoint (for timelike segments)
      if (seg.classification === 'timelike' && seg.tau > 0.01) {
        const midPx = (x1 + x2) / 2;
        const midPy = (y1 + y2) / 2;
        ctx.fillStyle = 'rgba(6, 182, 212, 0.7)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`\u0394\u03c4=${seg.tau.toFixed(2)}`, midPx + 6, midPy - 4);
      } else if (seg.classification === 'spacelike') {
        const midPx = (x1 + x2) / 2;
        const midPy = (y1 + y2) / 2;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('invalid', midPx + 6, midPy - 4);
      }
    }

    // Draw points
    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      const { px, py } = spacetimeToPixel(pt.x, pt.ct);

      // Outer glow
      ctx.fillStyle =
        i === 0
          ? 'rgba(245, 158, 11, 0.3)'
          : 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();

      // Dot
      ctx.fillStyle = i === 0 ? '#f59e0b' : '#e5e7eb';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();

      // Point index
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(i), px, py - 12);
    }

    // Title
    ctx.fillStyle = '#d1d5db';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Worldline Composer', WIDTH / 2, 20);

    // Legend
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    // Timelike
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(PADDING, 14, 10, 3);
    ctx.fillText('Timelike (valid)', PADDING + 14, 18);
    // Spacelike
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(PADDING + 140, 14, 10, 3);
    ctx.fillText('Spacelike (invalid)', PADDING + 154, 18);
    // Lightlike
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(PADDING + 300, 14, 10, 3);
    ctx.fillText('Lightlike', PADDING + 314, 18);
  }, [points, spacetimeToPixel, computeSegments]);

  // Redraw on state change
  useEffect(() => {
    drawDiagram();
  }, [drawDiagram]);

  // Handle click to add point
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      // Only inside the plot area
      const plotW = WIDTH - 2 * PADDING;
      const plotH = HEIGHT - 2 * PADDING;
      if (px < PADDING || px > PADDING + plotW || py < PADDING || py > PADDING + plotH) {
        return;
      }

      const { x, ct } = pixelToSpacetime(px, py);
      setPoints((prev) => [
        ...prev,
        {
          x: Math.round(x * 20) / 20, // snap to 0.05
          ct: Math.round(ct * 20) / 20,
        },
      ]);
    },
    [pixelToSpacetime]
  );

  // Undo last point
  const handleUndo = () => {
    setPoints((prev) => prev.slice(0, -1));
  };

  // Clear all points
  const handleClear = () => {
    setPoints([]);
  };

  // Compute totals
  const segments = computeSegments(points);
  const totalProperTime = segments.reduce((acc, seg) => acc + seg.tau, 0);
  const timelikeCount = segments.filter((s) => s.classification === 'timelike').length;
  const spacelikeCount = segments.filter((s) => s.classification === 'spacelike').length;
  const lightlikeCount = segments.filter((s) => s.classification === 'lightlike').length;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        style={{ maxWidth: WIDTH }}
        onClick={handleCanvasClick}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={handleUndo} size="default" disabled={points.length === 0}>
            Undo
          </ActionButton>
          <ActionButton onClick={handleClear} size="default" disabled={points.length === 0}>
            Clear
          </ActionButton>
          <span className="text-sm text-muted-foreground">
            Click the diagram to place worldline points ({points.length} placed)
          </span>
        </div>

        {/* Stats */}
        {segments.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Path Analysis
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-gray-800 rounded-md p-3">
                <p className="text-xs text-amber-400 font-medium">Total Proper Time</p>
                <p className="text-lg font-mono text-amber-300">
                  {totalProperTime.toFixed(3)}
                </p>
              </div>
              <div className="bg-gray-800 rounded-md p-3">
                <p className="text-xs text-cyan-400 font-medium">Timelike</p>
                <p className="text-lg font-mono text-cyan-300">
                  {timelikeCount} seg{timelikeCount !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="bg-gray-800 rounded-md p-3">
                <p className="text-xs text-rose-400 font-medium">Spacelike</p>
                <p className="text-lg font-mono text-rose-300">
                  {spacelikeCount} seg{spacelikeCount !== 1 ? 's' : ''}
                </p>
              </div>
              <div className="bg-gray-800 rounded-md p-3">
                <p className="text-xs text-amber-400 font-medium">Lightlike</p>
                <p className="text-lg font-mono text-amber-300">
                  {lightlikeCount} seg{lightlikeCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Segment details */}
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {segments.map((seg, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 text-xs font-mono"
                  style={{
                    color:
                      seg.classification === 'timelike'
                        ? '#06b6d4'
                        : seg.classification === 'spacelike'
                          ? '#f43f5e'
                          : '#f59e0b',
                  }}
                >
                  <span>
                    {i} {'\u2192'} {i + 1}:
                  </span>
                  <span>{seg.classification}</span>
                  <span>
                    ds² = {seg.ds2.toFixed(3)}
                  </span>
                  {seg.classification === 'timelike' && (
                    <span>
                      Δτ = {seg.tau.toFixed(3)}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {spacelikeCount > 0 && (
              <p className="text-xs text-rose-400">
                Warning: Spacelike segments represent faster-than-light travel and
                are physically impossible for massive particles.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

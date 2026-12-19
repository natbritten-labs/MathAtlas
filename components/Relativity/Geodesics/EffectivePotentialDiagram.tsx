'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { effectivePotentialCurve } from '@/lib/relativity/schwarzschild';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

// ---------------------------------------------------------------------------
// Effective Potential Diagram
//
// Side-by-side plot of V_eff(r) for Newtonian and GR cases.
// Shows the GR inner barrier that creates the ISCO.
// Draggable energy line (E²). Marks stable/unstable circular orbits.
// Angular momentum slider.
// ---------------------------------------------------------------------------

export function EffectivePotentialDiagram() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [angularMomentum, setAngularMomentum] = useState(4.0);
  const [energySq, setEnergySq] = useState(0.96);
  const [dragging, setDragging] = useState(false);
  const dragInfoRef = useRef<{ canvasRect: DOMRect } | null>(null);

  const M = 1;
  const rMin = 2.1;
  const rMax = 30;

  // Compute data
  const curveData = effectivePotentialCurve(angularMomentum, M, rMin, rMax, 500);

  // Find extrema for marking circular orbits
  const findExtrema = useCallback(
    (points: typeof curveData, field: 'V_gr' | 'V_newton') => {
      const extrema: { r: number; V: number; type: 'min' | 'max' }[] = [];
      for (let i = 1; i < points.length - 1; i++) {
        const vPrev = points[i - 1][field];
        const vCurr = points[i][field];
        const vNext = points[i + 1][field];
        if (vCurr > vPrev && vCurr > vNext) {
          extrema.push({ r: points[i].r, V: vCurr, type: 'max' });
        }
        if (vCurr < vPrev && vCurr < vNext) {
          extrema.push({ r: points[i].r, V: vCurr, type: 'min' });
        }
      }
      return extrema;
    },
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // The backing store is twice the CSS size and the context is scaled to match.
    const W = canvas.width / 2;
    const H = canvas.height / 2;
    const halfW = W / 2;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Divider
    ctx.strokeStyle = '#1e1e3a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, H);
    ctx.stroke();

    const pad = { top: 40, bottom: 40, left: 50, right: 20 };

    // Determine V range (clamped for display)
    const vMin = 0.8;
    const vMax = 1.2;
    const clampV = (v: number) => Math.min(Math.max(v, vMin), vMax);

    const panels: {
      label: string;
      field: 'V_newton' | 'V_gr';
      color: string;
      offsetX: number;
    }[] = [
      { label: 'Newtonian', field: 'V_newton', color: '#64748b', offsetX: 0 },
      { label: 'General Relativity', field: 'V_gr', color: '#f59e0b', offsetX: halfW },
    ];

    for (const panel of panels) {
      const pW = halfW - pad.left - pad.right;
      const pH = H - pad.top - pad.bottom;
      const ox = panel.offsetX + pad.left;
      const oy = pad.top;

      const toX = (r: number) => ox + ((r - rMin * M) / (rMax * M - rMin * M)) * pW;
      const toY = (v: number) => oy + ((vMax - clampV(v)) / (vMax - vMin)) * pH;

      // Grid
      ctx.strokeStyle = '#1e1e3a';
      ctx.lineWidth = 0.5;
      for (let v = 0.85; v <= 1.15; v += 0.05) {
        const y = toY(v);
        ctx.beginPath();
        ctx.moveTo(ox, y);
        ctx.lineTo(ox + pW, y);
        ctx.stroke();
      }
      for (let r = 5; r <= 30; r += 5) {
        const x = toX(r);
        ctx.beginPath();
        ctx.moveTo(x, oy);
        ctx.lineTo(x, oy + pH);
        ctx.stroke();
      }

      // Axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      for (let r = 5; r <= 30; r += 5) {
        ctx.fillText(String(r), toX(r), oy + pH + 14);
      }
      ctx.textAlign = 'right';
      for (let v = 0.85; v <= 1.15; v += 0.05) {
        ctx.fillText(v.toFixed(2), ox - 5, toY(v) + 3);
      }

      // Panel title
      ctx.fillStyle = panel.color;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, panel.label, ox + 5, oy - 10);

      // Axis titles
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('r / M', ox + pW / 2, oy + pH + 30);

      ctx.save();
      ctx.translate(ox - 35, oy + pH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      fillMathText(ctx, 'V_eff(r)', 0, 0);
      ctx.restore();

      // Draw the curve
      ctx.strokeStyle = panel.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (const pt of curveData) {
        const v = clampV(pt[panel.field]);
        const x = toX(pt.r);
        const y = toY(v);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Draw energy line E^2 (draggable)
      const ey = toY(clampV(energySq));
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, ey);
      ctx.lineTo(ox + pW, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Energy label
      ctx.fillStyle = '#22d3ee';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      fillMathText(ctx, `E\u00B2 = ${energySq.toFixed(3)}`, ox + pW - 5, ey - 6);

      // Drag handle
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(ox + pW + 8, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0a1a';
      ctx.font = '8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u2195', ox + pW + 8, ey + 3);

      // Mark extrema (circular orbits)
      const extrema = findExtrema(curveData, panel.field);
      for (const ext of extrema) {
        const ex = toX(ext.r);
        const evY = toY(clampV(ext.V));
        ctx.fillStyle = ext.type === 'min' ? '#10b981' : '#ef4444';
        ctx.beginPath();
        ctx.arc(ex, evY, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = ext.type === 'min' ? '#10b981' : '#ef4444';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, ext.type === 'min' ? 'Stable' : 'Unstable',
          ex,
          evY - 10,
        );
        ctx.fillStyle = '#6b7280';
        fillMathText(ctx, `r=${ext.r.toFixed(1)}M`, ex, evY + 14);
      }

      // Mark critical radii on GR panel
      if (panel.field === 'V_gr') {
        // Event horizon
        const ehX = toX(2 * M);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(ehX, oy);
        ctx.lineTo(ehX, oy + pH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ef4444';
        ctx.font = '8px sans-serif';
        ctx.textAlign = 'center';
        fillMathText(ctx, 'r_s', ehX, oy + pH + 24);

        // ISCO
        const iscoX = toX(6 * M);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(iscoX, oy);
        ctx.lineTo(iscoX, oy + pH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#22d3ee';
        ctx.fillText('ISCO', iscoX, oy - 2);
      }

      // Shade forbidden regions (where V_eff > E^2)
      ctx.fillStyle =
        panel.field === 'V_gr'
          ? 'rgba(245, 158, 11, 0.05)'
          : 'rgba(100, 116, 139, 0.05)';
      for (let i = 0; i < curveData.length - 1; i++) {
        const v = curveData[i][panel.field];
        if (v > energySq) {
          const x = toX(curveData[i].r);
          const y = toY(clampV(v));
          const w = toX(curveData[i + 1].r) - x;
          ctx.fillRect(x, y, w, ey - y);
        }
      }
    }

    // Title
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `L = ${angularMomentum.toFixed(2)}M (L_isco = ${(2 * Math.sqrt(3)).toFixed(2)}M)`,
      W / 2,
      16,
    );
  }, [curveData, angularMomentum, energySq, findExtrema]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * 2;
      canvas.height = rect.height * 2;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(2, 2);
      draw();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [draw]);

  // Mouse drag for energy line
  const handleMouseDown = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    dragInfoRef.current = { canvasRect: rect };
    setDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!dragging || !dragInfoRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = dragInfoRef.current.canvasRect;
      const y = e.clientY - rect.top;
      // Map to energy range
      const vMin = 0.8;
      const vMax = 1.2;
      const pad = 40;
      const pH = rect.height - 2 * pad;
      const normalizedY = (y - pad) / pH;
      const newE = vMax - normalizedY * (vMax - vMin);
      setEnergySq(Math.min(1.15, Math.max(0.85, newE)));
    },
    [dragging],
  );

  useTouchAsMouse(canvasRef, {
    // On a touch screen only the energy line drags, so a swipe anywhere else scrolls the page.
    grabs: ({ clientY }) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      return Math.abs(clientY - rect.top - 40 - ((1.2 - energySq) / 0.4) * (rect.height - 80)) < 10;
    },
  });

  const handleMouseUp = useCallback(() => {
    setDragging(false);
    dragInfoRef.current = null;
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full cursor-ns-resize"
        style={{ height: 420 }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Angular momentum slider */}
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Angular momentum L: <MathText>{angularMomentum.toFixed(2)}</MathText>M
            </label>
            <RangeInput
              min={2.0}
              max={6.0}
              step={0.1}
              value={angularMomentum}
              onChange={(e) => setAngularMomentum(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-0.5">
              <span>2.0M</span>
              <span>L<sub>isco</sub> = <MathText>{(2 * Math.sqrt(3)).toFixed(2)}</MathText>M</span>
              <span>6.0M</span>
            </div>
          </div>

          {/* Energy readout */}
          <div className="text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
            <span className="text-gray-500">E{'\u00B2'} = </span>
            <span className="text-cyan-400"><MathText>{energySq.toFixed(3)}</MathText></span>
            <div className="text-gray-600 mt-1">Drag on canvas to adjust</div>
          </div>
        </div>

        <div className="bg-gray-100 dark:bg-gray-900/60 rounded p-3 font-mono text-xs text-gray-300 space-y-1">
          <div>
            <span className="text-amber-400">GR:</span>{' '}
            V<sub>eff</sub>(r) = (1 - r<sub>s</sub>/r)(1 + L{'\u00B2'}/r{'\u00B2'})
          </div>
          <div>
            <span className="text-gray-400">Newton:</span>{' '}
            V<sub>eff</sub>(r) = 1 - 2M/r + L{'\u00B2'}/r{'\u00B2'}
          </div>
          <div className="text-gray-500 pt-1">
            The GR potential has an inner barrier (from the -2ML{'\u00B2'}/r{'\u00B3'}{' '}
            term) that creates the ISCO. Below L = L<sub>isco</sub>, no stable circular orbits exist.
          </div>
        </div>

        {/* Legend */}
        <div className="flex gap-4 text-xs">
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-0.5 bg-emerald-500 rounded" />
            <span className="text-gray-400">Stable orbit</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-0.5 bg-red-500 rounded" />
            <span className="text-gray-400">Unstable orbit</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block w-3 h-0.5 bg-cyan-400 rounded" />
            <span className="text-gray-400">Energy E{'\u00B2'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

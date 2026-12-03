'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// Area vs Volume Entropy Scaling
// ---------------------------------------------------------------------------
// The motivation for holography: how much information fits inside a sphere?
// Naively, entropy should be extensive — proportional to volume (r^3). But
// the maximum entropy any region can hold is that of a black hole filling it:
// S = A/4 in Planck units, which grows only like the AREA (r^2). All units
// here are schematic Planck units.
// ---------------------------------------------------------------------------

function volumeEntropy(r: number): number {
  return (4 / 3) * Math.PI * r * r * r; // naive extensive scaling, schematic
}

function areaEntropy(r: number): number {
  return Math.PI * r * r; // S = A/4 with A = 4 pi r^2
}

const R_MIN = 0.5;
const R_MAX = 12;

export function AreaVsVolumeEntropy() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [radius, setRadius] = useState(4);
  const [logScale, setLogScale] = useState(true);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 420;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // ---- Left: the sphere ----
    const sphereW = Math.min(w * 0.36, 240);
    const scx = sphereW / 2 + 10;
    const scy = h / 2;
    const maxPx = Math.min(sphereW / 2 - 16, h / 2 - 40);
    const rPx = 16 + ((radius - R_MIN) / (R_MAX - R_MIN)) * (maxPx - 16);

    // Sphere body
    const grad = ctx.createRadialGradient(
      scx - rPx * 0.3, scy - rPx * 0.3, rPx * 0.1, scx, scy, rPx
    );
    grad.addColorStop(0, '#4338ca');
    grad.addColorStop(1, '#1e1b4b');
    ctx.beginPath();
    ctx.arc(scx, scy, rPx, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Latitude / longitude grid to suggest the surface (where the info lives)
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const yOff = (i / 4) * rPx;
      for (const sgn of [-1, 1]) {
        const ry = Math.sqrt(Math.max(rPx * rPx - yOff * yOff, 0));
        ctx.beginPath();
        ctx.ellipse(scx, scy + sgn * yOff, ry, ry * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.ellipse(scx, scy, rPx, rPx * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(scx, scy, rPx * Math.abs(Math.cos((i / 3) * Math.PI)), rPx, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`r = ${radius.toFixed(1)}`, scx, scy + rPx + 18);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('info lives on the surface', scx, 20);

    // ---- Right: the chart ----
    const pad = { top: 30, right: 24, bottom: 42, left: 64 };
    const chartX0 = sphereW + 30 + pad.left;
    const chartW = w - chartX0 - pad.right;
    const chartY0 = pad.top;
    const chartH = h - pad.top - pad.bottom;
    if (chartW < 80) return;

    const sMax = volumeEntropy(R_MAX) * 1.2;
    const sMin = logScale ? 0.5 : 0;

    const toX = (r: number) => chartX0 + ((r - R_MIN) / (R_MAX - R_MIN)) * chartW;
    const toY = (sVal: number) => {
      if (logScale) {
        const lo = Math.log10(sMin);
        const hi = Math.log10(sMax);
        const v = Math.log10(Math.max(sVal, sMin));
        return chartY0 + chartH - ((v - lo) / (hi - lo)) * chartH;
      }
      return chartY0 + chartH - (sVal / sMax) * chartH;
    };

    // Axes
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartX0, chartY0);
    ctx.lineTo(chartX0, chartY0 + chartH);
    ctx.lineTo(chartX0 + chartW, chartY0 + chartH);
    ctx.stroke();

    // Gridlines
    ctx.strokeStyle = '#1e1e3a';
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    if (logScale) {
      for (let exp = 0; exp <= 3; exp++) {
        const sv = Math.pow(10, exp);
        const y = toY(sv);
        ctx.beginPath();
        ctx.moveTo(chartX0, y);
        ctx.lineTo(chartX0 + chartW, y);
        ctx.stroke();
        fillMathText(ctx, `10^${exp}`, chartX0 - 6, y + 3);
      }
    } else {
      for (let i = 1; i <= 4; i++) {
        const sv = (i / 4) * sMax;
        const y = toY(sv);
        ctx.beginPath();
        ctx.moveTo(chartX0, y);
        ctx.lineTo(chartX0 + chartW, y);
        ctx.stroke();
        ctx.fillText(sv.toFixed(0), chartX0 - 6, y + 3);
      }
    }

    // Curves
    const drawCurve = (fn: (r: number) => number, color: string, dashed: boolean) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const r = R_MIN + (i / 120) * (R_MAX - R_MIN);
        const px = toX(r);
        const py = toY(fn(r));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawCurve(volumeEntropy, '#f87171', true); // naive volume scaling
    drawCurve(areaEntropy, '#818cf8', false); // area law

    // Current radius marker
    const mx = toX(radius);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, chartY0);
    ctx.lineTo(mx, chartY0 + chartH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(mx, toY(volumeEntropy(radius)), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(mx, toY(areaEntropy(radius)), 4, 0, Math.PI * 2);
    ctx.fill();

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f87171';
    ctx.fillText('naive volume scaling  ∝ r³', chartX0 + 10, chartY0 + 14);
    ctx.fillStyle = '#818cf8';
    ctx.fillText('true maximum: S = A/4  ∝ r²', chartX0 + 10, chartY0 + 30);

    // Axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('radius r (Planck units)', chartX0 + chartW / 2, h - 10);
    ctx.save();
    ctx.translate(chartX0 - 44, chartY0 + chartH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('max entropy S', 0, 0);
    ctx.restore();
  }, [radius, logScale]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  const sVol = volumeEntropy(radius);
  const sArea = areaEntropy(radius);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 420 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Sphere radius: {radius.toFixed(1)} (Planck units)
            </label>
            <RangeInput
              min={R_MIN}
              max={R_MAX}
              step={0.1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer md:justify-end">
            <input
              type="checkbox"
              checked={logScale}
              onChange={(e) => setLogScale(e.target.checked)}
              className="rounded accent-primary"
            />
            Log scale
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Naive volume count</span>
            <span className="text-red-500 dark:text-red-400">{sVol.toFixed(0)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">True max: S = A/4</span>
            <span className="text-indigo-500 dark:text-indigo-400">{sArea.toFixed(0)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Overcount factor</span>
            <span className="text-foreground">
              {(sVol / sArea).toFixed(1)}&times;
            </span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          <strong>Why holography:</strong> if you keep piling entropy into a region, it
          collapses into a black hole before the volume estimate is reached — and a black
          hole&apos;s entropy is S = A/4, set by the <strong>area</strong> of its horizon.
          The r³ curve overshoots reality more and more as the region grows. If the maximum
          information in a volume scales with its boundary area, the physics of the volume
          can plausibly be encoded on that boundary. All values in schematic Planck units.
        </p>
      </div>
    </div>
  );
}

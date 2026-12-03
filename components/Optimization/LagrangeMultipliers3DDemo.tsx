'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// Optimize f(x,y)=x+y subject to x²+y²=1
// On the circle: x=cos(t), y=sin(t), f=cos(t)+sin(t)=√2 sin(t+π/4)
// Max at t=π/4, min at t=5π/4
const fOnCircle = (t: number) => Math.cos(t) + Math.sin(t);
const optMax = Math.PI / 4;
const optMin = Math.PI + Math.PI / 4;
const maxVal = Math.sqrt(2);

export function LagrangeMultipliers3DDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [angle, setAngle] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const W = 700;
  const H = 500;
  const pad = { top: 40, bottom: 40, left: 50, right: 30 };

  // Left: constraint circle in x-y plane
  // Right: profile of f along the circle
  const leftW = (W - pad.left - pad.right) * 0.45;
  const rightW = (W - pad.left - pad.right) * 0.45;
  const gap = (W - pad.left - pad.right) * 0.1;
  const plotH = H - pad.top - pad.bottom;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // -- LEFT: Constraint circle --
    const cxCenter = pad.left + leftW / 2;
    const cyCenter = pad.top + plotH / 2;
    const radius = Math.min(leftW, plotH) * 0.38;

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cxCenter - radius - 20, cyCenter);
    ctx.lineTo(cxCenter + radius + 20, cyCenter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cxCenter, cyCenter - radius - 20);
    ctx.lineTo(cxCenter, cyCenter + radius + 20);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', cxCenter + radius + 28, cyCenter + 4);
    ctx.fillText('y', cxCenter + 4, cyCenter - radius - 24);

    // Circle
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cxCenter, cyCenter, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Color the circle by f-value
    const nSegs = 120;
    for (let i = 0; i < nSegs; i++) {
      const t0 = (i / nSegs) * 2 * Math.PI;
      const t1 = ((i + 1) / nSegs) * 2 * Math.PI;
      const fv = fOnCircle((t0 + t1) / 2);
      const norm = (fv + maxVal) / (2 * maxVal);
      const r = Math.floor(60 + norm * 140);
      const g = Math.floor(60 + norm * 80);
      const b = Math.floor(180 + norm * 60);
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cxCenter, cyCenter, radius, -t0, -t1, true);
      ctx.stroke();
    }

    // Current point on circle
    const px = cxCenter + radius * Math.cos(angle);
    const py = cyCenter - radius * Math.sin(angle);
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Gradient arrow at point (∇f direction)
    const gfx = 1;
    const gfy = 1;
    const gmag = Math.sqrt(gfx * gfx + gfy * gfy);
    const arrowLen = 30;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + arrowLen * gfx / gmag, py - arrowLen * gfy / gmag);
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px sans-serif';
    ctx.fillText('\u2207f', px + arrowLen * gfx / gmag + 6, py - arrowLen * gfy / gmag);

    // Max/min markers
    const drawMarker = (t: number, label: string, color: string) => {
      if (!ctx) return;
      const mx = cxCenter + radius * Math.cos(t);
      const my = cyCenter - radius * Math.sin(t);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, mx, my - 14);
    };

    drawMarker(optMax, 'max', '#fbbf24');
    drawMarker(optMin, 'min', '#f87171');

    // Left title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Constraint: x\u00B2+y\u00B2=1', cxCenter, pad.top - 10);

    // -- RIGHT: Profile plot f(θ) --
    const rightX0 = pad.left + leftW + gap;
    const rightY0 = pad.top;

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(rightX0, rightY0 + plotH);
    ctx.lineTo(rightX0 + rightW, rightY0 + plotH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rightX0, rightY0);
    ctx.lineTo(rightX0, rightY0 + plotH);
    ctx.stroke();

    // Zero line
    const zeroY = rightY0 + plotH / 2;
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(rightX0, zeroY);
    ctx.lineTo(rightX0 + rightW, zeroY);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u03B8', rightX0 + rightW / 2, rightY0 + plotH + 16);
    ctx.fillText('0', rightX0, rightY0 + plotH + 14);
    ctx.fillText('2\u03C0', rightX0 + rightW, rightY0 + plotH + 14);
    ctx.textAlign = 'right';
    ctx.fillText(`${maxVal.toFixed(1)}`, rightX0 - 6, rightY0 + 10);
    ctx.fillText(`-${maxVal.toFixed(1)}`, rightX0 - 6, rightY0 + plotH);
    ctx.fillText('0', rightX0 - 6, zeroY + 4);

    // Profile curve
    const toProfileX = (t: number) => rightX0 + (t / (2 * Math.PI)) * rightW;
    const toProfileY = (fv: number) => zeroY - (fv / maxVal) * (plotH / 2 - 10);

    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = (i / 200) * 2 * Math.PI;
      const fv = fOnCircle(t);
      const x = toProfileX(t);
      const y = toProfileY(fv);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Max/min on profile
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(toProfileX(optMax), toProfileY(fOnCircle(optMax)), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(toProfileX(optMin), toProfileY(fOnCircle(optMin)), 5, 0, Math.PI * 2);
    ctx.fill();

    // Current position on profile
    const curFVal = fOnCircle(angle);
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(toProfileX(angle), toProfileY(curFVal), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vertical line at current angle
    ctx.strokeStyle = 'rgba(129,140,248,0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toProfileX(angle), rightY0);
    ctx.lineTo(toProfileX(angle), rightY0 + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Right title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('f(\u03B8) = cos\u03B8 + sin\u03B8', rightX0 + rightW / 2, pad.top - 10);

    // Main title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lagrange Multipliers: Side View', W / 2, 18);

    // Lambda value
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const lambdaX = cosA !== 0 ? 1 / (2 * cosA) : NaN;
    const lambdaY = sinA !== 0 ? 1 / (2 * sinA) : NaN;
    const lambda = isFinite(lambdaX) ? lambdaX : lambdaY;

    // Info bar
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `\u03B8=${angle.toFixed(2)}  f=${curFVal.toFixed(3)}  \u03BB=${isFinite(lambda) ? lambda.toFixed(3) : 'N/A'}`,
      W / 2,
      H - 10,
    );
  }, [angle]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!autoPlay) return;
    const animate = () => {
      setAngle((a) => (a + 0.015) % (2 * Math.PI));
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [autoPlay]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <ActionButton primary size="default" onClick={() => setAutoPlay((p) => !p)}>
            {autoPlay ? 'Pause' : 'Auto-play'}
          </ActionButton>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Angle θ: {angle.toFixed(2)}
            </label>
            <RangeInput
              min={0}
              max={6.28}
              step={0.01}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Left: the constraint circle with a moving point. Right: the value of f restricted to the
          constraint, plotted against angle. The maximum ({'\u221A2'} at {'\u03B8=\u03C0/4'}) and minimum
          ({'-\u221A2'} at {'\u03B8=5\u03C0/4'}) are the constrained optima where {'\u2207f = \u03BB\u2207g'}.
        </p>
      </div>
    </div>
  );
}

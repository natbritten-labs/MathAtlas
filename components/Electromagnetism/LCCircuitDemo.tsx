'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 520;

export function LCCircuitDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const [inductance, setInductance] = useState<number>(1.0);
  const [capacitance, setCapacitance] = useState<number>(1.0);

  const draw = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const dpr = window.devicePixelRatio || 1;
    const canvas = ctx.canvas;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const omega = 1 / Math.sqrt(inductance * capacitance);
    const freq = omega / (2 * Math.PI);
    const phase = omega * t * 0.03;

    const Q = Math.cos(phase);
    const I = -Math.sin(phase);
    const Ue = 0.5 * Q * Q;
    const Ub = 0.5 * I * I;

    // Circuit diagram area (top half)
    const circCx = 180;
    const circCy = 135;

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(circCx - 60, circCy - 55, 120, 110);
    ctx.stroke();

    // Capacitor (top, gap with plates)
    const capX = circCx;
    const capY = circCy - 55;
    ctx.clearRect(capX - 12, capY - 10, 24, 20);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(capX - 12, capY - 10, 24, 20);

    ctx.strokeStyle = `rgba(168, 85, 247, ${0.3 + 0.7 * Math.abs(Q)})`;
    ctx.lineWidth = 3;
    for (const dx of [-4, 4]) {
      ctx.beginPath();
      ctx.moveTo(capX + dx, capY - 14);
      ctx.lineTo(capX + dx, capY + 14);
      ctx.stroke();
    }

    // E-field lines between plates
    if (Math.abs(Q) > 0.1) {
      ctx.strokeStyle = `rgba(168, 85, 247, ${Math.abs(Q) * 0.6})`;
      ctx.lineWidth = 1;
      for (let dy = -10; dy <= 10; dy += 5) {
        ctx.beginPath();
        ctx.moveTo(capX - 3, capY + dy);
        ctx.lineTo(capX + 3, capY + dy);
        ctx.stroke();
      }
    }

    // Inductor (bottom, coil)
    const indX = circCx;
    const indY = circCy + 55;
    ctx.clearRect(indX - 25, indY - 8, 50, 16);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(indX - 25, indY - 8, 50, 16);

    const coilColor = `rgba(196, 181, 253, ${0.3 + 0.7 * Math.abs(I)})`;
    ctx.strokeStyle = coilColor;
    ctx.lineWidth = 2;
    for (let c = 0; c < 4; c++) {
      const cx2 = indX - 18 + c * 12;
      ctx.beginPath();
      ctx.arc(cx2, indY, 6, Math.PI, 0, false);
      ctx.stroke();
    }

    // Current arrows on wires
    if (Math.abs(I) > 0.05) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${Math.abs(I)})`;
      ctx.lineWidth = 1.5;
      const dir = I > 0 ? 1 : -1;
      for (const [xOff, yDir] of [[60, -1], [-60, 1]] as const) {
        ctx.beginPath();
        ctx.moveTo(circCx + xOff, circCy);
        ctx.lineTo(circCx + xOff - 4, circCy + yDir * dir * 7);
        ctx.moveTo(circCx + xOff, circCy);
        ctx.lineTo(circCx + xOff + 4, circCy + yDir * dir * 7);
        ctx.stroke();
      }
    }

    // Labels
    ctx.fillStyle = '#a855f7';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('C', capX, capY - 20);
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('L', indX, indY + 22);

    // Status text
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    const stX = circCx + 90;
    const labels: Array<[string, string]> = [
      [`Q = ${Q.toFixed(2)}`, '#e2e8f0'], [`I = ${I.toFixed(2)}`, '#e2e8f0'],
      [`U_E = ${Ue.toFixed(2)}`, '#a855f7'], [`U_B = ${Ub.toFixed(2)}`, '#c4b5fd'],
      [`U_total = ${(Ue + Ub).toFixed(2)}`, '#fbbf24'],
    ];
    labels.forEach(([text, col], j) => {
      ctx.fillStyle = col;
      fillMathText(ctx, text, stX, circCy - 40 + j * 20);
    });
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.fillText('Analogy: Q \u2194 x, I \u2194 v, L \u2194 m, 1/C \u2194 k', stX - 10, circCy + 75);

    // Graphs (bottom half)
    const graphTop = 210;
    const graphH = 120;
    const graphLeft = 40;
    const graphRight = W - 30;
    const graphW = graphRight - graphLeft;
    const graphMid = graphTop + graphH / 2;

    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(graphLeft - 5, graphTop - 5, graphW + 10, graphH + 10);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(graphLeft, graphMid);
    ctx.lineTo(graphRight, graphMid);
    ctx.stroke();

    // Draw Q(t) and I(t)
    const periods = 3;
    const drawGraph = (fn: (p: number) => number, color: string, lineWidth: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      for (let i = 0; i <= graphW; i++) {
        const p = phase - (2 * Math.PI * periods) + (i / graphW) * 2 * Math.PI * periods;
        const val = fn(p);
        const x = graphLeft + i;
        const y = graphMid - val * (graphH / 2 - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawGraph((p) => Math.cos(p), '#a855f7', 2);       // Q(t)
    drawGraph((p) => -Math.sin(p), '#fbbf24', 1.5);     // I(t)

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a855f7';
    ctx.fillText('Q(t)', graphLeft + 5, graphTop + 12);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('I(t)', graphLeft + 40, graphTop + 12);

    // Energy graph
    const eTop = graphTop + graphH + 45;
    const eH = 90;
    const eMid = eTop + eH;
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(graphLeft - 5, eTop - 5, graphW + 10, eH + 10);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(graphLeft, eMid);
    ctx.lineTo(graphRight, eMid);
    ctx.stroke();

    for (const [fn, col] of [
      [(p: number) => 0.5 * Math.cos(p) ** 2, '#a855f7'],
      [(p: number) => 0.5 * Math.sin(p) ** 2, '#c4b5fd'],
    ] as Array<[(p: number) => number, string]>) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= graphW; i++) {
        const p = phase - (2 * Math.PI * periods) + (i / graphW) * 2 * Math.PI * periods;
        const y = eMid - fn(p) * (eH - 10);
        if (i === 0) ctx.moveTo(graphLeft + i, y); else ctx.lineTo(graphLeft + i, y);
      }
      ctx.stroke();
    }
    // Total energy line
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(graphLeft, eMid - 0.5 * (eH - 10));
    ctx.lineTo(graphRight, eMid - 0.5 * (eH - 10));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a855f7';
    fillMathText(ctx, 'U_E(t)', graphLeft + 5, eTop + 12);
    ctx.fillStyle = '#c4b5fd';
    fillMathText(ctx, 'U_B(t)', graphLeft + 55, eTop + 12);
    ctx.fillStyle = '#fbbf24';
    fillMathText(ctx, 'U_total (conserved)', graphLeft + 110, eTop + 12);

    // Title and formulas
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LC Circuit Oscillation', W / 2, 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    fillMathText(ctx, `f = 1/(2\u03C0\u221ALC) = ${freq.toFixed(3)} Hz    L = ${inductance.toFixed(1)} H    C = ${capacitance.toFixed(1)} F`, W / 2, 38);
  }, [inductance, capacitance]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      timeRef.current += 1;
      draw(ctx, timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-foreground/80">L: {inductance.toFixed(1)} H</span>
          <RangeInput
            min={0.2}
            max={3.0}
            step={0.1}
            value={inductance}
            onChange={(e) => setInductance(Number(e.target.value))}
            className="flex-1"
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm text-foreground/80">C: {capacitance.toFixed(1)} F</span>
          <RangeInput
            min={0.2}
            max={3.0}
            step={0.1}
            value={capacitance}
            onChange={(e) => setCapacitance(Number(e.target.value))}
            className="flex-1"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Energy oscillates between the capacitor (electric field) and inductor (magnetic field).
          Analogous to a mass-spring system: Q ↔ position, I ↔ velocity, L ↔ mass, 1/C ↔ spring constant.
        </p>
      </div>
    </div>
  );
}

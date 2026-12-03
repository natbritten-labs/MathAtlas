'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * SIRModelDemo - Interactive SIR epidemic model visualization.
 * Top: Stacked area time series of S(t), I(t), R(t).
 * Bottom: Phase portrait in S-I plane.
 */
export function SIRModelDemo() {
  const timeCanvasRef = useRef<HTMLCanvasElement>(null);
  const phaseCanvasRef = useRef<HTMLCanvasElement>(null);

  const [beta, setBeta] = useState(0.4);
  const [gamma, setGamma] = useState(0.1);

  const TIME_W = 700;
  const TIME_H = 350;
  const PHASE_W = 350;
  const PHASE_H = 350;

  const solveSIR = useCallback(
    (betaVal: number, gammaVal: number) => {
      const dt = 0.05;
      const tMax = 80;
      const steps = Math.ceil(tMax / dt);
      const result: { t: number; S: number; I: number; R: number }[] = [];

      let S = 0.99;
      let I = 0.01;
      let R = 0.0;

      for (let i = 0; i <= steps; i++) {
        result.push({ t: i * dt, S, I, R });
        const dS = -betaVal * S * I * dt;
        const dI = (betaVal * S * I - gammaVal * I) * dt;
        const dR = gammaVal * I * dt;
        S += dS;
        I += dI;
        R += dR;
        // Clamp
        S = Math.max(0, Math.min(1, S));
        I = Math.max(0, Math.min(1, I));
        R = Math.max(0, Math.min(1, R));
      }
      return result;
    },
    []
  );

  useEffect(() => {
    const timeCanvas = timeCanvasRef.current;
    const phaseCanvas = phaseCanvasRef.current;
    if (!timeCanvas || !phaseCanvas) return;
    const tCtx = timeCanvas.getContext('2d');
    const pCtx = phaseCanvas.getContext('2d');
    if (!tCtx || !pCtx) return;

    const data = solveSIR(beta, gamma);
    const R0 = beta / gamma;

    // Find epidemic peak
    let maxI = 0;
    let peakTime = 0;
    for (const d of data) {
      if (d.I > maxI) {
        maxI = d.I;
        peakTime = d.t;
      }
    }

    // === TIME SERIES (stacked area) ===
    const PAD = 50;
    const plotL = PAD;
    const plotR = TIME_W - 20;
    const plotT = 40;
    const plotB = TIME_H - 40;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const tMax = data[data.length - 1].t;

    tCtx.fillStyle = '#0a0a1a';
    tCtx.fillRect(0, 0, TIME_W, TIME_H);

    // Subtle glow
    const glow = tCtx.createRadialGradient(TIME_W / 2, TIME_H / 2, 0, TIME_W / 2, TIME_H / 2, 300);
    glow.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
    glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
    tCtx.fillStyle = glow;
    tCtx.fillRect(0, 0, TIME_W, TIME_H);

    // Grid
    tCtx.strokeStyle = '#1a1a3a';
    tCtx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = plotT + (plotH / 4) * i;
      tCtx.beginPath();
      tCtx.moveTo(plotL, y);
      tCtx.lineTo(plotR, y);
      tCtx.stroke();
    }

    // Stacked area: bottom = R, middle = I, top = S
    const toX = (t: number) => plotL + (t / tMax) * plotW;
    const toY = (frac: number) => plotB - frac * plotH;

    // R layer (green, bottom)
    tCtx.beginPath();
    tCtx.moveTo(toX(data[0].t), toY(0));
    for (const d of data) {
      tCtx.lineTo(toX(d.t), toY(d.R));
    }
    tCtx.lineTo(toX(data[data.length - 1].t), toY(0));
    tCtx.closePath();
    tCtx.fillStyle = 'rgba(34, 197, 94, 0.5)';
    tCtx.fill();

    // I layer (red, middle)
    tCtx.beginPath();
    for (const d of data) {
      tCtx.lineTo(toX(d.t), toY(d.R));
    }
    for (let i = data.length - 1; i >= 0; i--) {
      tCtx.lineTo(toX(data[i].t), toY(data[i].R + data[i].I));
    }
    tCtx.closePath();
    tCtx.fillStyle = 'rgba(239, 68, 68, 0.5)';
    tCtx.fill();

    // S layer (blue, top)
    tCtx.beginPath();
    for (const d of data) {
      tCtx.lineTo(toX(d.t), toY(d.R + d.I));
    }
    for (let i = data.length - 1; i >= 0; i--) {
      tCtx.lineTo(toX(data[i].t), toY(1));
    }
    tCtx.closePath();
    tCtx.fillStyle = 'rgba(59, 130, 246, 0.4)';
    tCtx.fill();

    // Line traces
    const drawLine = (color: string, offset: (d: typeof data[0]) => number) => {
      tCtx.beginPath();
      tCtx.strokeStyle = color;
      tCtx.lineWidth = 2;
      let started = false;
      for (const d of data) {
        const px = toX(d.t);
        const py = toY(offset(d));
        if (!started) { tCtx.moveTo(px, py); started = true; }
        else tCtx.lineTo(px, py);
      }
      tCtx.stroke();
    };

    drawLine('#3b82f6', (d) => d.R + d.I + d.S * 0); // S line at top of S region = 1 always, so draw S separately
    // Actually draw individual curves on top
    tCtx.globalAlpha = 0.9;
    // S curve
    tCtx.beginPath();
    tCtx.strokeStyle = '#3b82f6';
    tCtx.lineWidth = 2;
    for (let i = 0; i < data.length; i++) {
      const px = toX(data[i].t);
      const py = toY(data[i].S);
      if (i === 0) tCtx.moveTo(px, py);
      else tCtx.lineTo(px, py);
    }
    tCtx.stroke();

    // I curve
    tCtx.beginPath();
    tCtx.strokeStyle = '#ef4444';
    tCtx.lineWidth = 2;
    for (let i = 0; i < data.length; i++) {
      const px = toX(data[i].t);
      const py = toY(data[i].I);
      if (i === 0) tCtx.moveTo(px, py);
      else tCtx.lineTo(px, py);
    }
    tCtx.stroke();

    // R curve
    tCtx.beginPath();
    tCtx.strokeStyle = '#22c55e';
    tCtx.lineWidth = 2;
    for (let i = 0; i < data.length; i++) {
      const px = toX(data[i].t);
      const py = toY(data[i].R);
      if (i === 0) tCtx.moveTo(px, py);
      else tCtx.lineTo(px, py);
    }
    tCtx.stroke();
    tCtx.globalAlpha = 1;

    // Axes
    tCtx.strokeStyle = '#475569';
    tCtx.lineWidth = 1;
    tCtx.beginPath();
    tCtx.moveTo(plotL, plotT);
    tCtx.lineTo(plotL, plotB);
    tCtx.lineTo(plotR, plotB);
    tCtx.stroke();

    // Labels
    tCtx.fillStyle = '#94a3b8';
    tCtx.font = '11px sans-serif';
    tCtx.textAlign = 'center';
    tCtx.fillText('Time (t)', plotL + plotW / 2, TIME_H - 8);

    tCtx.textAlign = 'right';
    tCtx.fillText('1.0', plotL - 6, plotT + 4);
    tCtx.fillText('0.5', plotL - 6, plotT + plotH / 2 + 4);
    tCtx.fillText('0', plotL - 6, plotB + 4);

    // Title
    tCtx.fillStyle = '#e2e8f0';
    tCtx.font = 'bold 14px sans-serif';
    tCtx.textAlign = 'left';
    tCtx.fillText('SIR Model Time Series', plotL, 20);

    // Legend
    const legendX = plotR - 160;
    const legendY = plotT + 14;
    const legendItems = [
      { label: 'S(t) Susceptible', color: '#3b82f6' },
      { label: 'I(t) Infected', color: '#ef4444' },
      { label: 'R(t) Recovered', color: '#22c55e' },
    ];
    legendItems.forEach((item, i) => {
      tCtx.fillStyle = item.color;
      tCtx.fillRect(legendX, legendY + i * 18, 12, 12);
      tCtx.fillStyle = '#94a3b8';
      tCtx.font = '11px sans-serif';
      tCtx.textAlign = 'left';
      tCtx.fillText(item.label, legendX + 16, legendY + i * 18 + 10);
    });

    // R0 and peak info
    tCtx.fillStyle = R0 > 1 ? '#ef4444' : '#22c55e';
    tCtx.font = 'bold 12px monospace';
    tCtx.textAlign = 'right';
    tCtx.fillText(`R0 = ${R0.toFixed(2)}`, plotR, 20);
    tCtx.fillStyle = '#94a3b8';
    tCtx.font = '11px monospace';
    if (R0 > 1) {
      tCtx.fillText(`Peak: ${(maxI * 100).toFixed(1)}% at t=${peakTime.toFixed(1)}`, plotR, 36);
    } else {
      tCtx.fillText('No epidemic (R0 < 1)', plotR, 36);
    }

    // === PHASE PORTRAIT ===
    const pPad = 50;
    const ppL = pPad;
    const ppR = PHASE_W - 20;
    const ppT = 40;
    const ppB = PHASE_H - 40;
    const ppW = ppR - ppL;
    const ppH = ppB - ppT;

    pCtx.fillStyle = '#0a0a1a';
    pCtx.fillRect(0, 0, PHASE_W, PHASE_H);

    const glow2 = pCtx.createRadialGradient(PHASE_W / 2, PHASE_H / 2, 0, PHASE_W / 2, PHASE_H / 2, 200);
    glow2.addColorStop(0, 'rgba(14, 165, 233, 0.03)');
    glow2.addColorStop(1, 'rgba(10, 10, 26, 0)');
    pCtx.fillStyle = glow2;
    pCtx.fillRect(0, 0, PHASE_W, PHASE_H);

    // Grid
    pCtx.strokeStyle = '#1a1a3a';
    pCtx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = ppT + (ppH / 4) * i;
      const x = ppL + (ppW / 4) * i;
      pCtx.beginPath();
      pCtx.moveTo(ppL, y);
      pCtx.lineTo(ppR, y);
      pCtx.stroke();
      pCtx.beginPath();
      pCtx.moveTo(x, ppT);
      pCtx.lineTo(x, ppB);
      pCtx.stroke();
    }

    // Axes
    pCtx.strokeStyle = '#475569';
    pCtx.lineWidth = 1;
    pCtx.beginPath();
    pCtx.moveTo(ppL, ppT);
    pCtx.lineTo(ppL, ppB);
    pCtx.lineTo(ppR, ppB);
    pCtx.stroke();

    // Nullcline: S = gamma/beta (vertical dashed line where dI/dt = 0)
    if (R0 > 1) {
      const nullS = gamma / beta;
      const nullX = ppL + nullS * ppW;
      pCtx.strokeStyle = '#f59e0b';
      pCtx.lineWidth = 1;
      pCtx.setLineDash([4, 4]);
      pCtx.beginPath();
      pCtx.moveTo(nullX, ppT);
      pCtx.lineTo(nullX, ppB);
      pCtx.stroke();
      pCtx.setLineDash([]);

      pCtx.fillStyle = '#f59e0b';
      pCtx.font = '10px sans-serif';
      pCtx.textAlign = 'center';
      pCtx.fillText(`S = ${nullS.toFixed(2)}`, nullX, ppT - 4);
    }

    // Phase trajectory
    pCtx.beginPath();
    pCtx.strokeStyle = '#06b6d4';
    pCtx.lineWidth = 2.5;
    for (let i = 0; i < data.length; i++) {
      const px = ppL + data[i].S * ppW;
      const py = ppB - data[i].I * ppH;
      if (i === 0) pCtx.moveTo(px, py);
      else pCtx.lineTo(px, py);
    }
    pCtx.stroke();

    // Start point
    const startX = ppL + data[0].S * ppW;
    const startY = ppB - data[0].I * ppH;
    pCtx.beginPath();
    pCtx.arc(startX, startY, 5, 0, Math.PI * 2);
    pCtx.fillStyle = '#22d3ee';
    pCtx.fill();

    // End point
    const endPt = data[data.length - 1];
    const endX = ppL + endPt.S * ppW;
    const endY = ppB - endPt.I * ppH;
    pCtx.beginPath();
    pCtx.arc(endX, endY, 4, 0, Math.PI * 2);
    pCtx.fillStyle = '#ef4444';
    pCtx.fill();

    // Labels
    pCtx.fillStyle = '#94a3b8';
    pCtx.font = '11px sans-serif';
    pCtx.textAlign = 'center';
    pCtx.fillText('S (Susceptible)', ppL + ppW / 2, PHASE_H - 8);
    pCtx.save();
    pCtx.translate(12, ppT + ppH / 2);
    pCtx.rotate(-Math.PI / 2);
    pCtx.fillText('I (Infected)', 0, 0);
    pCtx.restore();

    pCtx.textAlign = 'right';
    pCtx.fillText('1', ppL - 4, ppT + 4);
    pCtx.textAlign = 'center';
    pCtx.fillText('1', ppR, ppB + 16);
    pCtx.fillText('0', ppL, ppB + 16);

    // Title
    pCtx.fillStyle = '#e2e8f0';
    pCtx.font = 'bold 14px sans-serif';
    pCtx.textAlign = 'left';
    pCtx.fillText('S-I Phase Portrait', ppL, 20);
  }, [beta, gamma, solveSIR]);

  const R0 = beta / gamma;

  return (
    <div>
      <div className="flex flex-wrap gap-4 justify-center">
        <canvas
          ref={timeCanvasRef}
          width={TIME_W}
          height={TIME_H}
          className="rounded-lg"
          style={{ maxWidth: '100%' }}
        />
        <canvas
          ref={phaseCanvasRef}
          width={PHASE_W}
          height={PHASE_H}
          className="rounded-lg"
          style={{ maxWidth: '100%' }}
        />
      </div>
      <div className="mt-3 border border-border rounded-lg p-4 bg-white dark:bg-gray-800/50">
        <div className="flex flex-wrap gap-6 mb-3">
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Infection rate <em>&beta;</em> = {beta.toFixed(2)}
            </span>
            <RangeInput
              min={0.1}
              max={1.0}
              step={0.01}
              value={beta}
              onChange={(e) => setBeta(parseFloat(e.target.value))}
              className="w-40"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-foreground/80">
            <span>
              Recovery rate <em>&gamma;</em> = {gamma.toFixed(2)}
            </span>
            <RangeInput
              min={0.05}
              max={0.5}
              step={0.01}
              value={gamma}
              onChange={(e) => setGamma(parseFloat(e.target.value))}
              className="w-40"
            />
          </label>
        </div>
        <div className="text-sm text-foreground/80">
          <span className="font-mono">
            R<sub>0</sub> = &beta;/&gamma; ={' '}
            <span className={R0 > 1 ? 'text-red-400 font-bold' : 'text-green-400 font-bold'}>
              {R0.toFixed(2)}
            </span>
          </span>
          {R0 > 1 ? (
            <span className="ml-3 text-red-400">Epidemic spreads (R<sub>0</sub> &gt; 1)</span>
          ) : (
            <span className="ml-3 text-green-400">Disease dies out (R<sub>0</sub> &le; 1)</span>
          )}
        </div>
      </div>
    </div>
  );
}

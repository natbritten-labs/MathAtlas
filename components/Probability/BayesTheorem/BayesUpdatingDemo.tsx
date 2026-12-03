'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function BayesUpdatingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [priorAlpha, setPriorAlpha] = useState(1);
  const [priorBeta, setPriorBeta] = useState(1);
  const [observations, setObservations] = useState<boolean[]>([]);

  const W = 700;
  const H = 400;
  const pad = { top: 35, bottom: 40, left: 50, right: 30 };

  function betaPDF(x: number, a: number, b: number): number {
    if (x <= 0 || x >= 1) return 0;
    const lnB = gammaLn(a) + gammaLn(b) - gammaLn(a + b);
    return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lnB);
  }

  function gammaLn(z: number): number {
    const g = 7;
    const c = [
      0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - gammaLn(1 - z);
    z -= 1;
    let x = c[0];
    for (let i = 1; i < g + 2; i++) x += c[i] / (z + i);
    const t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const successes = observations.filter((o) => o).length;
    const failures = observations.length - successes;

    const postAlpha = priorAlpha + successes;
    const postBeta = priorBeta + failures;

    // Compute curves
    const numPoints = 300;
    const priorCurve: { x: number; y: number }[] = [];
    const postCurve: { x: number; y: number }[] = [];
    let yMax = 0.1;

    for (let i = 0; i <= numPoints; i++) {
      const x = i / numPoints;
      const pY = betaPDF(x, priorAlpha, priorBeta);
      const qY = betaPDF(x, postAlpha, postBeta);
      priorCurve.push({ x, y: isFinite(pY) ? pY : 0 });
      postCurve.push({ x, y: isFinite(qY) ? qY : 0 });
      if (isFinite(pY)) yMax = Math.max(yMax, pY);
      if (isFinite(qY)) yMax = Math.max(yMax, qY);
    }
    yMax *= 1.1;

    const toX = (x: number) => pad.left + x * plotW;
    const toY = (y: number) => pad.top + plotH - (y / yMax) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= 1; x += 0.1) {
      ctx.beginPath();
      ctx.moveTo(toX(x), pad.top);
      ctx.lineTo(toX(x), H - pad.bottom);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.lineTo(W - pad.right, H - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= 1; x += 0.2) {
      ctx.fillText(x.toFixed(1), toX(x), H - pad.bottom + 14);
    }
    ctx.fillText('\u03B8 (true probability)', W / 2, H - 8);

    // Prior curve
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < priorCurve.length; i++) {
      const pt = priorCurve[i];
      if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
      else ctx.lineTo(toX(pt.x), toY(pt.y));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Posterior filled area
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    for (const pt of postCurve) ctx.lineTo(toX(pt.x), toY(pt.y));
    ctx.lineTo(toX(1), toY(0));
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, pad.top, 0, H - pad.bottom);
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.35)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Posterior line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < postCurve.length; i++) {
      const pt = postCurve[i];
      if (i === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
      else ctx.lineTo(toX(pt.x), toY(pt.y));
    }
    ctx.stroke();

    // Legend
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left + 10, pad.top + 15);
    ctx.lineTo(pad.left + 30, pad.top + 15);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Prior: Beta(${priorAlpha}, ${priorBeta})`, pad.left + 34, pad.top + 18);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad.left + 10, pad.top + 30);
    ctx.lineTo(pad.left + 30, pad.top + 30);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`Posterior: Beta(${postAlpha.toFixed(0)}, ${postBeta.toFixed(0)})`, pad.left + 34, pad.top + 33);

    // Stats
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    const postMean = postAlpha / (postAlpha + postBeta);
    ctx.fillText(
      `Observations: ${observations.length} (${successes} success, ${failures} fail) | Posterior mean: ${postMean.toFixed(3)}`,
      W / 2, 22,
    );
  }, [priorAlpha, priorBeta, observations]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  const observe = useCallback((success: boolean) => {
    setObservations((prev) => [...prev, success]);
  }, []);

  const observeBatch = useCallback((n: number, trueP: number) => {
    const batch: boolean[] = [];
    for (let i = 0; i < n; i++) batch.push(Math.random() < trueP);
    setObservations((prev) => [...prev, ...batch]);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Prior &alpha;: {priorAlpha}
            </label>
            <RangeInput
              min={0.5}
              max={10}
              step={0.5}
              value={priorAlpha}
              onChange={(e) => { setPriorAlpha(Number(e.target.value)); setObservations([]); }}
              className="w-24"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Prior &beta;: {priorBeta}
            </label>
            <RangeInput
              min={0.5}
              max={10}
              step={0.5}
              value={priorBeta}
              onChange={(e) => { setPriorBeta(Number(e.target.value)); setObservations([]); }}
              className="w-24"
            />
          </div>
          <ActionButton primary tone="emerald" size="default" onClick={() => observe(true)}>
            Success
          </ActionButton>
          <ActionButton primary tone="rose" size="default" onClick={() => observe(false)}>
            Failure
          </ActionButton>
          <ActionButton primary size="default" onClick={() => observeBatch(20, 0.7)}>
            +20 (p=0.7)
          </ActionButton>
          <ActionButton primary size="default" onClick={() => observeBatch(100, 0.7)}>
            +100 (p=0.7)
          </ActionButton>
          <ActionButton onClick={() => setObservations([])} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Start with a Beta prior (dashed), then click Success/Failure to add observations.
          Watch the posterior (solid amber) sharpen and shift toward the true proportion.
          The posterior is always Beta(&alpha; + successes, &beta; + failures).
        </p>
      </div>
    </div>
  );
}

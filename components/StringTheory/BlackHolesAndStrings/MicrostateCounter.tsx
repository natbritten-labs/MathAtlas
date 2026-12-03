'use client';

import React, { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Microstate Counter (Strominger–Vafa)
// ---------------------------------------------------------------------------
// An extremal black hole in string theory is a bound state of D1-branes,
// D5-branes, and momentum (charges Q1, Q5, n). Its microstates are states of
// an effective 2D theory with central charge c = 6 Q1 Q5 at level n. Here we
// count states of c free bosonic oscillators EXACTLY (a didactic stand-in
// for the D1–D5 CFT with the same leading entropy) and compare ln(count)
// against the Bekenstein–Hawking horizon prediction
// A/4 = 2 pi sqrt(Q1 Q5 n). As the charges grow, they converge.
// ---------------------------------------------------------------------------

const N_MAX = 100;

// ln of the number of states of c free bosonic oscillators at level n,
// i.e. coefficients of prod_k (1 - q^k)^(-c).
function computeLnCounts(c: number): number[] {
  const d = new Array<number>(N_MAX + 1).fill(0);
  d[0] = 1;
  for (let k = 1; k <= N_MAX; k++) {
    for (let rep = 0; rep < c; rep++) {
      for (let j = k; j <= N_MAX; j++) {
        d[j] += d[j - k];
      }
    }
  }
  return d.map((v) => (v > 0 ? Math.log(v) : 0));
}

function bekensteinHawking(q1: number, q5: number, n: number): number {
  return 2 * Math.PI * Math.sqrt(q1 * q5 * n);
}

export function MicrostateCounter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [q1, setQ1] = useState(2);
  const [q5, setQ5] = useState(2);
  const [n, setN] = useState(40);

  const lnCounts = useMemo(() => computeLnCounts(6 * q1 * q5), [q1, q5]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 400;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const pad = { top: 34, right: 24, bottom: 44, left: 60 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const yMax = Math.max(bekensteinHawking(q1, q5, N_MAX), lnCounts[N_MAX]) * 1.08;
    const toX = (nv: number) => pad.left + (nv / N_MAX) * plotW;
    const toY = (s: number) => pad.top + plotH - (s / yMax) * plotH;

    // Axes and gridlines
    ctx.strokeStyle = '#1e1e3a';
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const sv = (i / 4) * yMax;
      const y = toY(sv);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();
      ctx.fillText(sv.toFixed(0), pad.left - 6, y + 3);
    }
    ctx.strokeStyle = '#374151';
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(w - pad.right, pad.top + plotH);
    ctx.stroke();

    // Bekenstein–Hawking curve (dashed amber)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 1; i <= N_MAX; i++) {
      const px = toX(i);
      const py = toY(bekensteinHawking(q1, q5, i));
      if (i === 1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Exact microstate count (solid indigo)
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i <= N_MAX; i++) {
      const px = toX(i);
      const py = toY(lnCounts[i]);
      if (i === 1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Marker at the selected n
    const mx = toX(n);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, pad.top);
    ctx.lineTo(mx, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(mx, toY(lnCounts[n]), 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(mx, toY(bekensteinHawking(q1, q5, n)), 4, 0, Math.PI * 2);
    ctx.fill();

    // Legend and labels
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#818cf8';
    ctx.fillText('ln(microstate count) — exact state counting', pad.left + 10, pad.top + 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Horizon area / 4 = 2π√(Q₁Q₅n) — gravity prediction', pad.left + 10, pad.top + 30);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('momentum charge n', pad.left + plotW / 2, h - 10);
    ctx.save();
    ctx.translate(16, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('entropy S', 0, 0);
    ctx.restore();
  }, [q1, q5, n, lnCounts]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  const lnOmega = lnCounts[n];
  const sBH = bekensteinHawking(q1, q5, n);
  const ratio = sBH > 0 ? lnOmega / sBH : 0;

  const chargeSlider = (
    label: string,
    value: number,
    setter: (v: number) => void,
    max: number,
  ) => (
    <div>
      <label className="block text-sm font-medium text-foreground/80 mb-1">
        {label}: {value}
      </label>
      <RangeInput
        min={1}
        max={max}
        step={1}
        value={value}
        onChange={(e) => setter(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 400 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {chargeSlider('D1-branes Q₁', q1, setQ1, 5)}
          {chargeSlider('D5-branes Q₅', q5, setQ5, 5)}
          {chargeSlider('Momentum n', n, setN, N_MAX)}
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">ln &Omega; (state count)</span>
            <span className="text-indigo-500 dark:text-indigo-400">{lnOmega.toFixed(1)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">A/4 (horizon)</span>
            <span className="text-amber-600 dark:text-amber-400">{sBH.toFixed(1)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Agreement</span>
            <span className="text-foreground">{(ratio * 100).toFixed(1)}%</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          The exact count uses c = 6Q₁Q₅ free bosonic oscillators at level n — a didactic
          stand-in for the D1–D5 brane CFT, which has the same leading-order entropy. Push
          the charges up and watch the microscopic count (indigo) hug the gravitational
          horizon-area prediction (amber): the agreement percentage climbs toward 100% as
          the black hole gets large, exactly the regime where Strominger and Vafa proved
          the match. Finite-size corrections are why the curves differ at small charges.
        </p>
      </div>
    </div>
  );
}

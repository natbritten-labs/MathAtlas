'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function IdealVisualizerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(3);
  const [m, setM] = useState(6);
  const [showM, setShowM] = useState(false);
  const [animK, setAnimK] = useState<number | null>(null);
  const [animElem, setAnimElem] = useState<number | null>(null);
  const [animResult, setAnimResult] = useState<number | null>(null);
  const W = 700;
  const H = 280;

  const rangeMin = -30;
  const rangeMax = 30;

  const toX = useCallback((val: number) => {
    const padding = 40;
    return padding + ((val - rangeMin) / (rangeMax - rangeMin)) * (W - padding * 2);
  }, [W]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const lineY = 100;
    const lineYm = showM ? 180 : lineY;

    // Number line for (n)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toX(rangeMin), lineY);
    ctx.lineTo(toX(rangeMax), lineY);
    ctx.stroke();

    // Ticks
    for (let v = rangeMin; v <= rangeMax; v++) {
      const x = toX(v);
      const isTick = v % 5 === 0;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = isTick ? 1 : 0.5;
      ctx.beginPath();
      ctx.moveTo(x, lineY - (isTick ? 6 : 3));
      ctx.lineTo(x, lineY + (isTick ? 6 : 3));
      ctx.stroke();
      if (isTick) {
        ctx.fillStyle = '#64748b';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(v), x, lineY + 18);
      }
    }

    // Ideal (n) elements
    ctx.fillStyle = '#10b981';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`(${n}) = multiples of ${n}`, toX(0), lineY - 30);
    for (let v = rangeMin; v <= rangeMax; v++) {
      if (v % n === 0) {
        const x = toX(v);
        ctx.beginPath();
        ctx.arc(x, lineY, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();
      }
    }

    // Second ideal (m)
    if (showM) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(toX(rangeMin), lineYm);
      ctx.lineTo(toX(rangeMax), lineYm);
      ctx.stroke();

      for (let v = rangeMin; v <= rangeMax; v++) {
        const x = toX(v);
        const isTick = v % 5 === 0;
        if (isTick) {
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, lineYm - 6);
          ctx.lineTo(x, lineYm + 6);
          ctx.stroke();
        }
      }

      ctx.fillStyle = '#8b5cf6';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`(${m}) = multiples of ${m}`, toX(0), lineYm - 30);
      for (let v = rangeMin; v <= rangeMax; v++) {
        if (v % m === 0) {
          const x = toX(v);
          ctx.beginPath();
          ctx.arc(x, lineYm, 5, 0, Math.PI * 2);
          ctx.fillStyle = '#8b5cf6';
          ctx.fill();
        }
      }

      // Containment info
      const nDivM = m % n === 0;
      const mDivN = n % m === 0;
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      const infoY = 240;
      if (nDivM) {
        ctx.fillText(`${n} divides ${m}, so (${m}) \u2286 (${n})`, W / 2, infoY);
      } else if (mDivN) {
        ctx.fillText(`${m} divides ${n}, so (${n}) \u2286 (${m})`, W / 2, infoY);
      } else {
        ctx.fillText(`Neither ideal contains the other`, W / 2, infoY);
      }
    }

    // Animation highlight
    if (animK !== null && animElem !== null && animResult !== null) {
      const rx = toX(animResult);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, lineY, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${animK} \u00d7 ${animElem} = ${animResult} \u2208 (${n})`, rx, lineY - 20);
    }
  }, [n, m, showM, toX, W, H, animK, animElem, animResult]);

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
  }, [draw, W, H]);

  const handleAbsorb = useCallback(() => {
    const k = Math.floor(Math.random() * 19) - 9;
    const multiples = [];
    for (let v = rangeMin; v <= rangeMax; v++) {
      if (v % n === 0 && v !== 0) multiples.push(v);
    }
    const elem = multiples[Math.floor(Math.random() * multiples.length)];
    const result = k * elem;
    setAnimK(k);
    setAnimElem(elem);
    setAnimResult(result);
    setTimeout(() => { setAnimK(null); setAnimElem(null); setAnimResult(null); }, 2500);
  }, [n]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span className="font-medium">n =</span>
            <RangeInput
              min={2}
              max={12}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="w-28"
            />
            <span className="font-mono w-4">{n}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input type="checkbox" checked={showM} onChange={(e) => setShowM(e.target.checked)}
              className="accent-purple-500" />
            <span>Show (m)</span>
          </label>
          {showM && (
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <span className="font-medium">m =</span>
              <RangeInput
                min={2}
                max={12}
                value={m}
                onChange={(e) => setM(Number(e.target.value))}
                className="w-28"
              />
              <span className="font-mono w-4">{m}</span>
            </label>
          )}
          <ActionButton primary size="default" onClick={handleAbsorb}>
            Absorption
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Ideals absorb multiplication: for any k in Z and a in (n), the product ka is still in (n).
        </p>
      </div>
    </div>
  );
}

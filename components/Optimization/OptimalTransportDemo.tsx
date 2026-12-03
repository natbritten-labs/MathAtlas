'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const SOURCE = [0.3, 0.2, 0.15, 0.25, 0.1];
const TARGET = [0.1, 0.15, 0.35, 0.2, 0.2];

type Plan = number[][]; // plan[i][j] = mass from source i to target j

function computeCost(plan: Plan): number {
  let cost = 0;
  for (let i = 0; i < SOURCE.length; i++) {
    for (let j = 0; j < TARGET.length; j++) {
      if (plan[i][j] > 1e-8) {
        cost += plan[i][j] * Math.abs(i - j);
      }
    }
  }
  return cost;
}

function nearestPlan(): Plan {
  const remaining = [...SOURCE];
  const need = [...TARGET];
  const plan: Plan = SOURCE.map(() => TARGET.map(() => 0));
  for (let i = 0; i < SOURCE.length; i++) {
    // Sort targets by distance from i
    const order = TARGET.map((_, j) => j).sort((a, b) => Math.abs(i - a) - Math.abs(i - b));
    for (const j of order) {
      if (remaining[i] <= 0) break;
      const send = Math.min(remaining[i], need[j]);
      plan[i][j] = send;
      remaining[i] -= send;
      need[j] -= send;
    }
  }
  return plan;
}

function spreadPlan(): Plan {
  const plan: Plan = SOURCE.map(() => TARGET.map(() => 0));
  for (let i = 0; i < SOURCE.length; i++) {
    const totalTarget = TARGET.reduce((a, b) => a + b, 0);
    for (let j = 0; j < TARGET.length; j++) {
      plan[i][j] = SOURCE[i] * (TARGET[j] / totalTarget);
    }
  }
  return plan;
}

function optimalPlan(): Plan {
  // For 1D histograms, optimal transport matches cumulative distributions
  const plan: Plan = SOURCE.map(() => TARGET.map(() => 0));
  const srcCum: number[] = [];
  const tgtCum: number[] = [];
  let s = 0;
  for (const v of SOURCE) { s += v; srcCum.push(s); }
  s = 0;
  for (const v of TARGET) { s += v; tgtCum.push(s); }

  let si = 0, ti = 0;
  let srcRemain = SOURCE[0], tgtRemain = TARGET[0];
  while (si < SOURCE.length && ti < TARGET.length) {
    const transfer = Math.min(srcRemain, tgtRemain);
    plan[si][ti] = transfer;
    srcRemain -= transfer;
    tgtRemain -= transfer;
    if (srcRemain < 1e-10 && si < SOURCE.length - 1) { si++; srcRemain = SOURCE[si]; }
    if (tgtRemain < 1e-10 && ti < TARGET.length - 1) { ti++; tgtRemain = TARGET[ti]; }
    if (srcRemain < 1e-10 && tgtRemain < 1e-10) { si++; ti++; srcRemain = si < SOURCE.length ? SOURCE[si] : 0; tgtRemain = ti < TARGET.length ? TARGET[ti] : 0; }
  }
  return plan;
}

const PLANS: { label: string; fn: () => Plan }[] = [
  { label: 'Nearest', fn: nearestPlan },
  { label: 'Spread', fn: spreadPlan },
  { label: 'Optimal', fn: optimalPlan },
];

const ARROW_COLORS = ['#6366f1', '#818cf8', '#a78bfa', '#c084fc', '#e879f9'];

export function OptimalTransportDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [planIdx, setPlanIdx] = useState(2);

  const currentPlan = useMemo(() => PLANS[planIdx].fn(), [planIdx]);
  const cost = useMemo(() => computeCost(currentPlan), [currentPlan]);
  const allCosts = useMemo(() => PLANS.map(p => computeCost(p.fn())), []);

  const W = 700, H = 420;
  const barW = 60, gap = 30;
  const srcY = 60, tgtY = 300, barH = 80;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const totalW = SOURCE.length * barW + (SOURCE.length - 1) * gap;
    const startX = (W - totalW) / 2;

    // Draw source bars
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Source Distribution', W / 2, srcY - 20);

    for (let i = 0; i < SOURCE.length; i++) {
      const x = startX + i * (barW + gap);
      const h = SOURCE[i] * barH * 2.5;
      ctx.fillStyle = ARROW_COLORS[i];
      ctx.fillRect(x, srcY + barH - h, barW, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, srcY + barH - h, barW, h);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(SOURCE[i] * 100).toFixed(0)}%`, x + barW / 2, srcY + barH + 14);
      ctx.fillText(`S${i + 1}`, x + barW / 2, srcY - 4);
    }

    // Draw target bars
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Target Distribution', W / 2, tgtY - 16);

    for (let j = 0; j < TARGET.length; j++) {
      const x = startX + j * (barW + gap);
      const h = TARGET[j] * barH * 2.5;
      ctx.fillStyle = 'rgba(99, 102, 241, 0.4)';
      ctx.fillRect(x, tgtY, barW, h);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, tgtY, barW, h);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(TARGET[j] * 100).toFixed(0)}%`, x + barW / 2, tgtY + h + 14);
      ctx.fillText(`T${j + 1}`, x + barW / 2, tgtY + h + 28);
    }

    // Draw transport arrows
    const arrowRegionTop = srcY + barH + 20;
    const arrowRegionBot = tgtY - 20;

    for (let i = 0; i < SOURCE.length; i++) {
      for (let j = 0; j < TARGET.length; j++) {
        const mass = currentPlan[i][j];
        if (mass < 0.005) continue;
        const sx = startX + i * (barW + gap) + barW / 2;
        const sy = arrowRegionTop;
        const tx = startX + j * (barW + gap) + barW / 2;
        const ty = arrowRegionBot;

        const thickness = Math.max(1, mass * 30);
        ctx.strokeStyle = ARROW_COLORS[i];
        ctx.globalAlpha = 0.6 + mass * 1.5;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        // Curved arrow
        const cpx = (sx + tx) / 2;
        const cpy = (sy + ty) / 2 + (i - j) * 8;
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cpx, cpy, tx, ty);
        ctx.stroke();

        // Arrow head
        const angle = Math.atan2(ty - cpy, tx - cpx);
        const headLen = 8;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - headLen * Math.cos(angle - 0.4), ty - headLen * Math.sin(angle - 0.4));
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - headLen * Math.cos(angle + 0.4), ty - headLen * Math.sin(angle + 0.4));
        ctx.stroke();

        // Mass label
        ctx.globalAlpha = 1;
        ctx.fillStyle = ARROW_COLORS[i];
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        if (mass >= 0.03) {
          ctx.fillText((mass * 100).toFixed(0) + '%', cpx + (i - j) * 4, cpy - 4);
        }
      }
    }
    ctx.globalAlpha = 1;

    // Title and cost
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Optimal Transport — Minimize Total Cost', W / 2, 20);

    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`Cost = \u03A3(distance \u00D7 mass) = ${cost.toFixed(3)}`, 12, H - 12);

    // Cost comparison
    ctx.textAlign = 'right';
    ctx.font = '11px monospace';
    for (let p = 0; p < PLANS.length; p++) {
      const c = allCosts[p];
      ctx.fillStyle = p === planIdx ? '#a5b4fc' : '#64748b';
      ctx.fillText(`${PLANS[p].label}: ${c.toFixed(3)}`, W - 12, H - 40 + p * 16);
    }
  }, [currentPlan, cost, planIdx, allCosts]);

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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {PLANS.map((p, i) => (
            <ToggleButton
              pressed={i === planIdx}
              onPressedChange={() => setPlanIdx(i)}
              size="default"
              key={p.label}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Compare transport plans: Nearest greedily matches nearby bins, Spread distributes evenly, and Optimal minimizes total distance times mass moved.
        </p>
      </div>
    </div>
  );
}

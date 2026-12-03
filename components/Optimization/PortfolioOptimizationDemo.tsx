'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Asset { name: string; ret: number; risk: number; color: string }

const ASSETS: Asset[] = [
  { name: 'Bonds', ret: 0.04, risk: 0.05, color: '#60a5fa' },
  { name: 'Large Cap', ret: 0.10, risk: 0.15, color: '#6366f1' },
  { name: 'Small Cap', ret: 0.13, risk: 0.22, color: '#a78bfa' },
  { name: 'Intl Equity', ret: 0.09, risk: 0.18, color: '#818cf8' },
  { name: 'Commodities', ret: 0.07, risk: 0.20, color: '#c4b5fd' },
];

const CORRELATIONS = [
  [1.00, 0.20, 0.15, 0.10, 0.05],
  [0.20, 1.00, 0.70, 0.60, 0.30],
  [0.15, 0.70, 1.00, 0.50, 0.25],
  [0.10, 0.60, 0.50, 1.00, 0.35],
  [0.05, 0.30, 0.25, 0.35, 1.00],
];

function portfolioStats(weights: number[]): { ret: number; risk: number } {
  let ret = 0;
  for (let i = 0; i < ASSETS.length; i++) ret += weights[i] * ASSETS[i].ret;
  let variance = 0;
  for (let i = 0; i < ASSETS.length; i++) {
    for (let j = 0; j < ASSETS.length; j++) {
      variance += weights[i] * weights[j] * ASSETS[i].risk * ASSETS[j].risk * CORRELATIONS[i][j];
    }
  }
  return { ret, risk: Math.sqrt(Math.max(0, variance)) };
}

function generateFrontier(): { ret: number; risk: number; weights: number[] }[] {
  const points: { ret: number; risk: number; weights: number[] }[] = [];
  const steps = 50;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    // Sweep from min-variance toward max-return using parametric weighting
    const targetRet = 0.04 + t * 0.09;
    let bestWeights = [1, 0, 0, 0, 0];
    let bestRisk = Infinity;
    // Simple grid search over weight combinations
    const res = 10;
    for (let a = 0; a <= res; a++) {
      for (let b = 0; b <= res - a; b++) {
        for (let c = 0; c <= res - a - b; c++) {
          for (let d = 0; d <= res - a - b - c; d++) {
            const e = res - a - b - c - d;
            const w = [a / res, b / res, c / res, d / res, e / res];
            const stats = portfolioStats(w);
            if (Math.abs(stats.ret - targetRet) < 0.012 && stats.risk < bestRisk) {
              bestRisk = stats.risk;
              bestWeights = w;
            }
          }
        }
      }
    }
    const stats = portfolioStats(bestWeights);
    points.push({ ret: stats.ret, risk: stats.risk, weights: bestWeights });
  }
  // Filter to keep only efficient (upper) frontier
  const filtered = points.filter((p, i) => {
    return !points.some((q, j) => j !== i && q.ret >= p.ret && q.risk < p.risk);
  });
  filtered.sort((a, b) => a.risk - b.risk);
  return filtered;
}

export function PortfolioOptimizationDemo() {
  const [riskTolerance, setRiskTolerance] = useState(0.5);

  const frontier = useMemo(() => generateFrontier(), []);

  const selectedIdx = useMemo(() => {
    const idx = Math.round(riskTolerance * (frontier.length - 1));
    return Math.max(0, Math.min(frontier.length - 1, idx));
  }, [riskTolerance, frontier]);

  const selected = frontier[selectedIdx];

  const minVarIdx = useMemo(() => {
    let minIdx = 0;
    for (let i = 1; i < frontier.length; i++) {
      if (frontier[i].risk < frontier[minIdx].risk) minIdx = i;
    }
    return minIdx;
  }, [frontier]);

  const maxSharpeIdx = useMemo(() => {
    const rf = 0.02;
    let bestIdx = 0, bestSharpe = -Infinity;
    for (let i = 0; i < frontier.length; i++) {
      const sharpe = frontier[i].risk > 0 ? (frontier[i].ret - rf) / frontier[i].risk : 0;
      if (sharpe > bestSharpe) { bestSharpe = sharpe; bestIdx = i; }
    }
    return bestIdx;
  }, [frontier]);

  const handleSlider = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setRiskTolerance(parseFloat(e.target.value));
  }, []);

  // SVG dimensions
  const svgW = 700, plotH = 280, barH = 100, totalH = plotH + barH + 20;
  const pad = { l: 60, r: 20, t: 30, b: 40 };
  const riskMin = 0, riskMax = 0.28, retMin = 0.02, retMax = 0.16;

  const toX = (risk: number) => pad.l + ((risk - riskMin) / (riskMax - riskMin)) * (svgW - pad.l - pad.r);
  const toY = (ret: number) => pad.t + ((retMax - ret) / (retMax - retMin)) * (plotH - pad.t - pad.b);

  const frontierPath = useMemo(() => {
    return frontier.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p.risk).toFixed(1)},${toY(p.ret).toFixed(1)}`).join(' ');
  }, [frontier]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${totalH}`} className="w-full" style={{ maxWidth: svgW }}>
        <rect width={svgW} height={totalH} fill="#0a0a1a" />

        {/* Grid */}
        {[0.05, 0.10, 0.15, 0.20, 0.25].map(r => (
          <line key={`gr${r}`} x1={toX(r)} y1={pad.t} x2={toX(r)} y2={plotH - pad.b} stroke="#1a1a2e" strokeWidth={0.5} />
        ))}
        {[0.04, 0.06, 0.08, 0.10, 0.12, 0.14].map(r => (
          <line key={`gy${r}`} x1={pad.l} y1={toY(r)} x2={svgW - pad.r} y2={toY(r)} stroke="#1a1a2e" strokeWidth={0.5} />
        ))}

        {/* Axes */}
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={plotH - pad.b} stroke="#334155" />
        <line x1={pad.l} y1={plotH - pad.b} x2={svgW - pad.r} y2={plotH - pad.b} stroke="#334155" />
        {[0.05, 0.10, 0.15, 0.20, 0.25].map(r => (
          <text key={`xl${r}`} x={toX(r)} y={plotH - pad.b + 16} fill="#6b7280" fontSize={10} textAnchor="middle" fontFamily="monospace">{(r * 100).toFixed(0)}%</text>
        ))}
        {[0.04, 0.06, 0.08, 0.10, 0.12, 0.14].map(r => (
          <text key={`yl${r}`} x={pad.l - 8} y={toY(r) + 3} fill="#6b7280" fontSize={10} textAnchor="end" fontFamily="monospace">{(r * 100).toFixed(0)}%</text>
        ))}
        <text x={svgW / 2} y={plotH - 2} fill="#6b7280" fontSize={11} textAnchor="middle">Risk (Std Dev)</text>
        <text x={14} y={plotH / 2} fill="#6b7280" fontSize={11} textAnchor="middle" transform={`rotate(-90,14,${plotH / 2})`}>Expected Return</text>

        {/* Efficient frontier */}
        <path d={frontierPath} fill="none" stroke="#6366f1" strokeWidth={2.5} />

        {/* Asset dots */}
        {ASSETS.map(a => (
          <g key={a.name}>
            <circle cx={toX(a.risk)} cy={toY(a.ret)} r={5} fill={a.color} />
            <text x={toX(a.risk) + 8} y={toY(a.ret) + 4} fill="#94a3b8" fontSize={10}>{a.name}</text>
          </g>
        ))}

        {/* Min variance */}
        <circle cx={toX(frontier[minVarIdx].risk)} cy={toY(frontier[minVarIdx].ret)} r={6} fill="none" stroke="#22c55e" strokeWidth={2} />
        <text x={toX(frontier[minVarIdx].risk) + 10} y={toY(frontier[minVarIdx].ret) - 4} fill="#22c55e" fontSize={10}>Min Variance</text>

        {/* Max Sharpe */}
        <circle cx={toX(frontier[maxSharpeIdx].risk)} cy={toY(frontier[maxSharpeIdx].ret)} r={6} fill="none" stroke="#f59e0b" strokeWidth={2} />
        <text x={toX(frontier[maxSharpeIdx].risk) + 10} y={toY(frontier[maxSharpeIdx].ret) - 4} fill="#f59e0b" fontSize={10}>Max Sharpe</text>

        {/* Selected portfolio */}
        <circle cx={toX(selected.risk)} cy={toY(selected.ret)} r={7} fill="#6366f1" stroke="#ffffff" strokeWidth={2} />

        {/* Title */}
        <text x={svgW / 2} y={18} fill="#e2e8f0" fontSize={13} textAnchor="middle">Portfolio Optimization — Efficient Frontier</text>

        {/* Stats */}
        <text x={svgW - pad.r} y={18} fill="#a5b4fc" fontSize={11} textAnchor="end" fontFamily="monospace">
          Return: {(selected.ret * 100).toFixed(1)}%  Risk: {(selected.risk * 100).toFixed(1)}%
        </text>

        {/* Weight bar chart */}
        <text x={svgW / 2} y={plotH + 14} fill="#e2e8f0" fontSize={11} textAnchor="middle">Portfolio Weights</text>
        {ASSETS.map((a, i) => {
          const barW = (svgW - pad.l - pad.r - 40) / ASSETS.length;
          const bx = pad.l + 20 + i * barW;
          const bh = selected.weights[i] * (barH - 30);
          const by = plotH + 20 + (barH - 30) - bh;
          return (
            <g key={a.name}>
              <rect x={bx + 4} y={by} width={barW - 8} height={bh} fill={a.color} rx={3} />
              <text x={bx + barW / 2} y={plotH + barH - 4} fill="#94a3b8" fontSize={9} textAnchor="middle">{a.name}</text>
              <text x={bx + barW / 2} y={by - 4} fill="#e2e8f0" fontSize={9} textAnchor="middle">{(selected.weights[i] * 100).toFixed(0)}%</text>
            </g>
          );
        })}
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <label className="text-sm text-foreground/80 whitespace-nowrap">Risk Tolerance</label>
          <RangeInput min={0} max={1} step={0.01} value={riskTolerance} onChange={handleSlider} className="flex-1" />
          <span className="text-xs text-muted-foreground w-10 text-right">{(riskTolerance * 100).toFixed(0)}%</span>
        </div>
        <p className="text-xs text-muted-foreground">
          The efficient frontier shows the best achievable risk-return tradeoff. Move the slider to explore portfolios from minimum variance to maximum return.
        </p>
      </div>
    </div>
  );
}

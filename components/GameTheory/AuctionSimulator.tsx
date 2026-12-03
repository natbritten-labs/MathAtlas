'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { runAuctionTrials, type AuctionType } from '@/lib/game-theory/auctions';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const AUCTION_TYPES: { key: AuctionType; label: string; description: string }[] = [
  { key: 'first-price', label: 'First-Price Sealed', description: 'Highest bidder wins, pays their bid' },
  { key: 'second-price', label: 'Vickrey (Second-Price)', description: 'Highest bidder wins, pays second-highest bid' },
  { key: 'english', label: 'English (Ascending)', description: 'Open ascending auction, last bidder wins' },
  { key: 'dutch', label: 'Dutch (Descending)', description: 'Price drops until someone accepts' },
];

export function AuctionSimulator({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [numBidders, setNumBidders] = useState(5);
  const [trials, setTrials] = useState(1000);
  const [results, setResults] = useState<Record<AuctionType, { mean: number; stdDev: number; revenues: number[] }> | null>(null);

  const runAll = useCallback(() => {
    const res: Record<string, { mean: number; stdDev: number; revenues: number[] }> = {};
    for (const at of AUCTION_TYPES) {
      res[at.key] = runAuctionTrials(at.key, numBidders, trials);
    }
    setResults(res as Record<AuctionType, { mean: number; stdDev: number; revenues: number[] }>);
  }, [numBidders, trials]);

  const draw = useCallback(() => {
    if (!results) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 50;
    const plotW = w - 2 * pad;
    const plotH = h - 2 * pad;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // Compute histograms
    const bins = 30;
    const allRevenues = Object.values(results).flatMap(r => r.revenues);
    const minRev = Math.min(...allRevenues);
    const maxRev = Math.max(...allRevenues);
    const range = maxRev - minRev || 1;

    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];
    let maxCount = 0;

    const histograms = AUCTION_TYPES.map((at, idx) => {
      const counts = Array(bins).fill(0);
      for (const rev of results[at.key].revenues) {
        const bin = Math.min(bins - 1, Math.floor(((rev - minRev) / range) * bins));
        counts[bin]++;
      }
      const mc = Math.max(...counts);
      if (mc > maxCount) maxCount = mc;
      return { counts, color: colors[idx] };
    });

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const x = pad + (i / 10) * plotW;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + plotH); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + plotH); ctx.lineTo(pad + plotW, pad + plotH);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#888';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Revenue', pad + plotW / 2, h - 8);

    // Draw histograms (overlapping, semi-transparent)
    const barW = plotW / bins;
    for (const [idx, hist] of histograms.entries()) {
      ctx.fillStyle = hist.color + '60'; // 37% opacity
      ctx.strokeStyle = hist.color;
      ctx.lineWidth = 1;
      for (let b = 0; b < bins; b++) {
        const barH = (hist.counts[b] / maxCount) * plotH;
        const x = pad + b * barW + idx * 1.5; // slight offset
        const y = pad + plotH - barH;
        ctx.fillRect(x, y, barW - 2, barH);
        ctx.strokeRect(x, y, barW - 2, barH);
      }
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    AUCTION_TYPES.forEach((at, i) => {
      const y = pad + 12 + i * 18;
      ctx.fillStyle = colors[i];
      ctx.fillRect(pad + 8, y - 8, 12, 12);
      ctx.fillStyle = '#ccc';
      ctx.fillText(`${at.label}: μ=${results[at.key].mean.toFixed(1)}`, pad + 26, y + 2);
    });
  }, [results]);

  useEffect(() => {
    if (!results) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 400;
    draw();
  }, [results, draw]);

  useEffect(() => {
    // Auto-run on mount
    runAll();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-6 flex-wrap">
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm text-gray-300 mb-1">Bidders: {numBidders}</label>
          <RangeInput
            min={2}
            max={20}
            value={numBidders}
            onChange={(e) => setNumBidders(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm text-gray-300 mb-1">Trials: {trials}</label>
          <RangeInput
            min={100}
            max={5000}
            step={100}
            value={trials}
            onChange={(e) => setTrials(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ActionButton primary size="default" onClick={runAll} className="mt-4">
          Run Auctions
        </ActionButton>
      </div>

      {results && (
        <canvas
          ref={canvasRef}
          className="w-full rounded-lg border border-gray-700"
          style={{ height: 400 }}
        />
      )}

      {results && (
        <div className="bg-gray-800/50 rounded-lg p-4">
          <p className="text-sm text-gray-300">
            <strong className="text-emerald-400">Revenue Equivalence Theorem:</strong> With
            risk-neutral bidders and independent private values, all four auction formats
            generate the same expected revenue. The histograms above confirm this —
            the means converge as you increase the number of trials.
          </p>
        </div>
      )}
    </div>
  );
}

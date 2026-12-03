'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

function rollDice(numDice: number): number {
  let sum = 0;
  for (let i = 0; i < numDice; i++) {
    sum += Math.floor(Math.random() * 6) + 1;
  }
  return sum;
}

function normalPDF(x: number, mean: number, std: number): number {
  if (std === 0) return 0;
  const z = (x - mean) / std;
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
}

export function DiceSumDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [numDice, setNumDice] = useState(2);
  const [histogram, setHistogram] = useState<Map<number, number>>(new Map());
  const [totalRolls, setTotalRolls] = useState(0);
  const animFrameRef = useRef<number>(0);

  const W = 700;
  const H = 500;
  const pad = { top: 40, bottom: 50, left: 55, right: 20 };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const minVal = numDice;
    const maxVal = numDice * 6;
    const numBins = maxVal - minVal + 1;
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const barW = plotW / numBins;

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const y = pad.top + (plotH * i) / 5;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
      ctx.stroke();
    }

    // Find max count for scaling
    let maxCount = 0;
    histogram.forEach((count) => {
      if (count > maxCount) maxCount = count;
    });
    if (maxCount === 0) maxCount = 1;

    // Theoretical mean and std
    const mean = numDice * 3.5;
    const variance = numDice * 35 / 12;
    const std = Math.sqrt(variance);

    // Draw histogram bars
    for (let val = minVal; val <= maxVal; val++) {
      const count = histogram.get(val) || 0;
      const barH = (count / maxCount) * plotH;
      const x = pad.left + (val - minVal) * barW;
      const y = pad.top + plotH - barH;

      // Amber/gold gradient
      const grad = ctx.createLinearGradient(x, y, x, pad.top + plotH);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y, barW - 2, barH);
    }

    // Normal overlay curve
    if (totalRolls > 0 && std > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= plotW; px++) {
        const val = minVal + (px / plotW) * (maxVal - minVal);
        const pdfVal = normalPDF(val, mean, std);
        // Scale: the histogram bar height at peak = maxCount
        // The theoretical peak of the normal at mean = normalPDF(mean, mean, std)
        // Simpler scaling: pdfVal * totalRolls / maxCount * plotH
        const barHeight = (pdfVal * totalRolls / maxCount) * plotH;
        const cy = pad.top + plotH - barHeight;

        if (cy >= pad.top && cy <= pad.top + plotH) {
          if (!started) {
            ctx.moveTo(pad.left + px, cy);
            started = true;
          } else {
            ctx.lineTo(pad.left + px, cy);
          }
        }
      }
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(W - pad.right, pad.top + plotH);
    ctx.stroke();

    // X-axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    const labelStep = numBins > 20 ? Math.ceil(numBins / 15) : 1;
    for (let val = minVal; val <= maxVal; val += labelStep) {
      const x = pad.left + (val - minVal) * barW + barW / 2;
      ctx.fillText(String(val), x, pad.top + plotH + 16);
    }

    // Y-axis labels
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const y = pad.top + plotH - (plotH * i) / 5;
      const val = Math.round((maxCount * i) / 5);
      ctx.fillText(String(val), pad.left - 8, y + 3);
    }

    // X-axis label
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Sum of Dice', W / 2, H - 6);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Sum of ${numDice} Dice  |  ${totalRolls.toLocaleString()} rolls`,
      W / 2,
      18,
    );

    // Mean and Std labels
    if (totalRolls > 0) {
      // Compute sample mean and std
      let sampleSum = 0;
      let sampleSqSum = 0;
      histogram.forEach((count, val) => {
        sampleSum += val * count;
        sampleSqSum += val * val * count;
      });
      const sampleMean = sampleSum / totalRolls;
      const sampleVar = sampleSqSum / totalRolls - sampleMean * sampleMean;
      const sampleStd = Math.sqrt(Math.max(0, sampleVar));

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `mean = ${sampleMean.toFixed(2)}  (theory: ${mean.toFixed(2)})`,
        pad.left + 8,
        pad.top + 16,
      );
      ctx.fillText(
        `std  = ${sampleStd.toFixed(2)}  (theory: ${std.toFixed(2)})`,
        pad.left + 8,
        pad.top + 30,
      );

      // Legend for normal curve
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W - pad.right - 120, pad.top + 10);
      ctx.lineTo(W - pad.right - 90, pad.top + 10);
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Normal approx.', W - pad.right - 86, pad.top + 14);
    }
  }, [numDice, histogram, totalRolls]);

  // DPR scaling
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

  useEffect(() => {
    draw();
  }, [draw]);

  const rollBatch = useCallback(
    (count: number) => {
      const batchSize = Math.min(count, 50);
      let remaining = count;
      const newHist = new Map(histogram);
      let newTotal = totalRolls;

      const animate = () => {
        const thisChunk = Math.min(batchSize, remaining);
        for (let i = 0; i < thisChunk; i++) {
          const sum = rollDice(numDice);
          newHist.set(sum, (newHist.get(sum) || 0) + 1);
          newTotal++;
        }
        remaining -= thisChunk;
        setHistogram(new Map(newHist));
        setTotalRolls(newTotal);

        if (remaining > 0) {
          animFrameRef.current = requestAnimationFrame(animate);
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [numDice, histogram, totalRolls],
  );

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const handleReset = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setHistogram(new Map());
    setTotalRolls(0);
  }, []);

  const handleDiceChange = useCallback(
    (val: number) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      setNumDice(val);
      setHistogram(new Map());
      setTotalRolls(0);
    },
    [],
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Number of Dice: {numDice}
            </label>
            <RangeInput
              min={1}
              max={10}
              value={numDice}
              onChange={(e) => handleDiceChange(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <ActionButton primary size="default" onClick={() => rollBatch(100)}>
            Roll 100x
          </ActionButton>
          <ActionButton primary size="default" onClick={() => rollBatch(1000)}>
            Roll 1000x
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Roll N dice repeatedly and watch the histogram of sums. With 1 die the distribution
          is uniform; as N increases, the sum converges to a bell curve (the Central Limit Theorem).
          The cyan curve shows the theoretical normal approximation.
        </p>
      </div>
    </div>
  );
}

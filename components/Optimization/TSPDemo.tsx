'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 600;
const H = 450;
const PAD = 40;
const N = 6;

interface City {
  x: number;
  y: number;
  label: string;
}

function randomCities(): City[] {
  const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
  return labels.map((label) => ({
    x: PAD + 30 + Math.random() * (W - 2 * PAD - 60),
    y: PAD + 30 + Math.random() * (H - 2 * PAD - 80),
    label,
  }));
}

function dist(a: City, b: City): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function tourLength(cities: City[], tour: number[]): number {
  let total = 0;
  for (let i = 0; i < tour.length; i++) {
    total += dist(cities[tour[i]], cities[tour[(i + 1) % tour.length]]);
  }
  return total;
}

function nearestNeighborTour(cities: City[]): number[] {
  const visited = new Set<number>([0]);
  const tour = [0];
  for (let step = 1; step < cities.length; step++) {
    const last = tour[tour.length - 1];
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let j = 0; j < cities.length; j++) {
      if (visited.has(j)) continue;
      const d = dist(cities[last], cities[j]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    tour.push(bestIdx);
    visited.add(bestIdx);
  }
  return tour;
}

function twoOptImprove(cities: City[], initialTour: number[]): number[] {
  const tour = [...initialTour];
  let improved = true;
  let iterations = 0;
  while (improved && iterations < 100) {
    improved = false;
    iterations++;
    for (let i = 0; i < tour.length - 1; i++) {
      for (let j = i + 2; j < tour.length; j++) {
        if (j === tour.length - 1 && i === 0) continue;
        const a = tour[i], b = tour[i + 1];
        const c = tour[j], d = tour[(j + 1) % tour.length];
        const before = dist(cities[a], cities[b]) + dist(cities[c], cities[d]);
        const after = dist(cities[a], cities[c]) + dist(cities[b], cities[d]);
        if (after < before - 0.01) {
          // Reverse segment between i+1 and j
          const segment = tour.slice(i + 1, j + 1);
          segment.reverse();
          for (let k = 0; k < segment.length; k++) {
            tour[i + 1 + k] = segment[k];
          }
          improved = true;
        }
      }
    }
  }
  return tour;
}

function bruteForceOptimal(cities: City[]): number[] {
  const indices = Array.from({ length: cities.length }, (_, i) => i);
  // Fix first city, permute rest
  const rest = indices.slice(1);
  const perms = permutations(rest);
  let bestTour = [0, ...rest];
  let bestLen = tourLength(cities, bestTour);
  for (const perm of perms) {
    const tour = [0, ...perm];
    const len = tourLength(cities, tour);
    if (len < bestLen) {
      bestLen = len;
      bestTour = tour;
    }
  }
  return bestTour;
}

function permutations(arr: number[]): number[][] {
  if (arr.length <= 1) return [arr];
  const result: number[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const perm of permutations(rest)) {
      result.push([arr[i], ...perm]);
    }
  }
  return result;
}

type Phase = 'idle' | 'nn' | 'twoopt' | 'optimal' | 'done';

export function TSPDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cities, setCities] = useState<City[]>(randomCities);
  const [phase, setPhase] = useState<Phase>('idle');
  const [showNN, setShowNN] = useState(false);
  const [showTwoOpt, setShowTwoOpt] = useState(false);
  const [showOptimal, setShowOptimal] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nnTour = useMemo(() => nearestNeighborTour(cities), [cities]);
  const twoOptTour = useMemo(() => twoOptImprove(cities, nnTour), [cities, nnTour]);
  const optimalTour = useMemo(() => bruteForceOptimal(cities), [cities]);

  const nnLen = useMemo(() => tourLength(cities, nnTour), [cities, nnTour]);
  const twoOptLen = useMemo(() => tourLength(cities, twoOptTour), [cities, twoOptTour]);
  const optLen = useMemo(() => tourLength(cities, optimalTour), [cities, optimalTour]);

  const nnToTwoOpt = nnLen > 0 ? (((nnLen - twoOptLen) / nnLen) * 100).toFixed(1) : '0';
  const nnToOpt = nnLen > 0 ? (((nnLen - optLen) / nnLen) * 100).toFixed(1) : '0';

  const drawTour = useCallback(
    (ctx: CanvasRenderingContext2D, tour: number[], color: string, lineWidth: number, dash: number[]) => {
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      for (let i = 0; i <= tour.length; i++) {
        const c = cities[tour[i % tour.length]];
        if (i === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [cities],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Tours
    if (showNN) drawTour(ctx, nnTour, '#6b7280', 1.5, [6, 4]);
    if (showTwoOpt) drawTour(ctx, twoOptTour, '#3b82f6', 2, []);
    if (showOptimal) drawTour(ctx, optimalTour, '#818cf8', 2.5, []);

    // Cities
    for (const city of cities) {
      ctx.beginPath();
      ctx.arc(city.x, city.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1b4b';
      ctx.fill();
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(city.label, city.x, city.y);
    }

    // Legend
    const legendY = H - 20;
    if (showNN) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(PAD, legendY);
      ctx.lineTo(PAD + 25, legendY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(`NN: ${nnLen.toFixed(0)}`, PAD + 30, legendY + 3);
    }
    if (showTwoOpt) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD + 120, legendY);
      ctx.lineTo(PAD + 145, legendY);
      ctx.stroke();
      ctx.fillStyle = '#60a5fa';
      ctx.font = '10px system-ui';
      ctx.fillText(`2-opt: ${twoOptLen.toFixed(0)}`, PAD + 150, legendY + 3);
    }
    if (showOptimal) {
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(PAD + 260, legendY);
      ctx.lineTo(PAD + 285, legendY);
      ctx.stroke();
      ctx.fillStyle = '#a5b4fc';
      ctx.font = '10px system-ui';
      ctx.fillText(`Optimal: ${optLen.toFixed(0)}`, PAD + 290, legendY + 3);
    }
  }, [cities, showNN, showTwoOpt, showOptimal, nnTour, twoOptTour, optimalTour, nnLen, twoOptLen, optLen, drawTour]);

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

  const animate = useCallback(() => {
    setShowNN(false);
    setShowTwoOpt(false);
    setShowOptimal(false);
    setPhase('nn');
    timerRef.current = setTimeout(() => {
      setShowNN(true);
      setPhase('twoopt');
      timerRef.current = setTimeout(() => {
        setShowTwoOpt(true);
        setPhase('optimal');
        timerRef.current = setTimeout(() => {
          setShowOptimal(true);
          setPhase('done');
        }, 1200);
      }, 1200);
    }, 600);
  }, []);

  const shuffle = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCities(randomCities());
    setShowNN(false);
    setShowTwoOpt(false);
    setShowOptimal(false);
    setPhase('idle');
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        {phase === 'done' && (
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 rounded bg-secondary">
              <div className="font-bold text-gray-500">{nnLen.toFixed(0)}</div>
              <div className="text-gray-400">Nearest Neighbor</div>
            </div>
            <div className="p-2 rounded bg-blue-50 dark:bg-blue-900/30">
              <div className="font-bold text-blue-500">{twoOptLen.toFixed(0)}</div>
              <div className="text-blue-400">2-opt ({nnToTwoOpt}% better)</div>
            </div>
            <div className="p-2 rounded bg-primary/10">
              <div className="font-bold text-indigo-500">{optLen.toFixed(0)}</div>
              <div className="text-indigo-400">Optimal ({nnToOpt}% better)</div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <ActionButton
            primary
            size="default"
            onClick={animate}
            disabled={phase !== 'idle' && phase !== 'done'}
          >
            {phase === 'done' ? 'Run Again' : 'Compare Tours'}
          </ActionButton>
          <ActionButton onClick={shuffle} size="default">
            Shuffle Cities
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          {N} cities: nearest neighbor heuristic builds a quick tour, 2-opt improves it by swapping edges, and brute force finds the true optimum.
        </p>
      </div>
    </div>
  );
}

'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Distribution {
  label: string;
  pdf: (x: number, params: number[]) => number;
  paramNames: string[];
  paramDefaults: number[];
  paramRanges: [number, number][];
  paramSteps: number[];
  xRange: [number, number];
  description: string;
}

const DISTRIBUTIONS: Distribution[] = [
  {
    label: 'Normal',
    pdf: (x, [mu, sigma]) => {
      const z = (x - mu) / sigma;
      return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
    },
    paramNames: ['\u03BC (mean)', '\u03C3 (std dev)'],
    paramDefaults: [0, 1],
    paramRanges: [[-5, 5], [0.2, 4]],
    paramSteps: [0.1, 0.1],
    xRange: [-8, 8],
    description: 'The bell curve -- most important distribution in statistics',
  },
  {
    label: 'Exponential',
    pdf: (x, [lambda]) => {
      if (x < 0) return 0;
      return lambda * Math.exp(-lambda * x);
    },
    paramNames: ['\u03BB (rate)'],
    paramDefaults: [1],
    paramRanges: [[0.1, 5]],
    paramSteps: [0.1],
    xRange: [-0.5, 8],
    description: 'Models waiting times between events',
  },
  {
    label: 'Gamma',
    pdf: (x, [k, theta]) => {
      if (x <= 0) return 0;
      const lnGamma = gammaLn(k);
      return Math.exp((k - 1) * Math.log(x) - x / theta - k * Math.log(theta) - lnGamma);
    },
    paramNames: ['k (shape)', '\u03B8 (scale)'],
    paramDefaults: [2, 1],
    paramRanges: [[0.5, 10], [0.2, 4]],
    paramSteps: [0.5, 0.1],
    xRange: [-0.5, 20],
    description: 'Generalizes the exponential -- models total wait for k events',
  },
  {
    label: 'Beta',
    pdf: (x, [a, b]) => {
      if (x <= 0 || x >= 1) return 0;
      const B = Math.exp(gammaLn(a) + gammaLn(b) - gammaLn(a + b));
      return Math.pow(x, a - 1) * Math.pow(1 - x, b - 1) / B;
    },
    paramNames: ['\u03B1', '\u03B2'],
    paramDefaults: [2, 5],
    paramRanges: [[0.1, 10], [0.1, 10]],
    paramSteps: [0.1, 0.1],
    xRange: [-0.1, 1.1],
    description: 'Bounded on [0,1] -- models probabilities of probabilities',
  },
  {
    label: 'Uniform',
    pdf: (x, [a, b]) => {
      if (x < a || x > b) return 0;
      return 1 / (b - a);
    },
    paramNames: ['a (min)', 'b (max)'],
    paramDefaults: [0, 1],
    paramRanges: [[-5, 4], [-4, 5]],
    paramSteps: [0.5, 0.5],
    xRange: [-6, 6],
    description: 'Equal probability everywhere on [a, b]',
  },
  {
    label: 'Chi-Squared',
    pdf: (x, [k]) => {
      if (x <= 0) return 0;
      const halfK = k / 2;
      return Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.log(2) - gammaLn(halfK));
    },
    paramNames: ['k (degrees of freedom)'],
    paramDefaults: [3],
    paramRanges: [[1, 15]],
    paramSteps: [1],
    xRange: [-0.5, 25],
    description: 'Sum of k squared standard normals -- used in hypothesis testing',
  },
];

function gammaLn(z: number): number {
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - gammaLn(1 - z);
  }
  z -= 1;
  let x = c[0];
  for (let i = 1; i < g + 2; i++) {
    x += c[i] / (z + i);
  }
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

export function DistributionExplorerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [distIndex, setDistIndex] = useState(0);
  const [params, setParams] = useState<number[]>(DISTRIBUTIONS[0].paramDefaults);
  const [showCDF, setShowCDF] = useState(false);

  const W = 700;
  const H = 420;
  const pad = { top: 30, bottom: 40, left: 50, right: 30 };

  const dist = DISTRIBUTIONS[distIndex];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const [xMin, xMax] = dist.xRange;
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const toX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const toY = (y: number, yMax: number) => pad.top + plotH - (y / yMax) * plotH;

    // Compute PDF values
    const numPoints = 500;
    const pdfVals: { x: number; y: number }[] = [];
    let yMaxPDF = 0.01;
    for (let i = 0; i <= numPoints; i++) {
      const x = xMin + (i / numPoints) * (xMax - xMin);
      const y = dist.pdf(x, params);
      if (isFinite(y) && y >= 0) {
        pdfVals.push({ x, y });
        yMaxPDF = Math.max(yMaxPDF, y);
      }
    }
    yMaxPDF *= 1.15;

    // Compute CDF if needed
    const cdfVals: { x: number; y: number }[] = [];
    if (showCDF) {
      let cumulative = 0;
      const dx = (xMax - xMin) / numPoints;
      for (let i = 0; i <= numPoints; i++) {
        const x = xMin + (i / numPoints) * (xMax - xMin);
        const y = dist.pdf(x, params);
        if (isFinite(y) && y >= 0) cumulative += y * dx;
        cdfVals.push({ x, y: Math.min(cumulative, 1) });
      }
    }

    const yMax = showCDF ? Math.max(yMaxPDF, 1.15) : yMaxPDF;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    const xStep = (xMax - xMin) > 10 ? 5 : (xMax - xMin) > 2 ? 1 : 0.2;
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      const cx = toX(x);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, H - pad.bottom);
      ctx.stroke();
    }
    const yStep = yMax > 2 ? 0.5 : yMax > 1 ? 0.2 : 0.1;
    for (let y = 0; y <= yMax; y += yStep) {
      const cy = toY(y, yMax);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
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

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
      ctx.fillText(x.toFixed(x === Math.round(x) ? 0 : 1), toX(x), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y <= yMax; y += yStep) {
      ctx.fillText(y.toFixed(1), pad.left - 6, toY(y, yMax) + 3);
    }

    // PDF filled area
    ctx.beginPath();
    ctx.moveTo(toX(pdfVals[0]?.x ?? xMin), toY(0, yMax));
    for (const pt of pdfVals) {
      ctx.lineTo(toX(pt.x), toY(pt.y, yMax));
    }
    ctx.lineTo(toX(pdfVals[pdfVals.length - 1]?.x ?? xMax), toY(0, yMax));
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, pad.top, 0, H - pad.bottom);
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.3)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // PDF line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const pt of pdfVals) {
      const cx = toX(pt.x);
      const cy = toY(pt.y, yMax);
      if (!started) { ctx.moveTo(cx, cy); started = true; }
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // CDF line
    if (showCDF && cdfVals.length > 0) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      started = false;
      for (const pt of cdfVals) {
        const cx = toX(pt.x);
        const cy = toY(pt.y, yMax);
        if (!started) { ctx.moveTo(cx, cy); started = true; }
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${dist.label} Distribution`, W / 2, 18);

    // Legend
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(W - pad.right - 80, pad.top + 4, 14, 3);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PDF', W - pad.right - 62, pad.top + 10);

    if (showCDF) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(W - pad.right - 80, pad.top + 20);
      ctx.lineTo(W - pad.right - 66, pad.top + 20);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#9ca3af';
      ctx.fillText('CDF', W - pad.right - 62, pad.top + 24);
    }
  }, [dist, params, showCDF]);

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
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Distribution
            </label>
            <select
              value={distIndex}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setDistIndex(idx);
                setParams([...DISTRIBUTIONS[idx].paramDefaults]);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {DISTRIBUTIONS.map((d, i) => (
                <option key={i} value={i}>{d.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showCDF}
              onChange={(e) => setShowCDF(e.target.checked)}
              className="rounded"
            />
            Show CDF
          </label>
        </div>

        {dist.paramNames.map((name, i) => (
          <div key={name} className="flex items-center gap-3">
            <label className="text-sm font-medium text-foreground/80 min-w-[120px]">
              {name}: {params[i]?.toFixed(1)}
            </label>
            <RangeInput
              min={dist.paramRanges[i][0]}
              max={dist.paramRanges[i][1]}
              step={dist.paramSteps[i]}
              value={params[i]}
              onChange={(e) => {
                const newParams = [...params];
                newParams[i] = Number(e.target.value);
                setParams(newParams);
              }}
              className="flex-1"
            />
          </div>
        ))}

        <p className="text-xs text-muted-foreground">
          {dist.description}
        </p>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useMemo } from 'react';
import { legendreSymbol } from '@/lib/number-theory/quadratic-residues';

const ODD_PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

export function QuadraticReciprocityVisualizer() {
  const [p, setP] = useState(5);
  const [q, setQ] = useState(11);

  const pOverQ = useMemo(() => legendreSymbol(p, q), [p, q]);
  const qOverP = useMemo(() => legendreSymbol(q, p), [p, q]);

  // Eisenstein counting: lattice points in rectangle (0,0) to (p/2, q/2)
  // below the line qx = py (count with x in 1..(p-1)/2)
  const latticeData = useMemo(() => {
    const halfP = (p - 1) / 2;
    const halfQ = (q - 1) / 2;

    // Count lattice points below the diagonal (for Eisenstein's proof)
    let countBelow = 0;
    let countAbove = 0;
    const points: Array<{ x: number; y: number; below: boolean }> = [];

    for (let x = 1; x <= halfP; x++) {
      for (let y = 1; y <= halfQ; y++) {
        const isBelow = y < (q * x) / p;
        if (isBelow) countBelow++;
        else countAbove++;
        points.push({ x, y, below: isBelow });
      }
    }

    return { halfP, halfQ, countBelow, countAbove, points, total: countBelow + countAbove };
  }, [p, q]);

  // Quadratic reciprocity: (p/q)(q/p) = (-1)^((p-1)/2 * (q-1)/2)
  const exponent = ((p - 1) / 2) * ((q - 1) / 2);
  const signFlip = exponent % 2 !== 0;

  const svgW = 400;
  const svgH = 300;
  const pad = { top: 20, right: 20, bottom: 30, left: 30 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const scaleX = (x: number) => pad.left + (x / (latticeData.halfP + 1)) * plotW;
  const scaleY = (y: number) => svgH - pad.bottom - (y / (latticeData.halfQ + 1)) * plotH;

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">p</span>
          <select value={p} onChange={(e) => setP(Number(e.target.value))} className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground">
            {ODD_PRIMES.filter(pr => pr !== q).map(pr => <option key={pr} value={pr}>{pr}</option>)}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">q</span>
          <select value={q} onChange={(e) => setQ(Number(e.target.value))} className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground">
            {ODD_PRIMES.filter(pr => pr !== p).map(pr => <option key={pr} value={pr}>{pr}</option>)}
          </select>
        </label>
      </div>

      {/* Results */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="bg-primary/10 rounded-lg p-2">
          <div className="text-xs text-muted-foreground">({p}/{q})</div>
          <div className="text-xl font-bold text-module">{pOverQ}</div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2">
          <div className="text-xs text-muted-foreground">({q}/{p})</div>
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{qOverP}</div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
          <div className="text-xs text-muted-foreground">Product</div>
          <div className="text-xl font-bold text-foreground/80">{pOverQ * qOverP}</div>
        </div>
        <div className={`rounded-lg p-2 ${signFlip ? 'bg-red-50 dark:bg-red-900/20' : 'bg-green-50 dark:bg-green-900/20'}`}>
          <div className="text-xs text-muted-foreground">(−1)<sup>{exponent}</sup></div>
          <div className={`text-xl font-bold ${signFlip ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
            {signFlip ? -1 : 1}
          </div>
        </div>
      </div>

      {/* Lattice point visualization */}
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-md mx-auto">
        {/* Grid */}
        {Array.from({ length: latticeData.halfP + 1 }, (_, i) => (
          <line key={`v${i}`} x1={scaleX(i)} y1={pad.top} x2={scaleX(i)} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.05} />
        ))}
        {Array.from({ length: latticeData.halfQ + 1 }, (_, i) => (
          <line key={`h${i}`} x1={pad.left} y1={scaleY(i)} x2={svgW - pad.right} y2={scaleY(i)} stroke="currentColor" opacity={0.05} />
        ))}

        {/* Diagonal line */}
        <line
          x1={scaleX(0)} y1={scaleY(0)}
          x2={scaleX(latticeData.halfP)} y2={scaleY(latticeData.halfQ)}
          stroke="currentColor" strokeWidth={1.5} opacity={0.3}
        />

        {/* Lattice points */}
        {latticeData.points.map((pt, i) => (
          <circle
            key={i}
            cx={scaleX(pt.x)}
            cy={scaleY(pt.y)}
            r={3}
            className={pt.below ? 'fill-amber-500' : 'fill-blue-500'}
            opacity={0.7}
          />
        ))}

        {/* Axis labels */}
        <text x={svgW / 2} y={svgH - 5} textAnchor="middle" className="fill-gray-400 text-[10px]">x (1 to (p-1)/2 = {latticeData.halfP})</text>
        <text x={8} y={svgH / 2} textAnchor="middle" transform={`rotate(-90, 8, ${svgH / 2})`} className="fill-gray-400 text-[10px]">y</text>
      </svg>

      <div className="text-xs text-muted-foreground text-center space-y-1">
        <p>
          <span className="text-amber-500">Below diagonal:</span> {latticeData.countBelow} points,{' '}
          <span className="text-blue-500">Above:</span> {latticeData.countAbove} points,{' '}
          Total: {latticeData.total}
        </p>
        <p>
          Quadratic Reciprocity: ({p}/{q})({q}/{p}) = (-1)<sup>({p}-1)/2 &middot; ({q}-1)/2</sup> = (-1)<sup>{exponent}</sup> = {signFlip ? -1 : 1}
        </p>
      </div>
    </div>
  );
}

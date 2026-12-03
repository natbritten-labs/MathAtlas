'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

function getDivisors(n: number): number[] {
  const divs: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) divs.push(i);
  }
  return divs;
}

function isPrime(p: number): boolean {
  if (p < 2) return false;
  for (let i = 2; i * i <= p; i++) {
    if (p % i === 0) return false;
  }
  return true;
}

interface HassEdge {
  from: number;
  to: number;
}

function getHasseEdges(divisors: number[]): HassEdge[] {
  const edges: HassEdge[] = [];
  for (const d1 of divisors) {
    for (const d2 of divisors) {
      if (d1 < d2 && d2 % d1 === 0) {
        const hasBetween = divisors.some(
          (d3) => d3 !== d1 && d3 !== d2 && d1 < d3 && d3 < d2 && d3 % d1 === 0 && d2 % d3 === 0
        );
        if (!hasBetween) edges.push({ from: d1, to: d2 });
      }
    }
  }
  return edges;
}

function getLevel(d: number, n: number): number {
  let count = 0;
  let v = d;
  while (v < n) {
    for (const p of [2, 3, 5, 7, 11, 13]) {
      if (n % (v * p) === 0 && v * p <= n) {
        v = v * p;
        count++;
        break;
      }
    }
    if (v === d && count === 0) break;
    if (count > 10) break;
  }
  // Use number of prime factors approach
  let level = 0;
  let temp = n / d;
  for (let p = 2; p <= temp; p++) {
    while (temp % p === 0) { level++; temp /= p; }
  }
  return level;
}

export function IdealLatticeDemo() {
  const [n, setN] = useState(12);
  const [selected, setSelected] = useState<number | null>(null);

  const divisors = useMemo(() => getDivisors(n), [n]);
  const edges = useMemo(() => getHasseEdges(divisors), [divisors]);
  const primeFactors = useMemo(() => {
    const pf: number[] = [];
    let temp = n;
    for (let p = 2; p <= temp; p++) {
      if (temp % p === 0) {
        pf.push(p);
        while (temp % p === 0) temp /= p;
      }
    }
    return pf;
  }, [n]);

  const maxLevel = useMemo(() => Math.max(...divisors.map((d) => getLevel(d, n))), [divisors, n]);

  const W = 500;
  const H = 340;
  const padX = 60;
  const padY = 40;

  const nodePositions = useMemo(() => {
    const levels: Map<number, number[]> = new Map();
    for (const d of divisors) {
      const lv = getLevel(d, n);
      if (!levels.has(lv)) levels.set(lv, []);
      levels.get(lv)!.push(d);
    }
    const pos = new Map<number, { x: number; y: number }>();
    for (const [lv, nodes] of levels) {
      const y = padY + ((maxLevel - lv) / Math.max(maxLevel, 1)) * (H - padY * 2);
      const count = nodes.length;
      for (let i = 0; i < count; i++) {
        const x = padX + ((i + 0.5) / count) * (W - padX * 2);
        pos.set(nodes[i], { x, y });
      }
    }
    return pos;
  }, [divisors, n, maxLevel, W, H]);

  const isMaximalIdeal = useCallback(
    (d: number) => isPrime(d) && n % d === 0 && d !== n,
    [n]
  );

  const isPrimeIdeal = useCallback(
    (d: number) => isPrime(d) && n % d === 0,
    [n]
  );

  const selectedInfo = useMemo(() => {
    if (selected === null) return null;
    const d = selected;
    const quotientSize = d;
    const isField = isPrime(d) && d <= n;
    const isDomain = isPrime(d);
    return {
      generator: d,
      quotient: `Z/${d}Z`,
      quotientSize,
      isDomain,
      isField: isField && d > 1,
    };
  }, [selected, n]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 flex flex-wrap gap-2 border-b border-border">
        {[12, 24, 30].map((val) => (
          <ToggleButton
            pressed={n === val}
            onPressedChange={() => { setN(val); setSelected(null); }}
            size="default"
            key={val}
          >
            n = {val}
          </ToggleButton>
        ))}
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          {edges.map((e, i) => {
            const from = nodePositions.get(e.from);
            const to = nodePositions.get(e.to);
            if (!from || !to) return null;
            return (
              <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                stroke="#475569" strokeWidth={1.5} />
            );
          })}
          {divisors.map((d) => {
            const pos = nodePositions.get(d);
            if (!pos) return null;
            const prime = isPrimeIdeal(d);
            const maximal = isMaximalIdeal(d);
            const isSelected = selected === d;
            const idealLabel = d === n ? `(${n}) = (0)` : d === 1 ? '(1) = Z/nZ' : `(${d})`;
            return (
              <g key={d} onClick={() => setSelected(d === selected ? null : d)} className="cursor-pointer">
                <circle cx={pos.x} cy={pos.y} r={isSelected ? 18 : 15}
                  fill={prime ? '#065f46' : '#1e293b'}
                  stroke={isSelected ? '#fbbf24' : maximal ? '#10b981' : '#475569'}
                  strokeWidth={maximal || isSelected ? 3 : 1.5} />
                <text x={pos.x} y={pos.y + 4} textAnchor="middle"
                  fill={prime ? '#34d399' : '#e2e8f0'} fontSize={12} fontFamily="monospace">
                  {d}
                </text>
                <text x={pos.x} y={pos.y - 20} textAnchor="middle"
                  fill="#64748b" fontSize={9} fontFamily="monospace">
                  {idealLabel}
                </text>
              </g>
            );
          })}
          <text x={W - 10} y={padY - 10} textAnchor="end" fill="#64748b" fontSize={10} fontFamily="monospace">
            Ideal lattice of Z/{n}Z
          </text>
        </svg>
      </div>
      <div className="p-4 border-t border-border bg-muted/50 space-y-2">
        <div className="flex flex-wrap gap-4 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-emerald-900 border-2 border-emerald-500" />
            <span className="text-foreground/80">Prime ideal</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-full bg-gray-700 border-2 border-emerald-500" />
            <span className="text-foreground/80">Maximal ideal (bold border)</span>
          </span>
          <span className="text-muted-foreground">
            Prime divisors of {n}: {primeFactors.join(', ')}
          </span>
        </div>
        {selectedInfo && (
          <div className="text-sm text-foreground/80 bg-gray-100 dark:bg-gray-900 rounded p-2 space-y-1">
            <p>Generator: <span className="font-mono text-module">({selectedInfo.generator})</span></p>
            <p>Quotient: <span className="font-mono">{`Z/${n}Z / (${selected}) \u2245 Z/${selected}Z`}</span></p>
            <p>
              Domain: {selectedInfo.isDomain ? <span className="text-emerald-500">Yes</span> : <span className="text-red-400">No</span>}
              {' | '}
              Field: {selectedInfo.isField ? <span className="text-emerald-500">Yes</span> : <span className="text-red-400">No</span>}
            </p>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Nodes are divisors of {n} (corresponding to ideals). Click a node to see quotient ring info.
        </p>
      </div>
    </div>
  );
}

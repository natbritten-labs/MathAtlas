'use client';

import React, { useState, useRef } from 'react';
import { regularPolygonVertices, getAllSymmetries, type Point } from '@/lib/group-theory/geometry';
import { dihedralTurn, interpolateSymmetry } from '@/lib/group-theory/rigid-motion';
import { toCycleNotation } from '@/lib/galois/groups';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const VERTEX_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export function SymmetryComposition() {
  const n = 4; // square for clarity
  const radius = 90;
  const symmetries = getAllSymmetries(n, radius);
  const baseVertices = regularPolygonVertices(n, radius);

  const [symA, setSymA] = useState(1); // index into symmetries
  const [symB, setSymB] = useState(2);
  const [phase, setPhase] = useState<'idle' | 'first' | 'second' | 'done'>('idle');
  const [points, setPoints] = useState<Point[]>(baseVertices);
  const animRef = useRef<number | null>(null);

  const permA = symmetries[symA].permutation;
  const permB = symmetries[symB].permutation;
  const composed = new Array(n);
  for (let i = 0; i < n; i++) composed[i] = permA[permB[i]];

  const animate = (from: Point[], to: Point[], onDone: () => void) => {
    const start = performance.now();
    // Each step acts on the labels, so r turns the way vertex 1 → vertex 0 runs now.
    const turn = dihedralTurn(from);
    const run = (now: number) => {
      const t = Math.min((now - start) / 600, 1);
      setPoints(interpolateSymmetry(from, to, t, { turn }));
      if (t < 1) {
        animRef.current = requestAnimationFrame(run);
      } else {
        animRef.current = null;
        onDone();
      }
    };
    animRef.current = requestAnimationFrame(run);
  };

  const play = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const start = [...baseVertices];
    setPoints(start);
    setPhase('first');

    // Apply B first
    const afterB = new Array(n);
    for (let i = 0; i < n; i++) afterB[permB[i]] = baseVertices[i];

    setTimeout(() => {
      animate(start, afterB, () => {
        setPhase('second');
        // Then apply A
        const afterAB = new Array(n);
        for (let i = 0; i < n; i++) afterAB[composed[i]] = baseVertices[i];
        setTimeout(() => {
          animate(afterB, afterAB, () => setPhase('done'));
        }, 300);
      });
    }, 200);
  };

  const reset = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setPoints(baseVertices);
    setPhase('idle');
  };

  const cx = 150, cy = 150;

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm text-foreground/80">First:</label>
          <select value={symA} onChange={e => { setSymA(Number(e.target.value)); reset(); }} className="px-2 py-1 text-sm rounded border border-border bg-white dark:bg-gray-700 text-foreground font-mono">
            {symmetries.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
          </select>
        </div>
        <span className="text-muted-foreground font-mono">*</span>
        <div className="flex items-center gap-2">
          <label className="text-sm text-foreground/80">Second:</label>
          <select value={symB} onChange={e => { setSymB(Number(e.target.value)); reset(); }} className="px-2 py-1 text-sm rounded border border-border bg-white dark:bg-gray-700 text-foreground font-mono">
            {symmetries.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
          </select>
        </div>
        <span className="text-muted-foreground font-mono">=</span>
        <span className="font-mono font-semibold text-module">
          <MathText>{symmetries.find(s => s.permutation.every((v, i) => v === composed[i]))?.label ?? toCycleNotation(composed)}</MathText>
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <svg width={300} height={300} className="bg-muted/50 rounded-lg">
          {/* Reference polygon */}
          <polygon
            points={baseVertices.map(p => `${cx + p.x},${cy + p.y}`).join(' ')}
            fill="none" stroke="#d1d5db" strokeWidth={1} strokeDasharray="4,4"
          />
          {/* Current polygon */}
          <polygon
            points={points.map(p => `${cx + p.x},${cy + p.y}`).join(' ')}
            fill="rgba(13, 148, 136, 0.08)" stroke="#0d9488" strokeWidth={2}
          />
          {points.map((pos, i) => (
            <g key={i}>
              <circle cx={cx + pos.x} cy={cy + pos.y} r={14} fill={VERTEX_COLORS[i]} stroke="white" strokeWidth={2} />
              <text x={cx + pos.x} y={cy + pos.y + 1} textAnchor="middle" dominantBaseline="central" className="text-xs font-bold fill-white select-none">{i}</text>
            </g>
          ))}
        </svg>

        <div className="space-y-3">
          <div className="flex gap-2">
            <ActionButton primary size="default" onClick={play}>
              Compose
            </ActionButton>
            <ActionButton onClick={reset} size="default">
              Reset
            </ActionButton>
          </div>
          <div className="text-sm space-y-1">
            <p className={`font-mono ${phase === 'first' ? 'text-module font-semibold' : 'text-muted-foreground'}`}>
              Step 1: Apply <MathText>{symmetries[symB].label}</MathText> {phase === 'first' ? '...' : phase !== 'idle' ? '' : ''}
            </p>
            <p className={`font-mono ${phase === 'second' ? 'text-module font-semibold' : 'text-muted-foreground'}`}>
              Step 2: Apply <MathText>{symmetries[symA].label}</MathText> {phase === 'second' ? '...' : ''}
            </p>
            {phase === 'done' && (
              <p className="font-mono text-module font-semibold">
                Result: <MathText>{symmetries[symA].label}</MathText> * <MathText>{symmetries[symB].label}</MathText> = <MathText>{symmetries.find(s => s.permutation.every((v, i) => v === composed[i]))?.label ?? '?'}</MathText>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

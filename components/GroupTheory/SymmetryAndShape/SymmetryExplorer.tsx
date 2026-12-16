'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { regularPolygonVertices, getAllSymmetries, type Point } from '@/lib/group-theory/geometry';
import { dihedralTurn, interpolateSymmetry } from '@/lib/group-theory/rigid-motion';
import { toCycleNotation, identity, type Permutation } from '@/lib/galois/groups';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const VERTEX_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
const POLYGON_OPTIONS = [
  { n: 3, label: 'Triangle' },
  { n: 4, label: 'Square' },
  { n: 5, label: 'Pentagon' },
  { n: 6, label: 'Hexagon' },
];

export function SymmetryExplorer() {
  const [n, setN] = useState(3);
  const [currentPerm, setCurrentPerm] = useState<Permutation>(() => identity(3));
  const [displayPoints, setDisplayPoints] = useState<Point[]>(() => regularPolygonVertices(3, 120));
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const fromPointsRef = useRef<Point[]>(regularPolygonVertices(3, 120));
  const toPointsRef = useRef<Point[]>(regularPolygonVertices(3, 120));

  const baseVertices = regularPolygonVertices(n, 120);
  const symmetries = getAllSymmetries(n, 120);

  // Reset when changing polygon
  useEffect(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const verts = regularPolygonVertices(n, 120);
    setCurrentPerm(identity(n));
    setDisplayPoints(verts);
    fromPointsRef.current = verts;
    toPointsRef.current = verts;
  }, [n]);

  const applySymmetry = useCallback((symPerm: Permutation) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);

    const newPerm = new Array(n);
    for (let i = 0; i < n; i++) {
      newPerm[i] = currentPerm[symPerm[i]];
    }

    // Compute target positions: where each labeled vertex should go
    const targetPoints = new Array(n);
    for (let i = 0; i < n; i++) {
      targetPoints[newPerm[i]] = baseVertices[i];
    }

    // Start from the settled state: a flip caught mid-animation is not a rigid image.
    fromPointsRef.current = toPointsRef.current;
    toPointsRef.current = targetPoints;
    startTimeRef.current = performance.now();
    // Symmetries here act on positions, so r always turns the way it turns the start shape.
    const turn = dihedralTurn(baseVertices);

    const animate = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const t = Math.min(elapsed / 600, 1);
      const interpolated = interpolateSymmetry(fromPointsRef.current, toPointsRef.current, t, { turn });
      setDisplayPoints(interpolated);
      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        animRef.current = null;
      }
    };

    setCurrentPerm(newPerm);
    animRef.current = requestAnimationFrame(animate);
  }, [n, currentPerm, baseVertices]);

  const reset = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const verts = regularPolygonVertices(n, 120);
    setCurrentPerm(identity(n));
    setDisplayPoints(verts);
    fromPointsRef.current = verts;
    toPointsRef.current = verts;
  };

  const cx = 200, cy = 200;
  const cycleStr = toCycleNotation(currentPerm);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      {/* Polygon selector */}
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Shape:</label>
        <select
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground"
        >
          {POLYGON_OPTIONS.map(opt => (
            <option key={opt.n} value={opt.n}>{opt.label} (D{opt.n})</option>
          ))}
        </select>
        <ActionButton onClick={reset} size="default" className="ml-auto">
          Reset
        </ActionButton>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* SVG Canvas */}
        <div className="flex-shrink-0">
          <svg width={400} height={400} className="bg-muted/50 rounded-lg">
            {/* Polygon edges */}
            <polygon
              points={baseVertices.map(p => `${cx + p.x},${cy + p.y}`).join(' ')}
              fill="none"
              stroke="#d1d5db"
              strokeWidth={1}
              strokeDasharray="4,4"
            />
            {/* Symmetry axes (dashed) */}
            {/* Colored edges following current permutation */}
            <polygon
              points={displayPoints.map((_, i) => {
                const pos = displayPoints[i];
                return `${cx + pos.x},${cy + pos.y}`;
              }).join(' ')}
              fill="rgba(13, 148, 136, 0.08)"
              stroke="#0d9488"
              strokeWidth={2}
            />
            {/* Vertices */}
            {displayPoints.map((pos, i) => (
              <g key={i}>
                <circle
                  cx={cx + pos.x}
                  cy={cy + pos.y}
                  r={16}
                  fill={VERTEX_COLORS[i % VERTEX_COLORS.length]}
                  stroke="white"
                  strokeWidth={2}
                />
                <text
                  x={cx + pos.x}
                  y={cy + pos.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold fill-white select-none"
                >
                  {i}
                </text>
              </g>
            ))}
            {/* Center dot */}
            <circle cx={cx} cy={cy} r={3} fill="#6b7280" />
          </svg>
        </div>

        {/* Controls */}
        <div className="flex-1 space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">Rotations</h4>
            <div className="flex flex-wrap gap-2">
              {symmetries.filter(s => {
                // Rotations are first n symmetries
                const idx = symmetries.indexOf(s);
                return idx < n;
              }).map((sym, i) => (
                <ActionButton
                  onClick={() => applySymmetry(sym.permutation)}
                  size="default"
                  key={`rot-${i}`}
                  className="font-mono"
                >
                  <MathText>{sym.label}</MathText>
                </ActionButton>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground/80 mb-2">Reflections</h4>
            <div className="flex flex-wrap gap-2">
              {symmetries.filter((_, i) => i >= n).map((sym, i) => (
                <ActionButton
                  onClick={() => applySymmetry(sym.permutation)}
                  size="default"
                  key={`ref-${i}`}
                  className="font-mono"
                >
                  <MathText>{sym.label}</MathText>
                </ActionButton>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Current state: <span className="font-mono font-semibold text-module"><MathText>{cycleStr}</MathText></span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

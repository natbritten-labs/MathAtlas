'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CYCLE_COLORS = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ef4444', '#06b6d4', '#f59e0b'];

function findCycles(perm: number[]): number[][] {
  const n = perm.length;
  const visited = Array(n).fill(false);
  const cycles: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    const cycle: number[] = [];
    let j = i;
    while (!visited[j]) {
      visited[j] = true;
      cycle.push(j);
      j = perm[j];
    }
    cycles.push(cycle);
  }
  return cycles;
}

export function CycleDecompositionDemo() {
  const [n, setN] = useState(5);
  const [perm, setPerm] = useState<number[]>(() => Array.from({ length: 5 }, (_, i) => i));
  const [buildIdx, setBuildIdx] = useState(0);
  const [building, setBuilding] = useState(false);
  const [usedTargets, setUsedTargets] = useState<Set<number>>(new Set());

  const handleNChange = useCallback((val: number) => {
    setN(val);
    setPerm(Array.from({ length: val }, (_, i) => i));
    setBuildIdx(0);
    setBuilding(false);
    setUsedTargets(new Set());
  }, []);

  const startBuild = useCallback(() => {
    setPerm(Array.from({ length: n }, (_, i) => i));
    setBuildIdx(0);
    setBuilding(true);
    setUsedTargets(new Set());
  }, [n]);

  const handleClick = useCallback((target: number) => {
    if (!building || buildIdx >= n) return;
    if (usedTargets.has(target)) return;
    setPerm(prev => {
      const next = [...prev];
      next[buildIdx] = target;
      return next;
    });
    setUsedTargets(prev => new Set(prev).add(target));
    const nextIdx = buildIdx + 1;
    setBuildIdx(nextIdx);
    if (nextIdx >= n) setBuilding(false);
  }, [building, buildIdx, n, usedTargets]);

  const randomPerm = useCallback(() => {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setPerm(arr);
    setBuildIdx(n);
    setBuilding(false);
    setUsedTargets(new Set(arr));
  }, [n]);

  const reset = useCallback(() => {
    setPerm(Array.from({ length: n }, (_, i) => i));
    setBuildIdx(0);
    setBuilding(false);
    setUsedTargets(new Set());
  }, [n]);

  const isComplete = buildIdx >= n || !building;
  const cycles = useMemo(() => isComplete ? findCycles(perm) : [], [perm, isComplete]);
  const cycleColorMap = useMemo(() => {
    const m: number[] = Array(n).fill(0);
    cycles.forEach((c, ci) => c.forEach(el => { m[el] = ci; }));
    return m;
  }, [cycles, n]);

  const cycleNotation = useMemo(() => {
    if (!isComplete) return '';
    return cycles.map(c => `(${c.map(v => v + 1).join(' ')})`).join('');
  }, [cycles, isComplete]);

  // Layout
  const svgW = 400;
  const svgH = 400;
  const cx = svgW / 2;
  const cy = 160;
  const radius = Math.min(100, 40 + n * 12);
  const nodeR = 18;

  const positions = useMemo(() => {
    return Array.from({ length: n }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    });
  }, [n, cx, cy, radius]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex justify-center bg-[#0a0a1a] py-4">
        <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="max-w-full">
          <defs>
            {CYCLE_COLORS.map((color, i) => (
              <marker key={i} id={`arrow-${i}`} markerWidth="8" markerHeight="6"
                refX="7" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill={color} />
              </marker>
            ))}
          </defs>

          {/* Title */}
          <text x={svgW / 2} y={22} textAnchor="middle" fill="#e5e7eb" fontSize={14} fontWeight="bold">
            Cycle Decomposition
          </text>

          {/* Build hint */}
          {building && (
            <text x={svgW / 2} y={42} textAnchor="middle" fill="#f97316" fontSize={12}>
              Click a target for sigma({buildIdx + 1}): where does {buildIdx + 1} map to?
            </text>
          )}

          {/* Arcs for completed permutation */}
          {isComplete && cycles.map((cycle, ci) => {
            if (cycle.length === 1) return null;
            return cycle.map((from, idx) => {
              const to = cycle[(idx + 1) % cycle.length];
              const p1 = positions[from];
              const p2 = positions[to];
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              const nx = dx / dist;
              const ny = dy / dist;
              const x1 = p1.x + nx * (nodeR + 2);
              const y1 = p1.y + ny * (nodeR + 2);
              const x2 = p2.x - nx * (nodeR + 6);
              const y2 = p2.y - ny * (nodeR + 6);
              // Curved path
              const midX = (x1 + x2) / 2 - (y2 - y1) * 0.15;
              const midY = (y1 + y2) / 2 + (x2 - x1) * 0.15;
              return (
                <path key={`${ci}-${idx}`}
                  d={`M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`}
                  fill="none" stroke={CYCLE_COLORS[ci % CYCLE_COLORS.length]}
                  strokeWidth={2} markerEnd={`url(#arrow-${ci % CYCLE_COLORS.length})`}
                  opacity={0.8} />
              );
            });
          })}

          {/* Nodes */}
          {positions.map((pos, i) => {
            const color = isComplete
              ? CYCLE_COLORS[cycleColorMap[i] % CYCLE_COLORS.length]
              : (building && i === buildIdx ? '#f97316' : '#4b5563');
            return (
              <g key={i}
                onClick={() => building ? handleClick(i) : undefined}
                style={{ cursor: building && !usedTargets.has(i) ? 'pointer' : 'default' }}>
                <circle cx={pos.x} cy={pos.y} r={nodeR}
                  fill={color} opacity={building && usedTargets.has(i) ? 0.3 : 0.9}
                  stroke="#e5e7eb" strokeWidth={1.5} />
                <text x={pos.x} y={pos.y + 5} textAnchor="middle"
                  fill="#fff" fontSize={14} fontWeight="bold">
                  {i + 1}
                </text>
              </g>
            );
          })}

          {/* Permutation mapping */}
          <text x={svgW / 2} y={cy + radius + 55} textAnchor="middle"
            fill="#9ca3af" fontSize={12}>
            sigma = [{perm.map(v => v + 1).join(', ')}]
          </text>

          {/* Cycle notation */}
          {isComplete && cycleNotation && (
            <text x={svgW / 2} y={cy + radius + 78} textAnchor="middle"
              fill="#f97316" fontSize={15} fontWeight="bold" fontFamily="monospace">
              {cycleNotation}
            </text>
          )}

          {/* Cycle count */}
          {isComplete && (
            <text x={svgW / 2} y={cy + radius + 100} textAnchor="middle"
              fill="#9ca3af" fontSize={12}>
              {cycles.length} cycle{cycles.length !== 1 ? 's' : ''}
              {cycles.some(c => c.length === 1) &&
                ` (including ${cycles.filter(c => c.length === 1).length} fixed point${cycles.filter(c => c.length === 1).length !== 1 ? 's' : ''})`}
            </text>
          )}
        </svg>
      </div>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            n:
            <RangeInput
              min={3}
              max={7}
              value={n}
              onChange={e => handleNChange(Number(e.target.value))}
              className="w-24"
            />
            <span className="font-mono font-bold text-orange-500 w-4">{n}</span>
          </label>
          <ActionButton primary size="default" onClick={startBuild}>
            Build Permutation
          </ActionButton>
          <ActionButton primary tone="blue" size="default" onClick={randomPerm}>
            Random
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Every permutation decomposes into disjoint cycles. Click &quot;Build Permutation&quot; then
          click elements to define where each maps. Colored arcs show cycle structure.
        </p>
      </div>
    </div>
  );
}

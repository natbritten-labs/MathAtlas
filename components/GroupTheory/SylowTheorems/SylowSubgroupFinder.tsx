'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { symmetricGroup3, symmetricGroup4, dihedralGroup, alternatingGroup4, permEqual, type Permutation } from '@/lib/galois/groups';
import { findSylowSubgroups, relevantPrimes } from '@/lib/group-theory/sylow';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const GROUPS: { label: string; gens: Permutation[]; genLabels: string[]; getElements: () => Permutation[] }[] = [
  { label: 'S3 (order 6)', gens: [[1, 0, 2], [1, 2, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup3 },
  { label: 'D4 (order 8)', gens: [[1, 2, 3, 0], [0, 3, 2, 1]], genLabels: ['r', 's'], getElements: () => dihedralGroup(4) },
  { label: 'A4 (order 12)', gens: [[1, 2, 0, 3], [0, 2, 3, 1]], genLabels: ['r', 't'], getElements: alternatingGroup4 },
  { label: 'S4 (order 24)', gens: [[1, 0, 2, 3], [1, 2, 3, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup4 },
];

const SYLOW_COLORS = ['#0d9488', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899'];

export function SylowSubgroupFinder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [selectedPrime, setSelectedPrime] = useState(2);
  const [highlightedSylow, setHighlightedSylow] = useState(0);

  const g = GROUPS[groupIdx];
  const elements = g.getElements();
  const primes = relevantPrimes(elements.length);
  const prime = primes.includes(selectedPrime) ? selectedPrime : primes[0];
  const sylowSubgroups = findSylowSubgroups(elements, prime);

  // Map element indices in each Sylow subgroup
  const sylowSets = sylowSubgroups.map(sg =>
    new Set(sg.map(s => elements.findIndex(e => permEqual(e, s))))
  );

  const raw = buildCayleyDiagram(g.gens, g.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    // Edges
    for (const edge of diagram.edges) {
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      ctx.beginPath();
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      if (edge.from !== edge.to) {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Nodes
    for (const node of diagram.nodes) {
      const inCurrent = sylowSets[highlightedSylow]?.has(node.id);
      // Check if in any Sylow subgroup
      const inAnySylow = sylowSets.some(s => s.has(node.id));

      ctx.beginPath();
      ctx.arc(node.x, node.y, inCurrent ? 15 : 11, 0, Math.PI * 2);
      ctx.fillStyle = inCurrent
        ? SYLOW_COLORS[highlightedSylow % SYLOW_COLORS.length]
        : inAnySylow ? '#9ca3af' : '#d1d5db';
      ctx.fill();
      if (inCurrent) {
        ctx.shadowColor = SYLOW_COLORS[highlightedSylow % SYLOW_COLORS.length];
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, node.label, node.x, node.y);
    }
    ctx.restore();
  }, [diagram, sylowSets, highlightedSylow]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  }, [draw]);

  useEffect(() => {
    setHighlightedSylow(0);
    const p = relevantPrimes(GROUPS[groupIdx].getElements().length);
    setSelectedPrime(p[0] || 2);
  }, [groupIdx]);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={groupIdx} onChange={e => setGroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        <div className="flex gap-2">
          {primes.map(p => (
            <ToggleButton
              pressed={p === prime}
              onPressedChange={() => { setSelectedPrime(p); setHighlightedSylow(0); }}
              size="default"
              key={p}
              className="font-mono"
            >
              p={p}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <canvas ref={canvasRef} className="rounded-lg bg-muted/50" style={{ width: 400, height: 400 }} />

        <div className="flex-1 space-y-3">
          <div className="text-sm text-muted-foreground">
            <p>Sylow {prime}-subgroups of order <strong className="text-module">{sylowSubgroups[0]?.length ?? '?'}</strong></p>
            <p>Found: <strong className="text-module">{sylowSubgroups.length}</strong></p>
          </div>

          {sylowSubgroups.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {sylowSubgroups.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setHighlightedSylow(i)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                    i === highlightedSylow
                      ? 'text-white'
                      : 'bg-secondary text-foreground/80'
                  }`}
                  style={i === highlightedSylow ? { backgroundColor: SYLOW_COLORS[i % SYLOW_COLORS.length] } : {}}
                >
                  P{i + 1}
                </button>
              ))}
            </div>
          )}

          {sylowSubgroups.length === 1 && (
            <div className="bg-primary/10 rounded-lg p-3 text-sm text-module">
              Unique Sylow {prime}-subgroup -- automatically <strong>normal</strong>!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

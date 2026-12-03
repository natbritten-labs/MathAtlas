'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { symmetricGroup3, symmetricGroup4, compose, inverse, permEqual, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import { findSylowSubgroups, relevantPrimes } from '@/lib/group-theory/sylow';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; gens: Permutation[]; genLabels: string[]; getElements: () => Permutation[] }[] = [
  { label: 'S3 (order 6)', gens: [[1, 0, 2], [1, 2, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup3 },
  { label: 'S4 (order 24)', gens: [[1, 0, 2, 3], [1, 2, 3, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup4 },
];

const COLORS = ['#0d9488', '#f59e0b', '#ef4444', '#8b5cf6'];

export function ConjugacyAnimator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [selectedPrime, setSelectedPrime] = useState(2);
  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(1);
  const [conjugator, setConjugator] = useState<string | null>(null);

  const g = GROUPS[groupIdx];
  const elements = g.getElements();
  const primes = relevantPrimes(elements.length);
  const prime = primes.includes(selectedPrime) ? selectedPrime : primes[0];
  const sylowSubgroups = findSylowSubgroups(elements, prime);

  const raw = buildCayleyDiagram(g.gens, g.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  // Find a conjugating element
  const findConjugator = useCallback(() => {
    if (sylowSubgroups.length < 2) return;
    const P = sylowSubgroups[fromIdx] || sylowSubgroups[0];
    const Q = sylowSubgroups[toIdx] || sylowSubgroups[1];
    const qSet = new Set(Q.map(k => k.join(',')));

    for (const g of elements) {
      const gInv = inverse(g);
      let allMatch = true;
      for (const h of P) {
        const conj = compose(compose(g, h), gInv);
        if (!qSet.has(conj.join(','))) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        const idx = elements.findIndex(e => permEqual(e, g));
        setConjugator(idx === 0 ? 'e' : toCycleNotation(g));
        return;
      }
    }
    setConjugator(null);
  }, [elements, sylowSubgroups, fromIdx, toIdx]);

  const fromSet = new Set((sylowSubgroups[fromIdx] || []).map(s => elements.findIndex(e => permEqual(e, s))));
  const toSet = new Set((sylowSubgroups[toIdx] || []).map(s => elements.findIndex(e => permEqual(e, s))));

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    for (const edge of diagram.edges) {
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      ctx.beginPath();
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.25;
      if (edge.from !== edge.to) {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const node of diagram.nodes) {
      const inFrom = fromSet.has(node.id);
      const inTo = toSet.has(node.id);
      const inBoth = inFrom && inTo;

      ctx.beginPath();
      ctx.arc(node.x, node.y, inFrom || inTo ? 14 : 10, 0, Math.PI * 2);
      ctx.fillStyle = inBoth ? '#8b5cf6' : inFrom ? COLORS[0] : inTo ? COLORS[1] : '#d1d5db';
      ctx.fill();
      if (inFrom || inTo) {
        ctx.shadowColor = inFrom ? COLORS[0] : COLORS[1];
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, node.label, node.x, node.y);
    }
    ctx.restore();
  }, [diagram, fromSet, toSet]);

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
    setFromIdx(0);
    setToIdx(Math.min(1, sylowSubgroups.length - 1));
    setConjugator(null);
  }, [groupIdx, selectedPrime, sylowSubgroups.length]);

  if (sylowSubgroups.length < 2) {
    return (
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-center gap-3 mb-4">
          <select value={groupIdx} onChange={e => setGroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
            {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
          </select>
          <div className="flex gap-2">
            {primes.map(p => (
              <ToggleButton
                pressed={p === prime}
                onPressedChange={() => setSelectedPrime(p)}
                size="default"
                key={p}
                className="font-mono"
              >{p}</ToggleButton>
            ))}
          </div>
        </div>
        <div className="bg-primary/10 rounded-lg p-4 text-sm text-module">
          Only one Sylow {prime}-subgroup -- conjugacy is trivial. Try a different group or prime with multiple Sylow subgroups.
        </div>
      </div>
    );
  }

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
              onPressedChange={() => setSelectedPrime(p)}
              size="default"
              key={p}
              className="font-mono"
            >{p}</ToggleButton>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="text-sm text-muted-foreground">From:</span>
        <select value={fromIdx} onChange={e => { setFromIdx(Number(e.target.value)); setConjugator(null); }} className="px-2 py-1 text-sm font-mono rounded border border-border bg-white dark:bg-gray-700 text-foreground">
          {sylowSubgroups.map((_, i) => <option key={i} value={i}>P{i + 1}</option>)}
        </select>
        <span className="text-sm text-muted-foreground">To:</span>
        <select value={toIdx} onChange={e => { setToIdx(Number(e.target.value)); setConjugator(null); }} className="px-2 py-1 text-sm font-mono rounded border border-border bg-white dark:bg-gray-700 text-foreground">
          {sylowSubgroups.map((_, i) => <option key={i} value={i}>P{i + 1}</option>)}
        </select>
        <ActionButton primary size="default" onClick={findConjugator}>
          Find conjugator
        </ActionButton>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <canvas ref={canvasRef} className="rounded-lg bg-muted/50" style={{ width: 400, height: 400 }} />

        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[0] }} />
            <span className="text-muted-foreground">P{fromIdx + 1} (from)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[1] }} />
            <span className="text-muted-foreground">P{toIdx + 1} (to)</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#8b5cf6' }} />
            <span className="text-muted-foreground">Overlap</span>
          </div>

          {conjugator && (
            <div className="bg-primary/10 rounded-lg p-3 text-sm">
              <p className="text-module">
                <strong className="font-mono"><MathText>{conjugator}</MathText></strong> conjugates P{fromIdx + 1} to P{toIdx + 1}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                g P{fromIdx + 1} g⁻¹ = P{toIdx + 1}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

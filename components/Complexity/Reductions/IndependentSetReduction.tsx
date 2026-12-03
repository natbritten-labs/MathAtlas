'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  type Assignment,
  type Formula,
  clauseSatisfied,
  formatClause,
  formatLiteral,
  mulberry32,
  randomKCnf,
  subscript,
} from '@/lib/complexity/cnf';
import {
  assignmentToIndependentSet,
  formulaToIndependentSet,
  independentSetToAssignment,
  violatedEdges,
} from '@/lib/complexity/reductions';
import { INK, MONO, disc, label, pointerPos, useCanvas } from '../shared/canvas';

/**
 * 3-SAT → Independent Set. One triangle per clause, one vertex per literal,
 * and a conflict edge between every x and ¬x in different clauses. An
 * independent set of size m picks one literal per clause with no
 * contradictions: exactly a satisfying assignment.
 */

const HEIGHT = 380;
const R_VERTEX = 15;

type Preset = 'small' | 'unsat' | 'random';

const SMALL: Formula = {
  n: 4,
  clauses: [
    [1, -2, 3],
    [-1, 2, 4],
    [2, -3, -4],
    [-1, -2, 3],
    [1, 3, -4],
  ],
};

/** All eight sign patterns on x₁, x₂, x₃: every assignment falsifies exactly one clause. */
const ALL_EIGHT: Formula = {
  n: 3,
  clauses: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [1, 2, 3].map((v, i) => ((k >> (2 - i)) & 1 ? -v : v))),
};

function makeFormula(preset: Preset, seed: number): Formula {
  if (preset === 'small') return SMALL;
  if (preset === 'unsat') return ALL_EIGHT;
  return randomKCnf(5, 7, 3, mulberry32(seed));
}

interface Layout {
  pos: [number, number][];
  centres: [number, number][];
}

/** Clause triangles in a grid: one row on wide screens, two or three on narrow ones. */
function layoutGraph(m: number, width: number, height: number): Layout {
  const perRow = Math.max(1, Math.min(m, Math.floor((width - 20) / 92)));
  const rows = Math.ceil(m / perRow);
  const top = 70;
  const bottom = height - 50;
  const rowH = (bottom - top) / rows;
  const tri = Math.min(34, rowH * 0.36);
  const pos: [number, number][] = [];
  const centres: [number, number][] = [];
  for (let j = 0; j < m; j++) {
    const row = Math.floor(j / perRow);
    const inRow = Math.min(perRow, m - row * perRow);
    const col = j - row * perRow;
    const cx = (width / inRow) * (col + 0.5);
    const cy = top + rowH * (row + 0.5);
    centres.push([cx, cy]);
    for (const ang of [-90, 150, 30]) {
      const a = (ang * Math.PI) / 180;
      pos.push([cx + tri * Math.cos(a), cy + tri * Math.sin(a) + tri * 0.15]);
    }
  }
  return { pos, centres };
}

export function IndependentSetReduction() {
  const [preset, setPreset] = useState<Preset>('small');
  const [seed, setSeed] = useState(7);
  const formula = useMemo(() => makeFormula(preset, seed), [preset, seed]);
  const graph = useMemo(() => formulaToIndependentSet(formula), [formula]);
  const [assignment, setAssignment] = useState<Assignment>(() => new Array(formula.n + 1).fill(false));
  /** null = follow the assignment; otherwise a hand-picked set of vertices. */
  const [manual, setManual] = useState<Set<number> | null>(null);
  const layoutRef = useRef<Layout | null>(null);

  const resetFor = (p: Preset, s: number) => {
    const f = makeFormula(p, s);
    setAssignment(new Array(f.n + 1).fill(false));
    setManual(null);
  };

  const chosen = useMemo(
    () => manual ?? new Set(assignmentToIndependentSet(graph, assignment)),
    [manual, graph, assignment]
  );
  const bad = useMemo(() => violatedEdges(graph, chosen), [graph, chosen]);
  const badKey = useMemo(() => new Set(bad.map(([a, b]) => `${a}-${b}`)), [bad]);
  const independent = bad.length === 0;
  const m = formula.clauses.length;
  const clauseSat = formula.clauses.map((c) => clauseSatisfied(c, assignment));
  const satCount = clauseSat.filter(Boolean).length;
  const implied = independentSetToAssignment(graph, chosen, formula.n);
  const coveredClauses = new Set([...chosen].map((i) => graph.vertices[i].clause));

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const layout = layoutGraph(m, width, height);
      layoutRef.current = layout;
      const { pos, centres } = layout;

      // clause triangles: tinted red when the assignment leaves the clause unsatisfied
      for (let j = 0; j < m; j++) {
        const [a, b, c] = [pos[3 * j], pos[3 * j + 1], pos[3 * j + 2]];
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.lineTo(...b);
        ctx.lineTo(...c);
        ctx.closePath();
        const unsatisfied = manual ? !coveredClauses.has(j) : !clauseSat[j];
        ctx.fillStyle = unsatisfied ? (manual ? 'rgba(148,163,184,0.08)' : INK.noSoft) : 'rgba(232,121,249,0.06)';
        ctx.fill();
        label(ctx, `C${subscript(j + 1)}`, centres[j][0], centres[j][1] + 6, unsatisfied && !manual ? INK.no : INK.dim, 'center');
      }

      // conflict edges, as arcs bowing upward so they do not run through triangles
      for (const [a, b] of graph.conflictEdges) {
        const [x1, y1] = pos[a];
        const [x2, y2] = pos[b];
        const hot = badKey.has(`${a}-${b}`);
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - Math.min(70, 18 + dist * 0.18);
        ctx.strokeStyle = hot ? INK.no : 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = hot ? 3 : 1.2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
      }

      // triangle edges
      for (const [a, b] of graph.clauseEdges) {
        const hot = badKey.has(`${a}-${b}`);
        ctx.strokeStyle = hot ? INK.no : 'rgba(148, 163, 184, 0.6)';
        ctx.lineWidth = hot ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(...pos[a]);
        ctx.lineTo(...pos[b]);
        ctx.stroke();
      }

      // vertices
      graph.vertices.forEach((v, i) => {
        const [x, y] = pos[i];
        const picked = chosen.has(i);
        const value = manual ? null : (v.literal > 0) === assignment[Math.abs(v.literal)];
        if (picked) {
          ctx.save();
          ctx.shadowColor = independent ? INK.accent : INK.no;
          ctx.shadowBlur = 18;
          disc(ctx, x, y, R_VERTEX + 2, independent ? INK.accent : INK.no);
          ctx.restore();
        }
        disc(ctx, x, y, R_VERTEX, picked ? (independent ? INK.accent : INK.no) : '#141432');
        ctx.strokeStyle = value === null ? INK.muted : value ? INK.yes : 'rgba(148,163,184,0.35)';
        ctx.lineWidth = value ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(x, y, R_VERTEX, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, formatLiteral(v.literal), x, y + 1, picked ? '#ffffff' : INK.text, 'center', MONO);
      });

      label(ctx, `${3 * m} vertices · ${graph.clauseEdges.length} triangle edges · ${graph.conflictEdges.length} conflict edges`, 10, 16, INK.dim);
      label(ctx, manual ? 'hand-picked set' : 'set chosen by the assignment', width - 10, 16, manual ? INK.accent : INK.dim, 'right');
    },
    [graph, chosen, badKey, assignment, manual, m]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const [px, py] = pointerPos(e);
    let best = -1;
    let bestD = R_VERTEX + 8;
    layout.pos.forEach(([x, y], i) => {
      const d = Math.hypot(px - x, py - y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    const next = new Set(chosen);
    if (next.has(best)) next.delete(best);
    else next.add(best);
    setManual(next);
  };

  const toggleVar = (v: number) => {
    setAssignment((a) => a.map((x, i) => (i === v ? !x : x)));
    setManual(null);
  };

  const impliedText = implied
    .slice(1)
    .map((val, i) => `x${subscript(i + 1)} = ${val === null ? '?' : val ? 'T' : 'F'}`)
    .join(', ');

  let verdict: React.ReactNode;
  if (!manual) {
    verdict =
      satCount === m ? (
        <>
          Every clause has a true literal. Picking the first one in each triangle gives {m} vertices, and no conflict
          edge joins them — an independent set of size m = {m}.
        </>
      ) : (
        <>
          {m - satCount} clause{m - satCount > 1 ? 's have' : ' has'} no true literal (red), so the assignment picks only{' '}
          {chosen.size} of the {m} vertices needed. Flip variables, or click vertices to build a set by hand.
        </>
      );
  } else if (!independent) {
    verdict = (
      <>
        Not independent: {bad.length} edge{bad.length > 1 ? 's join' : ' joins'} two picked vertices. A triangle edge
        means two picks in one clause; a conflict edge means asking for x and ¬x at once.
      </>
    );
  } else if (chosen.size === m) {
    verdict = (
      <>
        An independent set of size m = {m}: one vertex per clause, no contradictions. Reading it off gives {impliedText}
        {implied.slice(1).some((v) => v === null) ? ' (any value works for ?)' : ''} — and that satisfies every clause.
      </>
    );
  } else {
    verdict = (
      <>
        Independent so far, with {chosen.size} of {m} clauses covered. Implied values: {impliedText}.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-pointer touch-none"
        style={{ height: HEIGHT }}
        aria-label="A graph with one triangle per clause and conflict edges between complementary literals; click vertices to pick them"
        onPointerDown={pick}
      />
      <DemoControls>
        <div className="space-y-2">
          <div className="font-mono text-xs leading-relaxed text-muted-foreground">
            {formula.clauses.map((c, j) => (
              <span key={j} className={clauseSat[j] || manual ? undefined : 'text-rose-400'}>
                {j > 0 && ' ∧ '}
                {formatClause(c)}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {Array.from({ length: formula.n }, (_, i) => i + 1).map((v) => (
              <ToggleButton
                key={v}
                pressed={assignment[v]}
                onPressedChange={() => toggleVar(v)}
                tone={assignment[v] ? 'emerald' : undefined}
                aria-label={`Toggle x${v}`}
              >
                x{subscript(v)} = {assignment[v] ? 'T' : 'F'}
              </ToggleButton>
            ))}
            {manual && (
              <ActionButton onClick={() => setManual(null)}>Back to the assignment’s set</ActionButton>
            )}
            {manual && <ActionButton onClick={() => setManual(new Set())}>Clear picks</ActionButton>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Formula"
            value={preset}
            onValueChange={(p) => {
              setPreset(p);
              resetFor(p, seed);
            }}
            options={[
              { value: 'small', label: '4 variables, 5 clauses' },
              { value: 'unsat', label: 'All eight clauses on 3 variables' },
              { value: 'random', label: 'Random (5 vars, 7 clauses)' },
            ]}
          />
          {preset === 'random' && (
            <ActionButton
              onClick={() => {
                const s = seed + 1;
                setSeed(s);
                resetFor('random', s);
              }}
            >
              New formula
            </ActionButton>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m} label="clauses m = target set size" />
          <DemoStat value={`${chosen.size} / ${m}`} label="vertices picked" alarming={!independent} />
          <DemoStat value={independent ? 'yes' : 'no'} label="independent?" alarming={!independent} tone="emerald" />
          <DemoStat value={`${3 * m} / ${graph.clauseEdges.length + graph.conflictEdges.length}`} label="vertices / edges" />
        </div>
        <DemoCallout tone={!independent ? 'rose' : chosen.size === m ? 'emerald' : undefined}>{verdict}</DemoCallout>
        <DemoNote>
          Each triangle is a clause, each vertex one of its literals. Grey edges join literals of the same clause; amber
          arcs join x and ¬x in different clauses. A green ring marks a literal that is true under the current
          assignment; picked vertices glow fuchsia, or red when an edge joins two of them. The graph has exactly 3m
          vertices, so it grows in step with the formula. Click any vertex to pick or unpick it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

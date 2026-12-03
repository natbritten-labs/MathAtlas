'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clauseSatisfied, formatClause, formatLiteral } from '@/lib/complexity/cnf';
import { KARP_PROBLEMS, karpPath, tinyInstance, type KarpProblem, type TinyInstance } from '@/lib/pnp/reductions-chain';
import { INK, PALETTE } from '../shared/canvas';
import { MONO_FAMILY, RingGraph } from './shared';

/**
 * The tree of reductions in Karp's 1972 paper. Pick a problem to see what it
 * asks, the chain of translations that leads to it from Satisfiability, and,
 * for eleven of them, a small instance solved by brute force.
 */

const BOX_W = 140;
const BOX_H = 26;
const STEP_X = 146;
const STEP_Y = 34;
const VIEW_W = 6 * STEP_X + BOX_W + 4;

const BY_ID = new Map(KARP_PROBLEMS.map((p) => [p.id, p]));
const CHILDREN = new Map(KARP_PROBLEMS.map((p) => [p.id, KARP_PROBLEMS.filter((q) => q.parent === p.id)]));

/** Depth runs left to right; leaves take successive rows and a parent sits midway between its children. */
function layoutTree(): { at: Map<string, { x: number; y: number; depth: number }>; height: number } {
  const at = new Map<string, { x: number; y: number; depth: number }>();
  let row = 0;
  const place = (p: KarpProblem, depth: number): number => {
    const kids = CHILDREN.get(p.id) ?? [];
    const y = kids.length === 0 ? row++ * STEP_Y : kids.map((k) => place(k, depth + 1)).reduce((a, b) => a + b, 0) / kids.length;
    at.set(p.id, { x: 2 + depth * STEP_X, y: y + 4, depth });
    return y;
  };
  place(KARP_PROBLEMS[0], 0);
  return { at, height: (row - 1) * STEP_Y + BOX_H + 8 };
}

const TREE = layoutTree();

/** The same tree as an indented list, in depth-first order. */
const OUTLINE: Array<{ problem: KarpProblem; depth: number }> = (() => {
  const out: Array<{ problem: KarpProblem; depth: number }> = [];
  const walk = (p: KarpProblem, depth: number) => {
    out.push({ problem: p, depth });
    for (const k of CHILDREN.get(p.id) ?? []) walk(k, depth + 1);
  };
  walk(KARP_PROBLEMS[0], 0);
  return out;
})();

function Chip({ children, tone }: { children: React.ReactNode; tone: 'chosen' | 'plain' | 'other' }) {
  const colour = tone === 'chosen' ? INK.witness : tone === 'other' ? INK.easy : INK.dim;
  return (
    <span
      className="inline-block min-w-7 rounded px-1.5 py-0.5 text-center text-xs"
      style={{
        fontFamily: MONO_FAMILY,
        color: colour,
        border: `1px solid ${tone === 'plain' ? INK.grid : colour}`,
        background: tone === 'chosen' ? INK.witnessSoft : tone === 'other' ? INK.easySoft : 'transparent',
      }}
    >
      {children}
    </span>
  );
}

/** A solved instance, drawn. Returns the picture and one sentence saying what was found. */
function drawInstance(id: string, instance: TinyInstance): { picture: React.ReactNode; summary: string } {
  switch (instance.kind) {
    case 'formula': {
      const { formula, assignment } = instance;
      return {
        picture: (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs" style={{ fontFamily: MONO_FAMILY }}>
              {formula.clauses.map((clause, j) => (
                <span key={j} style={{ color: assignment ? (clauseSatisfied(clause, assignment) ? INK.yes : INK.hard) : INK.text }}>
                  {formatClause(clause)}
                </span>
              ))}
            </div>
            {assignment && (
              <div className="flex flex-wrap gap-1.5">
                {assignment.slice(1).map((value, i) => (
                  <Chip key={i} tone="chosen">
                    {formatLiteral(i + 1)} = {value ? 'T' : 'F'}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        ),
        summary: assignment
          ? `Satisfiable: the assignment shown makes all ${formula.clauses.length} clauses true.`
          : `Unsatisfiable: all ${2 ** formula.n} assignments of the ${formula.n} variables fail some clause.`,
      };
    }
    case 'vertices': {
      const chosen = new Set(instance.chosen);
      const clique = id === 'clique';
      return {
        picture: (
          <RingGraph
            graph={instance.graph}
            ariaLabel={`A graph on 7 vertices with ${clique ? 'a largest clique' : 'a smallest node cover'} highlighted: vertices ${instance.chosen.map((v) => v + 1).join(', ')}.`}
            vertexStyle={(v) => (chosen.has(v) ? { fill: INK.witness, stroke: INK.witness } : {})}
            edgeStyle={(u, v) =>
              clique
                ? chosen.has(u) && chosen.has(v) ? { stroke: INK.witness, width: 2.6 } : { faded: true }
                : { stroke: INK.yes }
            }
          />
        ),
        summary: clique
          ? `The largest clique has ${instance.chosen.length} vertices; no ${instance.chosen.length + 1} are all joined.`
          : `${instance.chosen.length} vertices touch all ${instance.graph.edges.length} edges, and no smaller set does.`,
      };
    }
    case 'colouring':
      return {
        picture: (
          <RingGraph
            graph={instance.graph}
            ariaLabel={`A graph on 7 vertices properly coloured with ${instance.k} colours.`}
            vertexStyle={(v) => ({ fill: PALETTE[instance.colours[v]], stroke: PALETTE[instance.colours[v]] })}
            edgeStyle={() => ({})}
          />
        ),
        summary: `${instance.k} colours are enough, and ${instance.k - 1} ${instance.k - 1 === 1 ? 'is' : 'are'} not: the chromatic number is ${instance.k}.`,
      };
    case 'circuit': {
      const { cycle, graph } = instance;
      const onCycle = new Set(cycle ? cycle.map((v, i) => [v, cycle[(i + 1) % cycle.length]].sort((a, b) => a - b).join()) : []);
      return {
        picture: (
          <RingGraph
            graph={graph}
            ariaLabel={cycle ? `A graph on 7 vertices with a Hamiltonian circuit: ${cycle.map((v) => v + 1).join(', ')}.` : 'A graph on 7 vertices with no Hamiltonian circuit.'}
            vertexStyle={() => (cycle ? { stroke: INK.witness } : {})}
            edgeStyle={(u, v) => (onCycle.has(`${u},${v}`) ? { stroke: INK.witness, width: 2.8 } : cycle ? { faded: true } : {})}
          />
        ),
        summary: cycle
          ? `A circuit exists: ${cycle.map((v) => v + 1).join(' → ')} → ${cycle[0] + 1}.`
          : 'No circuit: every way of ordering the 7 vertices breaks at a missing edge.',
      };
    }
    case 'cut': {
      const side = new Set(instance.side);
      return {
        picture: (
          <RingGraph
            graph={instance.graph}
            ariaLabel={`A graph on 7 vertices split into two sides; ${instance.size} of its ${instance.graph.edges.length} edges cross.`}
            vertexStyle={(v) => (side.has(v) ? { fill: PALETTE[1], stroke: PALETTE[1] } : { fill: PALETTE[5], stroke: PALETTE[5] })}
            edgeStyle={(u, v) => (side.has(u) !== side.has(v) ? { stroke: INK.witness, width: 2.4 } : { faded: true })}
          />
        ),
        summary: `The best split sends ${instance.size} of the ${instance.graph.edges.length} edges across (every edge has weight 1 here); no split does better.`,
      };
    }
    case 'sets': {
      const chosen = new Set(instance.chosen ?? []);
      const byElement = instance.pick === 'elements';
      return {
        picture: (
          <div className="space-y-1.5">
            {instance.sets.map((set, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-7 text-xs" style={{ fontFamily: MONO_FAMILY, color: !byElement && chosen.has(i) ? INK.witness : INK.dim }}>
                  S{i + 1}
                </span>
                {Array.from({ length: instance.universe }, (_, x) =>
                  set.includes(x) ? (
                    <Chip key={x} tone={(byElement ? chosen.has(x) : chosen.has(i)) ? 'chosen' : 'other'}>
                      {x + 1}
                    </Chip>
                  ) : (
                    <span key={x} className="inline-block min-w-7 text-center text-xs" style={{ color: INK.grid }}>
                      ·
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        ),
        summary:
          id === 'set-covering'
            ? `${chosen.size} of the ${instance.sets.length} sets (amber) already contain every element, and no smaller choice does.`
            : id === 'exact-cover'
              ? instance.chosen
                ? 'The amber sets contain every element exactly once.'
                : `No exact cover: each of the ${2 ** instance.sets.length} ways of choosing sets misses an element or uses one twice.`
              : instance.chosen
                ? `The elements ${instance.chosen.map((x) => x + 1).join(', ')} (amber) meet every set exactly once.`
                : `No such set of elements: all ${2 ** instance.universe} candidates miss a set or meet one twice.`,
      };
    }
    case 'numbers': {
      const chosen = new Set(instance.chosen ?? []);
      const partition = id === 'partition';
      const total = instance.numbers.reduce((a, b) => a + b, 0);
      return {
        picture: (
          <div className="flex flex-wrap items-center gap-1.5">
            {instance.numbers.map((x, i) => (
              <Chip key={i} tone={chosen.has(i) ? 'chosen' : instance.chosen && partition ? 'other' : 'plain'}>
                {x}
              </Chip>
            ))}
            {!partition && (
              <span className="text-xs" style={{ color: INK.text }}>
                target {instance.target}
              </span>
            )}
          </div>
        ),
        summary: partition
          ? instance.chosen
            ? `The amber numbers and the sky numbers both add up to ${instance.target}.`
            : total % 2 === 1
              ? `No even split: the total, ${total}, is odd.`
              : `No even split: none of the ${2 ** instance.numbers.length} ways of dividing the numbers gives ${instance.target} on each side.`
          : instance.chosen
            ? `${instance.chosen.map((i) => instance.numbers[i]).join(' + ')} = ${instance.target}.`
            : `No subset works: none of the ${2 ** instance.numbers.length} subsets adds up to ${instance.target}.`,
      };
    }
  }
}

export function KarpsTree() {
  const [selected, setSelected] = useState('partition');
  const [seed, setSeed] = useState(1);
  const problem = BY_ID.get(selected) ?? KARP_PROBLEMS[0];
  const path = useMemo(() => karpPath(problem.id), [problem]);
  const onPath = new Set(path);
  const instance = useMemo(() => tinyInstance(problem.id, seed), [problem, seed]);
  const drawn = instance ? drawInstance(problem.id, instance) : null;
  const liveCount = KARP_PROBLEMS.filter((p) => p.live).length;

  return (
    <DemoFrame>
      <div style={{ background: INK.background, color: INK.text }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 pt-4">
          <div className="text-lg font-semibold">
            <span style={{ color: INK.hard }}>21 problems</span>, <span style={{ color: INK.open }}>1 question</span>
          </div>
          <div className="text-xs" style={{ color: INK.dim }}>
            <span style={{ color: INK.easy }}>●</span> has a live instance
          </div>
        </div>

        {/* Wide screens: the tree. */}
        <svg viewBox={`0 0 ${VIEW_W} ${TREE.height}`} className="hidden w-full p-3 md:block" role="group" aria-label="Karp’s tree of reductions. Each arrow is a reduction from the problem on the left to the problem on the right.">
          {KARP_PROBLEMS.filter((p) => p.parent).map((p) => {
            const from = TREE.at.get(p.parent!)!;
            const to = TREE.at.get(p.id)!;
            const lit = onPath.has(p.id);
            const x1 = from.x + BOX_W;
            const y1 = from.y + BOX_H / 2;
            const y2 = to.y + BOX_H / 2;
            const mid = (x1 + to.x) / 2;
            return (
              <path
                key={p.id}
                d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${to.x} ${y2}`}
                fill="none"
                stroke={lit ? INK.accent : INK.muted}
                strokeWidth={lit ? 2.4 : 1.1}
                strokeOpacity={lit ? 1 : 0.6}
              />
            );
          })}
          {KARP_PROBLEMS.map((p) => {
            const { x, y } = TREE.at.get(p.id)!;
            const isSelected = p.id === problem.id;
            const lit = onPath.has(p.id);
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={p.name}
                className="cursor-pointer outline-none"
                onClick={() => setSelected(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(p.id);
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={BOX_W}
                  height={BOX_H}
                  rx={6}
                  fill={isSelected ? INK.accent : lit ? INK.accentSoft : INK.panel}
                  stroke={isSelected || lit ? INK.accent : INK.hard}
                  strokeOpacity={isSelected || lit ? 1 : 0.55}
                  strokeWidth={1.3}
                />
                <text x={x + BOX_W / 2 + (p.live ? 4 : 0)} y={y + BOX_H / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={isSelected ? 700 : 500} fill={isSelected ? '#0a0a1a' : INK.text}>
                  {p.short}
                </text>
                {p.live && <circle cx={x + 9} cy={y + BOX_H / 2} r={3} fill={isSelected ? '#0a0a1a' : INK.easy} />}
              </g>
            );
          })}
        </svg>

        {/* Narrow screens: the same tree as an indented list. */}
        <ul className="space-y-1 p-3 md:hidden" aria-label="Karp’s tree of reductions, as an indented list">
          {OUTLINE.map(({ problem: p, depth }) => {
            const isSelected = p.id === problem.id;
            const lit = onPath.has(p.id);
            return (
              <li key={p.id} style={{ paddingLeft: depth * 14 }}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(p.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm"
                  style={{
                    background: isSelected ? INK.accent : lit ? INK.accentSoft : INK.panel,
                    color: isSelected ? '#0a0a1a' : INK.text,
                    border: `1px solid ${isSelected || lit ? INK.accent : INK.grid}`,
                    fontWeight: isSelected ? 700 : 400,
                  }}
                >
                  <span style={{ color: isSelected ? '#0a0a1a' : INK.muted }}>{depth === 0 ? '' : '→'}</span>
                  <span className="flex-1">{p.short}</span>
                  {p.live && <span style={{ color: isSelected ? '#0a0a1a' : INK.easy }}>●</span>}
                </button>
              </li>
            );
          })}
        </ul>

        {/* The selected problem. */}
        <div className="space-y-3 border-t p-4" style={{ borderColor: INK.grid }}>
          <div>
            <div className="text-base font-semibold" style={{ color: INK.hard }}>
              {problem.name}
              {problem.alias && problem.alias !== problem.short && (
                <span className="ml-2 text-xs font-normal" style={{ color: INK.dim }}>
                  now usually called {problem.alias}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm" style={{ color: INK.text }}>
              {problem.statement}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="The chain of reductions from Satisfiability">
            {path.map((id, i) => (
              <React.Fragment key={id}>
                {i > 0 && <span style={{ color: INK.accent }}>→</span>}
                <button
                  type="button"
                  onClick={() => setSelected(id)}
                  className="rounded px-1.5 py-0.5"
                  style={{ border: `1px solid ${INK.accent}`, background: id === problem.id ? INK.accent : INK.accentSoft, color: id === problem.id ? '#0a0a1a' : INK.text }}
                >
                  {BY_ID.get(id)!.short}
                </button>
              </React.Fragment>
            ))}
          </div>
          {drawn ? (
            <div className="grid items-center gap-4 rounded-lg p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" style={{ background: INK.panel }}>
              <div className="overflow-x-auto">{drawn.picture}</div>
              <div className="space-y-1 text-sm">
                <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: INK.easy }}>
                  A tiny instance, solved by trying everything
                </div>
                <p style={{ color: INK.text }}>{drawn.summary}</p>
              </div>
            </div>
          ) : (
            <p className="text-xs" style={{ color: INK.dim }}>
              No live instance for this one. Its neighbours in the tree marked ● have one.
            </p>
          )}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed(seed + 1)} disabled={!instance}>
            New instance
          </ActionButton>
          <ActionButton onClick={() => setSelected('satisfiability')} disabled={problem.id === 'satisfiability'}>
            Back to Satisfiability
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={KARP_PROBLEMS.length} label="problems in Karp’s 1972 paper" tone="rose" />
          <DemoStat value={KARP_PROBLEMS.length - 1} label="reductions drawn, each a polynomial-time translation" tone="cyan" />
          <DemoStat value={path.length - 1} label={`reductions from Satisfiability to ${problem.short}`} />
          <DemoStat value={liveCount} label="problems with a live instance here" tone="cyan" />
        </div>
        <DemoCallout>
          {path.length === 1 ? (
            <>
              Satisfiability is the root. Cook’s theorem says every problem in NP translates into it, and every arrow in
              the tree passes that hardness one step further.
            </>
          ) : (
            <>
              Follow the indigo path. Composing its {path.length - 1} {path.length === 2 ? 'translation' : 'translations'}{' '}
              turns any formula into an instance of {problem.short} with the same answer, so a fast algorithm for{' '}
              {problem.short} would be a fast algorithm for Satisfiability, and through it for every problem in NP.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Arrows are the reductions Karp gave: an arrow from A to B means instances of A can be rewritten as instances
          of B. Since all 21 are NP-complete, a reduction exists between any two of them, in both directions; the tree
          only records the route Karp took. The live instances have about seven items and are solved by trying every
          candidate, which is exactly what stops working as they grow. What came after: Garey and Johnson’s 1979 book
          catalogued over 300 NP-complete problems, and thousands are known now, including generalised versions of
          puzzles and games such as Sudoku on n² × n² grids, Minesweeper consistency and Tetris.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

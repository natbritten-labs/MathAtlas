'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { clauseSatisfied, formatLiteral, isSatisfied, literalValue, type Assignment, type Formula } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';
import { Search } from '@/lib/pnp/certificates';
import { isVertexCover } from '@/lib/pnp/graphs';
import {
  allEightClauses,
  assignmentToCover,
  chainFormula,
  chainSizes,
  columnSums,
  coverToAssignment,
  coverToSubset,
  satToVertexCover,
  searchAssignments,
  searchCover,
  searchSubsetSum,
  subsetToCover,
  subsetTotal,
  vertexCoverToSubsetSum,
  type EdgeRole,
  type VertexRole,
} from '@/lib/pnp/reductions-chain';
import { INK, useChunkedLoop } from '../shared/canvas';
import { count, MONO_FAMILY } from './shared';

/**
 * One instance in three languages. A 3-SAT formula is rewritten as a Vertex
 * Cover question and that as a Subset Sum question; a solution found in the
 * first world is carried forwards, and a solution the reader assembles in
 * the last is read backwards into a satisfying assignment.
 */

const MAX_CLAUSES = 8;
const VIEW_W = 360;
const DEFAULT_FORMULA: Formula = { n: 3, clauses: [[1, -2, 3], [-1, 2, 3], [1, 2, -3]] };

type Focus = { kind: 'variable'; variable: number } | { kind: 'clause'; clause: number };

function vertexFocused(role: VertexRole, focus: Focus | null): boolean {
  if (!focus) return false;
  if (focus.kind === 'variable') return role.kind === 'literal' && role.variable === focus.variable;
  return role.kind === 'corner' && role.clause === focus.clause;
}

function edgeFocused(role: EdgeRole, focus: Focus | null): boolean {
  if (!focus) return false;
  if (focus.kind === 'variable') return role.kind === 'variable' && role.variable === focus.variable;
  return role.kind !== 'variable' && role.clause === focus.clause;
}

function focusOfVertex(role: VertexRole): Focus {
  return role.kind === 'literal' ? { kind: 'variable', variable: role.variable } : { kind: 'clause', clause: role.clause };
}

function focusOfEdge(role: EdgeRole): Focus {
  return role.kind === 'variable' ? { kind: 'variable', variable: role.variable } : { kind: 'clause', clause: role.clause };
}

/** The next literal when a reader taps one: x₁, ¬x₁, x₂, ¬x₂, … and round again. */
function nextLiteral(literal: number, n: number): number {
  if (literal > 0) return -literal;
  return -literal === n ? 1 : -literal + 1;
}

/** Literal vertices in a row along the top, clause triangles in rows of four beneath. */
function layout(n: number, m: number): { points: Array<{ x: number; y: number }>; height: number } {
  const points: Array<{ x: number; y: number }> = [];
  for (let v = 0; v < n; v++) {
    const cx = (VIEW_W * (v + 0.5)) / n;
    points.push({ x: cx - 20, y: 38 }, { x: cx + 20, y: 38 });
  }
  const rows = Math.ceil(m / 4);
  for (let j = 0; j < m; j++) {
    const row = Math.floor(j / 4);
    const inRow = Math.min(4, m - 4 * row);
    const cx = (VIEW_W * ((j % 4) + 0.5)) / inRow;
    const cy = 142 + row * 92;
    points.push({ x: cx, y: cy - 22 }, { x: cx - 24, y: cy + 16 }, { x: cx + 24, y: cy + 16 });
  }
  return { points, height: 142 + (rows - 1) * 92 + 52 };
}

function assignmentText(assignment: Assignment): string {
  return assignment.slice(1).map((value, i) => `${formatLiteral(i + 1)} = ${value ? 'true' : 'false'}`).join(', ');
}

interface Progress {
  key: object;
  examined: [number, number, number];
  found: [boolean, boolean, boolean];
  done: [boolean, boolean, boolean];
}

function Verdict({ progress, index, unit, total }: { progress: Progress | null; index: number; unit: string; total?: number }) {
  if (!progress || !progress.done[index]) {
    return (
      <span style={{ color: INK.dim }}>
        exhaustive search: {progress ? count(progress.examined[index]) : 0} {unit}…
      </span>
    );
  }
  const examined = count(progress.examined[index]);
  return progress.found[index] ? (
    <span style={{ color: INK.yes }}>
      yes: found after {examined}
      {total ? ` of ${count(total)}` : ''} {unit}
    </span>
  ) : (
    <span style={{ color: INK.hard }}>
      no: search exhausted after {examined} {unit}
    </span>
  );
}

export function TranslationChain() {
  const [formula, setFormulaState] = useState<Formula>(DEFAULT_FORMULA);
  const [seed, setSeed] = useState(1);
  const [picked, setPicked] = useState<number[]>([]);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [carry, setCarry] = useState<{ assignment: Assignment | null; stage: number } | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);

  const { n } = formula;
  const m = formula.clauses.length;
  const cover = useMemo(() => satToVertexCover(formula), [formula]);
  const instance = useMemo(() => vertexCoverToSubsetSum(cover.graph, cover.k), [cover]);
  const sizes = chainSizes(n, m);
  const { points, height } = useMemo(() => layout(n, m), [n, m]);
  const { graph, k } = cover;

  // Exhaustive search in each world, a slice per frame.
  const searches = useMemo(
    () => ({
      a: new Search(searchAssignments(formula)),
      b: new Search(searchCover(cover.graph, cover.k)),
      c: new Search(searchSubsetSum(instance)),
    }),
    [formula, cover, instance],
  );
  const current = progress && progress.key === searches ? progress : null;
  const searching = !current || current.done.includes(false);
  useChunkedLoop(() => {
    const all = [searches.a, searches.b, searches.c] as const;
    for (const s of all) s.advance(2500);
    setProgress({
      key: searches,
      examined: [all[0].examined, all[1].examined, all[2].examined],
      found: [all[0].found !== null, all[1].found !== null, all[2].found !== null],
      done: [all[0].done, all[1].done, all[2].done],
    });
    return all.some((s) => !s.done);
  }, searching);
  const allNo = current !== null && !searching && !current.found.includes(true);

  // What the current selection amounts to in each world.
  const pickedSet = useMemo(() => new Set(picked), [picked]);
  const sums = useMemo(() => columnSums(instance, picked), [instance, picked]);
  const hit = subsetTotal(instance, picked) === instance.target.value;
  const vertices = subsetToCover(graph, picked);
  const covers = isVertexCover(graph, vertices);
  const goodCover = covers && vertices.length === k;
  const decoded = goodCover ? coverToAssignment(formula, vertices) : null;
  const shown = carry?.assignment ?? decoded;
  const coveredEdges = graph.edges.filter(([u, v]) => pickedSet.has(u) || pickedSet.has(v)).length;
  const matchingColumns = sums.filter((s, c) => s === instance.target.digits[c]).length;

  useEffect(() => {
    if (!carry || !carry.assignment || carry.stage >= 3) return;
    const assignment = carry.assignment;
    const id = setTimeout(() => {
      const chosen = assignmentToCover(formula, assignment);
      setPicked(carry.stage === 1 ? chosen : coverToSubset(cover.graph, chosen));
      setCarry({ assignment, stage: carry.stage + 1 });
    }, 1100);
    return () => clearTimeout(id);
  }, [carry, formula, cover]);

  const setFormula = (next: Formula) => {
    setFormulaState(next);
    setPicked([]);
    setCarry(null);
    setFocus(null);
  };
  const toggle = (index: number) => {
    setCarry(null);
    setPicked((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index].sort((a, b) => a - b)));
  };
  const hover = (next: Focus | null) => (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') setFocus(next);
  };
  const sameFocus = (a: Focus) =>
    focus !== null && focus.kind === a.kind && (a.kind === 'variable' ? (focus as typeof a).variable === a.variable : (focus as typeof a).clause === a.clause);
  const tapFocus = (next: Focus) => setFocus(sameFocus(next) ? null : next);

  const numberLabel = (index: number): string => {
    const source = instance.numbers[index].source;
    if (source.kind === 'slack') return `slack e${source.edge + 1}`;
    const role = cover.vertexRoles[source.vertex];
    return role.kind === 'literal'
      ? formatLiteral(role.positive ? role.variable : -role.variable)
      : `C${role.clause + 1} corner ${formatLiteral(role.literal)}`;
  };
  const numberFocused = (index: number): boolean => {
    const source = instance.numbers[index].source;
    return source.kind === 'vertex' ? vertexFocused(cover.vertexRoles[source.vertex], focus) : edgeFocused(cover.edgeRoles[source.edge], focus);
  };

  const panelTitle = 'text-[11px] font-semibold uppercase tracking-wide';

  return (
    <DemoFrame>
      <div style={{ background: INK.background, color: INK.text }}>
        <div className="grid md:grid-cols-2">
          {/* World A: the formula */}
          <div className="space-y-3 p-4">
            <div>
              <div className={panelTitle} style={{ color: INK.easy }}>
                World A · 3-SAT
              </div>
              <div className="text-xs">
                <Verdict progress={current} index={0} unit="assignments" total={2 ** n} />
              </div>
            </div>
            <div className="space-y-1.5" style={{ fontFamily: MONO_FAMILY }}>
              {formula.clauses.map((clause, j) => {
                const lit = sameFocus({ kind: 'clause', clause: j });
                const ok = shown ? clauseSatisfied(clause, shown) : null;
                return (
                  <div
                    key={j}
                    className="flex flex-wrap items-center gap-1 rounded-md px-1.5 py-1 text-sm"
                    style={{ background: lit ? INK.accentSoft : 'transparent' }}
                    onPointerEnter={hover({ kind: 'clause', clause: j })}
                    onPointerLeave={hover(null)}
                  >
                    <button
                      type="button"
                      className="rounded px-1 text-xs"
                      style={{ color: lit ? INK.text : INK.dim, border: `1px solid ${lit ? INK.accent : INK.grid}` }}
                      onClick={() => tapFocus({ kind: 'clause', clause: j })}
                      aria-label={`Highlight clause ${j + 1} in all three worlds`}
                      aria-pressed={lit}
                    >
                      C{j + 1}
                    </button>
                    <span style={{ color: INK.dim }}>(</span>
                    {clause.map((literal, position) => {
                      const value = shown ? literalValue(literal, shown) : null;
                      const varLit = sameFocus({ kind: 'variable', variable: Math.abs(literal) });
                      return (
                        <React.Fragment key={position}>
                          {position > 0 && <span style={{ color: INK.dim }}>∨</span>}
                          <button
                            type="button"
                            className="min-w-9 rounded px-1.5 py-0.5"
                            style={{
                              color: value === true ? INK.yes : value === false ? INK.muted : INK.text,
                              background: INK.panel,
                              border: `1px solid ${varLit ? INK.accent : INK.grid}`,
                            }}
                            onClick={() =>
                              setFormula({
                                n,
                                clauses: formula.clauses.map((c, jj) =>
                                  jj === j ? c.map((l, p) => (p === position ? nextLiteral(l, n) : l)) : c,
                                ),
                              })
                            }
                            aria-label={`Clause ${j + 1}, literal ${position + 1}: ${formatLiteral(literal)}. Tap to change.`}
                          >
                            {formatLiteral(literal)}
                          </button>
                        </React.Fragment>
                      );
                    })}
                    <span style={{ color: INK.dim }}>)</span>
                    {ok !== null && <span style={{ color: ok ? INK.yes : INK.hard }}>{ok ? '✓' : '✗'}</span>}
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs" style={{ fontFamily: MONO_FAMILY }}>
              {Array.from({ length: n }, (_, i) => i + 1).map((v) => {
                const lit = sameFocus({ kind: 'variable', variable: v });
                return (
                  <button
                    key={v}
                    type="button"
                    className="rounded px-1.5 py-0.5"
                    style={{
                      color: shown ? INK.witness : INK.dim,
                      background: lit ? INK.accentSoft : 'transparent',
                      border: `1px solid ${lit ? INK.accent : INK.grid}`,
                    }}
                    onClick={() => tapFocus({ kind: 'variable', variable: v })}
                    onPointerEnter={hover({ kind: 'variable', variable: v })}
                    onPointerLeave={hover(null)}
                    aria-label={`Highlight variable ${v} in all three worlds`}
                    aria-pressed={lit}
                  >
                    {formatLiteral(v)}
                    {shown ? ` = ${shown[v] ? 'T' : 'F'}` : ''}
                  </button>
                );
              })}
            </div>
            <p className="text-xs" style={{ color: INK.dim }}>
              Tap a literal to change it. Tap C1, C2, … or a variable to light up its gadget in the graph and its digits
              in the table.
            </p>
          </div>

          {/* World B: the graph */}
          <div className="p-4 pb-2">
            <div className={panelTitle} style={{ color: INK.easy }}>
              World B · Vertex Cover, size {k}
            </div>
            <div className="text-xs">
              <Verdict progress={current} index={1} unit="partial covers" />
            </div>
            <svg
              viewBox={`0 0 ${VIEW_W} ${height}`}
              className="mt-1 block w-full select-none"
              role="group"
              aria-label={`The gadget graph: ${graph.n} vertices and ${graph.edges.length} edges. ${vertices.length} vertices chosen, covering ${coveredEdges} edges.`}
            >
              {graph.edges.map(([u, v], e) => {
                const role = cover.edgeRoles[e];
                const lit = edgeFocused(role, focus);
                const covered = pickedSet.has(u) || pickedSet.has(v);
                return (
                  <line
                    key={e}
                    x1={points[u].x}
                    y1={points[u].y}
                    x2={points[v].x}
                    y2={points[v].y}
                    stroke={lit ? INK.accent : covered ? INK.yes : vertices.length > 0 ? INK.no : INK.muted}
                    strokeWidth={lit ? 2.6 : role.kind === 'link' ? 1 : 1.8}
                    strokeOpacity={lit || focus === null ? (role.kind === 'link' ? 0.6 : 0.95) : 0.25}
                  />
                );
              })}
              {cover.vertexRoles.map((role, v) => {
                const p = points[v];
                const chosen = pickedSet.has(v);
                const lit = vertexFocused(role, focus);
                const text = role.kind === 'literal' ? formatLiteral(role.positive ? role.variable : -role.variable) : formatLiteral(role.literal);
                const dy = role.kind === 'literal' ? -15 : role.position === 0 ? -13 : 20;
                return (
                  <g
                    key={v}
                    role="button"
                    tabIndex={0}
                    aria-pressed={chosen}
                    aria-label={`Vertex ${text}${role.kind === 'corner' ? ` of clause ${role.clause + 1}` : ''}: ${chosen ? 'in the cover' : 'not in the cover'}`}
                    className="cursor-pointer outline-none"
                    onClick={() => {
                      toggle(v);
                      setFocus(focusOfVertex(role));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggle(v);
                      }
                    }}
                    onPointerEnter={hover(focusOfVertex(role))}
                    onPointerLeave={hover(null)}
                  >
                    <circle cx={p.x} cy={p.y} r={16} fill="transparent" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={role.kind === 'literal' ? 9 : 7.5}
                      fill={chosen ? INK.witness : '#1e293b'}
                      stroke={lit ? INK.accent : chosen ? INK.witness : INK.muted}
                      strokeWidth={lit ? 2.5 : 1.5}
                    />
                    <text
                      x={p.x}
                      y={p.y + dy}
                      textAnchor="middle"
                      fontSize={role.kind === 'literal' ? 11 : 9}
                      fontFamily={MONO_FAMILY}
                      fill={lit ? INK.text : INK.dim}
                    >
                      {text}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* World C: the numbers */}
        <div className="border-t p-4" style={{ borderColor: INK.grid }}>
          <div className={panelTitle} style={{ color: INK.easy }}>
            World C · Subset Sum, {sizes.numbers} numbers of {sizes.digits} base-4 digits
          </div>
          <div className="text-xs">
            <Verdict progress={current} index={2} unit="partial subsets" />
          </div>
          <div className="mt-2 max-h-[430px] overflow-auto rounded-md border" style={{ borderColor: INK.grid }}>
            <table className="border-separate border-spacing-0 text-xs" style={{ fontFamily: MONO_FAMILY }}>
              <thead className="sticky top-0 z-10" style={{ background: INK.background }}>
                <tr>
                  <th className="sticky left-0 z-10 px-2 py-1 text-left font-normal" style={{ background: INK.background, color: INK.dim }}>
                    gadget
                  </th>
                  <th className="px-1 font-normal" style={{ color: INK.dim }}>
                    count
                  </th>
                  <th colSpan={n} className="px-1 font-normal" style={{ color: INK.dim, borderLeft: `1px solid ${INK.grid}` }}>
                    variables
                  </th>
                  {formula.clauses.map((_, j) => (
                    <th
                      key={j}
                      colSpan={6}
                      className="cursor-pointer px-1 font-normal"
                      style={{
                        color: sameFocus({ kind: 'clause', clause: j }) ? INK.text : INK.dim,
                        background: sameFocus({ kind: 'clause', clause: j }) ? INK.accentSoft : undefined,
                        borderLeft: `1px solid ${INK.grid}`,
                      }}
                      onClick={() => tapFocus({ kind: 'clause', clause: j })}
                    >
                      C{j + 1}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th className="sticky left-0 z-10 px-2 py-1 text-left font-semibold" style={{ background: INK.background, color: INK.text }}>
                    target
                  </th>
                  {instance.target.digits.map((d, c) => (
                    <th key={c} className="min-w-5 px-1 font-semibold" style={{ color: INK.text }}>
                      {d}
                    </th>
                  ))}
                </tr>
                <tr>
                  <th
                    className="sticky left-0 z-10 px-2 py-1 text-left font-semibold"
                    style={{ background: INK.background, color: INK.witness, borderBottom: `1px solid ${INK.axis}` }}
                  >
                    sum of chosen
                  </th>
                  {sums.map((s, c) => {
                    const t = instance.target.digits[c];
                    return (
                      <th
                        key={c}
                        className="px-1 font-semibold"
                        style={{ color: s === t ? INK.yes : s > t ? INK.hard : INK.muted, borderBottom: `1px solid ${INK.axis}` }}
                      >
                        {s}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {instance.numbers.map((x, index) => {
                  const chosen = pickedSet.has(index);
                  const rowLit = numberFocused(index);
                  const source = x.source;
                  return (
                    <tr
                      key={index}
                      className="cursor-pointer"
                      style={{ background: chosen ? INK.witnessSoft : rowLit ? INK.accentSoft : undefined }}
                      onClick={() => {
                        toggle(index);
                        setFocus(source.kind === 'vertex' ? focusOfVertex(cover.vertexRoles[source.vertex]) : focusOfEdge(cover.edgeRoles[source.edge]));
                      }}
                    >
                      <td
                        className="sticky left-0 whitespace-nowrap px-2 py-0.5"
                        style={{ background: chosen ? '#3b300f' : rowLit ? '#23264f' : INK.background, color: chosen ? INK.witness : INK.text }}
                      >
                        <span className="flex items-center gap-1.5">
                          {/* The row's click handler does the toggling, for the checkbox as for every other cell. */}
                          <input
                            type="checkbox"
                            checked={chosen}
                            onChange={() => undefined}
                            aria-label={`Choose the number for ${numberLabel(index)}`}
                          />
                          {numberLabel(index)}
                        </span>
                      </td>
                      {x.digits.map((d, c) => {
                        const colLit = c > 0 && edgeFocused(cover.edgeRoles[c - 1], focus);
                        return (
                          <td
                            key={c}
                            className="px-1 text-center"
                            style={{
                              color: d ? (chosen ? INK.witness : INK.text) : INK.grid,
                              background: colLit && !chosen ? INK.accentSoft : undefined,
                              fontWeight: d ? 700 : 400,
                            }}
                          >
                            {d ? d : '·'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 break-all text-xs" style={{ color: INK.dim }}>
            Read as one number in ordinary decimal, the target is {count(instance.target.value)}.
          </p>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              const result = dpll(formula);
              setPicked([]);
              setCarry({ assignment: result.solution, stage: 1 });
            }}
          >
            Solve and carry forward
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPicked([]);
              setCarry(null);
            }}
            disabled={picked.length === 0 && !carry}
          >
            Clear the selection
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              setFormula(chainFormula(n, Math.min(4, Math.max(2, m)), seed));
            }}
          >
            New instance
          </ActionButton>
          <ActionButton tone="rose" onClick={() => setFormula(allEightClauses())}>
            All eight clauses (unsatisfiable)
          </ActionButton>
          <ActionButton onClick={() => setFormula(DEFAULT_FORMULA)}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 3, label: '3 variables' },
              { value: 4, label: '4 variables' },
            ]}
            value={n}
            onValueChange={(next) =>
              setFormula({ n: next, clauses: formula.clauses.map((c) => c.map((l) => (Math.abs(l) > next ? Math.sign(l) * next : l))) })
            }
            aria-label="Number of variables"
          />
          <ActionButton onClick={() => setFormula({ n, clauses: [...formula.clauses, [1, 2, 3]] })} disabled={m >= MAX_CLAUSES}>
            Add a clause
          </ActionButton>
          <ActionButton onClick={() => setFormula({ n, clauses: formula.clauses.slice(0, -1) })} disabled={m <= 1}>
            Remove a clause
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${n} · ${m}`} label={`formula: variables · clauses (n and m), ${sizes.literals} literals`} tone="cyan" />
          <DemoStat value={`${sizes.vertices} · ${sizes.edges}`} label={`graph: vertices · edges (2n + 3m and n + 6m); cover size n + 2m = ${sizes.k}`} tone="cyan" />
          <DemoStat value={`${sizes.numbers} × ${sizes.digits}`} label="numbers × digits each: one number per vertex and per edge" tone="cyan" />
          <DemoStat
            value={searching ? 'searching…' : allNo ? 'no · no · no' : 'yes · yes · yes'}
            label="exhaustive search in worlds A, B and C"
            tone={allNo ? 'rose' : 'emerald'}
            alarming={allNo}
          />
        </div>

        {carry && carry.assignment === null ? (
          <DemoCallout tone="rose">
            DPLL reports that the formula is unsatisfiable, so there is nothing to carry. The translation promises that
            the other two worlds are no-instances as well, and the three exhaustive searches above confirm it
            independently: no {k} vertices cover every edge, and no choice of numbers adds up to the target.
          </DemoCallout>
        ) : carry && carry.assignment ? (
          <DemoCallout tone="amber">
            <strong>Forwards.</strong> DPLL found {assignmentText(carry.assignment)}.
            {carry.stage >= 2 && (
              <>
                {' '}
                In the graph, take each variable’s true literal and, in each triangle, every corner except one whose
                literal is true: {k} vertices, and every edge turns emerald.
              </>
            )}
            {carry.stage >= 3 && (
              <>
                {' '}
                In the table, take those vertices’ numbers and add the slack number of each edge that was covered at
                only one end. {hit ? 'Every column now reads its target digit, so the sum is exactly the target.' : ''}
              </>
            )}
          </DemoCallout>
        ) : hit && decoded ? (
          <DemoCallout tone={isSatisfied(formula, decoded) ? 'emerald' : 'rose'}>
            <strong>Backwards.</strong> Your numbers add up to the target exactly. The vertex numbers among them name{' '}
            {k} vertices that cover every edge, and the literal vertices among those spell out an assignment:{' '}
            {assignmentText(decoded)}. {isSatisfied(formula, decoded) ? 'It satisfies every clause.' : 'It fails a clause.'}
          </DemoCallout>
        ) : goodCover ? (
          <DemoCallout tone="cyan">
            These {k} vertices cover every edge, so the graph is a yes-instance. The table is not there yet: columns
            for edges covered at one end only still read 1.{' '}
            <button type="button" className="font-semibold underline" onClick={() => setPicked(coverToSubset(graph, vertices))}>
              Add the slack numbers
            </button>{' '}
            to finish the sum.
          </DemoCallout>
        ) : allNo ? (
          <DemoCallout tone="rose">
            All three worlds are no-instances. Choose vertices or numbers as you like: with {k} vertices some edge is
            always left uncovered, and its column in the table falls short of 2.
          </DemoCallout>
        ) : (
          <DemoCallout>
            {picked.length === 0 ? (
              <>
                Press Solve and carry forward, or work backwards: tick numbers in the table (or tap vertices in the
                graph) until every column of the sum matches the target.
              </>
            ) : (
              <>
                {vertices.length} of {k} vertices chosen, covering {coveredEdges} of {graph.edges.length} edges;{' '}
                {matchingColumns} of {sizes.digits} columns match the target.
                {vertices.length > k ? ' That is too many vertices: the count column has overshot.' : ''}
              </>
            )}
          </DemoCallout>
        )}

        <DemoNote>
          Amber marks the chosen solution in every world; emerald edges and digits are satisfied, and indigo is the
          gadget you are pointing at. A vertex of the graph and its row of the table are the same choice: ticking one
          ticks the other. The first column counts chosen vertices; each later column belongs to one edge and holds a
          1 for its two ends and for its slack number, so no column can exceed 3 and nothing carries in base 4. The
          three searches are honest but tiny: formulas here are capped at 4 variables and {MAX_CLAUSES} clauses, and
          what happens at this size says nothing about large instances.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

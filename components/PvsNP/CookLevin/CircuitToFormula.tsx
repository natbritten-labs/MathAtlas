'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { makeGraph, randomGraph, type Graph } from '@/lib/pnp/graphs';
import {
  colouringFromAssignment,
  colouringSizes,
  colouringToSat,
  createSolver,
  type ColouringPipeline,
  type SatSolver,
  type SolveStatus,
} from '@/lib/pnp/cook-levin';
import { formatClause, formatLiteral, mulberry32, subscript } from '@/lib/complexity/cnf';
import { INK, PALETTE, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CELL_FONT } from './shared';

/**
 * The working form of the Cook–Levin theorem: a checker is a circuit, and a
 * circuit becomes clauses one gate at a time. The reader edits a small
 * graph; the demo builds the circuit that checks a 3-colouring of it, turns
 * every gate into clauses (Tseitin), splits the one long clause into
 * three-literal pieces, solves, and paints the answer back onto the graph.
 */

const VIEW_W = 320;
const VIEW_H = 250;
const MAX_VERTICES = 8;
const MIN_VERTICES = 3;
const CIRCUIT_H = 380;
const COLOUR_NAMES = ['red', 'blue', 'green'];

type Point = { x: number; y: number };
type Edge = [number, number];

function circle(n: number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: VIEW_W / 2 + 95 * Math.cos(angle), y: VIEW_H / 2 + 95 * Math.sin(angle) };
  });
}

const DEFAULT_EDGES: Edge[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 5], [0, 2], [2, 4], [0, 4]];

const STAGES = [
  { value: 1, label: '1 · Circuit' },
  { value: 2, label: '2 · Clauses' },
  { value: 3, label: '3 · Three literals' },
  { value: 4, label: '4 · Solve' },
];

/** Names for every variable of the 3-SAT formula, indexed by variable number. */
function variableNames(g: Graph, pipeline: ColouringPipeline): string[] {
  const names = [''];
  for (let v = 0; v < g.n; v++) names.push(`a${subscript(v)}`, `b${subscript(v)}`);
  const gateNames = new Array<string>(pipeline.verifier.circuit.gates.length).fill('out');
  pipeline.verifier.vertexGate.forEach((gate, v) => (gateNames[gate] = `ok${subscript(v)}`));
  pipeline.verifier.edgeGates.forEach((e, i) => {
    gateNames[e.high] = `p${subscript(i + 1)}`;
    gateNames[e.low] = `q${subscript(i + 1)}`;
    gateNames[e.differ] = `d${subscript(i + 1)}`;
  });
  names.push(...gateNames);
  for (let i = 1; names.length <= pipeline.threeSat.formula.n; i++) names.push(`y${subscript(i)}`);
  return names;
}

/** What a gate checks, in words. */
function gateRole(g: Graph, pipeline: ColouringPipeline, gate: number): string {
  const { vertexGate, edgeGates } = pipeline.verifier;
  const v = vertexGate.indexOf(gate);
  if (v >= 0) return `NAND gate: vertex ${v} does not carry the fourth colour, that is, its two bits are not both 1.`;
  for (let i = 0; i < edgeGates.length; i++) {
    const [a, b] = g.edges[i];
    if (edgeGates[i].high === gate) return `XOR gate: the first colour bits of vertices ${a} and ${b} differ.`;
    if (edgeGates[i].low === gate) return `XOR gate: the second colour bits of vertices ${a} and ${b} differ.`;
    if (edgeGates[i].differ === gate) return `OR gate: vertices ${a} and ${b}, joined by an edge, differ in at least one bit, so their colours are different.`;
  }
  return 'AND gate: every vertex check and every edge check passes. This wire is the checker’s verdict.';
}

interface CircuitLayout {
  inputs: Point[];
  gates: Point[];
  radius: number;
}

/** Four columns: input bits, the first layer of gates, the per-edge ORs, the final AND. */
function layoutCircuit(width: number, pipeline: ColouringPipeline): CircuitLayout {
  const { circuit, vertexGate, edgeGates } = pipeline.verifier;
  const pad = 14;
  const span = CIRCUIT_H - 2 * pad;
  const inputs = Array.from({ length: circuit.inputs }, (_, i) => ({ x: 38, y: pad + ((i + 0.5) * span) / circuit.inputs }));
  const gates = new Array<Point>(circuit.gates.length);
  // First layer, ordered by where its inputs sit so that wires cross less.
  const first = [...vertexGate, ...edgeGates.flatMap((e) => [e.high, e.low])];
  const centre = (gate: number) => circuit.gates[gate].inputs.reduce((s, w) => s + w, 0) / circuit.gates[gate].inputs.length;
  first.sort((p, q) => centre(p) - centre(q) || p - q);
  const x1 = 38 + (width - 76) * 0.42;
  const x2 = 38 + (width - 76) * 0.74;
  first.forEach((gate, k) => (gates[gate] = { x: x1, y: pad + ((k + 0.5) * span) / first.length }));
  for (const e of edgeGates) gates[e.differ] = { x: x2, y: (gates[e.high].y + gates[e.low].y) / 2 };
  gates[gates.length - 1] = { x: width - 30, y: CIRCUIT_H / 2 };
  return { inputs, gates, radius: Math.max(2.5, Math.min(9, (span / first.length) * 0.42)) };
}

const GATE_SIGN: Record<string, string> = { AND: '∧', OR: '∨', XOR: '⊕', NAND: '⊼', NOT: '¬' };

interface Solved {
  solver: SatSolver;
  status: SolveStatus;
}

export function CircuitToFormula() {
  const [n, setN] = useState(6);
  const [edges, setEdges] = useState<Edge[]>(DEFAULT_EDGES);
  const [points, setPoints] = useState<Point[]>(() => circle(6));
  const [seed, setSeed] = useState(1);
  const [pickedVertex, setPickedVertex] = useState<number | null>(null);
  const [pickedGate, setPickedGate] = useState(0);
  const [stage, setStage] = useState(1);
  const [reveal, setReveal] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  const [solved, setSolved] = useState<Solved | null>(null);
  const drag = useRef<{ v: number; x: number; y: number; moved: boolean } | null>(null);

  const graph = useMemo(() => makeGraph(n, edges), [n, edges]);
  const pipeline = useMemo(() => colouringToSat(graph), [graph]);
  const sizes = colouringSizes(graph.n, graph.edges.length);
  const names = useMemo(() => variableNames(graph, pipeline), [graph, pipeline]);
  const { circuit } = pipeline.verifier;
  const gate = Math.min(pickedGate, circuit.gates.length - 1);

  // Solve the 3-SAT formula in slices whenever the graph changes.
  const solver = useMemo(() => createSolver(pipeline.threeSat.formula), [pipeline]);
  const current = solved && solved.solver === solver ? solved : null;
  const status: SolveStatus = current?.status ?? 'running';
  useChunkedLoop(
    (budgetMs) => {
      const next = solver.run(Infinity, budgetMs);
      setSolved({ solver, status: next });
      return next === 'running';
    },
    status === 'running',
    { budgetMs: 8 },
  );
  const model = useMemo(() => (status === 'sat' ? solver.model() : null), [solver, status]);
  const colours = model ? colouringFromAssignment(graph, model) : null;
  const stats = solver.stats();

  const chain = pipeline.threeSat.chains[0] ?? null;
  const shown = chain ? (reveal === null ? chain.pieces.length : Math.min(reveal, chain.pieces.length)) : 0;
  const playing = auto && chain !== null && shown < chain.pieces.length;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setReveal((r) => (r === null ? null : r + 1)), 550);
    return () => clearInterval(id);
  }, [playing]);

  const circuitRef = useCanvas(
    (ctx, width) => {
      const { inputs, gates, radius } = layoutCircuit(width, pipeline);
      const at = (wire: number) => (wire < circuit.inputs ? inputs[wire] : gates[wire - circuit.inputs]);
      const value = (wire: number) => (model ? model[wire + 1] : null);

      // Wires.
      circuit.gates.forEach((gt, g) => {
        const to = gates[g];
        for (const w of gt.inputs) {
          const from = at(w);
          const on = value(w);
          const picked = g === gate;
          ctx.strokeStyle = picked ? INK.accent : on === true ? INK.yes : on === false ? INK.muted : INK.easy;
          ctx.globalAlpha = picked ? 1 : on === true ? 0.55 : on === false ? 0.22 : 0.3;
          ctx.lineWidth = picked ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.bezierCurveTo((from.x + to.x) / 2, from.y, (from.x + to.x) / 2, to.y, to.x, to.y);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;

      // Input bits: the certificate.
      const inputSpace = (CIRCUIT_H - 28) / circuit.inputs;
      inputs.forEach((p, i) => {
        const on = value(i);
        ctx.fillStyle = on === true ? INK.witness : INK.background;
        ctx.strokeStyle = INK.witness;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.min(5, inputSpace * 0.36), 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        if (inputSpace >= 11) label(ctx, `${i % 2 === 0 ? 'a' : 'b'}_${Math.floor(i / 2)}`, p.x - 10, p.y, INK.witness, 'right', `11px ${CELL_FONT}`);
      });

      // Gates.
      circuit.gates.forEach((gt, g) => {
        const p = gates[g];
        const last = g === circuit.gates.length - 1;
        const r = last ? 13 : radius;
        const on = value(circuit.inputs + g);
        const colour = on === null ? (last ? INK.accent : INK.easy) : on ? INK.yes : INK.hard;
        ctx.fillStyle = on === true ? colour : INK.background;
        ctx.strokeStyle = g === gate ? INK.text : colour;
        ctx.lineWidth = g === gate ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        if (r >= 6.5) {
          ctx.font = `${Math.round(r * 1.3)}px ${CELL_FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = on === true ? INK.background : colour;
          ctx.fillText(GATE_SIGN[gt.op], p.x, p.y + 0.5);
        }
      });
    },
    [pipeline, model, gate],
  );

  const toView = (e: React.PointerEvent<SVGSVGElement>): Point => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: (px / rect.width) * VIEW_W, y: (py / rect.height) * VIEW_H };
  };
  const vertexNear = (p: Point) => {
    let best = -1;
    let bestD = 20;
    points.slice(0, n).forEach((q, v) => {
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < bestD) {
        best = v;
        bestD = d;
      }
    });
    return best;
  };
  const toggleEdge = (u: number, v: number) => {
    const a = Math.min(u, v);
    const b = Math.max(u, v);
    setEdges((prev) => (prev.some(([x, y]) => x === a && y === b) ? prev.filter(([x, y]) => !(x === a && y === b)) : [...prev, [a, b]]));
  };
  const setGraph = (vertices: number, nextEdges: Edge[], nextPoints: Point[]) => {
    setN(vertices);
    setEdges(nextEdges);
    setPoints(nextPoints);
    setPickedVertex(null);
    setPickedGate(0);
    setReveal(null);
    setAuto(false);
  };

  const hasK4 = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].every(([a, b]) => graph.edges.some(([x, y]) => x === a && y === b));
  const gateRange = pipeline.cnf.ranges[gate];
  const gateFormula = pipeline.cnf.formula.clauses.slice(gateRange[0], gateRange[1]);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block w-full cursor-pointer touch-none select-none"
          style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
          role="img"
          aria-label={`A graph with ${graph.n} vertices and ${graph.edges.length} edges. ${
            status === 'sat' ? 'It is shown properly coloured with three colours.' : status === 'unsat' ? 'It cannot be coloured with three colours.' : ''
          }`}
          onPointerDown={(e) => {
            const p = toView(e);
            const v = vertexNear(p);
            if (v < 0) {
              setPickedVertex(null);
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { v, x: p.x, y: p.y, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const p = toView(e);
            if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) < 5) return;
            d.moved = true;
            const clamped = { x: Math.max(16, Math.min(VIEW_W - 16, p.x)), y: Math.max(16, Math.min(VIEW_H - 22, p.y)) };
            setPoints((prev) => prev.map((q, i) => (i === d.v ? clamped : q)));
          }}
          onPointerUp={() => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.moved) return;
            if (pickedVertex === null) setPickedVertex(d.v);
            else if (pickedVertex === d.v) setPickedVertex(null);
            else {
              toggleEdge(pickedVertex, d.v);
              setPickedVertex(null);
            }
          }}
          onPointerCancel={() => (drag.current = null)}
        >
          {graph.edges.map(([u, v]) => (
            <line
              key={`${u}-${v}`}
              x1={points[u].x}
              y1={points[u].y}
              x2={points[v].x}
              y2={points[v].y}
              stroke={colours && colours[u] === colours[v] ? INK.hard : INK.muted}
              strokeWidth={2}
            />
          ))}
          {points.slice(0, n).map((p, v) => (
            <g key={v}>
              <circle
                cx={p.x}
                cy={p.y}
                r={13}
                fill={colours ? PALETTE[colours[v]] : '#334155'}
                stroke={pickedVertex === v ? INK.text : INK.background}
                strokeWidth={pickedVertex === v ? 3 : 2}
              />
              <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={colours ? '#0a0a1a' : INK.text}>
                {v}
              </text>
              {model && (
                <text x={p.x} y={p.y + 25} textAnchor="middle" fontSize={10} fontFamily={CELL_FONT} fill={INK.witness}>
                  {model[2 * v + 1] ? 1 : 0}
                  {model[2 * v + 2] ? 1 : 0}
                </text>
              )}
            </g>
          ))}
        </svg>
        <canvas
          ref={circuitRef}
          className="block w-full cursor-pointer"
          style={{ height: CIRCUIT_H }}
          role="img"
          aria-label={`The checking circuit: ${circuit.inputs} input bits on the left, ${sizes.gates} gates, and one output on the right.`}
          onPointerDown={(e) => {
            const [px, py] = pointerPos(e);
            const { gates } = layoutCircuit(e.currentTarget.clientWidth, pipeline);
            let best = -1;
            let bestD = 24;
            gates.forEach((p, g) => {
              const d = Math.hypot(px - p.x, py - p.y);
              if (d < bestD) {
                best = g;
                bestD = d;
              }
            });
            if (best >= 0) setPickedGate(best);
          }}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => setGraph(n + 1, edges, [...points.slice(0, n), { x: VIEW_W / 2 + 8 * n - 40, y: VIEW_H / 2 }])}
            disabled={n >= MAX_VERTICES}
          >
            Add a vertex
          </ActionButton>
          <ActionButton
            onClick={() => setGraph(n - 1, edges.filter(([, v]) => v < n - 1), points.slice(0, n - 1))}
            disabled={n <= MIN_VERTICES}
          >
            Remove vertex {n - 1}
          </ActionButton>
          <ActionButton
            tone="rose"
            onClick={() => setEdges(makeGraph(n, [...edges, [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]).edges)}
            disabled={n < 4 || hasK4}
          >
            Join vertices 0–3 completely
          </ActionButton>
          <ActionButton
            onClick={() => {
              const rng = mulberry32(seed);
              const size = 6 + (seed % 2);
              setSeed(seed + 1);
              setGraph(size, randomGraph(size, 0.45, rng).edges, circle(size));
            }}
          >
            New instance
          </ActionButton>
          <ActionButton onClick={() => setGraph(6, DEFAULT_EDGES, circle(6))}>Reset</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sizes.gates} label={`gates: ${graph.n} vertices + 3 × ${graph.edges.length} edges + 1`} tone="cyan" />
          <DemoStat value={`${sizes.variables} → ${sizes.threeSatVariables}`} label="variables: one per wire → after splitting" tone="cyan" />
          <DemoStat value={`${sizes.clauses} → ${sizes.threeSatClauses}`} label="clauses: after Tseitin → as 3-SAT" tone="cyan" />
          <DemoStat
            value={status === 'sat' ? 'satisfiable' : status === 'unsat' ? 'unsatisfiable' : 'solving…'}
            label={`${stats.decisions} decisions, ${stats.propagations.toLocaleString('en-US')} forced assignments`}
            tone="emerald"
            alarming={status === 'unsat'}
          />
        </div>

        <OptionGroup options={STAGES} value={stage} onValueChange={setStage} aria-label="Stage of the translation" />

        {stage === 1 && (
          <DemoCallout tone="cyan">
            The checker reads two bits per vertex (amber, on the left) and answers one question: is this a proper
            colouring with three colours? Tap a gate to see what it checks. Selected: {gateRole(graph, pipeline, gate)}
          </DemoCallout>
        )}

        {stage === 2 && (
          <div className="space-y-2">
            <p className="text-sm text-foreground">
              Give every wire its own variable. For the selected gate, these {gateFormula.length} clauses hold exactly
              when its output wire <code>{names[circuit.inputs + gate + 1]}</code> carries the right value for its
              inputs. Tap other gates to see theirs.
            </p>
            <div className="overflow-x-auto rounded-lg border p-3" style={{ background: INK.background }}>
              <pre className="whitespace-pre font-mono text-xs" style={{ color: INK.text }}>
                {gateFormula.map((c) => formatClause(c, names)).join('\n')}
              </pre>
            </div>
            <p className="text-xs text-muted-foreground">
              Do this for all {sizes.gates} gates and add one last clause, <code>({names[pipeline.cnf.formula.n]})</code>
              , saying that the verdict wire is true: {sizes.clauses} clauses in all. An assignment satisfies them
              exactly when its amber bits are a proper colouring and every other variable is the value on its wire.
            </p>
          </div>
        )}

        {stage === 3 && (
          <div className="space-y-2">
            {chain ? (
              <>
                <p className="text-sm text-foreground">
                  Only one clause has more than three literals: the one from the final AND, with {chain.original.length}
                  . Fresh variables y (indigo) pass it along a chain, a few literals at a time.
                </p>
                <div className="space-y-2 rounded-lg border p-3 font-mono text-xs" style={{ background: INK.background, color: INK.text }}>
                  <div className="flex flex-wrap gap-x-1 gap-y-0.5">
                    {chain.original.map((lit, i) => {
                      const used = shown === 0 ? false : shown >= chain.pieces.length || i < shown + 1;
                      return (
                        <span key={i} style={{ opacity: used ? 0.35 : 1 }}>
                          {i === 0 ? '(' : '∨ '}
                          {formatLiteral(lit, names)}
                          {i === chain.original.length - 1 ? ')' : ''}
                        </span>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {chain.pieces.slice(0, shown).map((piece, i) => (
                      <span key={i} className="whitespace-nowrap">
                        (
                        {piece.map((lit, j) => (
                          <span key={j} style={{ color: Math.abs(lit) > pipeline.cnf.formula.n ? INK.accent : undefined }}>
                            {j > 0 ? ' ∨ ' : ''}
                            {formatLiteral(lit, names)}
                          </span>
                        ))}
                        )
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    primary
                    onClick={() => {
                      setReveal(shown >= chain.pieces.length ? 0 : shown);
                      setAuto(!playing);
                    }}
                  >
                    {playing ? 'Pause' : 'Play'}
                  </ActionButton>
                  <ActionButton
                    onClick={() => {
                      setAuto(false);
                      setReveal((shown >= chain.pieces.length ? 0 : shown) + 1);
                    }}
                  >
                    Step
                  </ActionButton>
                  <ActionButton
                    onClick={() => {
                      setAuto(false);
                      setReveal(null);
                    }}
                  >
                    Show all
                  </ActionButton>
                </div>
                <p className="text-xs text-muted-foreground">
                  A clause of k literals becomes k − 2 clauses with k − 3 fresh variables. If the long clause is true,
                  the fresh variables can be set to make every piece true; if it is false, no setting of them can.
                </p>
              </>
            ) : (
              <p className="text-sm text-foreground">No clause here has more than three literals, so there is nothing to split.</p>
            )}
          </div>
        )}

        {stage === 4 && (
          <DemoCallout tone={status === 'unsat' ? 'rose' : 'emerald'}>
            {status === 'sat' && colours ? (
              <>
                The solver found a satisfying assignment. Its first {circuit.inputs} variables are the colouring:{' '}
                {colours.map((c, v) => `${v} ${COLOUR_NAMES[c]}`).join(', ')}. Every other variable is just the value
                on a wire of the checker, all of them consistent, with the verdict wire true.
              </>
            ) : status === 'unsat' ? (
              <>
                Unsatisfiable. The solver ruled out every setting of the amber bits, so no colouring passes the
                checker: this graph cannot be coloured with three colours. Remove an edge to find one that can.
              </>
            ) : (
              <>Solving…</>
            )}
          </DemoCallout>
        )}

        {status === 'unsat' && stage !== 4 && (
          <DemoCallout tone="rose">
            The formula is unsatisfiable, so the graph has no proper colouring with three colours
            {hasK4 ? ': vertices 0 to 3 are all joined to one another and would need four' : ''}.
          </DemoCallout>
        )}

        <DemoNote>
          Drag vertices to move them; tap one vertex and then another to add or remove the edge between them. Each
          vertex has two bits, a and b: 00, 01 and 10 are the three colours and 11 is ruled out. In the clauses, ok is a
          vertex check, p and q compare the two bits across an edge, d says an edge’s ends differ, and out is the
          verdict. Wires and gates turn emerald where the solver’s assignment makes them true. Graphs are capped at{' '}
          {MAX_VERTICES} vertices so the circuit stays readable; the solver runs in slices and finishes in
          milliseconds at this size, which says nothing about large graphs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import type { Quaternion } from '@/lib/loop-quantum-gravity/holonomy';
import {
  IDENTITY,
  inverse,
  multiply,
  pathOrderedProduct,
  rotationAngle,
  su2FromAxisAngle,
  wilsonLoop,
} from '@/lib/loop-quantum-gravity/holonomy';
import { vec } from '@/lib/loop-quantum-gravity/geometry';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/** Nodes per side of the lattice. */
const N = 5;
/** Pixel spacing between neighbouring nodes in the SVG. */
const STEP = 72;
const MARGIN = 34;
const SIZE = MARGIN * 2 + STEP * (N - 1);

const SPINS = [0.5, 1, 1.5, 2];
const SPIN_LABELS: Record<string, string> = {
  '0.5': '1/2',
  '1': '1',
  '1.5': '3/2',
  '2': '2',
};

type EdgeMap = Record<string, Quaternion>;

const nodeId = (i: number, j: number) => j * N + i;
const nodeCol = (id: number) => id % N;
const nodeRow = (id: number) => Math.floor(id / N);
const nodeX = (id: number) => MARGIN + nodeCol(id) * STEP;
const nodeY = (id: number) => MARGIN + nodeRow(id) * STEP;

/** Deterministic PRNG, so a given seed always produces the same lattice. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random SU(2) element: uniform rotation axis, rotation angle scaled by `spread`. */
function randomSu2(rand: () => number, spread: number): Quaternion {
  const z = 2 * rand() - 1;
  const phi = 2 * Math.PI * rand();
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  const axis = vec(r * Math.cos(phi), r * Math.sin(phi), z);
  return su2FromAxisAngle(axis, (2 * rand() - 1) * Math.PI * spread);
}

/**
 * Edge keys. `h:i:j` runs from node (i, j) to (i+1, j); `v:i:j` runs from
 * (i, j) to (i, j+1). Every edge is stored once, with a fixed orientation;
 * walking it backwards uses the inverse.
 */
function buildEdges(seed: number, strength: number): EdgeMap {
  const rand = mulberry32(seed * 2654435761);
  const out: EdgeMap = {};
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N - 1; i++) out[`h:${i}:${j}`] = randomSu2(rand, strength);
  }
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N; i++) out[`v:${i}:${j}`] = randomSu2(rand, strength);
  }
  return out;
}

/** One random SU(2) element per lattice node; seed 0 means no gauge transformation yet. */
function buildGauge(seed: number): Quaternion[] {
  if (seed === 0) return Array.from({ length: N * N }, () => IDENTITY);
  const rand = mulberry32(seed * 40503 + 17);
  return Array.from({ length: N * N }, () => randomSu2(rand, 1));
}

/** The endpoints of an edge, as node ids. */
function edgeEnds(key: string): [number, number] {
  const [kind, i, j] = key.split(':');
  const a = Number(i);
  const b = Number(j);
  return kind === 'h'
    ? [nodeId(a, b), nodeId(a + 1, b)]
    : [nodeId(a, b), nodeId(a, b + 1)];
}

/**
 * The gauge transformation acting on every edge at once:
 * h_e -> g(target) h_e g(source)^-1. Written this way the group elements at
 * shared nodes cancel when edges are composed, which is the whole point.
 */
function applyGauge(edges: EdgeMap, gauge: Quaternion[]): EdgeMap {
  const out: EdgeMap = {};
  for (const key of Object.keys(edges)) {
    const [source, target] = edgeEnds(key);
    out[key] = multiply(multiply(gauge[target], edges[key]), inverse(gauge[source]));
  }
  return out;
}

/** The key and direction of the lattice edge joining two adjacent nodes, if there is one. */
function stepEdge(from: number, to: number): { key: string; forward: boolean } | null {
  const i0 = nodeCol(from);
  const j0 = nodeRow(from);
  const i1 = nodeCol(to);
  const j1 = nodeRow(to);
  if (j0 === j1 && i1 === i0 + 1) return { key: `h:${i0}:${j0}`, forward: true };
  if (j0 === j1 && i1 === i0 - 1) return { key: `h:${i1}:${j0}`, forward: false };
  if (i0 === i1 && j1 === j0 + 1) return { key: `v:${i0}:${j0}`, forward: true };
  if (i0 === i1 && j1 === j0 - 1) return { key: `v:${i0}:${j1}`, forward: false };
  return null;
}

/** The holonomy of each step of a path, first step first. */
function pathSteps(path: number[], edges: EdgeMap): Quaternion[] {
  const out: Quaternion[] = [];
  for (let k = 0; k + 1 < path.length; k++) {
    const step = stepEdge(path[k], path[k + 1]);
    if (!step) continue;
    out.push(step.forward ? edges[step.key] : inverse(edges[step.key]));
  }
  return out;
}

/** A closed unit plaquette, as a preset. */
const PLAQUETTE = [nodeId(1, 1), nodeId(2, 1), nodeId(2, 2), nodeId(1, 2), nodeId(1, 1)];
/** A larger closed rectangle, so the reader can see a bigger loop behave the same way. */
const BIG_LOOP = [
  nodeId(0, 0),
  nodeId(1, 0),
  nodeId(2, 0),
  nodeId(2, 1),
  nodeId(3, 1),
  nodeId(3, 2),
  nodeId(2, 2),
  nodeId(2, 3),
  nodeId(1, 3),
  nodeId(1, 2),
  nodeId(0, 2),
  nodeId(0, 1),
  nodeId(0, 0),
];
/** An open path, to show what closure was buying. */
const OPEN_PATH = [nodeId(0, 3), nodeId(1, 3), nodeId(1, 2), nodeId(2, 2), nodeId(3, 2)];

function fmt(x: number): string {
  return x.toFixed(6);
}

/**
 * Gauge invariance, on a lattice you can walk yourself.
 *
 * A holonomy is not gauge invariant. Under a gauge transformation with a group
 * element g at every node, the holonomy of an edge is hit on one end by g at its
 * target and on the other by g inverse at its source. Compose a path and those
 * factors cancel at every interior node, leaving only the two ends exposed. So an
 * open path's holonomy still transforms, and still is not an observable.
 *
 * Close the path and the two ends are the same node. What is left is conjugation,
 * h -> g h g inverse, and a trace does not notice conjugation. That trace, in the
 * spin-j representation, is the Wilson loop: the SU(2) character chi_j(theta) =
 * sin((2j+1)theta/2)/sin(theta/2), where theta is the rotation angle of h. It is
 * the entire gauge-invariant content of a single loop.
 *
 * Rovelli and Smolin built the first version of the theory in 1990 out of exactly
 * these objects. The states were functionals of loops, and they solved the
 * Gauss constraint by construction. The trouble was that Wilson loops on
 * overlapping loops are not independent -- the SU(2) Mandelstam identities relate
 * them -- so the basis was overcomplete. Spin networks are the fix.
 */
export function WilsonLoopBuilder({ className = '' }: { className?: string }) {
  const [edgeSeed, setEdgeSeed] = useState(7);
  const [gaugeSeed, setGaugeSeed] = useState(0);
  const [strength, setStrength] = useState(0.55);
  const [spin, setSpin] = useState(0.5);
  const [path, setPath] = useState<number[]>(PLAQUETTE);

  const baseEdges = useMemo(() => buildEdges(edgeSeed, strength), [edgeSeed, strength]);
  const gauge = useMemo(() => buildGauge(gaugeSeed), [gaugeSeed]);
  const gaugedEdges = useMemo(() => applyGauge(baseEdges, gauge), [baseEdges, gauge]);

  const closed = path.length > 2 && path[0] === path[path.length - 1];

  const readout = useMemo(() => {
    const before = pathSteps(path, baseEdges);
    const after = pathSteps(path, gaugedEdges);
    const hBefore = pathOrderedProduct(before);
    const hAfter = pathOrderedProduct(after);
    return {
      steps: before.length,
      firstEdgeBefore: before.length ? rotationAngle(before[0]) : 0,
      firstEdgeAfter: after.length ? rotationAngle(after[0]) : 0,
      angleBefore: rotationAngle(hBefore),
      angleAfter: rotationAngle(hAfter),
      wilsonBefore: wilsonLoop(hBefore, spin),
      wilsonAfter: wilsonLoop(hAfter, spin),
    };
  }, [path, baseEdges, gaugedEdges, spin]);

  const wilsonDrift = Math.abs(readout.wilsonAfter - readout.wilsonBefore);
  const edgeDrift = Math.abs(readout.firstEdgeAfter - readout.firstEdgeBefore);
  const gaugeApplied = gaugeSeed !== 0;

  const handleNode = (id: number) => {
    setPath((current) => {
      if (current.length === 0) return [id];
      const last = current[current.length - 1];
      if (id === last) return current;
      const isClosed = current.length > 2 && current[0] === current[current.length - 1];
      if (isClosed) return [id];
      return stepEdge(last, id) ? [...current, id] : [id];
    });
  };

  /** Every lattice edge, for drawing. */
  const drawableEdges = useMemo(() => {
    const displayed = gaugeApplied ? gaugedEdges : baseEdges;
    return Object.keys(displayed).map((key) => {
      const [source, target] = edgeEnds(key);
      return { key, source, target, angle: rotationAngle(displayed[key]) };
    });
  }, [baseEdges, gaugedEdges, gaugeApplied]);

  /** The steps of the current path, as line segments with a direction marker. */
  const pathSegments = useMemo(
    () =>
      path.slice(0, -1).map((from, k) => ({
        k,
        from,
        to: path[k + 1],
      })),
    [path]
  );

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <ActionButton onClick={() => setPath(PLAQUETTE)}>
          plaquette
        </ActionButton>
        <ActionButton onClick={() => setPath(BIG_LOOP)}>
          big loop
        </ActionButton>
        <ActionButton onClick={() => setPath(OPEN_PATH)}>
          open path
        </ActionButton>
        <ActionButton onClick={() => setPath((p) => (p.length > 1 ? p.slice(0, -1) : p))}>
          undo step
        </ActionButton>
        <ActionButton onClick={() => setPath([])}>
          clear
        </ActionButton>
        <ActionButton onClick={() => setEdgeSeed((s) => s + 1)} className="ml-auto">
          re-roll the connection
        </ActionButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-md bg-[#0a0a1a] border border-gray-800 p-2">
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full select-none">
            {drawableEdges.map((edge) => {
              const t = Math.min(1, edge.angle / Math.PI);
              return (
                <line
                  key={edge.key}
                  x1={nodeX(edge.source)}
                  y1={nodeY(edge.source)}
                  x2={nodeX(edge.target)}
                  y2={nodeY(edge.target)}
                  stroke="#34d399"
                  strokeOpacity={0.12 + 0.5 * t}
                  strokeWidth={0.8 + 3.2 * t}
                  strokeLinecap="round"
                />
              );
            })}

            {pathSegments.map((segment) => {
              const x1 = nodeX(segment.from);
              const y1 = nodeY(segment.from);
              const x2 = nodeX(segment.to);
              const y2 = nodeY(segment.to);
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const dx = (x2 - x1) / STEP;
              const dy = (y2 - y1) / STEP;
              return (
                <g key={`${segment.k}:${segment.from}:${segment.to}`}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#fbbf24"
                    strokeWidth={3.4}
                    strokeLinecap="round"
                    strokeOpacity={0.9}
                  />
                  <polygon
                    points={`${mx + dx * 7},${my + dy * 7} ${mx - dx * 4 + dy * 4.5},${
                      my - dy * 4 - dx * 4.5
                    } ${mx - dx * 4 - dy * 4.5},${my - dy * 4 + dx * 4.5}`}
                    fill="#fde68a"
                  />
                </g>
              );
            })}

            {Array.from({ length: N * N }, (_, id) => {
              const onPath = path.includes(id);
              const isStart = path.length > 0 && path[0] === id;
              const isEnd = path.length > 0 && path[path.length - 1] === id;
              return (
                <g key={id}>
                  <circle
                    cx={nodeX(id)}
                    cy={nodeY(id)}
                    r={isStart || isEnd ? 6.5 : 4}
                    fill={
                      isStart && closed
                        ? '#fbbf24'
                        : isStart
                          ? '#f472b6'
                          : isEnd
                            ? '#fbbf24'
                            : onPath
                              ? '#a7f3d0'
                              : gaugeApplied
                                ? '#7c3aed'
                                : '#475569'
                    }
                  />
                  <circle
                    cx={nodeX(id)}
                    cy={nodeY(id)}
                    r={16}
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={() => handleNode(id)}
                  />
                </g>
              );
            })}
          </svg>
          <div className="mt-1 flex flex-wrap gap-x-3 text-[10px] text-gray-500 font-mono">
            <span>click a neighbouring node to extend the path</span>
            <span className="text-amber-300">
              {closed ? 'closed loop' : path.length > 1 ? 'open path' : 'no path yet'}
            </span>
            <span className="ml-auto">{readout.steps} edges</span>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-[10px] uppercase tracking-wide text-gray-500">spin j</span>
            {SPINS.map((j) => (
              <ToggleButton pressed={spin === j} onPressedChange={() => setSpin(j)} key={j}>
                {SPIN_LABELS[String(j)]}
              </ToggleButton>
            ))}
            <ActionButton
              primary
              tone="violet"
              onClick={() => setGaugeSeed((s) => s + 1)}
              className="ml-auto"
            >
              gauge transform
            </ActionButton>
            {gaugeApplied && (
              <ActionButton onClick={() => setGaugeSeed(0)}>
                undo gauge
              </ActionButton>
            )}
          </div>

          <div className="rounded-lg border border-gray-800 bg-gray-950/60 overflow-hidden">
            <div className="grid grid-cols-3 text-[10px] uppercase tracking-wide text-gray-500 px-3 py-2 border-b border-gray-800">
              <span>quantity</span>
              <span className="text-right">as seeded</span>
              <span className="text-right">after gauge</span>
            </div>
            {[
              {
                label: 'first edge, angle',
                a: readout.firstEdgeBefore,
                b: readout.firstEdgeAfter,
                invariant: false,
              },
              {
                label: 'path holonomy, angle',
                a: readout.angleBefore,
                b: readout.angleAfter,
                invariant: closed,
              },
              {
                label: `Wilson trace, j = ${SPIN_LABELS[String(spin)]}`,
                a: readout.wilsonBefore,
                b: readout.wilsonAfter,
                invariant: closed,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-3 px-3 py-2 text-xs border-b border-gray-800/60 last:border-b-0"
              >
                <span className="text-gray-400">{row.label}</span>
                <span className="font-mono text-right text-gray-300">{fmt(row.a)}</span>
                <span
                  className={`font-mono text-right ${
                    row.invariant ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {fmt(row.b)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                change in the first edge
              </div>
              <div className="font-mono text-rose-300">{edgeDrift.toExponential(2)}</div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                change in the Wilson trace
              </div>
              <div
                className={`font-mono ${
                  closed && wilsonDrift < 1e-9 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {wilsonDrift.toExponential(2)}
              </div>
            </div>
          </div>

          <label className="block mt-3 text-xs text-gray-400">
            <div className="flex justify-between mb-1">
              <span>how curved the lattice connection is</span>
              <span className="font-mono text-emerald-300">{strength.toFixed(2)}</span>
            </div>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {closed
          ? 'Press the gauge transform button. Every node gets its own random SU(2) element, so every individual edge holonomy changes, and the top row of the table moves. The bottom two rows do not: for a closed loop the gauge elements at the interior nodes cancel in pairs and the two ends are the same node, so the holonomy is merely conjugated, and neither its rotation angle nor its character notices. The Wilson trace agrees to every digit the arithmetic has. That number, and not the connection, is what the theory is allowed to call an observable. Turn the curvature slider to zero and every trace collapses to 2j + 1, the dimension of the representation, because a flat connection has trivial holonomy.'
          : 'This path is open, so the gauge elements cancel at the interior nodes but not at the two ends. The holonomy is left multiplied by one group element and right multiplied by another, and a trace cannot survive that. Both of the bottom rows move when you press gauge transform. Close the path back onto its starting node and they stop moving. Closure is exactly what buys the invariance.'}
      </p>
    </div>
  );
}

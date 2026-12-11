'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  MAX_TRIANGLES,
  PROJECTIVE,
  SPHERE,
  TORUS,
  compact,
  connectedSum,
  counts,
  edgesOf,
  flipEdge,
  isOrientable,
  layout,
  splitEdge,
  subdivideTriangle,
  surfaceName,
  type Triangulation,
} from '@/lib/topology/triangulation';
import { INK } from '../shared/palette';

/**
 * Edit a triangulated surface and watch V − E + F. Subdividing, splitting and flipping change the
 * counts but never χ; a connected sum with a torus or a projective plane lowers χ by 2 or 1.
 */

type Start = 'sphere' | 'torus' | 'projective';
const STARTS: { value: Start; label: string; t: Triangulation }[] = [
  { value: 'sphere', label: 'Tetrahedron (sphere)', t: SPHERE },
  { value: 'torus', label: 'Seven-vertex torus', t: TORUS },
  { value: 'projective', label: 'Six-vertex projective plane', t: PROJECTIVE },
];

interface State {
  t: Triangulation;
  pos: Map<number, [number, number]>;
  log: { move: string; V: number; E: number; F: number; chi: number }[];
  picked: [number, number] | null;
  turn: number;
}

const initial = (t: Triangulation, label: string): State => {
  const c = counts(t);
  return { t, pos: layout(t), log: [{ move: label, ...c }], picked: null, turn: 0 };
};

export function TriangulationLab() {
  const [start, setStart] = useState<Start>('sphere');
  const [history, setHistory] = useState<State[]>(() => [initial(SPHERE, 'Start: tetrahedron')]);
  const [note, setNote] = useState<string | null>(null);
  const state = history[history.length - 1];
  const { t, pos, picked } = state;
  const c = counts(t);
  const orientable = useMemo(() => isOrientable(t), [t]);
  const edges = useMemo(() => edgesOf(t), [t]);
  const full = t.tris.length >= MAX_TRIANGLES;

  const apply = (next: Triangulation, move: string, extra = '') => {
    const nt = compact(next);
    const nc = counts(nt);
    // Compacting renumbers vertices; carry positions over by keeping ids where they survive.
    const newPos = layout(nt, nt.n === next.n ? pos : new Map(), nt.n === next.n ? 60 : 160);
    setHistory((h) => [...h.slice(-40), { t: nt, pos: newPos, log: [...state.log.slice(-7), { move, ...nc }], picked: null, turn: state.turn + 1 }]);
    setNote(extra || null);
  };

  const pickEdge = (): [number, number] => picked ?? edges[(state.turn * 7 + 3) % edges.length];

  const subdivide = () => {
    // A triangle beside the picked edge, or a different one each time.
    const i = picked ? t.tris.findIndex((tri) => tri.includes(picked[0]) && tri.includes(picked[1])) : (state.turn * 5) % t.tris.length;
    apply(subdivideTriangle(t, Math.max(0, i)), 'Subdivide a triangle');
  };
  const split = () => {
    const [a, b] = pickEdge();
    apply(splitEdge(t, a, b), 'Split an edge');
  };
  const flip = () => {
    const order = picked ? [picked] : edges.map((_, k) => edges[(k + state.turn * 7) % edges.length]);
    for (const [a, b] of order) {
      const f = flipEdge(t, a, b);
      if (f) return apply(f, 'Flip an edge');
    }
    setNote(picked ? 'That edge cannot be flipped: the new edge would join two points that are already joined, or leave a point with too few triangles.' : 'No edge can be flipped here.');
  };
  const sum = (other: Triangulation, move: string) => apply(connectedSum(t, other, state.turn % t.tris.length, 0), move);

  const reset = (s: Start) => {
    setStart(s);
    const entry = STARTS.find((x) => x.value === s)!;
    setHistory([initial(entry.t, `Start: ${entry.label.toLowerCase()}`)]);
    setNote(null);
  };

  const last = state.log[state.log.length - 1];
  const prev = state.log[state.log.length - 2];
  let callout: string;
  if (note) callout = note;
  else if (!prev) callout = 'Change the triangulation with the buttons, or click an edge first to choose where. Watch which numbers change and which one does not.';
  else if (last.chi === prev.chi)
    callout = `${last.move}: V went ${prev.V} → ${last.V}, E ${prev.E} → ${last.E}, F ${prev.F} → ${last.F}. The changes cancel, and χ stays ${last.chi}. The surface is the same; only its triangulation changed.`;
  else
    callout = `${last.move}: χ went from ${prev.chi} to ${last.chi}. Cutting a triangle out of each surface loses 2 faces, and gluing the holes merges 3 points and 3 edges, so χ(S # T) = χ(S) + χ(T) − 2. The surface is now the ${surfaceName(last.chi, orientable)}.`;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_15rem]">
        <div className="p-2">
          <svg viewBox="-1.12 -1.12 2.24 2.24" width="100%" style={{ maxWidth: 420, display: 'block', margin: '0 auto' }} role="img" aria-label={`The vertices and edges of a triangulation with ${c.V} points, ${c.E} edges and ${c.F} triangles. Click an edge to choose it.`}>
            <rect x={-1.12} y={-1.12} width={2.24} height={2.24} fill={INK.background} rx={0.04} />
            {edges.map(([a, b]) => {
              const p = pos.get(a);
              const q = pos.get(b);
              if (!p || !q) return null;
              const on = picked && ((picked[0] === a && picked[1] === b) || (picked[0] === b && picked[1] === a));
              return (
                <g key={`${a}-${b}`} role="button" aria-label={`Edge from point ${a + 1} to point ${b + 1}`} className="cursor-pointer" onClick={() => setHistory((h) => [...h.slice(0, -1), { ...state, picked: on ? null : [a, b] }])}>
                  <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="transparent" strokeWidth={0.06} />
                  <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={on ? INK.highlight : INK.space} strokeOpacity={on ? 1 : 0.55} strokeWidth={on ? 0.016 : 0.007} />
                </g>
              );
            })}
            {[...pos.entries()].map(([v, p]) => (
              <circle key={v} cx={p[0]} cy={p[1]} r={c.V > 60 ? 0.014 : 0.022} fill={INK.path} />
            ))}
          </svg>
        </div>
        <div className="grid grid-cols-2 content-start gap-3 p-4 md:grid-cols-1">
          <DemoStat value={`${c.V} − ${c.E} + ${c.F}`} label="V − E + F" />
          <DemoStat value={c.chi} label="Euler characteristic χ" tone="purple" />
          <DemoStat value={orientable ? 'yes' : 'no'} label="Orientable" tone={orientable ? 'emerald' : 'rose'} />
          <DemoStat value={surfaceName(c.chi, orientable)} label="The surface" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Start from" options={STARTS.map(({ value, label }) => ({ value, label }))} value={start} onValueChange={reset} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={subdivide} disabled={full}>
            Subdivide a triangle
          </ActionButton>
          <ActionButton onClick={split} disabled={full}>
            Split an edge
          </ActionButton>
          <ActionButton onClick={flip}>Flip an edge</ActionButton>
          <ActionButton primary onClick={() => sum(TORUS, 'Add a handle (# torus)')} disabled={full}>
            Add a handle
          </ActionButton>
          <ActionButton primary onClick={() => sum(PROJECTIVE, 'Add a crosscap (# projective plane)')} disabled={full}>
            Add a crosscap
          </ActionButton>
          <ActionButton onClick={() => { setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h)); setNote(null); }} disabled={history.length <= 1}>
            Undo
          </ActionButton>
        </div>
        <ol className="space-y-0.5 font-mono text-xs text-muted-foreground">
          {state.log.map((e, i) => (
            <li key={i}>
              {e.move}: {e.V} − {e.E} + {e.F} = {e.chi}
            </li>
          ))}
        </ol>
        <DemoCallout>{full ? `The triangulation has reached ${MAX_TRIANGLES} triangles, the most this page draws. Undo or start again.` : callout}</DemoCallout>
        <DemoNote>
          The picture shows the points and edges flattened onto the page by a spring layout, so edges cross where the surface does not. The triangles themselves live on the
          surface. Connected sums glue in the seven-vertex torus or the six-vertex projective plane.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

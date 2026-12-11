'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { formatF, freeReduce, liftToTree, reducedWords, treePosition, type FWord, type Gen } from '@/lib/topology/freeGroup';
import type { Pt } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';
import { GEN_COLOURS } from './PuncturedLoops';

/**
 * Lifting loops to covering spaces. A loop on the circle lifts to a path on the helix above it,
 * which ends as many levels up as the loop has turns. A loop on the figure eight lifts to a walk on
 * the tree in which every vertex has four edges, and it ends at the vertex named by its reduced word.
 */

const MAX_QUARTERS = 12;
const MAX_LETTERS = 30;
const TREE_DEPTH = 5;
const RISE = 0.3;

function HelixLift() {
  const [steps, setSteps] = useState<number[]>([1, 1, 1, 1, 1]);
  const q = steps.reduce((s, x) => s + x, 0);
  const closed = q % 4 === 0;
  // Oblique view of the helix (cos θ, sin θ, θ/2π) above the circle.
  const helix = (theta: number): Pt => [0.85 * Math.cos(theta), -(0.22 * Math.sin(theta) + (RISE * theta) / (2 * Math.PI))];
  const circle = (theta: number): Pt => [0.85 * Math.cos(theta), -(0.22 * Math.sin(theta)) + 1.85];
  const range = Array.from({ length: 6 * 64 + 1 }, (_, k) => -6 * Math.PI + (k * Math.PI) / 32);
  // The lifted path, one quarter turn per step.
  const lifted: Pt[] = [];
  let theta = 0;
  lifted.push(helix(0));
  for (const s of steps) {
    for (let i = 1; i <= 16; i++) lifted.push(helix(theta + (s * (Math.PI / 2) * i) / 16));
    theta += (s * Math.PI) / 2;
  }
  const end = helix(theta);
  const add = (s: number) => setSteps((st) => (Math.abs(q + s) <= MAX_QUARTERS && st.length < 64 ? [...st, s] : st));
  return (
    <>
      <svg viewBox="-1.1 -1.25 2.2 3.5" width="100%" style={{ maxWidth: 300, display: 'block', margin: '0 auto' }} role="img" aria-label={`A helix above a circle. The loop's lift climbs ${q / 4} turns.`}>
        <rect x={-1.1} y={-1.25} width={2.2} height={3.5} fill={INK.background} rx={0.04} />
        <polyline points={range.map((t) => helix(t).join(',')).join(' ')} fill="none" stroke={INK.space} strokeOpacity={0.45} strokeWidth={0.012} />
        {[-3, -2, -1, 0, 1, 2, 3].map((k) => {
          const p = helix(2 * Math.PI * k);
          return (
            <g key={k}>
              <circle cx={p[0]} cy={p[1]} r={0.03} fill={k === 0 ? INK.highlight : INK.dim} />
              <text x={p[0] + 0.07} y={p[1] + 0.03} fontSize={0.08} fill={INK.dim}>
                {k}
              </text>
            </g>
          );
        })}
        <polyline points={lifted.map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.path} strokeWidth={0.025} />
        <circle cx={end[0]} cy={end[1]} r={0.045} fill={closed ? INK.open : INK.image} />
        <polyline points={Array.from({ length: 65 }, (_, k) => (k * Math.PI) / 32).map((t) => circle(t).join(',')).join(' ')} fill="none" stroke={INK.space} strokeWidth={0.02} />
        <circle cx={circle(0)[0]} cy={circle(0)[1]} r={0.035} fill={INK.highlight} />
        <circle cx={circle(theta)[0]} cy={circle(theta)[1]} r={0.03} fill={INK.path} />
        <text x={0} y={2.12} fontSize={0.09} fill={INK.dim} textAnchor="middle">
          the circle below
        </text>
      </svg>
      <div className="flex flex-wrap gap-2">
        <ActionButton onClick={() => add(1)} disabled={q >= MAX_QUARTERS}>
          Quarter turn anticlockwise
        </ActionButton>
        <ActionButton onClick={() => add(-1)} disabled={q <= -MAX_QUARTERS}>
          Quarter turn clockwise
        </ActionButton>
        <ActionButton onClick={() => setSteps([])} disabled={!steps.length}>
          Clear
        </ActionButton>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <DemoStat value={`${q} quarter${Math.abs(q) === 1 ? '' : 's'}`} label="Net turning so far" />
        <DemoStat value={closed ? q / 4 : '—'} label="Level the lift ends on: the winding number" tone="purple" />
      </div>
      <DemoCallout>
        {!closed
          ? 'The path has not come back to the base point yet, so it is not a loop. Its lift stops part of the way between two levels.'
          : q === 0
            ? 'Back at the base point, and the lift is back at level 0: it is a closed loop upstairs too, and the loop shrinks to a point.'
            : `A loop on the circle, but its lift on the helix ends at level ${q / 4}, not where it started. Lifts are unique once the start is chosen, and homotopic loops lift to paths with the same end, so the end level is an invariant: the winding number.`}
      </DemoCallout>
    </>
  );
}

function TreeLift() {
  const [word, setWord] = useState<FWord>([
    { g: 0, e: 1 },
    { g: 1, e: 1 },
    { g: 0, e: -1 },
    { g: 1, e: -1 },
  ]);
  const vertices = useMemo(() => reducedWords(TREE_DEPTH), []);
  const visits = liftToTree(word);
  const reduced = freeReduce(word);
  const path = visits.map((v) => treePosition(v));
  const end = path[path.length - 1];
  const add = (x: Gen) => setWord((w) => (w.length < MAX_LETTERS ? [...w, x] : w));
  return (
    <>
      <svg viewBox="-1.05 -1.05 2.1 2.1" width="100%" style={{ maxWidth: 400, display: 'block', margin: '0 auto' }} role="img" aria-label={`The tree covering the figure eight, drawn to depth ${TREE_DEPTH}, with the lift of ${formatF(word)}.`}>
        <rect x={-1.05} y={-1.05} width={2.1} height={2.1} fill={INK.background} rx={0.03} />
        {vertices.slice(1).map((w, k) => {
          const a = treePosition(w.slice(0, -1));
          const b = treePosition(w);
          return <line key={k} x1={a[0]} y1={-a[1]} x2={b[0]} y2={-b[1]} stroke={GEN_COLOURS[w[w.length - 1].g]} strokeOpacity={0.4} strokeWidth={0.006 + 0.01 * Math.pow(0.6, w.length)} />;
        })}
        <polyline points={path.map((p) => `${p[0]},${-p[1]}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={0.016} strokeLinejoin="round" />
        <circle cx={0} cy={0} r={0.03} fill={INK.highlight} />
        <circle cx={end[0]} cy={-end[1]} r={0.028} fill={reduced.length ? INK.image : INK.open} />
      </svg>
      <div className="flex flex-wrap gap-2">
        {[
          { g: 0, e: 1 },
          { g: 0, e: -1 },
          { g: 1, e: 1 },
          { g: 1, e: -1 },
        ].map((x) => (
          <ActionButton key={`${x.g}${x.e}`} onClick={() => add(x as Gen)} disabled={word.length >= MAX_LETTERS}>
            {x.g === 0 ? 'a' : 'b'}
            {x.e === -1 ? '⁻¹' : ''}
          </ActionButton>
        ))}
        <ActionButton onClick={() => setWord((w) => w.slice(0, -1))} disabled={!word.length}>
          Undo
        </ActionButton>
        <ActionButton onClick={() => setWord([])} disabled={!word.length}>
          Clear
        </ActionButton>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <DemoStat value={formatF(word)} label="Loop on the figure eight" />
        <DemoStat value={formatF(reduced)} label="Vertex where the lift ends" tone={reduced.length ? 'purple' : 'emerald'} />
      </div>
      <DemoCallout>
        {reduced.length === 0
          ? word.length
            ? 'The lift walks out and retraces its steps to the root: a closed loop in the tree. So the loop on the figure eight is trivial.'
            : 'Add letters. a moves right (left for a⁻¹), b moves up (down for b⁻¹), and each edge of the tree maps onto a petal of the figure eight.'
          : `The lift ends at the vertex ${formatF(reduced)}, not at the root, so the loop cannot be shrunk. The tree has no loops, so the walk to any vertex is unique: vertices of the tree and elements of the free group are the same thing.${reduced.length > TREE_DEPTH ? ' (This end lies deeper than the tree is drawn.)' : ''}`}
      </DemoCallout>
    </>
  );
}

export function CoveringSpaces() {
  const [space, setSpace] = useState<'circle' | 'eight'>('circle');
  return (
    <DemoFrame>
      <DemoControls className="border-t-0">
        <OptionGroup
          aria-label="Space"
          options={[
            { value: 'circle', label: 'Circle and helix' },
            { value: 'eight', label: 'Figure eight and tree' },
          ]}
          value={space}
          onValueChange={setSpace}
        />
        {space === 'circle' ? <HelixLift /> : <TreeLift />}
        <DemoNote>
          {space === 'circle'
            ? 'The helix sits above the circle and projects straight down onto it; each level is a copy of the base point.'
            : `The tree is drawn to depth ${TREE_DEPTH} (${vertices(TREE_DEPTH)} vertices), each level shorter than the last so it fits; the real tree goes on for ever, every vertex meeting four edges.`}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const vertices = (d: number) => 1 + 4 * ((Math.pow(3, d) - 1) / 2);

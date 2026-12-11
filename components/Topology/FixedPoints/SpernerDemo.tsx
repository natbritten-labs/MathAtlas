'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Topology/shared/palette';
import { seededRandom } from '@/lib/topology/plane-curves';
import { boundaryDoors, defaultColouring, doorWalks, rainbowTriangles, randomColouring, spernerGrid } from '@/lib/topology/sperner';

/**
 * Sperner's lemma on a triangle you colour. Corners are fixed, edge vertices may only use their
 * edge's two colours, and inside vertices anything. The door-to-door walk, run one step at a time,
 * always reaches a small triangle with all three colours, and there is always an odd number of them.
 */

const W = 400;
const H = 360;
const CORNERS: [number, number][] = [
  [24, H - 24],
  [W - 24, H - 24],
  [W / 2, 24],
];
/** Rose, sky and amber for colours 0, 1 and 2. */
const LABEL_COLOURS = [colourOf(4), colourOf(1), colourOf(2)];
const NAMES = ['rose', 'sky', 'amber'];

export function SpernerDemo() {
  const [n, setN] = useState(6);
  const grid = useMemo(() => spernerGrid(n), [n]);
  const [colours, setColours] = useState<number[]>(() => randomColouring(spernerGrid(6), seededRandom(7)));
  const [step, setStep] = useState(0);
  const seed = useRef(8);

  // Keep the colouring valid when n changes.
  const cols = colours.length === grid.vertices.length ? colours : defaultColouring(grid);
  const pos = (k: number): [number, number] => {
    const { i, j } = grid.vertices[k];
    const c = grid.n - i - j;
    return [(i * CORNERS[0][0] + j * CORNERS[1][0] + c * CORNERS[2][0]) / grid.n, (i * CORNERS[0][1] + j * CORNERS[1][1] + c * CORNERS[2][1]) / grid.n];
  };
  const rainbow = useMemo(() => rainbowTriangles(grid, cols), [grid, cols]);
  const walks = useMemo(() => doorWalks(grid, cols), [grid, cols]);
  const doors = useMemo(() => boundaryDoors(grid, cols), [grid, cols]);
  const flat = useMemo(() => walks.flatMap((w, wi) => w.triangles.map((t) => ({ walk: wi, tri: t }))), [walks]);
  const shown = flat.slice(0, step);
  const done = step >= flat.length;
  const rainbowSet = new Set(rainbow);
  const current = shown.length ? shown[shown.length - 1] : null;

  const setSize = (v: number) => {
    setN(v);
    setColours(defaultColouring(spernerGrid(v)));
    setStep(0);
  };
  const recolour = (k: number) => {
    const allowed = grid.vertices[k].allowed;
    if (allowed.length < 2) return;
    setColours(cols.map((c, i) => (i === k ? allowed[(allowed.indexOf(c) + 1) % allowed.length] : c)));
    setStep(0);
  };

  const walk = current ? walks[current.walk] : null;
  const walkEnded = !!walk && walk.triangles[walk.triangles.length - 1] === current!.tri;
  let message: string;
  if (step === 0)
    message = `${doors.length} door${doors.length === 1 ? '' : 's'} (rose–sky edges) on the bottom edge: always an odd number, because walking along it the colour changes from rose to sky one more time than back. ${rainbow.length} small triangle${rainbow.length === 1 ? ' shows' : 's show'} all three colours, also odd. Press Step to walk in through a door.`;
  else if (walk && walkEnded && walk.end === 'rainbow')
    message = `The walk has reached a triangle with all three colours, after ${walk.triangles.length} step${walk.triangles.length === 1 ? '' : 's'}. It cannot loop back on itself, because every triangle it passes through has exactly two doors, and there are only finitely many triangles.`;
  else if (walk && walkEnded)
    message = 'This walk came back out through another door on the bottom edge. Doors on the edge pair up this way, and since there is an odd number of them, some walk is left over: it must end inside, at a triangle with all three colours.';
  else message = 'Each triangle the walk enters has a door it came in by. If it is not fully coloured it has exactly one other door, and the walk goes through it.';

  return (
    <DemoFrame>
      <div className="p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="mx-auto block max-w-[520px] rounded" style={{ background: INK.background }} role="group" aria-label="A triangle cut into small triangles, with coloured vertices you can click">
          {grid.triangles.map((t, k) => {
            const pts = t.map(pos);
            const walked = shown.some((s) => s.tri === k);
            return (
              <polygon
                key={k}
                points={pts.map((p) => p.join(',')).join(' ')}
                fill={walked ? INK.open : rainbowSet.has(k) ? INK.highlight : 'transparent'}
                fillOpacity={walked ? 0.45 : rainbowSet.has(k) ? 0.22 : 0}
                stroke={INK.grid}
                strokeWidth={1}
              />
            );
          })}
          {grid.triangles.flatMap((t, k) =>
            [
              [t[0], t[1]],
              [t[1], t[2]],
              [t[2], t[0]],
            ]
              .filter(([a, b]) => cols[a] + cols[b] === 1 && cols[a] !== cols[b] && a < b)
              .map(([a, b]) => {
                const [p, q] = [pos(a), pos(b)];
                return <line key={`${k}-${a}-${b}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={INK.text} strokeOpacity={0.55} strokeWidth={2.2} strokeDasharray="4 3" />;
              })
          )}
          {grid.vertices.map((v, k) => {
            const [x, y] = pos(k);
            const editable = v.allowed.length > 1;
            return (
              <circle
                key={k}
                cx={x}
                cy={y}
                r={Math.max(5, 11 - grid.n * 0.4)}
                fill={LABEL_COLOURS[cols[k]]}
                stroke={editable ? INK.background : INK.text}
                strokeWidth={editable ? 1.5 : 2.5}
                role={editable ? 'button' : undefined}
                aria-label={editable ? `Vertex ${k + 1}, ${NAMES[cols[k]]}: click to change` : undefined}
                style={{ cursor: editable ? 'pointer' : 'default' }}
                onClick={() => recolour(k)}
              />
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rainbow.length} label="triangles with all three colours" />
          <DemoStat value={doors.length} label="doors on the bottom edge" />
          <DemoStat value={`${Math.min(step, flat.length)} / ${flat.length}`} label="steps walked" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <LabeledSlider label="small triangles along each side" value={n} min={2} max={12} onValueChange={setSize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setStep((s) => Math.min(flat.length, s + 1))} disabled={done}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setStep(flat.length)} disabled={done}>
            Walk to the end
          </ActionButton>
          <ActionButton onClick={() => setStep(0)} disabled={step === 0}>
            Reset the walk
          </ActionButton>
          <ActionButton
            onClick={() => {
              setColours(randomColouring(grid, seededRandom(seed.current++)));
              setStep(0);
            }}
          >
            Random colouring
          </ActionButton>
        </div>
        <DemoNote>
          Click a vertex to change its colour. Corners (ringed in white) are fixed; a vertex on an edge can only take the colours of that edge’s two corners.
          Doors, the rose–sky edges, are dashed; walked triangles are green and the fully coloured ones yellow.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

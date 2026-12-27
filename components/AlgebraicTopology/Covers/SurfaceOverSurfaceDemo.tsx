'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { eulerCount, ringOfHandles } from '@/lib/algebraic-topology/surface';
import { Callout, HUES, INK, Pair, Panel, Scene3, signed, useGlide, type Shape3 } from '../shared/kit';
import { blendHex, meet, skin } from '../shared/draw';

const TAU = 2 * Math.PI;
const ANGLE = (p: readonly number[]) => Math.atan2(p[1], p[0]);
const turned = (p: readonly number[], a: number): number[] => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
/** A ring with n handles lies n times over a ring with one. */
export function SurfaceOverSurfaceDemo() {
  const [n, setN] = useState(3);
  const [paint, setPaint] = useState(true);
  const upper = useMemo(() => ringOfHandles(n), [n]);
  const lower = useMemo(() => ringOfHandles(1, 26), []);
  const [corner, setCorner] = useState({ n: 3, at: 210 });
  const deck = useGlide(0, 1.6);
  const point = upper.points[corner.n === n ? corner.at % upper.points.length : 210 % upper.points.length];
  const [rho, z] = [Math.hypot(point[0], point[1]), point[2]];
  const theta = ANGLE(point);
  const lifts = Array.from({ length: n }, (_, k) => turned(point, (TAU * k) / n));
  const below = [rho * Math.cos(n * theta), rho * Math.sin(n * theta), z];
  const sheet = (p: readonly number[]) => Math.floor((((ANGLE(p) / TAU + 0.5 / n) % 1) + 1) % 1 * n) % n;
  const up = useMemo((): Shape3 => {
    const turn = (deck.now * TAU) / n;
    const s = { faces: upper.faces, points: upper.points.map((p) => turned(p, turn)), normals: upper.normals.map((p) => turned(p, turn)) };
    return {
      faces: skin(s, INK.space, paint ? { corner: upper.points.map((p) => blendHex(HUES[sheet(p)], '#1e1b2e', 0.12)) } : {}),
      balls: lifts.map((p, k) => ({ at: turned(p, turn), colour: k ? '#e2e8f0' : INK.loop, r: 0.085, id: k })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sheets and lifts follow from n and the point
  }, [upper, paint, deck.now, n, point]);
  const down = useMemo((): Shape3 => ({ faces: skin(lower, INK.hollow), balls: [{ at: below, colour: INK.loop, r: 0.1 }] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the place below follows from the point
    [lower, point, n]);
  const [e0, e1] = [eulerCount(lower), eulerCount(upper)];
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`Above: ${n + 1} holes. Pull any dot`}>
          <Scene3 key={n} shape={up} reach={2.05} label={`A surface with ${n + 1} handles`} height={(w) => Math.min(410, Math.max(290, w * 0.9))} start={[[1, 0, 0], [0, 0.88, 0.47], [0, -0.47, 0.88]]}
            grab={(hit, eye) => (hit.kind !== 'ball' ? null : {
              move: (x, y) => {
                const m = meet(eye, upper, x, y);
                if (!m) return;
                const goal = turned(upper.points[m.corner], (-TAU * hit.id) / n);
                let [best, far] = [0, Infinity];
                upper.points.forEach((p, i) => {
                  const d = Math.hypot(p[0] - goal[0], p[1] - goal[1], p[2] - goal[2]);
                  if (d < far) [best, far] = [i, d];
                });
                setCorner({ n, at: best });
              },
            })} />
        </Panel>
        <Panel title="Below: 2 holes">
          <Scene3 shape={down} reach={2.05} label="A surface with 2 handles" height={(w) => Math.min(410, Math.max(290, w * 0.9))} start={[[1, 0, 0], [0, 0.88, 0.47], [0, -0.47, 0.88]]} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Sheets" value={n} onValueChange={setN} options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: v === 1 ? '1 sheet' : `${v} sheets` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={deck.moving || n === 1} onClick={() => { deck.set(0); deck.go(1); }}>Make the move that nobody below can notice</ActionButton>
          <ToggleButton pressed={paint} onPressedChange={setPaint}>Colour the sheets</ToggleButton>
          <ActionButton onClick={() => setCorner({ n, at: Math.floor(Math.random() * upper.points.length) })}>Another point</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${signed(e1)} = ${n} × (${signed(e0)})`} label="V − E + F above and below, counted on the two meshes in the picture’s own triangles" />
          <DemoStat value={`${n + 1} and 2`} label="handles above and below" tone="cyan" />
        </div>
        <Callout>Each coloured stretch above lies once over the whole surface below. One point below has {n === 1 ? 'one point' : `${n} points`} above it, and {n === 1 ? 'nothing is gained.' : `they move together. Since every corner, edge and triangle below has ${n} copies above, V − E + F is multiplied by ${n}. From 2 − 2g it follows that the surface above has g = ${n} + 1 handles.`}</Callout>
        <DemoNote>The central hole of the ring counts as one of the holes. The map downwards keeps the distance from the axis and multiplies the angle by {n}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

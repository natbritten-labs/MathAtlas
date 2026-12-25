'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { power, randomGraph, trianglesByListing, trianglesByMatrix } from '@/lib/fast-multiplication/graphs';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

const N = 9;

/** Powers of the adjacency matrix count walks; the diagonal of the cube counts triangles. */
export function WalksAndTriangles() {
  const [seed, setSeed] = useState(4);
  const [k, setK] = useState(3);
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(1);
  const adj = useMemo(() => randomGraph(N, 0.4, makeRandom(seed)), [seed]);
  const walks = useMemo(() => power(adj, k), [adj, k]);
  const listed = useMemo(() => trianglesByListing(adj), [adj]);
  const counted = useMemo(() => trianglesByMatrix(adj), [adj]);
  const at = (i: number) => [Math.cos((2 * Math.PI * i) / N - Math.PI / 2), Math.sin((2 * Math.PI * i) / N - Math.PI / 2)] as const;
  const pick = (i: number) => {
    if (i === from) return;
    setTo(from);
    setFrom(i);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>A random network of {N} points. Press a point to make it the start; the previous start becomes the end. Triangles are shaded.</Caption>
        <div className="grid gap-3 sm:grid-cols-2">
          <PixelSvg height={260} label={`Graph with ${listed.length} triangles`}>
            {(w, h) => {
              const r = Math.min(w, h) / 2 - 22;
              const p = (i: number) => [w / 2 + r * at(i)[0], h / 2 + r * at(i)[1]] as const;
              return (
                <>
                  {listed.map(([a, b, c], t) => (
                    <polygon key={t} points={[a, b, c].map((i) => p(i).join(',')).join(' ')} fill={INK.product} opacity={0.15} />
                  ))}
                  {adj.flatMap((row, a) => row.map((on, b) => (on && a < b ? <line key={`${a}-${b}`} x1={p(a)[0]} y1={p(a)[1]} x2={p(b)[0]} y2={p(b)[1]} stroke={INK.axis} /> : null)))}
                  {adj.map((_, i) => (
                    <g key={i} role="button" tabIndex={0} aria-label={`Point ${i + 1}`} onClick={() => pick(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(i)} style={{ cursor: 'pointer' }}>
                      <circle cx={p(i)[0]} cy={p(i)[1]} r={14} fill={i === from ? INK.a : i === to ? INK.b : INK.panel} stroke={INK.text} strokeWidth={1} />
                      <text x={p(i)[0]} y={p(i)[1] + 4} fontSize={12} textAnchor="middle" fill={i === from || i === to ? '#0a0a1a' : INK.text}>{i + 1}</text>
                    </g>
                  ))}
                </>
              );
            }}
          </PixelSvg>
          <div className="space-y-1">
            <p className="text-xs" style={{ color: INK.dim }}>
              A<sup>{k}</sup>: the entry in row i, column j counts walks of {k} steps from i to j.
            </p>
            <div className="inline-grid gap-px font-mono text-[11px]" style={{ gridTemplateColumns: `repeat(${N}, 26px)` }}>
              {walks.flatMap((row, i) =>
                row.map((v, j) => (
                  <span
                    key={`${i}-${j}`}
                    className="flex h-[22px] items-center justify-center rounded-sm"
                    style={{ background: i === from && j === to ? INK.picked : i === j && k === 3 ? 'rgba(167, 139, 250, 0.3)' : INK.panel, color: i === from && j === to ? '#0a0a1a' : INK.text }}
                  >
                    {v}
                  </span>
                )),
              )}
            </div>
          </div>
        </div>
        <Key items={[[INK.a, 'start'], [INK.b, 'end'], [INK.picked, 'the walks between them'], [INK.product, <span key="t">triangles; on the diagonal of A<sup>3</sup>, each counted six times</span>]]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Steps in a walk" value={k} min={1} max={6} onValueChange={setK} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New network</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={walks[from][to]} label={`walks of ${k} steps, ${from + 1} to ${to + 1}`} tone="violet" />
          <DemoStat value={counted} label={<>triangles from A<sup>3</sup></>} />
          <DemoStat value={listed.length} label="triangles by listing" />
        </div>
        <DemoCallout>
          {walks[from][to]} {walks[from][to] === 1 ? 'walk' : 'walks'} of {k} {k === 1 ? 'step' : 'steps'} from {from + 1} to {to + 1}. The trace of A<sup>3</sup> divided by 6 gives {counted} {counted === 1 ? 'triangle' : 'triangles'}
          {counted === listed.length ? ', the same as listing them one by one.' : ', but listing finds a different number, which should never happen.'}
        </DemoCallout>
        <DemoNote>
          Counting triangles by listing checks every triple of points, about n<sup>3</sup>/6 of them. Through A<sup>3</sup> it costs two matrix products, so in principle about n<sup>ω</sup> steps. The same idea gives the fastest known ways to decide whether a
          graph has a triangle at all and to find shortest paths in networks without lengths on the links.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

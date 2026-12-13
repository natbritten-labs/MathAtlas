'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { boxCounts, ceilDiv, spreadEvenly } from '@/lib/proofs/pigeonhole';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK, colourOf } from '../shared/palette';

/**
 * The generalised pigeonhole principle on objects the reader drops into boxes. The dashed line
 * marks ⌈n/k⌉, the height some box must reach however the objects are placed.
 */

const W = 360;
const H = 220;
const TOP = 26;
const FLOOR = 186;
const MAX_OBJECTS = 48;

export function PigeonholeBoxes() {
  const [k, setK] = useState(5);
  const [boxes, setBoxes] = useState<number[]>(() => spreadEvenly(4, 5));
  const [seed, setSeed] = useState(1);

  const n = boxes.length;
  const counts = boxCounts(boxes, k);
  const most = Math.max(0, ...counts);
  const bound = ceilDiv(n, k);
  const scale = Math.max(most, bound, 4);
  const bw = W / k;
  const unit = (FLOOR - TOP) / scale;

  const drop = (b: number) => setBoxes((prev) => (prev.length >= MAX_OBJECTS ? prev : [...prev, b]));
  const resize = (next: number) => {
    setK(next);
    setBoxes((prev) => prev.map((b) => b % next));
  };
  const randomise = () => {
    const rand = seededRandom(seed);
    setBoxes(boxes.map(() => Math.floor(rand() * k)));
    setSeed(seed + 1);
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${n} objects in ${k} boxes; the fullest box holds ${most}.`}>
          {counts.map((count, b) => {
            const x = b * bw;
            const full = count === most && most > 0;
            return (
              <g key={b}>
                <rect
                  x={x + 3}
                  y={TOP - 6}
                  width={bw - 6}
                  height={FLOOR - TOP + 6}
                  rx={4}
                  fill={INK.panel}
                  stroke={full ? INK.highlight : INK.grid}
                  strokeWidth={full ? 2 : 1}
                  onClick={() => drop(b)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      drop(b);
                    }
                  }}
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  aria-label={`Drop an object in box ${b + 1}`}
                />
                {Array.from({ length: count }, (_, i) => (
                  <rect
                    key={i}
                    x={x + 8}
                    y={FLOOR - (i + 1) * unit + 1}
                    width={bw - 16}
                    height={Math.max(1, unit - 2)}
                    rx={Math.min(4, unit / 3)}
                    fill={colourOf(b)}
                    fillOpacity={0.85}
                    pointerEvents="none"
                  />
                ))}
                <text x={x + bw / 2} y={FLOOR + 16} textAnchor="middle" fontSize={11} fill={full ? INK.highlight : INK.dim}>
                  {count}
                </text>
              </g>
            );
          })}
          {n > 0 && (
            <g pointerEvents="none">
              <line x1={0} x2={W} y1={FLOOR - bound * unit} y2={FLOOR - bound * unit} stroke={INK.step} strokeDasharray="5 4" strokeWidth={1.5} />
              <text x={W - 4} y={FLOOR - bound * unit - 4} textAnchor="end" fontSize={10} fill={INK.step}>
                ⌈n/k⌉ = {bound}
              </text>
            </g>
          )}
          <text x={4} y={12} fontSize={10} fill={INK.muted}>
            Click a box to drop an object in it
          </text>
        </svg>
      </div>
      <DemoControls>
        <LabeledSlider label="Boxes k" value={k} min={1} max={12} onValueChange={resize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setBoxes(spreadEvenly(n, k))} disabled={n === 0}>
            Spread evenly
          </ActionButton>
          <ActionButton onClick={randomise} disabled={n === 0}>
            Shuffle at random
          </ActionButton>
          <ActionButton onClick={() => setBoxes(spreadEvenly(Math.min(MAX_OBJECTS, n + k), k))} disabled={n >= MAX_OBJECTS}>
            Add k more
          </ActionButton>
          <ActionButton onClick={() => setBoxes(boxes.slice(0, -1))} disabled={n === 0}>
            Remove one
          </ActionButton>
          <ActionButton onClick={() => setBoxes([])} disabled={n === 0}>
            Empty the boxes
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label={`Objects n (up to ${MAX_OBJECTS})`} />
          <DemoStat value={most} label="In the fullest box" />
          <DemoStat value={bound} label="Guaranteed: ⌈n/k⌉" />
        </div>
        <DemoCallout tone={n > k ? (most === bound ? 'emerald' : 'amber') : undefined}>
          {n === 0 ? (
            <>Click the boxes to drop objects in. With n objects and k boxes, some box must end up holding at least ⌈n/k⌉ of them, whatever you do.</>
          ) : n <= k && most <= 1 ? (
            <>
              {n} object{n === 1 ? '' : 's'} in {k} boxes, no two together. That is possible exactly while n ≤ k. Drop {k - n + 1} more and two must share a box: the basic
              pigeonhole principle.
            </>
          ) : most === bound ? (
            <>
              The fullest box holds {most} = ⌈{n}/{k}⌉, the least possible. No arrangement does better: if every box held at most {bound - 1}, there would be at most{' '}
              {k} × {bound - 1} = {k * (bound - 1)} objects, fewer than {n}. Try to beat it by clicking; the dashed line does not move.
            </>
          ) : (
            <>
              Your fullest box holds {most}, above the guaranteed {bound}. The principle promises only the dashed line: a box with at least ⌈{n}/{k}⌉ = {bound}. Press Spread
              evenly to see that {bound} can be reached and no fewer.
            </>
          )}
        </DemoCallout>
        <DemoNote>The principle says such a box exists but not which one. That is typical of pigeonhole proofs: existence without a construction.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

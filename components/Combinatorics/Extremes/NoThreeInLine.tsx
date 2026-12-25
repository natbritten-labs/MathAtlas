'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { completeNoThree, safeSpots, triplesInLine, type Spot } from '@/lib/combinatorics/pigeons';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, clamp, several } from '../shared/kit';

const START: Spot[] = [[1, 0], [3, 1], [0, 2], [5, 2], [6, 4]];
const same = (p: Spot, q: Spot) => p[0] === q[0] && p[1] === q[1];

/** Put points on a grid with no three on one straight line. More than two to a row is impossible. */
export function NoThreeInLine() {
  const [n, setN] = useState(8);
  const [points, setPoints] = useState<Spot[]>(START);
  const [hints, setHints] = useState(true);
  const [cursor, setCursor] = useState<Spot | null>(null);
  const [report, setReport] = useState<'none' | 'proved' | 'gave up' | null>(null);
  const rng = useRef(makeRng(12));

  const lines = useMemo(() => triplesInLine(points), [points]);
  const safe = useMemo(() => safeSpots(n, points), [n, points]);
  const rows = Array.from({ length: n }, (_, y) => points.filter((p) => p[1] === y).length);
  const bad = new Set(lines.flat());
  const change = (next: Spot[]) => {
    setPoints(next);
    setReport(null);
  };
  const toggle = (p: Spot) => change(points.some((q) => same(p, q)) ? points.filter((q) => !same(p, q)) : [...points, p]);
  const solve = () => {
    const r = completeNoThree(n, points, 60_000, rng.current);
    if (r.points) change([...r.points]);
    else setReport(r.proved ? 'proved' : 'gave up');
  };
  const geometry = (w: number, h: number) => {
    const cell = Math.min((w - 24) / n, (h - 24) / n);
    return { cell, left: (w - cell * n) / 2, top: (h - cell * n) / 2 };
  };
  const box = useRef<[number, number]>([640, 480]);
  const onKey = (e: React.KeyboardEvent) => {
    const step: Record<string, Spot> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const at = cursor ?? [0, 0];
    if (step[e.key]) setCursor([clamp(at[0] + step[e.key][0], 0, n - 1), clamp(at[1] + step[e.key][1], 0, n - 1)]);
    else if (e.key === 'Enter' || e.key === ' ') toggle(at);
    else return;
    e.preventDefault();
  };
  const full = rows.every((r) => r === 2) && !lines.length;
  return (
    <DemoFrame>
      <Stage<Spot>
        height={(w) => Math.min(w, 520)}
        label={`A ${n} by ${n} grid with ${several(points.length, 'point')}. Arrow keys move the marker; Enter adds or removes a point.`}
        onKeyDown={onKey}
        pan
        drag={{
          start: (x, y) => {
            const { cell, left, top } = geometry(...box.current);
            const p: Spot = [Math.floor((x - left) / cell), Math.floor((y - top) / cell)];
            if (p[0] < 0 || p[1] < 0 || p[0] >= n || p[1] >= n) return null;
            setCursor(null);
            toggle(p);
            return p;
          },
        }}
      >
        {(w, h) => {
          box.current = [w, h];
          const { cell, left, top } = geometry(w, h);
          const at = ([x, y]: Spot): [number, number] => [left + (x + 0.5) * cell, top + (y + 0.5) * cell];
          const size = cell * n;
          return (
            <>
              <clipPath id="no-three-board"><rect x={left} y={top} width={size} height={size} /></clipPath>
              {Array.from({ length: n + 1 }, (_, i) => (
                <g key={i} stroke={INK.grid}>
                  <line x1={left + i * cell} x2={left + i * cell} y1={top} y2={top + size} />
                  <line y1={top + i * cell} y2={top + i * cell} x1={left} x2={left + size} />
                </g>
              ))}
              {hints && safe.map((p) => <circle key={p.join()} cx={at(p)[0]} cy={at(p)[1]} r={cell * 0.09} fill={INK.good} />)}
              <g clipPath="url(#no-three-board)">
                {lines.map(([a, , c], i) => {
                  const [p, q] = [at(points[a]), at(points[c])];
                  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
                  const [ux, uy] = [((q[0] - p[0]) / len) * 2 * size, ((q[1] - p[1]) / len) * 2 * size];
                  return <line key={i} x1={p[0] - ux} y1={p[1] - uy} x2={q[0] + ux} y2={q[1] + uy} stroke={INK.warn} strokeWidth={2.5} strokeDasharray="7 4" />;
                })}
              </g>
              {points.map((p, i) => {
                const [x, y] = at(p);
                const wrong = bad.has(i);
                return (
                  <g key={p.join()}>
                    <circle cx={x} cy={y} r={cell * 0.31} fill={wrong ? INK.warn : INK.main} />
                    {wrong && <path d={`M${x - cell * 0.13},${y - cell * 0.13}l${cell * 0.26},${cell * 0.26}m0,${-cell * 0.26}l${-cell * 0.26},${cell * 0.26}`} stroke={INK.background} strokeWidth={2.5} />}
                  </g>
                );
              })}
              {cursor && <rect x={left + cursor[0] * cell + 1.5} y={top + cursor[1] * cell + 1.5} width={cell - 3} height={cell - 3} fill="none" stroke={INK.point} strokeWidth={2.5} rx={4} />}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Size of the grid" value={n} min={2} max={14} onValueChange={(v) => { setN(v); change(points.filter(([x, y]) => x < v && y < v)); setCursor(null); }} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={solve} disabled={full}>Finish it for me</ActionButton>
          <ActionButton onClick={() => change([])} disabled={!points.length}>Clear</ActionButton>
          <ToggleButton pressed={hints} onPressedChange={setHints}>Mark safe places</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={points.length} label="points placed" />
          <DemoStat value={2 * n} label="the most there could be: two to a row" tone="cyan" />
          <DemoStat value={safe.length} label="places still safe" tone="teal" />
        </div>
        <DemoCallout>
          {report === 'proved'
            ? `The search went through every case: no way of adding to these points reaches ${2 * n}. Take one away and try again.`
            : report === 'gave up'
              ? 'The search stopped after 60,000 steps without finding a way or ruling one out. Press again for another attempt, or clear some points first.'
              : lines.length
                ? `${several(lines.length, 'line')} (dashed) ${lines.length === 1 ? 'goes' : 'go'} through three or more of your points. Tap a crossed point to take it off.`
                : full
                  ? `Two in every row and no three in line. ${2 * n} is the most ${n === 8 || n === 11 ? 'an' : 'a'} ${n} by ${n} grid can hold: with one point more, some row would have three.`
                  : safe.length === 0
                    ? `Stuck at ${points.length}. Every empty place is on a line through two of your points, though the pigeonholes would allow ${2 * n}.`
                    : `Slanted lines count too, however shallow. Each new point rules out places far away. ${hints ? 'The teal dots are still safe.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

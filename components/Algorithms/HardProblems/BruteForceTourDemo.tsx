'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { superscript, useLoop, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { randomPoints, type Point } from '@/lib/algorithms/core/mst';
import { advanceBrute, distinctTours, heldKarp, startBrute, type BruteState } from '@/lib/algorithms/core/tsp';
import { INK } from '../shared/palette';
import { PointBoard } from '../shared/PointBoard';

const nf = new Intl.NumberFormat('en-GB');
const FRAME_MS = 12;

function duration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '–';
  if (seconds < 1) return 'under a second';
  if (seconds < 120) return `${Math.round(seconds)} seconds`;
  if (seconds < 7200) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 2 * 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2 * 31557600) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / 31557600;
  if (years < 1e6) return `${nf.format(Math.round(years))} years`;
  const e = Math.floor(Math.log10(years));
  return `${(years / 10 ** e).toFixed(1)} × 10${superscript(e)} years`;
}

/**
 * The travelling salesperson problem by brute force: every ordering of the cities is measured, a
 * few thousand per frame, while the best tour so far is drawn. The measured rate predicts how long
 * larger instances would take. Held–Karp dynamic programming solves the same instance at once.
 */
export function BruteForceTourDemo() {
  const [n, setN] = useState(8);
  const [seed, setSeed] = useState(4);
  const [points, setPoints] = useState<Point[]>(() => randomPoints(8, 4, 0.12));
  const [state, setState] = useState<BruteState>(() => startBrute(8));
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(0);
  const budget = useRef(2000);
  const ref = useRef<HTMLDivElement>(null);
  const exact = useMemo(() => heldKarp(points), [points]);
  const total = points.length >= 3 ? distinctTours(points.length) * 2 : 1;

  const reset = (pts: Point[]) => {
    setPoints(pts);
    setState(startBrute(pts.length));
    setRunning(false);
  };
  useLoop(ref, running, () => {
    const t0 = performance.now();
    const next = advanceBrute(points, state, budget.current);
    const ms = performance.now() - t0;
    const done = next.checked - state.checked;
    if (ms > 0.5) {
      setRate((r) => (r ? 0.8 * r + 0.2 * ((done / ms) * 1000) : (done / ms) * 1000));
      budget.current = Math.max(200, Math.min(2_000_000, Math.round(budget.current * (FRAME_MS / ms))));
    } else budget.current = Math.min(2_000_000, budget.current * 2);
    setState(next);
    if (next.done) setRunning(false);
  });

  const best = state.bestLength < Infinity ? state.best : null;
  const current = !state.done && state.checked > 0 ? [0, ...state.perm] : null;
  const scale = (v: number) => (v * 100).toFixed(1);

  let callout: string;
  if (state.checked === 0)
    callout = `${n} cities have ${nf.format(distinctTours(n))} different round trips (fix the start, and each tour can be driven both ways). Press Run to measure them all.`;
  else if (!state.done)
    callout = `Checked ${nf.format(state.checked)} of ${nf.format(total)} orderings (${((100 * state.checked) / total).toFixed(1)}%), about ${nf.format(Math.round(rate))} a second on this device. Best so far: ${scale(state.bestLength)}.`;
  else
    callout = `Done: ${nf.format(state.checked)} orderings, shortest tour ${scale(state.bestLength)}, the same as Held–Karp’s dynamic programming found instantly. At this rate, 15 cities would take ${duration((distinctTours(15) * 2) / Math.max(1, rate))} and 20 cities ${duration((distinctTours(20) * 2) / Math.max(1, rate))}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <PointBoard
          points={points}
          mode="drag"
          onMove={(i, p) => reset(points.map((q, j) => (j === i ? p : q)))}
          fill={(i) => (i === 0 ? INK.special : INK.item)}
          height={(w) => Math.max(240, Math.min(360, w * 0.6))}
          label={`${points.length} cities, brute-force search ${state.done ? 'finished' : running ? 'running' : 'paused'}`}
          under={(X, Y) => (
            <g>
              {current && (
                <polygon points={current.map((c) => `${X(points[c])},${Y(points[c])}`).join(' ')} fill="none" stroke={INK.current} strokeOpacity={0.35} strokeWidth={1} />
              )}
              {best && <polygon points={best.map((c) => `${X(points[c])},${Y(points[c])}`).join(' ')} fill="none" stroke={state.done ? INK.done : INK.frontier} strokeWidth={2.5} />}
            </g>
          )}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Number of cities"
          value={n}
          min={4}
          max={12}
          onValueChange={(v) => {
            setN(v);
            reset(randomPoints(v, seed, 0.12));
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={state.done}>
            {running ? 'Pause' : state.checked ? 'Resume' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => reset(points)}>Start again</ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              reset(randomPoints(n, seed + 1, 0.12));
            }}
          >
            New cities
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={nf.format(state.checked)} label="orderings checked" className={WRAP_STAT} />
          <DemoStat value={nf.format(distinctTours(n))} label="different tours" className={WRAP_STAT} />
          <DemoStat value={best ? scale(state.bestLength) : '–'} label="best so far" />
          <DemoStat value={scale(exact.length)} label={`Held–Karp optimum (${nf.format(exact.states)} table entries)`} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Lengths are in hundredths of the box width. Sky blue: the best tour so far; emerald once it is proved best; yellow: the ordering being measured. The violet city is the fixed
          start. Drag a city to change the map; the search starts again.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

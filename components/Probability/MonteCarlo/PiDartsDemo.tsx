'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { piEstimate, throwDarts } from '@/lib/probability/monte-carlo';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Estimate π by throwing darts at a square with a circle inside it: the share that land in the
 * circle is π/4. The error of the estimate shrinks like 1/√n, so each extra digit of accuracy
 * costs a hundred times as many darts.
 */

const SHOW = 1500;
const MAX = 10_000_000;
/** Darts already thrown when the demo opens, so the square is not empty before any press. */
const START = 200;

type Dart = { x: number; y: number; inside: boolean };

function startRun() {
  const recent: Dart[] = [];
  const inside = throwDarts(mulberry32(3), START, recent);
  return { n: START, inside, recent, history: [[START, Math.abs(piEstimate(inside, START).estimate - Math.PI)]] as [number, number][] };
}

export function PiDartsDemo() {
  const rng = useRef(mulberry32(355));
  const frameRef = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState(startRun);

  const throwN = (k: number) => {
    const take = Math.min(k, MAX - run.n);
    if (take <= 0) return setRunning(false);
    // Big throws keep only their last SHOW darts for the picture.
    const out: Dart[] = [];
    const fresh = throwDarts(rng.current, Math.max(0, take - SHOW)) + throwDarts(rng.current, Math.min(take, SHOW), out);
    const n = run.n + take;
    const inside = run.inside + fresh;
    setRun({
      n,
      inside,
      recent: [...run.recent, ...out].slice(-SHOW),
      history: [...run.history, [n, Math.abs(piEstimate(inside, n).estimate - Math.PI)]],
    });
  };

  useLoop(frameRef, running, () => {
    throwN(Math.max(10, Math.round(run.n * 0.04)));
  });

  const { estimate, standardError } = piEstimate(run.inside, run.n);
  const err = Math.abs(estimate - Math.PI);
  const seCurve = Array.from({ length: 60 }, (_, i) => {
    const n = Math.pow(10, (7 * (i + 1)) / 60);
    return [n, piEstimate(0, n).standardError] as [number, number];
  });

  let callout = run.n
    ? `${int(run.n)} darts, ${int(run.inside)} inside the circle. Since the circle covers π/4 of the square, π ≈ 4 × ${int(run.inside)}/${int(run.n)} = ${fix(estimate, 5)}, off by ${err < 1e-5 ? err.toExponential(1) : fix(err, 5)}. The typical error at this n is ${fix(standardError, 5)}.`
    : 'Throw some darts. Each lands at a uniformly random point of the square.';
  if (run.n >= 1000) {
    const digits = Math.max(0, Math.floor(-Math.log10(standardError)));
    callout += ` That is about ${digits} reliable decimal place${digits === 1 ? '' : 's'}. One more would take about ${int(run.n * 100)} darts: the error falls like 1/√n.`;
  }

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <ChartPanel>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <PixelSvg height={(w) => Math.min(260, w)} label={`The last ${SHOW} darts in a square with an inscribed circle.`}>
              {(w, h) => {
                const s = Math.min(w, h) - 8;
                const ox = (w - s) / 2;
                const oy = (h - s) / 2;
                const X = (v: number) => ox + ((v + 1) / 2) * s;
                const Y = (v: number) => oy + ((1 - v) / 2) * s;
                return (
                  <>
                    <rect x={ox} y={oy} width={s} height={s} fill="none" stroke={INK.axis} />
                    <circle cx={ox + s / 2} cy={oy + s / 2} r={s / 2} fill="none" stroke={INK.exact} strokeWidth={1.5} />
                    {run.recent.map((p, i) => (
                      <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={1.6} fill={p.inside ? INK.sim : INK.fail} fillOpacity={0.8} />
                    ))}
                  </>
                );
              }}
            </PixelSvg>
            <LineChart
              series={[
                { points: seCurve, colour: INK.exact, width: 1.6, dash: '5 4' },
                { points: run.history, colour: INK.sim, width: 1.8 },
              ]}
              xDomain={[10, MAX]}
              yDomain={[0, 0.6]}
              logX
              xLabel="darts (log scale)"
              yLabel="|estimate − π|"
              formatY={(v) => v.toFixed(1)}
              label="The error of the estimate against the number of darts, with the standard error curve."
            />
          </div>
          <Legend
            items={[
              { colour: INK.sim, label: 'inside / your error' },
              { colour: INK.fail, label: 'outside' },
              { colour: INK.exact, label: 'standard error ∝ 1/√n' },
            ]}
          />
        </ChartPanel>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            {running ? 'Pause' : 'Run'}
          </ToggleButton>
          <ActionButton onClick={() => throwN(100)}>Throw 100</ActionButton>
          <ActionButton onClick={() => throwN(100_000)}>Throw 100,000</ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setRun({ n: 0, inside: 0, recent: [], history: [] });
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={int(run.n)} label="darts" />
          <DemoStat value={run.n ? fix(estimate, 5) : '—'} label="estimate of π" />
          <DemoStat value={run.n ? fix(standardError, 5) : '—'} label="standard error" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Only the most recent {int(SHOW)} darts are drawn. The standard error is 4√(p(1 − p)/n) with p = π/4: about 1.64/√n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

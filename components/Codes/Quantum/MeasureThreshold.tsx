'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { estimate } from '@/lib/codes/channel';
import { makeRng } from '@/lib/codes/random';
import { surfaceCode, surfaceTrial } from '@/lib/codes/surface';
import { Board, Key, percent } from '../shared/Kit';
import { RateChart } from '../shared/RateChart';
import { INK, SERIES } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const SIZES = [3, 5, 7, 9];
const POINTS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const MOST = 30_000;
const COLOURS = SERIES.slice(1, 5);
/** Enough trials at a point before the crossing is quoted. */
const STEADY = 4_000;

/** Failure rate against physical error rate for several patch sizes, measured live. */
export function MeasureThreshold() {
  const board = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set(SIZES));
  const [p, setP] = useState(6);
  const key = SIZES.filter((d) => shown.has(d)).join();
  const tally = useSimulation(
    board, key,
    () => ({ rng: makeRng(21), turn: 0, cells: SIZES.filter((d) => shown.has(d)).flatMap((d) => POINTS.map((x) => ({ d, x, trials: 0, errors: 0 }))) }),
    (t) => {
      if (!t.cells.length) return;
      const c = t.cells[t.turn++ % t.cells.length];
      const code = surfaceCode(c.d);
      for (let i = 0; i < 20; i++) if (!surfaceTrial(code, c.x / 100, t.rng)) c.errors++;
      c.trials += 20;
    },
    (t) => t.cells.every((c) => c.trials >= MOST),
  );
  const at = (d: number, x: number) => tally.cells.find((c) => c.d === d && c.x === x);
  const trials = tally.cells.reduce((s, c) => s + c.trials, 0);
  // Where the smallest and largest patches shown change places.
  const sizes = SIZES.filter((d) => shown.has(d));
  const [small, large] = [sizes[0], sizes[sizes.length - 1]];
  let crossing: number | null = null;
  if (sizes.length > 1 && tally.cells.every((c) => c.trials >= STEADY)) {
    const gap = (x: number) => {
      const a = at(small, x)!;
      const b = at(large, x)!;
      return b.errors / b.trials - a.errors / a.trials;
    };
    for (let x = 14; x >= 5; x--) if (gap(x) <= 0 && gap(x + 1) > 0) {
      crossing = x + gap(x) / (gap(x) - gap(x + 1));
      break;
    }
  }
  const rate = (d: number) => {
    const c = at(d, p);
    return !c || !c.trials ? '…' : c.errors ? percent(c.errors / c.trials) : `none in ${c.trials.toLocaleString('en-US')}`;
  };

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <RateChart
          x={[1, 15.5]} xTicks={[2, 4, 6, 8, 10, 12, 14]} decades={4} xLabel="chance that each qubit flips (%)" yLabel="protected qubit lost" height={320} marker={p}
          label={`Failure rates for patches ${key} from ${trials} trials.`}
          series={sizes.map((d) => ({
            name: `${d}`, colour: COLOURS[SIZES.indexOf(d)],
            line: tally.cells.filter((c) => c.d === d && c.errors > 0).map((c) => [c.x, c.errors / c.trials] as const),
            points: tally.cells.filter((c) => c.d === d).map((c) => ({ x: c.x, seen: estimate(c.errors, c.trials) })),
          }))}
        />
        <Key items={[...SIZES.map((d, i) => [COLOURS[i], `${d} × ${d}`] as const), [INK.picked, 'the noise you are looking at'] as const]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((d) => <ToggleButton key={d} pressed={shown.has(d)} onPressedChange={() => setShown((s) => { const n = new Set(s); if (!n.delete(d)) n.add(d); return n; })}>{`${d} × ${d}`}</ToggleButton>)}
        </div>
        <LabeledSlider label="Look at this level of noise" value={p} displayValue={`${p}%`} min={2} max={15} onValueChange={setP} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sizes.length ? rate(small) : '…'} label={sizes.length ? `lost with ${small} × ${small}` : 'no patch chosen'} tone="rose" />
          <DemoStat value={sizes.length ? rate(large) : '…'} label={sizes.length ? `lost with ${large} × ${large}` : 'no patch chosen'} tone="rose" />
          <DemoStat value={trials.toLocaleString('en-US')} label="patches decoded" />
        </div>
        <DemoCallout>
          {sizes.length < 2
            ? 'Choose at least two sizes to see where their curves cross.'
            : crossing === null
              ? tally.cells.every((c) => c.trials >= STEADY) ? 'These curves do not cross clearly yet. The counting continues.' : 'Counting. The bars shrink as more patches are decoded.'
              : `The curves for ${small} × ${small} and ${large} × ${large} cross near ${crossing.toFixed(1)}%. ${p < crossing - 0.5 ? `At ${p}% noise a bigger patch is safer.` : p > crossing + 0.5 ? `At ${p}% noise a bigger patch is worse: it has more qubits to go wrong, and the decoder cannot keep up.` : `At ${p}% you are close to the crossing, and size hardly matters.`}`}
        </DemoCallout>
        <DemoNote>Bars are 95% intervals from up to {MOST.toLocaleString('en-US')} trials a point, and a hollow triangle means no failure was seen. Published studies of much larger patches put this decoder’s threshold at about 10.3%, and patches as small as these cross a little lower. Here only bit flips occur and the checks never make mistakes. In a real machine the checks and the gates fail too, and the threshold falls to about 1% or a little less, depending on how the noise is modelled.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

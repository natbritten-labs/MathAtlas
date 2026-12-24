'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomialTail, estimate } from '@/lib/codes/channel';
import { hammingBitError } from '@/lib/codes/picture';
import { makeRng } from '@/lib/codes/random';
import { Axes, Board, Key, PixelSvg, linear, percent, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const COPIES = [1, 3, 5, 7, 9, 11, 13, 15];
const DECADES = 8;

/** Residual error against the share of the line left for data, for repetition and for Hamming's code. */
export function PriceOfRepeating() {
  const board = useRef<HTMLDivElement>(null);
  const [flip, setFlip] = useState(5);
  const [copies, setCopies] = useState(3);
  const p = flip / 100;
  const theory = useMemo(() => COPIES.map((n) => ({ n, error: binomialTail(n, p, (n - 1) / 2) })), [p]);
  const hamming = useMemo(() => hammingBitError(p), [p]);
  const tally = useSimulation(
    board,
    `${flip}/${copies}`,
    () => ({ rng: makeRng(100 * flip + copies), trials: 0, errors: 0 }),
    (t) => {
      for (let k = 0; k < 200; k++) {
        let bad = 0;
        for (let i = 0; i < copies; i++) if (t.rng() < p) bad++;
        if (2 * bad > copies) t.errors++;
      }
      t.trials += 200;
    },
    (t) => t.trials >= 200_000,
  );
  const seen = estimate(tally.errors, tally.trials);
  const mine = theory.find((t) => t.n === copies)!.error;
  const clamp = (v: number) => Math.max(-DECADES, Math.log10(Math.max(v, 1e-30)));

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <PixelSvg height={300} label={`Error left after decoding against the share of the line that carries data. ${copies} copies leave ${percent(mine)}.`}>
          {(w, h) => {
            const box = { left: 44, right: w - 14, top: 26, bottom: h - 36 };
            const x = linear(0, 1, box.left, box.right);
            const y = linear(-DECADES, 0, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, -2, -4, -6, -8]} xLabel="share of the line that carries data" yLabel="bits still wrong" formatX={(v) => `${100 * v}%`} formatY={(v) => (v ? `10${superscript(v)}` : '1')} />
                <path d={theory.map((t, i) => `${i ? 'L' : 'M'}${x(1 / t.n)},${y(clamp(t.error))}`).join('')} fill="none" stroke={INK.data} strokeWidth={1.5} opacity={0.6} />
                {theory.map((t) => (
                  <circle key={t.n} cx={x(1 / t.n)} cy={y(clamp(t.error))} r={t.n === copies ? 7 : 4} fill={t.error < 10 ** -DECADES ? INK.background : INK.data} stroke={t.n === copies ? INK.picked : t.error < 10 ** -DECADES ? INK.data : 'none'} strokeWidth={2} />
                ))}
                <rect x={x(4 / 7) - 5} y={y(clamp(hamming)) - 5} width={10} height={10} fill={INK.check} />
                <text x={x(4 / 7)} y={y(clamp(hamming)) - 12} textAnchor="middle" fontSize={12} fill={INK.check}>Hamming</text>
                <text x={x(1) - 4} y={y(clamp(theory[0].error)) + 18} fontSize={12} fill={INK.data} textAnchor="end">no code</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'say it 1, 3, 5, … 15 times'], [INK.check, 'Hamming’s code'], [INK.picked, 'your choice']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Times each bit is sent" value={copies} min={1} max={15} step={2} onValueChange={setCopies} />
          <LabeledSlider label="Chance that the line flips a bit" value={flip} displayValue={`${flip}%`} min={1} max={30} onValueChange={setFlip} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(1 / copies)} label="of the line carries data" />
          <DemoStat value={percent(mine)} label="bits still wrong, in theory" tone="blue" />
          <DemoStat value={seen.errors ? percent(seen.rate) : tally.trials ? `under ${percent(seen.high)}` : '…'} label={seen.errors ? 'bits wrong in the simulation' : 'none wrong yet, so 95% sure it is'} tone="amber" />
          <DemoStat value={tally.trials.toLocaleString('en-US')} label="bits simulated so far" />
        </div>
        <DemoCallout>
          {copies === 1
            ? `With no repetition ${percent(p)} of the bits are wrong. Raise the number of copies and the point moves down, and also towards the edge where nothing is left for data.`
            : `${copies} copies cut the errors from ${percent(p)} to ${percent(mine)}, but only ${percent(1 / copies)} of the line now carries data. To push the errors towards zero this way you must slow the message towards a stop. ${hamming < binomialTail(3, p, 1) * 4 ? `Hamming’s code leaves ${percent(hamming)} wrong while keeping 57% of the line for data.` : `Hamming’s code keeps 57% of the line, though at this much noise it leaves ${percent(hamming)} wrong.`}`}
        </DemoCallout>
        <DemoNote>The dots are exact binomial sums; a hollow one lies below the bottom of the chart. The simulation tosses the coins to check them. Hamming’s point comes from listing all 128 patterns of flips.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

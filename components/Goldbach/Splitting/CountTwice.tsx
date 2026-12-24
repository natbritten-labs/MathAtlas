'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { nextPowerOfTwo, waysByConvolution, waysDirect } from '@/lib/goldbach/partitions';
import { Board, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const SIZES = Array.from({ length: 9 }, (_, i) => i + 9);

/** Additions made by the direct count: one per pair of primes with sum at most N. */
const pairSteps = (ways: Uint32Array) => ways.reduce((a, b) => a + b, 0);
/** Butterflies in two transforms of the padded length, plus the squaring. */
const waveSteps = (N: number) => {
  const M = nextPowerOfTwo(2 * N + 2);
  return M * Math.log2(M) + M;
};

/** Every even number up to N counted by adding pairs, and again by Fourier transform. */
export function CountTwice() {
  const [e, setE] = useState(14);
  const [share, setShare] = useState(100);
  const N = 2 ** e;
  const { direct, wave, differ } = useMemo(() => {
    const direct = waysDirect(N);
    const wave = waysByConvolution(N);
    let differ = 0;
    for (let n = 0; n <= N; n++) if (direct[n] !== wave[n]) differ++;
    return { direct, wave, differ };
  }, [N]);
  const curve = useMemo(() => {
    const all = waysDirect(2 ** SIZES[SIZES.length - 1]);
    let run = 0;
    const at = new Map<number, number>();
    for (let n = 0; n < all.length; n++) {
      run += all[n];
      if (n >= 512 && Number.isInteger(Math.log2(n))) at.set(Math.log2(n), run);
    }
    return SIZES.map((s) => ({ s, pairs: at.get(s)!, waves: waveSteps(2 ** s) }));
  }, []);
  const n = Math.max(4, 2 * Math.round((N * share) / 200));
  const a = pairSteps(direct);
  const b = waveSteps(N);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={290}
          x={[9, 17]}
          y={[3, 8]}
          xTicks={SIZES}
          yTicks={[3, 4, 5, 6, 7, 8]}
          formatX={(v) => `2${superscript(v)}`}
          formatY={(v) => `10${superscript(v)}`}
          xLabel="count every number up to N"
          yLabel="steps"
          label={`Steps needed by two methods. For N = ${N}, adding pairs takes ${a} steps and the transform about ${Math.round(b)}.`}
        >
          {({ x, y }) => (
            <>
              <path d={pathThrough(curve.map((c) => [x(c.s), y(Math.log10(c.pairs))] as const))} fill="none" stroke={INK.prime} strokeWidth={2.5} />
              <path d={pathThrough(curve.map((c) => [x(c.s), y(Math.log10(c.waves))] as const))} fill="none" stroke={INK.good} strokeWidth={2.5} />
              <circle cx={x(e)} cy={y(Math.log10(a))} r={6} fill={INK.prime} stroke={INK.picked} strokeWidth={2} />
              <circle cx={x(e)} cy={y(Math.log10(b))} r={6} fill={INK.good} stroke={INK.picked} strokeWidth={2} />
            </>
          )}
        </Plot>
        <Key items={[[INK.prime, 'adding pairs one at a time'], [INK.good, 'Fourier transform, square, transform back'], [INK.picked, 'your N']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Count up to N" value={e} displayValue={whole(N)} min={9} max={17} onValueChange={setE} />
        <LabeledSlider label="Look up one even number" value={share} displayValue={whole(n)} min={1} max={100} onValueChange={setShare} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(direct[n])} label={`ways for ${whole(n)}, by adding pairs`} tone="blue" />
          <DemoStat value={whole(wave[n])} label="ways, by Fourier transform" tone="emerald" />
          <DemoStat value={whole(differ)} label="numbers where the two methods differ" alarming={differ > 0} />
        </div>
        <DemoCallout>
          {differ > 0 ? 'The two counts disagree somewhere, which means that rounding has spoilt the transform.' : `Both methods agree at every number up to ${whole(N)}.`}
          {a > b
            ? ` The transform needs ${(a / b).toFixed(1)} times fewer steps here, and its lead grows with N.`
            : ` At this size adding pairs takes ${(b / a).toFixed(1)} times fewer steps. Go higher and the order flips.`}
        </DemoCallout>
        <DemoNote>Steps are additions for the first method and butterflies for the second. The transform works with decimals, so its answers are rounded to whole numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

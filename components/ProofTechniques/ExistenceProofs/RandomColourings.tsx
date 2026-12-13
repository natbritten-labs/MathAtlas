'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  MAX_SAMPLE_K,
  MAX_SAMPLE_N,
  type SampleState,
  continueSampling,
  erdosBound,
  expectedMonochromatic,
  lessThanOne,
  ratioText,
  startSampling,
} from '@/lib/proofs/probabilistic';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * Erdős 1947: colour Kₙ at random. The expected number of one-colour k-cliques is
 * E = C(n, k) · 2^(1 − C(k, 2)), computed exactly. When E < 1 some colouring has none. The chart
 * plots E against n on a log scale; sampling actual colourings (seeded) shows the average landing
 * on E and, when E < 1, at least a fraction 1 − E of colourings with no one-colour clique.
 */

const advance = (s: SampleState) => continueSampling(s, 10);
const running = (s: SampleState) => s.done < s.target;

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const subscript = (x: number) => [...String(x)].map((d) => SUB[Number(d)]).join('');

const X0 = 40;
const X1 = 388;
const Y0 = 24;
const Y1 = 176;
const LOG_MIN = -6;
const LOG_MAX = 6;

/** log₁₀ of a positive ratio, accurate enough to plot. */
function log10Ratio(num: bigint, den: bigint): number {
  if (num === BigInt(0)) return -Infinity;
  const ns = num.toString();
  const ds = den.toString();
  return Math.log10(Number(`0.${ns.slice(0, 15)}`)) + ns.length - (Math.log10(Number(`0.${ds.slice(0, 15)}`)) + ds.length);
}

export function RandomColourings() {
  const [k, setK] = useState(4);
  const [nRaw, setN] = useState(10);
  const [samples, setSamples] = useState(200);
  const [run, setRun] = useState<{ n: number; k: number; samples: number; key: number } | null>(null);

  const n = Math.max(nRaw, k);
  const E = expectedMonochromatic(n, k);
  const small = lessThanOne(E);
  const bound = useMemo(() => erdosBound(k), [k]);

  const start = useMemo(() => (run ? startSampling(run.n, run.k, run.samples, run.key) : null), [run]);
  const state = useChunkedRun(start, advance, running);
  const current = state && run && run.n === n && run.k === k ? state : null;
  const working = current !== null && running(current);

  const points = useMemo(
    () =>
      Array.from({ length: MAX_SAMPLE_N - 2 }, (_, i) => i + 3).map((m) => {
        const e = expectedMonochromatic(m, k);
        return { m, log: log10Ratio(e.num, e.den), below: lessThanOne(e) };
      }),
    [k],
  );
  const xOf = (m: number) => X0 + ((m - 3) / (MAX_SAMPLE_N - 3)) * (X1 - X0);
  const yOf = (l: number) => Y1 - ((Math.max(LOG_MIN, Math.min(LOG_MAX, l)) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (Y1 - Y0);
  const mean = current && current.done ? current.total / current.done : null;
  const freeShare = current && current.done ? current.free / current.done : null;
  const markov = small ? 1 - Number(E.num) / Number(E.den) : null;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 210" width="100%" role="img" aria-label={`Expected number of one-colour ${k}-cliques in a random colouring, against n, on a log scale.`}>
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            expected one-colour K{subscript(k)} in a random colouring of Kₙ (log scale)
          </text>
          {[-6, -4, -2, 0, 2, 4, 6].map((l) => (
            <g key={l}>
              <line x1={X0} x2={X1} y1={yOf(l)} y2={yOf(l)} stroke={l === 0 ? INK.text : INK.grid} strokeWidth={l === 0 ? 1.2 : 1} strokeDasharray={l === 0 ? '4 3' : undefined} />
              <text x={X0 - 4} y={yOf(l) + 3} fontSize={8} fill={INK.muted} textAnchor="end">
                <SvgMathText>{l === 0 ? '1' : `10^${l}`}</SvgMathText>
              </text>
            </g>
          ))}
          {points.map(({ m, log, below }) =>
            m < k ? null : (
              <circle key={m} cx={xOf(m)} cy={yOf(log)} r={m === n ? 5.5 : 3} fill={m === n ? INK.highlight : below ? INK.holds : INK.fails} opacity={log > LOG_MAX || log < LOG_MIN ? 0.5 : 1} />
            ),
          )}
          {mean !== null && mean > 0 && <rect x={xOf(n) - 6} y={yOf(Math.log10(mean)) - 1.5} width={12} height={3} fill={INK.step} />}
          {[5, 10, 15, 20, 25, 30].map((m) => (
            <text key={m} x={xOf(m)} y={Y1 + 14} fontSize={8} fill={INK.muted} textAnchor="middle">
              n = {m}
            </text>
          ))}
          <text x={X1} y={Y1 + 28} fontSize={9} fill={INK.dim} textAnchor="end">
            emerald: E &lt; 1 · rose: E ≥ 1 · yellow: your n · sky bar: sample mean
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="k, the clique size"
            min={3}
            max={MAX_SAMPLE_K}
            value={k}
            onValueChange={(v) => {
              setK(v);
              setRun(null);
            }}
          />
          <LabeledSlider
            label="n, the number of vertices"
            min={3}
            max={MAX_SAMPLE_N}
            value={n}
            onValueChange={(v) => {
              setN(v);
              setRun(null);
            }}
          />
        </div>
        <OptionGroup
          aria-label="Samples"
          options={[
            { value: 200, label: '200 colourings' },
            { value: 2000, label: '2,000 colourings' },
          ]}
          value={samples}
          onValueChange={(v) => {
            setSamples(v);
            setRun(null);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={working} onClick={() => setRun((r) => ({ n, k, samples, key: (r?.key ?? 0) + 1 }))}>
            Draw random colourings
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${E.num}${E.den === BigInt(1) ? '' : `/${E.den}`}`} label={`E exactly, C(${n}, ${k}) · 2^(1 − ${(k * (k - 1)) / 2})`} />
          <DemoStat value={ratioText(E)} label="E as a decimal" alarming={!small} />
          <DemoStat value={mean === null ? '—' : mean.toFixed(3)} label={current ? `Sample mean over ${current.done.toLocaleString('en-US')}` : 'Sample mean'} />
          <DemoStat value={freeShare === null ? '—' : `${(freeShare * 100).toFixed(1)}%`} label={`Colourings with no one-colour K${subscript(k)}`} />
        </div>
        <DemoCallout tone={small ? 'emerald' : 'rose'}>
          {small ? (
            <>
              E = {ratioText(E)} &lt; 1. A count of cliques is a whole number, and its average is below 1, so some colouring of K<sub>{n}</sub> has none: R({k}, {k}) &gt; {n}, without
              a colouring in hand.{' '}
              {current && !working && freeShare !== null && markov !== null ? (
                <>
                  Of the colourings drawn, {(freeShare * 100).toFixed(1)}% have none. Among all colourings the argument guarantees at least {(markov * 100).toFixed(1)}% (one minus E); a sample can fall a little short by chance.
                  {current.firstFree ? ' The first one found is a construction, but the argument never needed it.' : ''}
                </>
              ) : (
                <>Draw some colourings to see how often a random one works.</>
              )}
            </>
          ) : (
            <>
              E = {ratioText(E)} ≥ 1: on average a random colouring has at least one one-colour K<sub>{k}</sub>, and the argument proves nothing for n = {n}. For k = {k}, the
              largest n with E &lt; 1 is {bound}.{' '}
              {current && !working && mean !== null
                ? `The sample mean, ${mean.toFixed(2)}, sits near E as it should; ${current.free} of ${current.done} colourings had none.`
                : 'A colouring with none may still exist; this method cannot find out.'}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          E is exact, a fraction of whole numbers. Each sample colours every edge by a seeded coin flip and counts one-colour {k}-cliques exactly, so runs are reproducible. For k = {k},
          Erdős’s inequality certifies R({k}, {k}) &gt; {bound}; the number 2<sup>k/2</sup> = {(2 ** (k / 2)).toFixed(1)} is the bound in his 1947 paper.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

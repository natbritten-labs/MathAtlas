'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import { DENSITY_SETS, advanceDensityRun, pushforward, startDensityRun, type DensityRun, type DensitySet, type StartLaw } from '@/lib/collatz/density';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough, superscript } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Why Tao's theorem is stated in logarithmic density. Two live views:
 *  - Counting: natural density (#A ∩ [1, x])/x and logarithmic density (Σ 1/n over A ∩ [1, x],
 *    normalised) of a chosen set, counted up to 10⁷ in chunks. Leading digit 1 has no natural density
 *    but has logarithmic density log₁₀ 2.
 *  - Moving: a sample of odd starts, uniform on [1, 10²⁰] or logarithmically uniform on [10⁴, 10²⁰], pushed
 *    through real Syracuse steps; the histogram of log₁₀ is compared with the best-fitting member of
 *    the same family. Only the logarithmic law keeps its shape.
 */

type View = 'count' | 'move';

const COUNT_TO = 10_000_000;
const CHUNK = 250_000;
const LO = 4;
const HI = 20;
const SAMPLES = 1200;
const BINS = 40;

export function LogDensityDemo({ countTo = COUNT_TO }: { countTo?: number }) {
  const [view, setView] = useState<View>('count');
  return (
    <DemoFrame>
      <div className="p-3 pb-0" style={{ background: INK.background }}>
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'count', label: 'Counting a set' },
            { value: 'move', label: 'Moving a sample' },
          ]}
          value={view}
          onValueChange={setView}
        />
      </div>
      {view === 'count' ? <CountView countTo={countTo} /> : <MoveView />}
    </DemoFrame>
  );
}

function CountView({ countTo }: { countTo: number }) {
  const [set, setSet] = useState<DensitySet>('leading-1');
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo(() => ({ set, run: startDensityRun() }), [set]);
  const advance = useMemo(() => (s: { set: DensitySet; run: DensityRun }) => ({ set: s.set, run: advanceDensityRun(s.run, s.set, Math.min(countTo, s.run.n + CHUNK)) }), [countTo]);
  const running = useMemo(() => (s: { run: DensityRun }) => s.run.n < countTo, [countTo]);
  const state = usePausableRun(box, start, advance, running);
  const run = state.run;
  const spec = DENSITY_SETS.find((d) => d.id === set)!;
  const last = run.points[run.points.length - 1];
  const tail = run.points.filter((p) => p.x >= 1000);
  const swing = tail.length ? Math.max(...tail.map((p) => p.natural)) - Math.min(...tail.map((p) => p.natural)) : 0;
  const decades = Math.max(1, Math.ceil(Math.log10(countTo)));

  let callout: string;
  if (!last) callout = 'Counting…';
  else if (spec.natural === null)
    callout = `Up to ${groupDigits(run.n)}, the share of numbers that ${spec.description.replace('n starts', 'start')} (blue) still swings by ${swing.toFixed(2)} from decade to decade: it peaks just before each power of 10 and sags just after, so it has no limit and the set has no natural density. Weighting each n by 1/n (green) evens out the decades, and the logarithmic share settles towards log₁₀(${set === 'leading-1' ? '2' : '10/9'}) = ${spec.logDensity.toFixed(4)} (pink); here it is ${last.logarithmic.toFixed(4)}.`;
  else
    callout = `For ${spec.label.toLowerCase()} both shares settle on ${spec.natural}: whenever the natural density exists, the logarithmic density exists and agrees with it. Up to ${groupDigits(run.n)}: natural ${last.natural.toFixed(4)}, logarithmic ${last.logarithmic.toFixed(4)}. Logarithmic density is the more forgiving notion, which is what Tao's argument needs.`;

  return (
    <>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(270, Math.max(210, w * 0.45))} label={`Natural density (blue) and logarithmic density (green) of the set: ${spec.description}, counted up to ${run.n}.`}>
          {(w, h) => {
            const b = { left: 44, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(1, decades, b.left, b.right);
            const y = linear(0, 1, b.bottom, b.top);
            const pts = run.points.filter((p) => p.x >= 10);
            return (
              <>
                <Axes
                  box={b}
                  x={x}
                  y={y}
                  xTicks={Array.from({ length: decades }, (_, i) => i + 1).filter((t) => w > 420 || t % 2 === 1)}
                  yTicks={niceTicks(0, 1, 4).filter((t) => t > 0)}
                  formatX={(t) => `10${superscript(t)}`}
                  xLabel="counted up to x"
                  yLabel="share of [1, x]"
                />
                <line x1={b.left} x2={b.right} y1={y(spec.logDensity)} y2={y(spec.logDensity)} stroke={INK.model} strokeDasharray="5 4" />
                <path d={pathThrough(pts.map((p) => [x(Math.log10(p.x)), y(p.natural)]))} stroke={INK.orbit} strokeWidth={2} fill="none" />
                <path d={pathThrough(pts.map((p) => [x(Math.log10(p.x)), y(p.logarithmic)]))} stroke={INK.holds} strokeWidth={2} fill="none" />
                <text x={b.right - 4} y={b.bottom - 6} textAnchor="end" fontSize={FONT.tick} fill={INK.model}>
                  {spec.natural === null ? `dashed: log density ${spec.logDensity.toFixed(3)}` : `dashed: density ${spec.natural}`}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * run.n) / countTo}%`, background: INK.orbit }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Set" options={DENSITY_SETS.map((d) => ({ value: d.id, label: d.label }))} value={set} onValueChange={setSet} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={groupDigits(run.n)} label="Counted up to" />
          <DemoStat value={last ? last.natural.toFixed(4) : '—'} label="Natural share" />
          <DemoStat value={last ? last.logarithmic.toFixed(4) : '—'} label="Logarithmic share" tone="emerald" />
        </div>
        <DemoCallout tone={spec.natural === null ? 'amber' : 'emerald'}>{callout}</DemoCallout>
      </DemoControls>
    </>
  );
}

function MoveView() {
  const [law, setLaw] = useState<StartLaw>('logarithmic');
  const [steps, setSteps] = useState(12);
  const [seed, setSeed] = useState(1);
  const result = useMemo(() => pushforward({ law, lo: LO, hi: HI, samples: SAMPLES, steps, seed, bins: BINS }), [law, steps, seed]);
  const lawName = law === 'logarithmic' ? `log-uniform on [10${superscript(LO)}, 10${superscript(HI)}]` : `uniform on [1, 10${superscript(HI)}]`;

  const callout =
    steps === 0
      ? `Before any steps, the ${SAMPLES} starts match their law (distance ${result.fitBefore.distance.toFixed(3)}, which is sampling noise). Move the slider to push them through real Syracuse steps.`
      : law === 'logarithmic'
        ? `After ${steps} Syracuse steps the sample has moved down by ${(-result.meanShift).toFixed(2)} decades on average (the model predicts ${(-steps * Math.log10(0.75)).toFixed(2)}), and it is still close to a log-uniform block: distance ${result.fitAfter.distance.toFixed(3)} from the best shifted copy. Only the edges blur. A statement about almost all N in log density can be carried forward along the orbit, which is the invariance Tao's argument uses.`
        : `After ${steps} Syracuse steps the uniform sample no longer looks uniform on any interval: distance ${result.fitAfter.distance.toFixed(3)} from the best fit. Half of a uniform sample sits in the top factor of 2, and the random factors 3/2^a smear that peak out, so the natural-density version of a statement cannot simply be fed back in. Switch to the logarithmic law to compare.`;

  return (
    <>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.42))} label={`Histogram of log base 10 of ${SAMPLES} starts after ${steps} Syracuse steps (blue), the starts themselves (grey), and the best-fitting ${law} law (pink).`}>
          {(w, h) => {
            const b = { left: 44, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(0, HI, b.left, b.right);
            const top = Math.max(0.12, ...result.after, ...result.before) * 1.1;
            const y = linear(0, top, b.bottom, b.top);
            const bw = (b.right - b.left) / BINS;
            const shape = result.fitAfter.shape;
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, HI, w < 420 ? 4 : 8)} yTicks={niceTicks(0, top, 4)} xLabel="log₁₀ of the value" yLabel="share" />
                {result.before.map((p, i) => (
                  <rect key={`b${i}`} x={b.left + i * bw + 0.5} y={y(p)} width={Math.max(0.5, bw - 1)} height={Math.max(0, b.bottom - y(p))} fill={INK.dim} fillOpacity={0.25} />
                ))}
                {steps > 0 &&
                  result.after.map((p, i) => (
                    <rect key={`a${i}`} x={b.left + i * bw + 0.5} y={y(p)} width={Math.max(0.5, bw - 1)} height={Math.max(0, b.bottom - y(p))} fill={INK.orbit} fillOpacity={0.8} />
                  ))}
                <path
                  d={pathThrough(shape.flatMap((p, i) => [[b.left + i * bw, y(p)] as const, [b.left + (i + 1) * bw, y(p)] as const]))}
                  stroke={INK.model}
                  strokeWidth={2}
                  fill="none"
                />
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting law"
          options={[
            { value: 'logarithmic', label: 'Log-uniform starts' },
            { value: 'uniform', label: 'Uniform starts' },
          ]}
          value={law}
          onValueChange={setLaw}
        />
        <LabeledSlider label="Syracuse steps" value={steps} min={0} max={40} onValueChange={(v) => setSteps(Math.round(v))} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={result.fitAfter.distance.toFixed(3)} label="Distance from the best fit of the same law" tone={result.fitAfter.distance < 0.15 ? 'emerald' : 'rose'} />
          <DemoStat value={result.meanShift.toFixed(2)} label="Mean change in log₁₀ (decades)" />
          <DemoStat value={SAMPLES} label={`Odd starts, ${lawName}`} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw a new sample</ActionButton>
        <DemoCallout tone={law === 'logarithmic' ? 'emerald' : 'amber'}>{callout}</DemoCallout>
        <DemoNote>
          Grey: the starts. Blue: the same numbers after the chosen number of Syracuse steps, computed exactly in BigInt (an orbit that reaches 1 stays there). Pink: the
          closest copy of the starting law, shifted along the axis. Distances are total variation between histograms of {BINS} bins, so about 0.05 is sampling noise.
        </DemoNote>
      </DemoControls>
    </>
  );
}

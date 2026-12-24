'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useWheelZoom } from '@/hooks/useWheelZoom';
import { factorNumber } from '@/lib/abc/factor';
import { TWIN_PRIME_CONSTANT, pairIntegralTable } from '@/lib/goldbach/series';
import { COMET_MAX, cometBoost, cometWays } from '../shared/counts';
import { Board, Key, Plot, dot, whole } from '../shared/Plot';
import { CLASSES, INK } from '../shared/palette';

type Colour = 3 | 5 | 7 | 105;
type Show = 'counts' | 'prediction' | 'both';

const classOf = (n: number, by: Colour) => (by === 105 ? (n % 3 ? 0 : 1) + (n % 5 ? 0 : 2) + (n % 7 ? 0 : 4) : n % by ? 0 : 1);
const NAMES: Record<Colour, string[]> = {
  3: ['not a multiple of 3', 'multiple of 3'],
  5: ['not a multiple of 5', 'multiple of 5'],
  7: ['not a multiple of 7', 'multiple of 7'],
  105: ['none of 3, 5, 7', '3 only', '5 only', '3 and 5', '7 only', '3 and 7', '5 and 7', '3, 5 and 7'],
};

/** The number of ways for every even number, as a zoomable scatter. */
export function CometExplorer() {
  const ways = useMemo(() => cometWays(), []);
  const predict = useMemo(() => {
    const boost = cometBoost();
    const integral = pairIntegralTable(COMET_MAX);
    return (n: number) => TWIN_PRIME_CONSTANT * boost[n] * integral(n);
  }, []);
  const [by, setBy] = useState<Colour>(3);
  const [show, setShow] = useState<Show>('counts');
  const [zoom, setZoom] = useState(20); // span = 200 · 10^(zoom/10)
  const [mid, setMid] = useState(10_000);
  const [pick, setPick] = useState(10_010);
  const box = useRef<HTMLDivElement>(null);

  const span = Math.min(COMET_MAX, Math.round(200 * 10 ** (zoom / 10)));
  const from = Math.max(0, Math.min(COMET_MAX - span, Math.round(mid - span / 2)));
  const to = from + span;
  const n = Math.max(4, Math.min(COMET_MAX, pick));
  const top = useMemo(() => {
    let t = 4;
    for (let m = from - (from % 2); m <= to; m += 2) t = Math.max(t, ways[m]);
    return t * 1.06;
  }, [ways, from, to]);
  const points = useMemo(() => {
    const out: number[] = [];
    // At most about 12,000 dots; when there are more numbers than that, an odd stride keeps every remainder class.
    let stride = Math.max(1, Math.ceil(span / 2 / 12_000));
    while (stride > 1 && (stride % 2 === 0 || stride % 3 === 0 || stride % 5 === 0 || stride % 7 === 0)) stride++;
    for (let m = Math.max(4, from + (from % 2)); m <= to; m += 2 * stride) out.push(m);
    return { list: out, stride };
  }, [from, to, span]);

  useWheelZoom(box, ({ factor }) => {
    const next = Math.max(0, Math.min(30, zoom - 10 * Math.log10(factor)));
    if (next === zoom) return false;
    setZoom(Math.round(next * 2) / 2 === zoom ? next : Math.round(next * 2) / 2);
    return true;
  });

  const choose = (v: number) => {
    const m = Math.max(4, Math.min(COMET_MAX, 2 * Math.round(v / 2)));
    setPick(m);
  };
  const inView = n >= from && n <= to;
  const odd = factorNumber(n).map(([p]) => p).filter((p) => p > 2);
  const r = span < 1500 ? 2.2 : span < 20_000 ? 1.3 : 0.9;

  return (
    <DemoFrame>
      <Board>
        <div ref={box}>
          <Plot
            height={400}
            x={[from, to]}
            y={[0, top]}
            xLabel="even number n"
            yLabel="ways to split n into two primes"
            onPoint={(v) => choose(v)}
            paint={(ctx, { x, y }) => {
              for (const m of points.list) {
                if (show !== 'prediction') {
                  ctx.fillStyle = CLASSES[classOf(m, by)];
                  dot(ctx, x(m), y(ways[m]), r);
                }
                if (show !== 'counts') {
                  ctx.fillStyle = INK.model;
                  dot(ctx, x(m), y(predict(m)), r * 0.8);
                }
              }
            }}
            label={`Goldbach's comet from ${from} to ${to}. ${n} has ${ways[n]} ways.`}
          >
            {({ x, y }) => (inView ? <circle cx={x(n)} cy={y(ways[n])} r={6} fill="none" stroke={INK.picked} strokeWidth={2.5} /> : null)}
          </Plot>
        </div>
        <Key
          items={[
            ...(show !== 'prediction' ? NAMES[by].map((name, i) => [CLASSES[i], name] as const) : []),
            ...(show !== 'counts' ? [[INK.model, 'Hardy–Littlewood prediction'] as const] : []),
            [INK.picked, 'your number'] as const,
          ]}
        />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Colour by" value={by} onValueChange={setBy} options={[{ value: 3, label: 'Colour by 3' }, { value: 5, label: 'by 5' }, { value: 7, label: 'by 7' }, { value: 105, label: 'by all three' }]} />
        <OptionGroup aria-label="Show" value={show} onValueChange={setShow} options={[{ value: 'counts', label: 'Exact counts' }, { value: 'both', label: 'With prediction' }, { value: 'prediction', label: 'Prediction alone' }]} />
        <LabeledSlider label="Width of the view" value={Math.round(zoom * 2) / 2} displayValue={whole(span)} min={0} max={30} step={0.5} onValueChange={setZoom} />
        <LabeledSlider label="Middle of the view" value={mid} displayValue={whole(Math.round((from + to) / 2))} min={0} max={COMET_MAX} step={500} onValueChange={setMid} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { choose(n - 2); }}>Previous even number</ActionButton>
          <ActionButton onClick={() => { choose(n + 2); }}>Next even number</ActionButton>
          <ActionButton onClick={() => { setPick(30_030); setMid(30_000); setZoom(20); }}>30,030</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(n)} label="your number" />
          <DemoStat value={whole(ways[n])} label={ways[n] === 1 ? 'way, exactly' : 'ways, exactly'} />
          <DemoStat value={predict(n).toFixed(predict(n) < 100 ? 1 : 0)} label="predicted" tone="violet" />
        </div>
        <DemoCallout>
          {odd.length === 0
            ? `${whole(n)} is a power of 2, with no odd prime factor to help it. Numbers like this sit at the bottom of the comet.`
            : n % 3 === 0
              ? `${whole(n)} is a multiple of 3, which puts it in the upper part of the comet${n % 5 === 0 ? ', and being a multiple of 5 lifts it further' : ''}. ${odd.length === 1 ? 'It has no other odd prime factor' : `Its odd prime factors are ${odd.join(', ')}`}.`
              : `${whole(n)} is not a multiple of 3, so it falls in the lower part. ${odd[0] <= 7 ? `Its factor ${odd[0]} lifts it a little.` : `Its smallest odd prime factor is ${whole(odd[0])}, too large to help much.`}`}
          {points.stride > 1 ? ` At this width the picture shows one even number in ${points.stride}.` : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, div, formatComplex, formatReal, sub, ONE, type Complex } from '@/lib/complex/arithmetic';
import { dirichletSums, zetaFromEta } from '@/lib/complex/continuation';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend, LineChart, OptionGroup, PortraitKey, tidyZero } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Two series for the same function: one stops at Re s = 1, the other goes on to Re s = 0. */

const zeta = (x: number, y: number) => zetaFromEta(cx(x, y));
const PLACES = [
  { value: 0, label: 's = 2', s: cx(2) },
  { value: 1, label: 's = ½', s: cx(0.5) },
  { value: 2, label: 'the first zero', s: cx(0.5, 14.134725) },
  { value: 3, label: 's = −1', s: cx(-1) },
];

/** 2^(1−s) */
const twoPower = (s: Complex): Complex => {
  const size = 2 ** (1 - s.re);
  return cx(size * Math.cos(s.im * Math.LN2), -size * Math.sin(s.im * Math.LN2));
};

export function ZetaPastTheEdge() {
  const [s, setS] = useState(cx(0.5));
  const [logN, setLogN] = useState(2);
  const [height, setHeight] = useState(0);
  const n = Math.round(10 ** logN);
  const value = zeta(s.re, s.im);
  const factor = sub(ONE, twoPower(s));
  const errors = useMemo(() => {
    const plain = dirichletSums(s, n, false);
    const alternating = dirichletSums(s, n, true).map((w) => div(w, factor));
    const marks = [...new Set(Array.from({ length: 60 }, (_, k) => Math.round(n ** (k / 59))))];
    const log = (w: Complex) => Math.log10(Math.max(1e-9, abs(sub(w, value))));
    return {
      plain: marks.map((k) => [Math.log10(k), log(plain[k - 1])] as const),
      alternating: marks.map((k) => [Math.log10(k), log(alternating[k - 1])] as const),
      last: [plain[n - 1], alternating[n - 1]] as const,
    };
    // factor and value follow from s
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, n]);
  const atPole = abs(sub(s, ONE)) < 1e-3;
  const place = PLACES.find((p) => abs(sub(p.s, s)) < 1e-6);
  const show = (w: Complex) => (atPole || abs(w) > 1e6 ? '–' : formatComplex(tidyZero(w, 1e-4), 4));
  const move = (z: Complex) => setS(cx(Math.max(-2.4, z.re), z.im));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={{ re: 0.5, im: height, half: 3 }} paint={zeta} label="Phase portrait of the zeta function" caption="ζ(s), continued" handles={[{ id: 's', label: 'the point s', z: s, onMove: move, tag: 's' }]} overlay={(pen) => {
          for (const [x, colour] of [[1, INK.output], [0, INK.exact]] as const) pen.line([cx(x, height - 9), cx(x, height + 9)], colour, { width: 2.5, halo: true });
        }} />
        <LineChart
          label="Distance of the partial sums from zeta"
          series={[{ points: errors.plain, colour: INK.output }, { points: errors.alternating, colour: INK.exact }]}
          x={[0, Math.max(1, logN)]}
          y={[-5, 3]}
          xTicks={[0, 1, 2, 3, 4].filter((t) => t <= Math.max(1, logN))}
          yTicks={[-4, -2, 0, 2]}
          formatX={(v) => String(10 ** v)}
          formatY={(v) => (v < 0 ? (10 ** v).toFixed(-v) : String(10 ** v))}
          xLabel="terms added"
          yLabel="distance from ζ(s)"
          height={300}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Places for s" className="flex-wrap" options={PLACES.map(({ value: v, label }) => ({ value: v, label }))} value={place?.value ?? -1} onValueChange={(v) => {
          setS(PLACES[v].s);
          setHeight(Math.round(PLACES[v].s.im));
        }} />
        <LabeledSlider label="height of the window" value={height} min={0} max={30} displayValue={String(height)} onValueChange={(h) => {
          setS(cx(s.re, s.im + h - height));
          setHeight(h);
        }} />
        <LabeledSlider label="terms added" value={logN} min={0.5} max={4} step={0.1} displayValue={String(n)} onValueChange={setLogN} />
        <Legend items={[[INK.output, '1 + 2⁻ˢ + 3⁻ˢ + …, which converges right of the blue line'], [INK.exact, 'the alternating series, corrected, which converges right of the green line']]} />
        <div className="grid gap-3 sm:grid-cols-3">
          <DemoStat value={show(errors.last[0])} label={`plain series, ${n} terms`} />
          <DemoStat value={show(errors.last[1])} label={`alternating series, ${n} terms, corrected`} />
          <DemoStat value={atPole ? 'pole' : show(value)} label="ζ(s)" />
        </div>
        <DemoCallout tone={s.re > 0 && !atPole ? undefined : 'rose'}>
          {atPole
            ? 's = 1 is the one pole of ζ.'
            : place?.value === 3
              ? 'ζ(−1) = −1/12. Neither series converges here. You may have seen “1 + 2 + 3 + … = −1/12”: the sum on the left has no value, and −1/12 is the value at −1 of the only analytic function that agrees with the series where it converges.'
              : s.re > 1
                ? 'Both series converge to the same number. On this side of the blue line they define the same function.'
                : s.re > 0
                  ? `Left of the blue line the plain series fails. The alternating one still converges${s.re < 0.3 ? ', slowly' : ''}, and it is forced to agree with ζ.`
                  : 'Neither series converges here. Faster ways of summing the alternating series, or the reflection formula, carry ζ to the whole plane.'}
        </DemoCallout>
        {place?.value === 2 && <p className="text-sm leading-relaxed text-muted-foreground">|ζ(s)| = {formatReal(abs(value), 6)} here. This is the zero nearest the real axis with 0 &lt; Re s &lt; 1, and it is where s = ½ + 14.1347…i.</p>}
        <PortraitKey />
      </DemoControls>
    </DemoFrame>
  );
}

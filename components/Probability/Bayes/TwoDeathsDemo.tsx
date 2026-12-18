'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { twoDeaths } from '@/lib/probability/bayes';
import { INK } from '../shared/palette';
import { oneIn, pct } from '../shared/format';

/**
 * The arithmetic of the Sally Clark case. Two deaths in one family are rare under either
 * explanation. The figure given in court squared the chance of one sudden infant death, as if the
 * two were independent, and was then heard as the chance of innocence. The right question
 * compares the two explanations. All inputs except Meadow's 1 in 8,543 are illustrative.
 */

/** Log sliders: a position 0..100 maps to 1 in `lo` .. 1 in `hi`. */
const rateAt = (pos: number, lo: number, hi: number) => 1 / (lo * Math.pow(hi / lo, pos / 100));
const posOf = (rate: number, lo: number, hi: number) => (100 * Math.log(1 / rate / lo)) / Math.log(hi / lo);

/** A compact "1 in N" for the stat tiles, e.g. "1:73M". */
function short(p: number): string {
  const n = 1 / p;
  if (!Number.isFinite(n)) return '—';
  if (n >= 1e9) return `1:${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `1:${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `1:${Math.round(n / 1e3)}k`;
  return `1:${Math.round(n)}`;
}

const SIDS = [1000, 50_000] as const;
const MURDER = [10_000, 10_000_000] as const;

export function TwoDeathsDemo() {
  const [sidsPos, setSidsPos] = useState(posOf(1 / 8543, ...SIDS));
  const [sidsDep, setSidsDep] = useState(1);
  const [murderPos, setMurderPos] = useState(posOf(1 / 100_000, ...MURDER));
  const [murderDep, setMurderDep] = useState(50);
  const q = {
    sidsRate: rateAt(sidsPos, ...SIDS),
    sidsDependence: sidsDep,
    murderRate: rateAt(murderPos, ...MURDER),
    murderDependence: murderDep,
  };
  const r = twoDeaths(q);

  const bars = [
    { label: 'one SIDS death, squared', p: r.squared, colour: INK.dim },
    { label: 'two SIDS deaths', p: r.twoSids, colour: INK.event },
    { label: 'two murders', p: r.twoMurders, colour: INK.fail },
  ];

  let callout = `The figure put to the jury was one SIDS death squared: ${oneIn(r.squared)}. Two errors were made with it. `;
  callout +=
    sidsDep > 1
      ? `First, deaths in one family are not independent: with a second death ${sidsDep} times as likely after a first, two SIDS deaths are ${oneIn(r.twoSids)}. `
      : 'First, it assumes the two deaths are independent, though families share genes and circumstances. Raise the dependence slider to see how much that matters. ';
  callout += `Second, it was heard as the chance of innocence. But double murder is rare too, here ${oneIn(r.twoMurders)}. Given that two deaths happened, what matters is which explanation is less unlikely: P(natural | two deaths) = P(two SIDS) / (P(two SIDS) + P(two murders)) = ${pct(r.pInnocent)}.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={170} label="Chance of each explanation for two infant deaths in one family, on a log scale.">
          {(w) => {
            const x = linear(-12, -3, 14, w - 18);
            const lg = (p: number) => Math.max(-12, Math.min(-3, Math.log10(p)));
            return (
              <>
                {[-12, -10, -8, -6, -4].map((e) => (
                  <g key={e}>
                    <line x1={x(e)} x2={x(e)} y1={8} y2={130} stroke={INK.grid} />
                    <text x={x(e)} y={146} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                      10{['⁻¹²', '⁻¹⁰', '⁻⁸', '⁻⁶', '⁻⁴'][[-12, -10, -8, -6, -4].indexOf(e)]}
                    </text>
                  </g>
                ))}
                {bars.map((b, i) => (
                  <g key={b.label}>
                    <text x={x(-12) + 4} y={20 + i * 40} fontSize={FONT.tick} fill={INK.text}>
                      {b.label}: {oneIn(b.p)}
                    </text>
                    <rect x={x(-12)} y={25 + i * 40} width={Math.max(0, x(lg(b.p)) - x(-12))} height={14} fill={b.colour} fillOpacity={0.8} />
                  </g>
                ))}
                <text x={w / 2} y={164} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                  probability for a family (log scale)
                </text>
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Chance of one SIDS death" value={sidsPos} min={0} max={100} step={0.5} displayValue={oneIn(q.sidsRate)} onValueChange={setSidsPos} />
          <LabeledSlider label="A second SIDS death after a first is ×" value={sidsDep} min={1} max={20} onValueChange={(v) => setSidsDep(Math.round(v))} />
          <LabeledSlider label="Chance a baby is murdered (illustrative)" value={murderPos} min={0} max={100} step={0.5} displayValue={oneIn(q.murderRate)} onValueChange={setMurderPos} />
          <LabeledSlider label="A second murder after a first is × (illustrative)" value={murderDep} min={1} max={1000} onValueChange={(v) => setMurderDep(Math.round(v))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={short(r.squared)} label="the figure in court" />
          <DemoStat value={short(r.twoSids)} label="two SIDS deaths, with dependence" tone="emerald" />
          <DemoStat value={pct(r.pInnocent)} label="P(natural | two deaths)" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Only the 1 in 8,543 is from the case. The murder rates and dependence factors are illustrative inputs, chosen so you can see how the answer turns on the
          comparison; they are not estimates. The calculation also leaves out the medical evidence, which in the end decided the appeal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

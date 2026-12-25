'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { STANDING_TEXT, type Standing } from '@/lib/fast-multiplication/records';
import { Axes, Board, Caption, Key, PixelSvg, count, linear, pathThrough, superscript } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

interface Bound {
  year: string;
  who: string;
  bound: React.ReactNode;
  /** Work per digit for n = 2^L, with every constant set to 1, as log₁₀. */
  perDigit: (L: number) => number;
  standing: Standing;
  source: string;
  colour: string;
}

const log10 = Math.log10;
const BOUNDS: Bound[] = [
  { year: '1962', who: 'Karatsuba and Ofman', bound: <>n<sup>1.585</sup></>, perDigit: (L) => 0.585 * L * log10(2), standing: 'refereed', source: 'https://www.mathnet.ru/php/archive.phtml?wshow=paper&jrnid=dan&paperid=26729&option_lang=eng', colour: SERIES[2] },
  { year: '1971', who: 'Schönhage and Strassen', bound: <>n log n log log n</>, perDigit: (L) => log10(L) + log10(Math.max(1, Math.log2(L))), standing: 'refereed', source: 'https://doi.org/10.1007/BF02242355', colour: SERIES[1] },
  { year: '2021', who: 'Harvey and van der Hoeven', bound: <>n log n</>, perDigit: (L) => log10(L), standing: 'refereed', source: 'https://doi.org/10.4007/annals.2021.193.2.4', colour: SERIES[3] },
  { year: '2026', who: 'OpenAI (November)', bound: <>n (log n)<sup>1/2 + o(1)</sup></>, perDigit: (L) => 0.5 * log10(L), standing: 'lean-claimed', source: 'https://github.com/openai/math/blob/main/preprints/The-logarithmic-exponent-of-integer-multiplication-on-tapes-November-24-2026/paper.pdf', colour: SERIES[0] },
];

/** How the best known bounds for multiplying n-digit numbers compare, with every hidden constant set to 1. */
export function TapeBounds() {
  const [L, setL] = useState(20);
  return (
    <DemoFrame>
      <Board>
        <Caption>Steps per digit for multiplying two numbers of 2<sup>L</sup> digits, if every hidden constant were 1. They are not: the true constants decide which method wins at real sizes.</Caption>
        <PixelSvg height={(w) => Math.min(300, Math.max(210, w * 0.5))} label="Steps per digit against the length of the numbers, for four bounds">
          {(w, h) => {
            const box = { left: 52, right: w - 12, top: 26, bottom: h - 34 };
            const x = linear(4, 64, box.left, box.right);
            const y = linear(0, 6, box.bottom, box.top);
            const Ls = Array.from({ length: 121 }, (_, i) => 4 + i / 2);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[4, 16, 32, 48, 64]} yTicks={[0, 1, 2, 3, 4, 5, 6]} formatX={(k) => `2${superscript(k)}`} formatY={(v) => (v ? `10${superscript(v)}` : '1')} xLabel="digits" yLabel="steps per digit" />
                {BOUNDS.map((b) => (
                  <path key={b.year} d={pathThrough(Ls.map((l) => [x(l), y(Math.min(6.5, b.perDigit(l)))] as const).filter(([, py]) => py >= box.top - 1))} fill="none" stroke={b.colour} strokeWidth={2} strokeDasharray={b.standing === 'refereed' ? undefined : '6 4'} />
                ))}
                <line x1={x(L)} x2={x(L)} y1={box.top} y2={box.bottom} stroke={INK.picked} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={BOUNDS.map((b) => [b.colour, <>{b.who}: {b.bound}</>] as const)} />
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 pr-3 text-left font-normal">Year</th>
                <th className="py-1 pr-3 text-left font-normal">Bound</th>
                <th className="py-1 pr-3 text-right font-normal">steps per digit at 2<sup>{L}</sup> digits</th>
                <th className="py-1 text-left font-normal">Standing</th>
              </tr>
            </thead>
            <tbody>
              {BOUNDS.map((b) => (
                <tr key={b.year} className="border-t" style={{ borderColor: INK.faint }}>
                  <td className="py-1 pr-3">{b.year}</td>
                  <td className="py-1 pr-3" style={{ color: b.colour }}>
                    <a href={b.source} className="hover:underline" target="_blank" rel="noopener noreferrer">{b.bound}</a>
                  </td>
                  <td className="py-1 pr-3 text-right font-mono tabular-nums">{count(10 ** b.perDigit(L))}</td>
                  <td className="py-1">{STANDING_TEXT[b.standing]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Board>
      <DemoControls>
        <LabeledSlider label="Length of the numbers" value={L} min={4} max={64} displayValue={<>2<sup>{L}</sup> digits</>} aria-label="Length of the numbers, as a power of two" onValueChange={setL} />
        <DemoCallout>
          {L <= 30
            ? <>At 2<sup>{L}</sup> digits, about {count(2 ** L)}, Karatsuba’s bound per digit is {count(10 ** BOUNDS[0].perDigit(L))} and the n log n bound is {L}. Numbers this long are multiplied on ordinary computers, by libraries that switch between Karatsuba, Toom and transforms by size.</>
            : <>2<sup>{L}</sup> digits is {L <= 48 ? 'the scale of record computations of π, which run for weeks or months' : 'more than any computation has multiplied'}. Even here the newer bounds say nothing about real speed, because their hidden constants are enormous: Harvey and van der Hoeven’s proof only covers numbers with far more digits than there are atoms in the universe.</>}
        </DemoCallout>
        <DemoNote>
          The newer bounds are for a multitape Turing machine, the standard model for this question. OpenAI’s November manuscript also claims that, if a weak form of the Exponential Time Hypothesis holds, no such machine needs fewer than about
          n(log n)<sup>1/2</sup> steps. We found no independent check of it by December 2026. The first step below n log n was OpenAI’s in September, n(log n)<sup>1−κ</sup> with κ = 2<sup>−182</sup>; for that kind of bound,{' '}
          <a href="https://github.com/lockqueue/intmul" className="underline" target="_blank" rel="noopener noreferrer">Cui, Liu and Woodruff</a> published a simpler algorithm with a Lean proof of their own in October. None of this is refereed, so the line is dashed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

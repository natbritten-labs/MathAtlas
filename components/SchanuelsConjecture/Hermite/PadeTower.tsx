'use client';

import React, { useMemo, useState } from 'react';
import { pade, padeErrors } from '@/lib/schanuel/hermite';
import { polyText } from '@/lib/schanuel/sky';
import { bigText, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, Plot, powerTick, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const B0 = BigInt(0);
const B1 = BigInt(1);

const at = (p: readonly bigint[], x: bigint) => p.reduceRight((s, c) => s * x + c, B0);

/** Fractions of polynomials that hug the exponential function. */
export function PadeTower() {
  const [n, setN] = useState(3);
  const [t, setT] = useState(100);
  const P = useMemo(() => pade(n), [n]);
  const curves = useMemo(() => Array.from({ length: 60 }, (_, k) => ({ x: (k + 1) / 10, ...padeErrors(n, 10 * (k + 1)) })), [n]);
  const here = useMemo(() => padeErrors(n, t), [n, t]);
  const [top, bottom] = [at(P, B1), at(P, -B1)];
  const low = -Math.ceil(-Math.min(errorAtOne(n) * 1.5, -8) / 5) * 5;
  const clampY = (v: number | null) => (v === null ? 4 : Math.max(low, Math.min(4, v)));
  return (
    <DemoFrame>
      <Board>
        <div className="text-center font-serif text-sm sm:text-base [overflow-wrap:anywhere]" aria-label={`The fraction: ${polyText(P)} over ${polyText(P.map((c, k) => (k % 2 ? -c : c)))}`}>
          <div className="mx-auto inline-block border-b px-2 pb-1" style={{ borderColor: INK.slate }}>{withMath(polyText(P))}</div>
          <div className="pt-1">{withMath(polyText(P.map((c, k) => (k % 2 ? -c : c))))}</div>
        </div>
        <Plot
          height={290}
          label={`Error of the fraction and of Taylor's sum with the same number of coefficients, for x from 0 to 6`}
          x={[0, 6]}
          y={[low, 4]}
          xLabel="x"
          yLabel="distance from the true exponential"
          yTicks={[0, 1, 2, 3, 4].map((k) => Math.round((low * k) / 4))}
          formatY={powerTick}
          onPoint={(x) => setT(Math.max(5, Math.min(600, Math.round(20 * x) * 5)))}
        >
          {(c) => (
            <g>
              <polyline points={curves.map((k) => `${c.x(k.x)},${c.y(clampY(k.taylor))}`).join(' ')} fill="none" stroke={INK.slate} strokeWidth={2.2} strokeDasharray="6 4" />
              <polyline points={curves.map((k) => `${c.x(k.x)},${c.y(clampY(k.pade))}`).join(' ')} fill="none" stroke={INK.algebraic} strokeWidth={2.8} />
              <line x1={c.x(t / 100)} x2={c.x(t / 100)} y1={c.box.top} y2={c.box.bottom} stroke={INK.input} strokeWidth={1.5} />
              <circle cx={c.x(t / 100)} cy={c.y(clampY(here.pade))} r={6} fill={INK.algebraic} />
              <circle cx={c.x(t / 100)} cy={c.y(clampY(here.taylor))} r={5} fill={INK.slate} />
            </g>
          )}
        </Plot>
        <Key items={[[INK.algebraic, 'the fraction above'], [INK.slate, `the first ${2 * n + 1} terms of the usual series`], [INK.input, 'your x']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Degree of top and bottom" value={n} min={1} max={14} onValueChange={setN} />
          <LabeledSlider label="x" value={t} displayValue={(t / 100).toFixed(2)} min={5} max={600} step={5} onValueChange={setT} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={here.pade === null ? 'none: the bottom is 0' : `10^${Math.round(here.pade)}`.replace('-', '−')} label="error of the fraction at your x, roughly" />
          <Stat value={`10^${Math.round(here.taylor)}`.replace('-', '−')} label="error of the usual series" />
        </div>
        <DemoCallout>
          Put x = 1 and the fraction becomes {n < 6 ? <>{withMath(bigText(top))}/{withMath(bigText(bottom))}</> : <>a quotient of two whole numbers with {String(top).length} digits each</>}. It misses <i>e</i> by about {withMath(`10^${Math.round(errorAtOne(n)).toString().replace('-', '−')}`)}. Whole numbers of this size have no right to do so well. Hermite built fractions like these for several powers of <i>e</i> at once, and that is how he found his proof.
        </DemoCallout>
        <DemoNote>These are called Padé approximants, after Hermite’s student Henri Padé. Both methods here use {2 * n + 1} coefficients that can be chosen freely.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const one = new Map<number, number>();
function errorAtOne(n: number): number {
  if (!one.has(n)) one.set(n, padeErrors(n, 100).pade!);
  return one.get(n)!;
}

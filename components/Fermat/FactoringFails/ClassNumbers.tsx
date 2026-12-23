'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { normForm23, relativeClassNumber } from '@/lib/fermat/cyclotomic';
import { primesUpTo } from '@/lib/langlands/arith';
import { num } from '@/lib/fermat/text';
import { Axes, Board, Ink, Key, PixelSvg, linear, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRIMES = primesUpTo(97).filter((p) => p > 2);
const SPLIT = primesUpTo(1500).filter((q) => q % 23 === 1);

/** Kummer's first factor of the class number for each odd prime below 100, and the missing norms at 23. */
export function ClassNumbers() {
  const [i, setI] = useState(PRIMES.indexOf(23));
  const [q, setQ] = useState(47);
  const h = useMemo(() => PRIMES.map(relativeClassNumber), []);
  const p = PRIMES[i];
  const pair = normForm23(q);
  const divides = h[i] % p === 0;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={270} label="Relative class numbers of the cyclotomic integers for the odd primes below 100, on a logarithmic scale.">
          {(w, H) => {
            const box = { left: 40, right: w - 8, top: 14, bottom: H - 34 };
            const y = linear(0, 12, box.bottom, box.top);
            const step = (box.right - box.left) / PRIMES.length;
            return (
              <>
                <Axes box={box} x={(v) => box.left + (v + 0.5) * step} y={y} xTicks={[]} yTicks={[0, 3, 6, 9, 12]} formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)} xLabel="prime p" />
                {PRIMES.map((r, j) => {
                  const v = Math.log10(h[j]);
                  const x = box.left + j * step;
                  return (
                    <g key={r} onClick={() => setI(j)} style={{ cursor: 'pointer' }}>
                      <rect x={x} y={box.top} width={step} height={box.bottom - box.top + 16} fill="transparent" />
                      <rect x={x + step * 0.15} width={step * 0.7} y={h[j] === 1 ? y(0) - 3 : y(v)} height={h[j] === 1 ? 3 : y(0) - y(v)} fill={h[j] === 1 ? INK.z : INK.fails} stroke={j === i ? INK.picked : 'none'} strokeWidth={2} />
                      {(j % (step < 17 ? 4 : step < 24 ? 2 : 1) === 0 || j === i) && !(step < 17 && j !== i && Math.abs(j - i) < 2) && (
                        <text x={x + step / 2} y={box.bottom + 13} textAnchor="middle" fontSize={11} fill={j === i ? INK.picked : INK.dim}>{r}</text>
                      )}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.z, 'factor 1: Lamé’s step is safe'], [INK.fails, 'above 1: unique factorisation fails']]} />
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>At p = 23: primes q that leave 1 when divided by 23. Is q the norm of some number?</p>
          <div className="flex flex-wrap gap-1">
            {SPLIT.map((r) => {
              const ok = normForm23(r) !== null;
              return (
                <button key={r} type="button" aria-pressed={r === q} onClick={() => setQ(r)} className="rounded px-2 py-1.5 font-mono text-xs" style={{ background: ok ? INK.z : INK.fails, color: INK.background, outline: r === q ? `2px solid ${INK.picked}` : undefined, outlineOffset: 1 }}>
                  {r}
                </button>
              );
            })}
          </div>
          <p className="mt-2 font-serif text-base">
            u² + uv + 6v² = {q}: {pair ? <Ink c={INK.z}>u = {pair.u}, v = {pair.v}</Ink> : <Ink c={INK.fails}>no whole numbers u, v</Ink>}
          </p>
        </div>
      </Board>
      <DemoControls>
        <LabeledSlider label="Prime p" value={i} min={0} max={PRIMES.length - 1} displayValue={p} onValueChange={setI} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={num(h[i])} label={`first factor of the class number for ${p}`} alarming={h[i] > 1} />
          <DemoStat value={h[i] === 1 ? 'yes' : 'no'} label="unique factorisation" tone={h[i] === 1 ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={h[i] === 1 ? 'emerald' : 'rose'}>
          {h[i] === 1
            ? `For p = ${p} every cyclotomic integer factors in one way, and an argument like Lamé’s can be made to work.`
            : p === 23
              ? `23 is the first failure. ${q} ought to be a product of 22 conjugate numbers. If it were the norm of one of them, u² + uv + 6v² = ${q} would have a solution. ${pair ? 'It has one here, so this test finds no obstacle.' : 'It has none, so the pieces of ' + q + ' are missing from the number system.'}`
              : `For p = ${p} factorisation fails${divides ? `, and worse, ${p} divides the class number. This is an irregular prime, where Kummer’s repair fails too` : `. But ${p} does not divide the class number, and that turned out to be all Kummer needed`}.`}
        </DemoCallout>
        <DemoNote>Computed from Kummer’s formula. The full class number is this factor times a second one, which is 1 for p ≤ 19, and unique factorisation holds exactly when the product is 1. The first factor exceeds 1 for every prime from 23 on.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

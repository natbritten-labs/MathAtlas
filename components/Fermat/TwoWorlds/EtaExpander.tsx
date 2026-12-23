'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FORM_BANK } from '@/lib/fermat/forms';
import { etaPartialProducts } from '@/lib/langlands/qseries';
import { CURVES, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { isPrime } from '@/lib/langlands/arith';
import { Board, Ink, Key, PixelSvg, linear, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const TERMS = 31;
const FORMS = FORM_BANK.filter((f) => [11, 14, 15].includes(f.level));

/** Multiply out q∏(1 − qᵐ)… one factor at a time and watch the point counts appear in the coefficients. */
export function EtaExpander() {
  const [level, setLevel] = useState(11);
  const [m, setM] = useState(3);
  const form = FORMS.find((f) => f.level === level)!;
  const curve = CURVES.find((c) => c.conductor === level && c.eta)!;
  const frames = useMemo(() => etaPartialProducts(form.eta, TERMS, TERMS), [form]);
  const now = frames[m];
  // Factor m + 1 first touches q^(m + 2).
  const settled = Math.min(TERMS, m + 1);
  const primes = [...Array(TERMS + 1).keys()].filter((k) => isPrime(k));
  const agree = primes.filter((p) => now[p] === traceOfFrobenius(curve.curve, p)).length;
  const settledPrimes = primes.filter((p) => p <= settled).length;
  const fmt = (v: number) => String(v).replace('-', '−');

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-base">
          q · {form.eta.map(([d, r]) => (
            <span key={d}>∏(1 − q{d === 1 ? 'ᵐ' : <sup>{d}m</sup>}){r > 1 ? superscript(r) : ''} </span>
          ))}
        </p>
        <PixelSvg height={230} label={`Coefficients of q to the 1 through q to the ${TERMS} after ${m} steps of the product.`}>
          {(w, h) => {
            const top = Math.max(4, ...Array.from(now, Math.abs));
            const y = linear(-top, top, h - 26, 14);
            const step = (w - 8) / TERMS;
            return (
              <>
                <rect x={4} y={6} width={step * settled} height={h - 28} fill={INK.z} opacity={0.07} />
                <line x1={4} x2={w - 4} y1={y(0)} y2={y(0)} stroke={INK.axis} />
                {[...Array(TERMS)].map((_, j) => {
                  const k = j + 1;
                  const v = now[k];
                  const x = 4 + j * step;
                  const prime = isPrime(k);
                  return (
                    <g key={k} opacity={k <= settled ? 1 : 0.4}>
                      <rect x={x + step * 0.14} width={step * 0.72} y={Math.min(y(0), y(v))} height={Math.max(v === 0 ? 0 : 1, Math.abs(y(v) - y(0)))} fill={prime ? INK.data : INK.x} />
                      {(w > 560 || prime) && v !== 0 && step > 8 && (
                        <text x={x + step / 2} y={v > 0 ? y(v) - 3 : y(v) + 11} textAnchor="middle" fontSize={w > 560 ? 11 : 10} fill={prime ? INK.data : INK.dim}>{fmt(v)}</text>
                      )}
                      {(k === 1 || k % 5 === 0) && <text x={x + step / 2} y={h - 8} textAnchor="middle" fontSize={11} fill={INK.dim}>{k}</text>}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'coefficient of qᵖ, p prime'], [INK.x, 'other coefficients'], [INK.z, 'shaded: final']]} />
        <div className="overflow-x-auto">
          <table className="font-mono text-xs">
            <tbody>
              {([
                ['p', (p: number) => String(p), INK.dim],
                ['product', (p: number) => fmt(now[p]), INK.data],
                ['curve', (p: number) => fmt(traceOfFrobenius(curve.curve, p)), INK.z],
              ] as const).map(([name, value, colour]) => (
                <tr key={name}>
                  <th className="pr-2 text-left font-normal" style={{ color: INK.dim }}>{name}</th>
                  {primes.map((p) => (
                    <td key={p} className="px-1.5 text-center" style={{ color: name === 'product' && now[p] !== traceOfFrobenius(curve.curve, p) ? INK.fails : colour }}>{value(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-center text-xs" style={{ color: INK.dim }}>curve: <Ink c={INK.z}>{curve.equation}</Ink>, points counted prime by prime</p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Level" options={FORMS.map((f) => ({ value: f.level, label: `level ${f.level}` }))} value={level} onValueChange={setLevel} />
        <LabeledSlider label="Factors multiplied, m up to" value={m} min={0} max={TERMS - 1} onValueChange={setM} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={m >= TERMS - 1} onClick={() => setM(m + 1)}>Multiply by the next factor</ActionButton>
          <ActionButton onClick={() => setM(TERMS - 1)}>Multiply them all</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`q${superscript(1)} to q${superscript(settled)}`} label="coefficients that are final" />
          <DemoStat value={`${agree} of ${primes.length}`} label="primes where product and curve agree" tone={agree === primes.length ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={agree === primes.length ? 'emerald' : 'amber'}>
          {agree === primes.length
            ? `Every prime up to ${TERMS} agrees. One side multiplied out a product and never saw the curve. The other counted points and never saw the product.`
            : settledPrimes === 0
              ? 'Nothing is settled at a prime yet. Multiply in more factors.'
              : `The first ${settledPrimes === 1 ? 'prime is' : `${settledPrimes} primes are`} settled, and there the product already gives the curve’s aₚ. The rest keep changing until enough factors are in.`}
        </DemoCallout>
        <DemoNote>With q = e<sup>2πiz</sup>, this product is a modular form: moving z by the maps of a certain symmetry group changes it in a simple, prescribed way. The level says which group.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

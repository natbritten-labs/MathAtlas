'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { lameProducts, toComplex } from '@/lib/fermat/cyclotomic';
import { num, shortBig } from '@/lib/fermat/text';
import { Board, Ink, Key, PixelSvg, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const PS = [5, 7, 11, 13] as const;

/** Multiply (x + y)(x + ζy)(x + ζ²y)… one factor at a time, in exact cyclotomic integers. */
export function LameFactors() {
  const [p, setP] = useState<(typeof PS)[number]>(5);
  const [x, setX] = useState(3);
  const [y, setY] = useState(2);
  const [count, setCount] = useState(2);
  const steps = useMemo(() => lameProducts(x, y, p), [x, y, p]);
  const k = Math.min(count, p);
  const now = steps[k - 1];
  const done = k === p;
  const [re, im] = toComplex(now, p);
  const biggest = now.reduce((m, c) => (c > m ? c : -c > m ? -c : m), BigInt(1));

  return (
    <DemoFrame>
      <Board>
        <div className="grid items-center gap-3 md:grid-cols-2">
          <PixelSvg height={(w) => Math.min(280, w * 0.82)} label={`The ${p} factors x + ζ to the k times y as points on a circle around x.`}>
            {(w, h) => {
              const s = Math.min((w - 40) / Math.max(x + y + 1, 2 * y + 1), (h - 30) / (2 * y + 0.6));
              const left = Math.min(0, x - y);
              const X = (v: number) => (w - (x + y - left) * s) / 2 + (v - left) * s;
              return (
                <>
                  <line x1={6} x2={w - 6} y1={h / 2} y2={h / 2} stroke={INK.axis} />
                  <circle cx={X(x)} cy={h / 2} r={y * s} fill="none" stroke={INK.faint} strokeDasharray="4 4" />
                  <circle cx={X(0)} cy={h / 2} r={3} fill={INK.text} />
                  <circle cx={X(x)} cy={h / 2} r={3.5} fill={INK.x} />
                  {[...Array(p)].map((_, j) => {
                    const t = (2 * Math.PI * j) / p;
                    return <circle key={j} cx={X(x + y * Math.cos(t))} cy={h / 2 - y * s * Math.sin(t)} r={6} fill={j < k ? INK.z : 'transparent'} stroke={j < k ? INK.z : INK.axis} strokeWidth={1.5} />;
                  })}
                </>
              );
            }}
          </PixelSvg>
          <div>
            <p className="mb-2 text-xs" style={{ color: INK.dim }}>Product of the first {k}, as a combination of 1, ζ, ζ², …</p>
            <ul className="space-y-1 font-mono text-xs">
              {now.map((c, j) => {
                const share = Number(((c < BigInt(0) ? -c : c) * BigInt(1000)) / biggest) / 10;
                return (
                  <li key={j} className="flex items-center gap-2">
                    <span className="w-7 text-right" style={{ color: INK.dim }}>{j === 0 ? '1' : j === 1 ? 'ζ' : `ζ${superscript(j)}`}</span>
                    <span className="h-2.5 rounded-sm" style={{ width: `${Math.max(c === BigInt(0) ? 0 : 1, share * 0.45)}%`, background: c < BigInt(0) ? INK.y : INK.z }} />
                    <span style={{ color: c === BigInt(0) ? INK.dim : INK.text }}>{shortBig(c)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <Key items={[[INK.z, 'factors multiplied so far; positive coefficients'], [INK.y, 'negative coefficients'], [INK.x, `x = ${x}`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Exponent p" options={PS.map((v) => ({ value: v, label: `p = ${v}` }))} value={p} onValueChange={(v) => { setP(v); setCount(2); }} />
        <LabeledSlider label="Factors multiplied" value={k} min={1} max={p} displayValue={`${k} of ${p}`} onValueChange={setCount} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="x" value={x} min={1} max={12} onValueChange={setX} />
          <LabeledSlider label="y" value={y} min={1} max={12} onValueChange={setY} />
        </div>
        <DemoCallout tone={done ? 'emerald' : 'amber'}>
          {done
            ? <>All {p} factors are in, every ζ has cancelled, and what is left is a whole number: <Ink c={INK.z}>{num(now[0])}</Ink> = {x}{superscript(p)} + {y}{superscript(p)}. Lamé now argued that if this is a p-th power, each factor must be one too. That needs unique factorisation.</>
            : k === 1
              ? `The first factor is x + y = ${x + y}, an ordinary whole number. The others are not. Multiply them in.`
              : `The product so far is not a whole number. As a complex number it is about ${re.toFixed(1)}${Math.abs(im) < 0.05 ? '' : ` ${im < 0 ? '−' : '+'} ${Math.abs(im).toFixed(1)}i`}. Keep multiplying.`}
        </DemoCallout>
        <DemoNote>ζ is the point 1/p of the way round the unit circle, so ζᵖ = 1. Coefficients are exact, with ζᵖ⁻¹ replaced by −(1 + ζ + … + ζᵖ⁻²) so that each number is written in one way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

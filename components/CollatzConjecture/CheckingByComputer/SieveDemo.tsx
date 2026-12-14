'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { sieveSurvivors } from '@/lib/collatz/verify';
import { SURVIVORS_OEIS } from '@/lib/collatz/data/log2of3';
import { Axes, FONT, PixelSvg, linear, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * The sieves that let a verifier skip most numbers. For the reader's k the page builds the 2ᵏ sieve
 * exactly (every residue class whose first k steps guarantee a drop is discarded), shows 1024
 * consecutive numbers coloured by what happens to them, and plots the share left to check for every
 * k up to the chosen one, against the published counts of OEIS A076227.
 */

const K_MAX = 22;
const GRID = 32;
const cache = new Map<number, Uint32Array>();
function survivors(k: number): Uint32Array {
  let s = cache.get(k);
  if (!s) {
    s = sieveSurvivors(k);
    cache.set(k, s);
  }
  return s;
}

export function SieveDemo() {
  const [k, setK] = useState(10);
  const [mod3, setMod3] = useState(true);
  const surv = useMemo(() => survivors(k), [k]);
  const keep = useMemo(() => new Set(surv), [surv]);
  const shares = useMemo(() => Array.from({ length: k }, (_, i) => survivors(i + 1).length / 2 ** (i + 1)), [k]);
  const share = surv.length / 2 ** k;
  const total = share * (mod3 ? 2 / 3 : 1);
  const base = 2 ** Math.max(k, 10) * 3; // a block of numbers well past 2ᵏ
  const cells = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < GRID * GRID; i++) {
      const n = base + i;
      // 0 = must be checked, 1 = skipped by the 2^k sieve, 2 = skipped by the mod 3 sieve
      out.push(!keep.has(n % 2 ** k) ? 1 : mod3 && n % 3 === 2 ? 2 : 0);
    }
    return out;
  }, [base, keep, k, mod3]);
  const checkedInGrid = cells.filter((c) => c === 0).length;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <PixelSvg height={(w) => Math.min(w, 300)} label={`1024 consecutive numbers from ${base}: ${checkedInGrid} must be iterated.`}>
            {(w, h) => {
              const size = Math.min(w, h - 18);
              const cell = size / GRID;
              const x0 = (w - size) / 2;
              return (
                <>
                  {cells.map((c, i) => (
                    <rect
                      key={i}
                      x={x0 + (i % GRID) * cell}
                      y={Math.floor(i / GRID) * cell}
                      width={Math.max(0.5, cell - 0.6)}
                      height={Math.max(0.5, cell - 0.6)}
                      fill={c === 0 ? INK.odd : c === 1 ? INK.even : INK.open}
                      fillOpacity={c === 0 ? 1 : 0.35}
                    />
                  ))}
                  <text x={x0} y={h - 4} fontSize={FONT.tick} fill={INK.dim}>
                    {base.toLocaleString('en-US')} onward, 32 per row
                  </text>
                </>
              );
            }}
          </PixelSvg>
          <PixelSvg height={(w) => Math.min(300, Math.max(200, w * 0.75))} label={`Share of numbers left to iterate for k = 1 to ${k}.`}>
            {(w, h) => {
              const box = { left: 42, right: w - 8, top: 10, bottom: h - 34 };
              const x = linear(1, Math.max(2, k), box.left, box.right);
              const y = linear(-3, 0, box.bottom, box.top);
              const ly = (v: number) => y(Math.max(-3, Math.log10(v)));
              const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)},${ly(v).toFixed(1)}`).join('');
              const published = shares.map((_, i) => SURVIVORS_OEIS[i + 1] / 2 ** (i + 1));
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[1, 5, 10, 15, 20].filter((t) => t <= Math.max(2, k))} yTicks={[0, -1, -2, -3]} formatY={(v) => (v === 0 ? '100%' : `${10 ** (2 + v)}%`)} xLabel="k" />
                  <path d={line(published)} stroke={INK.data} strokeWidth={1.5} strokeDasharray="4 3" fill="none" />
                  <path d={line(shares)} stroke={INK.orbit} strokeWidth={2} fill="none" />
                  {mod3 && <path d={line(shares.map((s) => (s * 2) / 3))} stroke={INK.odd} strokeWidth={2} fill="none" />}
                  <circle cx={x(k)} cy={ly(total)} r={4} fill={INK.highlight} />
                </>
              );
            }}
          </PixelSvg>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Sieve size" value={k} min={1} max={K_MAX} displayValue={`2^${k} = ${(2 ** k).toLocaleString('en-US')} classes`} onValueChange={(v) => setK(Math.round(v))} />
        <ToggleButton pressed={mod3} onPressedChange={setMod3}>
          {mod3 ? 'Mod 3 sieve on' : 'Mod 3 sieve off'}
        </ToggleButton>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={surv.length.toLocaleString('en-US')} label={`Classes mod 2${superscript(k)} kept`} />
          <DemoStat value={`${(100 * total).toPrecision(3)}%`} label="Share left to iterate" tone="emerald" />
          <DemoStat value={`${(1 / total).toPrecision(3)}×`} label="Fewer numbers to run" />
        </div>
        <DemoCallout>
          {`Of the ${(2 ** k).toLocaleString('en-US')} residue classes mod 2^${k}, ${surv.length.toLocaleString('en-US')} survive: in every other class, every number from 2^${k} on is guaranteed to fall below itself within ${k} steps, so it never needs running. ${
            mod3 ? `Skipping n ≡ 2 (mod 3), which is T(2t + 1) for a smaller start 2t + 1, leaves ${(100 * total).toPrecision(3)}% (orange in the grid: ${checkedInGrid} of 1024). ` : `In the grid, ${checkedInGrid} of 1024 numbers still need running (orange). `
          }${k >= 20 ? 'Barina’s 2025 check used a sieve of 2³⁴ classes on processors and 2²⁴ on graphics cards.' : 'Larger k discards more: slide it up.'}`}
        </DemoCallout>
        <DemoNote>
          Cyan: skipped by the 2ᵏ sieve; violet: skipped by the mod 3 sieve; orange: must be run. The blue curve is the share this sieve keeps, built by testing every class exactly for
          all its members past 2ᵏ; the amber dashed curve is the published count, OEIS A076227 (CC BY-SA 4.0), which tests only the leading coefficient (3<sup>f</sup> &lt; 2ʲ for some j ≤ k). They
          coincide, so the blue curve hides the amber one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

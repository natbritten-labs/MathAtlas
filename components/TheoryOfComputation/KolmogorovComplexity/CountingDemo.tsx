'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, niceTicks } from '@/components/CollatzConjecture/shared/chart';
import { descriptionSize, shortestDescription, showProgram } from '@/lib/computation/describe';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Incompressibility by counting: find the shortest toy description of every one of the 2ⁿ strings
 * of length n (in chunks), and compare how many are compressible with the counting bound: fewer
 * than 2ᵐ programs are shorter than m bits, so fewer than 2ⁿ⁻ᶜ strings can be described in fewer
 * than n − c bits.
 */

interface Tally {
  n: number;
  next: number;
  /** count[k]: strings whose shortest description has k bits. */
  count: Map<number, number>;
  /** The most compressible string found. */
  best: { s: string; k: number } | null;
}

const fresh = (n: number): Tally => ({ n, next: 0, count: new Map(), best: null });

export function CountingDemo({ initial = 14 }: { initial?: number }) {
  const [n, setN] = useState(initial);
  const tally = useRef<Tally>(fresh(initial));
  const [snap, setSnap] = useState<Tally>(tally.current);
  const box = useRef<HTMLDivElement>(null);
  const total = 2 ** n;
  const running = snap.next < total;

  useChunkLoop(box, running, () => {
    const t = tally.current;
    const end = Math.min(2 ** t.n, t.next + 400);
    for (let v = t.next; v < end; v++) {
      const s = v.toString(2).padStart(t.n, '0');
      const k = descriptionSize(s);
      t.count.set(k, (t.count.get(k) ?? 0) + 1);
      if (!t.best || k < t.best.k) t.best = { s, k };
    }
    t.next = end;
    setSnap({ ...t, count: new Map(t.count) });
    return end < 2 ** t.n;
  });

  const choose = (v: number) => {
    const m = Math.round(v);
    setN(m);
    tally.current = fresh(m);
    setSnap(tally.current);
  };

  const entries = [...snap.count].sort((a, b) => a[0] - b[0]);
  const done = snap.next;
  const shorter = (m: number) => entries.filter(([k]) => k < m).reduce((s, [, c]) => s + c, 0);
  /** Writing a string of length len out as a literal costs this many bits in the toy language. */
  const literal = (len: number) => 2 + 2 * Math.floor(Math.log2(len)) + 1 + len;
  const L = literal(n);
  const compressible = shorter(L);
  const incompressible = done - compressible;
  const columns = [L, n + 4, n, n - 4];
  const minK = entries.length ? entries[0][0] : 0;
  const maxK = entries.length ? entries[entries.length - 1][0] : literal(n);

  const callout = running
    ? `Describing all ${total.toLocaleString('en-US')} strings of length ${n}: ${done.toLocaleString('en-US')} done.`
    : `All ${total.toLocaleString('en-US')} strings of length ${n} described. Writing one out costs ${L} bits (${n} bits plus a header giving the length), and ${incompressible.toLocaleString('en-US')} of them (${((100 * incompressible) / total).toFixed(1)}%) have no shorter description. Only ${shorter(n).toLocaleString('en-US')} can be described in fewer than ${n} bits, far below the counting bound of ${(2 ** n).toLocaleString('en-US')}. The most compressible is ${snap.best?.s}, as ${snap.best ? showProgram(shortestDescription(snap.best.s)) : ''}, in ${snap.best?.k} bits.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={240} label={`Histogram, on a logarithmic scale, of the shortest description sizes of all strings of length ${n}.`}>
          {(w, h) => {
            const m = { left: 52, right: 12, top: 16, bottom: 36 };
            const box2 = { left: m.left, right: w - m.right, top: m.top, bottom: h - m.bottom };
            const lo = Math.min(minK, n) - 1;
            const hi = Math.max(maxK, n) + 1;
            const maxC = Math.max(1, ...entries.map(([, c]) => c));
            // Logarithmic: the few compressible strings would vanish next to the rest on a linear scale.
            const top = Math.max(1, Math.ceil(Math.log10(1 + maxC)));
            const yTicks = Array.from({ length: top + 1 }, (_, i) => 10 ** i - 1);
            const bw = (box2.right - box2.left) / (hi - lo + 1);
            const x = (k: number) => box2.left + (k - lo + 0.5) * bw;
            const y = (c: number) => box2.bottom - (Math.log10(1 + c) / top) * (box2.bottom - box2.top);
            const xTicks = niceTicks(lo, hi, 6).filter((t) => t >= lo && t <= hi && Number.isInteger(t));
            return (
              <>
                <Axes box={box2} x={x} y={y} xTicks={xTicks} yTicks={yTicks} xLabel="bits in the shortest description" formatY={(v) => (v === 0 ? '0' : (v + 1).toLocaleString('en-US'))} />
                {entries.map(([k, c]) => (
                  <rect key={k} x={x(k) - bw / 2 + 1} y={y(c)} width={Math.max(1, bw - 2)} height={box2.bottom - y(c)} fill={k < L ? INK.accept : INK.open} />
                ))}
                <line x1={x(L) - bw / 2} x2={x(L) - bw / 2} y1={box2.top} y2={box2.bottom} stroke={INK.current} strokeDasharray="4 3" />
                <text x={x(L) - bw / 2 - 4} y={box2.top + FONT.tick} textAnchor="end" fontSize={FONT.tick} fill={INK.current}>
                  written out
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="overflow-x-auto">
          <table className="text-xs tabular-nums" aria-label="Counting bound">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-2 text-left font-normal">described in fewer than</th>
                {columns.map((m) => (
                  <th key={m} className="px-2 font-normal">
                    {m} bits
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-2" style={{ color: INK.text }}>
                  strings found
                </td>
                {columns.map((m) => (
                  <td key={m} className="px-2 text-center" style={{ color: INK.accept }}>
                    {shorter(m).toLocaleString('en-US')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-2" style={{ color: INK.text }}>
                  counting bound 2ᵐ
                </td>
                {columns.map((m) => (
                  <td key={m} className="px-2 text-center" style={{ color: INK.data }}>
                    {(2 ** m).toLocaleString('en-US')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Length n" value={n} min={4} max={18} onValueChange={choose} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total.toLocaleString('en-US')} label="Strings of length n" />
          <DemoStat value={done ? `${((100 * compressible) / done).toFixed(1)}%` : '—'} label="Shorter than written out" tone="emerald" />
          <DemoStat value={done ? `${((100 * incompressible) / done).toFixed(1)}%` : '—'} label="Incompressible" tone="orange" />
        </div>
        <DemoCallout tone={running ? 'teal' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>
          Green bars are strings with a description shorter than writing them out, orange the rest. The counting bound holds for every description method: there are fewer than
          2ᵐ programs shorter than m bits, and each describes at most one string. This toy language stays far below it; a universal language comes closer, but no language
          can beat it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { OmegaSearch, binaryDigits, decodeDb, showDb, type OmegaProgress } from '@/lib/computation/blc';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';

/**
 * Chaitin's Ω for a toy prefix-free machine, binary lambda calculus, approached from below:
 * enumerate closed terms by length, reduce each within a budget, and add 2^−length for those that
 * reach a normal form. The chart shows, for each length, how many terms halt, provably loop or
 * stay undecided.
 */

const fmt = (v: number) => v.toLocaleString('en-US');

export function OmegaDemo({ chunk = 3000 }: { chunk?: number }) {
  const [maxLength, setMaxLength] = useState(24);
  const search = useRef<OmegaSearch | null>(null);
  const [p, setP] = useState<OmegaProgress | null>(null);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useChunkLoop(box, running, () => {
    if (!search.current) search.current = new OmegaSearch(maxLength, 200);
    const q = search.current.advance(chunk);
    setP(q);
    if (q.done) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const reset = (len = maxLength) => {
    search.current = null;
    setP(null);
    setRunning(false);
    setMaxLength(len);
  };

  const rows = p ? [...p.byLength].sort((a, b) => a[0] - b[0]) : [];
  const digits = p ? binaryDigits(p.lower, 20) : '0'.repeat(20);
  const slow = p?.slowest ? decodeDb(p.slowest.code) : null;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' = 'teal';
  if (!p) callout = `Press Run to enumerate every closed lambda term up to ${maxLength} bits and reduce each one, adding 2 to the minus its length to Ω for each that halts.`;
  else if (!p.done) callout = `Programs of ${p.length} bits: ${fmt(p.terms)} terms so far, Ω ≥ ${p.lower.toFixed(6)}.`;
  else {
    tone = p.undecided ? 'orange' : 'emerald';
    callout = `All ${fmt(p.terms)} closed terms up to ${maxLength} bits judged: ${fmt(p.halting)} halt, ${fmt(p.looping)} provably loop, ${fmt(p.undecided)} undecided within 200 steps. So Ω ≥ ${p.lower.toFixed(7)}, in binary 0.${digits}… Longer programs can only add to it, but no program can say by how much: knowing Ω to n bits would decide the halting of every program up to n bits long.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="break-all font-mono text-sm">
          <span style={{ color: INK.dim }}>Ω ≥ 0.</span>
          <span style={{ color: INK.accept }}>{digits}</span>
          <span style={{ color: INK.dim }}>… (binary)</span>
        </p>
        <PixelSvg height={220} label="Number of closed terms of each length that halt, loop or are undecided, on a logarithmic scale.">
          {(w, h) => {
            const box2 = { left: 48, right: w - 10, top: 12, bottom: h - 36 };
            const lo = 4;
            const hi = Math.max(maxLength, 8);
            const bw = (box2.right - box2.left) / (hi - lo + 1);
            const x = (n: number) => box2.left + (n - lo + 0.5) * bw;
            const maxLog = 6;
            const y = (v: number) => box2.bottom - (Math.log10(1 + v) / maxLog) * (box2.bottom - box2.top);
            return (
              <>
                <Axes box={box2} x={x} y={y} xTicks={[4, 8, 12, 16, 20, 24, 28, 32].filter((t) => t <= hi)} yTicks={[0, 9, 99, 999, 9999, 99999]} formatY={(v) => (v === 0 ? '0' : `${v + 1}`)} xLabel="program length (bits)" />
                {rows.map(([n, [halt, loop, und]]) => {
                  const total = halt + loop + und;
                  const top = y(total);
                  const H = box2.bottom - top;
                  const seg = (v: number) => (total ? (v / total) * H : 0);
                  return (
                    <g key={n}>
                      <rect x={x(n) - bw / 2 + 1} y={top} width={Math.max(1, bw - 2)} height={seg(halt)} fill={INK.accept} />
                      <rect x={x(n) - bw / 2 + 1} y={top + seg(halt)} width={Math.max(1, bw - 2)} height={seg(loop)} fill={INK.reject} />
                      <rect x={x(n) - bw / 2 + 1} y={top + seg(halt) + seg(loop)} width={Math.max(1, bw - 2)} height={seg(und)} fill={INK.open} />
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
        {slow && (
          <p className="break-all text-xs" style={{ color: INK.dim }}>
            Slowest to halt so far ({p!.slowest!.steps} steps): <span className="font-mono" style={{ color: INK.machine }}>{showDb(slow)}</span>
          </p>
        )}
      </div>
      <DemoControls>
        <LabeledSlider label="Longest program (bits)" value={maxLength} min={12} max={30} onValueChange={(v) => reset(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={p?.done}>
            {running ? 'Pause' : p ? 'Continue' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(p?.terms ?? 0)} label="Terms judged" />
          <DemoStat value={fmt(p?.halting ?? 0)} label="Halt (green)" tone="emerald" />
          <DemoStat value={fmt(p?.looping ?? 0)} label="Loop (rose)" tone="rose" />
          <DemoStat value={fmt(p?.undecided ?? 0)} label="Undecided (orange)" tone="orange" />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Terms in binary lambda calculus (John Tromp): λ is 00, application 01, the variable bound by the i-th enclosing λ is i ones then a zero. No code is the start of another, so
          the weights 2⁻ᴸ, where L is the length of a code, add up to at most 1. Reduction is normal order, up to 200 steps; a term that returns exactly to an earlier form provably loops.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

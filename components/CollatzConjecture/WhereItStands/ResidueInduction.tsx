'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { groupDigits, parseInteger } from '@/lib/collatz/input';
import { classReport, settledCounts, unsettledResidues } from '@/lib/collatz/strategies';
import { NumberField } from '../shared/NumberField';
import { Axes, FONT, PixelSvg, linear, pathThrough, superscript } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * A plausible proof strategy, run until it breaks: strong induction over residue classes mod 2ᵏ.
 * A class is settled if, within its first k shortcut steps, 3ᵒ < 2ʲ at some step j (so every large
 * member drops below itself). The share of unsettled classes falls as k grows but never reaches 0:
 * the class of 2ᵏ − 1 always survives. Counting uses dynamic programming (k up to 60); the list of
 * surviving residues is enumerated for k ≤ 16.
 */

const K_MAX = 60;
const LIST_MAX = 16;
const COUNTS = settledCounts(K_MAX);

export function ResidueInduction() {
  const [k, setK] = useState(8);
  const [text, setText] = useState('27');
  const parsed = useMemo(() => parseInteger(text, { min: 0, maxDigits: 30 }), [text]);
  const row = COUNTS[k - 1];
  const share = row.share;
  const list = useMemo(() => (k <= LIST_MAX ? unsettledResidues(k, 40) : null), [k]);
  const kk = Math.min(k, 26);
  const report = useMemo(() => (parsed.ok ? classReport(Number(parsed.value % BigInt(2 ** kk)), kk) : null), [parsed, kk]);
  const all = groupDigits(BigInt(2) ** BigInt(k) - BigInt(1));

  let callout: string;
  if (!parsed.ok || !report) callout = 'Type a whole number to see which class it falls in.';
  else if (report.settledAt !== null)
    callout = `${parsed.value} ≡ ${groupDigits(report.residue)} (mod 2${superscript(kk)}). The class’s parities begin ${report.parities}: after ${report.settledAt} steps, ${report.odd} of them odd, Tʲ(n) = (3${superscript(report.odd)}n + ${groupDigits(report.c)})/2${superscript(report.settledAt)}, and since 3${superscript(report.odd)} < 2${superscript(report.settledAt)} every n in the class above ${report.bound < 1 ? '0' : groupDigits(Math.floor(report.bound))} drops below itself. Induction covers the whole class. Yet ${groupDigits(row.unsettled)} classes mod 2${superscript(k)} (${(100 * share).toPrecision(2)}%) are not settled${k >= 2 ? `, among them 2${superscript(k)} − 1 = ${all}` : ''}.`;
  else
    callout = `${parsed.value} ≡ ${groupDigits(report.residue)} (mod 2${superscript(kk)}) is not settled: its first ${kk} parities ${report.parities} have too many odd steps, ${report.odd}, and 3${superscript(report.odd)} ≥ 2${superscript(kk)}. ${k > kk ? `This check inspects a number’s class mod 2${superscript(kk)} at most. ` : ''}Raising k splits a class in two, and one half may settle, but the class of 2ᵏ − 1 never does, because 2ᵏ − 1 rises at each of its first k steps. However large k is, induction mod 2ᵏ leaves some classes open: ${(100 * share).toPrecision(2)}% of them at k = ${k}.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(250, Math.max(190, w * 0.4))} label={`Share of residue classes mod 2 to the k not settled within k steps, for k from 1 to ${K_MAX}, with k = ${k} marked.`}>
          {(w, h) => {
            const b = { left: 48, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(1, K_MAX, b.left, b.right);
            const y = linear(-3, 0, b.bottom, b.top);
            const pts = COUNTS.map((c) => [x(c.k), y(Math.log10(c.share))] as [number, number]);
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[1, 10, 20, 30, 40, 50, 60]} yTicks={[-3, -2, -1, 0]} formatY={(v) => ['0.1%', '1%', '10%', '100%'][v + 3]} xLabel="k" />
                <path d={pathThrough(pts)} stroke={INK.orbit} strokeWidth={2} fill="none" />
                <line x1={x(k)} x2={x(k)} y1={b.top} y2={b.bottom} stroke={INK.highlight} strokeDasharray="4 3" />
                <circle cx={x(k)} cy={y(Math.log10(share))} r={4.5} fill={INK.highlight} />
                <text x={Math.min(b.right - 4, x(k) + 6)} y={y(Math.log10(share)) - 8} textAnchor={x(k) > b.right - 80 ? 'end' : 'start'} fontSize={FONT.tick} fill={INK.highlight}>
                  {(100 * share).toPrecision(2)}%
                </text>
                <text x={b.left + 4} y={b.top + 12} fontSize={FONT.label} fill={INK.text} stroke={INK.background} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                  unsettled share
                </text>
              </>
            );
          }}
        </PixelSvg>
        {list && (
          <div className="text-xs leading-relaxed [overflow-wrap:anywhere]">
            <span style={{ color: INK.dim }}>Unsettled residues mod 2{superscript(k)}: </span>
            {list.residues.map((r, i) => (
              <span key={r} style={{ color: r === 2 ** k - 1 ? INK.fails : INK.text }}>
                {r}
                {i < list.residues.length - 1 ? ', ' : ''}
              </span>
            ))}
            {list.count > list.residues.length && <span style={{ color: INK.dim }}>, … ({groupDigits(list.count)} in all)</span>}
          </div>
        )}
      </div>
      <DemoControls>
        <LabeledSlider label="k (classes mod 2ᵏ, k shortcut steps)" value={k} min={1} max={K_MAX} onValueChange={(v) => setK(Math.round(v))} />
        <NumberField label="Inspect the class of n" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={k <= 24 ? groupDigits(row.total) : `2${superscript(k)}`} label="Classes" />
          <DemoStat value={groupDigits(row.unsettled)} label="Not settled" tone="violet" />
          <DemoStat value={`${(100 * share).toPrecision(3)}%`} label="Share not settled" />
        </div>
        <DemoCallout tone={report?.settledAt === null ? 'rose' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          T(n) = n/2 or (3n + 1)/2. The first k parities of n depend only on n mod 2ᵏ, so whole classes can be followed symbolically. Counts for large k come from a
          recursion over the number of odd steps; the list is enumerated directly. Rose marks 2ᵏ − 1. Inspecting uses k up to 26.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

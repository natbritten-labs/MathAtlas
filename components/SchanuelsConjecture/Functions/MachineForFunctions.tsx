'use client';

import React, { useMemo } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { expSeries, functionReport, polyLabel, ratNumber, readPolynomial, sidesOf, type Poly } from '@/lib/schanuel/functions';
import type { Rat } from '@/lib/schanuel/rational';
import { Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, Stat, useList, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const SETS = [
  { label: 'x, x^2, x + x^2', list: ['x', 'x^2', 'x+x^2'] },
  { label: 'x, 2x, 3x', list: ['x', '2*x', '3*x'] },
  { label: 'x, x^2, x^3', list: ['x', 'x^2', 'x^3'] },
  { label: 'x/2, x/3, x^2', list: ['x/2', 'x/3', 'x^2'] },
];
const TERMS = 24;
const shade = (r: Rat): string => {
  const v = ratNumber(r);
  if (!r.n) return 'transparent';
  // Coefficients shrink very fast, so color by the logarithm.
  const t = Math.max(0.18, Math.min(1, 1 + Math.log10(Math.abs(v)) / 14));
  return v > 0 ? `rgba(251,191,36,${t})` : `rgba(244,114,182,${t})`;
};
function Strip({ series, label }: { series: readonly Rat[]; label: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[4.6rem_1fr] items-center gap-2">
      <span className="text-right text-sm [overflow-wrap:anywhere]" style={{ color: INK.text }}>{label}</span>
      <span className="flex gap-px overflow-hidden rounded border" style={{ borderColor: INK.faint }} aria-hidden>
        {series.map((c, k) => <span key={k} className="h-6 flex-1" style={{ background: shade(c) }} />)}
      </span>
    </div>
  );
}

/** The same count for functions, where it is a theorem and the answer is exact. */
export function MachineForFunctions() {
  const [list, edit, setAll] = useList(SETS[0].list);
  const read = useMemo(() => list.map((s): { p: Poly | null; error: string | null } => {
    try {
      return { p: readPolynomial(s), error: null };
    } catch (e) {
      return { p: null, error: e instanceof Error ? e.message : 'Not understood' };
    }
  }), [list]);
  const fs = read.every((r) => r.p) ? read.map((r) => r.p!) : null;
  const report = useMemo(() => (fs ? functionReport(fs) : null), [list]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = fs && report?.relations[0] ? report.relations[0] : null;
  const sides = fs && link ? sidesOf(fs, link, TERMS) : null;
  const abs = (n: bigint) => (n < BigInt(0) ? -n : n);
  const product = (sign: 1 | -1) => {
    const parts = link!.map((m, i) => ({ m, i })).filter(({ m }) => Number(m) * sign > 0).map(({ m, i }) => <React.Fragment key={i}>(e<sup>f<sub>{i + 1}</sub></sup>){abs(m) === BigInt(1) ? null : <sup>{String(abs(m))}</sup>}</React.Fragment>);
    return parts.length ? parts : '1';
  };
  return (
    <DemoFrame>
      <Board>
        <div className="space-y-1.5">
          {fs ? fs.map((f, i) => <Strip key={i} series={expSeries(f, TERMS)} label={withMath(polyLabel(f).length === 1 ? `e^${polyLabel(f)}` : `e^(${polyLabel(f)})`)} />) : <p className="py-6 text-center text-sm" style={{ color: INK.dim }}>Waiting for three polynomials.</p>}
          {sides && (
            <div className="space-y-1.5 border-t pt-2" style={{ borderColor: INK.faint }}>
              <Strip series={sides.left} label={product(1)} />
              <Strip series={sides.right} label={product(-1)} />
            </div>
          )}
        </div>
        <Key items={[[INK.free, 'positive coefficient'], [INK.other, 'negative coefficient']]} />
        {report && (
          <div className="mt-3 flex items-center gap-1" role="img" aria-label={`${report.free} of the functions are free`}>
            {Array.from({ length: 7 }, (_, k) => <span key={k} className="h-5 flex-1 rounded-sm" style={{ background: k < report.free ? INK.input : INK.faint }} />)}
          </div>
        )}
      </Board>
      <DemoControls>
        <Chips label="Lists to try" options={SETS.map((s, i) => ({ value: i, label: s.label }))} value={SETS.findIndex((s) => s.list.join() === list.join())} onPick={(i) => setAll(SETS[i].list)} />
        <div className="grid gap-3 sm:grid-cols-3">
          {list.map((v, i) => <TextField key={i} label={`f${'₁₂₃'[i]}`.replace('₁', '1').replace('₂', '2').replace('₃', '3')} value={v} maxLength={40} onChange={(t) => edit(i, t)} error={read[i].error?.replace(/\.$/, '')} />)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={report ? `${report.rank}` : '…'} label="independent over the fractions" />
          <Stat value={report ? `${report.free}` : '…'} label="free, among x and all the f and their exponentials" />
        </div>
        <DemoCallout>
          {!report ? (
            <>One of the polynomials cannot be used yet.</>
          ) : link ? (
            <><Verdict good={null}>{report.relations.length === 1 ? 'One basic link' : `${report.relations.length} basic links`} between the exponentials.</Verdict> The last two strips are the two sides of {report.relations.length === 1 ? 'it' : 'the first one'}. Every coefficient agrees, because the two exponents are equal.</>
          ) : (
            <><Verdict good>No link at all.</Verdict> The three polynomials are independent, so x and the three exponentials are {report.free} functions with no polynomial equation between them.</>
          )}
        </DemoCallout>
        <DemoNote>The count is always {report ? plural(report.rank, 'independent function') : 'the number of independent functions'} plus one for x itself. Ax proved that it can never be less. For numbers there is no such extra one. The strips show the first {TERMS} coefficients of each power series.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

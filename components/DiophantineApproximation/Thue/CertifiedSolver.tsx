'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  CBRT2_MEASURES,
  cbrt2YBoundLog10,
  certifiedProgress,
  MAX_CERTIFIED_M,
  startCertifiedSearch,
  stepCertifiedSearch,
  type CertifiedSearch,
} from '@/lib/diophantine/thue';
import { useChunkedLoop } from '../shared/canvas';
import { sciFromLog10, sup } from '../Ineffective/format';

/**
 * Solve x³ − 2y³ = m completely. An explicit irrationality measure of ∛2 bounds |y| for every
 * solution; the browser then checks every y up to that bound, in chunks so the page stays live.
 */

const CHUNK = 20_000;

export function CertifiedSolver() {
  const [m, setM] = useState(6);
  const [mi, setMi] = useState(CBRT2_MEASURES.length - 1);
  const measure = CBRT2_MEASURES[mi];
  const search = useRef<CertifiedSearch>(startCertifiedSearch(m, measure));
  const [, setTick] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    search.current = startCertifiedSearch(m, measure);
    setRunning(search.current.searchable);
    setTick((t) => t + 1);
  }, [m, measure]);

  useChunkedLoop(
    (budget) => {
      const start = performance.now();
      let more = true;
      while (more && performance.now() - start < budget) more = stepCertifiedSearch(search.current, CHUNK);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 12, onDone: () => setRunning(false) }
  );

  const s = search.current;
  const done = s.phase === 'done' && s.searchable;
  const progress = certifiedProgress(s);

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">measure of ∛2</th>
                <th className="py-1 pr-3 font-normal">|∛2 − p/q| &gt;</th>
                <th className="py-1 font-normal">so every solution has |y| below</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {CBRT2_MEASURES.map((ms, i) => {
                const b = cbrt2YBoundLog10(s.m, ms.c, ms.kappa);
                return (
                  <tr key={ms.who} className={i === mi ? 'text-module' : 'text-foreground/80'}>
                    <td className="py-1 pr-3 font-sans">
                      {ms.who} {ms.year}
                    </td>
                    <td className="py-1 pr-3">
                      {fmtC(ms.c)}·q{sup(-ms.kappa)}
                    </td>
                    <td className="py-1">{Number.isFinite(b) ? sciFromLog10(b) : 'no bound'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>checking every y from 0 to {s.searchable ? s.yBound.toLocaleString('en-US') : '…'}, for m and for −m</span>
            <span className="font-mono">{Math.round(progress * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded bg-muted">
            <div className="h-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.searchable ? sciFromLog10(s.log10Bound) : 'too large'} label="bound on |y| from this measure" tone={s.searchable ? 'emerald' : 'rose'} />
          <DemoStat value={s.solutions.length} label={done ? 'solutions: the complete list' : 'solutions found so far'} />
          <DemoStat
            value={s.solutions.length ? s.solutions.map(([x, y]) => `(${x}, ${y})`).join(' ') : '–'}
            label="(x, y)"
            className="col-span-2"
          />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="m in x³ − 2y³ = m" min={-MAX_CERTIFIED_M} max={MAX_CERTIFIED_M} step={1} value={m} onValueChange={(v) => setM(v === 0 ? 1 : v)} />
        <OptionGroup
          aria-label="irrationality measure"
          value={mi}
          onValueChange={setMi}
          options={CBRT2_MEASURES.map((ms, i) => ({ value: i, label: `${ms.who} ${ms.year}` }))}
        />
        <SolverCallout s={s} who={measure.who} done={done} />
        <DemoNote>
          From x³ − 2y³ = (x − ∛2·y)(x² + ∛2·xy + ∛4·y²) and the second factor being at least ¾·∛4·y², every solution has |∛2 − x/y| ≤ 4|m|/(3·∛4·|y|³). A
          measure c·|y|^(−κ) with κ &lt; 3 then forces |y|^(3−κ) &lt; 4|m|/(3·∛4·c). Each y is tested with a double-precision cube root and confirmed exactly in
          BigInt; solutions with y &lt; 0 are the negatives of solutions for −m.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** 0.25 → "0.25", 2.2e-8 → "2.2·10⁻⁸". */
function fmtC(c: number): string {
  if (c >= 0.001) return String(c);
  const e = Math.floor(Math.log10(c));
  const mant = Number((c / 10 ** e).toPrecision(3));
  return `${mant === 1 ? '' : `${mant}·`}10${sup(e)}`;
}

function SolverCallout({ s, who, done }: { s: CertifiedSearch; who: string; done: boolean }) {
  if (!Number.isFinite(s.log10Bound)) {
    return (
      <DemoCallout tone="rose">
        Liouville’s exponent is 3, the degree of ∛2, so it gives no bound at all: the inequality |y|^(3−κ) &lt; … says nothing when 3 − κ = 0. Exponent 3 is
        exactly what a solution of x³ − 2y³ = m achieves. Any improvement on it, however small, bounds the solutions.
      </DemoCallout>
    );
  }
  if (!s.searchable) {
    return (
      <DemoCallout tone="amber">
        {who}’s measure bounds |y| by about {sciFromLog10(s.log10Bound)}. That is an effective answer: the solutions are finite and explicitly bounded. But no
        computer will ever check that many values of y. Choose Bennett or Voutier, whose exponents are far below 3.
      </DemoCallout>
    );
  }
  if (!done) return <DemoCallout>Checking every y up to {s.yBound.toLocaleString('en-US')}…</DemoCallout>;
  return (
    <DemoCallout tone="emerald">
      Done: x³ − 2y³ = {s.m} has exactly {s.solutions.length} integer solution{s.solutions.length === 1 ? '' : 's'}
      {s.solutions.length ? `, ${s.solutions.map(([x, y]) => `(${x}, ${y})`).join(', ')}` : ''}. {who}’s measure rules out every |y| above{' '}
      {s.yBound.toLocaleString('en-US')}, and every y below was checked. This is what Thue’s theorem could not give and an effective measure can: a proof that the
      list is complete.
    </DemoCallout>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { curve, invariants, negate, type Curve, type RPoint } from '@/lib/bsd/curve';
import { equationString, getEntry } from '@/lib/bsd/catalogue';
import { groupName, nagellLutzRun, reductionTable, type Candidate, type NagellLutzRun, type ReductionRow } from '@/lib/bsd/torsion-families';
import { torsionStructure } from '@/lib/bsd/torsion';
import { primesUpTo } from '@/lib/langlands/arith';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { formatPoint } from '../Generators/plot';
import { factorString, grouped } from './shared';
import { ReductionPanel } from './ReductionPanel';

/**
 * Nagell–Lutz, visibly: move the curve to Y² = X³ + AX + B, compute D = 4A³ + 27B², list the Y
 * with Y = 0 or Y² | D, and test each one: is there a whole-number X, and if so does the point
 * return to O within twelve additions? Beside it, the independent bound from reduction: the gcd
 * of #E(𝔽_p) over good odd primes, which the torsion order always divides.
 */

const CHOICES = ['11a1', '11a2', '14a1', '15a1', '37b1', '37a1', '65a1', '210e8', 'custom'] as const;
type Choice = (typeof CHOICES)[number];

const PRIMES = primesUpTo(100);
const LIMIT = 20;

type Analysis =
  | { ok: true; E: Curve; run: NagellLutzRun; rows: ReductionRow[] }
  | { ok: false; E: Curve; reason: string };

function analyse(E: Curve): Analysis {
  if (invariants(E).discriminant === BigInt(0))
    return {
      ok: false,
      E,
      reason:
        'Δ = 0: this cubic has a node or a cusp, so it is not an elliptic curve and its points do not form a group of this kind. Change a coefficient.',
    };
  try {
    const run = nagellLutzRun(E);
    const rows = reductionTable(E, PRIMES, run.torsion.length);
    return { ok: true, E, run, rows };
  } catch {
    return { ok: false, E, reason: 'The discriminant has a prime factor too large to factor here; try smaller coefficients.' };
  }
}

type Status = 'untested' | 'none' | 'infinite' | 'torsion';

function statusOf(c: Candidate): Status {
  if (c.outcomes.some((o) => o.kind === 'torsion')) return 'torsion';
  if (c.outcomes.some((o) => o.kind === 'infinite')) return 'infinite';
  return 'none';
}

export function NagellLutzSearch() {
  const [choice, setChoice] = useState<Choice>('11a1');
  const [coeffs, setCoeffs] = useState<[number, number, number, number, number]>([0, 0, 0, 0, 1]);
  const E = useMemo(() => (choice === 'custom' ? curve(...coeffs) : getEntry(choice).curve), [choice, coeffs]);
  const analysis = useMemo(() => analyse(E), [E]);
  const total = analysis.ok ? analysis.run.candidates.length : 0;
  const [tested, setTested] = useState(Number.MAX_SAFE_INTEGER);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const done = tested >= total;
  const t = Math.min(tested, total);

  // About four seconds for a whole run, and never slower than ten candidates a second.
  const rate = Math.max(10, total / 4);
  useAnimationLoop((dt) => {
    const c = clock + dt * rate;
    const whole = Math.floor(c);
    setClock(c - whole);
    if (whole > 0) {
      const next = Math.min(total, t + whole);
      setTested(next);
      if (next >= total) setRunning(false);
    }
  }, running);

  const restart = () => {
    setTested(0);
    setClock(0);
    setRunning(true);
  };
  const choose = (c: Choice) => {
    setChoice(c);
    restart();
  };
  const setCoeff = (i: number, raw: string) => {
    const v = Math.max(-LIMIT, Math.min(LIMIT, Math.round(Number(raw) || 0)));
    const next = [...coeffs] as [number, number, number, number, number];
    next[i] = v;
    setCoeffs(next);
    restart();
  };
  const toggle = () => {
    if (running) return setRunning(false);
    if (done) setTested(0);
    setRunning(true);
  };
  const step = () => {
    setRunning(false);
    setTested(Math.min(total, t + 1));
  };
  const reset = () => {
    setRunning(false);
    setTested(0);
  };

  const options = CHOICES.map((c) => ({ value: c, label: c === 'custom' ? 'Type coefficients' : c }));

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Curve" options={options} value={choice} onValueChange={choose} />
        {choice === 'custom' && (
          <div className="flex flex-wrap items-end gap-2">
            {(['a₁', 'a₂', 'a₃', 'a₄', 'a₆'] as const).map((name, i) => (
              <label key={name} className="flex flex-col text-xs text-muted-foreground">
                {name}
                <input
                  type="number"
                  min={-LIMIT}
                  max={LIMIT}
                  step={1}
                  value={coeffs[i]}
                  onChange={(e) => setCoeff(i, e.target.value)}
                  className="w-16 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
                  aria-label={`coefficient ${name}`}
                />
              </label>
            ))}
            <span className="pb-1 text-xs text-muted-foreground">whole numbers from −{LIMIT} to {LIMIT}</span>
          </div>
        )}
        <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset}>
          <span className="text-xs text-muted-foreground">Test the candidates:</span>
        </SimButtons>
      </DemoControls>
      <div className="space-y-4 p-4">
        <div className="text-sm">
          <div className="font-semibold text-foreground">{equationString(E)}</div>
          <div className="text-xs text-muted-foreground">
            {choice === 'custom' ? 'your curve' : `Cremona’s ${choice}, conductor ${getEntry(choice).conductor}`}
          </div>
        </div>
        {analysis.ok ? <Search analysis={analysis} tested={t} done={done} choice={choice} /> : <DemoCallout tone="rose">{analysis.reason}</DemoCallout>}
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.dim}>no whole-number X: no point</Key>
          <Key colour={INK.point}>a point, of infinite order</Key>
          <Key colour={INK.torsion}>a point of finite order</Key>
          <Key colour={INK.modp}>#E(𝔽<sub>p</sub>)</Key>
          <Key colour={INK.accent}>running gcd</Key>
        </Legend>
        <DemoNote>
          X = 36x + 3b₂ and Y = 108(2y + a₁x + a₃) turn the equation into Y² = X³ + AX + B with A = −27c₄ and B = −54c₆, and the
          points found are moved back. Each candidate Y (and −Y) is tested exactly with whole-number arithmetic; a point found is added to
          itself up to twelve times, enough by Mazur’s theorem. The bars use odd primes p &lt; 100 that do not divide the discriminant; the
          violet ticks cut each bar into blocks the size of the torsion order.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function Search({ analysis, tested, done, choice }: { analysis: Extract<Analysis, { ok: true }>; tested: number; done: boolean; choice: Choice }) {
  const { run, rows } = analysis;
  // O, then the points (and their negatives) from the candidates tested so far.
  const torsionSoFar: { point: RPoint; order: number }[] = [{ point: null, order: 1 }];
  for (const c of run.candidates.slice(0, tested))
    for (const o of c.outcomes) {
      if (o.kind !== 'torsion') continue;
      torsionSoFar.push({ point: o.point, order: o.order });
      if (c.Y !== BigInt(0)) torsionSoFar.push({ point: negate(analysis.E, o.point), order: o.order });
    }
  torsionSoFar.sort((a, b) => a.order - b.order);
  const order = run.torsion.length;
  const finalGcd = rows.length ? rows[rows.length - 1].gcd : 0;
  const shownRows = done ? rows.length : Math.ceil((tested / Math.max(1, run.candidates.length)) * rows.length);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="relative space-y-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs">
          <div className="font-sans text-[10px] text-muted-foreground">1. The short equation</div>
          <div className="whitespace-nowrap">
            Y² = X³ {run.A < BigInt(0) ? '−' : '+'} {grouped(run.A < BigInt(0) ? -run.A : run.A)}X {run.B < BigInt(0) ? '−' : '+'}{' '}
            {grouped(run.B < BigInt(0) ? -run.B : run.B)}
          </div>
          <div className="pt-1 font-sans text-[10px] text-muted-foreground">2. D = 4A³ + 27B², and its primes</div>
          <div className="break-all">D = {grouped(run.D)}</div>
          <div className="break-all">|D| = {factorString(run.factorisation)}</div>
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            3. Candidates: Y = 0 and every Y with Y² dividing D ({run.candidates.length} of them; {Math.min(tested, run.candidates.length)} tested)
          </div>
          <div className="relative flex max-h-[220px] flex-wrap gap-1 overflow-y-auto rounded-lg border p-2">
            {run.candidates.map((c, i) => (
              <CandidateChip key={i} c={c} status={i < tested ? statusOf(c) : 'untested'} current={i === tested - 1 && !done} />
            ))}
          </div>
        </div>
        <div className="relative max-h-[200px] overflow-auto rounded-lg border">
          <table className="w-full text-left font-mono text-xs tabular-nums">
            <caption className="px-2 pt-2 text-left font-sans text-xs text-muted-foreground">
              4. Torsion points found, on the original equation
            </caption>
            <tbody>
              {torsionSoFar.map((tp, i) => (
                <tr key={i} className="border-t border-border/50">
                  <td className="break-all px-2 py-1" style={{ color: INK.torsion }}>
                    {tp.point === null ? 'O (at infinity)' : formatPoint(tp.point)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-1 text-right">order {tp.order}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">The second route: count points modulo primes</div>
        <ReductionPanel rows={rows} torsionOrder={done ? order : null} shown={Math.max(1, shownRows)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={done ? order : '…'} label="torsion points by Nagell–Lutz" tone="violet" />
          <DemoStat value={done ? groupName(torsionStructure(run.torsion)) : '…'} label="the group" tone="violet" />
          <DemoStat value={finalGcd || '—'} label="gcd of #E(𝔽_p), p < 100" tone="teal" />
        </div>
        {done && <TwoRoutes order={order} gcd={finalGcd} choice={choice} />}
      </div>
    </div>
  );
}

function TwoRoutes({ order, gcd, choice }: { order: number; gcd: number; choice: Choice }) {
  if (gcd === 0) return <DemoCallout tone="amber">No good odd primes below 100, so no bound from reduction here.</DemoCallout>;
  if (gcd === order)
    return (
      <DemoCallout tone="violet">
        Two routes, one answer: Nagell–Lutz finds {order} torsion point{order === 1 ? '' : 's'}, and the gcd of the point counts is {gcd}. The
        count modulo p only gives an upper bound, so it is the search that proves there are no more, and the counts that confirm the search
        missed none.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="amber">
      Here the routes differ: Nagell–Lutz finds {order} torsion point{order === 1 ? '' : 's'}, but every count is a multiple of {gcd}. The order
      still divides each count, as it must; the gcd is only a bound.{' '}
      {choice === '11a2'
        ? '11a2 shares its point counts with 11a1 (the two curves are isogenous), so the counts cannot tell them apart, though 11a1 has five torsion points and 11a2 only O.'
        : 'Curves linked by an isogeny have the same point counts modulo every good prime but can have different torsion, so the counts alone cannot always decide.'}
    </DemoCallout>
  );
}

const STATUS_STYLE: Record<Status, { colour: string; border: string; text: (c: Candidate) => string }> = {
  untested: { colour: 'rgba(148, 163, 184, 0.7)', border: 'rgba(148, 163, 184, 0.25)', text: () => 'not yet tested' },
  none: { colour: INK.dim, border: 'rgba(148, 163, 184, 0.15)', text: () => 'no whole-number X: not on the curve' },
  infinite: { colour: INK.point, border: INK.point, text: () => 'on the curve, but of infinite order' },
  torsion: {
    colour: INK.torsion,
    border: INK.torsion,
    text: (c) =>
      `torsion: ${c.outcomes
        .filter((o) => o.kind === 'torsion')
        .map((o) => (o.kind === 'torsion' ? `order ${o.order}` : ''))
        .join(', ')}`,
  },
};

function CandidateChip({ c, status, current }: { c: Candidate; status: Status; current: boolean }) {
  const s = STATUS_STYLE[status];
  const orders =
    status === 'torsion'
      ? c.outcomes
          .filter((o) => o.kind === 'torsion')
          .map((o) => (o.kind === 'torsion' ? o.order : 0))
          .join(',')
      : null;
  return (
    <span
      title={`Y = ${grouped(c.Y)}: ${s.text(c)}`}
      className="rounded border px-1.5 py-0.5 font-mono text-[11px] tabular-nums"
      style={{
        color: s.colour,
        borderColor: current ? INK.accent : s.border,
        background: status === 'torsion' ? INK.torsionSoft : status === 'infinite' ? INK.pointSoft : 'transparent',
        textDecoration: status === 'none' ? 'line-through' : undefined,
      }}
    >
      {grouped(c.Y)}
      {orders ? ` · ${orders}` : status === 'infinite' ? ' · ∞' : ''}
    </span>
  );
}


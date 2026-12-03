'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { CATALOGUE, getEntry, type CatalogueEntry } from '@/lib/bsd/catalogue';
import {
  TERM_ORDER,
  computeStep,
  formatDistance,
  formatFixed,
  formatTorsionPoint,
  lmfdbValue,
  termValue,
  type FormulaBreakdown,
  type TermKey,
} from '@/lib/bsd/formula-display';
import { formatQ } from '@/lib/bsd/rational';
import { useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { FormulaCard } from './FormulaCard';
import { ProductLadder } from './ProductLadder';

/**
 * Build the formula: for a chosen catalogue curve, each term of
 *   L⁽ʳ⁾(E, 1)/r! = Ω · R · ∏c_p · #Sha / #E(ℚ)²_tors
 * is computed by its own method, one card at a time, and the order of Sha is
 * solved for last and compared with the nearest perfect square. Every card is
 * computed in the browser when it fills (the time it took is shown), from the
 * same library the tests check against bsdTerms and the LMFDB.
 */

const STEP_SECONDS = 0.75;
const FRESH_SECONDS = 0.6;

interface Fill {
  label: string;
  b: Partial<FormulaBreakdown>;
  done: number;
  ms: Partial<Record<TermKey, number>>;
}

const NOTHING: Partial<FormulaBreakdown> = {};

const empty = (label: string): Fill => ({ label, b: {}, done: 0, ms: {} });

function refText(entry: CatalogueEntry, key: TermKey, digits: number): React.ReactNode {
  const v = lmfdbValue(entry, key);
  if (v === null) return undefined;
  if (key === 'sha') return `tables: ${v}`;
  return `LMFDB: ${key === 'torsion' ? v : formatFixed(v, digits)}`;
}

function howText(key: TermKey, b: Partial<FormulaBreakdown>, entry: CatalogueEntry): React.ReactNode {
  switch (key) {
    case 'leading':
      return (
        <>
          r = {b.analyticRank}
          {b.analyticRank === 0 ? ': L(E, 1) itself is not zero' : `: the Taylor coefficients of lower order are under 10⁻¹⁰`}. From {b.coefficientCount}{' '}
          coefficients a(n), built from point counts modulo primes.
        </>
      );
    case 'period':
      return (
        <>
          Gauss’s arithmetic–geometric mean, over the real curve ({b.realComponents === 2 ? 'two pieces' : 'one piece'}).
        </>
      );
    case 'regulator': {
      const r = b.rankFromPoints ?? 0;
      const hs = b.generatorHeights ?? [];
      if (r === 0) return <>No generators of infinite order, so R = 1.</>;
      if (r === 1)
        return (
          <>
            ĥ(P) = {formatFixed(hs[0], 6)} for the generator P = ({formatQ(entry.generators[0]!.x)}, {formatQ(entry.generators[0]!.y)}).
          </>
        );
      return (
        <>
          Determinant of the {r} × {r} matrix of height pairings of {r} generators (heights {hs.map((h) => formatFixed(h, 3)).join(', ')}).
        </>
      );
    }
    case 'tamagawa':
      return (
        <>
          {(b.tamagawa ?? []).map((t, i) => (
            <React.Fragment key={t.p}>
              {i > 0 && ', '}c<sub>{t.p}</sub> = {t.c}
            </React.Fragment>
          ))}{' '}
          at the bad primes, from how the curve reduces there.
        </>
      );
    case 'torsion': {
      const pts = b.torsion ?? [];
      const shown = pts.slice(0, 4).map(formatTorsionPoint).join(', ');
      return (
        <>
          Nagell–Lutz: {shown}
          {pts.length > 4 ? ', …' : ''}. Squared in the formula: {(b.torsionOrder ?? 0) ** 2}.
        </>
      );
    }
    case 'sha':
      return b.nearest ? (
        <>
          Nearest square {b.nearest.square} = {b.nearest.root}², distance {formatDistance(b.nearest.error)}.
        </>
      ) : (
        <>Cannot be solved for: a term is missing.</>
      );
  }
}

export function BuildTheFormula() {
  const [label, setLabel] = useState('37a1');
  const [fill, setFill] = useState<Fill>(() => empty('37a1'));
  const [running, setRunning] = useState(false);
  const [fresh, setFresh] = useState<{ key: TermKey | null; t: number }>({ key: null, t: 0 });
  const clock = useRef(0);
  const entry = getEntry(label);

  // Fill in automatically on first view and whenever the curve changes.
  useEffect(() => {
    setFill(empty(label));
    clock.current = 0;
    setRunning(true);
  }, [label]);

  const step = () => {
    if (fill.label !== label || fill.done >= TERM_ORDER.length) return;
    const key = TERM_ORDER[fill.done];
    const t0 = performance.now();
    const part = computeStep(entry, key, fill.b);
    const ms = performance.now() - t0;
    const done = fill.done + 1;
    setFill({ label, b: { ...fill.b, ...part }, done, ms: { ...fill.ms, [key]: ms } });
    setFresh({ key, t: FRESH_SECONDS });
    if (done >= TERM_ORDER.length) setRunning(false);
  };

  useAnimationLoop((dt) => {
    if (fresh.key) setFresh((f) => (f.t - dt <= 0 ? { key: null, t: 0 } : { key: f.key, t: f.t - dt }));
    if (!running) return;
    clock.current += dt;
    if (clock.current >= STEP_SECONDS) {
      clock.current = 0;
      step();
    }
  }, running || fresh.key !== null);

  const reset = () => {
    setRunning(false);
    setFill(empty(label));
    setFresh({ key: null, t: 0 });
    clock.current = 0;
  };
  const fillAll = () => {
    let b: Partial<FormulaBreakdown> = { ...fill.b };
    const ms = { ...fill.ms };
    for (let i = fill.done; i < TERM_ORDER.length; i++) {
      const key = TERM_ORDER[i];
      const t0 = performance.now();
      b = { ...b, ...computeStep(entry, key, b) };
      ms[key] = performance.now() - t0;
    }
    setFill({ label, b, done: TERM_ORDER.length, ms });
    setRunning(false);
    setFresh({ key: 'sha', t: FRESH_SECONDS });
  };

  const b = fill.label === label ? fill.b : NOTHING;
  const done = fill.label === label ? fill.done : 0;
  const stateOf = (key: TermKey): 'waiting' | 'computing' | 'done' | 'fresh' => {
    const i = TERM_ORDER.indexOf(key);
    if (i < done) return fresh.key === key ? 'fresh' : 'done';
    if (i === done && running) return 'computing';
    return 'waiting';
  };
  const digits: Record<TermKey, number> = { leading: 10, period: 10, regulator: 10, tamagawa: 0, torsion: 0, sha: 10 };
  const card = (key: TermKey, power?: string) => {
    const v = termValue(b, key);
    return (
      <FormulaCard
        term={key}
        state={stateOf(key)}
        value={v === null ? '—' : formatFixed(v, digits[key])}
        how={howText(key, b, entry)}
        reference={refText(entry, key, digits[key])}
        ms={fill.ms[key]}
        power={power}
      />
    );
  };

  const complete = done === TERM_ORDER.length;
  const sha = b.shaAnalytic ?? null;

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup
          aria-label="Curve"
          options={CATALOGUE.map((c) => ({ value: c.label, label: c.label }))}
          value={label}
          onValueChange={setLabel}
        />
        <p className="text-xs text-muted-foreground">
          <span className="font-mono text-foreground">{entry.equation}</span> · conductor {entry.conductor} · {entry.note}
        </p>
      </DemoControls>

      <div className="space-y-4 bg-[#050510] p-4">
        <div className="grid items-center gap-3 lg:grid-cols-[1fr_auto_2.6fr]">
          {card('leading')}
          <div className="text-center text-2xl font-bold text-slate-300" aria-hidden>
            =
          </div>
          <div className="min-w-0">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {card('period')}
              {card('regulator')}
              {card('tamagawa')}
              {card('sha')}
            </div>
            <div className="my-3 border-t-2 border-slate-400" aria-hidden />
            <div className="mx-auto max-w-xs">{card('torsion', '2')}</div>
          </div>
        </div>
        <ProductLadder b={b} />
      </div>

      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (complete) {
              reset();
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={() => {
            setRunning(false);
            step();
          }}
          onReset={reset}
        >
          <ActionButton onClick={fillAll} disabled={complete}>
            Fill in all at once
          </ActionButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={complete ? formatFixed(b.leading, 10) : '…'} label="left side, L⁽ʳ⁾(E, 1)/r!, from point counts" tone="fuchsia" />
          <DemoStat value={complete ? formatFixed(b.rightWithoutSha, 10) : '…'} label="Ω · R · ∏c_p / tors², everything but Sha" tone="orange" />
          <DemoStat value={complete && sha !== null ? formatFixed(sha, 10) : '…'} label="#Sha = left side ÷ that product" tone="rose" />
          <DemoStat value={complete ? formatDistance(b.nearest?.error) : '…'} label={complete && b.nearest ? `distance from ${b.nearest.square} = ${b.nearest.root}²` : 'distance from the nearest square'} tone="rose" />
        </div>
        {complete && (
          <DemoCallout tone={sha !== null ? 'rose' : undefined}>
            {sha === null
              ? 'A term could not be computed, so Sha cannot be solved for.'
              : `For ${label} the quotient is ${formatFixed(sha, 10)}, within ${formatDistance(b.nearest?.error)} of the perfect square ${b.nearest?.square}. ${
                  b.nearest && b.nearest.square > 1
                    ? `The formula predicts a Sha of order ${b.nearest.square}: curves related to this one with solutions modulo every prime and over the real numbers, but no rational solution.`
                    : 'The formula predicts that Sha is trivial for this curve.'
                } ${
                  entry.rank <= 1
                    ? 'For analytic rank 0 or 1, Gross–Zagier and Kolyvagin prove that Sha is finite; the exact order is proved for many such curves.'
                    : 'With rank 2 or more nothing is proved here: not even that Sha is finite. This is the analytic order, a prediction.'
                }`}
          </DemoCallout>
        )}
        <DemoNote>
          Each card is computed when it fills, by its own method: the L-value from point counts, Ω by the arithmetic–geometric mean, R from canonical heights of
          the generators, c<sub>p</sub> from the reduction at each bad prime, the torsion by Nagell–Lutz. Click a card to go to the lesson that builds it. The order
          of vanishing r is judged numerically (coefficients below 10⁻¹⁰ count as zero), and the generators are the catalogue’s, checked independent by the tests.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

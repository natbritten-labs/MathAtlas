'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { countSolutions, formatLiteral, mulberry32, randomKCnf, subscript, type Formula } from '@/lib/complexity/cnf';
import {
  SUM_CHECK_FIELDS,
  arithmetise,
  countModP,
  fitToClaim,
  proverEvaluations,
  proverMessage,
  roundPolynomial,
  runSumCheck,
  soundnessBound,
  sumCheckFinal,
  sumCheckRound,
  valuesAt,
  verifierOperations,
  type Arithmetised,
  type SumCheckRound,
  type SumCheckStrategy,
} from '@/lib/pnp/protocols';
import { INK, MONO, disc, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, percent } from './shared';

/**
 * The sum-check protocol on the claim "this formula has K satisfying
 * assignments". The formula becomes a polynomial P over F_p; each round the
 * prover sends a one-variable polynomial, the verifier checks two of its
 * values against the running claim and replaces a variable by a random field
 * element; at the end the verifier evaluates P once, alone. The reader can
 * watch an honest prover, three automatic cheats, or cheat by hand.
 */

type Mode = SumCheckStrategy | 'manual';

const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'honest', label: 'Honest prover' },
  { value: 'lie-once', label: 'Lies once, then the truth' },
  { value: 'consistent', label: 'Keeps the lie consistent' },
  { value: 'random', label: 'Random polynomials' },
  { value: 'manual', label: 'You are the cheating prover' },
];

const FIELDS = SUM_CHECK_FIELDS.map((p) => ({ value: p as number, label: `p = ${count(p)}` }));
const SIZES = [4, 5, 6].map((n) => ({ value: n, label: `${n} variables` }));
const MAX_CLAUSES = 6;
const ATTEMPTS = 2000;
const WINDOW = 100;

function freshFormula(n: number, seed: number): Formula {
  return randomKCnf(n, n, 3, mulberry32(seed));
}

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function SumCheck() {
  const [n, setN] = useState(5);
  const [formulaSeed, setFormulaSeed] = useState(2);
  const [formula, setFormula] = useState<Formula>(() => freshFormula(5, 2));
  const [p, setP] = useState<number>(101);
  const [mode, setMode] = useState<Mode>('consistent');
  const [offset, setOffset] = useState(1);
  const [epoch, setEpoch] = useState(0);
  const [untouched, setUntouched] = useState(true);

  const a = useMemo(() => arithmetise(formula, p), [formula, p]);
  const trueK = useMemo(() => countModP(a), [a]);
  const exact = useMemo(() => countSolutions(formula), [formula]);
  const lie = mode === 'honest' ? 0 : ((offset - 1) % (p - 1)) + 1;
  const claimedK = (trueK + lie) % p;
  const formulaKey = formula.clauses.map((c) => c.join(' ')).join('|');

  const touch = () => setUntouched(false);
  const replaceFormula = (next: Formula) => {
    setFormula(next);
    touch();
  };
  const newFormula = (size: number) => {
    const seed = formulaSeed + 1;
    setFormulaSeed(seed);
    setN(size);
    replaceFormula(freshFormula(size, 7 * seed + size));
  };

  return (
    <DemoFrame>
      <div style={{ background: INK.background }} className="space-y-3 p-3 sm:p-4">
        <div>
          <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
            The formula (tap a literal to negate it)
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            {formula.clauses.map((clause, ci) => (
              <span
                key={ci}
                className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1"
                style={{ background: INK.panel, color: INK.text }}
              >
                (
                {clause.map((lit, li) => (
                  <React.Fragment key={li}>
                    {li > 0 && <span style={{ color: INK.muted }}>∨</span>}
                    <button
                      type="button"
                      className="rounded px-1 py-0.5 hover:bg-white/10"
                      style={{ color: lit > 0 ? INK.text : INK.witness }}
                      aria-label={`Negate ${formatLiteral(lit)} in clause ${ci + 1}`}
                      onClick={() =>
                        replaceFormula({
                          n: formula.n,
                          clauses: formula.clauses.map((c, i) => (i === ci ? c.map((l, j) => (j === li ? -l : l)) : c)),
                        })
                      }
                    >
                      {formatLiteral(lit)}
                    </button>
                  </React.Fragment>
                ))}
                )
                {formula.clauses.length > 2 && (
                  <button
                    type="button"
                    className="ml-0.5 rounded px-1 hover:bg-white/10"
                    style={{ color: INK.muted }}
                    aria-label={`Remove clause ${ci + 1}`}
                    onClick={() => replaceFormula({ n: formula.n, clauses: formula.clauses.filter((_, i) => i !== ci) })}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="mt-2 text-xs" style={{ color: INK.dim }}>
            Arithmetised: each clause (a ∨ b ∨ c) becomes 1 − (1 − a)(1 − b)(1 − c), with ¬x as 1 − x, and the clauses
            are multiplied into one polynomial P. No variable has degree above d = {a.d}. The formula has{' '}
            <span style={{ color: INK.text }}>{count(exact)}</span> satisfying assignments out of {count(2 ** formula.n)},
            so the sum of P over all 0/1 points is{' '}
            <span className="font-mono" style={{ color: INK.text }}>
              {trueK}
            </span>{' '}
            in F<sub>{count(p)}</sub>
            {p <= 2 ** formula.n ? ' (the count reduced mod p: this field is too small to hold it exactly)' : ''}.
          </div>
        </div>

        <Run
          key={`${formulaKey}:${p}:${mode}:${lie}:${epoch}`}
          a={a}
          mode={mode}
          trueK={trueK}
          claimedK={claimedK}
          seed={9008 + 31 * epoch + p}
          settled={untouched}
        />
      </div>

      <DemoControls>
        <div className="space-y-2">
          <OptionGroup
            options={MODES}
            value={mode}
            onValueChange={(next) => {
              setMode(next);
              touch();
            }}
            aria-label="Who the prover is"
          />
          <OptionGroup
            options={FIELDS}
            value={p}
            onValueChange={(next) => {
              setP(next);
              touch();
            }}
            aria-label="Field size"
          />
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup options={SIZES} value={n} onValueChange={newFormula} aria-label="Number of variables" />
            <ActionButton onClick={() => newFormula(n)}>New formula</ActionButton>
            <ActionButton
              disabled={formula.clauses.length >= MAX_CLAUSES}
              onClick={() =>
                replaceFormula({
                  n: formula.n,
                  clauses: [...formula.clauses, randomKCnf(formula.n, 1, 3, mulberry32(formulaSeed * 131 + formula.clauses.length))
                    .clauses[0]],
                })
              }
            >
              Add a clause
            </ActionButton>
            <ActionButton
              onClick={() => {
                setEpoch((e) => e + 1);
                touch();
              }}
            >
              New coins
            </ActionButton>
          </div>
          {mode !== 'honest' && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>The false claim:</span>
              <ActionButton
                aria-label="Lower the claimed count"
                onClick={() => {
                  setOffset((o) => ((o - 2 + (p - 1)) % (p - 1)) + 1);
                  touch();
                }}
              >
                −
              </ActionButton>
              <span className="font-mono text-sm text-foreground">K = {claimedK}</span>
              <ActionButton
                aria-label="Raise the claimed count"
                onClick={() => {
                  setOffset((o) => (o % (p - 1)) + 1);
                  touch();
                }}
              >
                +
              </ActionButton>
              <span>(the true sum is {trueK})</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`≈ ${count(verifierOperations(a))}`} label="field operations for the verifier: n rounds, then one evaluation of P" tone="teal" />
          <DemoStat value={count(proverEvaluations(a))} label="evaluations of P for the honest prover: (d + 1)(2^n − 1)" tone="violet" />
          <DemoStat value={`${a.n} × ${a.d} / ${count(p)}`} label="n·d/p: the most a lie can hope for" />
          <DemoStat value={percent(soundnessBound(a))} label={soundnessBound(a) >= 1 ? 'the bound says nothing in a field this small' : 'chance a false claim is accepted, at most'} tone="rose" />
        </div>

        <Experiment key={`${formulaKey}:${mode}`} formula={formula} strategy={mode === 'honest' || mode === 'manual' ? 'consistent' : mode} />

        <DemoNote>
          Violet is the prover, teal the verifier, lime the verifier’s random field elements. A polynomial of degree at
          most d is sent as its values at 0, 1, …, d. The emerald and rose tags marking claims as true or false are for
          your eyes only: the verifier cannot see them and never needs to. This is a toy: the formula has at most 6
          variables and 6 clauses, and for p = 7 and p = 11 the count is only known mod p. A real run uses a prime
          larger than 2<sup>n</sup>, so the count is exact and n·d/p is negligible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// One run of the protocol, stepped a round at a time
// ---------------------------------------------------------------------------

function Run({
  a,
  mode,
  trueK,
  claimedK,
  seed,
  settled,
}: {
  a: Arithmetised;
  mode: Mode;
  trueK: number;
  claimedK: number;
  seed: number;
  /** Open on a finished run (the very first view only). */
  settled: boolean;
}) {
  const { p, n } = a;
  const rngRef = useRef<(() => number) | null>(null);
  const rng = () => (rngRef.current ??= mulberry32(seed + 1))();

  const [rounds, setRounds] = useState<SumCheckRound[]>(() =>
    settled && mode !== 'manual' ? runSumCheck(a, claimedK, mode, mulberry32(seed)).rounds : [],
  );
  const [finalDone, setFinalDone] = useState(settled && mode !== 'manual');
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState<number[]>(() => roundPolynomial(a, []));

  const rejectedRound = rounds.findIndex((r) => !r.sumOk);
  const point = rounds.filter((r) => r.r !== null).map((r) => r.r as number);
  const claim = rounds.length === 0 ? claimedK : (rounds[rounds.length - 1].nextClaim ?? rounds[rounds.length - 1].claim);
  const allRounds = rejectedRound < 0 && rounds.length === n;
  const final = allRounds && finalDone ? sumCheckFinal(a, point, claim) : null;
  const over = rejectedRound >= 0 || final !== null;
  const accepted = final?.ok === true;

  /** The true polynomial of each round, given the coins so far: shown to the reader, never to the verifier. */
  const truths = useMemo(
    () => rounds.map((_, i) => roundPolynomial(a, rounds.slice(0, i).map((r) => r.r as number))),
    [a, rounds],
  );
  const pendingTruth = useMemo(() => (allRounds || over ? null : roundPolynomial(a, point)), [a, allRounds, over, rounds]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = () => {
    if (over) return;
    if (allRounds) {
      setFinalDone(true);
      return;
    }
    const values = mode === 'manual' ? draft : proverMessage(mode, a, point, claim, rng);
    const round = sumCheckRound(a, claim, values, Math.floor(rng() * p));
    setRounds((all) => [...all, round]);
    setSelected(null);
    if (round.r !== null && rounds.length + 1 < n) setDraft(roundPolynomial(a, [...point, round.r]));
  };

  const reset = () => {
    rngRef.current = null;
    setRounds([]);
    setFinalDone(false);
    setPlaying(false);
    setSelected(null);
    setDraft(roundPolynomial(a, []));
  };

  // Play: one step every 950 ms. `step` is rebuilt on every render, and the state it advances is listed instead.
  useEffect(() => {
    if (!playing || over) return;
    const id = window.setTimeout(step, 950);
    return () => window.clearTimeout(id);
  }, [playing, over, rounds.length, finalDone]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = selected !== null && selected < rounds.length ? selected : rounds.length - 1;
  const shownRound = shown >= 0 ? rounds[shown] : null;
  const shownValues = shownRound?.values ?? (mode === 'manual' ? draft : null);
  const shownTruth = shownRound ? truths[shown] : pendingTruth;
  const shownIndex = shownRound ? shown : rounds.length;

  const xMax = Math.min(p - 1, WINDOW);
  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.6, xMax + 0.6], [-0.06 * (p - 1), 1.06 * (p - 1)], {
        left: 50,
        right: 12,
        top: 26,
        bottom: 36,
      });
      const xTicks = xMax <= 10 ? Array.from({ length: xMax + 1 }, (_, i) => i) : [0, 20, 40, 60, 80, 100].filter((t) => t <= xMax);
      drawAxes(ctx, plot, xTicks, [0, Math.round((p - 1) / 2), p - 1], {
        xLabel: p - 1 > xMax ? `X (the first ${xMax + 1} of ${count(p)} field elements)` : 'X, over the whole field',
        fmtY: (v) => count(v),
      });
      const name = `g_${shownIndex + 1}`;
      if (!shownValues) {
        label(ctx, 'Press Step: the prover sends its first polynomial', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      const differs = shownTruth !== null && !same(shownValues, shownTruth);
      const r = xMax <= 10 ? 4.5 : 2.4;
      const coin = shownRound?.r ?? null;
      if (coin !== null && coin <= xMax) {
        ctx.strokeStyle = INK.coin;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x(coin), plot.top);
        ctx.lineTo(plot.x(coin), plot.top + plot.height);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const sent: number[] = [];
      const truth: number[] = [];
      for (let x = 0; x <= xMax; x++) {
        sent.push(valuesAt(shownValues, x, p));
        if (shownTruth) truth.push(valuesAt(shownTruth, x, p));
      }
      if (differs) for (let x = 0; x <= xMax; x++) disc(ctx, plot.x(x), plot.y(truth[x]), r * 0.8, INK.open);
      for (let x = 0; x <= xMax; x++) {
        disc(ctx, plot.x(x), plot.y(sent[x]), r, INK.prover);
        if (differs && sent[x] === truth[x]) {
          ctx.strokeStyle = INK.yes;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(plot.x(x), plot.y(sent[x]), r + 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      for (const x of [0, 1]) {
        ctx.strokeStyle = INK.verifier;
        ctx.lineWidth = 2;
        ctx.strokeRect(plot.x(x) - r - 3.5, plot.y(sent[x]) - r - 3.5, 2 * r + 7, 2 * r + 7);
      }
      if (coin !== null && coin <= xMax) disc(ctx, plot.x(coin), plot.y(sent[coin]), r + 1.5, INK.coin);
      label(ctx, `${name}(X) as sent`, plot.left + 4, 12, INK.prover, 'left', MONO);
      if (differs) label(ctx, 'the true polynomial', plot.left + 130, 12, INK.open, 'left', MONO);
      if (coin !== null && coin > xMax) {
        label(ctx, `coin r_${shownIndex + 1} = ${count(coin)}, beyond this window`, plot.left + plot.width - 4, 12, INK.coin, 'right', MONO);
      }
    },
    [a, shownValues, shownTruth, shownRound, shownIndex, xMax],
  );

  let verdict: React.ReactNode;
  let tone: 'emerald' | 'rose' | 'indigo' = 'indigo';
  if (!over) {
    verdict =
      rounds.length === 0 ? (
        <>
          The claim on the table: the sum of P over all {count(2 ** n)} points is {claimedK}
          {claimedK === trueK ? '' : ` (it is really ${trueK})`}. Press Step and the prover answers for the first variable.
        </>
      ) : allRounds ? (
        <>
          Every variable now has a random value. One step is left, and the verifier takes it alone: evaluate P at (
          {point.map((r) => count(r)).join(', ')}) and compare with the last claim, {count(claim)}.
        </>
      ) : (
        <>
          Round {rounds.length} passed. The claim about {count(2 ** (n - rounds.length + 1))} points has become a claim
          about {count(2 ** (n - rounds.length))}: with the first {rounds.length === 1 ? 'variable' : `${rounds.length} variables`}{' '}
          fixed, the rest of the sum should be {count(claim)}.
        </>
      );
  } else if (rejectedRound >= 0) {
    tone = 'rose';
    const bad = rounds[rejectedRound];
    verdict = (
      <>
        Rejected in round {rejectedRound + 1}. The polynomial sent has g(0) + g(1) = {count(bad.sum)}, but it had to
        equal {count(bad.claim)}. {rejectedRound > 0 ? 'The earlier lie left a false claim behind, and the true polynomial cannot add up to a false claim.' : ''}
      </>
    );
  } else if (accepted) {
    tone = claimedK === trueK ? 'emerald' : 'rose';
    verdict =
      claimedK === trueK ? (
        <>
          Accepted. Every sum check passed, and P at the verifier’s own random point is {count(final!.value)}, exactly
          the final claim. The verifier never counted a single assignment.
        </>
      ) : (
        <>
          The lie got through. A coin landed on one of the few points where the false polynomial agrees with the true
          one (ringed in emerald on the plot), and from then on every claim was true. In a field of {count(p)} elements
          that happens with probability at most {percent(soundnessBound(a))}.
        </>
      );
  } else {
    tone = 'rose';
    verdict = (
      <>
        Rejected at the last step. Every sum check passed, but the verifier’s own evaluation gives P = {count(final!.value)}{' '}
        and the prover’s final claim was {count(claim)}. The lie was pushed from round to round until there was no sum
        left to hide it in.
      </>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="h-[220px] w-full rounded-lg"
        role="img"
        aria-label={`Values of the polynomial sent in round ${shownIndex + 1} over the field with ${p} elements`}
      />

      <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
        {rounds.map((round, i) => {
          const truth = truths[i];
          const claimTrue = (truth[0] + truth[1]) % p === round.claim;
          const honestMessage = same(round.values, truth);
          const nextTrue = round.r !== null ? valuesAt(truth, round.r, p) === round.nextClaim : false;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              className="block w-full rounded-lg p-2 text-left text-xs"
              style={{ background: INK.panel, outline: shown === i ? `1.5px solid ${INK.accent}` : undefined }}
              aria-label={`Show the polynomial of round ${i + 1}`}
            >
              <div className="mb-1 flex flex-wrap items-center gap-x-2" style={{ color: INK.dim }}>
                <span className="font-semibold" style={{ color: INK.text }}>
                  Round {i + 1}
                </span>
                <span>
                  variable x{subscript(i + 1)} · claim to meet: <span className="font-mono">{count(round.claim)}</span>
                </span>
                <Tag ok={claimTrue}>{claimTrue ? 'a true claim' : 'a false claim'}</Tag>
              </div>
              <Line colour={INK.prover} who="Prover">
                g{subscript(i + 1)} at X = 0, 1, …, {a.d}:{' '}
                <span className="font-mono">
                  {round.values.map((v, x) => (
                    <span key={x} style={{ color: v === truth[x] ? INK.text : INK.hard }}>
                      {count(v)}
                      {x < round.values.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </span>{' '}
                {!honestMessage && <Tag ok={false}>not the true polynomial</Tag>}
              </Line>
              <Line colour={INK.verifier} who="Verifier">
                g{subscript(i + 1)}(0) + g{subscript(i + 1)}(1) ={' '}
                <span className="font-mono">
                  {count(round.values[0])} + {count(round.values[1])} = {count(round.sum)}
                </span>{' '}
                <span style={{ color: round.sumOk ? INK.yes : INK.hard }}>
                  {round.sumOk ? '✓ equals the claim' : `✗ the claim was ${count(round.claim)}: reject`}
                </span>
              </Line>
              {round.r !== null && (
                <Line colour={INK.coin} who="Coin">
                  r{subscript(i + 1)} = <span className="font-mono">{count(round.r)}</span>, so the new claim is g
                  {subscript(i + 1)}({count(round.r)}) = <span className="font-mono">{count(round.nextClaim ?? 0)}</span>{' '}
                  {!claimTrue || !honestMessage ? (
                    <Tag ok={nextTrue}>{nextTrue ? 'a lucky coin: the new claim is true' : 'still false'}</Tag>
                  ) : null}
                </Line>
              )}
            </button>
          );
        })}

        {!over && !allRounds && mode === 'manual' && pendingTruth && (
          <div className="rounded-lg p-2 text-xs" style={{ background: INK.panel, outline: `1.5px dashed ${INK.prover}` }}>
            <div className="mb-1.5" style={{ color: INK.text }}>
              Round {rounds.length + 1}: your move. These are the true values of g{subscript(rounds.length + 1)}; change
              any of them, then send. They must satisfy g(0) + g(1) = <span className="font-mono">{count(claim)}</span>.
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {draft.map((v, x) => (
                <label key={x} className="flex flex-col gap-0.5" style={{ color: INK.dim }}>
                  <span>X = {x}</span>
                  <input
                    type="number"
                    min={0}
                    max={p - 1}
                    value={v}
                    onChange={(e) => {
                      const raw = Math.floor(Number(e.target.value));
                      const next = Number.isFinite(raw) ? ((raw % p) + p) % p : 0;
                      setDraft((all) => all.map((old, i) => (i === x ? next : old)));
                    }}
                    className="w-[74px] rounded border bg-transparent px-1.5 py-1 font-mono text-xs"
                    style={{ borderColor: v === pendingTruth[x] ? INK.axis : INK.hard, color: INK.text }}
                    aria-label={`Value of the polynomial at X = ${x}`}
                  />
                </label>
              ))}
            </div>
            <div className="mt-1.5 font-mono" style={{ color: (draft[0] + draft[1]) % p === claim ? INK.yes : INK.hard }}>
              g(0) + g(1) = {count((draft[0] + draft[1]) % p)} {(draft[0] + draft[1]) % p === claim ? '✓' : `✗ needs ${count(claim)}`}
            </div>
          </div>
        )}

        {final && (
          <div className="rounded-lg p-2 text-xs" style={{ background: INK.panel, outline: `1.5px solid ${final.ok ? INK.yes : INK.hard}` }}>
            <div className="mb-1 font-semibold" style={{ color: INK.text }}>
              The last check
            </div>
            <Line colour={INK.verifier} who="Verifier">
              evaluates P({point.map((r) => count(r)).join(', ')}) for himself:{' '}
              <span className="font-mono">{count(final.value)}</span>. The final claim was{' '}
              <span className="font-mono">{count(claim)}</span>.{' '}
              <span style={{ color: final.ok ? INK.yes : INK.hard }}>{final.ok ? '✓ accept' : '✗ reject'}</span>
            </Line>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ActionButton primary onClick={step} disabled={over}>
          {mode === 'manual' && !allRounds ? 'Send this polynomial' : allRounds && !over ? 'Step: the final check' : 'Step'}
        </ActionButton>
        {mode === 'manual' ? (
          <ActionButton onClick={() => setDraft((d) => fitToClaim(d, claim, p))} disabled={over || allRounds}>
            Fit g(1) to the claim
          </ActionButton>
        ) : (
          <ActionButton onClick={() => setPlaying((x) => !x)} disabled={over}>
            {playing && !over ? 'Pause' : 'Play'}
          </ActionButton>
        )}
        <ActionButton onClick={reset}>Reset</ActionButton>
      </div>

      <DemoCallout tone={tone}>{verdict}</DemoCallout>
    </>
  );
}

function Line({ colour, who, children }: { colour: string; who: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 border-l-2 py-0.5 pl-2" style={{ borderColor: colour, color: INK.text }}>
      <span className="w-[52px] shrink-0 font-semibold" style={{ color: colour }}>
        {who}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

function Tag({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className="inline-block rounded px-1.5 py-px text-[10px]"
      style={{ background: ok ? INK.yesSoft : INK.hardSoft, color: ok ? INK.yes : INK.hard }}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Two thousand cheating attempts in each field
// ---------------------------------------------------------------------------

function Experiment({ formula, strategy }: { formula: Formula; strategy: SumCheckStrategy }) {
  const fields = useMemo(() => SUM_CHECK_FIELDS.map((p) => arithmetise(formula, p)), [formula]);
  const [tally, setTally] = useState<{ tried: number[]; accepted: number[] }>(() => ({
    tried: fields.map(() => 0),
    accepted: fields.map(() => 0),
  }));
  const [running, setRunning] = useState(false);
  const work = useRef<{ rng: () => number; tried: number[]; accepted: number[] } | null>(null);
  const done = tally.tried.every((t) => t >= ATTEMPTS);
  const started = tally.tried[0] > 0;

  useChunkedLoop(
    (budgetMs) => {
      const w = work.current;
      if (!w) return false;
      const start = performance.now();
      while (performance.now() - start < budgetMs) {
        const f = w.tried.findIndex((t) => t < ATTEMPTS);
        if (f < 0) break;
        const a = fields[f];
        const lie = (countModP(a) + 1 + Math.floor(w.rng() * (a.p - 1))) % a.p;
        if (runSumCheck(a, lie, strategy, w.rng).accepted) w.accepted[f]++;
        w.tried[f]++;
      }
      setTally({ tried: [...w.tried], accepted: [...w.accepted] });
      return w.tried.some((t) => t < ATTEMPTS);
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const start = () => {
    work.current = { rng: mulberry32(4242), tried: fields.map(() => 0), accepted: fields.map(() => 0) };
    setTally({ tried: fields.map(() => 0), accepted: fields.map(() => 0) });
    setRunning(true);
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, fields.length], [0, 1.12], { left: 44, right: 10, top: 10, bottom: 34 });
      drawAxes(ctx, plot, [], [0, 0.25, 0.5, 0.75, 1], { fmtY: (v) => `${Math.round(100 * v)}%` });
      fields.forEach((a, f) => {
        const centre = plot.x(f + 0.5);
        const barWidth = Math.min(34, plot.width / fields.length / 3.2);
        const bound = soundnessBound(a);
        const base = plot.y(0);
        ctx.strokeStyle = INK.open;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(centre - barWidth - 2, plot.y(bound), barWidth, base - plot.y(bound));
        ctx.setLineDash([]);
        label(ctx, bound >= 1 ? '≥ 100%' : percent(bound), centre - barWidth / 2 - 2, plot.y(bound) - 9, INK.dim, 'center', MONO);
        if (tally.tried[f] > 0) {
          const rate = tally.accepted[f] / tally.tried[f];
          ctx.fillStyle = INK.hard;
          ctx.fillRect(centre + 2, plot.y(rate), barWidth, Math.max(1, base - plot.y(rate)));
          label(ctx, percent(rate), centre + 2 + barWidth / 2, plot.y(rate) - 9, INK.hard, 'center', MONO);
        }
        label(ctx, `p = ${count(a.p)}`, centre, base + 12, INK.text, 'center');
        label(ctx, `n·d/p = ${a.n}·${a.d}/${count(a.p)}`, centre, base + 26, INK.dim, 'center', '10px ui-sans-serif, system-ui, sans-serif');
      });
    },
    [fields, tally],
  );

  const strategyName = MODES.find((m) => m.value === strategy)?.label.toLowerCase() ?? strategy;

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-medium">How often does a lie survive?</div>
        <ActionButton onClick={start} disabled={running}>
          {running ? `Running… ${count(tally.tried.reduce((s, t) => s + t, 0))} of ${count(ATTEMPTS * fields.length)}` : done ? 'Run again' : `Run ${count(ATTEMPTS)} attempts in each field`}
        </ActionButton>
      </div>
      <canvas
        ref={canvasRef}
        className="h-[190px] w-full rounded-lg"
        role="img"
        aria-label="Bar chart: for each field size, the bound n times d over p beside the measured rate at which a false claim was accepted"
      />
      <p className="text-xs text-muted-foreground">
        Dashed: the proved bound n·d/p. Rose: the share of {count(ATTEMPTS)} false claims that were accepted, each with
        fresh coins, by the prover who “{strategyName}”.{' '}
        {started
          ? 'Measured rates on one small formula illustrate the bound; the guarantee for every formula and every prover comes from the proof.'
          : 'Nothing has been run yet.'}
      </p>
    </div>
  );
}

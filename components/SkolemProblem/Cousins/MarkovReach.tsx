'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ZERO } from '@/lib/skolem/bigint';
import {
  type Frac,
  MARKOV_CHAINS,
  distributions,
  exactHits,
  formatFrac,
  fracToNumber,
  markovRecurrence,
  skolemInstance,
  stationary,
} from '@/lib/skolem/markov';
import { ModularZeroSearch, nthTerm } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, intTicks, makePlot, niceTicks, useCanvas, useChunkedLoop } from '../shared/canvas';
import { formatRecurrence, grouped } from '../shared/format';

/**
 * A Markov chain with rational transition probabilities. The probability of being in a target state
 * after n steps, computed exactly, and the question whether it ever equals a given value: an instance
 * of the Skolem problem, and (Akshay, Antonopoulos, Ouaknine and Worrell, 2015) as hard as one.
 */

const SHOWN = 60;
const EXACT = 400;
const SEARCH_TO = 2_000_000;
const MAX_CANDIDATES = 200;
/** Candidates are confirmed exactly up to here. */
const CONFIRM_TO = 20000;

type Mode = 'stationary' | 'step';

export function MarkovReach() {
  const [chainId, setChainId] = useState('four-state');
  const [target, setTarget] = useState(1);
  const [mode, setMode] = useState<Mode>('step');
  const [n0, setN0] = useState(9);
  const [, setTick] = useState(0);
  const chain = MARKOV_CHAINS.find((c) => c.id === chainId) ?? MARKOV_CHAINS[0];
  const t = Math.min(target, chain.states.length - 1);

  const probs = useMemo(() => distributions(chain, 0, EXACT).map((d) => d[t]), [chain, t]);
  const pi = useMemo(() => stationary(chain.rows), [chain]);
  const value: Frac = mode === 'stationary' && pi ? pi[t] : probs[Math.min(n0, EXACT - 1)];
  const valueKey = formatFrac(value);
  const hits = useMemo(() => exactHits(probs, value), [probs, valueKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const mr = useMemo(() => markovRecurrence(chain, 0, t), [chain, t]);
  const w = useMemo(() => skolemInstance(mr, value), [mr, valueKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // A modular search of w beyond the exact range.
  const searchRef = useRef<{ key: string; s: ModularZeroSearch; confirmed: number[]; unconfirmed: number[] } | null>(null);
  const key = `${chainId}|${t}|${valueKey}`;
  if (!searchRef.current || searchRef.current.key !== key) searchRef.current = { key, s: new ModularZeroSearch(w), confirmed: [], unconfirmed: [] };
  const search = searchRef.current;
  const searching = search.s.checked < SEARCH_TO && search.s.candidates.length < MAX_CANDIDATES;

  useChunkedLoop(
    (budget) => {
      const cur = searchRef.current;
      if (!cur) return false;
      const t0 = performance.now();
      while (cur.s.checked < SEARCH_TO && cur.s.candidates.length < MAX_CANDIDATES && performance.now() - t0 < budget) {
        const before = cur.s.candidates.length;
        cur.s.advance(5000);
        for (const n of cur.s.candidates.slice(before)) {
          if (n < EXACT) continue;
          if (n <= CONFIRM_TO) {
            if (nthTerm(w, n) === ZERO) cur.confirmed.push(n);
          } else cur.unconfirmed.push(n);
        }
      }
      setTick((x) => (x + 1) % 1_000_000);
      return cur.s.checked < SEARCH_TO && cur.s.candidates.length < MAX_CANDIDATES;
    },
    searching,
    { budgetMs: 8 }
  );

  const v = fracToNumber(value);
  const ref = useCanvas(
    (ctx, width, height) => {
      const pts = probs.slice(0, SHOWN).map((p, n) => [n, fracToNumber(p)] as [number, number]);
      let lo = Math.min(v, ...pts.map((p) => p[1]));
      let hi = Math.max(v, ...pts.map((p) => p[1]));
      if (hi - lo < 1e-9) {
        lo -= 0.1;
        hi += 0.1;
      }
      const pad = (hi - lo) * 0.08;
      const plot = makePlot(width, height, [0, SHOWN - 1], [Math.max(0, lo - pad), Math.min(1, hi + pad)], { left: 48, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, intTicks(0, SHOWN - 1, 7), niceTicks(Math.max(0, lo - pad), Math.min(1, hi + pad), 4), {
        xLabel: 'step n',
        fmtY: (y) => y.toFixed(2),
      });
      if (pi) drawCurve(ctx, plot, [[0, fracToNumber(pi[t])], [SHOWN - 1, fracToNumber(pi[t])]], INK.muted, 1, [3, 4]);
      drawCurve(ctx, plot, [[0, v], [SHOWN - 1, v]], INK.dominant, 1.5);
      drawCurve(ctx, plot, pts, 'rgba(251, 191, 36, 0.35)', 1);
      for (const [n, y] of pts) disc(ctx, plot.x(n), plot.y(y), 3, INK.term);
      for (const n of hits) if (n < SHOWN) disc(ctx, plot.x(n), plot.y(v), 6, INK.zero);
    },
    [probs, v, hits, pi, t]
  );

  const later = [...search.confirmed, ...search.unconfirmed];
  const infinitely = search.s.candidates.length >= MAX_CANDIDATES;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">
            P(n) = probability of being in {chain.states[t]} after n steps, starting in {chain.states[0]}
          </span>
          <span className="font-mono text-foreground/90">target {valueKey}</span>
        </div>
        <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label="The probabilities P(n) as dots, the target value as a line, exact hits in rose" />
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <TransitionMatrix rows={chain.rows} states={chain.states} />
          <div className="space-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed break-words">
            <div>
              v(n) = {mr.d.toString()}ⁿ·P(n), an integer sequence:
            </div>
            <div className="text-foreground/90">{mr.order ? formatRecurrence(mr.scaled.coeffs, 'v') : 'v(n) = 0'}</div>
            <div className="mt-1">
              P(n) = {valueKey} exactly when w(n) = {value.d === BigInt(1) ? '' : `${value.d.toString()}·`}v(n) − {value.n === BigInt(1) ? '' : `${value.n.toString()}·`}{mr.d.toString()}ⁿ = 0:
            </div>
            <div className="text-foreground/90">{formatRecurrence(w.coeffs, 'w')}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={mr.order} label="order of the recurrence for v" />
          <DemoStat value={w.coeffs.length} label="order of the Skolem instance w" />
          <DemoStat value={hits.length ? hits.slice(0, 4).join(', ') + (hits.length > 4 ? ', …' : '') : 'none'} label={`exact hits, n < ${EXACT}`} tone="rose" />
          <DemoStat value={grouped(search.s.checked)} label={infinitely ? 'search stopped: hits keep coming' : 'checked by the modular search'} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Chain"
          options={MARKOV_CHAINS.map((c) => ({ value: c.id, label: c.label }))}
          value={chainId}
          onValueChange={(id) => {
            setChainId(id);
            setTarget(1);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Target state</span>
          <OptionGroup aria-label="Target state" options={chain.states.map((s, i) => ({ value: i, label: s }))} value={t} onValueChange={setTarget} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Target value</span>
          <OptionGroup
            aria-label="Target value"
            options={[
              { value: 'step', label: 'the value at step n₀' },
              { value: 'stationary', label: 'the stationary value', disabled: !pi },
            ]}
            value={mode}
            onValueChange={(m) => setMode(m as Mode)}
          />
        </div>
        {mode === 'step' && <LabeledSlider label="n₀" min={0} max={40} value={n0} onValueChange={(x) => setN0(Math.round(x))} />}
        <Legend>
          <Key colour={INK.term}>P(n), exact</Key>
          <Key colour={INK.dominant}>target value</Key>
          <Key colour={INK.zero}>P(n) equals it exactly</Key>
          <Key colour={INK.muted} dashed>
            stationary value
          </Key>
        </Legend>
        <MarkovCallout
          note={chain.note}
          mode={mode}
          n0={n0}
          hits={hits}
          later={later}
          unconfirmed={search.unconfirmed.length}
          infinitely={infinitely}
          checked={search.s.checked}
          done={!searching}
        />
        <DemoNote>
          Probabilities are exact fractions for n &lt; {EXACT}. Beyond, w(n) is tracked modulo four primes near 2²⁶ out to n = {grouped(SEARCH_TO)}; a term nonzero
          modulo one of them is certainly nonzero, so “no hit” up to there is proved. The recurrence for v is found from its first terms by Berlekamp–Massey. Akshay,
          Antonopoulos, Ouaknine and Worrell (Information Processing Letters, 2015) showed that deciding this question for every chain would decide the Skolem
          problem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function TransitionMatrix({ rows, states }: { rows: Frac[][]; states: string[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border p-2">
      <table className="w-full text-center font-mono text-[11px] tabular-nums">
        <thead className="text-muted-foreground">
          <tr>
            <th className="px-1 font-normal">from \ to</th>
            {states.map((s) => (
              <th key={s} className="px-1 font-normal">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={states[i]}>
              <td className="px-1 text-muted-foreground">{states[i]}</td>
              {row.map((x, j) => (
                <td key={j} className={`px-1 ${x.n === ZERO ? 'text-muted-foreground/60' : 'text-foreground'}`}>
                  {formatFrac(x)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MarkovCallout({
  note,
  mode,
  n0,
  hits,
  later,
  unconfirmed,
  infinitely,
  checked,
  done,
}: {
  note: string;
  mode: Mode;
  n0: number;
  hits: number[];
  later: number[];
  unconfirmed: number;
  infinitely: boolean;
  checked: number;
  done: boolean;
}) {
  if (infinitely) {
    return (
      <DemoCallout tone="rose">
        {note} The value comes back again and again: the sequence is degenerate, and its zeros fill arithmetic progressions, which can be decided (Berstel and
        Mignotte, 1976).
      </DemoCallout>
    );
  }
  if (mode === 'stationary') {
    return (
      <DemoCallout>
        {note} P(n) approaches the stationary value{hits.length ? ` and equals it at n = ${hits.join(', ')}` : ' but has not hit it exactly'}
        {done ? ` up to n = ${grouped(checked)}` : ' so far'}. P(n) minus the stationary value is a combination of powers of the other eigenvalues, so hitting it
        exactly is a Skolem question about them.
      </DemoCallout>
    );
  }
  const others = hits.filter((n) => n !== n0);
  if (others.length || later.length) {
    return (
      <DemoCallout tone="rose">
        P({n0}) comes back: P(n) equals it also at n = {[...others, ...later].slice(0, 6).join(', ')}
        {unconfirmed ? ' (the largest only modulo four primes, not confirmed exactly)' : ''}. Each hit is a zero of the integer recurrence w.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      P({n0}) is not hit again{done ? ` up to n = ${grouped(checked)}` : ' so far'}. Could it be hit at some astronomically large n? That is a zero of w, and no
      algorithm is known that answers this for every chain.
    </DemoCallout>
  );
}

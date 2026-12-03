'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import { polyEval } from '@/lib/langlands/polymod';
import {
  type ComparisonRow,
  RAMIFIED_PRIME,
  comparisonRow,
  cubicFormCoefficient,
  cubicFormSeries,
  nextPrimeAtLeast,
  previousPrimeAtMost,
  rootWitness,
  tallyComparison,
} from '@/lib/langlands/cubic-law';
import { INK, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { formatCount, formatSigned } from './format';

/**
 * The signature comparison. Arithmetic side (amber): the roots of x³ − x − 1
 * modulo p, found by trying every residue. Automorphic side (sky): the
 * coefficient of q^p in q ∏ (1 − qⁿ)(1 − q²³ⁿ). The two are computed
 * separately and compared prime by prime.
 */

const GRID_LIMIT = 10000;
const RANDOM_LIMIT = 100000;
const GRID_HEIGHT = 260;
const PRIMES_PER_FRAME = 8;
const START_PRIME = 59;
/** Derivative of the cubic, 3x² − 1: a root of both is a repeated root. */
const DERIVATIVE = [-1, 0, 3];

interface GridLayout {
  cell: number;
  cols: number;
  rows: number;
  ox: number;
  oy: number;
}

function gridLayout(count: number, width: number, height: number): GridLayout {
  const pad = 8;
  for (let cell = 18; cell >= 4; cell--) {
    const cols = Math.floor((width - 2 * pad) / cell);
    if (cols < 1) continue;
    const rows = Math.ceil(count / cols);
    if (rows * cell <= height - 2 * pad) {
      return { cell, cols, rows, ox: (width - cols * cell) / 2, oy: (height - rows * cell) / 2 };
    }
  }
  const cols = Math.max(1, Math.floor((width - 2 * pad) / 4));
  return { cell: 4, cols, rows: Math.ceil(count / cols), ox: pad, oy: pad };
}

/** Emerald at three strengths for the three kinds of agreeing prime. */
function cellColour(row: ComparisonRow | null): string {
  if (!row) return 'rgba(148, 163, 184, 0.13)';
  if (row.ramified || !row.agree) return INK.bad;
  if (row.a === 2) return '#a7f3d0';
  if (row.a === 0) return '#10b981';
  return '#047857';
}

function Power({ exp }: { exp: number }) {
  return (
    <>
      q{exp !== 1 && <sup>{exp}</sup>}
    </>
  );
}

export function TwoSidesMatch() {
  const primes = useMemo(() => primesUpTo(GRID_LIMIT), []);
  const indexOf = useMemo(() => new Map(primes.map((p, i) => [p, i])), [primes]);
  const series = useMemo(() => cubicFormSeries(GRID_LIMIT), []);
  const maxPrime = useMemo(() => previousPrimeAtMost(RANDOM_LIMIT), []);

  const initialRows = useCallback(() => {
    const rows: Array<ComparisonRow | null> = new Array(primes.length).fill(null);
    for (let i = 0; i < primes.length && primes[i] <= START_PRIME; i++) rows[i] = comparisonRow(primes[i], series);
    return rows;
  }, [primes, series]);

  const rowsRef = useRef<Array<ComparisonRow | null> | null>(null);
  if (rowsRef.current === null) rowsRef.current = initialRows();
  const rows = rowsRef.current;
  const beyondRef = useRef(new Map<number, ComparisonRow>());
  const cursorRef = useRef(0);

  const [p, setP] = useState(START_PRIME);
  const [sweeping, setSweeping] = useState(false);
  const [version, setVersion] = useState(0);
  const [typed, setTyped] = useState('');

  /** Compute both sides at a prime, record the result, and select it. */
  const inspect = useCallback(
    (q: number) => {
      const i = indexOf.get(q);
      if (i !== undefined) {
        if (!rows[i]) rows[i] = comparisonRow(q, series);
      } else if (!beyondRef.current.has(q)) {
        beyondRef.current.set(q, comparisonRow(q));
      }
      setP(q);
      setVersion((v) => v + 1);
    },
    [indexOf, rows, series],
  );

  useChunkedLoop(
    () => {
      let done = 0;
      let last = -1;
      while (done < PRIMES_PER_FRAME && cursorRef.current < primes.length) {
        const i = cursorRef.current++;
        if (rows[i]) continue;
        rows[i] = comparisonRow(primes[i], series);
        last = primes[i];
        done++;
      }
      if (last > 0) setP(last);
      setVersion((v) => v + 1);
      return cursorRef.current < primes.length;
    },
    sweeping,
    { onDone: () => setSweeping(false) },
  );

  const reset = () => {
    setSweeping(false);
    rowsRef.current = initialRows();
    beyondRef.current = new Map();
    cursorRef.current = 0;
    setP(START_PRIME);
    setVersion((v) => v + 1);
  };

  const row = useMemo(() => comparisonRow(p, series), [p, series]);
  const coefficient = (n: number) => (n < series.length ? series[n] : cubicFormCoefficient(n));
  const neighbours: Array<{ exp: number; coeff: number }> = [];
  for (let e = Math.max(1, p - 6); e <= p + 6; e++) {
    const c = coefficient(e);
    if (c !== 0 || e === p) neighbours.push({ exp: e, coeff: c });
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tally = useMemo(() => tallyComparison(rows.filter((r): r is ComparisonRow => r !== null)), [rows, version]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const beyond = useMemo(() => tallyComparison(beyondRef.current.values()), [version]);
  const total = primes.length - 1;
  const complete = tally.checked === total;
  const selectedIndex = indexOf.get(p);

  const gridRef = useCanvas(
    (ctx, width, height) => {
      const g = gridLayout(primes.length, width, height);
      const inset = g.cell >= 7 ? 1 : 0.5;
      for (let i = 0; i < primes.length; i++) {
        const x = g.ox + (i % g.cols) * g.cell;
        const y = g.oy + Math.floor(i / g.cols) * g.cell;
        ctx.fillStyle = cellColour(rows[i]);
        ctx.fillRect(x + inset / 2, y + inset / 2, g.cell - inset, g.cell - inset);
      }
      if (selectedIndex !== undefined) {
        const x = g.ox + (selectedIndex % g.cols) * g.cell;
        const y = g.oy + Math.floor(selectedIndex / g.cols) * g.cell;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1.5, y - 1.5, g.cell + 3, g.cell + 3);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 3, y - 3, g.cell + 6, g.cell + 6);
      }
    },
    [version, selectedIndex, primes, rows],
  );

  const onGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = gridLayout(primes.length, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const col = Math.max(0, Math.min(g.cols - 1, Math.floor((px - g.ox) / g.cell)));
    const rowIndex = Math.max(0, Math.min(g.rows - 1, Math.floor((py - g.oy) / g.cell)));
    const i = Math.min(primes.length - 1, rowIndex * g.cols + col);
    setSweeping(false);
    inspect(primes[i]);
  };

  const goTyped = () => {
    const value = Number(typed);
    if (!typed.trim() || !Number.isFinite(value)) return;
    setSweeping(false);
    inspect(Math.min(maxPrime, nextPrimeAtLeast(Math.max(2, Math.min(RANDOM_LIMIT, Math.floor(value))))));
  };

  const roots = row.roots ?? [];
  const showStrip = p <= 61;
  const rootSet = new Set(roots);
  const doubleRoots = roots.filter((r) => polyEval(DERIVATIVE, r, p) === 0);
  const pct = (k: number) => (tally.checked ? `${((100 * k) / tally.checked).toFixed(1)}%` : '—');

  return (
    <DemoFrame>
      <div
        className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
        style={{ background: INK.background, color: INK.text }}
      >
        {/* arithmetic side */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.galoisSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.galois }}>
            Arithmetic side
          </div>
          <div className="mt-1 font-mono text-sm">
            x³ − x − 1 ≡ 0 (mod {formatCount(p)})
          </div>
          {showStrip ? (
            <div className="mt-2 flex flex-wrap gap-[2px]" aria-label={`Residues 0 to ${p - 1}; roots highlighted`}>
              {Array.from({ length: p }, (_, x) => (
                <span
                  key={x}
                  className="flex h-4 w-4 items-center justify-center rounded-[2px] font-mono text-[8px]"
                  style={
                    rootSet.has(x)
                      ? { background: INK.galois, color: '#1c1300', fontWeight: 700 }
                      : { background: 'rgba(148, 163, 184, 0.13)', color: 'rgba(226, 232, 240, 0.45)' }
                  }
                >
                  {x}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-2 text-xs" style={{ color: INK.dim }}>
              Tried every residue x = 0, 1, …, {formatCount(p - 1)}.
            </div>
          )}
          <div className="mt-2 space-y-0.5 font-mono text-xs" style={{ color: INK.dim }}>
            {roots.length === 0 && <div>No residue works: the cubic has no root.</div>}
            {roots.map((r) => {
              const w = rootWitness(r, p);
              return (
                <div key={r} className="overflow-x-auto whitespace-nowrap">
                  <span style={{ color: INK.galois }}>x = {formatCount(r)}</span>: x³ − x − 1 ={' '}
                  {formatCount(w.value)} = {formatCount(w.multiple)} × {formatCount(p)}
                  {doubleRoots.includes(r) && <span style={{ color: INK.bad }}> (double root)</span>}
                </div>
              );
            })}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.galois }}>
            N({formatCount(p)}) = {row.rootCount}
          </div>
          <div className="text-[11px]" style={{ color: INK.dim }}>
            number of roots modulo p
          </div>
        </div>

        {/* the comparison */}
        <div
          className="flex flex-row items-center justify-center gap-3 rounded-lg border px-4 py-2 sm:flex-col sm:gap-1"
          style={{
            borderColor: row.ramified ? INK.bad : row.agree ? INK.match : INK.bad,
            background: row.ramified ? INK.badSoft : row.agree ? INK.matchSoft : INK.badSoft,
          }}
          aria-live="polite"
        >
          <div className="text-center font-mono text-sm">
            <span style={{ color: INK.galois }}>N − 1 = {formatSigned(row.rootCount - 1)}</span>
          </div>
          <div className="text-xl font-bold" style={{ color: row.ramified ? INK.bad : row.agree ? INK.match : INK.bad }}>
            {row.agree ? '=' : '≠'}
          </div>
          <div className="text-center font-mono text-sm">
            <span style={{ color: INK.automorphic }}>a = {formatSigned(row.a)}</span>
          </div>
          <div
            className="text-center text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: row.ramified ? INK.bad : row.agree ? INK.match : INK.bad }}
          >
            {row.ramified ? 'ramified prime' : row.agree ? 'agree' : 'differ'}
          </div>
        </div>

        {/* automorphic side */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.automorphicSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
            Automorphic side
          </div>
          <div className="mt-1 font-mono text-sm">
            q ∏ (1 − q<sup>n</sup>)(1 − q<sup>23n</sup>)
          </div>
          <div className="mt-2 text-xs" style={{ color: INK.dim }}>
            Multiplied out, the terms near <Power exp={p} /> are
          </div>
          <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-xs" style={{ color: INK.dim }}>
            …{' '}
            {neighbours.map((t) => {
              const abs = Math.abs(t.coeff);
              const here = t.exp === p;
              return (
                <span
                  key={t.exp}
                  style={here ? { color: INK.automorphic, fontWeight: 700 } : undefined}
                  className={here ? 'rounded px-1 ring-1 ring-sky-400/60' : undefined}
                >
                  {t.coeff < 0 ? '− ' : '+ '}
                  {(abs !== 1 || here) && abs}
                  <Power exp={t.exp} />{' '}
                </span>
              );
            })}
            …
          </div>
          <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.automorphic }}>
            a({formatCount(p)}) = {formatSigned(row.a)}
          </div>
          <div className="text-[11px]" style={{ color: INK.dim }}>
            coefficient of <Power exp={p} /> in the product
          </div>
        </div>
      </div>

      <canvas
        ref={gridRef}
        className="block w-full cursor-pointer"
        style={{ height: GRID_HEIGHT }}
        aria-label={`Every prime below ${formatCount(GRID_LIMIT)}, one cell each, in order; ${formatCount(tally.checked)} checked so far. Tap a cell to inspect that prime.`}
        onPointerDown={onGrid}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            primary
            onClick={() => {
              if (complete) return;
              if (!sweeping) cursorRef.current = 0;
              setSweeping((s) => !s);
            }}
            disabled={complete}
          >
            {sweeping ? 'Pause' : complete ? 'All checked' : `Play: check every prime below ${formatCount(GRID_LIMIT)}`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              inspect(previousPrimeAtMost(p - 1));
            }}
            disabled={p <= 2}
          >
            Previous prime
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              inspect(Math.min(maxPrime, nextPrimeAtLeast(p + 1)));
            }}
            disabled={p >= maxPrime}
          >
            Next prime
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton
            onClick={() => {
              setSweeping(false);
              inspect(Math.min(maxPrime, nextPrimeAtLeast(2 + Math.floor(Math.random() * (RANDOM_LIMIT - 2)))));
            }}
          >
            Try to break it: random prime below {formatCount(RANDOM_LIMIT)}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSweeping(false);
              inspect(RAMIFIED_PRIME);
            }}
            tone="rose"
          >
            Show p = 23
          </ActionButton>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              goTyped();
            }}
          >
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Go to the first prime from
              <input
                type="number"
                inputMode="numeric"
                min={2}
                max={RANDOM_LIMIT}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="e.g. 4096"
                className="h-8 w-24 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              />
            </label>
            <ActionButton onClick={goTyped}>Go</ActionButton>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat
            value={`${formatCount(tally.agree)} of ${formatCount(tally.checked)}`}
            label={`primes below ${formatCount(GRID_LIMIT)} checked so far agree (23 set aside)`}
            tone="emerald"
            alarming={tally.agree !== tally.checked}
          />
          <DemoStat value={`${tally.threeRoots} (${pct(tally.threeRoots)})`} label="three roots, a(p) = 2" />
          <DemoStat value={`${tally.oneRoot} (${pct(tally.oneRoot)})`} label="one root, a(p) = 0" />
          <DemoStat value={`${tally.noRoots} (${pct(tally.noRoots)})`} label="no roots, a(p) = −1" />
          <DemoStat
            value={beyond.checked ? `${beyond.agree} of ${beyond.checked}` : '—'}
            label={`primes above ${formatCount(GRID_LIMIT)} tried, agreeing`}
            tone="emerald"
            alarming={beyond.agree !== beyond.checked}
          />
        </div>

        {row.ramified ? (
          <DemoCallout tone="rose">
            23 is the one prime set aside: it divides the discriminant −23 of the cubic, and modulo 23 two of the three
            roots collide ({doubleRoots.join(', ')} is a double root). The law is stated for every other prime. Here
            the cubic has {row.rootCount} distinct roots and a(23) = {formatSigned(row.a)}.
          </DemoCallout>
        ) : complete ? (
          <DemoCallout tone="emerald">
            {formatCount(tally.agree)} of {formatCount(tally.checked)} primes agree: for every prime below{' '}
            {formatCount(GRID_LIMIT)} other than 23, counting roots by trial and reading a coefficient of the product
            give the same number. The three kinds of prime turn up in proportions close to 1 : 3 : 2.
          </DemoCallout>
        ) : (
          <DemoCallout tone={row.agree ? 'emerald' : 'rose'}>
            At p = {formatCount(p)} the cubic has {row.rootCount === 0 ? 'no roots' : row.rootCount === 1 ? 'one root' : `${row.rootCount} roots`}
            , so N − 1 = {formatSigned(row.rootCount - 1)}; the coefficient of <Power exp={p} /> in the product is{' '}
            {formatSigned(row.a)}. {row.agree ? 'The two sides agree.' : 'The two sides differ.'}
            {tally.checked < total && ' Press Play to check every prime on the map.'}
          </DemoCallout>
        )}
        <DemoNote>
          Amber is the arithmetic side: every residue is tried in x³ − x − 1, and each root is shown with the multiple
          of p it produces. Sky is the automorphic side: one coefficient of the multiplied-out product. The map has
          one cell per prime below {formatCount(GRID_LIMIT)}, in order, turning emerald when the two sides agree
          (pale for three roots, mid for one, dark for none) and rose for the ramified prime 23. A mismatch would
          show rose too. Primes above {formatCount(GRID_LIMIT)} are off the map; their coefficient is computed on
          the spot from the two pentagonal series.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

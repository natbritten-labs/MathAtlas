'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import {
  centred,
  congruenceApplies,
  congruenceFormula,
  createTauModJob,
  cubicRootCount,
  getTauCongruence,
  glOrder,
  summariseTally,
  tallyTau,
} from '@/lib/langlands/galois-reps';
import { formatBig } from '@/lib/langlands/hecke';
import { useTau } from '../Hecke/useTau';
import { INK, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { drawTallyMaps, formatCount, formatSigned, percent } from './shared';

/**
 * Ramanujan's τ(n) modulo ℓ. For the six exceptional primes a simple formula
 * predicts τ(n) mod ℓ, and the demo checks it value by value: τ reduced from
 * the product q ∏ (1 − qⁿ)²⁴ (sky) against the formula (white), and for
 * ℓ = 23 against the number of roots of x³ − x − 1 (amber). For an ordinary
 * prime such as 11 or 13 there is no formula, and the pairs
 * (τ(p), p¹¹) mod ℓ spread over every cell as matrices of GL₂(F_ℓ) do.
 */

const TAU_N = 60000;
const GRID_PRIME_LIMIT = 30000;
const GRID_ALL = 3000;
const GRID_HEIGHT = 230;
const MAP_HEIGHT = 320;
const EXCEPTIONAL = [2, 3, 5, 7, 23, 691] as const;
const ORDINARY = [11, 13] as const;
const MAP_ELLS = [3, 5, 7, 11, 13];
const TABLE_ROWS = 12;

type View = 'primes' | 'all' | 'map';

const tauModCache = new Map<number, Int32Array>();

/** τ(n) mod m for n ≤ TAU_N, multiplied out in slices of a few milliseconds and kept for the page. */
function useTauMod(m: number): { values: Int32Array | null; progress: number } {
  const [state, setState] = useState<{ m: number; values: Int32Array | null; progress: number }>({
    m,
    values: tauModCache.get(m) ?? null,
    progress: tauModCache.has(m) ? 1 : 0,
  });
  useEffect(() => {
    const ready = tauModCache.get(m);
    if (ready) {
      setState({ m, values: ready, progress: 1 });
      return;
    }
    const job = createTauModJob(TAU_N, m);
    let id = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      if (job.step(8)) {
        const values = job.result();
        tauModCache.set(m, values);
        setState({ m, values, progress: 1 });
        return;
      }
      setState({ m, values: null, progress: job.progress() });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [m]);
  return state.m === m ? state : { values: tauModCache.get(m) ?? null, progress: 0 };
}

interface GridLayout {
  cell: number;
  cols: number;
  rows: number;
  ox: number;
  oy: number;
}

function gridLayout(count: number, width: number, height: number): GridLayout {
  const pad = 8;
  for (let cell = 18; cell >= 3; cell--) {
    const cols = Math.floor((width - 2 * pad) / cell);
    if (cols < 1) continue;
    const rows = Math.ceil(count / cols);
    if (rows * cell <= height - 2 * pad) {
      return { cell, cols, rows, ox: (width - cols * cell) / 2, oy: (height - rows * cell) / 2 };
    }
  }
  const cols = Math.max(1, Math.floor((width - 2 * pad) / 3));
  return { cell: 3, cols, rows: Math.ceil(count / cols), ox: pad, oy: pad };
}

const SUBSCRIPT_ELL: Record<number, string> = { 3: '₃', 5: '₅', 7: '₇', 11: '₁₁', 13: '₁₃' };

export function Congruences() {
  const [ell, setEll] = useState<number>(691);
  const [view, setView] = useState<View>('primes');
  const [n, setN] = useState(7);
  const [shown, setShown] = useState<number | null>(null);

  const cg = getTauCongruence(ell);
  const modulus = cg ? cg.modulus : ell;
  const activeView: View = !cg ? 'map' : view === 'map' && !MAP_ELLS.includes(ell) ? 'primes' : view;

  const primes = useMemo(() => primesUpTo(TAU_N), []);
  const gridPrimes = useMemo(() => primes.filter((p) => p < GRID_PRIME_LIMIT), [primes]);
  const { tau: exact } = useTau();
  const { values: tauMod, progress } = useTauMod(modulus);
  const formula = useMemo(() => (cg ? congruenceFormula(cg, GRID_PRIME_LIMIT) : null), [cg]);

  const items = useMemo(
    () => (activeView === 'all' ? Array.from({ length: GRID_ALL }, (_, i) => i + 1) : gridPrimes),
    [activeView, gridPrimes],
  );
  const indexOf = useMemo(() => new Map(items.map((v, i) => [v, i])), [items]);
  const selected = indexOf.has(n) ? n : items[Math.min(3, items.length - 1)];
  const selectedIndex = indexOf.get(selected) ?? 0;

  /** −1 not covered by the congruence, 0 differ, 1 agree; null while τ is still being multiplied out. */
  const status = (k: number): -1 | 0 | 1 | null => {
    if (!cg || !formula) return -1;
    if (!congruenceApplies(cg, k)) return -1;
    if (!tauMod) return null;
    return tauMod[k] === formula[k] ? 1 : 0;
  };

  const counts = useMemo(() => {
    let agree = 0;
    let checked = 0;
    if (cg && formula && tauMod) {
      for (const k of items) {
        if (!congruenceApplies(cg, k)) continue;
        checked++;
        if (tauMod[k] === formula[k]) agree++;
      }
    }
    return { agree, checked };
  }, [cg, formula, tauMod, items]);

  const gridRef = useCanvas(
    (ctx, width, height) => {
      if (activeView === 'map') return;
      const g = gridLayout(items.length, width, height);
      const inset = g.cell >= 7 ? 1 : 0.5;
      for (let i = 0; i < items.length; i++) {
        const k = items[i];
        const s = status(k);
        let colour = 'rgba(148, 163, 184, 0.13)';
        if (s === 0) colour = INK.bad;
        else if (s === 1) {
          colour = '#10b981';
          if (ell === 23 && tauMod) {
            const r = centred(tauMod[k], 23);
            colour = r === 2 ? '#a7f3d0' : r === 0 ? '#10b981' : r === -1 ? '#047857' : '#059669';
          }
        } else if (s === -1) colour = 'rgba(148, 163, 184, 0.3)';
        ctx.fillStyle = colour;
        ctx.fillRect(g.ox + (i % g.cols) * g.cell + inset / 2, g.oy + Math.floor(i / g.cols) * g.cell + inset / 2, g.cell - inset, g.cell - inset);
      }
      const x = g.ox + (selectedIndex % g.cols) * g.cell;
      const y = g.oy + Math.floor(selectedIndex / g.cols) * g.cell;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1.5, y - 1.5, g.cell + 3, g.cell + 3);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 3, y - 3, g.cell + 6, g.cell + 6);
    },
    [activeView, items, tauMod, formula, selectedIndex, ell],
  );

  const onGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const g = gridLayout(items.length, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const col = Math.max(0, Math.min(g.cols - 1, Math.floor((px - g.ox) / g.cell)));
    const row = Math.max(0, Math.min(g.rows - 1, Math.floor((py - g.oy) / g.cell)));
    setN(items[Math.min(items.length - 1, row * g.cols + col)]);
  };

  // The matrix map: (τ(p) mod ℓ, p¹¹ mod ℓ) over primes.
  const mapPrimes = shown === null ? primes : primes.slice(0, shown);
  const tally = useMemo(
    () => (activeView === 'map' && tauMod ? tallyTau(tauMod, ell, mapPrimes) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeView, tauMod, ell, shown, primes],
  );
  const summary = useMemo(() => (tally ? summariseTally(tally) : null), [tally]);
  useAnimationLoop((dt) => {
    setShown((s) => {
      if (s === null) return null;
      const next = s + Math.max(1, Math.round(dt * (primes.length / 4)));
      return next >= primes.length ? null : next;
    });
  }, shown !== null && activeView === 'map');

  const mapRef = useCanvas(
    (ctx, width, height) => {
      if (!tally) return;
      drawTallyMaps(ctx, width, height, {
        tally,
        colour: INK.automorphic,
        observedTitle: 'Primes: (τ(p), p¹¹) modulo ℓ',
        predictedTitle: `All of GL₂(F${SUBSCRIPT_ELL[ell] ?? ''})`,
      });
    },
    [tally, ell],
  );

  const residue = (value: number) => (ell === 23 ? formatSigned(centred(value, 23)) : String(value));
  const tauResidue = tauMod ? tauMod[selected] : null;
  const formulaResidue = formula ? formula[selected] : null;
  const applies = cg ? congruenceApplies(cg, selected) : false;
  const isPrimeSelected = activeView === 'primes';
  const roots = ell === 23 && isPrimeSelected && selected !== 23 ? cubicRootCount(selected) : null;
  const agrees = applies && tauResidue !== null && formulaResidue !== null && tauResidue === formulaResidue;
  const rootsAgree = roots === null || (tauResidue !== null && centred(tauResidue, 23) === roots - 1);
  const exactText = (k: number) => (!exact ? '…' : k < exact.length ? formatBig(exact[k]) : null);
  const tableItems = items.slice(0, TABLE_ROWS);
  const variable = activeView === 'all' ? 'n' : 'p';

  const formulaAt = (k: number): React.ReactNode => {
    if (!cg) return null;
    if (cg.k === undefined || cg.power === undefined) return <>a({formatCount(k)})</>;
    const sigma = (
      <>
        σ<sub>{cg.k}</sub>({formatCount(k)})
      </>
    );
    if (cg.power === 0) return sigma;
    return (
      <>
        {formatCount(k)}
        {cg.power > 1 && <sup>{cg.power}</sup>} · {sigma}
      </>
    );
  };

  const stepSelected = (delta: number) => {
    const next = Math.max(0, Math.min(items.length - 1, selectedIndex + delta));
    setN(items[next]);
  };

  return (
    <DemoFrame>
      {activeView !== 'map' && cg && (
        <>
          <div
            className={`grid grid-cols-1 gap-3 p-4 ${ell === 23 && roots !== null ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
            style={{ background: INK.background, color: INK.text }}
          >
            <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.automorphicSoft }}>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
                Ramanujan’s τ, from the product
              </div>
              <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-sm">
                τ({formatCount(selected)}) = {exactText(selected) ?? 'a number too long to show'}
              </div>
              <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.automorphic }}>
                {tauResidue === null ? '…' : residue(tauResidue)}
              </div>
              <div className="text-[11px]" style={{ color: INK.dim }}>
                τ({formatCount(selected)}) modulo {cg.modulusLabel}, from q ∏ (1 − q<sup>n</sup>)<sup>24</sup>{' '}
                multiplied out modulo {cg.modulusLabel}
              </div>
            </div>

            <div
              className="min-w-0 rounded-lg border p-3"
              style={{
                borderColor: !applies ? 'rgba(148, 163, 184, 0.25)' : agrees ? INK.match : INK.bad,
                background: !applies ? undefined : agrees ? INK.matchSoft : tauResidue === null ? undefined : INK.badSoft,
              }}
              aria-live="polite"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.truth }}>
                The formula
              </div>
              <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-sm">{formulaAt(selected)}</div>
              <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.truth }}>
                {applies && formulaResidue !== null ? residue(formulaResidue) : '—'}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: !applies ? INK.muted : agrees ? INK.match : INK.bad }}>
                {!applies
                  ? 'the formula is only claimed for odd n'
                  : tauResidue === null
                    ? 'multiplying out…'
                    : agrees
                      ? `agree modulo ${cg.modulusLabel}`
                      : `differ modulo ${cg.modulusLabel}`}
              </div>
            </div>

            {ell === 23 && roots !== null && (
              <div
                className="min-w-0 rounded-lg border p-3"
                style={{ borderColor: rootsAgree ? INK.match : INK.bad, background: rootsAgree ? INK.matchSoft : INK.badSoft }}
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.galois }}>
                  The cubic, counted
                </div>
                <div className="mt-1 font-mono text-sm">x³ − x − 1 modulo {formatCount(selected)}</div>
                <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.galois }}>
                  {roots} {roots === 1 ? 'root' : 'roots'} → {formatSigned(roots - 1)}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: rootsAgree ? INK.match : INK.bad }}>
                  roots − 1 {rootsAgree ? 'agrees too' : 'differs'}
                </div>
              </div>
            )}
          </div>

          <canvas
            ref={gridRef}
            className="block w-full cursor-pointer"
            style={{ height: GRID_HEIGHT }}
            aria-label={
              activeView === 'all'
                ? `Every n from 1 to ${formatCount(GRID_ALL)}, one cell each; ${formatCount(counts.agree)} of ${formatCount(counts.checked)} agree with the formula. Tap a cell to inspect it.`
                : `Every prime below ${formatCount(GRID_PRIME_LIMIT)}, one cell each; ${formatCount(counts.agree)} of ${formatCount(counts.checked)} agree with the formula. Tap a cell to inspect it.`
            }
            onPointerDown={onGrid}
          />

          <div className="overflow-x-auto border-t" style={{ background: INK.background, color: INK.text }}>
            <table className="w-full min-w-[520px] text-right font-mono text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider" style={{ color: INK.muted }}>
                  <th className="px-3 py-1.5 text-left font-medium">{variable}</th>
                  <th className="px-3 py-1.5 font-medium">τ({variable})</th>
                  <th className="px-3 py-1.5 font-medium" style={{ color: INK.automorphic }}>
                    τ mod {cg.modulusLabel}
                  </th>
                  <th className="px-3 py-1.5 font-medium" style={{ color: INK.truth }}>
                    formula mod {cg.modulusLabel}
                  </th>
                  {ell === 23 && activeView === 'primes' && (
                    <th className="px-3 py-1.5 font-medium" style={{ color: INK.galois }}>
                      roots − 1
                    </th>
                  )}
                  <th className="px-3 py-1.5 font-medium">match</th>
                </tr>
              </thead>
              <tbody>
                {tableItems.map((k) => {
                  const s = status(k);
                  const rootCount = ell === 23 && activeView === 'primes' ? (k === 23 ? null : cubicRootCount(k)) : undefined;
                  return (
                    <tr
                      key={k}
                      className="cursor-pointer border-t border-white/5"
                      style={k === selected ? { background: INK.accentSoft } : undefined}
                      onClick={() => setN(k)}
                    >
                      <td className="px-3 py-1 text-left">{k}</td>
                      <td className="px-3 py-1" style={{ color: INK.dim }}>
                        {exactText(k) ?? '…'}
                      </td>
                      <td className="px-3 py-1" style={{ color: INK.automorphic }}>
                        {tauMod ? residue(tauMod[k]) : '…'}
                      </td>
                      <td className="px-3 py-1" style={{ color: INK.truth }}>
                        {s === -1 || !formula ? '—' : residue(formula[k])}
                      </td>
                      {rootCount !== undefined && (
                        <td className="px-3 py-1" style={{ color: INK.galois }}>
                          {rootCount === null ? 'ramified' : formatSigned(rootCount - 1)}
                        </td>
                      )}
                      <td className="px-3 py-1 font-bold" style={{ color: s === 1 ? INK.match : s === 0 ? INK.bad : INK.muted }}>
                        {s === 1 ? '=' : s === 0 ? '≠' : s === -1 ? 'n even' : '…'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeView === 'map' && (
        <canvas
          ref={mapRef}
          className="block w-full"
          style={{ height: MAP_HEIGHT }}
          aria-label={`Two heat-maps for l = ${ell}: the share of primes below ${formatCount(TAU_N)} in each cell of tau of p and p to the eleventh modulo l, and the share of all matrices with that trace and determinant.`}
        />
      )}

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Exceptional ℓ</span>
            <OptionGroup
              aria-label="Exceptional primes"
              options={EXCEPTIONAL.map((value) => ({ value, label: String(value) }))}
              value={ell}
              onValueChange={setEll}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Ordinary ℓ</span>
            <OptionGroup
              aria-label="Ordinary primes"
              options={ORDINARY.map((value) => ({ value, label: String(value), tone: 'cyan' as const }))}
              value={ell}
              onValueChange={setEll}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<View>
            aria-label="What to show"
            options={[
              { value: 'primes', label: 'Primes', disabled: !cg },
              { value: 'all', label: 'Every n', disabled: !cg },
              { value: 'map', label: 'Matrix map', disabled: !MAP_ELLS.includes(ell) },
            ]}
            value={activeView}
            onValueChange={setView}
          />
          {activeView !== 'map' ? (
            <>
              <ActionButton onClick={() => stepSelected(-1)} disabled={selectedIndex === 0}>
                Previous {activeView === 'all' ? 'n' : 'prime'}
              </ActionButton>
              <ActionButton onClick={() => stepSelected(1)} disabled={selectedIndex >= items.length - 1}>
                Next {activeView === 'all' ? 'n' : 'prime'}
              </ActionButton>
            </>
          ) : (
            <ActionButton primary onClick={() => setShown(shown === null ? 0 : null)} disabled={!tauMod}>
              {shown === null ? 'Replay: drop the primes in one by one' : 'Show all'}
            </ActionButton>
          )}
        </div>

        {progress < 1 && (
          <div className="text-xs text-muted-foreground" aria-live="polite">
            Multiplying out the product modulo {cg ? cg.modulusLabel : ell}: {Math.round(100 * progress)}%
          </div>
        )}

        {activeView !== 'map' && cg ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat
              value={tauMod ? `${formatCount(counts.agree)} of ${formatCount(counts.checked)}` : '…'}
              label={
                activeView === 'all'
                  ? `values of n up to ${formatCount(GRID_ALL)} agree with the formula`
                  : `primes below ${formatCount(GRID_PRIME_LIMIT)} agree with the formula`
              }
              tone="emerald"
              alarming={tauMod !== null && counts.agree !== counts.checked}
            />
            <DemoStat value={cg.modulusLabel} label="the modulus checked here" />
            <DemoStat value={cg.image} label={`image of the representation modulo ${ell}`} tone="amber" />
            <DemoStat value={<span className="text-sm">{cg.atPrime}</span>} label="what the formula says at a prime p" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={tally ? formatCount(tally.total) : '…'} label={`primes p ≠ ${ell} tallied`} tone="cyan" />
            <DemoStat
              value={summary ? `${summary.cellsHit} of ${summary.cells}` : '…'}
              label="(trace, determinant) cells hit at least once"
              tone={summary && summary.cellsHit === summary.cells ? 'emerald' : 'rose'}
            />
            <DemoStat value={summary ? percent(summary.maxGap) : '…'} label="largest gap between a cell and its predicted share" />
            <DemoStat value={formatCount(glOrder(ell))} label={`matrices in GL₂ modulo ${ell}`} />
          </div>
        )}

        {!cg && (
          <DemoCallout tone="cyan">
            No formula predicts τ(p) modulo {ell}. Instead the pairs (τ(p), p<sup>11</sup>) land in every cell, in
            the proportions of the matrices of GL₂ modulo {ell} with that trace and determinant: the image of the
            representation is as large as it can be. Compare with ℓ = 5 or 7 on the same map.
          </DemoCallout>
        )}
        {cg && activeView === 'map' && (
          <DemoCallout tone="rose">
            Modulo {ell} only one cell in each column is ever hit. The congruence {cg.atPrime} (mod {ell}) pins the
            trace down once the determinant p<sup>11</sup> is known, so the matrices cannot fill GL₂ modulo {ell}:
            the representation is reducible. Compare with ℓ = 11 or 13.
          </DemoCallout>
        )}
        {cg && activeView !== 'map' && ell === 691 && (
          <DemoCallout tone="emerald">
            Ramanujan’s congruence of 1916: τ(n) ≡ σ<sub>11</sub>(n) modulo 691, the sum of the eleventh powers of
            the divisors of n. At a prime it reads τ(p) ≡ 1 + p<sup>11</sup>: trace = 1 + determinant, the mark of a
            matrix with eigenvalue 1.
          </DemoCallout>
        )}
        {cg && activeView !== 'map' && ell === 23 && (
          <DemoCallout tone="emerald">
            Modulo 23, (1 − q<sup>n</sup>)<sup>23</sup> ≡ 1 − q<sup>23n</sup>, so Ramanujan’s product turns into q ∏
            (1 − q<sup>n</sup>)(1 − q<sup>23n</sup>), the form from A Law Without a Modulus. So τ(p) modulo 23 is 2, 0
            or −1 according to whether x³ − x − 1 has three roots, one or none modulo p. The three shades of emerald
            on the map are those three cases.
          </DemoCallout>
        )}
        {cg && activeView !== 'map' && ell !== 691 && ell !== 23 && (
          <DemoCallout tone="emerald">
            {cg.formula} holds modulo {cg.modulusLabel}
            {cg.modulus !== ell && <>, a power of {ell}</>}. The tests check it for every {cg.oddOnly ? 'odd ' : ''}n
            up to 2,000 and confirm that this formula fails modulo the next power of {ell}. At a prime it reads{' '}
            {cg.atPrime}.{cg.oddOnly && ' Grey cells are even n, where this formula makes no claim.'}
          </DemoCallout>
        )}

        <DemoNote>
          Sky is the automorphic side: τ(n) reduced modulo the chosen number, multiplied out from the product for
          every n up to {formatCount(TAU_N)}. White is the formula, computed from divisors of n alone; amber, for ℓ =
          23, is a count of roots. A cell turns emerald when they agree and would turn rose if they did not. The
          exact value of τ(n) is shown for n up to 3,600. On the matrix map, rows are τ(p) mod ℓ and columns are
          p<sup>11</sup> mod ℓ, the trace and determinant of Frobenius in the representation Deligne attached to Δ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mod, primesUpTo } from '@/lib/langlands/arith';
import { discriminant, getCurve, listPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import {
  createPointCounter,
  extensionCounts,
  extensionField,
  frobeniusPower,
  frobeniusRoot,
  powerSums,
  zetaSeriesFromCounts,
  zetaSeriesRational,
  type PointCounter,
} from '@/lib/langlands/finite-fields';
import { FONT, INK, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { CURVE_OPTIONS, formatBig, formatCount, formatSigned } from './shared';

/**
 * One number, a_p, predicts the point count over every field F_(p^k). The
 * prediction (sky and violet) comes from the two complex roots of
 * T² − a_pT + p; the check (amber) tries every pair (x, y) in F_(p²) and
 * F_(p³). Then both are packed into the zeta function.
 */

const PRIMES = primesUpTo(31);
const MAX_K = 8;
const CUBIC_LIMIT = 13;
const PLANE_HEIGHT = 340;
const MAP_HEIGHT = 120;
const BETA_COLOUR = INK.accent;

function Pow({ base, exp }: { base: React.ReactNode; exp: number }) {
  return (
    <>
      {base}
      {exp !== 1 && <sup>{exp}</sup>}
    </>
  );
}

export function TowerOfFields() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [p, setP] = useState(7);
  const [kSel, setKSel] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [runId, setRunId] = useState(0);
  const [, setVersion] = useState(0);

  const entry = getCurve(curveLabel);
  const E = entry.curve;
  const disc_ = discriminant(E);
  const isGood = (q: number) => mod(disc_, q) !== 0;

  // Prediction: everything below comes from a_p alone.
  const ap = traceOfFrobenius(E, p);
  const predicted = useMemo(() => extensionCounts(p, ap, MAX_K), [p, ap]);
  const sums = useMemo(() => powerSums(p, ap, MAX_K), [p, ap]);
  const alpha = useMemo(() => frobeniusRoot(p, ap), [p, ap]);

  // Brute force: every pair (x, y) over F_p, F_(p²) and, for small p, F_(p³).
  const job = useMemo(() => {
    const ks = p <= CUBIC_LIMIT ? [2, 3] : [2];
    return {
      base: listPoints(E, p).length,
      counters: ks.map((k) => createPointCounter(E, extensionField(p, k))),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [E, p, runId]);
  const pending = job.counters.find((c) => c.xDone < c.field.q);
  const running = playing && pending !== undefined;

  useChunkedLoop(
    (budgetMs) => {
      const counter = job.counters.find((c) => c.xDone < c.field.q);
      if (!counter) return false;
      counter.step(Math.max(1, Math.ceil(counter.field.q / 90)), budgetMs);
      setVersion((v) => v + 1);
      return job.counters.some((c) => c.xDone < c.field.q);
    },
    running,
    { budgetMs: 8, onDone: () => setVersion((v) => v + 1) },
  );

  const counterFor = (k: number): PointCounter | undefined => job.counters.find((c) => c.field.k === k);
  /** The brute-force count over F_(p^k), once it is complete. */
  const measured = (k: number): number | null => {
    if (k === 1) return job.base;
    const c = counterFor(k);
    return c && c.xDone === c.field.q ? c.count : null;
  };
  let measuredUpTo = 1;
  while (measuredUpTo < 3 && measured(measuredUpTo + 1) !== null) measuredUpTo++;
  const allAgree = [1, 2, 3].every((k) => measured(k) === null || BigInt(measured(k) as number) === predicted[k]);

  // The zeta function: one side from the counts, the other from a_p.
  const zeta = useMemo(() => {
    const counts = predicted.slice();
    for (let k = 1; k <= measuredUpTo; k++) counts[k] = BigInt(measured(k) as number);
    let fromCounts: bigint[] | null = null;
    try {
      fromCounts = zetaSeriesFromCounts(counts, MAX_K);
    } catch {
      fromCounts = null;
    }
    return { fromCounts, rational: zetaSeriesRational(p, ap, MAX_K) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [predicted, measuredUpTo, p, ap, job]);

  const select = (nextLabel: string, nextP: number) => {
    const d = discriminant(getCurve(nextLabel).curve);
    const prime = mod(d, nextP) !== 0 ? nextP : (PRIMES.find((q) => q >= 5 && mod(d, q) !== 0) ?? 5);
    setCurveLabel(nextLabel);
    setP(prime);
    setPlaying(true);
  };

  // --- the complex plane ------------------------------------------------------
  const planeRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 6;
      const R = Math.min(width / 2 - 14, height / 2 - 22);
      const radius = (k: number) => (R * k) / MAX_K;
      const at = (k: number, sign: 1 | -1): [number, number] => {
        const z = frobeniusPower(p, ap, k);
        const angle = Math.atan2(sign * z.im, z.re);
        return [cx + radius(k) * Math.cos(angle), cy - radius(k) * Math.sin(angle)];
      };

      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - R - 8, cy);
      ctx.lineTo(cx + R + 8, cy);
      ctx.moveTo(cx, cy - R - 8);
      ctx.lineTo(cx, cy + R + 8);
      ctx.stroke();
      for (let k = 1; k <= MAX_K; k++) {
        ctx.strokeStyle = k === kSel ? INK.truth : INK.grid;
        ctx.lineWidth = k === kSel ? 1.4 : 1;
        ctx.setLineDash(k === kSel ? [5, 4] : []);
        ctx.beginPath();
        ctx.arc(cx, cy, radius(k), 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // The spirals through α, α², α³, … and β, β², β³, …
      for (const sign of [1, -1] as const) {
        ctx.strokeStyle = sign === 1 ? INK.automorphicSoft : INK.accentSoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i <= (MAX_K - 1) * 24; i++) {
          const k = 1 + i / 24;
          const px = cx + radius(k) * Math.cos(k * alpha.angle);
          const py = cy - sign * radius(k) * Math.sin(k * alpha.angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // The chosen power: α^k and β^k are mirror images, so their sum is real.
      const [ax, ay] = at(kSel, 1);
      const [bx, by] = at(kSel, -1);
      ctx.strokeStyle = INK.truth;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, ax, cy, 3.5, INK.truth);

      for (let k = 1; k <= MAX_K; k++) {
        const [x1, y1] = at(k, 1);
        const [x2, y2] = at(k, -1);
        const big = k === kSel;
        disc(ctx, x2, y2, big ? 6 : 3.5, BETA_COLOUR);
        disc(ctx, x1, y1, big ? 6 : 3.5, INK.automorphic);
        if (big || k === 1) {
          const right = x1 < cx;
          label(ctx, k === 1 ? 'α' : `α^${k}`, x1 + (right ? -9 : 9), y1 - 9, INK.automorphic, right ? 'right' : 'left', `700 ${FONT}`);
          label(ctx, k === 1 ? 'β' : `β^${k}`, x2 + (right ? -9 : 9), y2 + 10, BETA_COLOUR, right ? 'right' : 'left', `700 ${FONT}`);
        }
      }
      label(ctx, `circle k has radius ${p}^(k/2)`, 10, 14, INK.dim);
      label(ctx, `α^${kSel} + β^${kSel} = ${formatBig(sums[kSel])}`, 10, height - 14, INK.truth);
      label(ctx, 'real axis', cx + R + 6, cy - 10, INK.dim, 'right');
    },
    [p, ap, kSel, alpha, sums],
  );

  // --- the brute-force scan ---------------------------------------------------
  const shown = pending ?? counterFor(kSel === 3 ? 3 : 2) ?? job.counters[0];
  const mapRef = useCanvas(
    (ctx, width, height) => {
      const { q, k } = shown.field;
      const cols = k === 2 ? p : p * p;
      const rows = q / cols;
      const cell = Math.min(22, (width - 16) / cols, (height - 12) / rows);
      const ox = (width - cols * cell) / 2;
      const oy = (height - rows * cell) / 2;
      const gap = cell > 5 ? 1 : 0;
      for (let x = 0; x < q; x++) {
        const px = ox + (x % cols) * cell;
        const py = oy + (rows - 1 - Math.floor(x / cols)) * cell;
        if (x >= shown.xDone) ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
        else if (shown.perX[x] === 0) ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
        else if (shown.perX[x] === 1) ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
        else ctx.fillStyle = INK.galois;
        ctx.fillRect(px, py, cell - gap, cell - gap);
      }
      // The first p cells are the values of x that already lie in F_p.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox - 1.5, oy + (rows - 1) * cell - 1.5, p * cell + 3 - gap, cell + 3 - gap);
    },
    [shown, shown.xDone, p],
  );

  const alphaText = `${formatSigned(ap / 2)} + ${(Math.sqrt(4 * p - ap * ap) / 2).toFixed(3)}i`;
  const selMeasured = measured(kSel);
  const selCounter = counterFor(kSel);
  const bigPow = (k: number) => {
    let out = BigInt(1);
    for (let i = 0; i < k; i++) out *= BigInt(p);
    return out;
  };
  const fieldSize = (k: number) => formatBig(bigPow(k));

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <div>
          <div className="px-4 pt-3 text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
            Prediction from a<sub>p</sub> alone
          </div>
          <canvas
            ref={planeRef}
            className="block w-full"
            style={{ height: PLANE_HEIGHT }}
            aria-label={`The complex plane, with the two roots alpha and beta of T squared minus ${ap} T plus ${p} and their powers up to the eighth on circles of growing radius.`}
          />
        </div>
        <div className="min-w-0 p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.galois }}>
            Brute force: try every pair (x, y)
          </div>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse font-mono text-xs">
              <thead>
                <tr className="text-left" style={{ color: INK.dim }}>
                  <th className="px-2 py-1 font-normal">k</th>
                  <th className="px-2 py-1 text-right font-normal">field size</th>
                  <th className="px-2 py-1 text-right font-normal" style={{ color: INK.automorphic }}>
                    predicted
                  </th>
                  <th className="px-2 py-1 text-right font-normal" style={{ color: INK.galois }}>
                    counted
                  </th>
                  <th className="px-2 py-1 font-normal" />
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: MAX_K }, (_, i) => i + 1).map((k) => {
                  const m = measured(k);
                  const c = counterFor(k);
                  const agree = m !== null && BigInt(m) === predicted[k];
                  return (
                    <tr
                      key={k}
                      onClick={() => setKSel(k)}
                      className="cursor-pointer border-t"
                      style={{
                        borderColor: INK.grid,
                        background: k === kSel ? 'rgba(167, 139, 250, 0.16)' : undefined,
                      }}
                    >
                      <td className="px-2 py-1">{k}</td>
                      <td className="whitespace-nowrap px-2 py-1 text-right" style={{ color: INK.dim }}>
                        <Pow base={p} exp={k} />
                        {k > 1 && <> = {fieldSize(k)}</>}
                      </td>
                      <td className="px-2 py-1 text-right" style={{ color: INK.automorphic }}>
                        {formatBig(predicted[k])}
                      </td>
                      <td className="whitespace-nowrap px-2 py-1 text-right" style={{ color: INK.galois }}>
                        {m !== null
                          ? formatCount(m)
                          : c
                            ? c.xDone > 0
                              ? `${formatCount(c.count)}…`
                              : 'waiting'
                            : '—'}
                      </td>
                      <td
                        className="whitespace-nowrap px-2 py-1 font-sans font-semibold"
                        style={{ color: m === null ? INK.muted : agree ? INK.match : INK.bad }}
                      >
                        {m !== null ? (agree ? 'agree' : 'differ') : c ? `${Math.floor((100 * c.xDone) / c.field.q)}%` : 'too big'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 text-[11px]" style={{ color: INK.dim }}>
            Scanning the field with <Pow base={p} exp={shown.field.k} /> = {formatCount(shown.field.q)} elements: one
            cell per value of x, {formatCount(shown.pairsTried)} of {formatCount(shown.field.q * shown.field.q)} pairs
            tried
          </div>
          <div
            className="mt-1 h-1.5 w-full overflow-hidden rounded-full"
            style={{ background: 'rgba(148, 163, 184, 0.18)' }}
            role="progressbar"
            aria-label="Progress of the brute-force count"
            aria-valuemin={0}
            aria-valuemax={shown.field.q}
            aria-valuenow={shown.xDone}
          >
            <div className="h-full" style={{ width: `${(100 * shown.xDone) / shown.field.q}%`, background: INK.galois }} />
          </div>
          <canvas
            ref={mapRef}
            className="mt-2 block w-full"
            style={{ height: MAP_HEIGHT }}
            aria-label={`One cell for each of the ${shown.field.q} values of x in the field, coloured by how many values of y solve the equation: none, one or two.`}
          />
        </div>
      </div>

      <DemoControls>
        <OptionGroup aria-label="Curve" options={CURVE_OPTIONS} value={curveLabel} onValueChange={(v) => select(v, p)} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Prime p</span>
          <OptionGroup
            aria-label="Prime"
            options={PRIMES.map((q) => ({ value: q, label: String(q), disabled: !isGood(q) }))}
            value={p}
            onValueChange={(v) => select(curveLabel, v)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setPlaying((s) => !s)} disabled={pending === undefined}>
            {pending === undefined ? 'Count finished' : running ? 'Pause' : 'Play the brute-force count'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunId((r) => r + 1);
              setPlaying(false);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider
          label="Which field: the power k"
          value={kSel}
          displayValue={`k = ${kSel}`}
          min={1}
          max={MAX_K}
          onValueChange={(v) => setKSel(Math.round(v))}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatSigned(ap)} label={`a_p for p = ${p}: the only input to the prediction`} tone="amber" />
          <DemoStat value={alphaText} label="α, a root of T² − a_pT + p (β is its mirror image)" tone="cyan" />
          <DemoStat value={Math.hypot(alpha.re, alpha.im).toFixed(4)} label={`|α| = |β|, and √${p} = ${Math.sqrt(p).toFixed(4)}`} tone="cyan" />
          <DemoStat
            value={`${measuredUpTo} of ${job.counters.length + 1}`}
            label={allAgree ? 'brute-force counts finished, each equal to the prediction' : 'brute-force counts finished; one differs from the prediction'}
            tone="emerald"
            alarming={!allAgree}
          />
        </div>

        <DemoCallout tone={selMeasured === null ? undefined : BigInt(selMeasured) === predicted[kSel] ? 'emerald' : 'rose'}>
          Over the field with <Pow base={p} exp={kSel} /> elements the prediction is <Pow base={p} exp={kSel} /> + 1 −
          (<Pow base="α" exp={kSel} /> + <Pow base="β" exp={kSel} />) = {fieldSize(kSel)} + 1 −{' '}
          {sums[kSel] < BigInt(0) ? `(${formatBig(sums[kSel])})` : formatBig(sums[kSel])} = {formatBig(predicted[kSel])}{' '}
          points.{' '}
          {selMeasured !== null ? (
            <>
              Trying all {kSel === 1 ? formatCount(p * p) : formatCount((selCounter?.field.q ?? p) ** 2)} pairs (x, y)
              and adding the point at infinity gives {formatCount(selMeasured)}.{' '}
              {BigInt(selMeasured) === predicted[kSel] ? 'The two agree.' : 'The two differ.'}
            </>
          ) : selCounter ? (
            <>The brute-force count for this field has not finished: press Play.</>
          ) : (
            <>
              A brute-force check would have to try {formatBig(bigPow(2 * kSel))}{' '}
              pairs, so this demo stops at {p <= CUBIC_LIMIT ? 'k = 3' : `k = 2 for primes above ${CUBIC_LIMIT}`} and
              leaves the rest as prediction.
            </>
          )}
        </DemoCallout>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            The zeta function, as a power series in T: the coefficient of T<sup>n</sup> for n = 0 to {MAX_K}
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full border-collapse font-mono text-xs">
              <thead>
                <tr className="text-right text-muted-foreground">
                  <th className="px-2 py-1 text-left font-sans font-normal">n</th>
                  {zeta.rational.map((_, n) => (
                    <th key={n} className="px-2 py-1 font-normal">
                      {n}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t text-right">
                  <td className="whitespace-nowrap px-2 py-1 text-left font-sans" style={{ color: INK.galois }}>
                    exp(Σ N<sub>k</sub>T<sup>k</sup>/k)
                  </td>
                  {zeta.rational.map((_, n) => (
                    <td
                      key={n}
                      className="whitespace-nowrap px-2 py-1"
                      style={{ color: INK.galois, opacity: n <= measuredUpTo ? 1 : 0.45 }}
                    >
                      {zeta.fromCounts ? formatBig(zeta.fromCounts[n]) : '—'}
                    </td>
                  ))}
                </tr>
                <tr className="border-t text-right">
                  <td className="whitespace-nowrap px-2 py-1 text-left font-sans" style={{ color: INK.automorphic }}>
                    (1 − a<sub>p</sub>T + pT²) / ((1 − T)(1 − pT))
                  </td>
                  {zeta.rational.map((z, n) => (
                    <td key={n} className="whitespace-nowrap px-2 py-1" style={{ color: INK.automorphic }}>
                      {formatBig(z)}
                    </td>
                  ))}
                </tr>
                <tr className="border-t text-right">
                  <td className="px-2 py-1 text-left font-sans text-muted-foreground">equal?</td>
                  {zeta.rational.map((z, n) => {
                    const equal = zeta.fromCounts !== null && zeta.fromCounts[n] === z;
                    return (
                      <td
                        key={n}
                        className="px-2 py-1 font-bold"
                        style={{ color: equal ? INK.match : INK.bad, opacity: n <= measuredUpTo ? 1 : 0.45 }}
                      >
                        {equal ? '=' : '≠'}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <DemoNote>
          Sky and violet are the prediction: α and β are the two roots of T² − a<sub>p</sub>T + p, and their k-th
          powers sit on a circle of radius p<sup>k/2</sup>, which is drawn here with evenly spaced circles because
          the true radii grow too fast to fit. Amber is the check, which never looks at α: the field with p
          <sup>k</sup> elements is built as polynomials modulo an irreducible one, and every pair (x, y) is tried in
          the equation. In the scan, each cell is a value of x, bright when two values of y work, dim for one, grey
          for none; the violet box marks the p values of x that were already in the original field. In the zeta
          table, the bright amber coefficients use only counts that were made by brute force (the coefficient of T
          <sup>n</sup> needs N<sub>1</sub> to N<sub>n</sub>); the faded ones borrow predicted counts, so their
          agreement is algebra rather than evidence.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { primesUpTo } from '@/lib/langlands/arith';
import { getCurve, traceOfFrobenius } from '@/lib/langlands/elliptic';
import {
  type GridPoint,
  type Matrix2,
  applyMatrix,
  frobeniusClass,
  glOrder,
  isUnramified,
  onStableLine,
  representativeMatrix,
  summariseTally,
  tallyCurve,
  threeDivisionPolynomial,
  threeTorsionCheck,
  twoDivisionPolynomial,
  twoTorsionCheck,
} from '@/lib/langlands/galois-reps';
import { patternLabel, polyToString } from '@/lib/langlands/polymod';
import { INK, disc, useCanvas, useChunkedLoop } from '../shared/canvas';
import { MatrixDisplay, drawTallyMaps, formatCount, formatSigned, percent, quadraticFactorisation } from './shared';

/**
 * Frobenius at p acts on the ℓ-torsion points by a 2 × 2 matrix modulo ℓ with
 * trace a_p and determinant p. Top: one prime, with a_p counted (amber), the
 * characteristic polynomial, and for ℓ = 2 and 3 a second computation through
 * the division polynomial. Bottom: every prime up to 50,000 dropped into its
 * (trace, determinant) cell, beside the shares in the whole of GL₂(F_ℓ).
 */

const LIMIT = 50000;
const WARM_UP = 1500;
const SLIDER_PRIMES = 303; // the primes below 2,000
const MAP_HEIGHT = 300;
const CURVE_LABELS = ['37a', '11a', '14a', '32a'] as const;
const ELLS = [2, 3, 5, 7] as const;

interface TraceCache {
  traces: Int32Array;
  done: number;
}

const CYCLE_WORDS = {
  identity: 'fixes all three points of order 2 (the identity)',
  transposition: 'fixes one point of order 2 and swaps the other two (a transposition)',
  'three-cycle': 'cycles the three points of order 2 (a 3-cycle)',
} as const;

/** The plane F_ℓ² with an arrow from every vector to its image under m. */
function drawAction(ctx: CanvasRenderingContext2D, width: number, height: number, m: Matrix2 | null, ell: number) {
  const pad = ell <= 3 ? 34 : 18;
  const size = Math.min(width, height) - 2 * pad;
  const ox = (width - size) / 2;
  const oy = (height - size) / 2;
  const step = size / (ell - 1);
  const at = ([i, j]: GridPoint): [number, number] => [ox + i * step, oy + size - j * step];
  const all: GridPoint[] = [];
  for (let i = 0; i < ell; i++) for (let j = 0; j < ell; j++) all.push([i, j]);
  if (m) {
    for (const v of all) {
      if (v[0] === 0 && v[1] === 0) continue;
      const w = applyMatrix(m, v, ell);
      const stable = onStableLine(m, v, ell);
      const colour = stable ? INK.match : INK.galois;
      const [x0, y0] = at(v);
      const [x1, y1] = at(w);
      if (w[0] === v[0] && w[1] === v[1]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x0, y0, 8, 0, 2 * Math.PI);
        ctx.stroke();
        continue;
      }
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const bow = Math.min(14, len * 0.18);
      const cx = (x0 + x1) / 2 - (dy / len) * bow;
      const cy = (y0 + y1) / 2 + (dx / len) * bow;
      ctx.save();
      ctx.globalAlpha = stable ? 0.9 : ell > 5 ? 0.4 : 0.6;
      ctx.strokeStyle = colour;
      ctx.fillStyle = colour;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      const angle = Math.atan2(y1 - cy, x1 - cx);
      const tx = x1 - 5 * Math.cos(angle);
      const ty = y1 - 5 * Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 6 * Math.cos(angle - 0.45), ty - 6 * Math.sin(angle - 0.45));
      ctx.lineTo(tx - 6 * Math.cos(angle + 0.45), ty - 6 * Math.sin(angle + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  for (const v of all) {
    const [x, y] = at(v);
    const origin = v[0] === 0 && v[1] === 0;
    disc(ctx, x, y, origin ? 4.5 : 3.5, origin ? INK.truth : m && onStableLine(m, v, ell) ? INK.match : INK.galois);
  }
}

export function FrobeniusMatrices() {
  const primes = useMemo(() => primesUpTo(LIMIT), []);
  const [curveLabel, setCurveLabel] = useState<string>('37a');
  const [ell, setEll] = useState<number>(3);
  const [index, setIndex] = useState(3); // p = 7
  const [playing, setPlaying] = useState(false);
  const [version, setVersion] = useState(0);

  const cachesRef = useRef(new Map<string, TraceCache>());
  const E = getCurve(curveLabel).curve;
  const entry = getCurve(curveLabel);

  /** a_p for this curve at the primes done so far; the first few hundred are counted straight away. */
  const cacheFor = (labelName: string): TraceCache => {
    let cache = cachesRef.current.get(labelName);
    if (!cache) {
      cache = { traces: new Int32Array(primes.length), done: 0 };
      const curve = getCurve(labelName).curve;
      while (cache.done < primes.length && primes[cache.done] <= WARM_UP) {
        cache.traces[cache.done] = traceOfFrobenius(curve, primes[cache.done]);
        cache.done++;
      }
      cachesRef.current.set(labelName, cache);
    }
    return cache;
  };
  const cache = cacheFor(curveLabel);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (cache.done < primes.length && performance.now() - start < budgetMs) {
        cache.traces[cache.done] = traceOfFrobenius(E, primes[cache.done]);
        cache.done++;
      }
      setVersion((v) => v + 1);
      return cache.done < primes.length;
    },
    playing,
    { budgetMs: 8, onDone: () => setPlaying(false) },
  );

  const complete = cache.done >= primes.length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tally = useMemo(() => tallyCurve(E, ell, primes.slice(0, cache.done), cache.traces), [E, ell, primes, cache, version]);
  const summary = useMemo(() => summariseTally(tally), [tally]);

  const p = primes[index];
  const good = isUnramified(E, p, ell);
  const ap = useMemo(
    () => (index < cache.done ? cache.traces[index] : traceOfFrobenius(E, p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [E, p, index, cache, version],
  );
  const frob = useMemo(() => frobeniusClass(E, p, ell, ap), [E, p, ell, ap]);
  const check2 = useMemo(() => (ell === 2 && good ? twoTorsionCheck(E, p, ap) : null), [E, p, ell, ap, good]);
  const check3 = useMemo(() => (ell === 3 && good ? threeTorsionCheck(E, p, ap) : null), [E, p, ell, ap, good]);
  const scalar = check3 !== null && check3.kind === 'double' && check3.roots === 4;
  const matrix = useMemo(
    () => (good ? representativeMatrix(ell, frob.trace, frob.det, scalar) : null),
    [good, ell, frob.trace, frob.det, scalar],
  );

  const actionRef = useCanvas((ctx, width, height) => drawAction(ctx, width, height, matrix, ell), [matrix, ell]);
  const mapRef = useCanvas(
    (ctx, width, height) =>
      drawTallyMaps(ctx, width, height, {
        tally,
        colour: INK.galois,
        observedTitle: 'Primes counted so far',
        predictedTitle: `All of GL₂(F${ell === 2 ? '₂' : ell === 3 ? '₃' : ell === 5 ? '₅' : '₇'})`,
        highlight: good ? [frob.trace, frob.det] : null,
      }),
    [tally, good, frob.trace, frob.det],
  );

  const reducedPoly = polyToString([frob.det, (ell - frob.trace) % ell, 1]);
  const enough = tally.total >= 40 * summary.cells;
  const matches = summary.cellsHit === summary.cells && summary.totalVariation < 0.15;
  const stop = () => setPlaying(false);
  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(primes.length - 1, next)));
  };

  const special: React.ReactNode = (() => {
    if (curveLabel === '37a') {
      return (
        <>
          For 37a the two maps agree for every ℓ. By a theorem of Serre the matrices of this curve fill the whole of
          GL₂(F<sub>ℓ</sub>) for every prime ℓ, and Chebotarev’s theorem then says each matrix is hit equally often.
        </>
      );
    }
    if (curveLabel === '11a' && ell === 5) {
      return (
        <>
          Only one cell in each column is ever hit: the one with trace ≡ 1 + determinant. The curve 11a has a
          rational point of order 5, which Frobenius cannot move, so every matrix has eigenvalue 1 and a
          <sub>p</sub> ≡ 1 + p (mod 5) at every good prime.
        </>
      );
    }
    if (curveLabel === '14a' && ell === 2) {
      return (
        <>
          The trace is always 0: 14a has a rational point of order 2, so Frobenius never cycles the three points of
          order 2, and a<sub>p</sub> is even at every good prime.
        </>
      );
    }
    if (curveLabel === '14a' && ell === 3) {
      return (
        <>
          Only cells with trace ≡ 1 + determinant are hit: 14a has a rational point of order 3 (and one of order 2,
          making a point of order 6), so every Frobenius matrix modulo 3 has eigenvalue 1.
        </>
      );
    }
    if (curveLabel === '32a') {
      return (
        <>
          32a has complex multiplication: a<sub>p</sub> = 0 for every prime p ≡ 3 (mod 4), so the trace-0 row is
          far too full and the matrices fill only a small subgroup of GL₂(F<sub>ℓ</sub>), for every ℓ.
        </>
      );
    }
    return null;
  })();

  return (
    <DemoFrame>
      <div
        className="grid grid-cols-1 gap-3 p-4 lg:grid-cols-3"
        style={{ background: INK.background, color: INK.text }}
      >
        {/* counting */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.galoisSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.galois }}>
            Count points modulo {formatCount(p)}
          </div>
          <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-sm">{entry.equation}</div>
          <div className="mt-2 text-xs" style={{ color: INK.dim }}>
            {formatCount(p + 1 - ap)} points modulo {formatCount(p)}, counting the point at infinity
          </div>
          <div className="mt-2 font-mono text-2xl font-bold" style={{ color: INK.galois }}>
            a<sub>{formatCount(p)}</sub> = {formatSigned(ap)}
          </div>
          <div className="text-[11px]" style={{ color: INK.dim }}>
            = {formatCount(p)} + 1 − {formatCount(p + 1 - ap)}
          </div>
          {good ? (
            <div className="mt-3 space-y-1 font-mono text-xs" style={{ color: INK.dim }}>
              <div>
                trace ≡ a<sub>p</sub> ≡ <span style={{ color: INK.galois }}>{frob.trace}</span> (mod {ell})
              </div>
              <div>
                determinant ≡ p ≡ <span style={{ color: INK.galois }}>{frob.det}</span> (mod {ell})
              </div>
            </div>
          ) : (
            <div className="mt-3 text-xs" style={{ color: INK.bad }}>
              {p === ell
                ? `p = ℓ = ${ell}: Frobenius at p has no well-defined matrix modulo ${ell}. This prime is set aside.`
                : `${p} divides the discriminant of the curve (bad reduction). This prime is set aside.`}
            </div>
          )}
        </div>

        {/* the matrix */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.accentSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.accent }}>
            Frobenius acting on the points of order {ell}
          </div>
          {good && matrix ? (
            <>
              <div className="mt-1 font-mono text-sm">
                x² − a<sub>p</sub>x + p ≡ {reducedPoly}
              </div>
              <div className="font-mono text-sm" style={{ color: INK.dim }}>
                {frob.kind === 'irreducible' ? `irreducible modulo ${ell}` : `= ${quadraticFactorisation(frob.eigenvalues)} modulo ${ell}`}
              </div>
              <div className="mt-2 flex items-center gap-3">
                <canvas
                  ref={actionRef}
                  className="block shrink-0 rounded-md"
                  style={{ width: 150, height: 150 }}
                  aria-label={`The ${ell} by ${ell} grid of points of order dividing ${ell}, with an arrow from each point to where the matrix sends it.`}
                />
                <div className="min-w-0 text-xs" style={{ color: INK.dim }}>
                  <MatrixDisplay
                    colour={INK.accent}
                    m={[
                      [matrix[0][0], matrix[0][1]],
                      [matrix[1][0], matrix[1][1]],
                    ]}
                  />
                  <div className="mt-2">
                    one of the {frob.matrices} matrices, out of {formatCount(glOrder(ell))}, with this trace and
                    determinant
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <canvas ref={actionRef} className="hidden" />
              <div className="mt-2 text-xs" style={{ color: INK.dim }}>
                No matrix is attached to this prime for this ℓ. Step to another prime.
              </div>
            </>
          )}
        </div>

        {/* the independent check */}
        <div
          className="min-w-0 rounded-lg border p-3"
          style={{
            borderColor: check2 || check3 ? ((check2 ?? check3)!.agree ? INK.match : INK.bad) : 'rgba(148, 163, 184, 0.25)',
            background: check2 || check3 ? ((check2 ?? check3)!.agree ? INK.matchSoft : INK.badSoft) : undefined,
          }}
          aria-live="polite"
        >
          <div
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: check2 || check3 ? INK.match : INK.muted }}
          >
            A second computation
          </div>
          {check2 && (
            <div className="mt-1 space-y-1.5 text-xs">
              <div className="overflow-x-auto whitespace-nowrap font-mono">ψ₂² = {polyToString(twoDivisionPolynomial(E))}</div>
              <div>
                Modulo {formatCount(p)} it factors with degrees{' '}
                <span className="font-mono font-bold">{patternLabel(check2.degrees)}</span>, so Frobenius{' '}
                {CYCLE_WORDS[check2.cycle]}.
              </div>
              <div>
                In GL₂(F₂) that permutation has trace{' '}
                <span className="font-mono font-bold">{check2.traceFromCycle}</span>, so a<sub>p</sub> must be{' '}
                {check2.traceFromCycle === 1 ? 'odd' : 'even'}.
              </div>
              <div className="font-mono text-sm font-bold" style={{ color: check2.agree ? INK.match : INK.bad }}>
                a<sub>p</sub> = {formatSigned(ap)} is {check2.traceFromCount === 1 ? 'odd' : 'even'}:{' '}
                {check2.agree ? 'agree' : 'differ'}
              </div>
            </div>
          )}
          {check3 && (
            <div className="mt-1 space-y-1.5 text-xs">
              <div className="overflow-x-auto whitespace-nowrap font-mono">ψ₃ = {polyToString(threeDivisionPolynomial(E))}</div>
              <div>
                Modulo {formatCount(p)} it has{' '}
                <span className="font-mono font-bold">
                  {check3.roots} {check3.roots === 1 ? 'root' : 'roots'}
                </span>
                : Frobenius keeps {check3.roots} of the four lines through the origin in place.
              </div>
              <div>
                The matrix side predicts{' '}
                <span className="font-mono font-bold">{check3.allowed.join(' or ')}</span>{' '}
                {check3.kind === 'split'
                  ? '(two different eigenvalues)'
                  : check3.kind === 'irreducible'
                    ? '(no eigenvalue modulo 3)'
                    : '(a repeated eigenvalue)'}
                .
              </div>
              <div className="font-mono text-sm font-bold" style={{ color: check3.agree ? INK.match : INK.bad }}>
                {check3.roots} {check3.agree ? 'is allowed: agree' : 'is not allowed: differ'}
              </div>
            </div>
          )}
          {!check2 && !check3 && (
            <div className="mt-1 text-xs" style={{ color: INK.dim }}>
              {good
                ? `For ℓ = ${ell} the division polynomial has degree ${(ell * ell - 1) / 2}, and no separate check is shown. Choose ℓ = 2 or 3 to see the points of order ℓ confirm the matrix.`
                : 'Nothing to check at a prime that is set aside.'}
            </div>
          )}
        </div>
      </div>

      <canvas
        ref={mapRef}
        className="block w-full"
        style={{ height: MAP_HEIGHT }}
        aria-label={`Two heat-maps for l = ${ell}: the share of ${formatCount(tally.total)} primes in each trace and determinant cell, and the share of all matrices. ${summary.cellsHit} of ${summary.cells} cells have been hit.`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Curve</span>
            <OptionGroup
              aria-label="Elliptic curve"
              options={CURVE_LABELS.map((value) => ({ value, label: value }))}
              value={curveLabel}
              onValueChange={(value) => {
                stop();
                setCurveLabel(value);
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">ℓ</span>
            <OptionGroup
              aria-label="The prime l"
              options={ELLS.map((value) => ({ value, label: String(value) }))}
              value={ell}
              onValueChange={setEll}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Prime p"
            value={Math.min(index, SLIDER_PRIMES - 1)}
            displayValue={formatCount(p)}
            min={0}
            max={SLIDER_PRIMES - 1}
            onValueChange={go}
          />
          <ActionButton onClick={() => go(index - 1)} disabled={index === 0}>
            Previous prime
          </ActionButton>
          <ActionButton onClick={() => go(index + 1)} disabled={index >= primes.length - 1}>
            Next prime
          </ActionButton>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => setPlaying((s) => !s)} disabled={complete}>
            {playing ? 'Pause' : complete ? 'All primes counted' : `Play: count every prime below ${formatCount(LIMIT)}`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              stop();
              cachesRef.current.delete(curveLabel);
              setVersion((v) => v + 1);
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={formatCount(tally.total)}
            label={`good primes tallied, up to ${formatCount(primes[Math.max(0, cache.done - 1)])}`}
            tone="amber"
          />
          <DemoStat
            value={`${summary.cellsHit} of ${summary.cells}`}
            label="(trace, determinant) cells hit at least once"
            tone={summary.cellsHit === summary.cells ? 'emerald' : 'rose'}
          />
          <DemoStat value={percent(summary.maxGap)} label="largest gap between a cell and its predicted share" />
          <DemoStat
            value={good ? `${frob.matrices} / ${formatCount(glOrder(ell))}` : '—'}
            label={`matrices sharing the trace and determinant of Frobenius at ${formatCount(p)}`}
            tone="violet"
          />
        </div>

        <DemoCallout tone={!enough ? 'violet' : matches ? 'emerald' : 'rose'}>
          {!enough ? (
            <>
              {formatCount(tally.total)} primes so far, spread over {summary.cells} cells. Press Play to count more
              and let the pattern settle.{special && <> {special}</>}
            </>
          ) : matches ? (
            <>
              The two maps agree: every cell is hit, and no cell is more than {percent(summary.maxGap)} from its
              share of GL₂(F<sub>ℓ</sub>). {special ?? 'The primes behave like matrices drawn evenly from the whole group.'}
            </>
          ) : (
            <>
              The two maps do not agree: {summary.cellsHit} of {summary.cells} cells are hit, and one cell is{' '}
              {percent(summary.maxGap)} away from its share.{' '}
              {special ?? 'The matrices of this curve do not fill the whole group.'}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Amber is the arithmetic side: a<sub>p</sub> comes from counting points, and each prime is dropped into the
          cell for (a<sub>p</sub> mod ℓ, p mod ℓ). The white map is the share of all invertible 2 × 2 matrices modulo ℓ with that trace
          and determinant; rose outlines mark cells no prime has reached. The small grid shows one matrix with the
          right trace and determinant moving the ℓ² points of order dividing ℓ, with lines it preserves in emerald.
          Frobenius is only determined up to a change of basis, so the grid shows a representative, not the matrix
          itself. The violet outline on the maps is the prime selected above.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

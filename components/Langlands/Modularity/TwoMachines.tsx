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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { factorize, isPrime, mod } from '@/lib/langlands/arith';
import { CURVES, type Curve, discriminant, getCurve, listPoints, reductionType } from '@/lib/langlands/elliptic';
import { arithmeticSide, factorsUntilSettled } from '@/lib/langlands/modularity';
import { type EtaFactor, etaPartialProducts, etaQuotient } from '@/lib/langlands/qseries';
import {
  FONT,
  INK,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  superscript,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { formatCount, formatSigned } from './format';

/**
 * Two machines that never talk to each other. The amber one counts the points
 * of an elliptic curve modulo p. The sky one multiplies out an infinite
 * product and reads off the coefficient of q^p. A comparator in the middle
 * lights emerald when the two numbers are the same.
 */

const DETAIL_LIMIT = 61;
const SWEEP_LIMIT = 10000;
const CANVAS_HEIGHT = 250;
const START = 13;
const PER_FRAME = 24;
const LEDGER_ROWS = 60;

const ETA_CURVES = CURVES.filter((c) => c.eta);

interface Row {
  n: number;
  arith: number;
  form: number;
  agree: boolean;
  bad: boolean;
}

interface Session {
  side: ReturnType<typeof arithmeticSide>;
  seen: Map<number, Row>;
  ledger: Row[];
  checked: number;
  agree: number;
  cursor: number;
}

/** q ∏ (1 − qⁿ)²(1 − q¹¹ⁿ)² for [[1, 2], [11, 2]]. */
function productString(eta: readonly EtaFactor[]): string {
  const shift = eta.reduce((acc, [d, r]) => acc + d * r, 0) / 24;
  const lead = shift === 1 ? 'q' : `q${superscript(shift)}`;
  return `${lead} ∏ ${eta
    .map(([d, r]) => `(1 − q${d === 1 ? '' : superscript(d)}ⁿ)${r === 1 ? '' : superscript(r)}`)
    .join('')}`;
}

/** The affine singular point of the curve modulo p, if there is one. */
function singularPoint(E: Curve, p: number): { x: number; y: number } | null {
  for (let x = 0; x < p; x++) {
    for (let y = 0; y < p; y++) {
      const f = mod(y * y + E.a1 * x * y + E.a3 * y - (x * x * x + E.a2 * x * x + E.a4 * x + E.a6), p);
      const fx = mod(E.a1 * y - (3 * x * x + 2 * E.a2 * x + E.a4), p);
      const fy = mod(2 * y + E.a1 * x + E.a3, p);
      if (f === 0 && fx === 0 && fy === 0) return { x, y };
    }
  }
  return null;
}

/** How a(n) for composite n is assembled from the a(p). */
function recipe(n: number, disc: number): string[] {
  const factors = factorize(n);
  if (factors.length > 1) {
    const parts = factors.map(([p, e]) => p ** e);
    return [`a(${n}) = ${parts.map((v) => `a(${v})`).join(' · ')}`, 'coprime parts multiply'];
  }
  const [p, k] = factors[0];
  if (mod(disc, p) === 0) return [`a(${n}) = a(${p})${superscript(k)}`, `${p} is a bad prime: powers of a(${p})`];
  const prev2 = k === 2 ? '1' : `a(${p ** (k - 2)})`;
  return [`a(${n}) = a(${p}) · a(${p ** (k - 1)}) − ${p} · ${prev2}`, 'a power of a good prime'];
}

function tileColours(v: number): { fill: string; text: string } {
  if (v === 0) return { fill: 'rgba(148, 163, 184, 0.10)', text: 'rgba(226, 232, 240, 0.5)' };
  if (v > 0) return { fill: v >= 2 ? '#e0f2fe' : '#0ea5e9', text: '#04121f' };
  return { fill: v <= -2 ? '#082f49' : '#0c4a6e', text: '#bae6fd' };
}

export function TwoMachines() {
  const [curveLabel, setCurveLabel] = useState('11a');
  const [composite, setComposite] = useState(false);
  const [n, setN] = useState(START);
  const [animating, setAnimating] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [view, setView] = useState<'detail' | 'sweep'>('detail');
  const [resetKey, setResetKey] = useState(0);
  const [, setTick] = useState(0);
  const progressRef = useRef(1);

  const entry = getCurve(curveLabel);
  const E = entry.curve;
  const eta = entry.eta!;
  const disc = useMemo(() => discriminant(E), [E]);

  // Everything that accumulates lives in one object, replaced on reset.
  const session = useMemo<Session>(() => {
    const side = arithmeticSide(E, disc, SWEEP_LIMIT);
    side.advanceTo(DETAIL_LIMIT);
    return { side, seen: new Map(), ledger: [], checked: 0, agree: 0, cursor: 1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [E, disc, composite, resetKey]);

  const formRef = useRef<{ label: string; series: Float64Array } | null>(null);
  const formSeries = () => {
    if (!formRef.current || formRef.current.label !== curveLabel) {
      formRef.current = { label: curveLabel, series: etaQuotient(eta, SWEEP_LIMIT) };
    }
    return formRef.current.series;
  };

  const prime = isPrime(n);
  const steps = factorsUntilSettled(eta, n);
  const frames = useMemo(() => etaPartialProducts(eta, n, steps), [eta, n, steps]);
  const points = useMemo(() => (prime ? listPoints(E, n).filter((P) => P !== null) : []), [E, n, prime]);
  const bad = prime && mod(disc, n) === 0;
  const singular = useMemo(() => (bad ? singularPoint(E, n) : null), [E, n, bad]);
  const smallestD = Math.min(...eta.map(([d]) => d));

  const record = (session_: Session, k: number, arith: number, form: number) => {
    if (session_.seen.has(k)) return;
    const row: Row = { n: k, arith, form, agree: arith === form, bad: isPrime(k) && mod(disc, k) === 0 };
    session_.seen.set(k, row);
    session_.ledger.push(row);
    if (session_.ledger.length > LEDGER_ROWS) session_.ledger.shift();
    session_.checked++;
    if (row.agree) session_.agree++;
  };

  // The number on show when a session starts is already finished: log it.
  useEffect(() => {
    if (progressRef.current >= 1) {
      record(session, n, session.side.values[n], frames[frames.length - 1][n]);
      setTick((t) => t + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useAnimationLoop((dt) => {
    const duration = 0.9 + n / 40;
    progressRef.current = Math.min(1, progressRef.current + Math.max(0, dt) / duration);
    if (progressRef.current >= 1) {
      record(session, n, session.side.values[n], frames[frames.length - 1][n]);
      setAnimating(false);
    }
    setTick((t) => t + 1);
  }, animating);

  const allowed = (k: number) => k >= 2 && (composite || isPrime(k));
  const total = useMemo(() => {
    let count = 0;
    for (let k = 2; k <= SWEEP_LIMIT; k++) if (composite || isPrime(k)) count++;
    return count;
  }, [composite]);

  useChunkedLoop(
    () => {
      const series = formSeries();
      let done = 0;
      while (done < PER_FRAME && session.cursor < SWEEP_LIMIT) {
        const k = ++session.cursor;
        session.side.advanceTo(k);
        done++;
        if (!allowed(k)) continue;
        record(session, k, session.side.values[k], series[k]);
      }
      setTick((t) => t + 1);
      return session.cursor < SWEEP_LIMIT;
    },
    sweeping,
    { onDone: () => setSweeping(false) },
  );

  const show = (k: number, animate: boolean) => {
    setSweeping(false);
    setView('detail');
    setN(k);
    progressRef.current = animate ? 0 : 1;
    setAnimating(animate);
    if (!animate) setTick((t) => t + 1);
  };

  const neighbour = (direction: 1 | -1) => {
    for (let k = n + direction; k >= 2 && k <= DETAIL_LIMIT; k += direction) if (allowed(k)) return k;
    return null;
  };
  const next = neighbour(1);
  const previous = neighbour(-1);

  const reset = () => {
    setSweeping(false);
    setAnimating(false);
    setView('detail');
    progressRef.current = 1;
    setN(START);
    setResetKey((k) => k + 1);
  };

  const chooseCurve = (value: string) => {
    setSweeping(false);
    setAnimating(false);
    setView('detail');
    progressRef.current = 1;
    setCurveLabel(value);
  };

  const toggleComposite = (on: boolean) => {
    setSweeping(false);
    setAnimating(false);
    setView('detail');
    progressRef.current = 1;
    if (!on && !isPrime(n)) setN(START);
    setComposite(on);
  };

  const progress = progressRef.current;
  const finished = progress >= 1;
  const scanned = prime ? Math.min(n, Math.floor(progress * 1.15 * n)) : 0;
  const frameIndex = Math.min(steps, Math.floor(progress * 1.15 * (steps + 1)));
  const frame = frames[frameIndex];
  const pointsSoFar = finished ? points.length : points.filter((P) => P!.x < scanned).length;
  const arithValue = session.side.values[n];
  const formValue = frames[frames.length - 1][n];
  const agree = arithValue === formValue;
  const shift = eta.reduce((acc, [d, r]) => acc + d * r, 0) / 24;
  const lockedUpTo = frameIndex * smallestD + shift;
  const sweepView = view === 'sweep';
  const complete = session.checked >= total;

  const leftRef = useCanvas(
    (ctx, width, height) => {
      if (sweepView) {
        drawScatter(ctx, width, height, session.side.values, session.cursor, composite, INK.galois);
        return;
      }
      if (!prime) {
        const [line, why] = recipe(n, disc);
        label(ctx, line, width / 2, height / 2 - 12, INK.galois, 'center', '15px ui-monospace, SFMono-Regular, Menlo, monospace');
        label(ctx, why, width / 2, height / 2 + 14, INK.dim, 'center');
        label(ctx, 'no new counting: built from the primes', width / 2, height - 16, INK.muted, 'center');
        return;
      }
      const pad = 12;
      const size = Math.min(width, height) - 2 * pad;
      const cell = size / n;
      const ox = (width - size) / 2;
      const oy = (height - size) / 2;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(ox, oy, size, size);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.07)';
      ctx.fillRect(ox, oy, scanned * cell, size);
      if (cell >= 5) {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          ctx.moveTo(ox + i * cell, oy);
          ctx.lineTo(ox + i * cell, oy + size);
          ctx.moveTo(ox, oy + i * cell);
          ctx.lineTo(ox + size, oy + i * cell);
        }
        ctx.stroke();
      }
      if (!finished && scanned < n) {
        ctx.fillStyle = INK.accentSoft;
        ctx.fillRect(ox + scanned * cell, oy, cell, size);
      }
      const inset = cell >= 6 ? 1 : 0;
      for (const P of points) {
        if (!P || (!finished && P.x >= scanned)) continue;
        const isSingular = singular !== null && P.x === singular.x && P.y === singular.y;
        ctx.fillStyle = isSingular ? INK.bad : INK.galois;
        ctx.fillRect(ox + P.x * cell + inset, oy + (n - 1 - P.y) * cell + inset, cell - 2 * inset, cell - 2 * inset);
      }
      if (singular && (finished || singular.x < scanned)) {
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox + (singular.x + 0.5) * cell, oy + (n - 0.5 - singular.y) * cell, Math.max(7, cell), 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.font = FONT;
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('x →', ox + size / 2, oy + size + 1);
    },
    [sweepView, n, prime, scanned, finished, points, singular, composite, session, session.cursor, disc],
  );

  const rightRef = useCanvas(
    (ctx, width, height) => {
      if (sweepView) {
        drawScatter(ctx, width, height, formSeries(), session.cursor, composite, INK.automorphic);
        return;
      }
      const pad = 8;
      let tile = 34;
      let cols = 1;
      for (; tile >= 14; tile--) {
        cols = Math.max(1, Math.floor((width - 2 * pad) / tile));
        if (Math.ceil(n / cols) * tile <= height - 2 * pad) break;
      }
      const rows = Math.ceil(n / cols);
      const ox = (width - cols * tile) / 2;
      const oy = (height - rows * tile) / 2;
      ctx.textAlign = 'center';
      for (let k = 1; k <= n; k++) {
        const x = ox + ((k - 1) % cols) * tile;
        const y = oy + Math.floor((k - 1) / cols) * tile;
        const v = frame[k];
        const locked = k <= lockedUpTo || finished;
        const colours = tileColours(v);
        ctx.globalAlpha = locked ? 1 : 0.45;
        ctx.fillStyle = colours.fill;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        ctx.fillStyle = colours.text;
        if (tile >= 20) {
          ctx.font = `bold ${tile >= 28 ? 12 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textBaseline = 'middle';
          ctx.fillText(formatSigned(v), x + tile / 2, y + tile / 2 + (tile >= 26 ? 4 : 0));
        }
        if (tile >= 26) {
          ctx.font = '8px ui-sans-serif, system-ui, sans-serif';
          ctx.textBaseline = 'top';
          ctx.fillText(`q${superscript(k)}`, x + tile / 2, y + 3);
        }
        ctx.globalAlpha = 1;
        if (k === n) {
          ctx.strokeStyle = locked ? INK.automorphic : INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, tile, tile);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(x - 2, y - 2, tile + 4, tile + 4);
        }
      }
    },
    [sweepView, n, frame, lockedUpTo, finished, composite, session, session.cursor],
  );

  const verdictColour = !finished ? INK.muted : !agree ? INK.bad : bad ? INK.bad : INK.match;
  const verdictFill = !finished ? 'transparent' : !agree || bad ? INK.badSoft : INK.matchSoft;
  const chips: number[] = [];
  for (let k = 2; k <= DETAIL_LIMIT; k++) if (allowed(k)) chips.push(k);
  const recent = session.ledger.slice(-12).reverse();
  const kind = reductionType(E, prime ? n : 2);
  const noun = composite ? 'numbers' : 'primes';

  return (
    <DemoFrame>
      <div
        className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
        style={{ background: INK.background, color: INK.text }}
      >
        {/* the arithmetic machine */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.galoisSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.galois }}>
            Machine 1: count points
          </div>
          <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-sm">
            {entry.equation}
            {!sweepView && prime && <span style={{ color: INK.dim }}> (mod {n})</span>}
          </div>
          <canvas
            ref={leftRef}
            className="mt-2 block w-full"
            style={{ height: CANVAS_HEIGHT }}
            aria-label={
              sweepView
                ? 'Every value from the point counts so far, plotted against n.'
                : prime
                  ? `The ${n} by ${n} grid of pairs x, y modulo ${n}; the ${points.length} solutions of the curve equation are lit.`
                  : `How a(${n}) is built from the values at primes.`
            }
          />
          {sweepView ? (
            <div className="mt-2 text-xs" style={{ color: INK.dim }}>
              Each amber dot is one value from counting points, up to n = {formatCount(session.cursor)}.
            </div>
          ) : prime ? (
            <>
              <div className="mt-2 font-mono text-xs" style={{ color: INK.dim }}>
                {pointsSoFar} on the grid + 1 at infinity{finished ? '' : ' so far'}
              </div>
              <div className="mt-1 font-mono text-lg font-bold" style={{ color: INK.galois }}>
                {finished ? (
                  <>
                    N<sub>{n}</sub> = {points.length + 1}, so a<sub>{n}</sub> = {n} + 1 − {points.length + 1} ={' '}
                    {formatSigned(arithValue)}
                  </>
                ) : (
                  <>
                    N<sub>{n}</sub> = {pointsSoFar + 1} …
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="mt-2 font-mono text-lg font-bold" style={{ color: INK.galois }}>
              a({n}) = {formatSigned(arithValue)}
            </div>
          )}
        </div>

        {/* the comparator */}
        <div
          className="flex flex-row items-center justify-center gap-3 rounded-lg border px-4 py-2 md:w-28 md:flex-col md:gap-1"
          style={{ borderColor: sweepView ? INK.match : verdictColour, background: sweepView ? INK.matchSoft : verdictFill }}
          aria-live="polite"
        >
          {sweepView ? (
            <>
              <div className="text-center font-mono text-lg font-bold" style={{ color: session.agree === session.checked ? INK.match : INK.bad }}>
                {formatCount(session.agree)}
              </div>
              <div className="text-center text-[11px]" style={{ color: INK.dim }}>
                of {formatCount(session.checked)} {noun} agree
              </div>
            </>
          ) : (
            <>
              <div className="text-center font-mono text-sm" style={{ color: INK.galois }}>
                {finished ? formatSigned(arithValue) : '…'}
              </div>
              <div className="text-xl font-bold" style={{ color: verdictColour }}>
                {!finished ? '?' : agree ? '=' : '≠'}
              </div>
              <div className="text-center font-mono text-sm" style={{ color: INK.automorphic }}>
                {finished ? formatSigned(formValue) : '…'}
              </div>
              <div className="text-center text-[11px] font-semibold uppercase tracking-wider" style={{ color: verdictColour }}>
                {!finished ? 'running' : !agree ? 'differ' : bad ? 'bad prime, agree' : 'agree'}
              </div>
            </>
          )}
        </div>

        {/* the automorphic machine */}
        <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: INK.automorphicSoft }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: INK.automorphic }}>
            Machine 2: multiply out
          </div>
          <div className="mt-1 overflow-x-auto whitespace-nowrap font-mono text-sm">
            {productString(eta)} <span style={{ color: INK.dim }}>= {entry.etaLabel}</span>
          </div>
          <canvas
            ref={rightRef}
            className="mt-2 block w-full"
            style={{ height: CANVAS_HEIGHT }}
            aria-label={
              sweepView
                ? 'Every coefficient of the product so far, plotted against n.'
                : `Coefficients of q to the 1 up to q to the ${n} after multiplying out ${frameIndex} factors of the product.`
            }
          />
          {sweepView ? (
            <div className="mt-2 text-xs" style={{ color: INK.dim }}>
              Each sky dot is one coefficient of the product, up to n = {formatCount(session.cursor)}.
            </div>
          ) : (
            <>
              <div className="mt-2 font-mono text-xs" style={{ color: INK.dim }}>
                brackets multiplied out: n ≤ {frameIndex}
                {finished ? '; nothing later can reach this tile' : ''}
              </div>
              <div className="mt-1 font-mono text-lg font-bold" style={{ color: INK.automorphic }}>
                coefficient of q<sup>{n}</sup> = {formatSigned(finished ? formValue : frame[n])}
                {finished ? '' : ' …'}
              </div>
            </>
          )}
        </div>
      </div>

      {/* the conveyor */}
      <div className="overflow-x-auto border-t px-3 py-2" style={{ background: INK.background }}>
        <div className="flex w-max items-center gap-1" role="group" aria-label={`Choose a ${composite ? 'number' : 'prime'} to feed to both machines`}>
          {chips.map((k) => {
            const row = session.seen.get(k);
            const current = k === n && !sweepView;
            const colour = !row ? INK.muted : !row.agree || row.bad ? INK.bad : INK.match;
            return (
              <button
                key={k}
                type="button"
                onClick={() => show(k, true)}
                aria-pressed={current}
                className="h-7 min-w-7 rounded px-1 font-mono text-xs"
                style={{
                  color: current ? '#0a0a1a' : colour,
                  background: current ? INK.accent : 'rgba(148, 163, 184, 0.10)',
                  border: `1px solid ${current ? INK.accent : colour}`,
                }}
              >
                {k}
              </button>
            );
          })}
          <span className="pl-2 font-mono text-xs" style={{ color: INK.muted }}>
            … {formatCount(SWEEP_LIMIT)}
          </span>
        </div>
      </div>

      <DemoControls>
        <OptionGroup
          aria-label="Curve and modular form"
          value={curveLabel}
          onValueChange={chooseCurve}
          options={ETA_CURVES.map((c) => ({ value: c.label, label: `Conductor ${c.conductor}` }))}
        />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => next !== null && show(next, true)} disabled={next === null || animating}>
            Step: next {composite ? 'number' : 'prime'}
          </ActionButton>
          <ActionButton onClick={() => previous !== null && show(previous, true)} disabled={previous === null || animating}>
            Previous
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (complete) return;
              setAnimating(false);
              progressRef.current = 1;
              setView('sweep');
              setSweeping((s) => !s);
            }}
            disabled={complete}
          >
            {sweeping ? 'Pause' : complete ? 'All checked' : `Play fast: every ${composite ? 'number' : 'prime'} up to ${formatCount(SWEEP_LIMIT)}`}
          </ActionButton>
          <ToggleButton pressed={composite} onPressedChange={toggleComposite}>
            Composite n too
          </ToggleButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${formatCount(session.agree)} of ${formatCount(session.checked)}`}
            label={`${noun} checked so far agree`}
            tone="emerald"
            alarming={session.agree !== session.checked}
          />
          <DemoStat value={formatCount(total - session.checked)} label={`${noun} up to ${formatCount(SWEEP_LIMIT)} still to check`} />
          <DemoStat value={String(entry.conductor)} label="conductor of the curve = level of the form" />
          <DemoStat
            value={factorize(Math.abs(disc))
              .map(([p]) => p)
              .join(', ')}
            label="bad primes, where the curve is singular modulo p"
            tone="rose"
          />
        </div>

        {recent.length > 0 && (
          <div className="max-h-44 overflow-auto rounded-lg border">
            <table className="w-full min-w-[320px] text-right font-mono text-xs tabular-nums">
              <thead className="sticky top-0 bg-card text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-1.5 text-left font-medium">n</th>
                  <th className="px-3 py-1.5 font-medium">from point counts</th>
                  <th className="px-3 py-1.5 font-medium">from the product</th>
                  <th className="px-3 py-1.5 font-medium">verdict</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.n} className="border-t">
                    <td className="px-3 py-1 text-left">{formatCount(row.n)}</td>
                    <td className="px-3 py-1 text-amber-600 dark:text-amber-400">{formatSigned(row.arith)}</td>
                    <td className="px-3 py-1 text-sky-600 dark:text-sky-400">{formatSigned(row.form)}</td>
                    <td
                      className={
                        !row.agree || row.bad
                          ? 'px-3 py-1 text-rose-600 dark:text-rose-400'
                          : 'px-3 py-1 text-emerald-600 dark:text-emerald-400'
                      }
                    >
                      {!row.agree ? 'differ' : row.bad ? 'bad prime, agree' : 'agree'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {sweepView ? (
          <DemoCallout tone={session.agree === session.checked ? 'emerald' : 'rose'}>
            {complete ? 'Done: ' : ''}
            {formatCount(session.agree)} of {formatCount(session.checked)} {noun} agree
            {complete ? ` — every ${composite ? 'number' : 'prime'} up to ${formatCount(SWEEP_LIMIT)}.` : ' so far.'} The two
            scatter plots are drawn from two separate lists, one from counting points and one from the product, and they
            are the same picture.{!composite && ' The dashed curves are ±2√p, which no point count can pass.'}
          </DemoCallout>
        ) : !finished ? (
          <DemoCallout>
            Machine 1 is sweeping the {n} × {n} grid for solutions modulo {n}. Machine 2 is multiplying out brackets
            until the coefficient of q<sup>{n}</sup> can no longer change.
          </DemoCallout>
        ) : bad ? (
          <DemoCallout tone="rose">
            {n} is a bad prime: modulo {n} the curve has a singular point (ringed in rose) and is no longer an elliptic
            curve. The theorem still prescribes a value there,{' '}
            {kind === 'split multiplicative'
              ? '+1 for a crossing whose two tangent directions exist modulo p'
              : kind === 'non-split multiplicative'
                ? '−1 for a crossing whose two tangent directions do not exist modulo p'
                : '0 for a cusp'}
            , which is what p + 1 − N<sub>p</sub> gives when the singular point is counted once. The product gives{' '}
            {formatSigned(formValue)}: {agree ? 'they agree here too.' : 'they differ.'}
          </DemoCallout>
        ) : prime ? (
          <DemoCallout tone={agree ? 'emerald' : 'rose'}>
            Modulo {n} the curve has {points.length + 1} points, so a<sub>{n}</sub> = {formatSigned(arithValue)}. The
            coefficient of q<sup>{n}</sup> in the product is {formatSigned(formValue)}.{' '}
            {agree ? 'Two unrelated computations, one number.' : 'The two sides differ.'}
          </DemoCallout>
        ) : (
          <DemoCallout tone={agree ? 'emerald' : 'rose'}>
            {n} is composite, so machine 1 does no new counting: it combines the values at primes by the rule shown,
            giving {formatSigned(arithValue)}. Machine 2 knows nothing of that rule and simply reads the coefficient of q
            <sup>{n}</sup>: {formatSigned(formValue)}. {agree ? 'They agree.' : 'They differ.'}
          </DemoCallout>
        )}
        <DemoNote>
          Amber is the arithmetic side: each lit cell is a pair (x, y) satisfying the curve equation modulo p, found by
          trying all p² pairs. Sky is the automorphic side: each tile is a coefficient of the product, pale while later
          brackets can still change it. The strip of numbers is the conveyor; tap one to send it through both machines.
          Emerald means the two outputs are equal, rose marks a bad prime (or would mark a mismatch). Only a few
          curves have a form this simple; for most, the form exists but has no product formula.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** a(n) against n for everything computed so far, with the Hasse bound for primes. */
function drawScatter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  values: ArrayLike<number>,
  cursor: number,
  composite: boolean,
  colour: string,
) {
  const yMax = composite ? 400 : 200;
  const plot = makePlot(width, height, [0, SWEEP_LIMIT], [-yMax, yMax], { left: 40, right: 10, top: 10, bottom: 24 });
  drawAxes(ctx, plot, [0, 5000, 10000], [-yMax, -yMax / 2, 0, yMax / 2, yMax], {
    fmtX: (v) => formatCount(v),
    fmtY: (v) => formatSigned(v),
  });
  if (!composite) {
    const upper: [number, number][] = [];
    const lower: [number, number][] = [];
    for (let x = 0; x <= SWEEP_LIMIT; x += 50) {
      upper.push([x, 2 * Math.sqrt(x)]);
      lower.push([x, -2 * Math.sqrt(x)]);
    }
    drawCurve(ctx, plot, upper, INK.truth, 1, [4, 4]);
    drawCurve(ctx, plot, lower, INK.truth, 1, [4, 4]);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.fillStyle = colour;
  for (let k = 2; k <= cursor; k++) {
    if (!composite && !isPrime(k)) continue;
    ctx.fillRect(plot.x(k) - 0.75, plot.y(values[k]) - 0.75, 1.5, 1.5);
  }
  ctx.restore();
}

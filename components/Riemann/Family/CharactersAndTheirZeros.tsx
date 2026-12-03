'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';
import { complex } from '@/lib/rh/complex';
import {
  Character,
  PrimeRace,
  advancePrimeRace,
  characters,
  conjugateCharacter,
  dirichletL,
  extendLZeroSearch,
  gcd,
  hardyZChi,
  inducingCharacter,
  lZeroCountSmooth,
  lZeroSearchState,
  lZerosSigned,
  makePrimeRace,
  partialSumsAndProducts,
  zerosInBox,
} from '@/lib/rh/l-functions';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline } from '../Explicit/shared';
import { characterName, describeCharacter, formatComplex, phaseColour } from './shared';

/**
 * A modulus, its table of characters, and for the selected character the
 * L-function three ways: as a sum, as a product over primes, and as the real
 * function on the critical line whose sign changes are its zeros.
 */

const MODULI = [3, 4, 5, 7, 8, 9, 11, 12, 13, 15, 16, 20, 24, 30];
/** The zeros are looked for with |t| up to here. */
const T_MAX = 40;
const Z_POINTS = 961;
/** Partial sums and products run to here. */
const SERIES_LIMIT = 100000;
/** Primes are counted in each class up to here. */
const CLASS_LIMIT = 1000000;
const MARGIN = { left: 56, right: 14, top: 18, bottom: 36 };
const CELL = 22;
const LABEL_WIDTH = 46;

interface Row {
  chi: Character;
  zeros: number[] | null;
}

/** Everything computed in slices for one selected character. */
interface LineJob {
  chi: Character;
  z: Float64Array;
  zDone: number;
  rows: Row[];
  rowsDone: number;
  /** The argument-principle count of zeros with 0 < σ < 1, |t| < 40, in eight boxes. */
  boxesDone: number;
  boxCount: number;
  boxTrusted: boolean;
  done: boolean;
}

const BOXES = 8;
const jobs = new Map<string, LineJob>();
const classCounts = new Map<number, PrimeRace>();

function jobFor(chi: Character): LineJob {
  const key = `${chi.q}:${chi.index}`;
  let job = jobs.get(key);
  if (!job) {
    const rows: Row[] = [{ chi: characters(1)[0], zeros: null }];
    for (const other of characters(chi.q)) if (!other.principal) rows.push({ chi: other, zeros: null });
    job = { chi, z: new Float64Array(Z_POINTS), zDone: 0, rows, rowsDone: 0, boxesDone: 0, boxCount: 0, boxTrusted: true, done: false };
    jobs.set(key, job);
  }
  return job;
}

function stepJob(job: LineJob, budgetMs: number): void {
  const start = performance.now();
  const psi = inducingCharacter(job.chi);
  while (!job.done && performance.now() - start < budgetMs) {
    if (job.zDone < Z_POINTS) {
      const to = Math.min(Z_POINTS, job.zDone + 6);
      for (let i = job.zDone; i < to; i++) job.z[i] = hardyZChi(psi, -T_MAX + (2 * T_MAX * i) / (Z_POINTS - 1));
      job.zDone = to;
    } else if (job.rowsDone < job.rows.length) {
      // Zeros above the axis are searched for directly; those below are the mirror images of the conjugate character's.
      const row = job.rows[job.rowsDone];
      const primitive = inducingCharacter(row.chi);
      const conjugate = conjugateCharacter(primitive);
      if (lZeroSearchState(primitive).reached < T_MAX) extendLZeroSearch(primitive, 10);
      else if (lZeroSearchState(conjugate).reached < T_MAX) extendLZeroSearch(conjugate, 10);
      else {
        row.zeros = lZerosSigned(row.chi, T_MAX);
        job.rowsDone++;
      }
    } else if (job.boxesDone < BOXES && psi.q > 1) {
      const height = (2 * T_MAX) / BOXES;
      const tMin = -T_MAX + job.boxesDone * height;
      const count = zerosInBox((s) => dirichletL(psi, s), { sigmaMin: 0, sigmaMax: 1, tMin, tMax: tMin + height });
      job.boxCount += count.count;
      if (count.unresolved) job.boxTrusted = false;
      job.boxesDone++;
    } else job.done = true;
  }
}

function progressOf(job: LineJob): number {
  const boxes = inducingCharacter(job.chi).q > 1 ? BOXES : 0;
  return (job.zDone / Z_POINTS + job.rowsDone + job.boxesDone) / (1 + job.rows.length + boxes);
}

export function CharactersAndTheirZeros() {
  const [q, setQ] = useState(5);
  const [index, setIndex] = useState(1);
  const [s, setS] = useState(1);
  const [part, setPart] = useState<'re' | 'im'>('re');
  const [, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  React.useEffect(() => setMounted(true), []);

  const table = useMemo(() => characters(q), [q]);
  const chi = table[Math.min(index, table.length - 1)];
  const primitive = inducingCharacter(chi);
  const job = useRef<LineJob | null>(null);
  if (mounted) job.current = jobFor(chi);
  const current = job.current;

  let race = classCounts.get(q);
  if (mounted && !race) {
    race = makePrimeRace(q, CLASS_LIMIT, 1);
    classCounts.set(q, race);
  }

  useChunkedLoop(
    (budgetMs) => {
      const r = classCounts.get(q);
      if (r && !r.done) advancePrimeRace(r, budgetMs / 2);
      const j = job.current;
      if (j) stepJob(j, budgetMs / 2);
      setTick((t) => t + 1);
      return !(j?.done && r?.done);
    },
    mounted && !(current?.done && race?.done),
    { budgetMs: 10 },
  );

  // --- The series and the product at a real s -----------------------------------------
  const trace = useMemo(() => partialSumsAndProducts(chi, s, SERIES_LIMIT), [chi, s]);
  const value = useMemo(() => dirichletL(chi, complex(s)), [chi, s]);
  const atOne = useMemo(() => dirichletL(chi, complex(1)), [chi]);
  const last = trace.n.length - 1;
  const sumEnd = { re: trace.sumRe[last], im: trace.sumIm[last] };
  const productEnd = { re: trace.productRe[last], im: trace.productIm[last] };
  const showPart = chi.real ? 're' : part;
  const finite = Number.isFinite(value.re);

  const seriesRef = useCanvas(
    (ctx, width, height) => {
      const sums = showPart === 're' ? trace.sumRe : trace.sumIm;
      const products = showPart === 're' ? trace.productRe : trace.productIm;
      const target = showPart === 're' ? value.re : value.im;
      let lo = finite ? target : Infinity;
      let hi = finite ? target : -Infinity;
      for (let i = 0; i < trace.n.length; i++) {
        if (trace.n[i] < 4) continue;
        lo = Math.min(lo, sums[i], products[i]);
        hi = Math.max(hi, sums[i], products[i]);
      }
      const pad = Math.max(0.02, 0.12 * (hi - lo));
      const plot = makePlot(width, height, [0, Math.log10(SERIES_LIMIT)], [lo - pad, hi + pad], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], niceTicks(lo - pad, hi + pad, 4), {
        xLabel: 'terms up to N, and primes up to N',
        fmtX: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`),
        fmtY: (v) => fixed(v, 2),
      });
      if (finite) drawCurve(ctx, plot, [[0, target], [5, target]], INK.computed, 1.4, [6, 4]);
      const sumPoints: [number, number][] = [];
      const productPoints: [number, number][] = [];
      for (let i = 0; i < trace.n.length; i++) {
        const x = Math.log10(trace.n[i]);
        // Both are step functions of N.
        if (i > 0) {
          sumPoints.push([x, sums[i - 1]]);
          productPoints.push([x, products[i - 1]]);
        }
        sumPoints.push([x, sums[i]]);
        productPoints.push([x, products[i]]);
      }
      drawCurve(ctx, plot, sumPoints, INK.smooth, 1.5);
      drawCurve(ctx, plot, productPoints, INK.prime, 1.5);
      label(ctx, `${showPart === 're' ? 'Re' : 'Im'} L(s, ${characterName(chi)}) at s = ${fixed(s, 2)}`, plot.left + 4, plot.top + 10, INK.dim);
    },
    [trace, value, showPart, finite, chi, s],
  );

  // --- The critical line -----------------------------------------------------------
  const zDone = current?.zDone ?? 0;
  const rowsDone = current?.rowsDone ?? 0;
  const selectedZeros = current?.rows.find((row) => inducingCharacter(row.chi) === primitive)?.zeros ?? null;

  const zRef = useCanvas(
    (ctx, width, height) => {
      let extreme = 1;
      if (current) for (let i = 0; i < zDone; i++) extreme = Math.max(extreme, Math.abs(current.z[i]));
      const plot = makePlot(width, height, [-T_MAX, T_MAX], [-1.08 * extreme, 1.08 * extreme], { ...MARGIN, bottom: 22 });
      drawAxes(ctx, plot, [-40, -30, -20, -10, 0, 10, 20, 30, 40], niceTicks(-extreme, extreme, 4), {
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 0),
      });
      drawCurve(ctx, plot, [[-T_MAX, 0], [T_MAX, 0]], INK.axis, 1);
      hairline(ctx, plot, 0, INK.line, []);
      if (current) {
        const pts: [number, number][] = [];
        for (let i = 0; i < zDone; i++) pts.push([-T_MAX + (2 * T_MAX * i) / (Z_POINTS - 1), current.z[i]]);
        drawCurve(ctx, plot, pts, INK.computed, 1.7);
      }
      if (selectedZeros) for (const g of selectedZeros) disc(ctx, plot.x(g), plot.y(0), 3, INK.zero);
      label(ctx, `Z(t) for ${primitive.q === 1 ? 'ζ' : characterName(chi)}: real, and zero exactly where L(½ + it) is`, plot.left + 4, plot.top + 10, INK.dim);
    },
    [current, zDone, selectedZeros, chi, primitive],
  );

  const rows = current?.rows ?? [];
  const stripHeight = 44 + 17 * Math.max(2, rows.length);
  const stripRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-T_MAX, T_MAX], [0, Math.max(1, rows.length)], { ...MARGIN, top: 8 });
      drawAxes(ctx, plot, [-40, -30, -20, -10, 0, 10, 20, 30, 40], [], {
        xLabel: 'height t on the critical line, s = ½ + it',
        fmtX: (v) => fixed(v, 0),
      });
      hairline(ctx, plot, 0, INK.line, []);
      rows.forEach((row, i) => {
        const y = plot.y(rows.length - i - 0.5);
        const selected = inducingCharacter(row.chi) === primitive;
        if (selected) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(plot.left, y - 7, plot.width, 14);
        }
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.left, y);
        ctx.lineTo(plot.left + plot.width, y);
        ctx.stroke();
        label(ctx, row.chi.q === 1 ? 'ζ' : characterName(row.chi), plot.left - 8, y, selected ? INK.text : INK.dim, 'right');
        if (!row.zeros) return;
        ctx.strokeStyle = INK.zero;
        ctx.lineWidth = 1.6;
        for (const g of row.zeros) {
          const x = plot.x(g);
          ctx.beginPath();
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x, y + 5);
          ctx.stroke();
        }
      });
    },
    [rows, rowsDone, primitive],
  );

  // --- Readouts ----------------------------------------------------------------------
  const firstZero = selectedZeros?.find((g) => g > 0);
  const lowestZero = selectedZeros?.reduce((m, g) => (Math.abs(g) < Math.abs(m) ? g : m), Infinity);
  const onLine = selectedZeros?.length;
  const boxReady = current && primitive.q > 1 && current.boxesDone === BOXES;
  const smoothCount = lZeroCountSmooth(primitive, T_MAX) + lZeroCountSmooth(conjugateCharacter(primitive), T_MAX);
  const units = useMemo(() => Array.from({ length: q }, (_, a) => a).filter((a) => gcd(a, q) === 1), [q]);
  const classMean = race ? units.reduce((sum, a) => sum + race.counts[a], 0) / units.length : 0;

  let story: React.ReactNode;
  if (chi.principal) {
    story = (
      <>
        The principal character is 1 wherever it is not 0, so its L-function is ζ(s) with the Euler factors of the primes
        dividing {q} removed. It has the pole of ζ at s = 1, and in the critical strip it has exactly the zeros of ζ.
      </>
    );
  } else if (q === 4 && s === 1) {
    story = (
      <>
        At s = 1 this sum is 1 − 1/3 + 1/5 − 1/7 + …, Leibniz’s series, and the value is π/4 = {fixed(Math.PI / 4, 6)}.
        Leibniz’s formula for π is a special value of an L-function.
      </>
    );
  } else if (!chi.primitive) {
    story = (
      <>
        This character is not new at modulus {q}: it repeats a character modulo {chi.conductor}, with zeros added at the
        numbers that share a factor with {q}. Its L-function is that character’s with finitely many Euler factors
        removed, so in the critical strip the two have the same zeros.
      </>
    );
  } else if (!chi.real) {
    story = (
      <>
        A complex character: its values run round the unit circle, and Z(t) is not symmetric about t = 0. The zeros below
        the axis are the mirror images of the zeros of the conjugate character, which is another row of the table.
      </>
    );
  } else {
    story = (
      <>
        A real character takes only the values 1, −1 and 0, and its zeros come in mirror-image pairs above and below the
        real axis, as the zeros of ζ do.
      </>
    );
  }

  const tableWidth = LABEL_WIDTH + q * CELL + 6;
  const tableHeight = 20 + table.length * CELL + 4;

  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-xs text-muted-foreground">Modulus q</span>
          <OptionGroup
            aria-label="Modulus"
            options={MODULI.map((m) => ({ value: m, label: String(m) }))}
            value={q}
            onValueChange={(m) => {
              setQ(m);
              setIndex(1);
            }}
          />
        </div>
      </div>
      <div style={{ background: INK.background }}>
        <div className="overflow-x-auto px-2 pt-2">
          <svg
            viewBox={`0 0 ${tableWidth} ${tableHeight}`}
            style={{ minWidth: Math.min(tableWidth, 720), width: '100%', maxWidth: tableWidth * 1.6 }}
            role="group"
            aria-label={`The ${table.length} Dirichlet characters modulo ${q}: one row for each character, one column for each n from 1 to ${q}`}
          >
            {Array.from({ length: q }, (_, i) => i + 1).map((n) => (
              <text key={n} x={LABEL_WIDTH + (n - 0.5) * CELL} y={13} textAnchor="middle" fontSize={9} fill={INK.dim}>
                {n}
              </text>
            ))}
            <text x={LABEL_WIDTH - 8} y={13} textAnchor="end" fontSize={9} fill={INK.dim}>
              n =
            </text>
            {table.map((row, r) => {
              const y = 20 + r * CELL;
              const selected = row.index === chi.index;
              return (
                <g
                  key={row.index}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selected}
                  aria-label={`Character ${row.index}: ${describeCharacter(row)}`}
                  onClick={() => setIndex(row.index)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIndex(row.index);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={1}
                    y={y + 1}
                    width={tableWidth - 2}
                    height={CELL - 2}
                    rx={5}
                    fill={selected ? INK.accentSoft : 'transparent'}
                    stroke={selected ? INK.accent : 'transparent'}
                  />
                  <text x={LABEL_WIDTH - 8} y={y + CELL / 2 + 4} textAnchor="end" fontSize={11} fill={selected ? INK.text : INK.dim}>
                    <SvgMathText>{characterName(row)}</SvgMathText>
                  </text>
                  {Array.from({ length: q }, (_, i) => i + 1).map((n) => {
                    const zero = row.exponent[n % q] < 0;
                    return (
                      <circle
                        key={n}
                        cx={LABEL_WIDTH + (n - 0.5) * CELL}
                        cy={y + CELL / 2}
                        r={zero ? 2.5 : 7.5}
                        fill={zero ? 'rgba(148, 163, 184, 0.3)' : phaseColour(row.re[n % q], row.im[n % q])}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pb-2 pt-1 text-xs" style={{ color: INK.dim }}>
          {(
            [
              ['1', 1, 0],
              ['i', 0, 1],
              ['−1', -1, 0],
              ['−i', 0, -1],
            ] as const
          ).map(([name, re, im]) => (
            <span key={name} className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: phaseColour(re, im) }} />
              {name}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: 'rgba(148, 163, 184, 0.5)' }} />0
          </span>
          <span>Tap a row to select a character.</span>
        </div>
        <canvas
          ref={seriesRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`Partial sums and partial Euler products of the L-function of the selected character at s = ${fixed(s, 2)}, both approaching the computed value ${formatComplex(value)}`}
        />
        <canvas
          ref={zRef}
          className="h-[220px] w-full"
          role="img"
          aria-label={`The real function Z of t on the critical line for the selected character, for t from −40 to 40, with ${onLine ?? 'its'} zeros marked`}
        />
        <canvas
          ref={stripRef}
          className="w-full"
          style={{ height: stripHeight }}
          role="img"
          aria-label={`The zeros on the critical line of zeta and of every character modulo ${q}, on parallel lines, for t from −40 to 40`}
        />
      </div>
      <DemoControls>
        {current && !current.done && (
          <Progress fraction={progressOf(current)} name="Finding zeros">
            finding zeros: {rowsDone} of {rows.length} rows
          </Progress>
        )}
        <p className="text-sm">
          <MathText>{characterName(chi)}</MathText> modulo {q}: {describeCharacter(chi)}.
        </p>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider
            label="s, a real number, in the sum and the product"
            value={s}
            displayValue={`s = ${fixed(s, 2)}`}
            min={1}
            max={3}
            step={0.05}
            onValueChange={setS}
          />
          {!chi.real && (
            <OptionGroup
              aria-label="Which part of the complex value to plot"
              options={[
                { value: 're', label: 'Real part' },
                { value: 'im', label: 'Imaginary part' },
              ]}
              value={part}
              onValueChange={setPart}
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatComplex(value)} label={`L(s, χ) at s = ${fixed(s, 2)}, by Euler–Maclaurin`} tone="emerald" />
          <DemoStat value={formatComplex(sumEnd)} label={`the sum of the first ${grouped(SERIES_LIMIT)} terms`} tone="cyan" />
          <DemoStat value={formatComplex(productEnd)} label={`the product over the primes up to ${grouped(SERIES_LIMIT)}`} tone="amber" />
          <DemoStat
            value={formatComplex(atOne)}
            label={chi.principal ? 'L(1, χ): the pole of ζ' : 'L(1, χ), which is never zero'}
          />
        </div>
        <DemoCallout>{story}</DemoCallout>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            Primes up to {grouped(CLASS_LIMIT)} in each class a modulo {q}
            {race?.done ? ` (an equal share would be ${grouped(classMean)})` : ' (sieving…)'}
          </div>
          <div className="overflow-x-auto">
            <div className="flex gap-2 pb-1">
              {units.map((a) => {
                const count = race ? race.counts[a] : 0;
                const off = Math.round(count - classMean);
                return (
                  <div key={a} className="shrink-0 rounded-md border px-2 py-1 text-center">
                    <div className="text-[10px] text-muted-foreground">a = {a}</div>
                    <div className="font-mono text-sm tabular-nums" style={{ color: INK.prime }}>
                      {grouped(count)}
                    </div>
                    <div className="font-mono text-[10px] tabular-nums text-muted-foreground">
                      {race?.done ? `${off < 0 ? '−' : '+'}${Math.abs(off)}` : '…'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={firstZero !== undefined ? fixed(firstZero, 4) : '…'} label="height of the first zero above the real axis" />
          <DemoStat
            value={lowestZero !== undefined && Number.isFinite(lowestZero) ? fixed(lowestZero, 4) : '…'}
            label="the zero nearest the real axis"
          />
          <DemoStat value={onLine ?? '…'} label={`sign changes of Z with |t| ≤ ${T_MAX}: zeros on the line`} />
          <DemoStat
            value={primitive.q === 1 ? '—' : boxReady ? (current.boxTrusted ? current.boxCount : '?') : '…'}
            label={`zeros with 0 < σ < 1, |t| < ${T_MAX}, counted by the argument principle`}
            alarming={Boolean(boxReady && current.boxTrusted && onLine !== undefined && current.boxCount !== onLine)}
          />
        </div>
        {boxReady && current.boxTrusted && onLine !== undefined && (
          <DemoCallout tone={current.boxCount === onLine ? 'emerald' : 'rose'}>
            {current.boxCount === onLine ? (
              <>
                Two methods agree. The winding of L(s, χ) round the edge of the strip counts {current.boxCount} zeros
                inside it up to height {T_MAX}, and {onLine} sign changes were found on the line Re s = ½. So, as far as
                this double-precision computation can tell, every one of them is on the critical line. The density formula
                predicts about {fixed(smoothCount, 1)}.
              </>
            ) : (
              <>
                The two counts differ ({current.boxCount} in the strip, {onLine} on the line). In double precision that
                most likely means a close pair of sign changes was stepped over.
              </>
            )}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.smooth}>the sum over n ≤ N</Key>
          <Key colour={INK.prime}>the product over primes p ≤ N</Key>
          <Key colour={INK.computed} dashed>
            the value computed directly
          </Key>
          <Key colour={INK.computed}>Z(t)</Key>
          <Key colour={INK.zero}>a zero on the critical line</Key>
        </Legend>
        <DemoNote>
          Each disc in the table is one value χ(n): its colour is its direction on the unit circle, and a small grey dot
          is 0. The first chart adds up χ(n)/n<sup>s</sup> term by term and multiplies 1/(1 − χ(p)/p<sup>s</sup>) prime
          by prime; the dashed line is the value from the Hurwitz zeta function, which needs neither. In the strip at the
          bottom each row is one L-function and each tick one zero, found here by sign changes; the top row is ζ. The
          mean spacing near height t is 2π/ln(q|t|/2π), so larger moduli have lower and denser zeros. A browser
          computation in double precision is evidence, not a proof: rigorous checks use interval arithmetic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

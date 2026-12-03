'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useBoard } from '@/components/Geometry/shared/board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/langlands/arith';
import { cubicLocalSolubility, cubicRealSlice, evalCubic, nearMisses, searchRational, SELMER_CUBIC, type CubicLocal, type Triple } from '@/lib/bsd/descent';
import { INK, useAnimationLoop, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { fmtInt, PLACE_LABEL, sci } from './shared';

/**
 * Selmer's curve 3x³ + 4y³ + 5z³ = 0: soluble over ℝ and modulo every prime
 * power (each tile is a certificate checked live), yet with no rational point.
 * A search over a box finds nothing, and the real slice z = 1 is drawn with the
 * fractions that come nearest to it.
 */

const F = SELMER_CUBIC;
const PRIMES = primesUpTo(50);
const SECONDS_PER_TILE = 0.3;
const VIEW = { xMin: -3.2, xMax: 3.2, yMin: -3, yMax: 3 };
const MAX_DEN = 12;

type Place = 'R' | number;
const PLACES: Place[] = ['R', ...PRIMES];

function cubeTerm(coef: number, v: number): string {
  return v < 0 ? `${coef}·(${fmtInt(v)})³` : `${coef}·${v}³`;
}

function equationAt(t: Triple): string {
  return `${cubeTerm(F.a, t[0])} + ${cubeTerm(F.b, t[1])} + ${cubeTerm(F.c, t[2])} = ${fmtInt(Number(evalCubic(F, t)))}`;
}

const VAR = ['x', 'y', 'z'];

function TileDetail({ place, result }: { place: Place; result: CubicLocal | null }) {
  if (place === 'R') {
    const y = cubicRealSlice(F, 0);
    return (
      <DemoCallout tone="teal">
        Over the real numbers: take z = 1 and x = 0; then 4y³ = −5 has the real solution y = ∛(−5/4) ≈ {y.toFixed(6)}. A cubic always has a real root, so the equation
        has a whole curve of real solutions: drag the point in the picture.
      </DemoCallout>
    );
  }
  if (!result) return null;
  if (result.soluble === true) {
    const [x, y, z] = result.witness;
    const e = Math.round(Math.log(result.modulus) / Math.log(place) - 1) / 2;
    const coef = [F.a, F.b, F.c][result.variable];
    const deriv = 3 * coef * result.witness[result.variable] ** 2;
    return (
      <DemoCallout tone="teal">
        Modulo {place}
        {result.modulus > place ? (
          <>
            <sup>{Math.round(Math.log(result.modulus) / Math.log(place))}</sup> = {result.modulus}
          </>
        ) : null}
        : (x, y, z) = ({x}, {y}, {z}) gives {equationAt(result.witness)}, divisible by {result.modulus}. The slope in {VAR[result.variable]}, 3·{coef}·
        {result.witness[result.variable]}² = {deriv}, has {e === 0 ? `no factor of ${place}` : `${e} factor${e > 1 ? 's' : ''} of ${place}`}, so this is
        enough for Hensel’s lemma: the solution lifts to solutions modulo {place}², {place}³, {place}⁴, … forever, a solution in the {place}-adic numbers.
      </DemoCallout>
    );
  }
  if (result.soluble === false) {
    return <DemoCallout tone="rose">No solution modulo {result.modulus} with x, y, z not all divisible by {place}.</DemoCallout>;
  }
  return <DemoCallout>Undecided within the search limit.</DemoCallout>;
}

function RealSlice() {
  // The decimal readouts appear after hydration (they come from floating-point cube roots).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const misses = useMemo(() => nearMisses(F, MAX_DEN, 3), []);
  const closest = misses[0];
  const curve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 400; i++) {
      const x = VIEW.xMin - 0.5 + ((VIEW.xMax - VIEW.xMin + 1) * i) / 400;
      pts.push({ x, y: cubicRealSlice(F, x) });
    }
    return pts;
  }, []);
  const { ref, points, bind } = useBoard<'P'>({
    view: VIEW,
    initial: { P: { x: 1, y: cubicRealSlice(F, 1) } },
    constrain: (_id, p) => {
      const x = Math.max(VIEW.xMin + 0.1, Math.min(VIEW.xMax - 0.1, p.x));
      return { x, y: cubicRealSlice(F, x) };
    },
    draw: (b, pts) => {
      b.grid(1);
      b.axes(1);
      for (const m of misses.slice(0, 160)) b.point({ x: m.x / m.z, y: m.y / m.z }, INK.pointSoft, 2.2);
      b.path(curve, { colour: INK.curve, width: 2.4 });
      if (closest) {
        const c = { x: closest.x / closest.z, y: closest.y / closest.z };
        b.point(c, INK.sum, 4);
        b.text(c, `(${fmtInt(closest.x)}/${closest.z}, ${fmtInt(closest.y)}/${closest.z})`, { colour: INK.sum, dx: 8, dy: 14 });
      }
      b.handle(pts.P, 'real point', INK.handle);
      b.text({ x: VIEW.xMin, y: VIEW.yMax }, '3x³ + 4y³ + 5 = 0', { colour: INK.curve, dx: 6, dy: 12 });
    },
  });
  return (
    <div className="min-w-0 space-y-2">
      <canvas ref={ref} {...bind} className="h-[320px] w-full touch-none rounded" aria-label="The real points of 3x³ + 4y³ + 5 = 0 with a draggable point and the fractions nearest the curve" />
      <div className="grid grid-cols-2 gap-3">
        <DemoStat value={mounted ? `(${points.P.x.toFixed(3)}, ${points.P.y.toFixed(3)})` : '—'} label="the real point you drag" tone="amber" />
        <DemoStat
          value={mounted && closest ? sci(closest.gap, 2) : '—'}
          label={closest ? `closest miss by a fraction with denominator ≤ ${MAX_DEN}: (${fmtInt(closest.x)}/${closest.z}, ${fmtInt(closest.y)}/${closest.z}), where 3x³ + 4y³ + 5z³ = ${fmtInt(Number(closest.value))}` : 'no fractions'}
          tone="rose"
        />
      </div>
    </div>
  );
}

function Search() {
  const [bound, setBound] = useState(60);
  const [running, setRunning] = useState(false);
  const [row, setRow] = useState<number | null>(null);
  const [found, setFound] = useState<Triple[]>([]);
  const state = useRef({ x: 0, bound: 60, found: [] as Triple[] });

  const start = () => {
    state.current = { x: -bound, bound, found: [] };
    setFound([]);
    setRow(-bound);
    setRunning(true);
  };

  useChunkedLoop(
    (budget) => {
      const s = state.current;
      const t0 = performance.now();
      while (s.x <= s.bound && performance.now() - t0 < budget) {
        s.found.push(...searchRational(F, s.bound, s.x, s.x));
        s.x++;
      }
      setRow(s.x);
      setFound([...s.found]);
      return s.x <= s.bound;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const B = state.current.bound;
  const done = row !== null && row > B;
  const rowsDone = row === null ? 0 : Math.min(2 * B + 1, row + B);
  const fraction = row === null ? 0 : rowsDone / (2 * B + 1);
  const triples = rowsDone * (2 * B + 1) * (2 * B + 1);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <LabeledSlider
          className="min-w-[220px] flex-1"
          label="Search box: |x|, |y|, |z| ≤"
          value={bound}
          min={10}
          max={200}
          step={10}
          onValueChange={(v) => {
            setBound(v);
            setRunning(false);
            setRow(null);
            setFound([]);
          }}
        />
        <ActionButton primary onClick={start} disabled={running}>
          {done ? 'Search again' : 'Search'}
        </ActionButton>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * fraction)} aria-label="Search progress">
        <div className="h-full" style={{ width: `${100 * fraction}%`, background: INK.point }} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <DemoStat value={row === null ? '—' : fmtInt(triples)} label="triples (x, y, z) covered (for each x and y the one possible z is tested)" />
        <DemoStat value={row === null ? '—' : found.length} label="solutions found other than (0, 0, 0)" tone={found.length ? 'emerald' : 'rose'} />
        <DemoStat value={row === null ? '—' : done ? 'finished' : running ? `x = ${fmtInt(row)}` : 'paused'} label="search position" />
      </div>
      {done && found.length === 0 && (
        <DemoCallout tone="rose">
          Nothing in a box of {fmtInt((2 * B + 1) ** 3)} triples. A search cannot prove that no solution exists, since one might lie just outside the box. But
          Selmer proved in 1951 that 3x³ + 4y³ + 5z³ = 0 has no solution in whole numbers except (0, 0, 0), so none in fractions either.
        </DemoCallout>
      )}
      {found.length > 0 && <DemoCallout tone="emerald">Found: {found.slice(0, 4).map((t) => `(${t.join(', ')})`).join(', ')}</DemoCallout>}
    </div>
  );
}

export function SelmersCurve() {
  const results = useMemo(() => new Map(PRIMES.map((p) => [p, cubicLocalSolubility(F, p)])), []);
  const [checked, setChecked] = useState(0);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<Place>(3);
  const clock = useRef(0);

  useEffect(() => setRunning(true), []);

  const step = () => {
    const next = Math.min(PLACES.length, checked + 1);
    setChecked(next);
    if (next >= PLACES.length) setRunning(false);
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current >= SECONDS_PER_TILE) {
      clock.current = 0;
      step();
    }
  }, running);

  const allSoluble = PRIMES.every((p) => results.get(p)?.soluble === true);
  const complete = checked >= PLACES.length;

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#050510] p-4">
        <div>
          <div className="mb-2 text-xs text-slate-400">
            Is 3x³ + 4y³ + 5z³ = 0 soluble (with x, y, z not all zero) over ℝ and modulo every power of each prime? Select a tile for its solution.
          </div>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {PLACES.map((place, i) => {
              const done = i < checked;
              const result = place === 'R' ? null : results.get(place) ?? null;
              const ok = place === 'R' || result?.soluble === true;
              return (
                <button
                  key={String(place)}
                  type="button"
                  onClick={() => setSelected(place)}
                  aria-pressed={selected === place}
                  className={cn(
                    'rounded-md border px-1 py-1.5 text-center font-mono text-xs transition-colors',
                    !done && 'border-slate-700 text-slate-500',
                    selected === place && 'ring-2 ring-amber-400',
                  )}
                  style={done ? { borderColor: ok ? INK.modp : INK.sha, background: ok ? INK.modpSoft : INK.shaSoft, color: '#e2e8f0' } : undefined}
                >
                  <div className="text-sm font-bold">{PLACE_LABEL(place)}</div>
                  <div className="truncate text-[10px] opacity-90">
                    {!done
                      ? '…'
                      : place === 'R'
                        ? 'real root'
                        : result?.soluble === true
                          ? `(${result.witness.join(',')}) mod ${result.modulus}`
                          : result?.soluble === false
                            ? 'none'
                            : '?'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
          <RealSlice />
          <div className="min-w-0 space-y-3">
            <TileDetail place={selected} result={selected === 'R' ? null : results.get(selected) ?? null} />
            {complete && allSoluble && (
              <DemoCallout tone="teal">
                Every tile is solved: a real solution and a {PRIMES.length}-prime run of p-adic solutions (and beyond 50 the same holds for every prime). By
                every local test the equation should have a rational solution.
              </DemoCallout>
            )}
          </div>
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (complete) {
              setChecked(0);
              clock.current = 0;
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={step}
          onReset={() => {
            setRunning(false);
            setChecked(0);
            clock.current = 0;
          }}
        />
        <Search />
        <Legend>
          <Key colour={INK.modp}>a solution modulo p (or p², p³), certified to lift</Key>
          <Key colour={INK.curve}>the real curve 3x³ + 4y³ + 5 = 0</Key>
          <Key colour={INK.point}>fractions nearest the curve</Key>
          <Key colour={INK.sum}>the closest of them</Key>
        </Legend>
        <DemoNote>
          A tile turns teal when the computer finds (x, y, z), not all divisible by p, whose value is divisible by enough powers of p for Hensel’s lemma: at 3 that
          is 3³ = 27. Selmer’s curve is a “principal homogeneous space” for the elliptic curve x³ + y³ + 60z³ = 0 (its Jacobian), and it stands for a non-zero
          element of that curve’s Sha.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

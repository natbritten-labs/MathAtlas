'use client';

import React, { useMemo, useRef, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { INK, label, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { ActionButton, DemoCallout, DemoControls, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import {
  FIB_MATRIX,
  PHI,
  PSI,
  binetAgrees,
  binetRounded,
  distanceFromEigenline,
  fibonacci,
  fibonacciRatio,
  fibonacciSequence,
  firstBinetFailure,
  formatScientific,
  shortenDigits,
} from '@/lib/linear-algebra/basis';
import { ORIGIN } from './grid';

/**
 * Powers made easy, part B: the Fibonacci numbers. The vector (Fₙ₊₁, Fₙ) steps by [[1, 1], [1, 0]];
 * the points hug the eigen-direction (φ, 1), slope 1/φ, ever more closely. The exact Fₙ comes from
 * BigInt matrix powers; Binet’s formula in double precision is shown beside it and goes wrong
 * from the n the library finds.
 */

const MAX_N = 300;
const BEAT = 0.4;
const SEQUENCE = fibonacciSequence(MAX_N + 1);
const FIRST_FAILURE = firstBinetFailure(MAX_N);

/** A grid step of 1, 2 or 5 times a power of ten, near `rough`. */
function niceStep(rough: number): number {
  const p = 10 ** Math.floor(Math.log10(rough));
  const f = rough / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}

export function FibonacciPanel() {
  const [n, setN] = useState(8);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < BEAT) return;
    clock.current = 0;
    if (n + 1 >= MAX_N) setRunning(false);
    setN(Math.min(MAX_N, n + 1));
  }, running);

  const exact = useMemo(() => fibonacci(n) ?? BigInt(0), [n]);
  const binet = binetRounded(n);
  const agrees = binetAgrees(n, exact);
  const binetText = Number.isFinite(binet) ? BigInt(binet).toString() : '—';
  const offBy = Number.isFinite(binet) ? BigInt(binet) - exact : null;
  const ratio = fibonacciRatio(SEQUENCE[n + 1], SEQUENCE[n]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const x = Number(SEQUENCE[n + 1]);
      const reach = Math.max(2, x) * 1.08;
      const b = makeBoard(ctx, width, height, { xMin: -0.1 * reach, xMax: reach, yMin: -0.12 * reach, yMax: 0.72 * reach });
      const step = niceStep((b.visible.xMax - b.visible.xMin) / 6);
      b.grid(step, INK.gridBefore);
      b.axes(undefined, INK.axis);
      // the eigen-directions (φ, 1) and (ψ, 1)
      b.line(ORIGIN, { x: PHI, y: 1 }, { colour: INK.eigenSoft, width: 6 });
      b.line(ORIGIN, { x: PHI, y: 1 }, { colour: INK.eigen, width: 1.5 });
      b.line(ORIGIN, { x: PSI, y: 1 }, { colour: INK.eigen, width: 1, dash: [5, 5] });
      for (let j = 0; j <= n; j++) b.point({ x: Number(SEQUENCE[j + 1]), y: Number(SEQUENCE[j]) }, INK.data, j === n ? 0 : 2.5);
      const tip = { x, y: Number(SEQUENCE[n]) };
      if (n > 0) b.arrow({ x: Number(SEQUENCE[n]), y: Number(SEQUENCE[n - 1]) }, tip, INK.image, 2);
      b.point(tip, INK.image, 5.5);
      b.text(tip, `(F_{${n + 1}}, F_{${n}})`, { colour: INK.image, align: 'right', dx: -8, dy: -14 });
      label(ctx, `grid step ${formatScientific(step, 2)}`, width - 10, height - 14, INK.muted, 'right');
    },
    [n],
  );

  const digitsBox = 'break-all font-mono text-sm tabular-nums';

  return (
    <>
      <canvas
        ref={ref}
        className="h-[340px] w-full bg-[#0a0a1a]"
        aria-label={`The points (F n plus one, F n) up to n = ${n}, hugging the yellow eigen-direction of slope one over phi`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <LabeledSlider className="min-w-[220px] flex-1" label="n" value={n} min={0} max={MAX_N} onValueChange={(v) => setN(Math.round(v))} />
          <SimButtons
            running={running}
            onToggle={() => {
              if (!running && n >= MAX_N) setN(0);
              clock.current = 0;
              setRunning(!running);
            }}
            onStep={() => setN((m) => Math.min(MAX_N, m + 1))}
            onReset={() => {
              setRunning(false);
              setN(0);
            }}
          />
          {FIRST_FAILURE !== null && (
            <ActionButton
              onClick={() => {
                setRunning(false);
                setN(FIRST_FAILURE - 1);
              }}
            >
              Go to n = {FIRST_FAILURE - 1}
            </ActionButton>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-300" aria-label="One step: the Fibonacci matrix times (F n plus one, F n) gives (F n plus two, F n plus one)">
          <MatrixView entries={FIB_MATRIX} digits={0} size="sm" />
          <span>·</span>
          <MatrixView entries={[[`F${sub(n + 1)}`], [`F${sub(n)}`]]} size="sm" />
          <span>=</span>
          <MatrixView entries={[[`F${sub(n + 1)} + F${sub(n)}`], [`F${sub(n + 1)}`]]} size="sm" />
          <span>=</span>
          <MatrixView entries={[[`F${sub(n + 2)}`], [`F${sub(n + 1)}`]]} columnColours={[INK.image]} size="sm" />
        </div>
        <dl className="grid gap-3 rounded-lg border border-border/60 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">
              F<sub>{n}</sub> exactly (whole-number matrix powers)
            </dt>
            <dd className={digitsBox}>{shortenDigits(exact.toString(), 12)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              Binet: φ<sup>{n}</sup>/√5 rounded, in double precision
            </dt>
            <dd className={digitsBox} style={{ color: agrees ? undefined : INK.error }}>
              {shortenDigits(binetText, 12)}
              {!agrees && offBy !== null && <span className="ml-2 font-sans text-xs">(off by {shortenDigits(offBy.toString(), 8)})</span>}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              F<sub>{n + 1}</sub> ÷ F<sub>{n}</sub> (φ ≈ 1.6180339887)
            </dt>
            <dd className={digitsBox}>{ratio === null ? '— (F₀ = 0: nothing to divide by)' : fmt(ratio, 10)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">distance of the point from the yellow line</dt>
            <dd className={digitsBox}>{formatScientific(distanceFromEigenline(n), 2)}</dd>
          </div>
        </dl>
        {FIRST_FAILURE !== null && (
          <DemoCallout tone={n >= FIRST_FAILURE ? 'rose' : undefined}>
            {n >= FIRST_FAILURE
              ? `Binet’s formula is exact, but a computer’s φ and √5 carry only about 16 significant digits, and raising φ to the n-th power multiplies the error. From n = ${FIRST_FAILURE} on, the error in φⁿ/√5 is more than ½, so rounding gives the wrong whole number; whole-number matrix powers stay exact.`
              : `Binet’s formula, computed in double precision, gives the right whole number up to n = ${FIRST_FAILURE - 1} and first goes wrong at n = ${FIRST_FAILURE}.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.data}>
            the points (F<sub>j+1</sub>, F<sub>j</sub>)
          </Key>
          <Key colour={INK.image}>the latest step</Key>
          <Key colour={INK.eigen}>eigen-direction (φ, 1), slope 1/φ (dashed: (ψ, 1))</Key>
        </Legend>
        <DemoNote>
          The view zooms out as the numbers grow, so the earlier points crowd into the corner. The distance from the yellow line is |ψ|ⁿ/√(φ² + 1), which shrinks
          by a factor of about 0.618 each step while the point moves away from the origin by a factor of about 1.618.
        </DemoNote>
      </DemoControls>
    </>
  );
}

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
/** A number as Unicode subscript digits. */
const sub = (k: number) =>
  String(k)
    .split('')
    .map((c) => SUBSCRIPT[Number(c)])
    .join('');

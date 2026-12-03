'use client';

import React, { useMemo, useState } from 'react';
import { type Matrix, fmt, vAdd, vScale, vSub } from '@/lib/linear-algebra/dense';
import { rref, toFractions, toVec } from '@/lib/linear-algebra/elimination';
import { F_ZERO, fFormat, fromNumber, type Fraction } from '@/lib/linear-algebra/fraction';
import {
  SOLVE_PRESETS,
  drawingScale,
  nearestInColumnSpace,
  projectOnto,
  residualOf,
  rightSide,
  solutionSet,
  subspacePicture,
} from '@/lib/linear-algebra/subspaces';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { MatrixInput } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { SolutionScenes, type SolutionView } from './SolutionScenes';
import { showVec } from './space3d';

/**
 * All the solutions: A x = b for a rank-deficient 3 × 3 matrix. The reader builds b from amounts of the
 * pivot columns (which keep b in the column space) and an amount off it (along the left null space).
 * In reach, the solutions form a copy of the null space through one solution; out of reach, there are
 * none, and the nearest reachable b is shown. "Another solution" slides x along the solution set.
 */

const MATRIX_LIMIT = 3;
const COEF_LIMIT = 2;
const SLIDE_SECONDS = 1.1;
/** Where successive "another solution" presses send x, as amounts of the orthonormal null directions. */
const TARGETS: number[][] = [
  [1.5, 0.8],
  [-1.2, 1.4],
  [0.6, -1.5],
  [-2, -0.6],
  [0, 0],
];

const copy = (m: Matrix) => m.map((r) => r.slice());
const showExact = (v: readonly Fraction[]) => `(${v.map(fFormat).join(', ')})`;
const START_COLS = [1, 0.5, 0.5];

function startState(rank: number, left: number) {
  return { cols: START_COLS.slice(0, rank), left: new Array(left).fill(0) as number[] };
}

export function AllTheSolutions() {
  const [A, setA] = useState<Matrix>(copy(SOLVE_PRESETS[0].matrix));
  const pic = useMemo(() => subspacePicture(A), [A]);
  const [coefs, setCoefs] = useState(() => startState(pic.rank, 3 - pic.rank));
  const [t, setT] = useState<number[]>([0, 0]);
  const [slide, setSlide] = useState<{ from: number[]; to: number[]; p: number } | null>(null);
  const [target, setTarget] = useState(0);

  const resetFor = (next: Matrix) => {
    const p = subspacePicture(next);
    setA(next);
    setCoefs(startState(p.rank, 3 - p.rank));
    setT([0, 0]);
    setSlide(null);
  };

  useAnimationLoop((dt) => {
    if (!slide) return;
    const p = slide.p + dt / SLIDE_SECONDS;
    if (p >= 1) {
      setT(slide.to);
      setSlide(null);
    } else setSlide({ ...slide, p });
  }, slide !== null);

  // b, exactly: amounts of the pivot columns plus an amount off the column space.
  const bExact = useMemo(
    () => rightSide(pic.exact, 3, coefs.cols.map((c) => fromNumber(c)), coefs.left.map((c) => fromNumber(c))),
    [pic, coefs],
  );
  const reachExact = useMemo(() => rightSide(pic.exact, 3, coefs.cols.map((c) => fromNumber(c)), coefs.left.map(() => F_ZERO)), [pic, coefs]);
  const b = useMemo(() => toVec(bExact), [bExact]);
  const set = useMemo(() => solutionSet(A, bExact), [A, bExact]);
  const near = useMemo(() => nearestInColumnSpace(pic, b), [pic, b]);
  const xMin = useMemo(() => {
    if (set.kind !== 'some') return null;
    const p = toVec(set.particular);
    return vSub(p, projectOnto(pic.nullSpace, p));
  }, [set, pic]);

  const k = pic.nullity;
  const amounts = slide ? slide.from.map((v, i) => v + (slide.to[i] - v) * (slide.p * slide.p * (3 - 2 * slide.p))) : t;
  const current = useMemo(() => {
    if (!xMin) return null;
    let x = xMin.slice();
    pic.nullSpace.forEach((q, i) => (x = vAdd(x, vScale(q, amounts[i] ?? 0))));
    return x;
  }, [xMin, pic, amounts]);
  const residual = current ? residualOf(A, current, b) : null;

  // Drawing scales: keep the solution nearest the origin and every b the sliders allow in view.
  const inScale = drawingScale(xMin ? Math.max(...xMin.map(Math.abs)) + 2 : 0, 3.3);
  const outReach = [...pic.exact.column, ...pic.exact.leftNull].reduce((s, v) => s + COEF_LIMIT * Math.max(...toVec(v).map(Math.abs)), 0);
  const outScale = drawingScale(outReach, 3.4);
  const view: SolutionView = useMemo(
    () => ({ A, pic, b, xMin, nearest: set.kind === 'some' ? b : near.point, inScale, outScale }),
    [A, pic, b, xMin, set.kind, near, inScale, outScale],
  );

  const pivots = pic.exact.column.length;
  const pivotIndex = useMemo(() => rref(toFractions(A)).pivots, [A]);
  const presetNow = SOLVE_PRESETS.find((p) => p.matrix.every((row, i) => row.every((v, j) => v === A[i][j])))?.id;
  const reachable = set.kind === 'some';
  const words = ['exactly one solution', 'a line of solutions', 'a plane of solutions', 'all of ℝ³'];

  const another = () => {
    if (!reachable || k === 0) return;
    const to = TARGETS[target % TARGETS.length];
    setTarget((i) => i + 1);
    setSlide({ from: amounts.slice(0, 2), to: to.slice(), p: 0 });
  };

  let story: React.ReactNode;
  if (set.kind === 'none') {
    story = (
      <>
        <b>No solution.</b> b has a part along the left null space, off the teal column space, and no combination of the columns can make
        that part. The nearest b that A can reach is {showExact(reachExact)}, at distance {fmt(near.distance, 3)}: finding the x that hits it is
        least squares.
      </>
    );
  } else if (k === 0) {
    story = <>A has rank 3, so the null space is only 0 and there is exactly one solution.</>;
  } else {
    story = (
      <>
        b is in the column space, so there are solutions: {words[k]}. Each one is the particular solution plus something A crushes, so the set is
        the rose null space shifted to pass through x. Press “Another solution” and check that Ax − b stays 0.
      </>
    );
  }

  return (
    <DemoFrame>
      <SolutionScenes view={view} current={current} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Preset matrix" options={SOLVE_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={presetNow ?? ''} onValueChange={(id) => {
            const p = SOLVE_PRESETS.find((q) => q.id === id);
            if (p) resetFor(copy(p.matrix));
          }} />
        </div>
        <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
          <MatrixInput
            label="A ="
            value={A}
            onChange={(m) => resetFor(m.map((row) => row.map((v) => Math.round(v * 100) / 100)))}
            columnColours={BASIS}
            min={-MATRIX_LIMIT}
            max={MATRIX_LIMIT}
            step={0.5}
            ariaLabel="The 3 by 3 matrix A"
          />
          <div className="min-w-[15rem] flex-1 space-y-2">
            {coefs.cols.map((c, i) => (
              <LabeledSlider
                key={`c${i}`}
                label={`b: amount of column ${pivotIndex[i] + 1} of A`}
                value={c}
                displayValue={fmt(c, 2)}
                min={-COEF_LIMIT}
                max={COEF_LIMIT}
                step={0.25}
                tone="teal"
                onValueChange={(v) => setCoefs((o) => ({ ...o, cols: o.cols.map((y, j) => (j === i ? v : y)) }))}
              />
            ))}
            {coefs.left.map((c, i) => (
              <LabeledSlider
                key={`l${i}`}
                label={`b: amount off the column space${coefs.left.length > 1 ? ` (direction ${i + 1})` : ''}`}
                value={c}
                displayValue={fmt(c, 2)}
                min={-COEF_LIMIT}
                max={COEF_LIMIT}
                step={0.25}
                tone="orange"
                onValueChange={(v) => setCoefs((o) => ({ ...o, left: o.left.map((y, j) => (j === i ? v : y)) }))}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={another} disabled={!reachable || k === 0 || slide !== null}>
            Another solution
          </ActionButton>
          <ActionButton onClick={() => setCoefs((o) => ({ ...o, left: o.left.map(() => 0) }))} disabled={reachable}>
            Put b back in the column space
          </ActionButton>
        </div>
        <div className="text-sm text-muted-foreground">
          b = <span className="font-mono text-foreground">{showExact(bExact)}</span>
          {pivots > 0 && (
            <span>
              {' '}
              = {coefs.cols.map((c, i) => `${fmt(c, 2)}·(column ${pivotIndex[i] + 1})`).join(' + ')}
              {coefs.left.some((c) => c !== 0) && ' + a part off the column space'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={reachable ? words[k] : 'no solution'} label="solutions of Ax = b" alarming={!reachable} />
          <DemoStat value={current ? showVec(current) : '—'} label={reachable ? 'x, one solution' : 'x: none exists'} />
          <DemoStat
            value={k === 0 ? 'only 0' : pic.exact.nullSpace.map(showExact).join(', ')}
            label={k === 1 ? 'null space direction n' : k === 0 ? 'null space' : 'null space directions'}
            tone="rose"
          />
          <DemoStat
            value={residual ? showVec(residual) : showVec(vSub(near.point, b))}
            label={residual ? 'Ax − b (zero for every solution)' : 'nearest reachable b, minus b'}
            alarming={!residual}
          />
        </div>
        {set.kind === 'some' && (
          <div className="text-xs text-muted-foreground">
            Elimination’s particular solution (free variables set to 0): <span className="font-mono text-foreground">{showExact(set.particular)}</span>. The
            solution drawn first is the one nearest the origin, {xMin ? showVec(xMin) : '—'}.
          </div>
        )}
        <DemoCallout tone={reachable ? 'teal' : 'rose'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.nullSpace}>null space N(A)</Key>
          <Key colour={INK.vector}>all solutions, and one solution x</Key>
          <Key colour={INK.column}>column space C(A)</Key>
          <Key colour={INK.image}>b</Key>
          <Key colour={INK.projection}>nearest reachable b</Key>
          <Key colour={INK.error}>the gap</Key>
        </Legend>
        <DemoNote>
          The teal sliders move b within the column space; the orange one pushes it off, along the left null space. Whether there is a solution is
          decided exactly, in fractions, so “no solution” never comes from rounding. The rose arrow in the first picture is the null-space step from
          the solution nearest the origin to the x shown. Drag either picture to turn it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

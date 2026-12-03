'use client';

import React, { useMemo, useState } from 'react';
import { type Matrix, type Vec, dot, fmt, vScale } from '@/lib/linear-algebra/dense';
import { fFormat, type Fraction } from '@/lib/linear-algebra/fraction';
import { FOUR_PRESETS, apply, drawingScale, outputReach, splitInput, subspacePicture } from '@/lib/linear-algebra/subspaces';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BASIS, INK } from '../shared/canvas';
import { MatrixInput, MatrixView } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { ComplementScene, type SceneArrow, type SceneSpace } from './ComplementScene';
import { StrangDiagram } from './StrangDiagram';
import { show, showVec } from './space3d';

/**
 * The four subspaces: for a 2 × 3 or 3 × 2 matrix, Strang's diagram drawn to the reader's ranks, the
 * exact bases of all four subspaces with their dimensions r, n − r, r, m − r, and the three-dimensional
 * side drawn in 3D: the row space and null space of a 2 × 3 matrix, or the column space and left null
 * space of a 3 × 2 one, perpendicular to each other. An input x splits into x_r + x_n, and A x_r = A x.
 */

const MATRIX_LIMIT = 3;
const X_LIMIT = 2;
const START_X: Record<number, Vec> = { 2: [1.5, -0.5], 3: [1, 2, 0.5] };
const copy = (m: Matrix) => m.map((r) => r.slice());

function BasisCard({
  title,
  where,
  basis,
  dimension,
  formula,
  colour,
  note,
}: {
  title: React.ReactNode;
  where: string;
  basis: Fraction[][];
  dimension: number;
  formula: string;
  colour: string;
  note: string;
}) {
  const length = basis[0]?.length ?? 0;
  const entries = Array.from({ length }, (_, i) => basis.map((v) => fFormat(v[i])));
  return (
    <div className="rounded-lg border border-slate-700/70 p-3" style={{ background: INK.background }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-sm font-semibold" style={{ color: colour }}>
          {title}
        </div>
        <div className="text-xs text-slate-400">in {where}</div>
      </div>
      <div className="mt-1 text-xs text-slate-300">
        dimension {formula} = <b className="text-slate-100">{dimension}</b>
      </div>
      <div className="mt-2 min-h-[3.5rem]">
        {dimension === 0 ? (
          <div className="pt-3 text-xs text-slate-400">only the zero vector: no basis vectors needed</div>
        ) : (
          <MatrixView entries={entries} columnColours={entries[0]?.map(() => colour)} size="sm" ariaLabel={`Basis of the ${note}: ${basis.map((v) => `(${v.map(fFormat).join(', ')})`).join(', ')}`} />
        )}
      </div>
      <div className="mt-1 text-[11px] text-slate-500">{note}</div>
    </div>
  );
}

export function FourSubspaces() {
  const [A, setA] = useState<Matrix>(copy(FOUR_PRESETS[0].matrix));
  const m = A.length;
  const n = A[0].length;
  const [xs, setXs] = useState<Record<number, Vec>>({ 2: START_X[2].slice(), 3: START_X[3].slice() });
  const x = xs[n];

  const pic = useMemo(() => subspacePicture(A), [A]);
  const { rowPart, nullPart } = useMemo(() => splitInput(pic, x), [pic, x]);
  const ax = useMemo(() => apply(A, x), [A, x]);
  const axr = apply(A, rowPart);
  const axn = apply(A, nullPart);
  const r = pic.rank;
  const xLen = Math.hypot(...x);
  const outputZero = Math.hypot(...ax) < 1e-9;
  const presetNow = FOUR_PRESETS.find((p) => p.matrix.length === m && p.matrix[0].length === n && p.matrix.every((row, i) => row.every((v, j) => v === A[i][j])))?.id;

  // The three-dimensional side of the picture.
  const zoom = drawingScale(outputReach(A, X_LIMIT), 3);
  const scene = useMemo(() => {
    if (n === 3) {
      const first: SceneSpace = { basis: pic.row, colour: INK.row, name: 'row space' };
      const second: SceneSpace = { basis: pic.nullSpace, colour: INK.nullSpace, name: 'N(A)' };
      const arrows: SceneArrow[] = [
        { from: [0, 0, 0], to: rowPart, colour: INK.row, name: 'x_r' },
        { from: [0, 0, 0], to: nullPart, colour: INK.nullSpace, name: 'x_n' },
        { from: [0, 0, 0], to: x, colour: INK.vector, name: 'x' },
      ];
      return { first, second, arrows, dashed: [[rowPart, x], [nullPart, x]] as [Vec, Vec][], title: 'inputs, ℝ³: row space ⊥ null space' };
    }
    const first: SceneSpace = { basis: pic.column, colour: INK.column, name: 'C(A)' };
    const second: SceneSpace = { basis: pic.leftNull, colour: INK.leftNull, name: 'N(Aᵀ)' };
    const arrows: SceneArrow[] = [{ from: [0, 0, 0], to: vScale(ax, zoom), colour: INK.image, name: 'Ax' }];
    BASIS.slice(0, n).forEach((colour, j) => arrows.push({ from: [0, 0, 0], to: vScale(A.map((row) => row[j]), zoom), colour }));
    return {
      first,
      second,
      arrows,
      dashed: [] as [Vec, Vec][],
      title: `outputs, ℝ³: column space ⊥ left null space${zoom < 1 ? ` (drawn at ×${zoom})` : ''}`,
    };
  }, [n, pic, rowPart, nullPart, x, ax, zoom, A]);

  const choose = (id: string) => {
    const p = FOUR_PRESETS.find((q) => q.id === id);
    if (p) setA(copy(p.matrix));
  };
  const setMatrix = (next: number[][]) => setA(next.map((row) => row.map((v) => Math.round(v * 100) / 100)));
  const setX = (i: number, v: number) => setXs((old) => ({ ...old, [n]: old[n].map((y, j) => (j === i ? Math.round(v * 10) / 10 : y)) }));

  const sup = (k: number) => '⁰¹²³'[k];
  return (
    <DemoFrame>
      <StrangDiagram
        m={m}
        n={n}
        r={r}
        rowShare={xLen > 1e-9 ? Math.hypot(...rowPart) / xLen : 0}
        nullShare={xLen > 1e-9 ? Math.hypot(...nullPart) / xLen : 0}
        outputZero={outputZero}
      />
      <div className="border-t border-slate-800">
        <ComplementScene
          first={scene.first}
          second={scene.second}
          arrows={scene.arrows}
          dashed={scene.dashed}
          title={scene.title}
          ariaLabel={
            n === 3
              ? `The row space (dimension ${r}) and the null space (dimension ${3 - r}) of A, perpendicular in three dimensions, with x split into its two parts. Drag to turn.`
              : `The column space (dimension ${r}) and the left null space (dimension ${3 - r}) of A, perpendicular in three dimensions. Drag to turn.`
          }
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Preset matrix" options={FOUR_PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={presetNow ?? ''} onValueChange={choose} />
        <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
          <MatrixInput label="A =" value={A} onChange={setMatrix} columnColours={BASIS} min={-MATRIX_LIMIT} max={MATRIX_LIMIT} step={0.5} ariaLabel={`The ${m} by ${n} matrix A`} />
          <div className="min-w-[14rem] flex-1 space-y-2">
            {x.map((v, i) => (
              <LabeledSlider
                key={i}
                label={`input x, entry ${i + 1}`}
                value={v}
                displayValue={fmt(v, 2)}
                min={-X_LIMIT}
                max={X_LIMIT}
                step={0.1}
                onValueChange={(y) => setX(i, y)}
              />
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <BasisCard
            title="Row space C(Aᵀ)"
            where={`ℝ${sup(n)}`}
            basis={pic.exact.row}
            dimension={r}
            formula="r"
            colour={INK.row}
            note="row space: the nonzero rows of the reduced row echelon form"
          />
          <BasisCard
            title="Column space C(A)"
            where={`ℝ${sup(m)}`}
            basis={pic.exact.column}
            dimension={r}
            formula="r"
            colour={INK.column}
            note="column space: the pivot columns of A itself"
          />
          <BasisCard
            title="Null space N(A)"
            where={`ℝ${sup(n)}`}
            basis={pic.exact.nullSpace}
            dimension={n - r}
            formula={`n − r = ${n} − ${r}`}
            colour={INK.nullSpace}
            note="null space: one vector for each free column"
          />
          <BasisCard
            title="Left null space N(Aᵀ)"
            where={`ℝ${sup(m)}`}
            basis={pic.exact.leftNull}
            dimension={m - r}
            formula={`m − r = ${m} − ${r}`}
            colour={INK.leftNull}
            note="left null space: the null space of Aᵀ, the combinations of rows that give 0"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={showVec(rowPart)} label="x_r, the row-space part of x" tone="violet" />
          <DemoStat value={showVec(nullPart)} label="x_n, the null-space part of x" tone="rose" />
          <DemoStat value={show(dot(rowPart, nullPart))} label="x_r · x_n (perpendicular)" />
          <DemoStat value={showVec(axn)} label="A x_n: the null-space part is crushed" tone="rose" />
        </div>
        <DemoCallout>
          A is {m} × {n} with rank {r}. The row space and the column space both have dimension {r}; the null space has {n} − {r} = {n - r} and the
          left null space {m} − {r} = {m - r}. A sends x<sub>n</sub> to 0, so A x = A x<sub>r</sub> = {showVec(axr)}
          {r > 0 ? ': on the row space A loses nothing, and every output in the column space comes from exactly one input there.' : ': here the row space is only 0, so every input is crushed.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.row}>row space</Key>
          <Key colour={INK.nullSpace}>null space</Key>
          <Key colour={INK.column}>column space</Key>
          <Key colour={INK.leftNull}>left null space</Key>
          <Key colour={INK.vector}>input x</Key>
          <Key colour={INK.image}>output b = Ax</Key>
        </Legend>
        <DemoNote>
          In the diagram each block’s length grows with its dimension and a dot means the space is only 0; the dots x<sub>r</sub> and x<sub>n</sub>{' '}
          sit as far along their blocks as their share of x’s length. The bases are exact, from row reduction in fractions. The 3D picture shows
          whichever side is ℝ³ (drag to turn it): for a 2 × 3 matrix the inputs, for a 3 × 2 matrix the outputs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

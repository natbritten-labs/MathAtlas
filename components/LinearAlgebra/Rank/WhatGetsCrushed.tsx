'use client';

import React, { useMemo, useState } from 'react';
import { type Matrix, type Vec, fmt, vAdd, vScale } from '@/lib/linear-algebra/dense';
import { apply, CRUSH_PRESETS_2, CRUSH_PRESETS_3, subspacePicture } from '@/lib/linear-algebra/subspaces';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { MatrixInput } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { CrushBoards } from './CrushBoards';
import { CrushScenes, INPUT_LIMIT_3 } from './CrushScenes';
import { showVec } from './space3d';

/**
 * What gets crushed: pick a 2 × 2 or 3 × 3 matrix of any rank and watch, side by side, the inputs it
 * sends to zero (the null space, rose) and the outputs it can reach (the column space, teal). Sliding
 * the input along the null space leaves the output where it is; rank + nullity = number of columns.
 */

type Size = 2 | 3;
const SLIDE_SECONDS = 3.2;
const SLIDE_AMPLITUDE = 1.5;
const MATRIX_LIMIT = 3;

const START_X: Record<Size, Vec> = { 2: [1.5, 1], 3: [1, 1.5, 0.5] };
const PRESETS: Record<Size, typeof CRUSH_PRESETS_3> = { 2: CRUSH_PRESETS_2, 3: CRUSH_PRESETS_3 };
const copy = (m: Matrix) => m.map((r) => r.slice());

const WORDS: Record<Size, string[]> = {
  2: ['only the origin', 'a line', 'the whole plane'],
  3: ['only the origin', 'a line', 'a plane', 'all of space'],
};

/**
 * Where the input sits a fraction `phase` of the way through a slide: along the null space, out and
 * back on a line, or round a loop in a plane. Starts and ends at no offset.
 */
function slideOffset(nullBasis: readonly Vec[], phase: number, n: number): Vec {
  const a = 2 * Math.PI * phase;
  let off: Vec = new Array(n).fill(0);
  if (nullBasis.length >= 1) off = vAdd(off, vScale(nullBasis[0], SLIDE_AMPLITUDE * Math.sin(a)));
  if (nullBasis.length >= 2) off = vAdd(off, vScale(nullBasis[1], SLIDE_AMPLITUDE * 0.7 * (1 - Math.cos(a))));
  return off;
}

export function WhatGetsCrushed() {
  const [size, setSize] = useState<Size>(3);
  const [matrices, setMatrices] = useState<Record<Size, Matrix>>({ 2: copy(CRUSH_PRESETS_2[1].matrix), 3: copy(CRUSH_PRESETS_3[1].matrix) });
  const [inputs, setInputs] = useState<Record<Size, Vec>>({ 2: START_X[2].slice(), 3: START_X[3].slice() });
  const [phase, setPhase] = useState<number | null>(null);

  const A = matrices[size];
  const x = inputs[size];
  const pic = useMemo(() => subspacePicture(A), [A]);
  const n = size;

  useAnimationLoop(
    (dt) =>
      setPhase((p) => {
        if (p === null) return null;
        const next = p + dt / SLIDE_SECONDS;
        return next >= 1 ? null : next;
      }),
    phase !== null,
  );

  const shown = useMemo(() => (phase === null ? x : vAdd(x, slideOffset(pic.nullSpace, phase, n))), [x, phase, pic, n]);
  const ax = apply(A, shown);
  const axStart = apply(A, x);
  const sliding = phase !== null;

  const setMatrix = (m: Matrix) => {
    setPhase(null);
    setMatrices((old) => ({ ...old, [size]: m.map((r) => r.map((v) => Math.round(v * 100) / 100)) }));
  };
  const setX = (v: Vec) => setInputs((old) => ({ ...old, [size]: v }));
  const presetNow = PRESETS[size].find((p) => p.matrix.every((r, i) => r.every((v, j) => v === A[i][j])))?.id;

  const r = pic.rank;
  const k = pic.nullity;
  let story: React.ReactNode;
  if (k === 0) {
    story = (
      <>
        Rank {r}: nothing but the zero vector is crushed. The null space is only the origin, so different inputs always give different outputs,
        and the outputs fill {WORDS[size][r]}. There is nothing to slide along.
      </>
    );
  } else if (r === 0) {
    story = (
      <>
        Rank 0: the zero matrix crushes everything. The null space is all of ℝ{size === 2 ? '²' : '³'} and the only output is 0, so however
        far x slides, Ax stays at the origin.
      </>
    );
  } else {
    story = (
      <>
        A crushes {WORDS[size][k]} of inputs (the null space, dimension {k}) down to 0. Every input on the dashed copy through x differs from x by
        something crushed, so they all land on the same Ax. What survives is {WORDS[size][r]} of outputs (the column space, dimension {r}):{' '}
        <b>
          {r} + {k} = {n}
        </b>
        , the dimensions that survive plus the dimensions crushed.
      </>
    );
  }

  return (
    <DemoFrame>
      {size === 3 ? (
        <CrushScenes A={A} pic={pic} x={x} shown={shown} />
      ) : (
        <CrushBoards A={A} pic={pic} x={x} shown={shown} sliding={sliding} onMoveX={setX} />
      )}
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Size of the matrix"
            options={[
              { value: 3, label: '3 × 3, in space' },
              { value: 2, label: '2 × 2, in the plane' },
            ]}
            value={size}
            onValueChange={(s) => {
              setPhase(null);
              setSize(s);
            }}
          />
          <OptionGroup
            aria-label="Preset matrix of a chosen rank"
            options={PRESETS[size].map((p) => ({ value: p.id, label: p.label }))}
            value={presetNow ?? ''}
            onValueChange={(id) => {
              const p = PRESETS[size].find((q) => q.id === id);
              if (p) setMatrix(copy(p.matrix));
            }}
          />
        </div>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={A}
            onChange={setMatrix}
            columnColours={BASIS}
            min={-MATRIX_LIMIT}
            max={MATRIX_LIMIT}
            step={0.5}
            ariaLabel="The matrix A"
          />
          <div className="flex flex-wrap gap-2">
            <ActionButton
              primary
              onClick={() => setPhase(0)}
              disabled={sliding || k === 0}
              title={k === 0 ? 'The null space is only the origin: there is no direction to slide along' : undefined}
            >
              Slide x along the null space
            </ActionButton>
            <ActionButton
              onClick={() => {
                setPhase(null);
                setX(START_X[size].slice());
              }}
            >
              Reset x
            </ActionButton>
          </div>
        </div>
        {size === 3 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <LabeledSlider
                key={i}
                label={`input x, entry ${i + 1}`}
                value={x[i]}
                displayValue={fmt(x[i], 2)}
                min={-INPUT_LIMIT_3}
                max={INPUT_LIMIT_3}
                step={0.1}
                disabled={sliding}
                onValueChange={(v) => setX(x.map((y, j) => (j === i ? Math.round(v * 10) / 10 : y)))}
              />
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(r)} label={`rank: dimension of the outputs (${WORDS[size][r]})`} tone="teal" />
          <DemoStat value={String(k)} label={`nullity: dimension crushed (${WORDS[size][k]})`} tone="rose" />
          <DemoStat value={`${r} + ${k} = ${n}`} label="rank + nullity = number of columns" />
          <DemoStat value={showVec(ax)} label={sliding ? `Ax while x slides (it started at ${showVec(axStart)})` : 'Ax, the output'} />
        </div>
        <div className="text-sm text-muted-foreground">
          x = <span className="font-mono text-foreground">{showVec(shown)}</span>
          {sliding && <span> (sliding along the null space)</span>}
        </div>
        <DemoCallout tone={k === 0 ? 'teal' : 'rose'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.nullSpace}>null space N(A): sent to 0</Key>
          {k > 0 && k < n && (
            <Key colour={INK.nullSpace} dashed>
              x + N(A): all land on Ax
            </Key>
          )}
          <Key colour={INK.column}>column space C(A): every output</Key>
          <Key colour={INK.vector}>input x</Key>
          <Key colour={INK.image}>output Ax</Key>
          <Key colour={INK.e1}>
            Ae<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            Ae<sub>2</sub>
          </Key>
          {size === 3 && (
            <Key colour={INK.e3}>
              Ae<sub>3</sub>
            </Key>
          )}
        </Legend>
        <DemoNote>
          The first picture is the space of inputs, the second the space of outputs. A rose rod or sheet is the null space and a lattice of dots
          means a whole space. The rank is found exactly, by row reduction in fractions. {size === 3 ? 'Drag either picture to turn it.' : 'Drag the white handle; the arrow keys move it too.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

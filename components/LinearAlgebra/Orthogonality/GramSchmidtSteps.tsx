'use client';

import React, { useMemo, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { columns, norm, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { gramSchmidtStages } from '@/lib/linear-algebra/orthogonality';
import { useStepper } from '../Determinants/stepper';
import { BASIS, INK } from '../shared/canvas';
import { MatrixInput } from '../shared/MatrixView';
import { clamp } from '../shared/ui';
import { GramSchmidtScene } from './GramSchmidtScene';
import { GsReadout } from './GsReadout';
import { picture, sub } from './gsPicture';

/**
 * Demo 2, "Gram–Schmidt, step by step". Three vectors in 3D (typed, or from presets that include a
 * nearly dependent and a dependent set), or two vectors in the plane that you drag. Play / Step runs
 * the stages from `gramSchmidtStages`: q₁ = a₁/|a₁|; then each later vector minus its shadows on the
 * q's so far, normalised. Changing the input keeps the current stage, so the picture follows the edit.
 */

const BEAT = 1.5;

const PRESETS: { id: string; label: string; a: Matrix }[] = [
  { id: 'mix', label: 'A mix', a: [[2, 1, 0.5], [0, 1.5, -1], [0.5, 1, 2]] },
  { id: 'nearly', label: 'Nearly dependent', a: [[2, 0.5, 2.5], [0.5, 2, 2.5], [0, 0.5, 0.6]] },
  { id: 'dependent', label: 'Dependent', a: [[2, 0.5, 2.5], [0.5, 2, 2.5], [0, 0.5, 0.5]] },
  { id: 'orthogonal', label: 'Already orthogonal', a: [[2, 0, 0], [0, 0, -1], [0, 1.5, 0]] },
  { id: 'repeat', label: 'a₂ = 2a₁', a: [[1, 2, 0], [1, 2, 1], [0.5, 1, 2]] },
];

function Panel3D() {
  const [a, setA] = useState<Matrix>(PRESETS[0].a);
  const [preset, setPreset] = useState('mix');
  const vectors = useMemo(() => columns(a), [a]);
  const stages = useMemo(() => gramSchmidtStages(vectors), [vectors]);
  const stepper = useStepper(stages.length, BEAT);
  const k = Math.min(stepper.k, stages.length);

  const choose = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPreset(id);
    setA(p.a.map((r) => r.slice()));
    stepper.reset();
  };

  return (
    <>
      <GramSchmidtScene vectors={vectors} stages={stages} k={k} />
      <DemoControls>
        <OptionGroup aria-label="Start from a preset set of vectors" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <MatrixInput
          label={
            <span>
              [a<sub>1</sub> a<sub>2</sub> a<sub>3</sub>] =
            </span>
          }
          value={a}
          onChange={(next) => {
            setPreset('');
            setA(next);
          }}
          min={-3}
          max={3}
          step={0.1}
          ariaLabel="The input vectors a one, a two and a three, as the columns of a matrix"
        />
        <GsReadout
          vectors={vectors}
          stages={stages}
          k={k}
          running={stepper.running}
          onToggle={stepper.toggle}
          onStep={stepper.step}
          onReset={stepper.reset}
          note="Drag to turn the view; z points up. The inputs are the columns you type; the bright one is being worked on. The faint teal line or sheet is the span of the q’s found so far: a remainder is what sticks out of it."
        />
      </DemoControls>
    </>
  );
}

type Id = 'a1' | 'a2';
const VIEW = { xMin: -3.6, xMax: 3.6, yMin: -2.6, yMax: 3 };
const snap = (x: number, lim: number) => Math.round(clamp(x, -lim, lim) * 10) / 10;

function Panel2D() {
  const [vectors, setVectors] = useState<Vec[]>([
    [2.5, 0.5],
    [1.5, 2],
  ]);
  const stages = useMemo(() => gramSchmidtStages(vectors), [vectors]);
  const stepper = useStepper(stages.length, BEAT);
  const k = Math.min(stepper.k, stages.length);

  const { ref, bind } = useBoard<Id>({
    view: VIEW,
    initial: { a1: { x: 2.5, y: 0.5 }, a2: { x: 1.5, y: 2 } },
    constrain: (id, p, all) => {
      const q = { x: snap(p.x, 3.4), y: snap(p.y, 2.8) };
      const next = { ...all, [id]: q };
      setVectors([
        [next.a1.x, next.a1.y],
        [next.a2.x, next.a2.y],
      ]);
      return q;
    },
    deps: [stages, k],
    draw: (b) => {
      const pic = picture(stages, k, 2);
      const P = (v: Vec) => ({ x: v[0], y: v[1] });
      const o = { x: 0, y: 0 };
      b.grid(1);
      b.axes(1);
      if (!pic.done && pic.active !== null && pic.qs.length === 1) b.line(o, P(pic.qs[0]), { colour: 'rgba(45, 212, 191, 0.35)', width: 1, dash: [6, 5] });
      vectors.forEach((a, j) => {
        const on = pic.active === j || (k === 0 && !pic.done);
        if (norm(a) > 1e-9) b.arrow(o, P(a), on ? INK.vector : '#64748b', on ? 2.5 : 1.5);
        b.handle(P(a), undefined, on ? INK.vector : '#94a3b8');
        b.text(P(a), `a_${j + 1}`, { colour: on ? INK.vector : '#94a3b8', dx: 10, dy: -10 });
      });
      if (pic.active !== null) {
        const a = P(vectors[pic.active]);
        for (const s of pic.shadows) {
          b.segment(a, P(s.vector), { colour: INK.projection, width: 1, dash: [3, 3] });
          if (norm(s.vector) > 1e-9) b.arrow(o, P(s.vector), INK.projection, 4);
        }
        if (pic.remainder && norm(pic.remainder) > 1e-9) {
          if (pic.shadowSum) b.segment(P(pic.shadowSum), a, { colour: INK.error, width: 1.5, dash: [5, 4] });
          b.arrow(o, P(pic.remainder), INK.error, 3);
          b.text(P(pic.remainder), `r_${pic.active + 1}`, { colour: INK.error, dx: -12, dy: -10 });
        }
      }
      pic.qs.forEach((q, i) => {
        b.arrow(o, P(q), BASIS[i], 4);
        b.text(P(q), `q_${i + 1}`, { colour: BASIS[i], dx: 8, dy: 14 });
      });
      if (pic.qs.length === 2) b.angle(o, P(pic.qs[0]), P(pic.qs[1]), { colour: '#cbd5e1', radiusPx: 14 });
      b.point(o, INK.text, 3);
    },
  });

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="Gram–Schmidt in the plane: drag the tips of a one and a two"
      />
      <DemoControls>
        <GsReadout
          vectors={vectors}
          stages={stages}
          k={k}
          running={stepper.running}
          onToggle={stepper.toggle}
          onStep={stepper.step}
          onReset={stepper.reset}
          note={`Drag the tips of a${sub(0)} and a${sub(1)}, even mid-run: the stage stays and its numbers follow. Lay a₂ along a₁ to see the remainder vanish.`}
        />
      </DemoControls>
    </>
  );
}

export function GramSchmidtSteps() {
  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the view"
          options={[
            { value: '3d', label: 'Three vectors in 3D' },
            { value: '2d', label: 'Two vectors in the plane' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
      </div>
      {mode === '3d' ? <Panel3D /> : <Panel2D />}
    </DemoFrame>
  );
}


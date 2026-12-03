'use client';

import React, { useMemo, useState } from 'react';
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
import { makeBoard, type View } from '@/components/Geometry/shared/board';
import { det, fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { NAMED_PAIRS, TRANSFORMS, commutes, productColumn, productTrace } from '@/lib/linear-algebra/composition';
import { MatrixInput, MatrixView } from '../shared/MatrixView';
import { BASIS, INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { F_SHAPE, I2, apply, drawMatrixScene, ease, lerpMatrix, viewFor } from './plane';

/**
 * Doing B and then A. Three small boards show the F at the start, after B and after A; Play moves
 * it from stage to stage. "Swap the order" adds the two finished pictures, AB and BA, side by side.
 * The product is shown with each column in its basis colour: column j of AB is A applied to column
 * j of B.
 */

type PresetId = (typeof TRANSFORMS)[number]['id'] | 'custom';

const PRESET_OPTIONS: { value: PresetId; label: string }[] = [
  ...TRANSFORMS.map((t) => ({ value: t.id as PresetId, label: t.label })),
  { value: 'custom', label: 'Custom' },
];

const presetMatrix = (id: PresetId): Matrix | null => TRANSFORMS.find((t) => t.id === id)?.matrix.map((r) => r.slice()) ?? null;

const presetOf = (m: Matrix): PresetId => TRANSFORMS.find((t) => t.matrix.every((r, i) => r.every((x, j) => x === m[i][j])))?.id ?? 'custom';

/** Stages per second when playing. */
const SPEED = 0.7;

function StageBoard({
  title,
  matrix,
  ghost,
  view,
  active,
  ariaLabel,
  other,
}: {
  title: React.ReactNode;
  matrix: Matrix;
  ghost: Matrix | null;
  view: View;
  active?: boolean;
  ariaLabel: string;
  /** A second finished shape drawn as a dashed outline, for comparing AB with BA. */
  other?: { matrix: Matrix; name: string };
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, view);
      drawMatrixScene(b, matrix, { ghost });
      if (other) {
        const pts = F_SHAPE.map((p) => apply(other.matrix, p));
        b.polygon(pts, { colour: INK.vector, width: 1.5, dash: [6, 4] });
        const top = pts.reduce((best, p) => (p.y > best.y ? p : best), pts[0]);
        b.text(top, other.name, { colour: INK.vector, dy: -10, align: 'center' });
      }
    },
    [matrix, ghost, view, other],
  );
  return (
    <figure className="min-w-0">
      <figcaption className={`mb-1 text-xs ${active ? 'font-semibold text-indigo-300' : 'text-muted-foreground'}`}>{title}</figcaption>
      <canvas
        ref={ref}
        role="img"
        aria-label={ariaLabel}
        className={`h-[210px] w-full rounded-md border ${active ? 'border-indigo-400' : 'border-transparent'}`}
      />
    </figure>
  );
}

function MatrixChooser({
  name,
  role,
  value,
  onChange,
}: {
  name: string;
  role: string;
  value: Matrix;
  onChange: (m: Matrix) => void;
}) {
  const preset = presetOf(value);
  return (
    <div className="space-y-2">
      <div className="text-xs text-muted-foreground">
        {role}, <span className="font-semibold text-foreground">{name}</span>:
      </div>
      <OptionGroup<PresetId>
        aria-label={`Transformation ${name}`}
        options={PRESET_OPTIONS}
        value={preset}
        onValueChange={(id) => {
          const m = presetMatrix(id);
          if (m) onChange(m);
        }}
      />
      <MatrixInput
        label={`${name} =`}
        value={value}
        onChange={onChange}
        columnColours={BASIS}
        min={-3}
        max={3}
        step={0.5}
        ariaLabel={`Entries of ${name}`}
      />
    </div>
  );
}

const vecText = (v: readonly number[] | null) => (v ? `(${v.map((x) => fmt(x, 2)).join(', ')})` : '—');

export function OneAfterTheOther() {
  const [a, setA] = useState<Matrix>(() => presetMatrix('rotate')!);
  const [b, setB] = useState<Matrix>(() => presetMatrix('shear')!);
  const [compare, setCompare] = useState(false);
  const [t, setT] = useState(2);
  const [target, setTarget] = useState(2);
  const running = t !== target;

  useAnimationLoop((dt) => {
    setT((cur) => {
      const step = dt * SPEED;
      return cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
    });
  }, running);

  const ab = useMemo(() => productTrace(a, b)!.product, [a, b]);
  const ba = useMemo(() => productTrace(b, a)!.product, [a, b]);
  const verdict = useMemo(() => commutes(a, b), [a, b]);
  const view = useMemo(() => viewFor([I2, a, b, ab, ba]), [a, b, ab, ba]);

  const s1 = ease(Math.min(1, Math.max(0, t)));
  const s2 = ease(Math.min(1, Math.max(0, t - 1)));
  const afterB = useMemo(() => lerpMatrix(I2, b, s1), [b, s1]);
  const afterBA = useMemo(() => lerpMatrix(afterB, ab, s2), [afterB, ab, s2]);

  const play = () => {
    if (running) {
      setTarget(t);
      return;
    }
    if (t >= 2) setT(0);
    setTarget(2);
  };
  const step = () => {
    if (t >= 2) {
      setT(0);
      setTarget(1);
      return;
    }
    setTarget(Math.min(2, Math.floor(t + 1e-9) + 1));
  };
  const reset = () => {
    setT(0);
    setTarget(0);
  };
  const choose = (setter: (m: Matrix) => void) => (m: Matrix) => {
    setter(m);
    setT(2);
    setTarget(2);
  };

  const columns = [0, 1].map((j) => productColumn(a, b, j));
  const same = verdict?.commute ?? false;
  const pair = NAMED_PAIRS.find(
    (p) => p.a.every((r, i) => r.every((x, j) => x === a[i][j])) && p.b.every((r, i) => r.every((x, j) => x === b[i][j])),
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StageBoard title="1. Start" matrix={I2} ghost={null} view={view} ariaLabel="The letter F on the original grid" />
          <StageBoard
            title={<>2. After B</>}
            matrix={afterB}
            ghost={I2}
            view={view}
            active={running && t < 1}
            ariaLabel="The F after the transformation B"
          />
          <StageBoard
            title={<>3. After B, then A: the matrix AB</>}
            matrix={afterBA}
            ghost={afterB}
            view={view}
            active={running && t >= 1}
            ariaLabel="The F after B and then A, which is the single transformation AB"
          />
        </div>
        {compare && (
          <div className="grid grid-cols-2 gap-3">
            <StageBoard
              title="AB: B first, then A"
              matrix={ab}
              ghost={null}
              view={view}
              other={{ matrix: ba, name: 'BA' }}
              ariaLabel="The F after AB, with the result of BA as a dashed outline"
            />
            <StageBoard
              title="BA: A first, then B"
              matrix={ba}
              ghost={null}
              view={view}
              other={{ matrix: ab, name: 'AB' }}
              ariaLabel="The F after BA, with the result of AB as a dashed outline"
            />
          </div>
        )}
        <Legend>
          <Key colour={INK.e1}>where e₁ lands (first column)</Key>
          <Key colour={INK.e2}>where e₂ lands (second column)</Key>
          <Key colour={INK.image}>the F after the step</Key>
          <Key colour="rgba(226, 232, 240, 0.6)" dashed>
            where it was before the step
          </Key>
        </Legend>
      </div>

      <DemoControls>
        <div className="grid gap-4 md:grid-cols-2">
          <MatrixChooser name="B" role="First" value={b} onChange={choose(setB)} />
          <MatrixChooser name="A" role="Then" value={a} onChange={choose(setA)} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try a pair:</span>
          {NAMED_PAIRS.map((p) => (
            <ActionButton
              key={p.id}
              onClick={() => {
                choose(setA)(p.a.map((r) => r.slice()));
                setB(p.b.map((r) => r.slice()));
                setCompare(true);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={play} onStep={step} onReset={reset} />
          <ToggleButton pressed={compare} onPressedChange={setCompare}>
            Swap the order: show BA too
          </ToggleButton>
        </div>

        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <MatrixView label="AB =" entries={ab} columnColours={BASIS} />
          {compare && <MatrixView label="BA =" entries={ba} columnColours={BASIS} />}
        </div>
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>
            <span style={{ color: INK.e1 }}>Column 1 of AB</span> = A times column 1 of B = A·{vecText(b.map((r) => r[0]))} ={' '}
            {vecText(columns[0])}
          </p>
          <p>
            <span style={{ color: INK.e2 }}>Column 2 of AB</span> = A times column 2 of B = A·{vecText(b.map((r) => r[1]))} ={' '}
            {vecText(columns[1])}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(det(b), 2)} label="det B (area factor)" />
          <DemoStat value={fmt(det(a), 2)} label="det A" />
          <DemoStat value={fmt(det(ab), 2)} label="det AB = det A × det B" />
          <DemoStat value={same ? 'yes' : 'no'} label="AB = BA?" tone={same ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={same ? 'emerald' : undefined}>
          {pair
            ? pair.note
            : same
              ? 'These two commute: either order lands the F in the same place. That is the exception, not the rule.'
              : 'The two orders land the F in different places, so AB ≠ BA. Turn on the swap to see both finished pictures side by side.'}
        </DemoCallout>
        <DemoNote>
          The product AB means B first, then A: read it right to left, like f(g(x)). Grid lines are mapped through each matrix; the faint grid is the original. Each
          matrix entry box takes steps of 0.5 between −3 and 3.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Tube3, type Vec3, scattered, twoScale, voxelize } from '@/lib/kakeya/tubes3d';
import { WolffSearch, boxVolume, slabPacked } from '@/lib/kakeya/sticky';
import { TubeViewer3D } from '../shared/TubeViewer3D';
import { INK, makeView, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, num } from '../shared/format';

/**
 * The Convex Wolff Axioms checked live: for a family of δ-tubes, search for the box of a chosen shape
 * containing the most tubes, and compare the count with C·|W|·δ⁻².
 */

type Family = 'separated' | 'slab' | 'sticky';
type Shape = 'slab' | 'plank' | 'fat';

const AMBER = 0xfbbf24;
const EMERALD = 0x34d399;
const ROSE = 0xfb7185;

function makeFamily(family: Family, delta: number, seed: number): Tube3[] {
  const n = Math.min(160, Math.round(1 / (delta * delta)));
  if (family === 'separated') return scattered(n, 0.35, seed);
  if (family === 'slab') return slabPacked(n, seed);
  const coarse = Math.max(4, Math.round(Math.sqrt(n)));
  return twoScale(coarse, Math.max(2, Math.round(n / coarse)), 3 * delta, true, seed);
}

function defaultSides(shape: Shape, delta: number): [number, number, number] {
  if (shape === 'slab') return [1.5, 1.5, 1.5 * delta];
  if (shape === 'plank') return [1 + 2 * delta, Math.sqrt(delta), 1.5 * delta];
  return [1 + 2 * delta, 3 * delta, 3 * delta];
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function WolffAxioms() {
  const [family, setFamily] = useState<Family>('slab');
  const [shape, setShape] = useState<Shape>('slab');
  const [delta, setDelta] = useState(0.1);
  const [sides, setSides] = useState<[number, number, number]>(defaultSides('slab', 0.1));
  const [C, setC] = useState(2);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);

  const tubes = useMemo(() => makeFamily(family, delta, seed), [family, delta, seed]);
  const union = useMemo(() => voxelize(tubes, delta / 2, 48), [tubes, delta]);

  const search = useRef<WolffSearch | null>(null);
  const key = `${family}|${delta}|${seed}|${sides.join(',')}`;
  const keyRef = useRef('');
  if (keyRef.current !== key) {
    keyRef.current = key;
    search.current = new WolffSearch(tubes, delta, sides, 100);
  }
  const s = search.current!;
  useChunkedLoop(
    (budget) => {
      const more = s.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    !s.done,
    { budgetMs: 12 }
  );

  const best = s.best;
  const violated = best.ratio > C;
  const containedSet = useMemo(() => new Set(best.contained), [best.contained]);
  const colours = useMemo(() => tubes.map((_, i) => (containedSet.has(i) ? (violated ? ROSE : EMERALD) : AMBER)), [tubes, containedSet, violated]);

  // Cross-section in the box's frame: across the box (middle side horizontal, thin side vertical).
  const section = useCanvas(
    (ctx, width, height) => {
      const box = best.box;
      if (!box) return;
      const { e2, e3 } = box.frame;
      const span = Math.max(1.2, sides[1] * 1.3);
      const aspect = width / Math.max(1, height);
      const view = makeView(width, height, [-span / 2, span / 2], [-span / (2 * aspect), span / (2 * aspect)], 10);
      const proj = (p: Vec3): [number, number] => {
        const q: Vec3 = [p[0] - box.centre[0], p[1] - box.centre[1], p[2] - box.centre[2]];
        return [dot(q, e2), dot(q, e3)];
      };
      ctx.lineCap = 'round';
      tubes.forEach((t, i) => {
        const a = proj(t.a);
        const b = proj(t.b);
        const inside = containedSet.has(i);
        ctx.strokeStyle = inside ? (violated ? INK.gap : INK.proved) : INK.tubeSoft;
        ctx.lineWidth = Math.max(1, delta * view.scale);
        ctx.globalAlpha = inside ? 0.8 : 0.5;
        ctx.beginPath();
        ctx.moveTo(view.x(a[0]), view.y(a[1]));
        ctx.lineTo(view.x(b[0]), view.y(b[1]));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(view.x(-sides[1] / 2), view.y(sides[2] / 2), sides[1] * view.scale, sides[2] * view.scale);
      ctx.setLineDash([]);
    },
    [best, tubes, containedSet, violated, sides, delta]
  );

  const pickShape = (sh: Shape) => {
    setShape(sh);
    setSides(defaultSides(sh, delta));
  };
  const pickDelta = (d: number) => {
    setDelta(d);
    setSides(defaultSides(shape, d));
  };
  const setSide = (i: number, v: number) => {
    const next = sides.slice() as [number, number, number];
    next[i] = v;
    setSides(next);
  };

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <TubeViewer3D tubes={tubes} radius={delta / 2} colours={colours} opacity={0.4} height={320} ariaLabel={`${tubes.length} tubes; those inside the best box found are coloured; drag to rotate`} />
        <div className="space-y-3">
          <canvas
            ref={section}
            className="h-[200px] w-full rounded"
            role="img"
            aria-label="The tubes seen along the long side of the best box found, with the box's cross-section dashed"
          />
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={best.contained.length} label={s.done ? 'most tubes found in one box' : `searching… ${Math.round(100 * s.progress)}%`} tone={violated ? 'rose' : 'emerald'} />
            <DemoStat value={num(best.allowance, 3)} label="|W|·δ⁻²" />
            <DemoStat value={fixed(best.ratio, 2)} label={`ratio (allowed up to C = ${C})`} alarming={violated} />
            <DemoStat value={fixed(union.sumVolumes > 0 ? union.volume / union.sumVolumes : 0, 2)} label="union volume ÷ Σ|T|" tone="amber" />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Family"
            options={[
              { value: 'separated', label: 'Separated directions' },
              { value: 'slab', label: 'Packed in a slab' },
              { value: 'sticky', label: 'Sticky clusters' },
            ]}
            value={family}
            onValueChange={(v) => setFamily(v as Family)}
          />
          <ActionButton onClick={() => setSeed((v) => v + 1)}>New family</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Convex set W:</span>
          <OptionGroup
            aria-label="Shape of W"
            options={[
              { value: 'slab', label: 'Slab' },
              { value: 'plank', label: 'Plank' },
              { value: 'fat', label: 'Fat tube' },
            ]}
            value={shape}
            onValueChange={(v) => pickShape(v as Shape)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Tube width δ (about δ⁻² tubes)" min={0.08} max={0.16} step={0.01} value={delta} displayValue={fixed(delta, 2)} onValueChange={pickDelta} />
          <LabeledSlider label="Constant C" min={1} max={10} step={0.5} value={C} displayValue={fixed(C, 1)} onValueChange={setC} />
          <LabeledSlider label="W: thin side" min={delta} max={0.6} step={0.01} value={Math.min(sides[2], sides[1])} displayValue={fixed(sides[2], 2)} onValueChange={(v) => setSide(2, Math.min(v, sides[1]))} />
          <LabeledSlider label="W: middle side" min={delta} max={1.6} step={0.01} value={sides[1]} displayValue={fixed(sides[1], 2)} onValueChange={(v) => setSide(1, Math.max(v, sides[2]))} />
          <LabeledSlider label="W: long side" min={1 + delta} max={1.6} step={0.01} value={sides[0]} displayValue={fixed(sides[0], 2)} onValueChange={(v) => setSide(0, Math.max(v, sides[1]))} />
        </div>
        <Legend>
          <Key colour={INK.tube}>tubes</Key>
          <Key colour={INK.proved}>inside W, within the allowance</Key>
          <Key colour={INK.gap}>inside W, too many</Key>
          <Key colour={INK.text} dashed>
            W seen end-on
          </Key>
        </Legend>
        <WolffCallout family={family} count={best.contained.length} allowance={best.allowance} C={C} done={s.done} volume={boxVolume(sides)} unionRatio={union.sumVolumes > 0 ? union.volume / union.sumVolumes : 0} />
        <DemoNote>
          A tube is the set of points within δ/2 of a unit segment; it lies in a box exactly when its segment lies in the box shrunk by δ/2 on every face, so
          containment is tested exactly. The search tries about a hundred orientations, with the long side along a tube and the thin side across the plane of two
          tubes, and for each places the box against every tube in turn. It can miss the best box, so a reported count is a lower bound for the true maximum, and a
          violation it reports is real. Union volume is measured on a 48³ voxel grid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function WolffCallout({
  family,
  count,
  allowance,
  C,
  done,
  volume,
  unionRatio,
}: {
  family: Family;
  count: number;
  allowance: number;
  C: number;
  done: boolean;
  volume: number;
  unionRatio: number;
}) {
  if (!done) return <DemoCallout>Searching orientations…</DemoCallout>;
  const ratio = allowance > 0 ? count / allowance : 0;
  if (ratio > C)
    return (
      <DemoCallout tone="rose">
        This box, of volume {fixed(volume, 3)}, contains {count} tubes, but the axioms allow only about C·|W|·δ⁻² = {num(C * allowance, 3)}. The family violates the
        Convex Wolff Axioms: too many tubes crowd into one convex set. Such families can have small unions, here {fixed(unionRatio, 2)} of Σ|T|, and the theorem says
        nothing about them.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="emerald">
      The fullest box of this shape found holds {count} tube{count === 1 ? '' : 's'}, within C·|W|·δ⁻² = {num(C * allowance, 3)}.{' '}
      {family === 'slab' ? 'Try the slab shape: this family hides its excess in one thin slab.' : 'Try other shapes and sizes to hunt for a violation.'} For families that
      satisfy the axioms for every convex W, Wang and Zahl’s main theorem says the union has volume at least about Σ|T|, up to a factor δ<sup>ε</sup>; this family’s
      union measures {fixed(unionRatio, 2)} of Σ|T| at this coarse resolution.
    </DemoCallout>
  );
}

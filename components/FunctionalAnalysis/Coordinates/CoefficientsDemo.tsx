'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { family, project, shape, size, type BasisId, type Curve } from '@/lib/functional-analysis/curves';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, layout, Legend, line, pointsOf, Shapes, SketchPad, Stage } from '../shared/kit';

const COUNT = 32;
const NAMES: Record<BasisId, string> = { sines: 'Waves', steps: 'Haar’s steps', polynomials: 'Polynomials' };
const AXES = { x: [0, COUNT] as const, y: [-1, 1] as const, yTicks: [-1, 0, 1], left: 34, right: 12, top: 26, bottom: 40, yName: 'coordinates. Drag any of them', xName: 'number of the basis function' };
export function CoefficientsDemo() {
  const [f, setF] = useState<Curve>(() => shape('step'));
  const [id, setId] = useState<BasisId>('sines');
  const [keep, setKeep] = useState(8);
  const [picked, setPicked] = useState(2);
  const basis = useMemo(() => family(id, COUNT), [id]);
  const { parts } = useMemo(() => project(f, basis), [f, basis]);
  const { shadow } = useMemo(() => project(f, basis.slice(0, keep)), [f, basis, keep]);
  const whole = size(f, 'two') ** 2;
  const caught = parts.slice(0, keep).reduce((s, c) => s + c * c, 0);
  const setPart = (k: number, v: number) => {
    const by = clamp(v, -1, 1) - parts[k];
    setF((g) => g.map((q, i) => q + by * basis[k][i]));
  };
  return (
    <DemoFrame>
      <SketchPad f={f} onDraw={setF} name="The function and the sum of its first parts" axes={{ y: [-1.5, 1.5] }} under={(_, c) => c.curve(pointsOf(basis[picked].map((v) => v * 0.45)), INK.aid, 1.3, [4, 4])} over={(_, c) => c.curve(pointsOf(shadow), INK.out, 2.4)} />
      <Stage<{ k: number }>
        label={`Its first ${COUNT} coordinates. Coordinate ${picked + 1} is ${fmt(parts[picked], 2)}. Left and right arrow keys choose one, up and down change it.`}
        height={() => 210}
        onKeyDown={(e) => {
          const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          const up = { ArrowUp: 0.05, ArrowDown: -0.05 }[e.key];
          if (!d && !up) return;
          e.preventDefault();
          if (d) setPicked((k) => clamp(k + d, 0, COUNT - 1));
          else setPart(picked, parts[picked] + up!);
        }}
        pointer={{
          start: (px, py, w, h) => { const l = layout(w, h, AXES); const k = clamp(Math.floor(l.atX(px)), 0, COUNT - 1); setPicked(k); setPart(k, l.atY(py)); return { k }; },
          move: (_x, py, { k }, w, h) => setPart(k, layout(w, h, AXES).atY(py)),
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { ...AXES, xTicks: [] });
          line(ctx, c.left, c.Y(0), c.right, c.Y(0), INK.axis);
          parts.forEach((v, k) => {
            const x = c.X(k + 0.5);
            line(ctx, x, c.Y(0), x, c.Y(clamp(v, -1, 1)), k === picked ? INK.aid : k < keep ? INK.out : INK.old, Math.max(3, w / 90));
            c.dot(k + 0.5, clamp(v, -1, 1), k === picked ? INK.aid : k < keep ? INK.out : INK.old, k === picked ? 5 : 3);
          });
          line(ctx, c.X(keep), c.top, c.X(keep), c.bottom, INK.dim, 1.2, [4, 4]);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the function</Key>
          <Key colour={INK.out}>its first {keep} parts, added up</Key>
          <Key colour={INK.aid} dashed>basis function {picked + 1}</Key>
        </Legend>
        <OptionGroup aria-label="Basis" value={id} onValueChange={setId} options={(Object.keys(NAMES) as BasisId[]).map((k) => ({ value: k, label: NAMES[k] }))} />
        <LabeledSlider label="Parts to add up" value={keep} min={1} max={COUNT} onValueChange={setKeep} />
        <Shapes onPick={(g) => setF(g)} only={['hill', 'slope', 'step', 'mixed']}>
          <ActionButton onClick={() => setF(new Float64Array(f.length))}>Zero</ActionButton>
        </Shapes>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(caught, 3)} label={`squares of the first ${keep} coordinates, added up`} />
          <DemoStat value={fmt(whole, 3)} label="squared length of the function" />
          <DemoStat value={fmt(Math.sqrt(Math.max(0, whole - caught)), 3)} label="distance still to go" />
        </div>
        <Callout>
          {whole < 1e-9
            ? <>The function is 0 and so are all its coordinates. Draw above, or pull a coordinate below.</>
            : <>Draw above and the coordinates follow; pull a coordinate and the drawing follows. Neither picture is more real than the other. In {NAMES[id].toLowerCase()}, the first {keep} coordinates hold {fmt((100 * caught) / whole, 1)}% of the squared length. Another basis would share it out differently.</>}
        </Callout>
        <DemoNote>Coordinate k is the inner product of the function with the k-th basis function. Alfréd Haar’s steps date from 1909. Only {COUNT} of the coordinates are shown.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

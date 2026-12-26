'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ellipseNorm, parallelogram, plus, pNormOf, type Vec } from '@/lib/functional-analysis/planes';
import { arrow, Callout, clamp, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, mapped, Pair, Panel, planeAxes, planeOf, region, SMALL, Stage } from '../shared/kit';

const HALF = 2.1;
export function ParallelogramDemo() {
  const [kind, setKind] = useState<'p' | 'ellipse'>('p');
  const [s, setS] = useState(0);
  const [stretch, setStretch] = useState(1.5);
  const [x, setX] = useState<Vec>([1, 0]);
  const [y, setY] = useState<Vec>([0, 1]);
  const p = 1 / (1 - s / 40);
  const norm = useMemo(() => (kind === 'p' ? pNormOf(s === 40 ? Infinity : p) : ellipseNorm(stretch, 0.5)), [kind, s, p, stretch]);
  const ratio = parallelogram(norm, x, y);
  const [sum, gap] = [plus(x, y), plus(x, y, -1)];
  const squares = [norm.size(sum) ** 2, norm.size(gap) ** 2, 2 * norm.size(x) ** 2, 2 * norm.size(y) ** 2];
  // The extreme values this ball can give, over a fan of directions and lengths.
  const [low, high] = useMemo(() => {
    let [a, b] = [Infinity, 0];
    for (let i = 0; i < 48; i++)
      for (let j = 0; j < 48; j++)
        for (const k of [0.4, 0.7, 1]) {
          const r = parallelogram(norm, [Math.cos((i * Math.PI) / 48), Math.sin((i * Math.PI) / 48)], [k * Math.cos((j * Math.PI) / 48), k * Math.sin((j * Math.PI) / 48)]);
          a = Math.min(a, r);
          b = Math.max(b, r);
        }
    return [Math.min(a, ratio), Math.max(b, ratio)];
  }, [norm, ratio]);
  const law = high - low < 1e-6;
  const name = s === 40 ? '∞' : fmt(p, 2);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Two vectors, their sum and their difference" tone={INK.one}>
          <Stage
            label="A parallelogram with both its diagonals, and the unit ball"
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, HALF);
              planeAxes(ctx, w, h, v);
              region(ctx, mapped(v, norm.edge), INK.crowdSoft, INK.crowd, 1.8);
              const [o, a, b, c] = mapped(v, [[0, 0], x, y, sum]);
              line(ctx, ...a, ...c, INK.dim, 1.2, [4, 4]);
              line(ctx, ...b, ...c, INK.dim, 1.2, [4, 4]);
              arrow(ctx, ...o, ...c, INK.out, 2.6, 10);
              line(ctx, ...a, ...b, INK.gap, 2.6);
              arrow(ctx, ...o, ...a, INK.one, 3, 10);
              arrow(ctx, ...o, ...b, INK.two, 3, 10);
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, HALF);
              const keep = (q: Vec): Vec => [clamp(q[0], -1.4, 1.4), clamp(q[1], -1.4, 1.4)];
              return ([[x, setX, 'x', INK.one], [y, setY, 'y', INK.two]] as const).map(([q, set, n, c]) => <Grip key={n} x={v.X(q[0])} y={v.Y(q[1])} colour={c} name={`Vector ${n}`} value={`${fmt(q[0], 2)}, ${fmt(q[1], 2)}`} onMove={(px, py) => set(keep(v.at(px, py)))} onNudge={(dx, dy) => set(keep([q[0] + 0.05 * dx, q[1] + 0.05 * dy]))} />);
            }}
          />
        </Panel>
        <Panel title="Squares on the diagonals against squares on the sides" tone={INK.dim}>
          <Stage
            label={`The squares on the diagonals make ${fmt(ratio, 3)} times those on the sides`}
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const top = Math.max(squares[0] + squares[1], squares[2] + squares[3], 0.5);
              const [base, tall, wide] = [h - 34, h - 74, Math.min(90, w / 4)];
              ([[w * 0.3, squares[0], squares[1], INK.out, INK.gap, 'diagonals'], [w * 0.7, squares[2], squares[3], INK.one, INK.two, 'sides, twice']] as const).forEach(([cx, a, b, ca, cb, n]) => {
                const [ha, hb] = [(a / top) * tall, (b / top) * tall];
                ctx.fillStyle = ca;
                ctx.fillRect(cx - wide / 2, base - ha, wide, ha);
                ctx.fillStyle = cb;
                ctx.fillRect(cx - wide / 2, base - ha - hb, wide, hb);
                label(ctx, fmt(a + b, 2), cx, base - ha - hb - 12, INK.text, 'center');
                label(ctx, n, cx, base + 14, INK.dim, 'center', SMALL);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>x + y</Key>
          <Key colour={INK.gap}>x − y</Key>
          <Key colour={INK.crowd}>unit ball</Key>
        </Legend>
        <OptionGroup aria-label="Way of measuring" value={kind} onValueChange={setKind} options={[{ value: 'p', label: 'A p-norm' }, { value: 'ellipse', label: 'An ellipse' }]} />
        {kind === 'p'
          ? <LabeledSlider label="p" value={s} min={0} max={40} onValueChange={setS} displayValue={name} />
          : <LabeledSlider label="Stretch of the ellipse" value={stretch} min={1} max={2} step={0.05} onValueChange={setStretch} displayValue={fmt(stretch, 2)} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setX([1, 0]); setY([0, 1]); }}>Along the axes</ActionButton>
          <ActionButton onClick={() => { setX([0.8, 0.8]); setY([0.8, -0.8]); }}>Along the diagonals</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(ratio, 3)} label="diagonals ÷ sides for these two" alarming={Math.abs(ratio - 1) > 0.005} />
          <DemoStat value={law ? 'always 1' : `${fmt(low, 2)} to ${fmt(high, 2)}`} label="range over all pairs tried" />
        </div>
        <Callout tone={law ? 'teal' : 'orange'}>
          {law
            ? <>The two piles are equal for every pair. That is the parallelogram law, and it holds exactly when lengths come from an inner product: this ball is {kind === 'p' || stretch === 1 ? 'the round one' : 'an ellipse, which is round after a change of axes'}, so it comes with angles.</>
            : <>For {Math.abs(ratio - 1) < 0.005 ? 'this pair the piles agree, but not for all' : 'this pair the piles differ'}. So no inner product gives these lengths, and there is no sensible way to say what a right angle is here.</>}
        </Callout>
        <DemoNote>Pascual Jordan and John von Neumann proved in 1935 that the law is all it takes: where it holds, x · y = (‖x + y‖² − ‖x − y‖²) / 4 is an inner product.</DemoNote>
        <KeepPoint name="x" x={x[0]} y={x[1]} max={2} onRestore={(a, b) => setX([a, b])} />
        <KeepPoint name="y" x={y[0]} y={y[1]} max={2} onRestore={(a, b) => setY([a, b])} />
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { angle, family, gramSchmidt, inner, mix, N, project, shape, SHAPES, size, type Curve, type ShapeId } from '@/lib/functional-analysis/curves';
import { Callout, fmt, INK, Key, label, Legend, line, Pair, Panel, pointsOf, polyline, Shapes, SketchPad, SMALL, Stage } from '../shared/kit';

const MOST = 6;
const TINTS = [INK.aid, INK.crowd, INK.two, '#f472b6', '#c4b5fd', '#fca5a5'];
export function ShadowDemo() {
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [list, setList] = useState<Curve[]>(() => [shape('slope'), shape('hill')]);
  const [open, setOpen] = useState(1);
  const [square, setSquare] = useState(false);
  const live = Math.min(open, list.length - 1);
  const e = useMemo(() => gramSchmidt(list), [list]);
  const { shadow, parts } = useMemo(() => project(f, e), [f, e]);
  const error = useMemo(() => mix(1, f, -1, shadow), [f, shadow]);
  const [F, S, R] = [size(f, 'two'), size(shadow, 'two'), size(error, 'two')];
  const turned = S > 1e-6 && R > 1e-6 ? angle(shadow, error) : null;
  const real = e.filter(Boolean).length;
  const draw = (change: (g: Curve) => Curve) => setList((l) => l.map((g, i) => (i === live ? change(g) : g)));
  const add = (id: ShapeId | 'waves') => {
    if (id === 'waves') setList(family('sines', MOST).map((g) => g.map((v) => v * 0.7)));
    else setList((l) => [...l, shape(id)]);
    setOpen(id === 'waves' ? 0 : list.length);
  };
  const shown = square ? e : list;
  const worst = Math.max(...list.map((g) => Math.abs(inner(error, g))));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A function to imitate. Draw it" tone={INK.one}>
          <SketchPad f={f} onDraw={setF} name="The function, its shadow, and what is left" under={(ctx, c) => c.curve(pointsOf(error), INK.gap, 1.4, [4, 3])} over={(_, c) => c.curve(pointsOf(shadow), INK.out, 2.4)} />
        </Panel>
        <Panel title={`Building block ${live + 1} of ${list.length}. Draw it too`} tone={TINTS[live]}>
          <SketchPad f={list[live]} onDraw={draw} colour={TINTS[live]} name={`Building block ${live + 1}`} over={(_, c) => { if (square && e[live]) c.curve(pointsOf(e[live]!.map((v) => v * 0.6)), INK.exact, 1.3, [4, 3]); }} />
        </Panel>
      </Pair>
      <Stage
        label="The building blocks, and the triangle made by the function, its shadow and the error"
        height={(w) => (w < 560 ? 250 : 170)}
        draw={(ctx, w, h) => {
          const narrow = w < 560;
          const wide = narrow ? w : w * 0.56;
          const cell = (wide - 20) / Math.max(3, Math.min(MOST, list.length));
          label(ctx, square ? 'made to stand at right angles, one after another' : 'your blocks, with the amount of each square block used', 10, 13, INK.dim, 'left', SMALL);
          shown.forEach((g, i) => {
            const x = 10 + i * cell;
            if (g) polyline(ctx, Array.from(g, (v, k): [number, number] => [x + 4 + ((k + 0.5) / N) * (cell - 10), 62 - v * (square ? 14 : 24)]), TINTS[i], 1.8);
            else label(ctx, 'nothing new', x + cell / 2, 62, INK.dim, 'center', SMALL);
            label(ctx, e[i] ? fmt(parts[i], 2) : '—', x + cell / 2, 106, TINTS[i], 'center', SMALL);
          });
          // The right triangle, to scale.
          const [x0, y0] = narrow ? [w * 0.2, h - 22] : [w * 0.62, h - 28];
          const scale = Math.min((narrow ? w * 0.6 : w * 0.32) / Math.max(1e-6, S), (narrow ? 88 : h - 56) / Math.max(1e-6, R), 170 / Math.max(0.05, F));
          const [x1, y1] = [x0 + S * scale, y0 - R * scale];
          line(ctx, x0, y0, x1, y0, INK.out, 3);
          line(ctx, x1, y0, x1, y1, INK.gap, 3);
          line(ctx, x0, y0, x1, y1, INK.one, 3);
          if (S * scale > 14 && R * scale > 14) polyline(ctx, [[x1 - 9, y0], [x1 - 9, y0 - 9], [x1, y0 - 9]], INK.dim, 1.2);
          label(ctx, `shadow ${fmt(S, 2)}`, x0, y0 + 13, INK.out, 'left', SMALL);
          label(ctx, `error ${fmt(R, 2)}`, x1 + 7, (y0 + y1) / 2, INK.gap, 'left', SMALL);
          label(ctx, `function ${fmt(F, 2)}`, (x0 + x1) / 2 - 8, (y0 + y1) / 2 - 10, INK.one, 'right', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your function</Key>
          <Key colour={INK.out}>its shadow: the best mix of the blocks</Key>
          <Key colour={INK.gap} dashed>what no mix can reach</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Draw on block</span>
          {list.map((_, i) => (
            <ActionButton key={i} primary={i === live} onClick={() => setOpen(i)} aria-label={`Draw on block ${i + 1}`}>{i + 1}</ActionButton>
          ))}
          <ActionButton disabled={list.length < 2} onClick={() => setList((l) => l.filter((_, i) => i !== live))}>Remove this one</ActionButton>
          <ToggleButton pressed={square} onPressedChange={setSquare} aria-label="Show the blocks at right angles">Show them at right angles</ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Add a block</span>
          {(['step', 'wave', 'tent', 'saw'] as const).map((id) => <ActionButton key={id} disabled={list.length >= MOST} onClick={() => add(id)}>{SHAPES[id].name}</ActionButton>)}
          <ActionButton onClick={() => add('waves')}>Six waves instead</ActionButton>
        </div>
        <Shapes onPick={(g) => setF(g)} only={['mixed', 'hill', 'step', 'saw']} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(F > 0 ? (100 * S * S) / (F * F) : 0, 1)}%`} label="of the squared length caught by the shadow" />
          <DemoStat value={turned === null ? '—' : `${fmt(turned, 1)}°`} label="angle between shadow and error" />
          <DemoStat value={fmt(worst < 5e-7 ? 0 : worst, 6)} label="largest inner product of the error with a block" />
        </div>
        <Callout tone={real < list.length ? 'orange' : undefined}>
          {real < list.length
            ? <>One of the blocks is already a mix of those before it, so it adds no new direction. {list.length} blocks, but only {real} dimension{real === 1 ? '' : 's'}.</>
            : F < 1e-6
              ? <>Your function is 0, and so is its shadow. Draw something.</>
              : R < 0.02 * F
                ? <>Almost nothing is left over. Your function lies in the space of these blocks, or as near as makes no difference.</>
                : <>Whatever you draw, the error stands at right angles to every block, and the squares add up: {fmt(S, 2)}² + {fmt(R, 2)}² = {fmt(F, 2)}². That is Pythagoras’ theorem, for curves.</>}
        </Callout>
        <DemoNote>The inner product is the average of f · g over 0 to 1, with 128 samples. The blocks are first turned into square ones by the Gram–Schmidt process; the shadow is the same whichever order they come in.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

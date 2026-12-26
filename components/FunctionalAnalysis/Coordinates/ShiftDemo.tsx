'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { family, shape, size, type Curve } from '@/lib/functional-analysis/curves';
import { fromSines, sineParts } from '@/lib/functional-analysis/operators';
import { Callout, chart, clamp, fmt, INK, Key, Legend, line, pointsOf, Shapes, SketchPad, Stage } from '../shared/kit';

const SEEN = 16;
const KEPT = 60;
type Move = 'S' | 'B';
export function ShiftDemo() {
  const [f, setF] = useState<Curve>(() => shape('hill'));
  const [moves, setMoves] = useState<Move[]>(['S']);
  const start = useMemo(() => sineParts(f, KEPT), [f]);
  const list = moves.reduce<number[]>((c, m) => (m === 'S' ? [0, ...c] : c.slice(1)), start);
  const out = useMemo(() => fromSines(list.slice(0, 100)), [list]);
  const [before, after] = [Math.sqrt(start.reduce((s, v) => s + v * v, 0)), Math.sqrt(list.reduce((s, v) => s + v * v, 0))];
  const lost = before - after > 1e-6;
  const same = Math.max(...Array.from({ length: Math.max(start.length, list.length) }, (_, k) => Math.abs((start[k] ?? 0) - (list[k] ?? 0)))) < 1e-9;
  const add = (m: Move) => setMoves((l) => (l.length < 12 ? [...l, m] : l));
  const reach = Math.max(1.2, 1.1 * size(out, 'sup'));
  return (
    <DemoFrame>
      <SketchPad f={f} onDraw={setF} name="Your function, and the one that comes out" axes={{ y: [-reach, reach], yTicks: [-1, 0, 1] }} over={(_, c) => c.curve(pointsOf(out), INK.out, 2.4)} />
      <Stage
        label="Coordinates before and after"
        height={() => 210}
        draw={(ctx, w, h) => {
          const half = h / 2;
          [[start, INK.one, 'before', 0], [list, INK.out, 'after', 1]].forEach(([p, colour, name, k]) => {
            ctx.save();
            ctx.translate(0, (k as number) * half);
            const c = chart(ctx, w, half, { x: [0, SEEN], y: [-0.8, 0.8], yTicks: [0], yName: `coordinates ${name}`, left: 30, top: 20, bottom: 8 });
            for (let i = 0; i < SEEN; i++) {
              const v = (p as number[])[i] ?? 0;
              line(ctx, c.X(i + 0.5), c.Y(0), c.X(i + 0.5), c.Y(clamp(v, -0.8, 0.8)), colour as string, Math.max(4, w / 60));
              c.dot(i + 0.5, clamp(v, -0.8, 0.8), colour as string, 3);
            }
            ctx.restore();
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>what goes in: draw it</Key>
          <Key colour={INK.out}>what comes out</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => add('S')}>Shift to the right</ActionButton>
          <ActionButton primary onClick={() => add('B')}>Shift to the left</ActionButton>
          <ActionButton onClick={() => setMoves((l) => l.slice(0, -1))} disabled={!moves.length}>Undo</ActionButton>
          <ActionButton onClick={() => setMoves([])}>Clear</ActionButton>
        </div>
        <Shapes onPick={(g) => setF(g)} only={['hill', 'tent', 'mixed']}>
          <ActionButton onClick={() => setF(family('sines', 1)[0].map((v) => 0.7 * v))}>First wave alone</ActionButton>
        </Shapes>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={moves.length ? moves.map((m) => (m === 'S' ? '→' : '←')).join(' ') : 'none'} label="shifts so far, in order" />
          <DemoStat value={fmt(before, 3)} label="length before" />
          <DemoStat value={fmt(after, 3)} label="length after" alarming={lost} />
        </div>
        <Callout tone={lost ? 'orange' : undefined}>
          {lost
            ? <>Shifting to the left pushed a first coordinate off the end, and it can’t be had back. Try right and then left: nothing is lost that way round.</>
            : !moves.length
              ? <>Shift all coordinates one place along and see what becomes of the function.</>
              : same
                ? <>You are back where you started.</>
                : <>Every coordinate moved up one place and a 0 took the first. The length is unchanged and no two functions are ever mixed up, yet there are functions this never produces: those with a first coordinate that is not 0.</>}
        </Callout>
        <DemoNote>In finitely many dimensions an operator that keeps all lengths can always be undone from both sides. Here right-then-left gives everything back and left-then-right does not. The function is kept as its first {KEPT} waves, of which {SEEN} coordinates are drawn.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

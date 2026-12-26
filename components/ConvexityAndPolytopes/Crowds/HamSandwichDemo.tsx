'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fairCut, halving, sides, type Cut } from '@/lib/polytopes/crowds';
import type { P2 } from '@/lib/polytopes/flat';
import { gaussian, random } from '@/lib/polytopes/vec';
import { chart, Callout, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, LabeledSlider, Legend, line, Pair, Panel, Stage, type Frame2 } from '../shared/kit';

const [REDS, BLUES] = [41, 31];
const crowd = (n: number, seed: number): P2[] => {
  const rnd = random(seed);
  return Array.from({ length: n }, () => [gaussian(rnd) * 0.24, gaussian(rnd) * 0.2]);
};
const drawCut = (ctx: CanvasRenderingContext2D, f: Frame2, { angle, offset }: Cut, colour: string, width: number, dash: number[] = []) => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  line(ctx, f.X(offset * c - 4 * s), f.Y(offset * s + 4 * c), f.X(offset * c + 4 * s), f.Y(offset * s - 4 * c), colour, width, dash);
};
/** One straight cut that halves two crowds at once, and the reason there always is one. */
export function HamSandwichDemo() {
  const [seed, setSeed] = useState(4);
  const [a, setA] = useState<P2>([-0.5, 0.2]);
  const [b, setB] = useState<P2>([0.45, -0.2]);
  const [turn, setTurn] = useState(35);
  const [answer, setAnswer] = useState(false);
  const red = useMemo(() => crowd(REDS, seed).map(([x, y]): P2 => [x + a[0], y + a[1]]), [seed, a]);
  const blue = useMemo(() => crowd(BLUES, seed + 500).map(([x, y]): P2 => [1.2 * x + b[0], y + b[1]]), [seed, b]);
  const own = halving(red, (turn * Math.PI) / 180);
  const now = sides(blue, own);
  const mine = sides(red, own);
  const fair = useMemo(() => fairCut(red, blue), [red, blue]);
  // How many more blue points lie on the far side than on the near side, as the line makes half a turn.
  const curve = useMemo(() => Array.from({ length: 181 }, (_, d): [number, number] => {
    const s = sides(blue, halving(red, (d * Math.PI) / 180));
    return [d, s.above - s.below];
  }), [red, blue]);
  const fairDeg = (fair.angle * 180) / Math.PI;
  const f1 = sides(blue, fair);
  const f0 = sides(red, fair);
  const good = Math.abs(now.above - now.below) <= 1;
  const bound = (p: P2): P2 => [clamp(p[0], -1.1, 1.1), clamp(p[1], -0.7, 0.7)];
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The teal line always halves the red crowd" tone={INK.cut}>
          <Stage
            label="A red crowd and a blue crowd with a line across"
            height={(w) => Math.min(400, Math.max(280, w * 0.85))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, 1.15);
              drawCut(ctx, f, own, INK.cut, 2.6);
              if (answer) drawCut(ctx, f, fair, INK.answer, 2.6, [8, 5]);
              for (const [x, y] of red) disc(ctx, f.X(x), f.Y(y), 3.8, INK.shape);
              for (const [x, y] of blue) {
                ctx.strokeStyle = INK.partner;
                ctx.lineWidth = 2;
                ctx.strokeRect(f.X(x) - 3, f.Y(y) - 3, 6, 6);
              }
            }}
            overlay={(w, h) => {
              const f = frame2(w, h, 1.15);
              return ([[a, setA, INK.shape, 'Red crowd'], [b, setB, INK.partner, 'Blue crowd']] as const).map(([p, set, colour, name]) => (
                <Grip key={name} x={f.X(p[0])} y={f.Y(p[1])} size={22} colour={colour} name={name} value={`${fmt(p[0])}, ${fmt(p[1])}`} onMove={(x, y) => set(bound(f.at(x, y)))} onNudge={(dx, dy) => set(bound([p[0] + 0.03 * dx, p[1] + 0.03 * dy]))} />
              ));
            }}
          />
        </Panel>
        <Panel title="Blue on one side less blue on the other" tone={INK.partner}>
          <Stage
            label="How the balance of the blue crowd changes as the line turns by half a turn"
            height={(w) => Math.min(400, Math.max(230, w * 0.7))}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 180], y: [-BLUES - 2, BLUES + 2], xTicks: [0, 45, 90, 135, 180], yTicks: [-30, -15, 0, 15, 30], xText: (v) => `${v}°`, yName: 'difference, in points', xName: 'turn of the line' });
              c.level(0, INK.law, [5, 5]);
              c.curve(curve, INK.partner, 2.2);
              if (answer) c.upright(fairDeg, INK.answer, [6, 4], 2);
              c.dot(turn, now.above - now.below, INK.cut, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="Turn the line" value={turn} min={0} max={180} displayValue={`${turn}°`} onValueChange={setTurn} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setAnswer(!answer)}>{answer ? 'Hide the fair cut' : 'Show the fair cut'}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 400) + 1)}>Two new crowds</ActionButton>
        </div>
        <KeepPoint name="red crowd" x={a[0]} y={a[1]} max={1.4} onRestore={(x, y) => setA(bound([x, y]))} />
        <KeepPoint name="blue crowd" x={b[0]} y={b[1]} max={1.4} onRestore={(x, y) => setB(bound([x, y]))} />
        <Legend>
          <Key colour={INK.shape} dot>{REDS} red points</Key>
          <Key colour={INK.partner}>{BLUES} blue points</Key>
          {answer && <Key colour={INK.answer} dashed>the fair cut</Key>}
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${mine.below} | ${mine.above}`} label={`red points on each side${mine.on ? `, ${mine.on} on the line` : ''}`} />
          <DemoStat value={`${now.below} | ${now.above}`} label={`blue points on each side${now.on ? `, ${now.on} on the line` : ''}`} />
        </div>
        <Callout>
          {good
            ? 'Found it. This one cut halves both crowds, as nearly as whole points allow.'
            : `Red is halved, blue is not. After half a turn the line is back where it was with its sides swapped, so the difference has changed its sign. On the way it must have passed zero.`}
          {answer ? ` The fair cut leaves ${f0.below} and ${f0.above} red, ${f1.below} and ${f1.above} blue.` : ''}
        </Callout>
        <DemoNote>With an odd number of points one of them lies on the line. In space the same is true for three crowds and one flat cut: bread, ham and cheese.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

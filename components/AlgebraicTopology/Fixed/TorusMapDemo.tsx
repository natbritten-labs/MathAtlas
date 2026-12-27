'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { torusFixed, torusNumber, type Table } from '@/lib/algebraic-topology/traces';
import { Callout, disc, INK, Key, LabeledSlider, Legend, line, Pair, Panel, signed, Stage } from '../shared/kit';

type P = [number, number];
const PRESETS: { id: string; name: string; m: Table }[] = [
  { id: 'cat', name: 'Arnold’s cat map', m: [2, 1, 1, 1] },
  { id: 'flip', name: 'Half turn', m: [-1, 0, 0, -1] },
  { id: 'quarter', name: 'Quarter turn', m: [0, -1, 1, 0] },
  { id: 'big', name: 'Stretch 3 by 2', m: [3, 0, 0, 2] },
  { id: 'shear', name: 'Shear', m: [1, 1, 0, 1] },
];
/** An F, so that turns and mirrors show. */
const SHAPE: P[] = [[0.3, 0.2], [0.42, 0.2], [0.42, 0.46], [0.62, 0.46], [0.62, 0.57], [0.42, 0.57], [0.42, 0.7], [0.72, 0.7], [0.72, 0.82], [0.3, 0.82]];
const near = (v: number) => v - Math.round(v);
/** A map of the torus given by four whole numbers and a shift. Count the points that stay, with signs. */
export function TorusMapDemo() {
  const [m, setM] = useState<Table>([2, 1, 1, 1]);
  const [preset, setPreset] = useState('cat');
  const [shift, setShift] = useState<P>([0.27, 0.16]);
  const drag = useRef<P>([0, 0]);
  const go = ([x, y]: readonly number[]): P => [m[0] * x + m[1] * y + shift[0], m[2] * x + m[3] * y + shift[1]];
  const fixed = torusFixed(m, shift);
  const number = torusNumber(m);
  const sign = Math.sign(number);
  const size = (w: number, h: number) => Math.min(w - 28, h - 24);
  const move = (dx: number, dy: number) => setShift(([x, y]) => [((x + dx) % 1 + 1) % 1, ((y + dy) % 1 + 1) % 1]);
  const spare = (w: number, h: number): [number, number, number] => { const k = size(w, h); return [k, (w - k) / 2, (h - k) / 2]; };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Colour: which way each point is moved. White: hardly at all">
          <Stage
            label={`The square whose sides are glued, with ${fixed ? fixed.length : 'no isolated'} fixed points. Arrow keys change the shift.`}
            height={(w) => Math.min(400, Math.max(290, w * 0.95))}
            draw={(ctx, w, h) => {
              const [k, X, Y] = spare(w, h);
              const n = 74;
              const c = k / n;
              for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
                const p = [(i + 0.5) / n, (j + 0.5) / n];
                const q = go(p);
                const [dx, dy] = [near(q[0] - p[0]), near(q[1] - p[1])];
                const far = Math.min(1, Math.hypot(dx, dy) / 0.5);
                ctx.fillStyle = `hsl(${(Math.atan2(dy, dx) * 180) / Math.PI + 360} ${50 + 25 * far}% ${88 - 58 * Math.sqrt(far)}%)`;
                ctx.fillRect(X + i * c, Y + k - (j + 1) * c, c + 0.7, c + 0.7);
              }
              (fixed ?? []).forEach(([x, y]) => {
                disc(ctx, X + x * k, Y + (1 - y) * k, 9, '#0a0a1a');
                disc(ctx, X + x * k, Y + (1 - y) * k, 7, sign > 0 ? INK.loop : INK.wrong);
              });
              ctx.strokeStyle = INK.mute;
              ctx.strokeRect(X, Y, k, k);
            }}
            onKeyDown={(e) => {
              const d = { ArrowRight: [0.02, 0], ArrowLeft: [-0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
              if (!d) return;
              e.preventDefault();
              move(d[0], d[1]);
            }}
          />
        </Panel>
        <Panel title="The map at work. Drag to shift the image">
          <Stage
            label="A letter F and its image on the square with glued sides. Arrow keys change the shift."
            height={(w) => Math.min(400, Math.max(290, w * 0.95))}
            draw={(ctx, w, h) => {
              const [k, X, Y] = spare(w, h);
              const at = ([x, y]: readonly number[]): P => [X + x * k, Y + (1 - y) * k];
              ctx.save();
              ctx.beginPath();
              ctx.rect(X, Y, k, k);
              ctx.clip();
              ctx.fillStyle = '#17152a';
              ctx.fillRect(X, Y, k, k);
              for (let i = 1; i < 6; i++) {
                line(ctx, ...at([i / 6, 0]), ...at([i / 6, 1]), INK.grid);
                line(ctx, ...at([0, i / 6]), ...at([1, i / 6]), INK.grid);
              }
              const draw = (pts: readonly P[], colour: string) => {
                ctx.fillStyle = colour;
                ctx.beginPath();
                pts.forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
                ctx.fill();
              };
              const image = SHAPE.map(go);
              const [lo, hi] = [0, 1].map((c) => [Math.floor(Math.min(...image.map((p) => p[c]))), Math.floor(Math.max(...image.map((p) => p[c])))]);
              for (let i = lo[0]; i <= lo[1]; i++) for (let j = hi[0]; j <= hi[1]; j++) draw(image.map(([x, y]): P => [x - i, y - j]), 'rgba(56, 189, 248, 0.6)');
              draw(SHAPE, 'rgba(251, 113, 133, 0.75)');
              (fixed ?? []).forEach((p) => disc(ctx, ...at(p), 6, sign > 0 ? INK.loop : INK.wrong));
              ctx.restore();
              ctx.strokeStyle = INK.mute;
              ctx.strokeRect(X, Y, k, k);
            }}
            pointer={{
              start: (x, y) => { drag.current = [x, y]; return 0; },
              move: (_, x, y, w, h) => {
                const k = size(w, h);
                move((x - drag.current[0]) / k, (drag.current[1] - y) / k);
                drag.current = [x, y];
              },
            }}
            onKeyDown={(e) => {
              const d = { ArrowRight: [0.02, 0], ArrowLeft: [-0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
              if (!d) return;
              e.preventDefault();
              move(d[0], d[1]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Ready-made maps" value={preset} onValueChange={(v) => { setPreset(v); setM(PRESETS.find((p) => p.id === v)!.m); }} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="grid grid-cols-2 gap-x-6 gap-y-3">
          {['long way → long way', 'short way → long way', 'long way → short way', 'short way → short way'].map((name, i) => (
            <LabeledSlider key={name} label={name} value={m[i]} min={-3} max={3} step={1} onValueChange={(v) => { setPreset(''); setM(m.map((x, k) => (k === i ? v : x)) as unknown as Table); }} displayValue={signed(m[i])} />
          ))}
        </div>
        <ActionButton onClick={() => setShift([Math.random(), Math.random()])}>Another shift</ActionButton>
        <Legend><Key colour={INK.space}>the F</Key><Key colour={INK.hollow}>its image</Key><Key colour={sign < 0 ? INK.wrong : INK.loop} dot>points that stay, each counting {sign < 0 ? '−1' : '+1'}</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fixed ? fixed.length : 'none or many'} label="points that stay where they are" tone="amber" />
          <DemoStat value={signed(number)} label={`1 − (${signed(m[0])} + ${signed(m[3])}) + (${signed(m[0] * m[3] - m[1] * m[2])}), from the action on homology`} />
        </div>
        <Callout>{fixed ? `The number ${signed(number)} was known before looking for a single point. Shifting moves ${fixed.length === 1 ? 'the one point that stays' : `the ${fixed.length} points`} about, and cannot make ${fixed.length === 1 ? 'it' : 'even one of them'} disappear.` : 'The number is 0, so nothing is promised. For most shifts no point stays. For special ones a whole curve of points does, and a hair’s breadth away they are all gone.'}</Callout>
        <DemoNote>The four numbers are the action on H₁ = ℤ². On H₀ the map acts as 1 and on H₂ as the determinant. Each point that stays counts with the sign of the determinant of I − M, which for these maps is the same everywhere.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

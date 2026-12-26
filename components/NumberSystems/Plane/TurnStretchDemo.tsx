'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { BOLD, Callout, clamp, disc, drawGrid, fade, fillArea, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makeView, PlayButtons, polyline, sgn, SMALL, Stage, useSimLoop } from '../shared/kit';

type P2 = [number, number];
const REACH = 3.4;
const mul = ([a, b]: P2, [c, d]: P2): P2 => [a * c - b * d, a * d + b * c];
/** A small flag, so that a turn, a stretch and a mirror image could be told apart. */
const FLAG: P2[] = [[0.55, 0], [0.7, 0], [0.7, 0.34], [1.15, 0.34], [1, 0.52], [1.15, 0.7], [0.55, 0.7]];
const num = (v: number) => sgn(String(Number(v.toFixed(2)) + 0));
const show = ([a, b]: P2) => `${num(a)} ${b < 0 ? '−' : '+'} ${num(Math.abs(b))}i`;
const deg = ([a, b]: P2) => (Math.atan2(b, a) * 180) / Math.PI;
const EXAMPLES: { name: string; z: P2 }[] = [{ name: 'i', z: [0, 1] }, { name: '−1', z: [-1, 0] }, { name: '1 + i', z: [1, 1] }, { name: '2', z: [2, 0] }, { name: '(1 + √3i)/2', z: [0.5, Math.sqrt(3) / 2] }];
export function TurnStretchDemo() {
  const [z, setZ] = useState<P2>([0.95, 0.42]);
  const [w0, setW0] = useState<P2>([1.4, 0.9]);
  const [mode, setMode] = useState<'flag' | 'product'>('flag');
  const [n, setN] = useState(14);
  const [t, setT] = useState(14);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLCanvasElement>(null);
  const r = Math.hypot(...z);
  const a = Math.atan2(z[1], z[0]);
  const top = mode === 'flag' ? n : 1;
  const at = Math.min(t, top);
  useSimLoop((dt) => { const next = Math.min(top, at + dt * (mode === 'flag' ? 2 : 0.6)); setT(next); if (next >= top) setRunning(false); }, running, box);
  /** z to a power that need not be whole, by turning and stretching evenly. */
  const part = (k: number): P2 => { const s = r > 0 ? r ** k : k ? 0 : 1; return [s * Math.cos(a * k), s * Math.sin(a * k)]; };
  const hold = (f: (v: P2) => void) => (x: number, y: number) => f([clamp(x, -REACH, REACH), clamp(y, -REACH, REACH)]);
  const product = mul(z, w0);
  const whole = Math.floor(at + 1e-9);
  return (
    <DemoFrame>
      <Stage
        canvasRef={box}
        height={(w) => Math.min(440, w)}
        label={mode === 'flag' ? `A flag multiplied ${whole} times by ${show(z)}` : `${show(z)} times ${show(w0)} is ${show(product)}`}
        draw={(ctx, w, h) => {
          const v = makeView(w, h, REACH);
          drawGrid(ctx, v);
          ctx.beginPath();
          ctx.arc(v.X(0), v.Y(0), v.unit, 0, 2 * Math.PI);
          ctx.strokeStyle = INK.axis;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          const to = ([x, y]: P2): P2 => [v.X(x), v.Y(y)];
          if (mode === 'flag') {
            const spiral: P2[] = [];
            for (let k = 0; k <= at * 20; k++) spiral.push(to(part(k / 20)));
            polyline(ctx, spiral, fade(INK.one, 0.7), 1.6);
            for (let k = 0; k <= whole; k++) { const m = part(k); fillArea(ctx, FLAG.map((p) => to(mul(m, p))), fade(k === whole ? INK.out : INK.two, k === whole ? 0.3 : 0.28), k ? fade(INK.two, 0.7) : INK.two, 1.4); disc(ctx, ...to(m), 3.5, INK.one); }
            fillArea(ctx, FLAG.map((p) => to(mul(part(at), p))), fade(INK.out, 0.6), INK.out, 2);
          } else {
            const now = mul(part(at), w0);
            fillArea(ctx, [to([0, 0]), to([1, 0]), to(z)], fade(INK.one, 0.22), INK.one, 2);
            fillArea(ctx, [to([0, 0]), to(w0), to(product)], fade(INK.out, 0.14), fade(INK.out, 0.6), 1.5);
            const way: P2[] = [];
            for (let k = 0; k <= 30; k++) way.push(to(mul(part((at * k) / 30), w0)));
            polyline(ctx, way, INK.out, 2, [5, 4]);
            line(ctx, v.X(0), v.Y(0), ...to(now), INK.out, 3);
            line(ctx, v.X(0), v.Y(0), ...to(w0), INK.two, 3);
            disc(ctx, ...to(now), 7, INK.out);
            label(ctx, '1', v.X(1), v.Y(0) + 14, INK.dim, 'center', SMALL);
            label(ctx, 'zw', to(product)[0] + 14, to(product)[1] - 10, INK.out, 'left', BOLD);
            label(ctx, 'w', to(w0)[0] + 13, to(w0)[1] - 10, INK.two, 'left', BOLD);
          }
          label(ctx, 'z', to(z)[0] + 13, to(z)[1] - 10, INK.one, 'left', BOLD);
        }}
        overlay={(w, h) => {
          const v = makeView(w, h, REACH);
          const move = hold((p) => { setZ(p); });
          const other = hold(setW0);
          return (
            <>
              <Grip x={v.X(z[0])} y={v.Y(z[1])} colour={INK.one} name="z" value={show(z)} onMove={(x, y) => move(v.x(x), v.y(y))} onNudge={(x, y) => move(z[0] + 0.05 * x, z[1] + 0.05 * y)} />
              {mode === 'product' ? <Grip x={v.X(w0[0])} y={v.Y(w0[1])} colour={INK.two} name="w" value={show(w0)} onMove={(x, y) => other(v.x(x), v.y(y))} onNudge={(x, y) => other(w0[0] + 0.05 * x, w0[1] + 0.05 * y)} /> : null}
            </>
          );
        }}
      />
      <Legend>
        <Key colour={INK.one}>z{mode === 'flag' ? ' and its powers' : ', with a triangle on 0, 1 and z'}</Key>
        <Key colour={INK.two}>{mode === 'flag' ? 'the flag, multiplied again and again' : 'w'}</Key>
        <Key colour={INK.out}>{mode === 'flag' ? 'the latest copy' : 'zw, with the same triangle, turned and enlarged'}</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="What to multiply" value={mode} onValueChange={(m) => { setMode(m); setT(m === 'flag' ? n : 1); setRunning(false); }} options={[{ value: 'flag', label: 'Multiply a picture by z, again and again' }, { value: 'product', label: 'Multiply w by z' }]} />
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">z =</span>{EXAMPLES.map((e) => <ActionButton key={e.name} onClick={() => setZ(e.z)}>{e.name}</ActionButton>)}</div>
        <PlayButtons running={running} onToggle={() => { if (at >= top) setT(0); setRunning(!running); }} onReset={() => { setRunning(false); setT(0); }} resetLabel="Back to 1" />
        {mode === 'flag' ? <LabeledSlider label="Times" value={n} min={1} max={24} onValueChange={(k) => { setN(k); setT(k); setRunning(false); }} /> : null}
        <Callout tone="emerald">
          {mode === 'flag' ? <>Each multiplication by z = {show(z)} turns the flag by {num(deg(z))}° and {Math.abs(r - 1) < 0.005 ? 'leaves its size alone' : `makes it ${num(r)} times as large`}. {r < 0.005 ? 'Everything lands on 0 at the first step.' : Math.abs(a) < 0.005 ? (Math.abs(r - 1) < 0.005 ? 'So nothing changes at all.' : `So the powers run straight ${r > 1 ? 'outwards' : 'in towards 0'}.`) : r > 1.005 ? 'So the powers spiral outwards.' : r < 0.995 ? 'So the powers spiral in towards 0.' : 'So the powers stay on the circle.'}</>
            : <>({show(z)}) × ({show(w0)}) = {show(product)}. The lengths multiply: {num(r)} × {num(Math.hypot(...w0))} = {num(Math.hypot(...product))}. The angles add: {num(deg(z))}° + {num(deg(w0))}° = {num(deg(z) + deg(w0))}°.</>}
        </Callout>
        <DemoNote>Choose z = −1. Two half-turns bring you back, so (−1)(−1) = 1. Choose z = i. That is half of a half-turn, so i · i = −1. Shown values are rounded to two places.</DemoNote>
        <Keep name="z real" value={z[0]} min={-REACH} max={REACH} onRestore={(v) => setZ((o) => [v, o[1]])} />
        <Keep name="z imaginary" value={z[1]} min={-REACH} max={REACH} onRestore={(v) => setZ((o) => [o[0], v])} />
        <Keep name="w real" value={w0[0]} min={-REACH} max={REACH} onRestore={(v) => setW0((o) => [v, o[1]])} />
        <Keep name="w imaginary" value={w0[1]} min={-REACH} max={REACH} onRestore={(v) => setW0((o) => [o[0], v])} />
      </DemoControls>
    </DemoFrame>
  );
}

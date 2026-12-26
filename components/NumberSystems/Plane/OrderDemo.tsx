'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { arrow, BOLD, Callout, clamp, disc, drawGrid, fade, glow, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makeView, Row, Rows, sgn, SMALL, Stage } from '../shared/kit';

const REACH = 2.3;
type P2 = [number, number];
/** Positive: at most 90° from the chosen direction. On the border line, one half is taken. */
export function positive([x, y]: P2, degrees: number): boolean {
  const t = (degrees * Math.PI) / 180;
  const along = x * Math.cos(t) + y * Math.sin(t);
  if (Math.abs(along) > 1e-9) return along > 0;
  return -x * Math.sin(t) + y * Math.cos(t) > 1e-9;
}
const square = ([a, b]: P2): P2 => [a * a - b * b, 2 * a * b];
const num = (v: number) => sgn(String(Number(v.toFixed(2)) + 0));
const show = ([a, b]: P2) => (Math.abs(b) < 0.005 ? num(a) : Math.abs(a) < 0.005 ? `${Math.abs(Math.abs(b) - 1) < 0.005 ? (b < 0 ? '−' : '') : num(b)}i` : `${num(a)} ${b < 0 ? '−' : '+'} ${num(Math.abs(b))}i`);
export function OrderDemo() {
  const [turn, setTurn] = useState(20);
  const [z, setZ] = useState<P2>([0.35, 1.1]);
  const ok = positive(z, turn);
  const s = square(z);
  const good = positive(s, turn);
  const put = (x: number, y: number) => setZ([clamp(x, -1.5, 1.5), clamp(y, -1.5, 1.5)]);
  const i: P2 = positive([0, 1], turn) ? [0, 1] : [0, -1];
  const one = positive([1, 0], turn);
  const zero = Math.hypot(...z) < 0.02;
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(430, w)}
        label={`The positive half is turned by ${turn} degrees. z = ${show(z)} is ${ok ? 'positive' : 'negative'}, its square ${show(s)} is ${good ? 'positive' : 'negative'}.`}
        draw={(ctx, w, h) => {
          const v = makeView(w, h, REACH);
          // Directions whose square leaves the chosen half, in steps of one degree.
          const far = 4 * REACH * v.unit;
          for (let k = -90; k < 90; k += 2) {
            const deg = turn + k + 1;
            const a = (deg * Math.PI) / 180;
            const fine = positive(square([Math.cos(a), Math.sin(a)]), turn);
            ctx.beginPath();
            ctx.moveTo(v.X(0), v.Y(0));
            ctx.arc(v.X(0), v.Y(0), far, -((turn + k + 2.1) * Math.PI) / 180, -((turn + k) * Math.PI) / 180);
            ctx.closePath();
            ctx.fillStyle = fade(fine ? INK.good : INK.bad, 0.26);
            ctx.fill();
          }
          drawGrid(ctx, v);
          const t = (turn * Math.PI) / 180;
          line(ctx, v.X(-9 * Math.sin(t)), v.Y(9 * Math.cos(t)), v.X(9 * Math.sin(t)), v.Y(-9 * Math.cos(t)), INK.exact, 2.5);
          for (const [name, p] of [['1', [1, 0]], ['−1', [-1, 0]], ['i', [0, 1]], ['−i', [0, -1]]] as [string, P2][]) { const yes = positive(p, turn); disc(ctx, v.X(p[0]), v.Y(p[1]), 5, yes ? INK.exact : INK.dim); label(ctx, name, v.X(p[0]) + 12, v.Y(p[1]) + 14, yes ? INK.exact : INK.dim, 'center', BOLD); }
          if (!zero) arrow(ctx, v.X(z[0]), v.Y(z[1]), v.X(s[0]), v.Y(s[1]), fade(INK.out, 0.8), 2, 9);
          glow(ctx, v.X(s[0]), v.Y(s[1]), 6, INK.out);
          label(ctx, 'z²', v.X(s[0]) - 15, v.Y(s[1]) - 12, INK.out, 'center', BOLD);
          label(ctx, 'z', v.X(z[0]) + 15, v.Y(z[1]) - 12, INK.two, 'center', BOLD);
          label(ctx, 'positive side', clamp(v.X(1.65 * Math.cos(t)), 48, w - 48), clamp(v.Y(1.95 * Math.sin(t)), 26, h - 14), INK.exact, 'center', SMALL);
        }}
        overlay={(w, h) => {
          const v = makeView(w, h, REACH);
          const t = (turn * Math.PI) / 180;
          return (
            <>
              <Grip x={v.X(1.35 * Math.cos(t))} y={v.Y(1.35 * Math.sin(t))} colour={INK.exact} name="The middle of the positive side" value={`${turn}°`} onMove={(x, y) => setTurn(Math.round((Math.atan2(v.y(y), v.x(x)) * 180) / Math.PI))} onNudge={(x, y) => setTurn(((turn + 180 + 2 * (y || -x) + 360) % 360) - 180)} />
              <Grip x={v.X(z[0])} y={v.Y(z[1])} colour={INK.two} name="z" value={show(z)} onMove={(x, y) => put(v.x(x), v.y(y))} onNudge={(x, y) => put(z[0] + 0.05 * x, z[1] + 0.05 * y)} />
            </>
          );
        }}
      />
      <Legend>
        <Key colour={INK.good}>positive, and so is the square</Key>
        <Key colour={INK.bad}>positive, but the square is not</Key>
        <Key colour={INK.two}>z</Key>
        <Key colour={INK.out}>z²</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Turn the positive side" value={turn} min={-180} max={180} displayValue={`${sgn(turn)}°`} onValueChange={setTurn} />
        <div className="flex flex-wrap gap-2">
          {[0, 45, 90, 180].map((d) => <ActionButton key={d} onClick={() => setTurn(d)}>{d}°</ActionButton>)}
          <ActionButton onClick={() => setZ(i)}>Put z on {show(i)}</ActionButton>
        </div>
        <Callout tone={ok && !good && !zero ? 'rose' : undefined}>
          {zero ? 'z is 0, which is neither positive nor negative.' : ok ? good ? 'z is positive here and so is its square. Now drag z into the rose part.' : <><strong>z = {show(z)} counts as positive, and z · z = {show(s)} does not.</strong> In an ordered system a product of two positive numbers has to be positive. This one fails.</> : `z is on the negative side. Its square ${good ? 'is positive, as it should be' : 'is negative too, and a square never should be'}.`}
        </Callout>
        <Rows>
          <Row name="for each number, it or its opposite is positive, and not both" tone="good">true for every half-plane</Row>
          <Row name="sums of positive numbers are positive" tone="good">true for every half-plane</Row>
          <Row name="products of positive numbers are positive" tone="bad">{show(i)} is positive, and its square −1 {one ? 'is not' : 'is. But then (−1)(−1) = 1 should be positive too, and it is not'}</Row>
        </Rows>
        <DemoNote>However you turn it, the rose directions make up exactly half of the positive side, because squaring doubles the angle. Points on the white border are shared out: one half of the line is positive and the other negative.</DemoNote>
        <Keep name="z real" value={z[0]} min={-1.5} max={1.5} onRestore={(v) => setZ((o) => [v, o[1]])} />
        <Keep name="z imaginary" value={z[1]} min={-1.5} max={1.5} onRestore={(v) => setZ((o) => [o[0], v])} />
      </DemoControls>
    </DemoFrame>
  );
}

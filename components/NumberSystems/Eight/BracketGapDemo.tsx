'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { associator, multiply, plus, randomSource, size, times, vecText, type Vec } from '@/lib/number-systems/hypercomplex';
import { Callout, fmt, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

type From = 'x' | 'y' | 'xy' | 'mix';
const unitVec = (v: Vec) => times(1 / size(v), v);
const roll = (seed: number): number[] => { const r = randomSource(seed * 7 + 1); return unitVec(Array.from({ length: 8 }, () => 2 * r() - 1)); };
const inner = (a: Vec, b: Vec) => a.reduce((s, v, i) => s + v * b[i], 0);
/** What x and y make between them is spanned by 1, x, y and xy. Gives an orthonormal set of those four, and one direction outside. */
export function insideAndOutside(x: Vec, y: Vec, seed: number): { base: number[][]; out: number[] } {
  const base: number[][] = [];
  const strip = (v: Vec) => base.reduce((s, b) => plus(s, times(-inner(s, b), b)), v.slice());
  for (const v of [[1, 0, 0, 0, 0, 0, 0, 0], x, y, multiply(x, y)]) { const s = strip(v); if (size(s) > 1e-6) base.push(unitVec(s)); }
  return { base, out: unitVec(strip(roll(seed + 400))) };
}
const NAME: Record<From, string> = { x: 'x itself', y: 'y itself', xy: 'xy', mix: 'a mix of 1, x, y and xy' };
export function BracketGapDemo() {
  const [seed, setSeed] = useState(3);
  const [from, setFrom] = useState<From>('mix');
  const [angle, setAngle] = useState(35);
  const { x, y, z, gap, first, second, most } = useMemo(() => {
    const [u, v] = [roll(seed), roll(seed + 100)];
    const { base, out } = insideAndOutside(u, v, seed);
    const start = from === 'x' ? u : from === 'y' ? v : from === 'xy' ? unitVec(multiply(u, v)) : unitVec(base.reduce((s, b, i) => plus(s, times([0.4, 0.7, -0.5, 0.6][i], b)), new Array<number>(8).fill(0)));
    const t = (angle * Math.PI) / 180;
    const w = plus(times(Math.cos(t), start), times(Math.sin(t), out));
    return { x: u, y: v, z: w, gap: associator(u, v, w), first: multiply(multiply(u, v), w), second: multiply(u, multiply(v, w)), most: size(associator(u, v, out)) };
  }, [seed, from, angle]);
  const d = size(gap);
  const zero = d < 1e-9;
  return (
    <DemoFrame>
      <Stage
        height={() => 300}
        label={`The eight parts of (xy)z and x(yz). The two differ by ${fmt(d, 3)}.`}
        draw={(ctx, w, h) => {
          const [left, right, mid, tall] = [14, w - 10, 118, 92];
          const step = (right - left) / 8;
          line(ctx, left, mid, right, mid, INK.axis);
          label(ctx, 'the eight parts of each answer', 8, 13, INK.dim, 'left', SMALL);
          for (let i = 0; i < 8; i++) {
            const x0 = left + i * step;
            const b = Math.min(20, step * 0.34);
            const bar = (v: number, dx: number, colour: string) => { ctx.fillStyle = colour; const y1 = mid - v * tall; ctx.fillRect(x0 + step / 2 + dx, Math.min(mid, y1), b, Math.max(1, Math.abs(y1 - mid))); };
            bar(first[i], -b - 1, INK.one);
            bar(second[i], 1, INK.two);
            label(ctx, i ? `e${'₀₁₂₃₄₅₆₇'[i]}` : '1', x0 + step / 2, mid + tall + 12, INK.dim, 'center', '13px ui-sans-serif, system-ui, sans-serif');
          }
          const [y0, len] = [h - 34, right - left - 8];
          label(ctx, 'size of the difference (xy)z − x(yz)', left, y0 - 14, INK.dim, 'left', SMALL);
          line(ctx, left, y0, left + len, y0, INK.grid, 12);
          if (d > 1e-9) line(ctx, left, y0, left + (len * d) / 2, y0, INK.bad, 12);
          label(ctx, '0', left, y0 + 18, INK.dim, 'left', SMALL);
          label(ctx, '2, the most it can be', left + len, y0 + 18, INK.dim, 'right', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.one}>(xy)z</Key>
        <Key colour={INK.two}>x(yz)</Key>
        <Key colour={INK.bad}>how far apart they are</Key>
      </Legend>
      <DemoControls>
        <p className="text-sm font-medium">Let z start as</p>
        <OptionGroup aria-label="Where z starts" value={from} onValueChange={setFrom} options={(Object.keys(NAME) as From[]).map((v) => ({ value: v, label: NAME[v] }))} />
        <LabeledSlider label="then turn it towards something new, by" value={angle} min={0} max={90} displayValue={`${angle}°`} onValueChange={setAngle} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setAngle(0)}>Nothing new</ActionButton>
          <ActionButton onClick={() => setSeed((v) => (v % 300) + 1)}>Other x and y</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3"><DemoStat value={fmt(d, 3)} label="size of the difference" /><DemoStat value={fmt(most, 3)} label="at 90°, for this x and y" /></div>
        <Callout tone={zero ? 'emerald' : undefined}>
          {zero ? <><strong>No difference at all.</strong> Here z is {NAME[from]}, so all three numbers are made from x and y. Any two octonions, with everything that they make between them, obey every law of the quaternions, brackets included.</>
            : <>Part of z is now something that x and y cannot make. The difference grows with that part alone: it is {fmt(most, 3)} times the sine of {angle}°.</>}
        </Callout>
        <DemoNote>All three numbers have size 1, and x = {vecText(x, 2)}, y = {vecText(y, 2)}, z = {vecText(z, 2)}. That two octonions always behave is a theorem of Emil Artin. Algebras in which (xx)y = x(xy) and (yx)x = y(xx) are called alternative.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

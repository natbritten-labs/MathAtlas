'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { multiply, testLaw, unitTable, vecText, type Law, type LawResult } from '@/lib/number-systems/hypercomplex';
import { Callout, clamp, INK, label, paste, picture, Row, Rows, SMALL, Stage, stamp } from '../shared/kit';

const SIZES = [1, 2, 4, 8, 16, 32, 64] as const;
type Size = (typeof SIZES)[number];
const NAMES: Record<Size, string> = { 1: 'real numbers', 2: 'complex numbers', 4: 'quaternions', 8: 'octonions', 16: 'sedenions', 32: 'numbers with 32 parts', 64: 'numbers with 64 parts' };
const LAWS: { law: Law; name: string; ok: string }[] = [
  { law: 'conjugate', name: 'x* = x', ok: 'flipping the imaginary parts does nothing, since there are none' },
  { law: 'commute', name: 'xy = yx', ok: 'the order does not matter' },
  { law: 'associate', name: '(xy)z = x(yz)', ok: 'the brackets do not matter' },
  { law: 'alternate', name: '(xx)y = x(xy)', ok: 'the brackets do not matter when a factor is repeated side by side' },
  { law: 'size', name: '|xy| = |x| |y|', ok: 'sizes multiply' },
  { law: 'divide', name: 'xy = 0 only if x or y is 0', ok: 'nothing is lost in a product, so division works' },
  { law: 'flexible', name: '(xy)x = x(yx)', ok: 'the brackets do not matter with the same number on both sides' },
];
/** Which of the laws are theorems for each size, so that a passed test is not mistaken for a proof of something false. */
const LAST: Record<Law, number> = { conjugate: 1, commute: 2, associate: 4, alternate: 8, size: 8, divide: 8, flexible: Infinity, square: Infinity };
const LOST: Record<Size, string> = {
  1: 'With one part, every law holds, and the numbers stand in order.',
  2: 'The first doubling brings in i. The numbers are no longer their own mirror images, and they can no longer be put in order.',
  4: 'The second doubling costs xy = yx.',
  8: 'The third doubling costs (xy)z = x(yz). The law for a repeated factor is still there, and that is enough to divide.',
  16: 'The fourth doubling costs the most: sizes no longer multiply, and two numbers other than 0 can have the product 0. Division is gone.',
  32: 'From here on nothing new breaks among these laws. What is left, (xy)x = x(yx), survives every doubling.',
  64: 'And so on for ever. Each doubling contains all the earlier ones, with all their faults.',
};
/** The numbers in a counterexample, kept short. */
function witness(r: LawResult): string {
  const [x, y, z] = r.witness.map((v) => { const t = vecText(v); return t.length > 46 ? `${t.split(' ').slice(0, 9).join(' ')} … (${v.filter((c) => c).length} parts)` : t; });
  if (r.law === 'conjugate') return `x = ${x}`;
  return r.law === 'associate' ? `x = ${x}; y = ${y}; z = ${z}` : `x = ${x}; y = ${y}`;
}
const hue = (k: number, n: number): [number, number, number] => {
  const t = (360 * k) / n;
  const f = (s: number) => { const u = (s + t / 30) % 12; return Math.round(255 * (0.62 - 0.36 * Math.max(-1, Math.min(u - 3, 9 - u, 1)))); };
  return [f(0), f(8), f(4)];
};
export function DoublingDemo() {
  const [n, setN] = useState<Size>(8);
  const [seed, setSeed] = useState(1);
  const [cell, setCell] = useState<[number, number]>([3, 5]);
  const image = useMemo(() => picture(n, n, (d) => {
    const t = unitTable(n);
    for (let i = 0; i < n * n; i++) {
      const c = t.to[i] === 0 ? [226, 232, 240] : hue(t.to[i], n);
      const k = t.sign[i] > 0 ? 1 : 0.42;
      d.set([c[0] * k, c[1] * k, c[2] * k, 255], 4 * i);
    }
  }), [n]);
  const laws = useMemo(() => LAWS.map((l) => ({ ...l, r: testLaw(n, l.law, seed, n > 16 ? 12 : 60) })), [n, seed]);
  const [i, j] = [Math.min(cell[0], n - 1), Math.min(cell[1], n - 1)];
  const t = unitTable(n);
  const e = (k: number) => vecText(Array.from({ length: n }, (_, m) => (m === k ? 1 : 0)));
  const product = vecText(multiply(Array.from({ length: n }, (_, m) => (m === i ? 1 : 0)), Array.from({ length: n }, (_, m) => (m === j ? 1 : 0))));
  const box = (w: number, h: number) => { const s = Math.min(w - 34, h - 34); return { s, x0: (w - s) / 2 + 8, y0: 26 }; };
  const choose = (x: number, y: number, w: number, h: number) => { const b = box(w, h); setCell([clamp(Math.floor(((y - b.y0) / b.s) * n), 0, n - 1), clamp(Math.floor(((x - b.x0) / b.s) * n), 0, n - 1)]); };
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(400, w)}
        label={`The multiplication table of the ${n} units of the ${NAMES[n]}, as coloured squares.`}
        pointer={{ start: (x, y, w, h) => { choose(x, y, w, h); return true; }, move: (x, y, _s, w, h) => choose(x, y, w, h) }}
        onKeyDown={(ev) => { const d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[ev.key]; if (!d) return; ev.preventDefault(); setCell([clamp(i + d[0], 0, n - 1), clamp(j + d[1], 0, n - 1)]); }}
        draw={(ctx, w, h) => {
          const { s, x0, y0 } = box(w, h);
          paste(ctx, image, x0, y0, s, s);
          const u = s / n;
          if (n <= 8) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
            const k = t.to[a * n + b];
            const text = n <= 4 ? ['1', 'i', 'j', 'k'][k] : k ? `e${'₀₁₂₃₄₅₆₇'[k]}` : '1';
            const plus = t.sign[a * n + b] > 0;
            stamp(ctx, `${plus ? '' : '−'}${text}`, x0 + (b + 0.5) * u, y0 + (a + 0.5) * u, plus ? '#0a0a1a' : INK.exact, `600 ${Math.round(Math.min(20, u * 0.42))}px ui-sans-serif, system-ui, sans-serif`);
          }
          ctx.strokeStyle = INK.exact;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x0 + j * u, y0 + i * u, u, u);
          label(ctx, 'first factor down, second factor across', x0, 13, INK.dim, 'left', SMALL);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="How many parts" value={n} onValueChange={(v) => { setN(v); }} options={SIZES.map((v) => ({ value: v, label: `${v} ${v === 1 ? 'part' : 'parts'}` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={n === 64} onClick={() => setN(SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(n) + 1)])}>Double it</ActionButton>
          <ActionButton onClick={() => setSeed((v) => v + 1)}>Test with other numbers</ActionButton>
        </div>
        <Callout><strong>The {NAMES[n]}.</strong> {LOST[n]} In the table, {e(i)} × {e(j)} = {product}. The colour says which unit comes out, and a dark square carries a minus sign.</Callout>
        <Rows>
          {laws.map(({ law, name, ok, r }) => (
            <Row key={law} name={name} tone={r.holds ? 'good' : 'bad'}>
              {r.holds
                ? n <= LAST[law] ? `Holds: ${ok}. This is a theorem, and ${r.tries} random tests agree.` : `None of ${r.tries} random tests broke it this time, but it is not a law here.`
                : `Fails for ${witness(r)}.`}
            </Row>
          ))}
        </Rows>
        <DemoNote>Every doubling makes pairs (a, b) out of the numbers before and multiplies them by one rule, (a, b)(c, d) = (ac − d*b, da + bc*). The counterexamples are found by trying random whole numbers, except for the products that are 0. Those are so rare that they are looked for among sums of two units.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

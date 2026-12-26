'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { asSquares, multiply } from '@/lib/number-systems/hypercomplex';
import { BOLD, Callout, fade, INK, Key, label, LabeledSlider, Legend, SMALL, Stage } from '../shared/kit';

const COUNTS = [1, 2, 3, 4, 8] as const;
type Count = (typeof COUNTS)[number];
const WITH: Record<Count, string> = { 1: 'real numbers', 2: 'complex numbers', 3: 'nothing', 4: 'quaternions', 8: 'octonions' };
/** The nearest number up or down that is a sum of n squares. */
const nearest = (m: number, n: number): number => { for (let k = 0; ; k++) for (const v of [m + k, m - k]) if (v > 0 && asSquares(v, n).length) return v; };
const sum = (v: readonly number[]) => v.filter((x) => x).map((x) => `${Math.abs(x)}²`).join(' + ') || '0²';
export function SquareSumsDemo() {
  const [n, setN] = useState<Count>(3);
  const [a0, setA] = useState(3);
  const [b0, setB] = useState(5);
  const { a, b, x, y, z } = useMemo(() => {
    const [p, q] = [nearest(a0, n), nearest(b0, n)];
    const [u, v] = [asSquares(p, n)[0], asSquares(q, n)[0]];
    return { a: p, b: q, x: u, y: v, z: n === 3 ? (asSquares(p * q, 3)[0] ?? null) : multiply(u, v) };
  }, [a0, b0, n]);
  const rows = [{ name: String(a), v: x, c: INK.one }, { name: String(b), v: y, c: INK.two }, { name: `${a} × ${b} = ${a * b}`, v: z, c: INK.out }];
  return (
    <DemoFrame>
      <Stage
        height={() => 330}
        label={`${a} = ${sum(x)}. ${b} = ${sum(y)}. ${a * b} ${z ? `= ${sum(z)}` : `is not a sum of ${n} squares`}.`}
        draw={(ctx, w) => {
          // One scale for all three rows, so that areas can be compared.
          const longest = Math.max(...rows.map((r) => (r.v ? r.v.reduce((s, t) => s + Math.abs(t), 0) + 0.35 * r.v.length : 1)));
          const unit = Math.min((w - 24) / longest, 78 / Math.max(...rows.map((r) => Math.max(1, ...(r.v ?? [1]).map(Math.abs)))));
          let y0 = 8;
          for (const r of rows) {
            label(ctx, `${r.name}${r.v ? ` = ${sum(r.v)}` : ''}`, 12, y0 + 8, r.c, 'left', BOLD);
            let x0 = 12;
            const floor = y0 + 100;
            if (!r.v) label(ctx, `No sum of ${n} squares makes ${a * b}. All were tried.`, 12, y0 + 50, INK.bad, 'left', BOLD);
            for (const t of r.v ?? []) {
              const s = Math.abs(t) * unit;
              if (!s) continue;
              ctx.fillStyle = fade(r.c, 0.3);
              ctx.fillRect(x0, floor - s, s, s);
              ctx.strokeStyle = r.c;
              ctx.lineWidth = 1.4;
              ctx.strokeRect(x0, floor - s, s, s);
              if (unit > 5) for (let k = 1; k < Math.abs(t); k++) { ctx.beginPath(); ctx.moveTo(x0 + k * unit, floor - s); ctx.lineTo(x0 + k * unit, floor); ctx.moveTo(x0, floor - k * unit); ctx.lineTo(x0 + s, floor - k * unit); ctx.strokeStyle = fade(r.c, 0.35); ctx.lineWidth = 0.7; ctx.stroke(); }
              if (s > 14) label(ctx, String(Math.abs(t)), x0 + s / 2, floor - s / 2, INK.exact, 'center', SMALL);
              x0 += s + 0.35 * unit;
            }
            y0 += 107;
          }
        }}
      />
      <Legend>
        <Key colour={INK.one}>the first number</Key>
        <Key colour={INK.two}>the second</Key>
        <Key colour={INK.out}>their product</Key>
      </Legend>
      <DemoControls>
        <p className="text-sm font-medium">Write numbers as sums of</p>
        <OptionGroup aria-label="How many squares" value={n} onValueChange={setN} options={COUNTS.map((v) => ({ value: v, label: v === 1 ? '1 square' : `${v} squares` }))} />
        <LabeledSlider label="First number" value={a0} min={1} max={60} displayValue={String(a)} onValueChange={setA} />
        <LabeledSlider label="Second number" value={b0} min={1} max={60} displayValue={String(b)} onValueChange={setB} />
        <Callout tone={z ? undefined : 'rose'}>
          {n === 3
            ? z ? `This product happens to be a sum of three squares, found by trying them all. No rule guarantees it. Go back to 3 × 5.`
              : <><strong>It fails.</strong> {a} and {b} are both sums of three squares and {a * b} is not. So no formula with whole-number coefficients can multiply such sums. Adolf Hurwitz showed that other coefficients do not help either: numbers with three parts, whose sizes multiply, do not exist.</>
            : `The squares in the product were not searched for. They were calculated: multiply the ${WITH[n]} with these parts, and since sizes multiply, the squares must fit. This works for every pair of sums of ${n === 1 ? 'one square' : `${n} squares`}.`}
        </Callout>
        <DemoNote>{a !== a0 || b !== b0 ? `Not every number is a sum of ${n === 1 ? 'one square' : `${n} squares`}, so the nearest that is one is used in place of ${[a !== a0 ? a0 : null, b !== b0 ? b0 : null].filter((v) => v !== null).join(' and ')}. ` : ''}Squares of 0 are left out. Areas are to scale, the same for all three rows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { bigPow, columnProduct, columnSum, digitsOf, leftFraction, leftward, selfSquare } from '@/lib/number-systems/finite';
import { BIG, Callout, clamp, fade, INK, Key, label, LabeledSlider, Legend, line, roundRect, SMALL, stamp, Stage, TextField } from '../shared/kit';

const PLACES = 20;
const SHOWN = 16;
type Op = '+' | '×';
const own = String(selfSquare(PLACES)).padStart(PLACES, '0');
const EXAMPLES: { name: string; x: string; y: string; op: Op; base: number }[] = [
  { name: '…999 + 1', x: '(9)', y: '1', op: '+', base: 10 },
  { name: '…6667 × 3', x: '(6)7', y: '3', op: '×', base: 10 },
  { name: 'a number that is its own square', x: own, y: own, op: '×', base: 10 },
  { name: 'in base 5: …444 + 1', x: '(4)', y: '1', op: '+', base: 5 },
  { name: 'in base 7: …333 × 2', x: '(3)', y: '2', op: '×', base: 7 },
];
const MOST = 12;
export function LeftwardDemo() {
  const [x, setX] = useState('(9)');
  const [y, setY] = useState('1');
  const [op, setOp] = useState<Op>('+');
  const [base, setBase] = useState(10);
  const [k, setK] = useState(6);
  const [a, b] = [leftward(x, base, PLACES), leftward(y, base, PLACES)];
  const fine = typeof a !== 'string' && typeof b !== 'string';
  const sum = fine ? columnSum(a, b, base, PLACES) : null;
  const result = !fine ? '' : op === '+' ? sum!.digits : columnProduct(a, b, base, PLACES);
  const value = fine ? [...result].reduce((v, c) => v * BigInt(base) + BigInt(Number(c)), BigInt(0)) : null;
  /** A name that the reader knows for a row of digits, if it agrees in all the places at hand. */
  const nameOf = (v: bigint): string | null => {
    for (let n = 0; n <= 99; n++) { if (v === BigInt(n)) return String(n); if (n && v === bigPow(base, PLACES) - BigInt(n)) return `−${n}`; }
    for (let d = 2; d <= 13; d++) for (let n = 1; n < d; n++) { if (leftFraction(n, d, base, PLACES) === v) return `${n}/${d}`; if (leftFraction(-n, d, base, PLACES) === v) return `−${n}/${d}`; }
    return null;
  };
  const known = value === null ? null : nameOf(value);
  const inTen = known !== null && base !== 10 && known.split(/\D+/).some((n) => Number(n) >= base) ? ', written in base ten' : '';
  const self = fine && op === '×' && a === b && value === a && a > BigInt(1);
  const why = (): string => {
    if (!fine || known === null) return '';
    if (known === '0' && op === '×') return a && b ? `Neither factor is 0, so the digits that are not 0 lie further to the left than the ${PLACES} places looked at.` : 'One factor is 0, and so is the product.';
    if (known === '0') {
      if (!a && !b) return '';
      // The row that runs on without end is the surprising one.
      const long = nameOf(a)?.startsWith('−') ? a : nameOf(b)?.startsWith('−') ? b : null;
      return long === null ? 'The two numbers are opposites: each is minus the other.' : `So ${show(digitsOf(long, base, PLACES))} behaves exactly as ${nameOf(long)} should.`;
    }
    return known.includes('/') ? 'A fraction, written without any fraction line or point.' : '';
  };
  const show = (s: string) => `…${s.slice(-SHOWN)}`;
  // What the first k places of each alone would give, as ordinary whole numbers.
  const cut = (v: bigint) => v % bigPow(base, k);
  const part = fine ? (op === '+' ? cut(a) + cut(b) : cut(a) * cut(b)) : BigInt(0);
  const target = known && /^−?\d+$/.test(known) ? BigInt(known.replace('−', '-')) : value;
  const gapOf = (m: number): number => { if (!fine || target === null) return 0; const c = (v: bigint) => v % bigPow(base, m); const p = op === '+' ? c(a) + c(b) : c(a) * c(b); let d = p - target; if (d === BigInt(0)) return PLACES; let n = 0; while (d % BigInt(base) === BigInt(0) && n < PLACES) { d /= BigInt(base); n++; } return n; };
  const agree = gapOf(k);
  return (
    <DemoFrame>
      <Stage
        height={() => 214}
        label={fine ? `${show(digitsOf(a, base, PLACES))} ${op} ${show(digitsOf(b, base, PLACES))} = ${show(result)}` : 'These are not numerals yet'}
        draw={(ctx, w) => {
          if (!fine) { label(ctx, 'type two numerals', w / 2, 100, INK.dim, 'center', SMALL); return; }
          const n = SHOWN;
          const cw = Math.min(34, (w - 62) / n);
          const x0 = w - 12 - cw * n;
          const rows: [string, string, number][] = [[digitsOf(a, base, PLACES), INK.one, 62], [digitsOf(b, base, PLACES), INK.two, 104], [result, INK.out, 166]];
          const font = `600 ${Math.round(clamp(cw * 0.95, 14, 24))}px ui-monospace, Menlo, monospace`;
          rows.forEach(([s, c, yy], r) => {
            const d = s.slice(-n);
            if (r < 2 && !/[1-9]/.test(s.slice(0, PLACES - 6))) { const m = d.replace(/^0+(?=.)/, ''); [...m].forEach((ch, i) => stamp(ctx, ch, x0 + cw * (n - m.length + i + 0.5), yy, c, font)); return; }
            for (let i = 0; i < n; i++) stamp(ctx, d[i], x0 + cw * (i + 0.5), yy, fade(c, i < 3 ? 0.35 + 0.2 * i : 1), font);
            stamp(ctx, '…', x0 - 11, yy, c, BIG);
          });
          stamp(ctx, op, 16, 104, INK.dim, BIG);
          line(ctx, 8, 134, w - 8, 134, INK.axis, 1.5);
          if (sum && op === '+') sum.carries.slice(-n).forEach((c, i) => { if (!c) return; const cx = x0 + cw * (i + 0.5); roundRect(ctx, cx - 7, 24, 14, 16, 4); ctx.fillStyle = INK.third; ctx.fill(); stamp(ctx, '1', cx, 32.5, '#0a0a1a', SMALL); });
          label(ctx, op === '+' && sum?.carries.some(Boolean) ? 'carried' : '', 8, 12, INK.third, 'left', SMALL);
        }}
      />
      <Stage
        height={() => 150}
        label={`With ${k} places the result agrees with the final one in the last ${agree} places`}
        draw={(ctx, w) => {
          label(ctx, `take only the last ${k} places of each number:`, 8, 14, INK.dim, 'left', SMALL);
          const s = part.toString(base);
          stamp(ctx, s.length > 30 ? `…${s.slice(-28)}` : s, w / 2, 40, INK.exact, `600 ${s.length > 22 ? 13 : 17}px ui-monospace, Menlo, monospace`);
          // Two ideas of size, on the same scale of places.
          const X = (v: number) => 126 + (Math.min(v, 2 * MOST) / (2 * MOST)) * (w - 140);
          const bar = (yy: number, v: number, c: string, name: string, t: string) => { stamp(ctx, name, 8, yy, c, SMALL, 'left'); roundRect(ctx, 122, yy - 8, Math.max(5, X(v) - 122), 16, 5); ctx.fillStyle = c; ctx.fill(); if (X(v) - 122 > 90) stamp(ctx, t, X(v) - 6, yy + 0.5, '#0a0a1a', SMALL, 'right'); else stamp(ctx, t, X(v) + 6, yy + 0.5, INK.text, SMALL, 'left'); };
          bar(78, s.length, INK.dim, 'ordinary length', `${s.length} digits`);
          bar(108, Math.min(agree, 2 * MOST), INK.good, 'agreement', agree >= PLACES ? 'complete' : `last ${agree} places`);
          label(ctx, 'agreement with the result above, counted from the end', w - 8, 138, INK.dim, 'right', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.one}>first number</Key>
        <Key colour={INK.two}>second number</Key>
        <Key colour={INK.out}>result</Key>
        <Key colour={INK.good}>places that agree, from the end</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <ActionButton key={e.name} onClick={() => { setX(e.x); setY(e.y); setOp(e.op); setBase(e.base); }}>{e.name}</ActionButton>)}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First number" value={x} onChange={setX} problem={typeof a === 'string' ? a : null} mono />
          <TextField label="Second number" value={y} onChange={setY} problem={typeof b === 'string' ? b : null} mono />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Operation" value={op} onValueChange={setOp} options={[{ value: '+', label: 'Add' }, { value: '×', label: 'Multiply' }]} />
          <OptionGroup aria-label="Base" value={base} onValueChange={setBase} options={[10, 5, 7].map((v) => ({ value: v, label: `base ${v}` }))} />
        </div>
        <LabeledSlider label="Places taken" value={k} min={1} max={MOST} onValueChange={setK} />
        <Callout tone={fine ? 'emerald' : 'rose'}>
          {!fine ? 'A numeral needs digits, and may start with a group in brackets that repeats to the left for ever.' : self ? <><strong>This number is its own square, and it is neither 0 nor 1.</strong> Its last digits are {show(result)}. So x(x − 1) = 0 although neither factor is 0. In base ten this world has no proper division, and that is why one takes a prime number as base.</> : known !== null ? <><strong>In all {PLACES} places worked out here this is {known}{inTen}.</strong> {why()}</> : <>The result ends in {show(result)}. It has no short name among small numbers and fractions.</>}
        </Callout>
        <DemoNote>Write (9) for …999 and (6)7 for …6667. The digits go on to the left without end, and {PLACES} places are worked out, of which {SHOWN} are shown. Numbers count as close when they agree in many places from the end.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

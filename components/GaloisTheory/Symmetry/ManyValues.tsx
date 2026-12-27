'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { readMany, showM, valuesOf } from '@/lib/galois/symmetric';
import { arrowKey, bend, Callout, clamp, disc, Examples, fade, INK, Key, label, Legend, permText, ROOTS, roundRect, Row, Rows, SMALL, Stage, TextField, type P2 } from '../shared/kit';
import { plain } from '@/lib/galois/exact';

const PRESETS: Record<number, string[]> = { 2: ['a - b', 'a + b', '(a - b)^2', 'a^2b'], 3: ['(a-b)(b-c)(c-a)', 'ab + c', 'a^2b + b^2c + c^2a', 'a + b + c', 'a - b'], 4: ['ab + cd', '(a+b)(c+d)', 'a + b - c - d', 'ab^2c^3', '(a-b)(a-c)(a-d)(b-c)(b-d)(c-d)'] };
const hue = (k: number, n: number, l = 62) => `hsl(${(200 + (k * 360) / n) % 360} 75% ${l}%)`;
export function ManyValues() {
  const [n, setN] = useState(4);
  const [text, setText] = useState('ab + cd');
  const [good, setGood] = useState('ab + cd');
  const [at, setAt] = useState(3);
  const read = readMany(text, n);
  const values = useMemo(() => valuesOf((readMany(good, n) as { m: Map<string, number> }).m, n), [good, n]);
  const all = useMemo(() => values.flatMap((v, k) => v.by.map((p) => ({ p, k }))), [values]);
  const set = (v: string, m = n) => { setText(v); if ('m' in readMany(v, m)) { setGood(v); setAt(0); } };
  const chosen = all[Math.min(at, all.length - 1)];
  const cols = (w: number) => (n === 4 ? (w < 600 ? 6 : 12) : n === 3 ? (w < 600 ? 3 : 6) : 2);
  const cell = (w: number) => Math.min(120, (w - 16) / cols(w));
  const names = 'abcd'.slice(0, n);
  const count = values.length;
  const keep = all.length / count;
  const hit = (x: number, y: number, w: number) => { const c = cell(w); const left = (w - c * cols(w)) / 2; const [i, j] = [Math.floor((x - left) / c), Math.floor((y - 28) / c)]; const k = j * cols(w) + i; if (i >= 0 && i < cols(w) && j >= 0 && k < all.length) setAt(k); };
  return (
    <DemoFrame>
      <Stage
        height={(w) => 36 + Math.ceil(all.length / cols(w)) * cell(w)}
        label={`The ${all.length} shuffles of ${n} letters, coloured by the value they give`}
        onKeyDown={(e) => { const d = arrowKey(e); if (d) setAt(clamp(at + d[0] - 6 * d[1], 0, all.length - 1)); }}
        pointer={{ start: (x, y, w) => { hit(x, y, w); return true; }, move: (x, y, _s, w) => hit(x, y, w) }}
        draw={(ctx, w) => {
          const c = cell(w);
          const left = (w - c * cols(w)) / 2;
          label(ctx, `all ${all.length} shuffles, one colour for each value`, 10, 13, INK.dim, 'left', SMALL);
          all.forEach(({ p, k }, i) => {
            const [x, y] = [left + (i % cols(w)) * c, 28 + Math.floor(i / cols(w)) * c];
            roundRect(ctx, x + 2, y + 2, c - 4, c - 4, 7);
            ctx.fillStyle = hue(k, count, 24);
            ctx.fill();
            ctx.strokeStyle = i === Math.min(at, all.length - 1) ? INK.exact : hue(k, count);
            ctx.lineWidth = i === Math.min(at, all.length - 1) ? 3 : 1.4;
            ctx.stroke();
            const r = c * 0.27;
            const seat = p.map((_, q): P2 => [x + c / 2 + r * Math.sin((2 * Math.PI * (q + 0.5)) / n - Math.PI / 2), y + c / 2 - r * Math.cos((2 * Math.PI * (q + 0.5)) / n - Math.PI / 2)]);
            p.forEach((j, q) => { if (j !== q) bend(ctx, seat[q], seat[j], fade(ROOTS[q], 0.95), { gap: 5, width: 1.6, lift: 0.18 }); });
            seat.forEach(([a, b], q) => { disc(ctx, a, b, 4, ROOTS[q]); });
            label(ctx, String(k + 1), x + 11, y + 13, hue(k, count, 78), 'center', SMALL);
          });
        }}
      />
      <Legend>
        <Key colour={hue(0, count)}>one colour and number for each value</Key>
        {[...names].map((c, i) => <Key key={c} dot colour={ROOTS[i]}>{c}</Key>)}
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Letters" value={n} onValueChange={(m) => { setN(m); set(PRESETS[m][0], m); }} options={[2, 3, 4].map((v) => ({ value: v, label: `${v} letters` }))} />
        <TextField label={`An expression in ${[...names].join(', ')}`} value={text} onChange={(v) => set(v)} problem={'error' in read ? read.error : null} mono max={60} />
        <Examples items={PRESETS[n]} onPick={(v) => set(v)} />
        <Callout><strong>{count === 1 ? 'One value: no shuffle changes it.' : `${count} different values under ${all.length} shuffles.`}</strong> {count === 1 ? 'Such an expression is called symmetric, and it can be read off the coefficients.' : <>Each value comes up {keep === 1 ? 'once' : `${keep} times`}, and {count} × {keep} = {all.length}.</>}</Callout>
        <Rows>
          <Row name="Chosen shuffle">{permText(chosen.p, names)}</Row>
          <Row name={`Value ${chosen.k + 1}`}>{plain(showM(values[chosen.k].m)).slice(0, 220)}</Row>
        </Rows>
        <DemoNote>The {keep === 1 ? 'only shuffle that keeps' : `${keep} shuffles that keep`} the expression as it is {keep === 1 ? 'is the one that moves nothing' : 'form a group'}. The number of values is always {all.length} divided by the size of that group. Joseph-Louis Lagrange noticed this in 1770.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { clamp, Callout, Examples, fade, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, ring, Row, Rows, SMALL, Stage } from '../shared/kit';
import { kindOfNest, type Nest } from './nested';

const [WA, WB] = [24, 12];
const PICKS: [string, number, number, number][] = [['√(3 + 2√2)', 3, 2, 2], ['√(5 + 2√6)', 5, 2, 6], ['√(2 + √3)', 2, 1, 3], ['√(2 + √2)', 2, 1, 2], ['√(5 + √5)', 5, 1, 5], ['√(1 + √2)', 1, 1, 2]];
const COLOUR: Record<Nest['kind'], string> = { inside: INK.exact, plain: INK.good, ring: INK.two, tangled: INK.bad };
export function UntangleRoots() {
  const [[a, b, n], set] = useState<[number, number, number]>([5, 2, 6]);
  const it = useMemo(() => kindOfNest(a, b, n), [a, b, n]);
  const map = useMemo(() => Array.from({ length: WB }, (_, j) => Array.from({ length: WA }, (_, i) => kindOfNest(i + 1, j + 1, n).kind)), [n]);
  const root = `${b === 1 ? '' : b}√${n}`;
  const value = Math.sqrt(a + b * Math.sqrt(n));
  const [p, q] = [Math.sqrt(Math.max(0, it.x)), Math.sqrt(Math.max(0, it.y))];
  const frame = (w: number, h: number) => { const c = Math.min((w - 34) / WA, (h - 50) / WB); return { c, left: 28, top: 24 }; };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={<>A square of area {a} + {root}</>}>
          <Stage height={(w) => Math.min(340, w)} label={it.flat ? `The square is cut into pieces of area ${it.nx} and ${it.ny} and two equal rectangles` : 'The cut would need areas that are not fractions'} draw={(ctx, w, h) => {
            const S = Math.min(w, h) - 74;
            const [x0, y0] = [w / 2 - S / 2 + 8, h / 2 - S / 2];
            const real = it.x > 0 && it.y > 0;
            const cut = real ? (S * p) / (p + q) : S;
            const solid = it.flat;
            ctx.save();
            const part = (x: number, y: number, ww: number, hh: number, colour: string, text: string) => { ctx.fillStyle = fade(colour, solid ? 0.7 : 0.16); ctx.fillRect(x + 1, y + 1, Math.max(0, ww - 2), Math.max(0, hh - 2)); if (ww > 34 && hh > 16) label(ctx, text, x + ww / 2, y + hh / 2, solid ? '#0a0a1a' : INK.exact, 'center'); };
            if (real) {
              part(x0, y0, cut, cut, INK.one, solid ? it.nx : fmt(it.x, 3));
              part(x0 + cut, y0 + cut, S - cut, S - cut, INK.two, solid ? it.ny : fmt(it.y, 3));
              part(x0 + cut, y0, S - cut, cut, INK.third, S - cut > 80 ? `half of ${root}` : 'half');
              part(x0, y0 + cut, cut, S - cut, INK.third, `half of ${root}`);
              if (solid) { label(ctx, `√${it.nx}`.replace(/√(\d+\/\d+)/, '√($1)'), x0 + cut / 2, y0 - 12, INK.one, 'center'); label(ctx, `√${it.ny}`.replace(/√(\d+\/\d+)/, '√($1)'), x0 + cut + (S - cut) / 2, y0 - 12, INK.two, 'center'); }
            } else { part(x0, y0, S, S, INK.bad, ''); label(ctx, 'no such cut', x0 + S / 2, y0 + S / 2 - 10, INK.exact, 'center'); label(ctx, 'with positive areas', x0 + S / 2, y0 + S / 2 + 10, INK.exact, 'center'); }
            line(ctx, x0, y0 + S + 13, x0 + S, y0 + S + 13, INK.exact, 1.5);
            label(ctx, `side ${fmt(value, 5)}`, x0 + S / 2, y0 + S + 26, INK.exact, 'center');
            ctx.restore();
          }} />
        </Panel>
        <Panel title={<>All √(a + b√{n}) at once. Tap one</>}>
          <Stage height={(w) => Math.min(340, 0.62 * w + 40)} label={`A map of ${WA} by ${WB} cells coloured by kind`} pointer={{ start: (x, y, w, h) => { const f = frame(w, h); const go = (px: number, py: number) => set([clamp(Math.floor((px - f.left) / f.c) + 1, 1, WA), clamp(WB - Math.floor((py - f.top) / f.c), 1, WB), n]); go(x, y); return go; }, move: (x, y, go: (x: number, y: number) => void) => go(x, y) }} draw={(ctx, w, h) => {
            const f = frame(w, h);
            const X = (i: number) => f.left + (i - 1) * f.c;
            const Y = (j: number) => f.top + (WB - j) * f.c;
            map.forEach((row, j) => row.forEach((k, i) => {
              ctx.fillStyle = fade(COLOUR[k], k === 'tangled' ? 0.16 : 0.85);
              ctx.fillRect(X(i + 1) + 1, Y(j + 1) + 1, f.c - 2, f.c - 2);
              if (k === 'ring') line(ctx, X(i + 1) + 2, Y(j + 1) + f.c - 2, X(i + 1) + f.c - 2, Y(j + 1) + 2, '#0a0a1a', 1.5);
            }));
            ring(ctx, X(a) + f.c / 2, Y(b) + f.c / 2, f.c * 0.75, INK.out, 2.5);
            label(ctx, 'b', 14, f.top + 6, INK.dim, 'center');
            for (const v of [1, 5, 10]) label(ctx, String(v), 16, Y(v) + f.c / 2, INK.dim, 'center', SMALL);
            for (const v of [1, 5, 10, 15, 20]) label(ctx, String(v), X(v) + f.c / 2, f.top + WB * f.c + 12, INK.dim, 'center', SMALL);
            label(ctx, 'a', X(WA) + f.c / 2, f.top + WB * f.c + 12, INK.dim, 'center');
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={INK.good}>untangles into two roots</Key>
        <Key dot colour={INK.exact}>a square already in ℚ(√{n})</Key>
        <Key dot colour={INK.two}>striped: stays nested, group C<sub>4</sub></Key>
        <Key dot colour={INK.bad}>dim: stays nested, group D<sub>4</sub></Key>
      </Legend>
      <DemoControls>
        <Examples items={PICKS.map((x) => x[0])} onPick={(s) => { const x = PICKS.find((y) => y[0] === s)!; set([x[1], x[2], x[3]]); }} />
        <LabeledSlider label="a" value={a} min={1} max={WA} onValueChange={(v) => set([v, b, n])} />
        <LabeledSlider label="b" value={b} min={1} max={WB} onValueChange={(v) => set([a, v, n])} />
        <LabeledSlider label="n" value={[2, 3, 5, 6, 7, 10, 11, 13].indexOf(n)} displayValue={String(n)} min={0} max={7} onValueChange={(v) => set([a, b, [2, 3, 5, 6, 7, 10, 11, 13][v]])} />
        <Callout>
          {it.flat ? <><strong>√({a} + {root}) = {it.text}.</strong> The four pieces of the square have areas {it.nx}, {it.ny} and twice half of {root}.</>
            : <><strong>√({a} + {root}) stays nested.</strong> No sum of two square roots of fractions gives it.</>}
        </Callout>
        <Rows>
          <Row name="The test">{a}<sup>2</sup> − {n} · {b}<sup>2</sup> = {it.norm}, {it.kind === 'plain' || it.kind === 'inside' ? <>and that is the square of {Math.round(Math.sqrt(it.norm))}</> : it.kind === 'ring' ? <>which is no square. But {n} times it is {n * it.norm}, the square of {Math.round(Math.sqrt(n * it.norm))}</> : <>which is no square, and neither is {n} times it</>}</Row>
          <Row name="The group">{it.kind === 'inside' ? <>C<sub>2</sub>: the number lies in ℚ(√{n}) and has degree 2</> : it.kind === 'plain' ? <>V<sub>4</sub>, two independent swaps of sign, one for each root</> : it.kind === 'ring' ? <>C<sub>4</sub>: the four numbers ±√({a} ± {root}) turn in a ring</> : <>D<sub>4</sub>: the four numbers ±√({a} ± {root}) move like the corners of a square</>}</Row>
        </Rows>
        <DemoNote>The two areas have sum {a} and product {n} · {b}<sup>2</sup> / 4, so they solve a quadratic. Its solutions are fractions exactly when the test number is a square.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { distributiveFailures, signedProduct } from '@/lib/number-systems/pairs';
import { Callout, disc, fade, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, Row, Rows, sgn, SMALL, stamp, Stage } from '../shared/kit';

const MOST = 4;
const par = (n: number) => (n < 0 ? `(${sgn(n)})` : String(n));
export function SignRuleDemo() {
  const [s, setS] = useState<number>(-1);
  const [a, setA] = useState(-2);
  const [b, setB] = useState(3);
  const [c, setC] = useState(-1);
  const all = distributiveFailures(s, MOST);
  const [one, two] = [signedProduct(a, b + c, s), signedProduct(a, b, s) + signedProduct(a, c, s)];
  const ok = one === two;
  return (
    <DemoFrame>
      <Pair>
        <Panel title={<>The table, if (−1) × (−1) = {sgn(s)}</>}>
          <Stage
            height={(w) => Math.min(380, w)}
            label={`Multiplication table from minus 4 to 4 with minus one times minus one equal to ${s}`}
            draw={(ctx, w, h) => {
              const u = Math.min(w - 40, h - 40) / (2 * MOST + 1);
              const [x0, y0] = [(w - u * 9) / 2 + 10, (h - u * 9) / 2 + 8];
              for (let i = -MOST; i <= MOST; i++) {
                label(ctx, sgn(i), x0 + (i + MOST + 0.5) * u, y0 - 10, INK.dim, 'center', SMALL);
                label(ctx, sgn(i), x0 - 12, y0 + (MOST - i + 0.5) * u, INK.dim, 'center', SMALL);
                for (let j = -MOST; j <= MOST; j++) {
                  const v = signedProduct(i, j, s);
                  const hot = i < 0 && j < 0;
                  ctx.fillStyle = v === 0 ? '#1e293b' : fade(v > 0 ? INK.good : INK.bad, 0.25 + 0.6 * Math.min(1, Math.abs(v) / 16));
                  ctx.fillRect(x0 + (j + MOST) * u + 1, y0 + (MOST - i) * u + 1, u - 2, u - 2);
                  stamp(ctx, sgn(v), x0 + (j + MOST + 0.5) * u, y0 + (MOST - i + 0.5) * u, INK.exact, hot ? '600 13px ui-sans-serif, system-ui, sans-serif' : SMALL);
                }
              }
              ctx.strokeStyle = INK.two;
              ctx.lineWidth = 2.5;
              ctx.strokeRect(x0, y0 + (MOST + 1) * u, MOST * u, MOST * u);
            }}
          />
        </Panel>
        <Panel title={<>One row of it: {sgn(a)} times x</>}>
          <Stage
            height={(w) => Math.min(380, w)}
            label={`The graph of ${a} times x. ${a < 0 && s !== 1 ? 'It has a kink at 0.' : 'It is straight.'}`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, 9);
              for (let k = -8; k <= 8; k += 2) { line(ctx, v.X(k), 0, v.X(k), h, k ? INK.grid : INK.axis); line(ctx, 0, v.Y(k), w, v.Y(k), k ? INK.grid : INK.axis); if (k) { label(ctx, sgn(k / 2), v.X(k), v.Y(0) + 12, INK.dim, 'center', SMALL); label(ctx, sgn(2 * k), v.X(0) - 6, v.Y(k), INK.dim, 'right', SMALL); } }
              // x runs over −4.5 to 4.5, products over −18 to 18.
              const pt = (x: number): [number, number] => [v.X(2 * x), v.Y(signedProduct(a, x, s) / 2)];
              polyline(ctx, [pt(-4.4), pt(0), pt(4.4)], INK.out, 3);
              for (let x = -4; x <= 4; x++) disc(ctx, ...pt(x), 4, INK.out);
              for (const [x, col] of [[b, INK.one], [c, INK.two]] as const) disc(ctx, ...pt(x), 7, col);
              label(ctx, 'product', v.X(0) + 7, 11, INK.dim, 'left', SMALL);
              label(ctx, 'x', w - 8, v.Y(0) - 9, INK.dim, 'right', SMALL);
              if (a < 0 && s !== 1) label(ctx, 'a kink', v.X(0) + 12, v.Y(0) - 14, INK.bad, 'left', '600 13px ui-sans-serif, system-ui, sans-serif');
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.good}>positive</Key>
        <Key colour={INK.bad}>negative</Key>
        <Key colour={INK.two}>the part that your choice decides, and c</Key>
        <Key colour={INK.one}>b</Key>
      </Legend>
      <DemoControls>
        <p className="text-sm font-medium">You make the rule. Let (−1) × (−1) be</p>
        <OptionGroup aria-label="Minus one times minus one" value={s} onValueChange={setS} options={[{ value: -1, label: '−1' }, { value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }]} />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="a" value={a} min={-MOST} max={MOST} displayValue={sgn(a)} onValueChange={setA} />
          <LabeledSlider label="b" value={b} min={-MOST} max={MOST} displayValue={sgn(b)} onValueChange={setB} />
          <LabeledSlider label="c" value={c} min={-MOST} max={MOST} displayValue={sgn(c)} onValueChange={setC} />
        </div>
        <Rows>
          <Row name="a(b + c)" tone={ok ? 'good' : 'bad'}>{par(a)} × ({sgn(b)} + {par(c)}) = {par(a)} × {par(b + c)} = {sgn(one)}</Row>
          <Row name="ab + ac" tone={ok ? 'good' : 'bad'}>{par(a)} × {par(b)} + {par(a)} × {par(c)} = {sgn(signedProduct(a, b, s))} + {par(signedProduct(a, c, s))} = {sgn(two)}</Row>
        </Rows>
        <Callout tone={all.fails ? 'rose' : 'emerald'}>
          {all.fails && all.first
            ? <><strong>Your rule breaks something.</strong> {ok ? <>These a, b and c get away with it, but a = {sgn(all.first[0])}, b = {sgn(all.first[1])}, c = {sgn(all.first[2])} do not.</> : 'The two ways of working it out disagree.'} Of all {all.total} choices from −4 to 4, {all.fails} fail.</>
            : <><strong>Everything fits.</strong> All {all.total} choices from −4 to 4 pass, and the row is a straight line through 0. Only the choice 1 does this.</>}
        </Callout>
        <DemoNote>The other products are left as they are: 3 × (−2) is −2 three times over. Then (−1) × (−1) = s settles all products of two negative numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

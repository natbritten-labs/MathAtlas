'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { arrow, BOLD, Callout, clamp, fade, Grip, INK, Key, label, LabeledSlider, Legend, line, sgn, SMALL, Stage, tags, useGlide } from '../shared/kit';

const MOST = 6;
const par = (n: number) => (n < 0 ? `(${sgn(n)})` : String(n));
export function SignedAreaDemo() {
  const [a, setA] = useState(-3);
  const [b, setB] = useState(5);
  const [c, setC] = useState(-2);
  const hold = (v: number, m = MOST) => clamp(Math.round(v), -m, m);
  // Close up while the widths are small. The scale waits until the finger is lifted, so that it never slips away under it.
  const need = Math.max(Math.abs(b), Math.abs(b + c)) <= 7 ? 7.6 : 12.8;
  const needUp = Math.abs(a) <= 3 ? 4.1 : 6.5;
  const [reach, setReach] = useState({ across: 7.6, up: 4.1 });
  const wanted = useRef(reach);
  const held = useRef(false);
  useEffect(() => { wanted.current = { across: need, up: needUp }; if (!held.current) setReach(wanted.current); }, [need, needUp]);
  useEffect(() => {
    const drop = () => { held.current = false; setReach(wanted.current); };
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => { window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop); };
  }, []);
  const seen = useGlide(reach.across);
  const tall = useGlide(reach.up);
  const geo = (w: number, h: number) => { const u = Math.min((w - 20) / (2 * seen), (h - 30) / (2 * tall)); return { u, X: (v: number) => w / 2 + v * u, Y: (v: number) => h / 2 - v * u }; };
  const total = a * (b + c);
  return (
    <DemoFrame>
      <div onPointerDownCapture={() => { held.current = true; }}>
      <Stage
        height={(w) => clamp(w * 0.56, 312, 430)}
        label={`A rectangle of height ${a} and widths ${b} and ${c}. Areas ${a * b} and ${a * c}, together ${total}.`}
        draw={(ctx, w, h) => {
          const { u, X, Y } = geo(w, h);
          for (let k = -Math.ceil(w / 2 / u); k <= w / 2 / u; k++) line(ctx, X(k), 0, X(k), h, k ? INK.grid : INK.axis);
          for (let k = -Math.ceil(h / 2 / u); k <= h / 2 / u; k++) line(ctx, 0, Y(k), w, Y(k), k ? INK.grid : INK.axis);
          const block = (from: number, wide: number, lift: number) => {
            const area = a * wide;
            if (!area) return;
            const col = area > 0 ? INK.good : INK.bad;
            const [x0, x1] = [X(Math.min(from, from + wide)), X(Math.max(from, from + wide))];
            const [y0, y1] = [Y(Math.max(0, a)), Y(Math.min(0, a))];
            ctx.fillStyle = fade(col, 0.3);
            ctx.fillRect(x0 + lift, y0 + lift, x1 - x0 - 2 * lift, y1 - y0 - 2 * lift);
            ctx.strokeStyle = col;
            ctx.lineWidth = 2;
            ctx.strokeRect(x0 + lift, y0 + lift, x1 - x0 - 2 * lift, y1 - y0 - 2 * lift);
          };
          block(0, b, 0);
          block(b, c, 3);
          arrow(ctx, X(0), Y(0), X(b), Y(0), INK.one, 4, 10);
          arrow(ctx, X(b), Y(0) + 6, X(b + c), Y(0) + 6, INK.two, 4, 10);
          arrow(ctx, X(0), Y(0), X(0), Y(a), INK.exact, 4, 10);
          const put = tags(ctx, w);
          if (a * b) put(sgn(a * b), X(Math.sign(b) !== Math.sign(c) && c ? b * 0.25 : b / 2), Y(a / 2), a * b > 0 ? INK.good : INK.bad, 'center', BOLD);
          if (a * c) put(sgn(a * c), X(b + c / 2), Y(Math.sign(b) !== Math.sign(c) ? a * 0.72 : a / 2), a * c > 0 ? INK.good : INK.bad, 'center', BOLD);
          put(`a = ${sgn(a)}`, X(0) - 10, Y(a), INK.exact, 'right', SMALL);
          put(`b = ${sgn(b)}`, X(b), Y(0) - 13, INK.one, 'center', SMALL);
          put(`b + c = ${sgn(b + c)}`, X(b + c), Y(0) + 21, INK.two, 'center', SMALL);
          if (u > 0) label(ctx, `total ${sgn(total)}`, w - 8, 14, INK.out, 'right', BOLD);
        }}
        overlay={(w, h) => {
          const { u, X, Y } = geo(w, h);
          return (
            <>
              <Grip x={X(0)} y={Y(a)} colour={INK.exact} name="a, the height" value={String(a)} onMove={(_x, y) => setA(hold((h / 2 - y) / u))} onNudge={(_x, y) => setA(hold(a + y))} />
              <Grip x={X(b)} y={Y(0)} colour={INK.one} name="b, the first width" value={String(b)} onMove={(x) => setB(hold((x - w / 2) / u))} onNudge={(x) => setB(hold(b + x))} />
              <Grip x={X(b + c)} y={Y(0) + 6} colour={INK.two} name="c, the second width" value={String(c)} onMove={(x) => setC(hold((x - w / 2) / u - b))} onNudge={(x) => setC(hold(c + x))} />
            </>
          );
        }}
      />
      </div>
      <Legend>
        <Key colour={INK.exact}>a</Key>
        <Key colour={INK.one}>b</Key>
        <Key colour={INK.two}>c, laid on from the end of b</Key>
        <Key colour={INK.good}>area that counts as positive</Key>
        <Key colour={INK.bad}>area turned over, negative</Key>
      </Legend>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="a" value={a} min={-MOST} max={MOST} displayValue={sgn(a)} onValueChange={setA} />
          <LabeledSlider label="b" value={b} min={-MOST} max={MOST} displayValue={sgn(b)} onValueChange={setB} />
          <LabeledSlider label="c" value={c} min={-MOST} max={MOST} displayValue={sgn(c)} onValueChange={setC} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setA(-a)}>Turn over top to bottom</ActionButton>
          <ActionButton onClick={() => { setB(-b); setC(-c); }}>Turn over side to side</ActionButton>
        </div>
        <Callout>
          {par(a)} × ({sgn(b)} + {par(c)}) = {sgn(a * b)} + {par(a * c)} = {sgn(total)}.{' '}
          {a === 0 ? 'With no height there is no area.'
            : !b && !c ? 'With no width there is no area.'
            : total === 0 ? 'The two pieces cancel exactly.'
            : !b || !c ? `One of the widths is 0, so there is only one piece. ${a < 0 && b + c < 0 ? 'Turned over twice, it shows its front again: two negative sides make a positive area.' : total < 0 ? 'It is turned over once, so its area counts as negative.' : 'It lies the right way up.'}`
            : a * b * (a * c) < 0 ? 'One piece counts as positive and the other as negative, and where they overlap they cancel. What is left is a single rectangle from 0 to b + c.'
              : a < 0 && b + c < 0 ? 'Turned over twice, the sheet shows its front again. Two negative sides make a positive area.'
                : 'Both pieces have the same sign, so they simply add up.'}
        </Callout>
        <DemoNote>Drag the round handles. Turning a sheet over once swaps the sign of its area, and turning it over a second time brings the sign back.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { bracketFailures, brackets, LINES, unitProduct, type Signed } from '@/lib/number-systems/hypercomplex';
import { BIG, Callout, disc, fade, INK, Key, Legend, polyline, Row, Rows, Stage, stamp } from '../shared/kit';

type P = [number, number];
/** Corners 5, 6, 7, the middles of the sides opposite them 1, 2, 3, and the centre 4. */
const [A5, A6, A7]: P[] = [[0, 1], [-0.866, -0.5], [0.866, -0.5]];
const half = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const SPOT: Record<number, P> = { 5: A5, 6: A6, 7: A7, 1: half(A6, A7), 2: half(A5, A7), 3: half(A5, A6), 4: [0, 0] };
/** Each line in the order in which it is drawn, end to end. */
const DRAWN: number[][] = LINES.map((l) => {
  if (l.includes(1) && l.includes(2) && l.includes(3)) return [1, 2, 3];
  const orders = [[l[0], l[1], l[2]], [l[1], l[2], l[0]], [l[2], l[0], l[1]]];
  // The middle one is whichever lies between the other two in the drawing.
  return orders.find(([a, b, c]) => Math.abs(Math.hypot(SPOT[a][0] - SPOT[b][0], SPOT[a][1] - SPOT[b][1]) + Math.hypot(SPOT[b][0] - SPOT[c][0], SPOT[b][1] - SPOT[c][1]) - Math.hypot(SPOT[a][0] - SPOT[c][0], SPOT[a][1] - SPOT[c][1])) < 1e-9)!;
});
const FAILS = bracketFailures(8);
const text = (s: Signed) => `${s.sign < 0 ? '−' : ''}${s.index ? `e_${s.index}` : '1'}`;
const onLine = (a: number, b: number) => LINES.findIndex((l) => a !== b && (l as readonly number[]).includes(a) && (l as readonly number[]).includes(b));
const HUES = ['#22d3ee', '#fbbf24', '#a3e635', '#f472b6', '#a78bfa', '#fb923c', '#38bdf8'];
export function FanoDemo() {
  const [word, setWord] = useState<number[]>([1, 2, 4]);
  const [pick, setPick] = useState(0);
  const [a, b, c] = word;
  const tap = (i: number) => setWord((v) => (v.length >= 3 ? [i] : [...v, i]));
  const ab = b ? unitProduct(8, { index: a, sign: 1 }, { index: b, sign: 1 }) : null;
  const three = c ? brackets(8, a, b, c) : null;
  const bc = c ? unitProduct(8, { index: b, sign: 1 }, { index: c, sign: 1 }) : null;
  const lit = b ? onLine(a, b) : -1;
  const lit2 = c ? onLine(b, c) : -1;
  const size = (w: number, h: number) => { const r = Math.min(w * 0.43, h * 0.56); return { X: (p: P) => w / 2 + r * p[0], Y: (p: P) => h * 0.6 - r * p[1], r }; };
  return (
    <DemoFrame>
      <Stage
        height={(w) => Math.min(420, Math.max(300, w * 0.86))}
        label="Seven points and seven lines, one of them a circle. Each point is an imaginary unit of the octonions, and each line is a multiplication rule."
        draw={(ctx, w, h) => {
          const { X, Y, r } = size(w, h);
          DRAWN.forEach((l, i) => {
            const on = i === lit || i === lit2;
            const colour = fade(HUES[i], on ? 1 : 0.42);
            const width = on ? 5 : 2.4;
            const heads: [number, number, number][] = [];
            if (l.length === 3 && l[0] === 1 && l[1] === 2) {
              ctx.beginPath();
              ctx.arc(X([0, 0]), Y([0, 0]), r / 2, 0, 2 * Math.PI);
              ctx.strokeStyle = colour;
              ctx.lineWidth = width;
              ctx.stroke();
              const angle = (n: number) => Math.atan2(SPOT[n][1], SPOT[n][0]);
              // 1 at the bottom, 2 and 3 on the sides: from 1 to 2 the angle grows.
              for (const n of l) { const t = angle(n) + Math.PI / 3; heads.push([X([0.5 * Math.cos(t), 0]), Y([0, 0.5 * Math.sin(t)]), t + Math.PI / 2]); }
            } else {
              polyline(ctx, l.map((n): [number, number] => [X(SPOT[n]), Y(SPOT[n])]), colour, width);
              for (let k = 0; k < 2; k++) { const [p, q] = [SPOT[l[k]], SPOT[l[k + 1]]]; const u = l.includes(4) ? 0.55 : 0.5; heads.push([X([p[0] + u * (q[0] - p[0]), 0]), Y([0, p[1] + u * (q[1] - p[1])]), Math.atan2(q[1] - p[1], q[0] - p[0])]); }
            }
            for (const [x, y, t] of heads) {
              const s = on ? 9 : 7;
              ctx.beginPath();
              ctx.moveTo(x + s * Math.cos(t), y - s * Math.sin(t));
              ctx.lineTo(x + s * Math.cos(t + 2.4), y - s * Math.sin(t + 2.4));
              ctx.lineTo(x + s * Math.cos(t - 2.4), y - s * Math.sin(t - 2.4));
              ctx.fillStyle = fade(HUES[i], on ? 1 : 0.8);
              ctx.fill();
            }
          });
          for (let n = 1; n <= 7; n++) {
            const [x, y] = [X(SPOT[n]), Y(SPOT[n])];
            const where = word.indexOf(n);
            const answer = !c && ab?.index === n && word.length === 2;
            const end = three && (three.first.index === n || three.second.index === n);
            const colour = where === 0 ? INK.one : where === 1 ? INK.two : where === 2 ? INK.third : answer || end ? INK.out : '#334155';
            if (answer || end) disc(ctx, x, y, 25, fade(INK.out, 0.35));
            disc(ctx, x, y, 19, INK.background);
            disc(ctx, x, y, 17, colour);
            const ink = where >= 0 || answer || end ? '#0a0a1a' : INK.exact;
            stamp(ctx, 'e', x - 4, y - 1, ink, BIG);
            stamp(ctx, String(n), x + 6, y + 5, ink, '600 12px ui-sans-serif, system-ui, sans-serif');
          }
        }}
        overlay={(w, h) => {
          const { X, Y } = size(w, h);
          return Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" aria-label={`e ${n}`} onClick={() => tap(n)} className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white" style={{ left: X(SPOT[n]), top: Y(SPOT[n]) }} />
          ));
        }}
      />
      <Legend>
        <Key colour={INK.one}>first</Key>
        <Key colour={INK.two}>second</Key>
        <Key colour={INK.third}>third</Key>
        <Key colour={INK.out}>the answer</Key>
      </Legend>
      <DemoControls>
        {three && bc && ab ? (
          <Rows>
            <Row name={`(e_${a} e_${b}) e_${c}`}><>{text(ab)} · e<sub>{c}</sub> = <strong>{three.first.sign < 0 ? '−' : ''}{three.first.index ? <>e<sub>{three.first.index}</sub></> : '1'}</strong></></Row>
            <Row name={`e_${a} (e_${b} e_${c})`}><>e<sub>{a}</sub> · {text(bc).startsWith('−') ? `(${text(bc)})` : text(bc)} = <strong>{three.second.sign < 0 ? '−' : ''}{three.second.index ? <>e<sub>{three.second.index}</sub></> : '1'}</strong></></Row>
          </Rows>
        ) : null}
        <Callout tone={three ? (three.agree ? 'emerald' : 'rose') : undefined}>
          {three
            ? three.agree ? 'Both ways of bracketing agree here. ' + (new Set(word).size < 3 ? 'When a unit is repeated, or the three lie on one line, they always do.' : 'These three lie on one line, and the units of one line multiply like i, j and k.')
              : <><strong>The brackets matter.</strong> The two answers are opposite. These three points do not lie on one line, and that is what it takes.</>
            : ab ? (a === b ? `e_${a} times itself is −1, as for every imaginary unit. Tap a third point to test the brackets.`
              : `e_${a} e_${b} = ${text(ab)}. Both lie on one line, which has one more point on it. ${ab.sign > 0 ? 'You went with the arrows, so the sign is plus.' : 'You went against the arrows, so the sign is minus.'} Tap a third point to test the brackets.`)
              : `You hold e_${a}. Tap a point to multiply it by.`}
        </Callout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { const k = (pick * 37 + 11) % FAILS.length; setWord([...FAILS[k]]); setPick(pick + 1); }}>Find me three that disagree</ActionButton>
          <ActionButton onClick={() => setWord([...LINES[pick % 7]]) } >Three on one line</ActionButton>
          <ActionButton onClick={() => setWord([(a % 7) + 1])}>Start again</ActionButton>
        </div>
        <DemoNote>
          Tap two points to multiply their units. Each line, taken round in the direction of its arrows and from its end back to its beginning, gives products with a plus sign. There are 480 ways to number and direct these lines so that the result is the octonions, and books differ. This one comes from the doubling rule (a, b)(c, d) = (ac − d*b, da + bc*), where * flips the signs of all imaginary parts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { enclose, sureDigits, tryNumber } from '@/lib/real-analysis/digits';
import { rationalValue } from '@/lib/real-analysis/line';
import { cmpQ, powBig, toNumber } from '@/lib/real-analysis/rational';
import { Digits, INK, SMALL, Stage, TypeBox, DemoCallout, box, clamp, count, line, makeFrame, sci } from '../shared/kit';

const PLACES = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];
const PAIRS = [
  { name: 'Nested roots', a: 'sqrt(2) + sqrt(3)', b: 'sqrt(5 + 2sqrt(6))' },
  { name: 'Ramanujan’s π', a: 'pi', b: '(2143/22)^(1/4)' },
  { name: 'Almost whole', a: 'e^(pi sqrt(163))', b: '262537412640768744' },
  { name: 'Nine nines', a: '0.999999999', b: '1' },
  { name: 'A third', a: '1/3', b: '0.5 - 1/6' },
];
/** Half the width of the picture, in units of the last place. */
const SPAN = 0.3;
const check = (s: string) => tryNumber(s).error;

/** Two numbers, worked out to more and more digits until they part. If they are equal, they never do. */
export function EqualityRace() {
  const [a, setA] = useState(PAIRS[0].a);
  const [b, setB] = useState(PAIRS[0].b);
  const [round, setRound] = useState(4);
  const rows = useMemo(() => {
    const [x, y] = [tryNumber(a).expr!, tryNumber(b).expr!];
    return PLACES.map((p) => {
      const bits = Math.ceil(p * 3.3219) + 3;
      const [u, v] = [enclose(x, bits), enclose(y, bits)];
      const scale = { d: BigInt(1) << BigInt(bits) };
      // difference in units of 10^−p
      const lo = toNumber({ n: (u.lo - v.hi) * powBig(10, p), ...scale });
      const hi = toNumber({ n: (u.hi - v.lo) * powBig(10, p), ...scale });
      return { p, lo, hi, apart: lo > 0 || hi < 0, u, v };
    });
  }, [a, b]);
  const decided = rows.findIndex((r) => r.apart);
  const shown = Math.min(round, decided < 0 ? round : decided);
  const done = decided >= 0 && round >= decided;
  const now = rows[shown];
  const fractions = useMemo(() => {
    const [x, y] = [rationalValue(tryNumber(a).expr!), rationalValue(tryNumber(b).expr!)];
    return x && y ? cmpQ(x, y) : null;
  }, [a, b]);
  const text = (e: typeof now.u) => sureDigits(e, now.p)?.text ?? '0';
  const [s, t] = [text(now.u), text(now.v)];
  let same = 0;
  while (same < Math.min(s.length, t.length) && s[same] === t[same]) same++;
  const start = (x: string, y: string) => (setA(x), setB(y), setRound(1));
  return (
    <DemoFrame>
      <Stage
        height={350}
        label={`Difference of ${a} and ${b} at growing precision`}
        frame={(w, h) => makeFrame(w, h, [-SPAN, SPAN], [PLACES.length, -0.4], { left: 74, right: 16, top: 22, bottom: 10 })}
        deps={[rows, shown, done]}
        draw={(ctx, f) => {
          ctx.font = SMALL;
          ctx.fillStyle = INK.dim;
          ctx.textAlign = 'left';
          ctx.fillText('places', 10, 16);
          ctx.textAlign = 'center';
          ctx.fillText('exactly equal', f.x(0), 16);
          const tall = f.height / (PLACES.length + 0.4);
          line(ctx, f.x(0), f.top, f.x(0), f.top + f.height, INK.exact, 1.5, [4, 4]);
          rows.slice(0, shown + 1).forEach((r, k) => {
            const y = f.y(k) + 2;
            const [l, h2] = [clamp(r.lo, -SPAN, SPAN), clamp(r.hi, -SPAN, SPAN)];
            const colour = r.apart ? INK.fail : INK.point;
            ctx.save();
            ctx.shadowColor = colour;
            ctx.shadowBlur = k === shown ? 14 : 0;
            const [x0, x1] = [f.x(l), f.x(h2)];
            if (r.apart && Math.abs(l) === SPAN && l === h2) {
              // off the scale: an arrow at the edge
              const d = Math.sign(l);
              const x = f.x(l) - d * 4;
              ctx.fillStyle = colour;
              ctx.beginPath();
              ctx.moveTo(x, y + tall * 0.35);
              ctx.lineTo(x - d * 16, y + 2);
              ctx.lineTo(x - d * 16, y + tall * 0.7);
              ctx.fill();
            } else box(ctx, x0, y, Math.max(3, x1 - x0), tall * 0.62, k === shown ? colour : `${colour}77`);
            ctx.restore();
            ctx.textAlign = 'right';
            ctx.font = SMALL;
            ctx.fillStyle = k === shown ? INK.text : INK.dim;
            ctx.fillText(count(r.p), 46, y + tall * 0.45);
          });
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pairs to compare">
          {PAIRS.map((p) => <ActionButton key={p.name} primary={p.a === a && p.b === b} onClick={() => start(p.a, p.b)}>{p.name}</ActionButton>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <TypeBox label="A =" aria-label="first number" value={a} check={check} onChange={(x) => start(x, b)} />
          <TypeBox label="B =" aria-label="second number" value={b} check={check} onChange={(x) => start(a, x)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || round >= PLACES.length - 1} onClick={() => setRound(shown + 1)}>Twice as many places</ActionButton>
          <ActionButton disabled={round >= PLACES.length - 1 || done} onClick={() => setRound(PLACES.length - 1)}>All the way to 1,024</ActionButton>
        </div>
        <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg bg-[#0a0a1a] p-3 text-slate-300">
          <div><Digits className="text-xs"><span className="text-amber-300">{s.slice(0, same)}</span><span className="text-rose-400">{s.slice(same)}</span></Digits></div>
          <div><Digits className="text-xs"><span className="text-amber-300">{t.slice(0, same)}</span><span className="text-rose-400">{t.slice(same)}</span></Digits></div>
        </div>
        <DemoStat value={done ? (now.hi < 0 ? 'A is smaller' : 'A is larger') : 'not yet known'} label={`after ${count(now.p)} decimal places`} tone={done ? 'rose' : 'amber'} />
        <DemoCallout>
          {done
            ? `They differ, by about ${sci(((now.lo + now.hi) / 2) * 10 ** -now.p)}. Once two numbers part, finitely many digits prove it.`
            : fractions === 0
              ? 'Both of these are built from fractions, so ordinary arithmetic settles it: they are equal. The digits alone would never say so.'
              : round >= PLACES.length - 1
                ? 'A thousand places and still no difference. They may be equal, or may part at place 1,025. Equality has to be proved by algebra, not seen in digits. Alan Turing showed in 1936 that no program can decide it for every pair of computable numbers.'
                : 'Each bar holds the true difference for certain, measured in units of the last place. As long as it touches the dashed line, the numbers could be equal.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

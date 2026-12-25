'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { enclose, sureContinued, sureDigits, tryNumber } from '@/lib/real-analysis/digits';
import { rationalValue, seemsFraction } from '@/lib/real-analysis/line';
import { continuedQ, convergents, repeating, textQ } from '@/lib/real-analysis/rational';
import { Digits, INK, MONO, Stage, TypeBox, Stat, DemoCallout, box, clamp, makeFrame } from '../shared/kit';

const EXAMPLES = ['sqrt(2)', '(1+sqrt(5))/2', 'e', 'pi', '17/12', 'sqrt(3)'];
const SHADES = ['#34d399', '#38bdf8', '#a78bfa', '#fbbf24', '#fb7185'];
const problem = (s: string): string | null => {
  const r = tryNumber(s);
  if (!r.expr) return r.error;
  const v = enclose(r.expr, 40);
  const x = Number(v.lo) / 2 ** 40;
  return x >= 1 && x <= 12 ? null : 'Choose a number from 1 to 12, so that the rectangle fits';
};

/** A rectangle 1 by x cut into the largest squares that fit: the counts are the continued fraction. */
export function ThreeFaces() {
  const [source, setSource] = useState('sqrt(2)');
  const [stage, setStage] = useState(0);
  const { x, terms, exact, proved, digits, cycle } = useMemo(() => {
    const expr = tryNumber(source).expr!;
    const v = enclose(expr, 420);
    const proved = rationalValue(expr);
    // sqrt(4) is 2, but digits alone cannot say so
    const exact = proved ?? seemsFraction(v);
    const r = exact && repeating(exact, 400);
    return {
      x: Number(enclose(expr, 50).lo) / 2 ** 50,
      exact,
      proved: !!proved,
      terms: exact ? continuedQ(exact) : sureContinued(v, 60),
      digits: exact && r ? `${r.whole}.${r.start}` : sureDigits(v, 60)!.text,
      cycle: exact && r ? r.cycle : null,
    };
  }, [source]);
  const depth = Math.min(stage, Math.max(0, terms.length - 1));
  // long side over short side of what is left after each kind of square
  const ratios = useMemo(() => terms.map((_, k) => {
    let r = Number(terms[terms.length - 1]);
    for (let j = terms.length - 2; j >= k; j--) r = Number(terms[j]) + 1 / r;
    return r;
  }), [terms]);
  const best = convergents(terms.slice(0, 9)).slice(0, 8);
  const period = periodOf(terms.map(Number));

  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.62, 230, 460)}
        label={`A rectangle 1 by ${x.toFixed(4)} cut into squares`}
        frame={(w, h) => {
          const r = depth === 0 ? x : ratios[depth];
          const unit = Math.min((w - 28) / Math.max(r, 1.02), (h - 28) / 1);
          return makeFrame(w, h, [-14 / unit, (w - 14) / unit], [-(h - 14) / unit, 14 / unit], { left: 0, right: 0, top: 0, bottom: 0 });
        }}
        deps={[terms, ratios, depth, x]}
        handles={depth === 0 ? [{ id: 'corner', label: 'width of the rectangle', axis: 'x', x, y: -0.5, colour: INK.point, step: 0.001, set: (v) => setSource(String(Math.round(clamp(v, 1, 12) * 1000) / 1000)) }] : []}
        draw={(ctx, f) => {
          const unit = f.x(1) - f.x(0);
          let [px, py] = [f.x(0), f.y(0)];
          let [w, h] = [ratios[depth] * unit, unit];
          for (let k = depth; k < terms.length && Math.min(w, h) > 0.7; k++) {
            const colour = SHADES[k % SHADES.length];
            const across = w >= h * 0.999999;
            const side = across ? h : w;
            const n = Number(terms[k]);
            for (let j = 0; j < n && j < 4000; j++) {
              const [sx, sy] = [px + (across ? j * side : 0), py + (across ? 0 : j * side)];
              ctx.globalAlpha = 0.34;
              ctx.fillStyle = colour;
              ctx.fillRect(sx, sy, side, side);
              ctx.globalAlpha = 1;
              ctx.strokeStyle = colour;
              ctx.lineWidth = side > 12 ? 1.5 : 0.5;
              ctx.strokeRect(sx, sy, side, side);
              // a quarter turn in each square makes the spiral visible
              if (side > 10 && n < 20) {
                ctx.globalAlpha = 0.8;
                ctx.beginPath();
                if (across) ctx.arc(sx + (k % 4 < 2 ? side : 0), sy + side, side, k % 4 < 2 ? Math.PI : 1.5 * Math.PI, k % 4 < 2 ? 1.5 * Math.PI : 2 * Math.PI);
                else ctx.arc(sx, sy, side, 0, 0.5 * Math.PI);
                ctx.globalAlpha = 0.35;
                ctx.stroke();
                ctx.globalAlpha = 1;
              }
            }
            if (side > 26) {
              ctx.font = MONO;
              ctx.textAlign = 'center';
              ctx.fillStyle = INK.text;
              ctx.fillText(n > 1 ? `×${n}` : '1', px + (across ? n * side : side) / 2, py + (across ? side : n * side) / 2 + 4);
            }
            if (across) [px, w] = [px + n * side, w - n * side];
            else [py, h] = [py + n * side, h - n * side];
            // recompute the thin side from the exact ratio, so that errors do not build up
            if (k + 1 < terms.length) {
              if (across) w = h / ratios[k + 1];
              else h = w / ratios[k + 1];
            }
          }
          box(ctx, f.x(0), f.y(0), ratios[depth] * unit, unit, 'transparent', INK.exact);
        }}
      />
      <DemoControls>
        <TypeBox label="x =" aria-label="number between 1 and 12" value={source} check={problem} onChange={(s) => (setSource(s), setStage(0))} presets={EXAMPLES} />
        <LabeledSlider label="Look only at what is left after this many kinds of square" value={depth} min={0} max={Math.max(1, Math.min(20, terms.length - 1))} onValueChange={setStage} />
        <div className="space-y-2 rounded-lg bg-[#0a0a1a] p-3 text-slate-300">
          <div><span className="text-xs text-slate-400">decimal </span><Digits>{digits}{cycle ? <span className="text-amber-300 underline decoration-dotted">{cycle.length > 60 ? `${cycle.slice(0, 60)}…` : cycle}</span> : exact ? '' : '…'}</Digits></div>
          <div>
            <span className="text-xs text-slate-400">squares </span>
            <Digits>{terms.slice(0, 40).map((t, k) => <React.Fragment key={k}><span style={{ color: SHADES[k % SHADES.length] }}>{String(t)}</span>{k === 0 ? '; ' : k < Math.min(39, terms.length - 1) ? ', ' : ''}</React.Fragment>)}{exact ? '' : ' …'}</Digits>
          </div>
          <div><span className="text-xs text-slate-400">fractions </span><Digits>{best.map((v) => <React.Fragment key={textQ(v)}><span className="whitespace-nowrap">{textQ(v)}</span>{'  '}</React.Fragment>)}{exact && best.length === terms.length ? '' : ' …'}</Digits></div>
        </div>
        <Stat value={exact ? textQ(exact) : period ? `repeats: ${period.join(', ')}` : 'no end and no pattern seen'} label={exact ? (proved ? 'the squares use up the whole rectangle, so x is this fraction' : 'x agrees with this fraction to more than a hundred digits') : 'pattern in the numbers of squares computed'} tone="amber" />
        <DemoCallout>
          {exact && !proved
            ? `As far as digits can tell, x is ${textQ(exact)}, and the squares of that fraction are drawn here. Digits cannot prove that the two are equal. Algebra can.`
            : exact
            ? `The last squares fill what is left exactly. That happens for fractions and for nothing else. The decimal ${cycle ? `repeats a block of ${cycle.length} ${cycle.length === 1 ? 'digit' : 'digits'}` : 'ends'} for the same reason.`
            : period
              ? 'Move the slider: the piece that is left keeps returning to the same shape. A rectangle that contains a smaller copy of itself can never be used up. So if the pattern goes on, the number is not a fraction.'
              : 'There is always a sliver left over. Large counts mean that the sliver is very thin, and then the fraction just before it is unusually good.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** The shortest block that repeats through all the terms after the first few, seen at least three times. */
function periodOf(t: number[]): number[] | null {
  for (let p = 1; p <= 8; p++) for (let s = 0; s <= 3; s++) {
    if (t.length - s < 3 * p + 4) continue;
    if (t.slice(s + p).every((v, k) => v === t[s + k])) return t.slice(s, s + p);
  }
  return null;
}

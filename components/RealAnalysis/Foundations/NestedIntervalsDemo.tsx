'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { half, signAt, type Trap } from '@/lib/real-analysis/line';
import { addQ, decimalQ, mulQ, q, subQ, textQ, toNumber, type Q } from '@/lib/real-analysis/rational';
import { Digits, INK, SMALL, Stage, TypeBox, box, Stat, DemoCallout, clamp, cross, line, makeFrame, plain, sci } from '../shared/kit';

const EXAMPLES = ['x^2 - 2', 'x^3 - x - 1', 'cos(x) - x', 'e^x - 3', '3x - 1'];
const MOST = 340;
/** Shown when no number of digits tried tells the sign at the cut. */
const BLUR = 'too close to call';

/** The first pair of neighbouring whole numbers between which the formula changes sign. */
function firstTrap(source: string): Trap | null {
  const { expr } = formula(source);
  for (const k of [0, 1, 2, 3, 4, -1, -2, -3, -4, -5]) {
    const [lo, hi] = [q(k), q(k + 1)];
    const [a, b] = [signAt(expr, lo), signAt(expr, hi)];
    if (a && b && a !== b) return { lo, hi, sign: a };
  }
  return null;
}
const check = (s: string) => tryFormula(s).error ?? (firstTrap(s) ? null : 'No change of sign was found between neighbouring whole numbers from −5 to 5');

/** Halve an interval again and again, always keeping the half where the formula changes sign. */
export function NestedIntervalsDemo() {
  const [source, setSource] = useState('x^2 - 2');
  const start = useMemo(() => firstTrap(source)!, [source]);
  const [traps, setTraps] = useState<Trap[]>(() => {
    let t = [start];
    for (let k = 0; k < 6; k++) t = [...t, shrink(t[t.length - 1], formula('x^2 - 2').expr, HALF)!.next];
    return t;
  });
  const [wrong, setWrong] = useState<'low' | 'high' | null>(null);
  const [exactHit, setExactHit] = useState<string | null>(null);
  /** Where the next cut goes, in 64ths of the trap. */
  const [cut, setCut] = useState(HALF);
  const expr = useMemo(() => formula(source).expr, [source]);
  const now = traps[traps.length - 1];
  const steps = traps.length - 1;
  const mid = half(now);
  const share = width(now) / (width(traps[0]) * 0.5 ** steps);

  const go = (n: number) => {
    let t = traps;
    for (let k = 0; k < n && t.length <= MOST; k++) {
      const r = shrink(t[t.length - 1], expr, HALF);
      if (!r) {
        setExactHit(BLUR);
        break;
      }
      if (r.hit) {
        setExactHit(textQ(r.hit));
        break;
      }
      t = [...t, r.next];
    }
    setWrong(null);
    setCut(HALF);
    setTraps(t);
  };
  const choose = (side: 'low' | 'high') => {
    const r = shrink(now, expr, cut);
    if (!r) return setExactHit(BLUR);
    if (r.hit) setExactHit(textQ(r.hit));
    else if (r.side === side) {
      setTraps([...traps, r.next]);
      setWrong(null);
      setCut(HALF);
    }
    else setWrong(side);
  };
  const reset = (s: string) => {
    setSource(s);
    setTraps([firstTrap(s)!]);
    setCut(HALF);
    setWrong(null);
    setExactHit(null);
  };
  const places = Math.max(3, Math.floor(steps * 0.30103) + 2);
  const [lo, hi] = [decimalQ(now.lo, places), decimalQ(now.hi, places)];
  let same = 0;
  while (same < lo.length && lo[same] === hi[same]) same++;
  const settled = Math.max(0, same - (lo.indexOf('.') + 1));

  return (
    <DemoFrame>
      <Stage
        height={360}
        label={`Nested intervals after ${steps} cuts`}
        frame={(w, h) => makeFrame(w, h, [0, 1], [0, 1], { left: 14, right: 14, top: 14, bottom: 14 })}
        deps={[traps, wrong, exactHit, cut]}
        handles={exactHit ? [] : [{ id: 'cut', label: 'where to cut', axis: 'x', x: cut / 64, y: 0.28, colour: INK.point, step: 1 / 64, text: `${cut} 64ths of the way`, set: (x) => (setWrong(null), setCut(clamp(Math.round(x * 64), 1, 63))) }]}
        scrub={(x, y, phase) => {
          if (phase === 'start' && y < 0.34 && !exactHit) choose(x < cut / 64 ? 'low' : 'high');
        }}
        draw={(ctx, f) => {
          // the last few intervals, each drawn at the full width of the picture when it was cut
          const shown = traps.slice(-7);
          const rows = shown.length;
          const top = f.top + 4;
          const gap = (f.height * 0.66) / 7;
          shown.forEach((t, i) => {
            const y = top + i * gap;
            const last = i === rows - 1;
            const [a, b] = [0, 1];
            box(ctx, f.x(a), y, f.x(b) - f.x(a), gap * 0.42, last ? INK.curveSoft : 'rgba(52, 211, 153, 0.10)', last ? INK.curve : 'rgba(52, 211, 153, 0.4)');
            if (last) return;
            // the half that was kept opens out into the next bar
            const next = shown[i + 1];
            const from = toNumber(subQ(next.lo, t.lo)) / width(t);
            const kept = width(next) / width(t);
            const y1 = y + gap * 0.42;
            ctx.fillStyle = 'rgba(52, 211, 153, 0.16)';
            ctx.beginPath();
            ctx.moveTo(f.x(from), y1);
            ctx.lineTo(f.x(from + kept), y1);
            ctx.lineTo(f.x(1), y + gap);
            ctx.lineTo(f.x(0), y + gap);
            ctx.fill();
            box(ctx, f.x(from), y, f.x(kept) - f.x(0), gap * 0.42, 'rgba(52, 211, 153, 0.32)');
          });
          // the current interval, large, with its two halves to choose from
          const [y0, y1] = [f.y(0.24), f.y(0.02)];
          const at = cut / 64;
          const parts = { low: [0, at], high: [at, 1] } as const;
          (['low', 'high'] as const).forEach((side) => {
            const [x, end] = [f.x(parts[side][0]), f.x(parts[side][1])];
            box(ctx, x + 2, y0, Math.max(1, end - x - 4), y1 - y0, wrong === side ? INK.failSoft : INK.curveSoft, wrong === side ? INK.fail : INK.curve);
            if (wrong === side) cross(ctx, (x + end) / 2, (y0 + y1) / 2, 9);
          });
          ctx.font = SMALL;
          ctx.textAlign = 'center';
          ctx.fillStyle = INK.text;
          if (wrong !== 'low' && at > 0.2) ctx.fillText('keep this', f.x(at / 2), (y0 + y1) / 2 + 4);
          if (wrong !== 'high' && at < 0.8) ctx.fillText('keep this', f.x((1 + at) / 2), (y0 + y1) / 2 + 4);
          line(ctx, f.x(at), y0 - 8, f.x(at), y1 + 6, INK.point, 2);
          ctx.fillStyle = INK.dim;
          if (exactHit) ctx.fillText(exactHit === BLUR ? BLUR : `the cut is exactly ${exactHit}`, clamp(f.x(at), 90, f.w - 90), y0 - 14);
        }}
      />
      <DemoControls>
        <TypeBox label="Trap where this is 0:" aria-label="formula that is zero at the number" value={source} check={check} onChange={reset} presets={EXAMPLES} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => choose('low')} disabled={!!exactHit}>Keep lower part</ActionButton>
          <ActionButton onClick={() => choose('high')} disabled={!!exactHit}>Keep upper part</ActionButton>
          <ActionButton primary onClick={() => go(10)} disabled={!!exactHit || steps >= MOST}>Halve ten times</ActionButton>
          <ActionButton onClick={() => go(100)} disabled={!!exactHit || steps >= MOST}>A hundred times</ActionButton>
          <ActionButton onClick={() => reset(source)}>Start again</ActionButton>
        </div>
        <div className="space-y-1 rounded-lg bg-[#0a0a1a] p-3 text-slate-400">
          <div><Digits>from <span className="text-emerald-400">{lo.slice(0, same)}</span>{lo.slice(same)}</Digits></div>
          <div><Digits>to{'  '} <span className="text-emerald-400">{hi.slice(0, same)}</span>{hi.slice(same)}</Digits></div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={steps} label="cuts" />
          <Stat value={sci(toNumber(subQ(now.hi, now.lo)))} label="width of the trap" />
          <Stat value={share < 0.995 ? `${plain(Number((1 / share).toPrecision(3)))}× narrower` : share > 1.005 ? `${plain(Number(share.toPrecision(3)))}× wider` : 'just as narrow'} label="compared with as many halvings" tone={share > 1.005 ? 'rose' : 'blue'} />
          <Stat value={settled} label="decimal places on which both ends agree" tone="amber" />
        </div>
        <DemoCallout>
          {exactHit === BLUR
            ? 'At this cut the formula is so close to 0 that hundreds of digits do not show its sign. The cut has probably fallen exactly on the number, but digits cannot prove it.'
            : exactHit
            ? `The cut fell exactly on the number: it is ${exactHit}. Only a fraction with a power of 2 underneath can be caught like this, because every cut is made at one.`
            : wrong
              ? 'In that part the formula has the same sign at both ends, so nothing is certain to be trapped there. Keep the other one.'
              : steps >= MOST
                ? `The ends are fractions with ${mid.d.toString().length}-digit denominators, and they still disagree. They always will. What the trap closes on is a single real number.`
                : 'Both ends of the interval are exact fractions, and the sign at the cut is worked out to as many digits as it takes. A cut in the middle doubles what you know about the number. If you can guess where it is, a cut close to it wins more, and a bad guess wins less.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

const HALF = 32;
const width = (t: Trap) => toNumber(subQ(t.hi, t.lo));
/** Cut so many 64ths of the way along and keep the part where the sign changes. Null when the sign at the cut cannot be told. */
function shrink(t: Trap, expr: ReturnType<typeof formula>['expr'], cut: number): { next: Trap; side: 'low' | 'high'; hit: null } | { hit: Q; next: Trap; side: null } | null {
  const m = cut === HALF ? half(t) : addQ(t.lo, mulQ(subQ(t.hi, t.lo), q(cut, 64)));
  const s = signAt(expr, m);
  if (s === null) return null;
  if (s === 0) return { hit: m, next: t, side: null };
  return s === t.sign ? { next: { ...t, lo: m }, side: 'high', hit: null } : { next: { ...t, hi: m }, side: 'low', hit: null };
}

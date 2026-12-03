'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { classOf, formatClass, mod, residueClasses, signed } from '@/lib/set-theory/quotients';
import { INK, useAnimationLoop } from '../shared/canvas';
import { classColour } from './classColour';

/**
 * Clock arithmetic, part one: the integers −20 … 40 on a number line coil onto an n-hour clock. Each
 * number travels in turn from its place on the line to its hour, stacking inwards with the others of
 * its class, so the line visibly winds round. Choosing a number (tap the line, an hour, or use the
 * slider) lights up its whole class [a] = {…, a − n, a, a + n, …}; the rest dim.
 */

const LO = -20;
const HI = 40;
const W = 640;
const H = 450;
const CX = 320;
const CY = 190;
const RIM = 125;
const LINE_Y = 415;
const LINE_X0 = 24;
const STEP = (W - 2 * LINE_X0) / (HI - LO);
const STAGGER = 1.4;

const lineX = (k: number) => LINE_X0 + (k - LO) * STEP;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Hour r of an n-hour clock, at the given distance from the centre; hour 0 at the top, going clockwise. */
function hourPos(r: number, n: number, radius: number): [number, number] {
  const th = -Math.PI / 2 + (2 * Math.PI * r) / n;
  return [CX + radius * Math.cos(th), CY + radius * Math.sin(th)];
}

export function WrapPanel({ n }: { n: number }) {
  const [wrap, setWrap] = useState(1);
  const [target, setTarget] = useState(1);
  const [a, setA] = useState(5);

  useAnimationLoop((dt) => {
    const speed = 0.45;
    const next = target > wrap ? Math.min(target, wrap + speed * dt) : Math.max(target, wrap - speed * dt);
    setWrap(next);
  }, wrap !== target);

  const classes = useMemo(() => residueClasses(n, LO, HI), [n]);
  const longest = Math.max(...classes.map((c) => c.length));
  const stackStep = Math.min(9, (RIM - 30) / longest);
  const ra = mod(a, n);
  const members = classOf(a, n, LO, HI);

  const numbers = useMemo(() => {
    const out: { k: number; r: number; from: [number, number]; to: [number, number]; i: number }[] = [];
    for (let k = LO; k <= HI; k++) {
      const r = mod(k, n);
      const depth = classes[r].indexOf(k);
      out.push({ k, r, from: [lineX(k), LINE_Y], to: hourPos(r, n, RIM - 12 - depth * stackStep), i: k - LO });
    }
    return out;
  }, [n, classes, stackStep]);

  const place = (from: [number, number], to: [number, number], i: number): [number, number] => {
    const span = HI - LO;
    const t = smooth(Math.max(0, Math.min(1, wrap * (1 + STAGGER) - (STAGGER * i) / span)));
    // A quadratic Bézier lifted towards the clock's centre, so the line seems to wind on.
    const cx = (from[0] + to[0]) / 2 + (CX - (from[0] + to[0]) / 2) * 0.3;
    const cy = Math.min(from[1], to[1]) - 40;
    const u = 1 - t;
    return [u * u * from[0] + 2 * u * t * cx + t * t * to[0], u * u * from[1] + 2 * u * t * cy + t * t * to[1]];
  };

  const showMemberLabels = members.length <= 16;
  const wrapped = target === 1;

  return (
    <>
      <div className="p-2 md:p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full rounded-lg" style={{ background: INK.background }} role="img" aria-label={`The integers from −20 to 40 wrapped onto a clock with ${n} hours; the class of ${signed(a)} is highlighted`}>
          {/* the clock */}
          <circle cx={CX} cy={CY} r={RIM} fill="none" stroke={INK.grid} strokeWidth={2} opacity={wrap} />
          {Array.from({ length: n }, (_, r) => {
            const [x, y] = hourPos(r, n, RIM + 22);
            const on = r === ra;
            const colour = classColour(r, n);
            return (
              <g
                key={r}
                role="button"
                tabIndex={0}
                aria-label={`Hour ${r}: highlight the class of ${r}`}
                aria-pressed={on}
                onClick={() => setA(r)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setA(r);
                  }
                }}
                className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
                opacity={0.35 + 0.65 * wrap}
              >
                <circle cx={x} cy={y} r={n > 16 ? 11 : 14} fill={on ? colour : INK.background} stroke={colour} strokeWidth={on ? 3 : 2} />
                <text x={x} y={y + 4.5} textAnchor="middle" fontSize={n > 16 ? 11 : 13} fontWeight={700} fill={on ? INK.background : colour} fontFamily="ui-monospace, monospace">
                  {r}
                </text>
              </g>
            );
          })}

          {/* the number line */}
          <line x1={LINE_X0 - 8} x2={W - LINE_X0 + 8} y1={LINE_Y} y2={LINE_Y} stroke={INK.axis} strokeWidth={1.5} opacity={1 - 0.6 * wrap} />
          {numbers.map(({ k }) =>
            k % 5 === 0 ? (
              <text key={k} x={lineX(k)} y={LINE_Y + 24} textAnchor="middle" fontSize={11} fill={INK.muted} fontFamily="ui-monospace, monospace">
                {signed(k)}
              </text>
            ) : null,
          )}
          {numbers.map(({ k }) => (
            <line key={k} x1={lineX(k)} x2={lineX(k)} y1={LINE_Y - 4} y2={LINE_Y + 4} stroke={INK.grid} />
          ))}
          {showMemberLabels &&
            members.map((k) => (
              <text key={k} x={lineX(k)} y={LINE_Y - 12} textAnchor="middle" fontSize={10} fontWeight={700} fill={classColour(ra, n)} fontFamily="ui-monospace, monospace">
                {signed(k)}
              </text>
            ))}

          {/* the numbers themselves, travelling from the line to the clock */}
          {numbers.map(({ k, r, from, to, i }) => {
            const [x, y] = place(from, to, i);
            const on = r === ra;
            return <circle key={k} cx={x} cy={y} r={k === a ? 6 : 4} fill={classColour(r, n)} opacity={on ? 1 : 0.22} stroke={k === a ? INK.text : 'none'} strokeWidth={2} />;
          })}

          {/* tap targets along the line (the slider below is the keyboard route) */}
          {numbers.map(({ k }) => (
            <rect key={k} x={lineX(k) - STEP / 2} y={LINE_Y - 22} width={STEP} height={44} fill="transparent" className="cursor-pointer" onClick={() => setA(k)} aria-hidden />
          ))}

          <text x={CX} y={CY + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={classColour(ra, n)} opacity={wrap} fontFamily="ui-monospace, monospace">
            [{ra}]
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="classes, one per hour" />
          <DemoStat value={members.length} label={`numbers from −20 to 40 in [${ra}]`} />
          <DemoStat value={`${signed(a)} ≡ ${ra}`} label={`(mod ${n}): the remainder of ${signed(a)}`} />
        </div>
        <LabeledSlider label="The number a" value={a} min={LO} max={HI} displayValue={signed(a)} onValueChange={setA} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTarget(wrapped ? 0 : 1)}>
            {wrapped ? 'Unwrap the line' : 'Wrap it onto the clock'}
          </ActionButton>
        </div>
        <DemoCallout>
          {`[${signed(a)}] = ${formatClass(a, n, LO, HI)}: every integer that differs from ${signed(a)} by a multiple of ${n}. All of them land on hour ${ra}, so the clock has exactly ${n} points, and each point is a whole infinite class.`}
        </DemoCallout>
        <DemoNote>
          Each colour is one class. Tap a number on the line or an hour on the clock, or use the slider, to light up its class. Numbers of the same class stack inwards
          from the rim in increasing order.
        </DemoNote>
      </DemoControls>
    </>
  );
}

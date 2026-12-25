'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { WHEELS, combine, julianPosition, wheelsOf, yearFromWheels } from '@/lib/number-theory/remainders';
import { Board, Reading, Readings, Stage, clamp, count, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const NAMES = ['sun cycle', 'moon cycle', 'tax cycle'];
const COLOURS = [INK.prime, INK.other, INK.third];
const YEARS = [{ value: 2026, label: 'This year' }, { value: 1969, label: 'Apollo 11' }, { value: 1582, label: 'Gregorian reform' }, { value: 1, label: 'AD 1' }, { value: -4712, label: '4713 BC' }];
const show = (y: number) => (y > 0 ? (y < 1000 ? `AD ${y}` : String(y)) : `${1 - y} BC`);

/** Joseph Scaliger's three wheels: turn them and read off the year. */
export function WheelsOfTime() {
  const [w, setW] = useState<[number, number, number]>(() => wheelsOf(2026));
  const [held, setHeld] = useState(0);
  const year = yearFromWheels(w);
  const spin = (i: number, by: number) => setW((v) => v.map((x, k) => (k === i ? ((((x - 1 + by) % WHEELS[k]) + WHEELS[k]) % WHEELS[k]) + 1 : x)) as [number, number, number]);
  const go = (y: number) => setW(wheelsOf(clamp(y, -4712, 3267)));
  // What the wheels say one after another.
  const first = combine([{ r: BigInt(w[0]), m: BigInt(28) }]);
  const two = combine([{ r: BigInt(w[0]), m: BigInt(28) }, { r: BigInt(w[1]), m: BigInt(19) }]);
  const after = 'clash' in two || 'clash' in first ? null : two;
  const spot = React.useRef<{ wheel: number; from: number } | null>(null);
  const layout = (width: number, h: number) => {
    const r = Math.min(width / 6.5, h / 2 - 26);
    return [0, 1, 2].map((i) => ({ x: width / 2 + (i - 1) * (width / 3), y: h / 2 + 8, r }));
  };
  return (
    <DemoFrame>
      <Board>
        <Stage
          height="clamp(160px, 34vw, 280px)"
          label={`Three wheels of 28, 19 and 15 places standing at ${w.join(', ')}: the year ${show(year)}. Up and down choose a wheel, left and right turn it.`}
          cursor="grab"
          deps={[w, held]}
          onDrag={(p, start) => {
            const at = layout(p.w, p.h);
            if (start) { const i = clamp(Math.floor((p.x / p.w) * 3), 0, 2); setHeld(i); spot.current = { wheel: i, from: Math.atan2(p.y - at[i].y, p.x - at[i].x) }; return; }
            const s = spot.current;
            if (!s) return;
            const now = Math.atan2(p.y - at[s.wheel].y, p.x - at[s.wheel].x);
            const step = (2 * Math.PI) / WHEELS[s.wheel];
            const by = Math.round((((now - s.from + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / step);
            if (by) { spin(s.wheel, -by); s.from += by * step; }
          }}
          onNudge={(r, u) => { if (u) setHeld((i) => clamp(i - u, 0, 2)); if (r) spin(held, r); }}
          draw={(ctx, width, h) => {
            layout(width, h).forEach(({ x, y, r }, i) => {
              const n = WHEELS[i];
              for (let k = 0; k < n; k++) {
                const at = -Math.PI / 2 + ((k + 1 - w[i]) / n) * 2 * Math.PI;
                const half = Math.PI / n;
                ctx.beginPath();
                ctx.arc(x, y, r, at - half * 0.94, at + half * 0.94);
                ctx.arc(x, y, r * 0.66, at + half * 0.9, at - half * 0.9, true);
                ctx.closePath();
                ctx.fillStyle = k + 1 === w[i] ? COLOURS[i] : alpha(COLOURS[i], 0.16 + (k % 2) * 0.08);
                ctx.fill();
                if (r > 74 || k + 1 === w[i] || (k === 0 && Math.abs(k + 1 - w[i]) > 2)) text(ctx, String(k + 1), x + r * 0.83 * Math.cos(at), y + r * 0.83 * Math.sin(at), { size: clamp(r * 0.13, 10, 13), colour: k + 1 === w[i] ? INK.background : INK.dim, mono: true });
              }
              text(ctx, String(w[i]), x, y, { size: clamp(r * 0.42, 18, 40), colour: COLOURS[i], mono: true });
              text(ctx, `of ${n}`, x, y + clamp(r * 0.33, 16, 30), { size: 11, colour: INK.dim });
              ctx.beginPath();
              ctx.moveTo(x, y - r - 2);
              ctx.lineTo(x - 7, y - r - 13);
              ctx.lineTo(x + 7, y - r - 13);
              ctx.closePath();
              ctx.fillStyle = i === held ? INK.white : INK.axis;
              ctx.fill();
            });
          }}
        />
        <div className="grid grid-cols-3 text-center text-xs" style={{ color: INK.dim }}>{NAMES.map((n, i) => <span key={n} style={{ color: COLOURS[i] }}>{n}</span>)}</div>
        <Readings>
          <Reading name="The year" colour={INK.good}>{show(year)}</Reading>
          <Reading name="Place in the period">{count(julianPosition(year))} of 7,980</Reading>
          <Reading name="Years with that sun number">{Math.round(7980 / 28)}</Reading>
          <Reading name="With the moon number too">{Math.round(7980 / 28 / 19)}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Years to try" value={year} options={YEARS} onValueChange={go} />
        <LabeledSlider label="Or set the year" value={year} displayValue={show(year)} min={-4712} max={3267} onValueChange={go} />
        <div className="flex flex-wrap gap-2">
          {NAMES.map((n, i) => <ActionButton key={n} onClick={() => { setHeld(i); spin(i, 1); }}>{n} +1</ActionButton>)}
          <ActionButton primary onClick={() => go(year >= 3267 ? -4712 : year + 1)}>One year on</ActionButton>
        </div>
        <DemoCallout>
          {`Sun number ${w[0]} alone leaves one year in 28. ${after ? `Add moon number ${w[1]} and it is one in ${count(Number(after.modulus))}. ` : ''}Add tax number ${w[2]} and a single year in 7,980 is left: ${show(year)}.`}
        </DemoCallout>
        <DemoNote>A year on moves all three wheels at once. They stood at 1, 1, 1 in 4713 BC and will again in 3268, because 28, 19 and 15 share no factors. Joseph Scaliger proposed this Julian Period in 1583 so that dates from every calendar could be compared. Astronomers still count days from its start.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

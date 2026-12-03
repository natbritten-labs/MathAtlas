'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { freshSeed } from '@/lib/crypto/random';
import { fallingFactorial, formatBig, functionCount } from '@/lib/set-theory/counting';
import { BIRTHS_BY_DAY, MONTH_LENGTHS } from '@/lib/set-theory/data/births';
import {
  dayName,
  distinctEqual,
  EQUAL_DAYS,
  extremeDays,
  relativeFrequency,
  sharedCurves,
  sharedProbability,
  simulateRoom,
  threshold,
} from '@/lib/set-theory/birthdays';
import { drawAxes, drawCurve, INK, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * The birthday problem as a fraction of functions: injections from n people into 365 days over all
 * functions. A curve of P(some shared birthday) for equal days and for real US birthdays, and a room
 * of n people placed one by one on a 366-day calendar ring (real frequencies) until two share a day.
 */

const MAX_N = 80;
const CURVES = sharedCurves(MAX_N);
const T_EQUAL = threshold('equal');
const T_REAL = threshold('real');
const FREQ = relativeFrequency();
const EXTREMES = extremeDays(1);
const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const START_SEED = 20261201;

export function BirthdayPanel() {
  const [n, setN] = useState(23);
  const [seed, setSeed] = useState(START_SEED);
  const [placed, setPlaced] = useState(23);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);

  const room = useMemo(() => simulateRoom(n, seed, 'real'), [n, seed]);
  const shown = Math.min(placed, n);
  const firstShown = room.firstShared && room.firstShared.later < shown ? room.firstShared : null;

  useAnimationLoop((dt) => {
    // About eight people a second, faster for big rooms, so a room takes a few seconds.
    const rate = Math.max(8, n / 4);
    const next = clock + dt * rate;
    if (next >= 1) {
      const add = Math.floor(next);
      setClock(next - add);
      const q = Math.min(n, placed + add);
      setPlaced(q);
      if (q >= n) setRunning(false);
    } else setClock(next);
  }, running);

  const newRoom = () => {
    setSeed(freshSeed());
    setPlaced(0);
    setClock(0);
    setRunning(true);
  };

  const pEqual = sharedProbability(n, 'equal');
  const pReal = sharedProbability(n, 'real');

  const plotRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, MAX_N], [0, 1], { left: 44, right: 14, top: 14, bottom: 34 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60, 70, 80], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'people in the room, n',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      // The 50 % line and the threshold.
      ctx.save();
      ctx.strokeStyle = INK.dim;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(0), plot.y(0.5));
      ctx.lineTo(plot.x(MAX_N), plot.y(0.5));
      ctx.stroke();
      ctx.strokeStyle = INK.good;
      ctx.beginPath();
      ctx.moveTo(plot.x(T_EQUAL), plot.y(0));
      ctx.lineTo(plot.x(T_EQUAL), plot.y(1));
      ctx.stroke();
      ctx.restore();
      label(ctx, `n = ${T_EQUAL}`, plot.x(T_EQUAL) + 4, plot.y(0.08), INK.good);
      drawCurve(ctx, plot, CURVES.equal.map((p, k) => [k, p] as [number, number]), INK.b, 2, [6, 4]);
      drawCurve(ctx, plot, CURVES.real.map((p, k) => [k, p] as [number, number]), INK.bad, 2);
      // The current n.
      ctx.save();
      ctx.strokeStyle = INK.handle;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(n), plot.y(0));
      ctx.lineTo(plot.x(n), plot.y(1));
      ctx.stroke();
      ctx.restore();
      for (const [p, c] of [
        [pEqual, INK.b],
        [pReal, INK.bad],
      ] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(plot.x(n), plot.y(p), 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      label(ctx, `${pct(pReal)}`, plot.x(n) + (n > 60 ? -8 : 8), plot.y(pReal) + 14, INK.text, n > 60 ? 'right' : 'left');
    },
    [n, pEqual, pReal],
  );

  const ringRef = useCanvas(
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      const r0 = Math.min(w, h) / 2 - 40;
      if (r0 < 30) return;
      const days = BIRTHS_BY_DAY.length;
      const angle = (d: number) => -Math.PI / 2 + ((d + 0.5) / days) * 2 * Math.PI;
      // Calendar ring: each day's bar is its births relative to an average day.
      for (let d = 0; d < days; d++) {
        const a = angle(d);
        const len = 6 + (FREQ[d] - 0.2) * 14;
        ctx.strokeStyle = d === EXTREMES.most[0].day ? INK.b : 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * (r0 - len), cy + Math.sin(a) * (r0 - len));
        ctx.stroke();
      }
      // Month boundaries and initials.
      let start = 0;
      MONTH_LENGTHS.forEach((len, k) => {
        const a0 = -Math.PI / 2 + (start / days) * 2 * Math.PI;
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a0) * (r0 - 26), cy + Math.sin(a0) * (r0 - 26));
        ctx.lineTo(cx + Math.cos(a0) * (r0 + 4), cy + Math.sin(a0) * (r0 + 4));
        ctx.stroke();
        const am = angle(start + len / 2);
        label(ctx, MONTH_INITIALS[k], cx + Math.cos(am) * (r0 - 36), cy + Math.sin(am) * (r0 - 36), INK.dim, 'center');
        start += len;
      });
      // People, stacked outward on their days.
      const stack = new Map<number, number>();
      for (let i = 0; i < shown; i++) {
        const d = room.days[i];
        const level = stack.get(d) ?? 0;
        stack.set(d, level + 1);
        const a = angle(d);
        const rr = r0 + 8 + level * 8;
        const hit = firstShown && (i === firstShown.earlier || i === firstShown.later);
        ctx.fillStyle = hit ? INK.bad : INK.a;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, hit ? 4.5 : 3.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (firstShown) {
        const a = angle(firstShown.day);
        ctx.strokeStyle = INK.bad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * (r0 - 4), cy + Math.sin(a) * (r0 - 4));
        ctx.stroke();
      }
      label(ctx, `${shown} of ${n} placed`, cx, cy - 10, INK.text, 'center');
      label(
        ctx,
        firstShown ? dayName(firstShown.day) : shown === n ? 'no shared birthday' : '…',
        cx,
        cy + 10,
        firstShown ? INK.bad : INK.muted,
        'center',
      );
    },
    [room, shown, n, firstShown],
  );

  const sci = injectionsOverFunctions(n);

  return (
    <>
      <div className="grid gap-3 p-3 md:grid-cols-2 md:p-4">
        <canvas ref={plotRef} className="h-[280px] w-full rounded-lg" aria-label={`Chance of a shared birthday against the number of people; at n = ${n}: ${pct(pEqual)} with equal birthdays, ${pct(pReal)} with real ones`} role="img" />
        <canvas
          ref={ringRef}
          className="h-[280px] w-full rounded-lg"
          role="img"
          aria-label={
            firstShown
              ? `A room of ${n}: person ${firstShown.earlier + 1} and person ${firstShown.later + 1} share ${dayName(firstShown.day)}`
              : `A room of ${n} people on a calendar ring`
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3 px-3 pb-3 sm:grid-cols-4 md:px-4">
        <DemoStat value={pct(pEqual)} label={`shared birthday, ${EQUAL_DAYS} equal days`} tone="amber" />
        <DemoStat value={pct(pReal)} label="shared birthday, real US birthdays" tone="rose" />
        <DemoStat value={`${T_EQUAL} / ${T_REAL}`} label="smallest n past 50 %: equal / real" tone="emerald" />
        <DemoStat
          value={firstShown ? `${firstShown.earlier + 1} & ${firstShown.later + 1}` : '—'}
          label={firstShown ? `people sharing ${dayName(firstShown.day)}` : shown < n ? 'still placing people' : 'nobody shares this time'}
          tone="rose"
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="People in the room (n)"
          value={n}
          min={1}
          max={MAX_N}
          onValueChange={(x) => {
            setN(x);
            setPlaced(x);
            setRunning(false);
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && placed >= n) setPlaced(0);
            setRunning(!running);
          }}
          onStep={() => setPlaced((p) => Math.min(n, (p >= n ? 0 : p) + 1))}
          onReset={() => {
            setRunning(false);
            setPlaced(0);
            setClock(0);
          }}
        >
          <ActionButton onClick={newRoom} primary>
            Simulate a new room
          </ActionButton>
        </SimButtons>
        <DemoCallout>
          {`P(all different) = injections ÷ all functions = ${productText(n)} / 365^${n} ${sci} = ${distinctEqual(n).toFixed(4)} with equal days.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.b} dashed>
            equal birthdays
          </Key>
          <Key colour={INK.bad}>real birthdays (US 2000–2014)</Key>
          <Key colour={INK.a}>a person</Key>
          <Key colour={INK.bad}>first shared birthday</Key>
        </Legend>
        <DemoNote>
          The ring is the calendar, January at the top and clockwise; each day’s amber bar is its share of the 62 187 024 US births of 2000–2014 (Social Security
          Administration counts, via FiveThirtyEight), so February 29 is a short bar and {dayName(EXTREMES.most[0].day)}, the most common birthday, is the bright one.
          Rooms draw birthdays from these real frequencies.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function pct(p: number): string {
  const x = Math.min(1, Math.max(0, p));
  if (x === 0) return '0 %';
  if (x === 1) return '100 %';
  if (x < 0.0001) return '< 0.01 %';
  if (x > 0.9999) return '> 99.99 %';
  return `${(x * 100).toFixed(2)} %`;
}

/** 365·364·…·(366 − n), written out for small n. */
function productText(n: number): string {
  if (n <= 3) return Array.from({ length: n }, (_, i) => String(EQUAL_DAYS - i)).join('·');
  return `365·364·…·${EQUAL_DAYS - n + 1}`;
}

/** The two counts in the fraction: exact for tiny rooms, otherwise "≈ 1.5 × 10^58 / 3.0 × 10^58" from logarithms. */
function injectionsOverFunctions(n: number): string {
  if (n > EQUAL_DAYS) return '';
  if (n <= 3) return `= ${formatBig(fallingFactorial(EQUAL_DAYS, n))} / ${formatBig(functionCount(n, EQUAL_DAYS))}`;
  let logInj = 0;
  for (let i = 0; i < n; i++) logInj += Math.log10(EQUAL_DAYS - i);
  const logAll = n * Math.log10(EQUAL_DAYS);
  const s = (l: number) => {
    let e = Math.floor(l);
    let mant = Math.pow(10, l - e).toFixed(1);
    if (mant === '10.0') {
      mant = '1.0';
      e += 1;
    }
    return `${mant} × 10^${e}`;
  };
  return `≈ ${s(logInj)} / ${s(logAll)}`;
}

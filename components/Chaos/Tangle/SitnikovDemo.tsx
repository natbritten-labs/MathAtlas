'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { comeBack, sunDistance, type Place } from '@/lib/chaos/tangle';
import { BOLD, Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, sci, SMALL, Stage, TextField, useRunning, useSimLoop, useTask } from '../shared/kit';

const YEAR = 2 * Math.PI;
const E = 0.5;
const T0 = 0.7;
const LIMIT = 7;
const PACE = 1.1;
/** Turns typed text into a list of digits 1–9, or says what is wrong. */
function digitsOf(text: string): number[] | { problem: string } {
  const t = text.replace(/[\s,.]/g, '');
  if (!t) return { problem: 'Type some digits from 1 to 9.' };
  if (/[^0-9]/.test(t)) return { problem: 'Only digits from 1 to 9, please.' };
  if (t.includes('0')) return { problem: 'No zeros: with these suns, every trip that comes after a long one takes at least a year.' };
  if (t.length > LIMIT) return { problem: `Keep it to ${LIMIT} digits: more would need a finer speed than the computer can hold.` };
  return [...t].map(Number);
}
const squash = (z: number) => Math.asinh(z);
/** A speck on the axis of two circling suns, away for as many years as you like, in any order you like. */
export function SitnikovDemo() {
  const [text, setText] = useState('314159');
  const [nudge, setNudge] = useState(0);
  const [running, setRunning] = useRunning();
  const [t, setT] = useState(T0 + 0.9);
  const box = useRef<HTMLDivElement>(null);
  const parsed = digitsOf(text);
  const good = Array.isArray(parsed);
  const last = useRef<number[]>([3, 1, 4, 1, 5, 9]);
  if (good) last.current = parsed;
  const wanted = last.current;
  const { result, busy, fresh } = useTask('script', { wanted, e: E }, wanted.join(''));
  const v = result ? result.v + (nudge ? 10 ** -nudge : 0) : null;
  const flight = useMemo(() => {
    if (v === null) return null;
    const path: Place[] = [];
    const legs: { from: number; to: number; years: number }[] = [];
    let at = { t: T0, v };
    for (let i = 0; i < wanted.length; i++) {
      const back = comeBack(at.t, at.v, E, 14 * YEAR, path);
      if (!back) {
        legs.push({ from: at.t, to: path[path.length - 1][0], years: -1 });
        break;
      }
      legs.push({ from: at.t, to: back.t, years: Math.floor((back.t - at.t) / YEAR) });
      at = back;
    }
    // Each trip leaves on the other side of the plane.
    let k = 0;
    return { legs, path: path.map(([s, z]): Place => {
      while (k + 1 < legs.length && s >= legs[k].to - 1e-9 && z === 0) k++;
      return [s, legs.length && s > legs[k].to ? 0 : k % 2 ? -z : z];
    }) };
  }, [v, wanted]);
  const end = flight ? flight.path[flight.path.length - 1][0] : T0;
  useSimLoop((dt) => {
    if (flight) setT((s) => (s + dt * PACE * YEAR > end + 2 ? T0 : s + dt * PACE * YEAR));
  }, running && !!flight, box);
  const now = clamp(t, T0, end);
  const z = (() => {
    if (!flight) return 0;
    const p = flight.path;
    let [a, b] = [0, p.length - 1];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (p[m][0] <= now) a = m;
      else b = m;
    }
    return p[b][0] === p[a][0] ? p[a][1] : p[a][1] + ((p[b][1] - p[a][1]) * (now - p[a][0])) / (p[b][0] - p[a][0]);
  })();
  const leg = flight ? Math.max(0, flight.legs.findIndex((l) => now <= l.to)) : 0;
  const got = flight?.legs.map((l) => l.years) ?? [];
  const same = got.length === wanted.length && got.every((y, i) => y === wanted[i]);
  const top = Math.max(2, ...(flight?.path.map((p) => Math.abs(p[1])) ?? []));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Two suns, and a speck on the axis between them">
            <Stage
              label="Two suns circling each other and a speck moving up and down on the axis"
              height={(w) => clamp(w * 0.9, 280, 380)}
              draw={(ctx, w, h) => {
                const s = Math.min(w * 0.42, 150);
                const cy = h / 2;
                const Z = (q: number) => cy - (squash(q) / squash(top)) * (h / 2 - 18);
                line(ctx, w / 2, 8, w / 2, h - 8, INK.axis, 1, [3, 4]);
                ctx.strokeStyle = INK.grid;
                ctx.lineWidth = 1.4;
                const spot = (tt: number, side: number): [number, number, number] => {
                  const r = sunDistance(tt, E);
                  const a = flightAngle(tt);
                  return [w / 2 + side * r * Math.cos(a) * s, cy + side * r * Math.sin(a) * s * 0.34, side * Math.sin(a)];
                };
                for (const side of [1, -1]) {
                  ctx.beginPath();
                  for (let i = 0; i <= 80; i++) ctx.lineTo(...(spot((i / 80) * YEAR, side).slice(0, 2) as [number, number]));
                  ctx.strokeStyle = 'rgba(251,146,60,0.35)';
                  ctx.stroke();
                }
                const suns = [1, -1].map((side) => spot(now, side)).sort((a, b) => a[2] - b[2]);
                const sun = ([x, y]: number[]) => disc(ctx, x, y, 11, INK.limit);
                sun(suns[0]);
                disc(ctx, w / 2, Z(z), 5.5, INK.one);
                sun(suns[1]);
                label(ctx, `trip ${leg + 1}`, 12, 18, INK.text, 'left', BOLD);
                if (flight) label(ctx, `year ${fmt(Math.max(0, now - flight.legs[leg].from) / YEAR, 1)} of it`, 12, 36, INK.dim, 'left', SMALL);
              }}
            />
          </Panel>
          <Panel title="Its height, year by year">
            <Stage
              label="Height of the speck over time with the length of each trip"
              height={(w) => clamp(w * 0.9, 260, 380)}
              draw={(ctx, w, h) => {
                const years = Math.max(1, (end - T0) / YEAR);
                const S = squash(top) * 1.25;
                const gap = years > 30 ? 10 : years > 14 ? 5 : 2;
                const c = chart(ctx, w, h, { x: [0, years], y: [-S, S], xTicks: Array.from({ length: Math.floor(years / gap) + 1 }, (_, i) => i * gap), yTicks: [0], yText: () => '0', xName: 'years', yName: 'height (far away is squeezed)', left: 24 });
                if (!flight) return;
                c.curve(flight.path.map(([s, q]) => [(s - T0) / YEAR, squash(q)]), INK.one, 2);
                flight.legs.forEach((l, i) => {
                  const mid = (l.from + l.to) / 2;
                  const ok = l.years === wanted[i];
                  label(ctx, l.years < 0 ? 'lost' : String(l.years), c.X((mid - T0) / YEAR), i % 2 ? c.bottom - 9 : c.top + 9, ok ? INK.calm : INK.limit, 'center', BOLD);
                });
                c.upright((now - T0) / YEAR, INK.theory, [3, 4]);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.limit} dot>suns, once round in a year</Key>
          <Key colour={INK.one}>the speck</Key>
          <Key colour={INK.calm}>a trip as long as you asked for</Key>
        </Legend>
        <TextField label={`Whole years to be away, up to ${LIMIT} digits`} value={text} onChange={(x) => { setText(x); setNudge(0); setT(T0); }} problem={good ? null : parsed.problem} mono />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setT(T0)}>From the start</ActionButton>
        </PlayButtons>
        <OptionGroup aria-label="Error in the starting speed" options={[{ value: 0, label: 'No error' }, { value: 9, label: <>10<sup>−9</sup> too fast</> }, { value: 6, label: <>10<sup>−6</sup></> }, { value: 3, label: <>10<sup>−3</sup></> }]} value={nudge} onValueChange={(n) => { setNudge(n); setT(T0); }} />
        <LabeledSlider label="Time" value={clamp((now - T0) / YEAR, 0, 80)} min={0} max={80} step={0.1} displayValue={`${fmt((now - T0) / YEAR, 1)} years`} onValueChange={(y) => setT(clamp(T0 + y * YEAR, T0, end))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={v === null ? 'searching…' : v.toFixed(12)} label="speed at the start" />
          <DemoStat value={result ? withMath(sci(result.room, 0)) : '—'} label="room for error in that speed" />
        </div>
        <Callout>
          {!result || (busy && !fresh)
            ? 'Searching for a speed that gives your list.'
            : nudge
              ? same
                ? 'With this error the speck still keeps to your list. The room for error was large enough.'
                : `You asked for ${wanted.join(', ')} and got ${got.map((y) => (y < 0 ? 'no return in 14 years' : y)).join(', ')}. The trips agree until the error has grown to the size of a sun’s orbit.`
              : same
                ? `The speck stays away for ${wanted.join(', ')} years and some months, in your order. Nothing pushes it but the two suns. Your list was hidden in the ${wanted.length > 4 ? 'later' : ''} digits of its first speed.`
                : `Only the first ${result.met} trip${result.met === 1 ? '' : 's'} could be matched with the digits that a computer number holds.`}
        </Callout>
        <DemoNote>Two equal suns on ellipses of eccentricity {E}, and a speck too light to pull on them. Kirill Sitnikov studied this case in 1960. The full theorem allows any list of large enough whole numbers, even an endless one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
/** Direction of the first sun, seen from the middle, at time t. */
function flightAngle(t: number): number {
  const m = t - YEAR * Math.floor(t / YEAR);
  let u = m + E * Math.sin(m);
  for (let i = 0; i < 6; i++) u -= (u - E * Math.sin(u) - m) / (1 - E * Math.cos(u));
  return 2 * Math.atan2(Math.sqrt(1 + E) * Math.sin(u / 2), Math.sqrt(1 - E) * Math.cos(u / 2));
}

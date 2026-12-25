'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { apartBefore, ripTime, rundown } from '@/lib/cosmology/future';
import { hubbleGyr } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop, years } from '../shared/kit';

type Kind = 'grows' | 'constant' | 'runs';
const KINDS = [{ value: 'grows', label: 'It grows' }, { value: 'constant', label: 'It is constant' }, { value: 'runs', label: 'It runs down' }] as const;
const GYR = hubbleGyr(67.36);
const MATTER = 0.315;
/** Seconds in a year. */
const YEAR = 3.15576e7;
/** Things held together, by the time they take to go round once, in years. */
const BOUND = [
  { name: 'clusters of galaxies', period: 4e9 },
  { name: 'the Milky Way', period: 2.3e8 },
  { name: 'the Solar System', period: 165 },
  { name: 'the Earth', period: 5060 / YEAR },
  { name: 'atoms', period: 1.5e-16 / YEAR },
] as const;
/** What happens on the way back, by how much smaller than today space has become. */
const SHRUNK = [
  { name: 'galaxies touch', a: 0.02 },
  { name: 'the sky is as warm as a room', a: 2.7255 / 295 },
  { name: 'fog again, brighter than day', a: 1 / 1090 },
  { name: 'the sky is hotter than the Sun', a: 2.7255 / 5772 },
] as const;
const LATER = [
  { name: 'the Sun swells up and dies', t: 7e9 },
  { name: 'only our own galaxies in sight', t: 1.2e11 },
  { name: 'the last small stars go out', t: 1e13 },
] as const;
interface Event { name: string; t: number }
interface Story { points: [number, number][]; end: number; events: Event[]; w: number; from: number; to: number }
function tell(kind: Kind, x: number): Story {
  if (kind === 'grows') {
    const w = -1 - x;
    const end = ripTime(w, MATTER);
    // Backwards from the end: t(a) = end − ∫ da/(aH).
    const f = (u: number) => GYR / Math.sqrt(MATTER * Math.exp(-3 * u) + (1 - MATTER) * Math.exp(3 * x * u));
    const points: [number, number][] = [];
    let t = 0;
    for (let u = 0; u < 7; u += 0.02) {
      points.push([t, Math.exp(u)]);
      t += 0.02 * f(u + 0.01);
    }
    t = 0;
    for (let u = 0; u > -7; u -= 0.02) {
      if (u < 0) points.unshift([t, Math.exp(u)]);
      t -= 0.02 * f(u - 0.01);
    }
    return { points, end: end * 1e9, w, from: 1e10, to: 1e-28, events: BOUND.map((b) => ({ name: b.name, t: apartBefore(b.period, w) })).filter((e) => e.t < end * 1e9) };
  }
  if (kind === 'runs') {
    const r = rundown(x, MATTER);
    const points = r.t.map((t, i) => [t * GYR, r.a[i]] as [number, number]).filter((_, i) => i % 12 === 0 || i === r.t.length - 1);
    const end = (r.end ?? NaN) * GYR * 1e9;
    const top = r.a.indexOf(Math.max(...r.a));
    const back = (a: number) => {
      let i = top;
      while (i < r.a.length - 1 && r.a[i] > a) i++;
      // Near the end the difference of two long times would be lost in rounding.
      return (GYR * 1e9) / (3 * Math.abs(r.h[i]));
    };
    return { points, end, w: r.w, from: 1e11, to: 1e-4, events: [{ name: 'growth turns into shrinking', t: end - r.t[top] * GYR * 1e9 }, ...SHRUNK.map((e) => ({ name: e.name, t: back(e.a) }))] };
  }
  const k = Math.sqrt(1 - MATTER);
  const points = Array.from({ length: 240 }, (_, i) => {
    const t = 0.002 + (i / 239) * 6;
    return [t * GYR, Math.cbrt(MATTER / (1 - MATTER)) * Math.sinh(1.5 * k * t) ** (2 / 3)] as [number, number];
  });
  const age = (2 / (3 * k)) * Math.asinh(Math.sqrt((1 - MATTER) / MATTER)) * GYR;
  return { points: points.map(([t, a]) => [t - age, a]), end: Infinity, w: -1, from: 1e9, to: 1e14, events: LATER.map((e) => ({ ...e })) };
}
/** Three futures for dark energy: it tears everything apart, it empties the sky, or it gives up and all falls back. */
export function EndingsDemo() {
  const [kind, setKind] = useState<Kind>('grows');
  const [excess, setExcess] = useState(0.2);
  const [slope, setSlope] = useState(0.8);
  const [p, setP] = useState(0.02);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const story = useMemo(() => tell(kind, kind === 'runs' ? slope : excess), [kind, excess, slope]);
  const rest = useRef(0);
  useSimLoop((dt) => {
    if (p < 1) return setP((v) => Math.min(1, v + dt / 14));
    rest.current += dt;
    if (rest.current > 2.5) {
      rest.current = 0;
      setP(0);
    }
  }, running, box);
  // The clock runs on powers of ten: towards the end if there is one, away from now if not.
  const first = Number.isFinite(story.end) ? Math.min(story.from, story.end) : story.from;
  const clock = first * (story.to / first) ** p;
  const ends = Number.isFinite(story.end);
  const done = story.events.filter((e) => (ends ? e.t >= clock : e.t <= clock)).length;
  const latest = story.events[done - 1];
  const now = ends ? story.end - clock : clock;
  const right = ends ? (story.end / 1e9) * 1.08 : 80;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Size of the universe">
            <Stage
              label="Size against time for the chosen future"
              height={(w) => clamp(w * 0.94, 320, 400)}
              draw={(ctx, w, h) => {
                const step = right > 400 ? 200 : right > 150 ? 50 : 20;
                const c = chart(ctx, w, h, { x: [-14, right], y: [0.05, 100], logY: true, xTicks: Array.from({ length: 9 }, (_, i) => i * step).filter((v) => v < right), yTicks: [0.1, 1, 10, 100], xText: (v) => (v ? `+${v}` : 'now'), xName: 'billions of years', yName: 'size, today = 1', left: 34 });
                c.curve(story.points, INK.energy, 3);
                if (ends) c.upright(story.end / 1e9, INK.data, [5, 4], 1.8);
                if (ends) label(ctx, 'the end', c.X(story.end / 1e9) - 6, c.top + 12, INK.data, 'right', SMALL);
                c.dot(0, 1, INK.here, 5);
                const x = clamp(now / 1e9, 0, right);
                c.upright(x, INK.model, [], 1.6);
              }}
            />
          </Panel>
          <Panel title={ends ? 'What happens before the end' : 'What happens from now on'}>
            <Stage
              label={`Events on a scale of powers of ten${latest ? `; the latest is: ${latest.name}` : ''}`}
              height={(w) => clamp(w * 0.94, 320, 400)}
              draw={(ctx, w, h) => {
                const [top, bottom] = [28, h - 26];
                const Y = (t: number) => top + clamp(Math.log(t / first) / Math.log(story.to / first), 0, 1) * (bottom - top);
                label(ctx, ends ? 'time left' : 'time from now', 8, 13, INK.dim, 'left', SMALL);
                line(ctx, 96, top, 96, bottom, INK.axis, 2);
                line(ctx, 96, top, 96, Y(clock), INK.model, 4);
                let low = -99;
                story.events.forEach((e, i) => {
                  const y = Y(e.t);
                  const at = Math.max(y, low + 17);
                  low = at;
                  disc(ctx, 96, y, 5, i < done ? INK.data : INK.old);
                  label(ctx, e.name, 110, at, i < done ? INK.here : INK.dim, 'left', SMALL);
                  label(ctx, e.t < 1e-9 ? `10${'⁻'}${String(Math.round(-Math.log10(e.t * YEAR))).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])} s` : years(Number(e.t.toPrecision(e.t > 1e6 ? 2 : 1)), 0).replace(' years', ' yr'), 86, at, i < done ? INK.text : INK.dim, 'right', SMALL);
                });
                disc(ctx, 96, Y(clock), 6, INK.model);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.energy}>size</Key>
          <Key colour={INK.model}>clock</Key>
          <Key colour={INK.data} dot>has happened</Key>
        </Legend>
        <OptionGroup aria-label="What dark energy does" value={kind} onValueChange={(k) => { setKind(k); setP(0); }} options={KINDS} />
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'grows' ? <LabeledSlider label="Pressure against density, w" value={excess} min={0.02} max={0.6} step={0.01} displayValue={fmt(-1 - excess, 2)} onValueChange={setExcess} />
            : kind === 'runs' ? <LabeledSlider label="Steepness of the slope it runs down" value={slope} min={0.55} max={1.2} step={0.01} displayValue={fmt(slope, 2)} onValueChange={setSlope} />
              : <p className="text-sm text-muted-foreground">Nothing to set: a constant has w = −1 for ever.</p>}
          <LabeledSlider label="Clock" value={p} min={0} max={1} step={0.002} displayValue={clock < 1e-9 ? 'the last instant' : `${years(clock, 0)}${ends ? ' left' : ''}`} onValueChange={(v) => { setRunning(false); setP(v); }} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && p >= 1) setP(0); setRunning(!running); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={ends ? `${Number((story.end / 1e9).toPrecision(2))} bn years` : 'never'} label="from now to the end" />
          <DemoStat value={fmt(story.w, 2)} label="w today; measured −1 within about 5% if constant" />
          <DemoStat value={clock < 1e-9 ? 'an instant' : years(clock, 0).replace('billion', 'bn').replace('million', 'm').replace('trillion', 'tn')} label={ends ? 'left on the clock' : 'from now, on the clock'} />
        </div>
        <Callout>
          {kind === 'grows' ? <>A Big Rip. Dark energy gets denser as space grows, and pulls apart ever smaller things. With w = {fmt(story.w, 2)} it takes {Number((story.end / 1e9).toPrecision(2))} billion years. The closer w is to −1, the later it comes.</>
            : kind === 'runs' ? <>A Big Crunch. The field runs down until it pulls instead of pushing. Galaxies come back, blue instead of red, and the sky gets hot. The steeper the slope, the further w is from −1 today, which is how steep ones are ruled out.</>
              : <>No end. Distances double every 12 billion years or so, for ever. This is the simplest guess, and most cosmologists would bet on it for want of a better one.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Times of the rip follow R. Caldwell, M. Kamionkowski and N. Weinberg (2003). The field that runs down is the simplest of many such models. Nobody knows which of the three is right.</p>
      </DemoControls>
    </DemoFrame>
  );
}

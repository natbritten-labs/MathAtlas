'use client';

import { useMemo, useRef, useState } from 'react';
import { makeTower, response, shake, swings, type Tower } from '@/lib/diff-equations/shake';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, ground, INK, Key, label, LabeledSlider, Legend, line, pieces, PlayButtons, Row, SMALL, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

const H = 1 / 240;
const STOREY = 3.5;
/** A storey gives way when it is pushed out of line by this much, in metres: 1 in 70 of its height. */
const LIMIT = 0.05;
/** Acceleration of the ground at its strongest, in m/s². */
const PUSH = 1;
const SHOW = 22;
/** Seconds of shaking before the first picture. */
const WARM = 3;
const TOP = 6;
interface Quake {
  s: Float64Array;
  t: number;
  phase: number;
  /** Storey that failed, and the seconds since. */
  gone: number;
  since: number;
  worst: number;
}
const still = (n: number): Quake => ({ s: new Float64Array(2 * n), t: 0, phase: 0, gone: -1, since: 0, worst: 0 });
const drift = (s: Float64Array, i: number) => Math.abs(s[i] - (i ? s[i - 1] : 0));
/** One short step of the shaking; a storey that is bent too far fails. */
function jolt(q: Quake, tower: Tower, hertz: number) {
  const w = 2 * Math.PI * hertz;
  const from = q.phase;
  q.s = shake(tower, q.s, (u) => PUSH * Math.sin(from + w * (u - q.t)), q.t, H);
  q.phase = (q.phase + w * H) % (2 * Math.PI);
  q.t += H;
  for (let i = 0; i < q.s.length / 2 && q.gone < 0; i++) {
    q.worst = Math.max(q.worst * (1 - 0.15 * H), drift(q.s, i));
    if (drift(q.s, i) > LIMIT) q.gone = i;
  }
}
/** The first view: the shaking has gone on for a few seconds and the swing is building up. */
const begun = (tower: Tower, hertz: number): Quake => {
  const q = still(tower.masses.length);
  while (q.t < WARM) jolt(q, tower, hertz);
  return q;
};
/** A tower built by the reader, on ground that shakes at a rhythm the reader chooses. */
export function BringItDownDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [masses, setMasses] = useState([250, 250, 250, 250, 250, 250]);
  const [soft, setSoft] = useState(1);
  const [hertz, setHertz] = useState(1.08);
  const [sweep, setSweep] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const n = masses.length;
  const tower = useMemo(() => makeTower(masses, masses.map((_, i) => (i ? 260 : 260 * soft)), 0.02), [masses, soft]);
  const modes = useMemo(() => swings(tower).map((m) => m.w / (2 * Math.PI)), [tower]);
  const quake = useRef<Quake | null>(null);
  quake.current ??= begun(tower, hertz);
  if (quake.current.s.length !== 2 * n) quake.current = still(n);
  const q = quake.current;
  const curve = useMemo((): Points => Array.from({ length: 420 }, (_, i) => {
    const f = 0.15 + ((TOP - 0.15) * i) / 419;
    const w = 2 * Math.PI * f;
    const x = response(tower, w);
    const drift = Math.max(...x.map((v, k) => Math.hypot(v[0] - (k ? x[k - 1][0] : 0), v[1] - (k ? x[k - 1][1] : 0))));
    return [f, (100 * drift * PUSH) / (w * w)];
  }), [tower]);
  useSimLoop((dt) => {
    pieces(rest, dt, H, () => {
      if (q.gone >= 0) {
        q.since += H;
        return;
      }
      jolt(q, tower, hertz);
      if (q.gone >= 0) setSweep(false);
    }, 24);
    if (sweep && q.gone < 0) setHertz((f) => (f + dt * 0.07 > TOP ? 0.3 : f + dt * 0.07));
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const rebuild = (m = masses) => {
    quake.current = still(m.length);
    setMasses(m);
    tick((v) => v + 1);
  };
  const at = curve[clamp(Math.round(((hertz - 0.15) / (TOP - 0.15)) * 419), 0, 419)][1];
  const near = modes.findIndex((f) => Math.abs(f - hertz) < 0.08 * f);
  const names = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A tower of ${n} floors on shaking ground. Tap a floor to make it heavier or lighter.`}
          height={(w) => clamp(w * 0.6, 340, 420)}
          pointer={{
            start: (_x, y, _w, h) => {
              const F = Math.min(46, (h - 84) / n);
              const i = Math.floor((h - 40 - y) / F);
              if (i < 0 || i >= n) return null;
              rebuild(masses.map((m, k) => (k === i ? (m >= 500 ? 125 : m * 2) : m)));
              return {};
            },
            move: () => {},
          }}
          draw={(ctx, w, h) => {
            const F = Math.min(46, (h - 84) / n);
            const low = h - 40;
            const wide = clamp(w * 0.2, 70, 130);
            const u = (F / STOREY) * SHOW;
            const g = (PUSH / (2 * Math.PI * hertz) ** 2) * -Math.sin(q.phase) * u;
            const cx = w / 2 + g;
            ground(ctx, 0, w, low + 1);
            ctx.fillStyle = '#334155';
            ctx.fillRect(cx - wide * 0.7, low - 3, wide * 1.4, 7);
            const sunk = q.gone >= 0 ? Math.min(F * 0.86, 0.5 * 700 * q.since ** 2) : 0;
            const X = (i: number) => cx + (i < 0 ? 0 : q.s[i] * u) + (q.gone >= 0 && i >= q.gone ? Math.sign(q.s[q.gone] || 1) * Math.min(16, 60 * q.since) : 0);
            const Y = (i: number) => low - (i + 1) * F + (q.gone >= 0 && i >= q.gone ? sunk : 0);
            for (let i = 0; i < n; i++) {
              const d = drift(q.s, i) / LIMIT;
              const colour = q.gone === i ? INK.warn : d > 0.66 ? INK.warn : d > 0.33 ? INK.start : INK.good;
              const [y0, y1] = [i ? Y(i - 1) : low, Y(i)];
              for (const s of [-1, 0, 1]) line(ctx, X(i - 1) + s * wide * 0.44, y0, X(i) + s * wide * 0.44, y1 + 5, colour, i === 0 && soft < 0.6 ? 2 : 4);
              const thick = 5 + (masses[i] / 500) * 9;
              ctx.fillStyle = masses[i] > 250 ? INK.start : INK.path;
              ctx.fillRect(X(i) - wide / 2, y1 - thick / 2, wide, thick);
              label(ctx, `${masses[i]} t`, X(i) + wide / 2 + 7, y1, INK.dim, 'left', SMALL);
            }
            label(ctx, q.gone >= 0 ? `storey ${q.gone + 1} has failed after ${fmt(q.t, 1)} s` : `${fmt(hertz, 2)} shakes a second`, w / 2, 20, q.gone >= 0 ? INK.warn : INK.exact, 'center', BOLD);
            label(ctx, `movements shown ${SHOW} times as large`, w - 10, h - 12, INK.dim, 'right', SMALL);
          }}
        />
      </div>
      <Stage
        label="How far the weakest storey is bent at each rhythm, once the shaking has gone on for long"
        height={() => 190}
        pointer={{
          start: (x, _y, w) => {
            setSweep(false);
            setHertz(clamp(0.3 + ((x - 40) / (w - 54)) * (TOP - 0.3), 0.3, TOP));
            return {};
          },
          move: (x, _y, _s, w) => setHertz(clamp(0.3 + ((x - 40) / (w - 54)) * (TOP - 0.3), 0.3, TOP)),
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0.3, TOP], y: [0.02, 60], logY: true, xTicks: [1, 2, 3, 4, 5, 6], yTicks: [0.1, 1, 10], yText: (v) => `${v}`, xName: 'shakes per second', yName: 'worst bend of a storey in cm, if nothing broke' });
          c.level(100 * LIMIT, INK.warn, [6, 5], 1.6);
          modes.forEach((f) => c.upright(f, 'rgba(192, 132, 252, 0.7)', [3, 4]));
          c.curve(curve, INK.path, 2.4);
          c.upright(hertz, INK.start, [], 2);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>column barely bent</Key>
          <Key colour={INK.warn}>close to breaking</Key>
          <Key colour={INK.other} dashed>rhythms of the tower itself</Key>
          <Key colour={INK.start}>your rhythm</Key>
        </Legend>
        <LabeledSlider label="Shakes of the ground per second" value={hertz} min={0.3} max={TOP} step={0.01} displayValue={fmt(hertz, 2)} onValueChange={(v) => { setSweep(false); setHertz(v); }} />
        <LabeledSlider label="Stiffness of the ground floor, against the others" value={soft} min={0.2} max={1.5} step={0.05} displayValue={`× ${fmt(soft, 2)}`} onValueChange={(v) => { setSoft(v); quake.current = still(n); }} />
        <LabeledSlider label="Floors" value={n} min={2} max={8} step={1} onValueChange={(v) => rebuild(Array.from({ length: v }, (_, i) => masses[i] ?? 250))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary={q.gone >= 0} onClick={() => rebuild()}>Build it again</ActionButton>
          <ActionButton onClick={() => { rebuild(); setHertz(0.3); setSweep(true); setRunning(true); }}>Slowly through all rhythms</ActionButton>
        </PlayButtons>
        <Row>{modes.slice(0, 3).map((f, i) => f <= TOP && <ActionButton key={i} onClick={() => { setSweep(false); rebuild(); setHertz(Math.round(f * 100) / 100); }}>{`Its ${names[i]} rhythm, ${fmt(f, 2)}`}</ActionButton>)}</Row>
        <Stats>
          <DemoStat value={`${fmt(100 * q.worst, 1)} cm`} label={`worst bend lately (breaks at ${100 * LIMIT} cm)`} alarming={q.worst > 0.66 * LIMIT} />
          <DemoStat value={`${fmt((200 * PUSH) / (2 * Math.PI * hertz) ** 2, 1)} cm`} label="the ground moves to and fro by" />
        </Stats>
        <Callout>
          {q.gone >= 0
            ? `The push was the same all along, about a tenth of the force of gravity. ${near >= 0 ? `But at ${fmt(hertz, 2)} shakes a second it always came at the right moment, and the swing grew until storey ${q.gone + 1} gave way.` : `At this rhythm it was enough for storey ${q.gone + 1}.`}`
            : at > 100 * LIMIT
              ? `At this rhythm the bend would build up to ${fmt(at, 0)} centimetres if nothing broke, and ${100 * LIMIT} is the limit. Every push adds a little to the swing already there. Give it time.`
              : near >= 0
                ? `You are close to the tower’s ${names[near]} rhythm, but its damping keeps the bend at about ${fmt(at, 1)} centimetres.`
                : `At this rhythm the tower and the ground never quite keep time. In the long run the bend stays near ${at < 0.1 ? 'zero' : `${fmt(at, 1)} centimetres`}, however long you go on. Find one of the violet lines.`}
        </Callout>
        <DemoNote>Tap a floor to change its mass. Storeys are springs of 260 MN/m with little damping: the slowest swing has 2 per cent of the damping that would stop it swinging. Real buildings bend before they break, and codes for earthquakes ask for that. Not for judging real structures.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

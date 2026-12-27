'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { escapeSpeed, JUPITER, jupiterAt, orbitEnergy, speedOf, voyage } from '@/lib/diff-equations/orbits';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, Row, SMALL, Stage, Stats, trace, useRunning, useSimLoop, type Points } from '../shared/kit';

const YEARS = 7;
const DEG = Math.PI / 180;
const FIRST = { speed: 39.5, tilt: 0, day: 102 };
/** A flight past Jupiter: fall behind it and steal speed, fall in front of it and lose some. */
export function OrbitMechanicsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = useState(FIRST.speed);
  const [tilt, setTilt] = useState(FIRST.tilt);
  const [day, setDay] = useState(FIRST.day);
  const [t, setT] = useState(2.4);
  const [running, setRunning] = useRunning();
  const [found, setFound] = useState(0);
  const phase = day * DEG;
  const v = useMemo(() => voyage(speed, tilt * DEG, phase, YEARS), [speed, tilt, phase]);
  const alone = useMemo(() => voyage(speed, tilt * DEG, phase, YEARS, 0), [speed, tilt, phase]);
  const end = v.crashed ? v.when : YEARS;
  useSimLoop((dt) => setT((s) => (s >= end ? s : Math.min(end, s + dt * (Math.abs(s - v.when) < 0.12 ? 0.08 : 0.55)))), running && t < end, box);
  const now = Math.min(t, end);
  const at = (run: typeof v.run, s: number): number[] => {
    let i = run.t.findIndex((q) => q >= s);
    if (i < 0) i = run.t.length - 1;
    if (!i) return Array.from(run.y[0]);
    const q = (s - run.t[i - 1]) / (run.t[i] - run.t[i - 1]);
    return Array.from(run.y[i], (b, k) => run.y[i - 1][k] + q * (b - run.y[i - 1][k]));
  };
  const craft = at(v.run, now);
  const J = jupiterAt(now, phase);
  const energy = orbitEnergy(v.run.y.at(-1)!);
  const free = !v.crashed && energy > 0;
  const close = v.near < 700;
  const relative = (run: typeof v.run): [number, number][] => run.t.map((s, i) => {
    const [x, y] = jupiterAt(s, phase);
    return [(run.y[i][0] - x) / JUPITER.size, (run.y[i][1] - y) / JUPITER.size];
  });
  const gain = speedOf(at(v.run, Math.min(end, v.when + 0.25))) - speedOf(at(alone.run, Math.min(end, v.when + 0.25)));
  // Tries many days in turn and keeps the one with the fastest safe flyby. The work is cut into short pieces, so that the page stays alive.
  const [looking, setLooking] = useState<number | null>(null);
  const job = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(job.current), []);
  const stop = () => {
    clearTimeout(job.current);
    setLooking(null);
  };
  const search = () => {
    const work = hunt();
    const go = () => {
      const until = performance.now() + 12;
      let step = work.next();
      while (!step.done && performance.now() < until) step = work.next();
      if (step.done) return setLooking(null);
      setLooking(step.value);
      job.current = setTimeout(go, 0);
    };
    clearTimeout(job.current);
    go();
  };
  function* hunt(): Generator<number, void> {
    let best: [number, number] | null = null;
    for (let k = 1; k <= 720; k++) {
      yield Math.floor(k / 7.6);
      const d = (day + found * 0.25 + k * 0.5) % 360;
      const r = voyage(speed, tilt * DEG, d * DEG, YEARS, undefined, 1e-6);
      if (r.crashed || r.near > 150) continue;
      const e = orbitEnergy(r.run.y.at(-1)!);
      if (!best || e > best[1]) best = [d, e];
    }
    if (!best) return;
    // Then closer steps round the best of them.
    let [d0, e0] = best;
    for (let k = -20; k <= 20; k++) {
      yield 97;
      const d = best[0] + k * 0.05;
      const r = voyage(speed, tilt * DEG, d * DEG, YEARS, undefined, 1e-6);
      if (r.crashed || r.near < 2) continue;
      const e = orbitEnergy(r.run.y.at(-1)!);
      if (e > e0) [d0, e0] = [d, e];
    }
    setDay(Math.round((((d0 % 360) + 360) % 360) * 20) / 20);
    setFound(found + 1);
    setT(0);
    setRunning(true);
  }
  const set = (f: () => void) => {
    stop();
    f();
    setT(end);
  };
  const R = 7.4;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Seen from above the Sun">
            <Stage
              label="The paths of the Earth, Jupiter and the craft round the Sun"
              height={(w) => clamp(w * 0.95, 300, 420)}
              draw={(ctx, w, h) => {
                const u = Math.min(w, h) / 2 / R;
                const X = (x: number) => w / 2 + x * u;
                const Y = (y: number) => h / 2 - y * u;
                const ring = (r: number, colour: string) => {
                  ctx.strokeStyle = colour;
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.arc(X(0), Y(0), r * u, 0, 2 * Math.PI);
                  ctx.stroke();
                };
                ring(1, 'rgba(96, 165, 250, 0.5)');
                ring(JUPITER.r, 'rgba(192, 132, 252, 0.5)');
                const path = (run: typeof v.run, until: number) => [...run.y.filter((_, i) => run.t[i] <= until).map((p) => [X(p[0]), Y(p[1])] as [number, number])];
                polyline(ctx, path(alone.run, now), 'rgba(248, 250, 252, 0.6)', 1.4, [5, 5]);
                polyline(ctx, [...path(v.run, now), [X(craft[0]), Y(craft[1])]], INK.path, 2.6);
                disc(ctx, X(0), Y(0), 8, INK.start);
                const e = 2 * Math.PI * now;
                disc(ctx, X(Math.cos(e)), Y(Math.sin(e)), 4, '#60a5fa');
                disc(ctx, X(J[0]), Y(J[1]), 7, INK.other);
                disc(ctx, X(craft[0]), Y(craft[1]), 4, INK.path);
                label(ctx, `year ${fmt(now, 2)}`, 12, 16, INK.exact, 'left', BOLD);
              }}
            />
          </Panel>
          <Panel title="Seen by Jupiter, close up">
            <Stage
              label="The path of the craft past Jupiter as Jupiter sees it"
              height={(w) => clamp(w * 0.95, 300, 420)}
              draw={(ctx, w, h) => {
                const wide = clamp(v.near * 5, 24, 1500);
                const u = Math.min(w, h) / 2 / wide;
                const X = (x: number) => w / 2 + x * u;
                const Y = (y: number) => h / 2 - y * u;
                // The craft's own steps are far apart when far away; only the near part is drawn.
                const near = relative(v.run).map(([x, y], i) => [x, y, v.run.t[i]] as const).filter(([x, y, s]) => Math.hypot(x, y) < 6 * wide && s <= now);
                polyline(ctx, near.map(([x, y]) => [X(x), Y(y)] as [number, number]), INK.path, 2.6);
                disc(ctx, X(0), Y(0), Math.max(2.5, u), INK.other);
                const [px, py] = [(craft[0] - J[0]) / JUPITER.size, (craft[1] - J[1]) / JUPITER.size];
                if (Math.hypot(px, py) < 1.5 * wide) disc(ctx, X(px), Y(py), 4, INK.path);
                else label(ctx, now < v.when ? 'The craft is still far away' : 'The craft is far away by now', 12, 16, INK.dim, 'left', SMALL);
                line(ctx, 14, h - 16, 14 + (wide / 4) * u, h - 16, INK.exact, 2);
                label(ctx, `${fmt(wide / 4, 0)} radii of Jupiter`, 14, h - 28, INK.dim, 'left', SMALL);
                const heading = Math.atan2(J[1], J[0]) + Math.PI / 2;
                line(ctx, w - 40, 28, w - 40 + 22 * Math.cos(heading), 28 - 22 * Math.sin(heading), INK.other, 2.4);
                disc(ctx, w - 40 + 22 * Math.cos(heading), 28 - 22 * Math.sin(heading), 3.4, INK.other);
                label(ctx, 'Jupiter moves', w - 70, 28, INK.dim, 'right', SMALL);
              }}
            />
          </Panel>
        </Pair>
        <Stage
          label="Speed of the craft against its distance from the Sun, with the speed needed to leave"
          height={() => 210}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0.9, 12], y: [0, 45], xTicks: [1, 3, 5, 7, 9, 11], yTicks: [0, 10, 20, 30, 40], xName: 'distance from the Sun, Earth = 1', yName: 'speed in km/s' });
            c.curve(trace(escapeSpeed, 0.9, 12), INK.warn, 1.8, [6, 5]);
            const pts = (run: typeof v.run) => run.y.filter((_, i) => run.t[i] <= now).map((p) => [Math.hypot(p[0], p[1]), speedOf(p)]) as Points;
            c.curve(pts(alone.run), 'rgba(248, 250, 252, 0.6)', 1.4, [5, 5]);
            c.curve(pts(v.run), INK.path, 2.6);
            c.dot(Math.hypot(craft[0], craft[1]), speedOf(craft), INK.path, 5);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>your craft</Key>
          <Key colour={INK.exact} dashed>the same without Jupiter</Key>
          <Key colour={INK.other} dot>Jupiter</Key>
          <Key colour={INK.warn} dashed>speed needed to leave the Sun</Key>
        </Legend>
        <LabeledSlider label="Launch day: where Jupiter stands" value={day} min={0} max={360} step={0.05} displayValue={`${fmt(day, 2)}°`} onValueChange={(d) => set(() => setDay(d))} />
        <LabeledSlider label="Speed at launch" value={speed} min={36} max={43} step={0.1} displayValue={`${fmt(speed, 1)} km/s`} onValueChange={(d) => set(() => setSpeed(d))} />
        <LabeledSlider label="Aim outwards" value={tilt} min={-10} max={25} step={0.5} displayValue={`${fmt(tilt, 1)}°`} onValueChange={(d) => set(() => setTilt(d))} />
        <PlayButtons running={running && t < end} onToggle={() => { if (t >= end) setT(0); setRunning(t >= end || !running); }}>
          <ActionButton primary disabled={looking !== null} onClick={search}>{looking === null ? 'Find a good day' : `Trying days, ${looking}%`}</ActionButton>
          <ActionButton onClick={() => { stop(); setSpeed(FIRST.speed); setTilt(FIRST.tilt); setDay(FIRST.day); setT(0); setRunning(true); }}>First flight</ActionButton>
        </PlayButtons>
        <Row>
          <Stats>
            <DemoStat value={v.near > 5000 ? 'far away' : `${fmt(v.near, 1)} radii`} label="closest to the middle of Jupiter" />
            <DemoStat value={close && !v.crashed ? `${gain > 0 ? '+' : ''}${fmt(gain, 1)} km/s` : '—'} label="against the flight without Jupiter, three months later" />
            <DemoStat value={free ? 'yes' : 'no'} label="leaves the Sun for good" />
            <DemoStat value={`${fmt(escapeSpeed(1), 1)} km/s`} label="needed at launch without help" />
          </Stats>
        </Row>
        <Callout>
          {v.crashed
            ? 'You have hit Jupiter. Change the day by a tenth of a degree.'
            : speed > escapeSpeed(1)
              ? 'At this speed the craft would leave the Sun even without help. The art is to do it with less.'
              : free
                ? `Launched with less than it needs to escape, the craft passes behind Jupiter and leaves the solar system. The planet pulled it along and lost a hopelessly tiny bit of its own speed. Seen by Jupiter, the craft comes and goes equally fast. Only the direction has changed.`
                : close
                  ? `A close pass that ${gain > 0 ? 'speeds the craft up, but not enough to leave' : 'slows it down: it went by in front of Jupiter, and the planet held it back'}. The outcome turns on tiny changes of the day.`
                  : 'Jupiter was somewhere else when the craft crossed its path, so the two hardly noticed each other. Move the day, or let the computer look for one.'}
        </Callout>
        <DemoNote>Newton’s law of gravitation for the Sun and Jupiter, with Jupiter on a circle and all in one plane, solved with steps that shrink near the planet. The launch leaves out the pull of the Earth, which itself moves at 29.8 km/s. Mariner 10 first used one planet to reach another, in 1974.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

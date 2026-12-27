'use client';

import { useRef, useState } from 'react';
import { ASKS, orbitEnergy, orbitStep, startOrbit, type Orbiter } from '@/lib/diff-equations/orbits';
import { BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, PlayButtons, polyline, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

const HOWS: { id: Orbiter; name: string; colour: string }[] = [
  { id: 'euler', name: 'Euler', colour: INK.warn },
  { id: 'twisted', name: 'Euler with a twist', colour: INK.start },
  { id: 'leapfrog', name: 'leapfrog', colour: INK.good },
  { id: 'rk4', name: 'Runge–Kutta 4', colour: INK.path },
];
const YEARS = 400;
interface Planet {
  s: Float64Array;
  /** Steps taken. */
  n: number;
  trail: [number, number][];
  log: [number, number][];
  worst: number;
}
interface World {
  t: number;
  planets: Record<Orbiter, Planet>;
}
const advance = (w: World, to: number, asks: number, e0: number) => {
  for (const { id } of HOWS) {
    const p = w.planets[id];
    const per = Math.round(asks / ASKS[id]);
    const every = Math.max(1, Math.round(per / 36));
    const goal = Math.floor(to * per);
    while (p.n < goal) {
      orbitStep(id, p.s, 1 / per);
      p.n++;
      const far = Math.hypot(p.s[0], p.s[1]) > 60;
      if (p.n % every === 0 && !far) {
        p.trail.push([p.s[0], p.s[1]]);
        if (p.trail.length > 36 * 6) p.trail.shift();
      }
      const err = orbitEnergy(p.s) / e0 - 1;
      p.worst = Math.max(p.worst, Math.abs(err));
      if (p.n % Math.max(1, Math.round(per / 7)) === 0) p.log.push([p.n / per, err]);
    }
  }
  w.t = to;
};
const fresh = (e: number, asks: number, t = 60): World => {
  const planets = Object.fromEntries(HOWS.map(({ id }) => [id, { s: startOrbit(e), n: 0, trail: [[1 + e, 0]], log: [], worst: 0 } as Planet])) as Record<Orbiter, Planet>;
  const w = { t: 0, planets };
  advance(w, t, asks, orbitEnergy(startOrbit(e)));
  return w;
};
/** One planet, four solvers, hundreds of years: small steady losses against errors that come and go. */
export function OrbitYearsDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [e, setE] = useState(0.4);
  const [asks, setAsks] = useState(120);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<{ key: string; w: World } | null>(null);
  const key = `${e}|${asks}`;
  if (world.current?.key !== key) world.current = { key, w: fresh(e, asks) };
  const w = world.current.w;
  const e0 = orbitEnergy(startOrbit(e));
  const over = w.t >= YEARS;
  useSimLoop((dt) => {
    advance(w, Math.min(YEARS, w.t + Math.min(1.5, 14 * dt)), asks, e0);
    tick((v) => (v + 1) % 1e6);
  }, running && !over, box);
  const drift = (id: Orbiter) => {
    const l = w.planets[id].log.slice(-14);
    return l.reduce((s, q) => s + q[1], 0) / Math.max(1, l.length);
  };
  const [rk, leap] = [drift('rk4'), drift('leapfrog')];
  const shown = (v: number) => (Math.abs(v) < 5e-6 ? 'under 0.001%' : `${v > 0 ? '+' : ''}${fmt(100 * v, Math.abs(v) < 0.001 ? 3 : 1)}%`);
  // A bound orbit has negative energy; the ratio minus one is negative when energy has been gained.
  const change = (id: Orbiter) => -drift(id);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="The same planet followed by four solvers"
          height={(cw) => (cw < 620 ? cw * 0.92 : Math.min(300, cw / 4 + 10))}
          draw={(ctx, cw, h) => {
            const cols = cw < 620 ? 2 : 4;
            const [bw, bh] = [cw / cols, h / (4 / cols)];
            HOWS.forEach(({ id, name, colour }, i) => {
              const [x0, y0] = [(i % cols) * bw, Math.floor(i / cols) * bh];
              const u = (Math.min(bw, bh) - 26) / 2 / 1.75;
              const at = ([x, y]: readonly [number, number]): [number, number] => [x0 + bw / 2 + x * u, y0 + bh / 2 + 9 - y * u];
              ctx.save();
              ctx.beginPath();
              ctx.rect(x0 + 1, y0 + 1, bw - 2, bh - 2);
              ctx.clip();
              const b = Math.sqrt(1 - e * e);
              polyline(ctx, Array.from({ length: 73 }, (_, k) => at([e + Math.cos((k * Math.PI) / 36), b * Math.sin((k * Math.PI) / 36)])), 'rgba(248, 250, 252, 0.7)', 1.2, [4, 4]);
              const p = w.planets[id];
              polyline(ctx, p.trail.map(at), colour, 1.5);
              disc(ctx, ...at([0, 0]), 5, INK.start);
              const now = at([p.s[0], p.s[1]]);
              disc(ctx, now[0], now[1], 4, INK.exact);
              label(ctx, name, x0 + 8, y0 + 12, colour, 'left', BOLD);
              if (Math.hypot(p.s[0], p.s[1]) > 2.6 * (bw / Math.min(bw, bh))) label(ctx, 'far outside', x0 + bw / 2, y0 + bh - 12, INK.dim, 'center');
              ctx.restore();
            });
          }}
        />
        <Stage
          label="Change of energy over the years for the four solvers"
          height={() => 220}
          draw={(ctx, cw, h) => {
            const need = clamp(Math.max(Math.abs(rk) * 1.6, w.planets.leapfrog.worst * 2.2, 2e-4), 2e-4, 0.5);
            const top = [2e-4, 4e-4, 1e-3, 2e-3, 4e-3, 0.01, 0.02, 0.04, 0.1, 0.2, 0.4, 0.8].find((v) => v >= need) ?? 0.8;
            // The axis grows with the run, so that the record fills it from early on.
            const wide = [80, 120, 200, 280].find((v) => v > w.t) ?? YEARS;
            const c = chart(ctx, cw, h, { x: [0, wide], y: [-top, top], xTicks: [0, 1, 2, 3, 4].map((k) => (k * wide) / 4), yTicks: [-top / 2, 0, top / 2], yText: (v) => `${v > 0 ? '+' : ''}${fmt(100 * v, top < 0.001 ? 2 : top < 0.02 ? 2 : 0)}%`, xName: 'years', yName: 'energy gained or lost', left: 54, bottom: 36 });
            c.level(0, INK.exact, [5, 5]);
            HOWS.forEach(({ id, colour }) => c.curve(w.planets[id].log.map(([t, v]) => [t, -v]) as Points, colour, 1.7));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          {HOWS.map((q) => <Key key={q.id} colour={q.colour}>{q.name}</Key>)}
          <Key colour={INK.exact} dashed>true orbit</Key>
        </Legend>
        <LabeledSlider label="Times a solver may ask for the Sun’s pull in one year" value={asks} min={60} max={480} step={20} onValueChange={setAsks} />
        <LabeledSlider label="Eccentricity of the orbit" value={e} min={0} max={0.6} step={0.05} displayValue={fmt(e, 2)} onValueChange={setE} />
        <PlayButtons running={running && !over} onToggle={() => { if (over) world.current = { key, w: fresh(e, asks, 0) }; setRunning(over || !running); }} onReset={() => { world.current = { key, w: fresh(e, asks, 0) }; tick((v) => v + 1); }} />
        <Stats>
          <DemoStat value={fmt(w.t, 0)} label={`years, of ${YEARS}`} />
          <DemoStat value={shown(change('euler'))} label="energy, Euler" />
          <DemoStat value={shown(change('leapfrog'))} label="energy, leapfrog" />
          <DemoStat value={shown(change('rk4'))} label="energy, Runge–Kutta 4" />
        </Stats>
        <Callout>
          {w.t < 10
            ? 'Give the planets a few years.'
            : Math.abs(rk) > 3 * Math.abs(leap) && Math.abs(rk) > 0.002
              ? `After ${fmt(w.t, 0)} years Runge–Kutta 4 has changed the planet’s energy by ${shown(change('rk4'))}, and the change goes on in one direction. Leapfrog’s errors swing up and down within each year and cancel. For long times it wins with a much simpler rule.`
              : w.planets.rk4.worst < w.planets.leapfrog.worst
                ? `With ${asks} questions a year Runge–Kutta 4 is still the more exact one after ${fmt(w.t, 0)} years. Its error is small but adds up, and that of leapfrog stays within bounds. Ask less often, or stretch the orbit, to see the difference sooner.`
                : `Euler’s planet spirals out within a few turns. The same rule with one twist, using the new speed instead of the old one, keeps the planet near its path for ${fmt(w.t, 0)} years.`}
        </Callout>
        <DemoNote>Leapfrog’s ellipse keeps its size but slowly turns round, which the real one does not. So it is not exact. It is wrong in a way that does less harm. The twist and leapfrog are symplectic: like the true motion, they preserve areas in phase space.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

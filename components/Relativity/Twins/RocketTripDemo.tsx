'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cruise, flightAt, halfAndHalf, ONE_G } from '@/lib/relativity/trips';
import { arrow, BOLD, Callout, disc, drawAxes, drawCurve, fmt, INK, Key, label, Legend, line, makePlot, PlayButtons, sci, SMALL, Stage, useSimLoop } from '../shared/kit';

const PLACES = {
  proxima: { name: 'Proxima Centauri', d: 4.25, say: '4.25 light-years' },
  centre: { name: 'the centre of the Galaxy', d: 26700, say: '26,700 light-years' },
  andromeda: { name: 'the Andromeda galaxy', d: 2.5e6, say: '2.5 million light-years' },
};
/** 26,700 or 2.5 million: numbers as they are said. */
function big(v: number): string {
  for (const [unit, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) {
    if (v >= 1e16) return sci(v, 1);
    if (v >= unit) return `${fmt(v / unit, v / unit >= 100 ? 0 : 1)} ${name}`;
  }
  return v >= 1e5 ? Number(v.toPrecision(3)).toLocaleString('en-US') : v >= 1e3 ? Math.round(v).toLocaleString('en-US') : fmt(v, v < 100 ? 1 : 0);
}

/** Fly anywhere in a lifetime by accelerating steadily; the clocks at home tell another story. */
export function RocketTripDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<keyof typeof PLACES>('centre');
  const [g, setG] = useState(1);
  const [stop, setStop] = useState<'stop' | 'pass'>('stop');
  const [phase, setPhase] = useState(0.34);
  const [running, setRunning] = useState(false);
  const { d, name, say } = PLACES[place];
  const a = g * ONE_G;
  const passTime = Math.acosh(1 + a * d) / a;
  const plan = halfAndHalf(d, a);
  const total = stop === 'stop' ? plan.shipYears : passTime;
  const at = (tau: number) => (stop === 'stop' ? flightAt(d, a, tau) : cruise(a, tau));
  useSimLoop((dt) => setPhase((p) => {
    if (p >= 1) { setRunning(false); return 1; }
    return Math.min(1, p + dt / 9);
  }), running, box);
  const tau = phase * total;
  const now = at(tau);
  const end = at(total);
  const mass = Math.exp(a * (stop === 'stop' ? plan.shipYears : passTime));
  const samples = Array.from({ length: 121 }, (_, i) => (total * i) / 120);
  const xMax = Math.max(1, total);
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => xMax / s <= 7) ?? 50;
  const lo = -1;
  const hi = Math.ceil(Math.log10(end.t) + 0.1);

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="The ship on its way, with its engine burning"
          height={() => 118}
          draw={(ctx, w) => {
            const y = 50;
            const x0 = 26;
            const x1 = w - 26;
            // Distance on a scale that shows both ends of the journey.
            const f = (x: number) => Math.asinh(x) / Math.asinh(d / 2);
            const X = (x: number) => (stop === 'stop' ? x0 + ((x1 - x0) * (x <= d / 2 ? f(x) : 2 - f(d - x))) / 2 : x0 + ((x1 - x0) * Math.asinh(x)) / Math.asinh(d));
            for (let k = 0; k < 70; k++) disc(ctx, ((k * 137.5) % w), 8 + ((k * 61.8) % 90), k % 3 ? 0.7 : 1.2, 'rgba(226,232,240,0.45)');
            line(ctx, x0, y, x1, y, INK.axis, 1, [3, 4]);
            disc(ctx, x0, y, 7, INK.home);
            disc(ctx, x1, y, 7, INK.light);
            label(ctx, 'home', x0 - 14, y + 22, INK.home, 'left', SMALL);
            label(ctx, name.replace('the ', ''), x1 + 14, y + 22, INK.light, 'right', SMALL);
            const x = X(now.x);
            const slowing = stop === 'stop' && phase > 0.5;
            const s = slowing ? -1 : 1;
            ctx.fillStyle = INK.mover;
            ctx.beginPath();
            ctx.moveTo(x + 13 * s, y);
            ctx.lineTo(x - 9 * s, y - 7);
            ctx.lineTo(x - 9 * s, y + 7);
            ctx.fill();
            if (phase < 1) arrow(ctx, x - 10 * s, y, x - 30 * s, y, INK.mass, 4, 8);
            label(ctx, phase >= 1 ? 'arrived' : slowing ? 'braking' : 'speeding up', Math.max(50, Math.min(w - 50, x)), y - 20, INK.mover, 'center', BOLD);
            label(ctx, 'distance scale stretched near both ends', w / 2, 108, INK.dim, 'center', SMALL);
          }}
        />
        <Stage
          label="Years at home against years aboard, on a logarithmic scale"
          height={() => 280}
          draw={(ctx, w, h) => {
            const p = makePlot(w, h, [0, xMax], [lo, hi], { left: 58, right: 16, top: 28, bottom: 40 });
            const every = hi - lo > 5 ? 2 : 1;
            const yt = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => v % every === 0 || every === 1);
            drawAxes(ctx, p, Array.from({ length: Math.floor(xMax / step) + 1 }, (_, i) => i * step), yt, { xLabel: 'years aboard', fmtX: (v) => String(v), fmtY: (v) => (v < 0 ? '0.1' : v < 4 ? String(10 ** v) : v < 6 ? `${10 ** (v - 3)}k` : `${10 ** (v - 6)}M`) });
            label(ctx, 'years at home', 8, 13, INK.dim, 'left', SMALL);
            const L = (v: number) => Math.log10(Math.max(v, 0.1));
            drawCurve(ctx, p, samples.filter((s) => s > 0.1).map((s) => [s, L(s)]), INK.old, 1.6, [5, 4]);
            drawCurve(ctx, p, samples.map((s) => [s, L(at(s).t)]), INK.home, 3);
            disc(ctx, p.x(tau), p.y(L(now.t)), 6, INK.mover);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>years at home</Key>
          <Key colour={INK.old} dashed>if both clocks agreed</Key>
          <Key colour={INK.mover} dot>the ship now</Key>
        </Legend>
        <OptionGroup aria-label="Destination" value={place} onValueChange={(v) => { setPlace(v); setPhase(0); }} options={[{ value: 'proxima', label: 'Proxima Centauri' }, { value: 'centre', label: 'Centre of the Galaxy' }, { value: 'andromeda', label: 'Andromeda' }]} />
        <OptionGroup aria-label="On arrival" value={stop} onValueChange={setStop} options={[{ value: 'stop', label: 'Turn round halfway and stop' }, { value: 'pass', label: 'Fly past flat out' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Push you feel aboard" value={g} min={0.2} max={3} step={0.1} displayValue={`${fmt(g, 1)} g`} onValueChange={setG} />
          <LabeledSlider label="Along the way" value={phase} min={0} max={1} step={0.005} displayValue={`${fmt(tau, 1)} years aboard`} onValueChange={(v) => { setPhase(v); setRunning(false); }} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (phase >= 1) setPhase(0); setRunning(!running); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(tau, 1)} y`} label="aged aboard" tone="fuchsia" />
          <DemoStat value={`${big(now.t)} y`} label="gone by at home" />
          <DemoStat value={now.gamma > 30 ? 'almost c' : `${fmt(now.beta, 3)} c`} label={now.gamma > 30 ? `speed: 1 part in ${big(2 * now.gamma ** 2)} short of light` : 'speed, measured from home'} />
          <DemoStat value={big(now.gamma)} label="γ now" />
        </div>
        <Callout>
          {name[0].toUpperCase() + name.slice(1)} is {say} away. {stop === 'stop' ? 'Speeding up halfway and braking the rest' : 'Speeding up all the way'} at {fmt(g, 1)} g, you would be {fmt(total, 1)} years older on arrival, and home {big(end.t)} years older.{' '}
          {total < 60 ? 'A lifetime is enough.' : 'That is more than most lifetimes: push harder.'} The snag is fuel: even a perfect rocket, turning mass wholly into light, would have to leave {big(mass)} times heavier than it arrives.
        </Callout>
        <DemoNote>Flat, empty space; the slow expansion of the universe is left out. Distance to the centre of the Galaxy: GRAVITY Collaboration, 2019.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

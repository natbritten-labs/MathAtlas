'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { expansion2 } from '@/lib/relativity/cosmology';
import { etaAt, flatUniverse, hubbleGyr, scaleWhen, timeAt, timeline } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, layout, Legend, SMALL, Stage, trace, type Axes } from '../shared/kit';

const WORLDS = [
  { value: 'ours', label: 'Our universe', u: flatUniverse(0.315) },
  { value: 'matter', label: 'If there were no dark energy', u: flatUniverse(1 - 9.3e-5) },
] as const;
/** Send a flash to a far galaxy and see whether it ever gets there. */
export function MessageDemo() {
  const [world, setWorld] = useState('ours');
  const [far, setFar] = useState(14);
  const [when, setWhen] = useState(0);
  const u = WORLDS.find((q) => q.value === world)!.u;
  const g = hubbleGyr(u.h0);
  const T = useMemo(() => timeline(u, 3000)!, [u]);
  const age = T.t[T.now] * g;
  // Light sent at this scale factor has this comoving distance left to go before the end of time.
  const a0 = scaleWhen(T, 't', T.t[T.now] + when / g);
  const eta0 = etaAt(T, a0);
  const end = Number.isFinite(T.future) ? T.eta[T.now] + T.future : Infinity;
  const left = (end - eta0) * g;
  const arrives = far < left && far / g + eta0 <= T.eta[T.eta.length - 1];
  const a1 = arrives ? scaleWhen(T, 'eta', eta0 + far / g) : NaN;
  const took = arrives ? (timeAt(T, a1) - timeAt(T, a0)) * g : NaN;
  const slow = far < left && !arrives;
  const stretched = a1 / a0;
  // Of all galaxies we can see, the share that a flash sent then could still reach.
  const seen = (T.eta[T.now] - T.eta[0]) * g;
  const share = Math.min(1, (left / seen) ** 3);
  const recede = far * Math.sqrt(expansion2(u, 1)) / g;
  const top = 60;
  const axes: Axes = { x: [0, 48], y: [0, top], xTicks: [0, 10, 20, 30, 40], yTicks: [0, 20, 40, 60], yText: (v) => (v ? `+${v}` : 'now'), xName: 'distance of the galaxy today, billions of light years', yName: 'time from now, billions of years', left: 40 };
  const front = useMemo(() => trace((l) => l, 0, 1.8, 140).map(([l]) => {
    const t = when + (10 ** l - 1);
    const a = scaleWhen(T, 't', T.t[T.now] + t / g);
    return [(etaAt(T, a) - eta0) * g, t] as [number, number];
  }), [T, when, eta0, g]);
  return (
    <DemoFrame>
      <Stage<true>
        label="How far a flash of light gets among the galaxies as time goes by"
        height={(w) => clamp(w * 0.62, 310, 450)}
        pointer={{
          start: (x, _y, w, h) => (setFar(clamp(Math.round(layout(w, h, axes).atX(x) * 5) / 5, 0.2, 46)), true),
          move: (x, _y, _s, w, h) => setFar(clamp(Math.round(layout(w, h, axes).atX(x) * 5) / 5, 0.2, 46)),
        }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, axes);
          if (left < 48) c.inside(() => {
            ctx.fillStyle = 'rgba(232, 121, 249, 0.1)';
            ctx.fillRect(c.X(left), c.top, c.right - c.X(left), c.bottom - c.top);
          });
          if (left < 48) c.upright(left, INK.energy, [6, 4], 2);
          for (let d = 2; d < 48; d += 2) c.upright(d, 'rgba(148, 163, 184, 0.16)', [], 1);
          c.fill([[0, top], ...front, [front[front.length - 1][0], top]], 'rgba(253, 224, 71, 0.1)', []);
          c.curve(front, INK.light, 3);
          c.upright(far, INK.model, [], 2);
          disc(ctx, c.X(0), c.Y(clamp(when, 0, top)), 6, INK.here);
          disc(ctx, c.X(far), c.Y(when), 5, INK.model);
          if (arrives && when + took < top) disc(ctx, c.X(far), c.Y(when + took), 7, INK.light);
          label(ctx, 'us', c.X(0) + 9, c.Y(when) - 10, INK.here, 'left');
          if (left < 40) label(ctx, 'out of reach for ever', c.X(left) + 8, c.top + 12, INK.energy, 'left', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>the flash</Key>
          <Key colour={INK.model}>the galaxy you send it to</Key>
          <Key colour={INK.energy} dashed>the farthest it will ever get</Key>
        </Legend>
        <OptionGroup aria-label="Universe" value={world} onValueChange={setWorld} options={WORLDS.map(({ value, label: l }) => ({ value: value as string, label: l }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance of the galaxy today" value={far} min={0.2} max={46} step={0.2} displayValue={`${fmt(far, 1)} bn ly`} onValueChange={setFar} />
          <LabeledSlider label="Wait before sending" value={when} min={0} max={50} step={0.5} displayValue={when ? `${fmt(when, 1)} bn years` : 'send now'} onValueChange={setWhen} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={arrives ? `${fmt(took, took < 100 ? 1 : 0)} bn years` : slow ? 'very long' : 'never'} label="until it arrives" alarming={!arrives && !slow} />
          <DemoStat value={`${fmt(recede, 2)} c`} label="how fast the galaxy’s distance grows today" />
          <DemoStat value={`${share < 0.001 ? 'under 0.1' : fmt(100 * share, share < 0.1 ? 1 : 0)}%`} label="of the galaxies we can see could still be reached" />
        </div>
        <Callout>
          {arrives ? <>It gets there. The galaxy is {fmt(far, 1)} billion light years away today, yet the flash needs {fmt(took, took < 100 ? 1 : 0)} billion years, since the way grows as it goes. It arrives with its waves stretched {fmt(stretched, stretched < 10 ? 1 : 0)} times.{recede > 1 ? ' And this although the galaxy’s distance grows faster than light today: the flash keeps moving into regions that recede more slowly, and in the end it gains.' : ''}</> : slow ? <>It would get there, but only after a time longer than this demo follows.</> : <>It never arrives. The flash moves at the speed of light for ever, and space between it and the galaxy grows faster. We can still see this galaxy, by light that left it long ago. Nothing we do {when ? 'then' : 'now'} can ever affect it.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Each upright line is a galaxy: the picture shares out space by today’s distances, so galaxies stand still in it and light bends. Age now: {fmt(age, 1)} billion years.</p>
      </DemoControls>
    </DemoFrame>
  );
}

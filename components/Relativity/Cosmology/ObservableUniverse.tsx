'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { expansion2, flat, hubbleTime, lightPaths } from '@/lib/relativity/cosmology';
import { Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makePlot, polyline, SMALL, Stage } from '../shared/kit';

type View = 'then' | 'map';
/** The history of the light we see now, and how far away things were and are. */
export function ObservableUniverse() {
  const [logz, setLogz] = useState(Math.log10(1 + 6));
  const [matter, setMatter] = useState(0.315);
  const [view, setView] = useState<View>('then');
  const [horizon, setHorizon] = useState(true);
  const u = useMemo(() => flat(matter), [matter]);
  const T = hubbleTime(u.h0);
  const paths = useMemo(() => lightPaths(u), [u]);
  const { points, eta, now } = paths;
  const start = points[0].t;
  const z = 10 ** logz - 1;
  /** Everything about light sent when distances were 1/(1+z) of today's. */
  const sent = useMemo(() => {
    const a = 1 / (1 + z);
    let i = now;
    while (i > 0 && points[i].a > a) i--;
    const j = Math.min(now, i + 1);
    const f = points[j].a > points[i].a ? (a - points[i].a) / (points[j].a - points[i].a) : 0;
    const t = points[i].t + f * (points[j].t - points[i].t);
    const chi = -(eta[i] + f * (eta[j] - eta[i]));
    return { t, chi, a };
  }, [z, points, eta, now]);
  const age = -start * T;
  const edge = -eta[0] * T;
  const last = eta[eta.length - 1];
  const speedThen = sent.chi * sent.a * Math.sqrt(expansion2(u, sent.a));
  const speedNow = sent.chi;
  const wide = view === 'then' ? 22 : 62;
  const high = age + 8;
  const geo = (w: number, h: number) => makePlot(w, h, [-wide, wide], [0, high], { left: 30, right: 8, top: 28, bottom: 40 });
  const X = (p: ReturnType<typeof geo>, chi: number, a: number) => p.x(clamp(chi * T * (view === 'then' ? a : 1), -4 * wide, 4 * wide));

  return (
    <DemoFrame>
      <Stage
        label="Space and time of the expanding universe, with the light that reaches us now"
        height={(w) => clamp(w * 0.72, 330, 540)}
        draw={(ctx, w, h) => {
          const p = geo(w, h);
          label(ctx, 'time since the beginning, billions of years', 8, 13, INK.dim, 'left', SMALL);
          for (let v = 0; v <= high; v += 5) {
            line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
            label(ctx, String(v), p.left - 5, p.y(v), INK.dim, 'right', SMALL);
          }
          const step = view === 'then' ? 10 : 20;
          for (let v = -Math.floor(wide / step) * step; v <= wide; v += step) label(ctx, String(Math.abs(v)), p.x(v), p.top + p.height + 12, INK.dim, 'center', SMALL);
          label(ctx, view === 'then' ? 'distance at that time, billions of light years' : 'distance today, billions of light years', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
          ctx.save();
          ctx.beginPath();
          ctx.rect(p.left, p.top, p.width, p.height);
          ctx.clip();
          const Y = (t: number) => p.y((t - start) * T);
          const thin = points.map((q, i) => ({ ...q, eta: eta[i], i })).filter((q, k) => k % 3 === 0 || k === now);
          for (const chi of [0.35, 0.8, 1.35, 2, 2.8]) for (const s of [-1, 1]) polyline(ctx, thin.map((q) => [X(p, s * chi, q.a), Y(q.t)]), 'rgba(148,163,184,0.35)', 1);
          line(ctx, p.x(0), p.top, p.x(0), p.top + p.height, INK.home, 2.6);
          if (horizon) {
            for (const s of [-1, 1]) polyline(ctx, thin.map((q) => [X(p, s * (last - q.eta), q.a), Y(q.t)]), INK.data, 1.8, [6, 4]);
            for (const s of [-1, 1]) polyline(ctx, thin.filter((q) => q.a > 0).map((q) => [p.x((s * T * (view === 'then' ? 1 : 1 / q.a)) / Math.sqrt(expansion2(u, q.a))), Y(q.t)]), INK.exact, 1.6, [2, 4]);
          }
          const cone = thin.filter((q) => q.i <= now);
          const side = (s: number) => cone.map((q) => [X(p, -s * q.eta, q.a), Y(q.t)] as [number, number]);
          ctx.fillStyle = INK.lightSoft;
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          for (const q of [...side(1), ...side(-1).reverse()]) ctx.lineTo(...q);
          ctx.fill();
          ctx.globalAlpha = 1;
          for (const s of [-1, 1]) polyline(ctx, side(s), INK.light, 2.6);
          line(ctx, p.left, Y(0), p.left + p.width, Y(0), INK.axis, 1.2, [4, 4]);
          label(ctx, 'now', p.left + p.width - 4, Y(0) - 9, INK.dim, 'right', SMALL);
          polyline(ctx, thin.map((q) => [X(p, sent.chi, q.a), Y(q.t)]), INK.mover, 2.4);
          disc(ctx, X(p, sent.chi, 1), Y(0), 5.5, INK.mover);
          ctx.restore();
          disc(ctx, p.x(0), Y(0), 5.5, INK.home);
        }}
        overlay={(w, h) => {
          const p = geo(w, h);
          const y = p.y((sent.t - start) * T);
          return (
            <Grip
              x={X(p, sent.chi, sent.a)}
              y={y}
              colour={INK.mover}
              name="Galaxy whose light we see"
              value={`redshift ${fmt(z, 2)}`}
              onMove={(_, py) => {
                const t = start + clamp((p.top + p.height - py) / p.height, 0, 1) * (high / T);
                let i = now;
                while (i > 1 && points[i].t > t) i--;
                setLogz(clamp(-Math.log10(Math.max(1e-6, points[i].a)), 0.02, 3.04));
              }}
              onNudge={(d, e) => setLogz(clamp(logz - 0.02 * (d + e), 0.02, 3.04))}
            />
          );
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>us</Key>
          <Key colour={INK.light}>light arriving now</Key>
          <Key colour={INK.mover}>the galaxy you chose</Key>
          {horizon && <Key colour={INK.data} dashed>light from beyond this never reaches us</Key>}
          {horizon && <Key colour={INK.exact} dashed>distances here grow at light speed</Key>}
        </Legend>
        <OptionGroup aria-label="Distances" value={view} onValueChange={setView} options={[{ value: 'then', label: 'Distances as they were' }, { value: 'map', label: 'Stretched to today’s map' }]} />
        <ToggleButton pressed={horizon} onPressedChange={setHorizon} aria-label="Show horizons">Horizons</ToggleButton>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Redshift of the galaxy" value={logz} min={0.02} max={3.04} step={0.005} displayValue={fmt(z, z < 10 ? 2 : 0)} onValueChange={setLogz} />
          <LabeledSlider label="Matter (the rest is dark energy)" value={matter} min={0.1} max={1} step={0.005} displayValue={fmt(matter, 3)} onValueChange={setMatter} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={(sent.t - start) * T < 0.1 ? `${fmt((sent.t - start) * T * 1000, 1)} mn` : `${fmt((sent.t - start) * T, 1)} bn`} label="years old, when it sent this light" />
          <DemoStat value={sent.chi * sent.a * T < 0.1 ? `${fmt(sent.chi * sent.a * T * 1000, 0)} mn` : `${fmt(sent.chi * sent.a * T, 1)} bn`} label="light years away then" />
          <DemoStat value={`${fmt(sent.chi * T, 1)} bn`} label="light years away now" />
          <DemoStat value={`${fmt(1 + z, z < 10 ? 2 : 0)}×`} label="stretching of its light" />
        </div>
        <Callout>
          {z > 900 ? (
            <>The oldest light there is. It set out when the universe became transparent, {fmt((sent.t - start) * T * 1000, 1) } million years after the beginning in this universe, from matter that was then only some {fmt(sent.chi * sent.a * T * 1000, 0)} million light years away. That matter is now {fmt(sent.chi * T, 0)} billion light years off, close to the edge of all we can see, {fmt(edge, 0)} billion.</>
          ) : speedThen > 1.02 ? (
            <>
              When this light set out, the distance to us was growing {fmt(speedThen, 1)} times faster than light travels. At first the light was carried away from us, which is why the yellow line bulges outwards going up. Later the expansion slowed, and it began to gain ground.
            </>
          ) : speedNow > 1 ? (
            <>This galaxy’s distance grows faster than light today, and yet we see it, because its light left long ago. {sent.chi > last ? 'What it sends out now will never reach us.' : ''}</>
          ) : (
            <>A near neighbour, by these standards. Its light took {fmt(-sent.t * T, 1)} billion years, and in the meantime the distance has grown from {fmt(sent.chi * sent.a * T, 1)} to {fmt(sent.chi * T, 1)} billion light years. Pull it farther down the yellow line.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { lifeOf, momentAt } from '@/lib/cosmology/build';
import { gaussians } from '@/lib/cosmology/nbody';
import type { Universe } from '@/lib/relativity/cosmology';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const LIGHT = 9.2e-5;
const make = (matter: number, dark: number, w0 = -1, wa = 0, light = 0): Universe => ({ matter, dark, w0, wa, radiation: LIGHT + light, h0: 67.4 });
const PRESETS = [
  { value: 'ours', label: 'Ours', u: make(0.315, 0.685) },
  { value: 'matter', label: 'Matter only', u: make(1, 0) },
  { value: 'crunch', label: 'Crunch', u: make(2.4, 0) },
  { value: 'loiter', label: 'Loitering', u: make(0.3, 1.71) },
  { value: 'bounce', label: 'Bounce', u: make(0.2, 1.8) },
  { value: 'rip', label: 'Rip', u: make(0.3, 0.7, -1.7) },
  { value: 'light', label: 'Full of light', u: make(0.2, 0, -1, 0, 0.8) },
] as const;
/** Galaxies at fixed places in the growing grid, billions of light years apart today. */
const GALAXIES = (() => {
  const g = gaussians(17);
  return Array.from({ length: 420 }, (_, i) => {
    const r = 74 * Math.sqrt((i + 0.5) / 420);
    return { x: r * Math.cos(i * 2.39996) + 1.4 * g(), y: r * Math.sin(i * 2.39996) + 1.4 * g(), turn: g() * 3 };
  });
})();

/** Choose what a universe is made of, and live through all of it. */
export function BuildUniverseDemo() {
  const [u, setU] = useState<Universe>(PRESETS[0].u);
  const [own, setOwn] = useState<Universe>(() => make(0.5, 0.2));
  const life = useMemo(() => lifeOf(u), [u]);
  const { history: h } = life;
  const begin = Math.max(-26, life.t[0]);
  const finish = Math.min(38, h.ending === 'forever' ? 38 : h.ending === 'rip' ? h.left * (977.792 / u.h0) : life.t[life.t.length - 1]);
  const [share, setShare] = useState(() => -begin / (finish - begin));
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setShare((s) => (s >= 1 ? 0 : Math.min(1, s + dt * 0.09))), running, box);
  const t = begin + share * (finish - begin);
  const i = momentAt(life, t);
  const a = life.a[i];
  const [seen, reach] = [life.seen[i], life.reach[i]];
  const preset = PRESETS.find((p) => p.u === u)?.value ?? 'own';
  const set = (k: keyof Universe) => (v: number) => {
    const next = { ...u, [k]: v };
    setU(next);
    setOwn(next);
  };
  const go = (next: Universe) => {
    setU(next);
    // Start from today, wherever that falls in the new life.
    const l = lifeOf(next);
    const b = Math.max(-26, l.t[0]);
    const f = Math.min(38, l.history.ending === 'forever' ? 38 : l.history.ending === 'rip' ? l.history.left * (977.792 / next.h0) : l.t[l.t.length - 1]);
    setShare(clamp(-b / (f - b), 0, 1));
  };
  const total = u.matter + u.dark + u.radiation;
  const G = 977.792 / u.h0;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Its whole life" tone={INK.model}>
            <Stage<true>
              label="Size of the universe against time, with the moment shown in the other picture"
              height={(w) => clamp(w * 0.86, 290, 400)}
              pointer={{
                start: (x, _y, w) => (setRunning(false), setShare(clamp((x - 34) / (w - 48), 0, 1)), true),
                move: (x, _y, _s, w) => setShare(clamp((x - 34) / (w - 48), 0, 1)),
              }}
              draw={(ctx, w, hh) => {
                const c = chart(ctx, w, hh, { x: [begin, finish], y: [0, 3.4], xTicks: [-20, -10, 0, 10, 20, 30].filter((v) => v >= begin && v <= finish), xText: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : 'now'), yTicks: [0, 1, 2, 3], xName: 'billions of years', yName: 'distances, today = 1', left: 34 });
                c.upright(0, INK.axis);
                c.curve(life.t.map((q, k) => [q, Math.min(8, life.a[k])]), INK.model, 3);
                c.dot(0, 1, INK.here, 5);
                if (h.beginning === 'bang') c.dot(life.t[0], 0, INK.light, 7);
                if (h.ending === 'crunch') c.dot(life.t[life.t.length - 1], 0, INK.data, 7);
                c.upright(t, INK.model, [], 1.4);
              }}
            />
          </Panel>
          <Panel title={`A patch of it, ${Math.abs(t) < 0.3 ? 'today' : `${fmt(Math.abs(t), 1)} billion years ${t < 0 ? 'ago' : 'from now'}`}`}>
            <Stage
              label="Galaxies in a patch of space 110 billion light years wide, with the horizons of the one in the middle"
              height={(w) => clamp(w * 0.86, 290, 400)}
              draw={(ctx, w, hh) => {
                const k = w / 110;
                const [cx, cy] = [w / 2, hh / 2];
                const heat = clamp(Math.log10(0.06 / Math.max(a, 1e-4)), 0, 1);
                if (heat > 0) {
                  ctx.fillStyle = `rgba(255, 190, 90, ${0.75 * heat})`;
                  ctx.fillRect(0, 0, w, hh);
                }
                if (Number.isFinite(seen)) {
                  ctx.fillStyle = INK.lightSoft;
                  ctx.strokeStyle = INK.light;
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.arc(cx, cy, Math.min(5000, seen * k), 0, 2 * Math.PI);
                  ctx.fill();
                  ctx.stroke();
                }
                if (Number.isFinite(reach)) {
                  ctx.strokeStyle = INK.energy;
                  ctx.lineWidth = 2;
                  ctx.setLineDash([6, 4]);
                  ctx.beginPath();
                  ctx.arc(cx, cy, Math.min(5000, reach * k), 0, 2 * Math.PI);
                  ctx.stroke();
                  ctx.setLineDash([]);
                }
                const alpha = clamp((a - 0.03) * 9, 0, 1);
                if (alpha > 0)
                  for (const g of GALAXIES) {
                    const [x, y] = [cx + g.x * a * k, cy + g.y * a * k];
                    if (x < -6 || x > w + 6 || y < -6 || y > hh + 6) continue;
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.translate(x, y);
                    ctx.rotate(g.turn);
                    ctx.fillStyle = Math.hypot(g.x, g.y) * a < seen ? '#dbeafe' : '#64748b';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 3.6, 1.7, 0, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.restore();
                  }
                disc(ctx, cx, cy, 5, INK.here);
                label(ctx, '20 bn light years', 12 + (10 * w) / 110, hh - 24, INK.dim, 'center', SMALL);
                ctx.fillStyle = INK.here;
                ctx.fillRect(12, hh - 14, (20 * w) / 110, 2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>light from inside has had time to arrive</Key>
          <Key colour={INK.energy} dashed>a flash sent now from outside never will</Key>
        </Legend>
        <OptionGroup aria-label="Universe" value={preset} onValueChange={(v) => go(PRESETS.find((p) => p.value === v)?.u ?? own)} options={[...PRESETS.map(({ value, label: l }) => ({ value: value as string, label: l })), { value: 'own', label: 'Your own' }]} />
        <LabeledSlider label="Time" value={share} min={0} max={1} step={0.002} displayValue={Math.abs(t) < 0.3 ? 'now' : `${t < 0 ? '−' : '+'}${fmt(Math.abs(t), 1)} bn years`} onValueChange={(v) => { setRunning(false); setShare(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter" value={u.matter} min={0} max={3} step={0.005} displayValue={fmt(u.matter, 3)} onValueChange={set('matter')} />
          <LabeledSlider label="Dark energy" value={u.dark} min={-1} max={2.5} step={0.005} displayValue={fmt(u.dark, 3)} onValueChange={set('dark')} />
          <LabeledSlider label="Extra light" value={Number((u.radiation - LIGHT).toFixed(3))} min={0} max={1} step={0.01} displayValue={fmt(u.radiation - LIGHT, 2)} onValueChange={(v) => set('radiation')(LIGHT + v)} />
          <LabeledSlider label="Dark energy today: w_{0}" aria-label="w0" value={u.w0} min={-2} max={0.3} step={0.01} displayValue={fmt(u.w0, 2)} onValueChange={set('w0')} />
          <LabeledSlider label="How it changed: w_{a}" aria-label="wa" value={u.wa} min={-2} max={1} step={0.01} displayValue={fmt(u.wa, 2)} onValueChange={set('wa')} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={h.beginning === 'bang' ? `${fmt(h.age * G, 1)} bn years` : 'no bang'} label="age today" />
          <DemoStat value={h.ending === 'forever' ? 'no end' : `${fmt(h.left * G, 1)} bn years`} label={h.ending === 'crunch' ? 'until the crunch' : h.ending === 'rip' ? 'until the rip' : 'it grows for ever'} />
          <DemoStat value={Math.abs(total - 1) < 0.005 ? 'flat' : total > 1 ? 'like a sphere' : 'like a saddle'} label="shape of space" />
          <DemoStat value={Number.isFinite(seen) ? `${fmt(seen, 0)} bn ly` : '—'} label="radius visible at the moment shown" />
        </div>
        <Callout>
          {h.beginning === 'bounce' ? <><strong>Bounce.</strong> There was no Big Bang. This universe came in from a large size, shrank to {fmt(Math.min(...life.a), 2)} of today’s distances, and dark energy turned it round.</> : h.beginning === 'long ago' ? <><strong>No beginning in sight.</strong> Going back in time it keeps shrinking and never gets to zero within the time followed here.</> : <><strong>Bang.</strong> {fmt(h.age * G, 1)} billion years ago all distances were zero, as far as these equations go.</>}{' '}
          {h.ending === 'crunch' ? <>The expansion will stop and reverse, and it all ends in {fmt(h.left * G, 0)} billion years as hot and dense as it can get.</> : h.ending === 'rip' ? <>Its dark energy becomes denser as space grows, and pulls everything apart in {fmt(h.left * G, 0)} billion years: first clusters, then galaxies, planets and atoms.</> : Number.isFinite(reach) ? <>It will expand for ever, faster and faster, and there is a horizon beyond which nothing that happens now will ever be seen from the middle.</> : <>It will expand for ever and keep slowing down. Every galaxy will come into view if you wait long enough.</>}
          {preset === 'loiter' ? ' In between it stood almost still for billions of years, when matter’s pull and dark energy’s push were nearly equal.' : ''}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Amounts are shares of the critical density today, and distances grow at 67.4 km/s/Mpc today in every universe. Pressure over density of dark energy is w = w<sub>0</sub> + w<sub>a</sub>(1 − a). The picture of a patch ignores the curvature of space.</p>
      </DemoControls>
    </DemoFrame>
  );
}

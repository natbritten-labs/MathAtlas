'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { cabinLight, lightDrop } from '@/lib/relativity/cabin';
import { withMath } from '@/components/shared/MathText';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, sci, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const W = 1.6;
const H = 1;
const Y0 = 0.62;
const PLACES = { earth: ['the Earth', 9.81], sun: ['the Sun’s surface', 274], dwarf: ['a white dwarf', 3e6], neutron: ['a neutron star', 1.8e12] } as const;
/** 1.5 × 10^{−9} m, 2 mm: a length as it is said. */
const metres = (v: number) => (v >= 1e-4 ? `${fmt(v * 1000, 1)} mm` : `${sci(v)} m`);

/** Fire light across a cabin. If the cabin is pushed, light falls; if the cabin falls, it goes straight. */
export function FallingLightBeam() {
  const box = useRef<HTMLDivElement>(null);
  const [a, setA] = useState(0.45);
  const [angle, setAngle] = useState(0);
  const [cabin, setCabin] = useState<'pushed' | 'falling'>('pushed');
  const [place, setPlace] = useState<keyof typeof PLACES>('earth');
  const [q, setQ] = useState(0.7);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setQ((v) => (v > 1.25 ? 0 : v + 0.45 * dt)), running, box);
  const pushed = cabin === 'pushed';
  const path = cabinLight(Y0, angle, pushed ? a : 0, W);
  const visible = path.filter((p) => p.y >= 0 && p.y <= H);
  const last = path.findIndex((p) => p.y < 0 || p.y > H);
  const landed = last < 0 ? path[path.length - 1] : path[Math.max(0, last - 1)];
  const target = Y0;
  const hit = last < 0 && Math.abs(landed.y - target) < 0.025;
  const upto = Math.min(1, q);
  const shown = visible.slice(0, Math.max(1, Math.round(upto * path.length)));
  const [name, g] = PLACES[place];
  const geo = (w: number, h: number) => {
    const u = Math.min((w - 40) / W, (h - 60) / (H * 1.02));
    return { u, X: (x: number) => (w - W * u) / 2 + x * u, Y: (y: number) => (h + H * u) / 2 - y * u };
  };
  const setAim = (v: number) => setAngle(clamp(Math.round(v * 1000) / 1000, -0.35, 0.75));

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Inside the cabin" tone={INK.mover}>
            <Stage
              label="The path of the light, for those inside"
              height={() => 310}
              draw={(ctx, w, h) => {
                const { u, X, Y } = geo(w, h);
                ctx.fillStyle = INK.moverSoft;
                ctx.globalAlpha = 0.4;
                ctx.fillRect(X(0), Y(H), W * u, H * u);
                ctx.globalAlpha = 1;
                ctx.strokeStyle = INK.mover;
                ctx.lineWidth = 3;
                ctx.strokeRect(X(0), Y(H), W * u, H * u);
                // The straight line that was aimed along.
                line(ctx, X(0), Y(Y0), X(W), Y(Y0 + W * Math.tan(angle)), 'rgba(148,163,184,0.7)', 1.4, [5, 5]);
                for (const r of [15, 10, 5]) disc(ctx, X(W), Y(target), r, r === 10 ? INK.background : INK.data);
                polyline(ctx, shown.map((p) => [X(p.x), Y(p.y)]), INK.light, 3.2);
                const tip = shown[shown.length - 1];
                disc(ctx, X(tip.x), Y(tip.y), 5.5, INK.light);
                disc(ctx, X(0), Y(Y0), 5, INK.event);
                if (pushed) arrow(ctx, X(0.35), Y(0.12), X(0.35), Y(0.12) + 0.04 * u + 30 * a, INK.mass, 3);
                label(ctx, pushed ? 'weight' : 'weightless', X(0.35) + 12, Y(0.06), pushed ? INK.mass : INK.dim, 'left', SMALL);
              }}
              overlay={(w, h) => {
                const { u, X, Y } = geo(w, h);
                const R = 0.42 * u;
                return <Grip x={X(0) + R * Math.cos(angle)} y={Y(Y0) - R * Math.sin(angle)} colour={INK.event} name="Aim of the lamp" value={`${fmt((angle * 180) / Math.PI, 1)} degrees above level`} onMove={(x, y) => setAim(Math.atan2(Y(Y0) - y, Math.max(1, x - X(0))))} onNudge={(d, e) => setAim(angle + 0.01 * (d + e))} />;
              }}
            />
          </Panel>
          <Panel title="For someone floating free outside" tone={INK.home}>
            <Stage
              label="The same light, straight, while the cabin moves"
              height={() => 310}
              draw={(ctx, w, h) => {
                const { u: u0 } = geo(w, h);
                const rise = pushed ? cabinRise(a, W / Math.cos(angle)) : 0;
                const u = Math.min(u0, (h - 40) / (H + rise + 0.05));
                const X = (x: number) => (w - W * u) / 2 + x * u;
                const base = h - 22;
                const Y = (y: number) => base - y * u;
                const n = 5;
                for (let k = 0; k <= n; k++) {
                  const s = (k / n) * upto;
                  if (k < n && !pushed) continue;
                  const lift = pushed ? cabinRise(a, (s * W) / Math.cos(angle)) : 0;
                  ctx.strokeStyle = k === n ? INK.mover : 'rgba(232,121,249,0.28)';
                  ctx.lineWidth = k === n ? 2.5 : 1.2;
                  ctx.strokeRect(X(0), Y(H + lift), W * u, H * u);
                  if (k === n) disc(ctx, X(W), Y(target + lift), 7, INK.data);
                }
                const tip = Math.min(1, last < 0 ? 1 : last / path.length);
                const s = Math.min(upto, tip) * W;
                line(ctx, X(0), Y(Y0), X(s), Y(Y0 + s * Math.tan(angle)), INK.light, 3.2);
                disc(ctx, X(s), Y(Y0 + s * Math.tan(angle)), 5.5, INK.light);
                disc(ctx, X(0), Y(Y0), 5, INK.event);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>light</Key>
          <Key colour={INK.old} dashed>the way it was aimed</Key>
          <Key colour={INK.data} dot>target, level with the lamp</Key>
        </Legend>
        <OptionGroup aria-label="The cabin" value={cabin} onValueChange={(v) => { setCabin(v); setQ(0); }} options={[{ value: 'pushed', label: 'Pushed by an engine, or standing on a planet' }, { value: 'falling', label: 'Falling freely' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Push, in units of c² per cabin height" value={a} min={0} max={0.8} step={0.01} displayValue={fmt(a, 2)} onValueChange={setA} />
          <LabeledSlider label="Aim above the level" value={angle} min={-0.35} max={0.75} step={0.001} displayValue={`${fmt((angle * 180) / Math.PI, 1)}°`} onValueChange={setAngle} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => setAngle(0)}>Aim level</ActionButton>
        </div>
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Drop of a level beam across a real room 10 metres wide, at</p>
          <OptionGroup aria-label="Place" value={place} onValueChange={setPlace} options={[{ value: 'earth', label: 'Earth' }, { value: 'sun', label: 'Sun' }, { value: 'dwarf', label: 'White dwarf' }, { value: 'neutron', label: 'Neutron star' }]} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={withMath(metres(lightDrop(g, 10)))} label={`at ${name}`} />
          <DemoStat value={hit ? 'on target' : last >= 0 ? (landed.y < H / 2 ? 'floor' : 'ceiling') : `${fmt(Math.abs(100 * (landed.y - target)), 0)}% ${landed.y < target ? 'low' : 'high'}`} label="where the light lands" alarming={!hit} />
        </div>
        <Callout>
          {!pushed ? (
            <>In free fall the light goes exactly where it is aimed{Math.abs(angle) < 0.004 ? '' : ', so aim level to hit the target'}. For those inside there is no gravity, and light has no reason to bend.</>
          ) : a < 0.01 ? (
            <>No push, no weight, no bending. Turn the push up.</>
          ) : hit ? (
            <>Hit. You had to aim {fmt((angle * 180) / Math.PI, 1)}° above the target, as an archer does. From outside, the light went straight to the place where the target was going to be.</>
          ) : (
            <>
              The light takes a moment to cross, and in that moment the cabin gathers speed. Inside, the beam curves downwards. If standing on a planet cannot be told from this, light must fall there too. {landed.y < target ? 'Aim higher' : 'You aimed too high: aim lower'} to hit the target.
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
/** Rise of a cabin floor pushed at a (c = 1) for time t, for someone who stayed behind. */
const cabinRise = (a: number, t: number) => (a < 1e-6 ? 0 : (Math.sqrt(1 + (a * t) ** 2) - 1) / a);

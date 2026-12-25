'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ECHOES, echoGeometry } from '@/lib/relativity/experiments';
import { C } from '@/lib/relativity/constants';
import { shapiroDelay } from '@/lib/relativity/gravity';
import { Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

type Id = (typeof ECHOES)[number]['id'];
const SPAN = 60;
/** Bounce radar off a planet on the far side of the Sun. */
export function ShapiroTimeDelay() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Id>('venus');
  const [day, setDay] = useState(-14);
  const [space, setSpace] = useState(0);
  const [q, setQ] = useState(0.4);
  const [running, setRunning] = useRunning();
  const target = ECHOES.find((e) => e.id === id)!;
  useSimLoop((dt) => {
    setQ((v) => (v + 0.42 * dt) % 1.12);
    setDay((d) => (d > SPAN ? -SPAN : d + 5 * dt));
  }, running, box);
  const delay = (d: number, s = space) => {
    const g = echoGeometry(target, d);
    return ((1 + s) / 2) * shapiroDelay(1, target.a, g.pass) * 1e6;
  };
  const plot = (w: number, h: number) => makePlot(w, h, [-SPAN, SPAN], [0, 320], { left: 42, right: 12, top: 28, bottom: 40 });
  // Einstein's amount clicks into place.
  const bend = (s: number) => setSpace(Math.abs(s - 1) < 0.03 ? 1 : clamp(s, 0, 1.5));
  const g = echoGeometry(target, day);
  const now = delay(day);
  const path = Math.hypot(g.body[0] - g.earth[0], g.body[1] - g.earth[1]);
  const trip = (2 * path * 499.005) / 60;
  const exact = Math.abs(space - 1) < 0.015;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="From above: the signal out and back">
            <Stage
              label="Radar pulse passing the Sun on its way to the planet and back"
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                // Large orbits are squeezed in, by the square root of the distance.
                const R = Math.min(w, h) / 2 - 18;
                const k = R / Math.sqrt(Math.max(1, target.a));
                const at = ([x, y]: readonly [number, number]): [number, number] => {
                  const r = Math.hypot(x, y);
                  const s = r ? (k * Math.sqrt(r)) / r : 0;
                  return [w / 2 + x * s, h / 2 - y * s];
                };
                for (const r of [1, target.a]) {
                  ctx.strokeStyle = r === 1 ? INK.homeSoft : INK.moverSoft;
                  ctx.lineWidth = 1.2;
                  ctx.beginPath();
                  ctx.arc(w / 2, h / 2, k * Math.sqrt(r), 0, 2 * Math.PI);
                  ctx.stroke();
                }
                const glow = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, 50);
                glow.addColorStop(0, 'rgba(251,146,60,0.7)');
                glow.addColorStop(1, 'rgba(251,146,60,0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, h);
                const [E, P] = [at(g.earth), at(g.body)];
                // The straight ray, drawn past the edge of the Sun's disc.
                const mid: [number, number] = [w / 2, h / 2];
                const n = Math.hypot(P[0] - E[0], P[1] - E[1]) || 1;
                const side = [-(P[1] - E[1]) / n, (P[0] - E[0]) / n];
                const off = (mid[0] - E[0]) * side[0] + (mid[1] - E[1]) * side[1];
                const clear = Math.abs(off) < 12 ? (off < 0 ? 12 + off : -(12 - off)) : 0;
                const ray = Array.from({ length: 41 }, (_, i) => {
                  const f = i / 40;
                  const bulge = clear * Math.sin(Math.PI * f) ** 2;
                  return [E[0] + (P[0] - E[0]) * f + side[0] * bulge, E[1] + (P[1] - E[1]) * f + side[1] * bulge] as [number, number];
                });
                polyline(ctx, ray, INK.lightSoft, 1.6);
                const f = Math.min(1, q);
                const along = f < 0.5 ? 2 * f : 2 - 2 * f;
                const i = Math.min(39, Math.floor(along * 40));
                const u = along * 40 - i;
                // The same signal without the Sun's gravity: a little ahead all the way.
                const early = Math.min(1, f + 0.0006 * now);
                const ghost = Math.min(39.999, (early < 0.5 ? 2 * early : 2 - 2 * early) * 40);
                const [gi, gu] = [Math.floor(ghost), ghost % 1];
                disc(ctx, ray[gi][0] + gu * (ray[gi + 1][0] - ray[gi][0]), ray[gi][1] + gu * (ray[gi + 1][1] - ray[gi][1]), 5, 'rgba(148,163,184,0.75)');
                disc(ctx, ray[i][0] + u * (ray[i + 1][0] - ray[i][0]), ray[i][1] + u * (ray[i + 1][1] - ray[i][1]), 5, INK.light);
                disc(ctx, w / 2, h / 2, 8, INK.mass);
                disc(ctx, ...E, 6, INK.home);
                disc(ctx, ...P, 6, INK.mover);
                label(ctx, 'Earth', E[0] + 10, clamp(E[1] - 12, 12, h - 8), INK.home, E[0] > w - 60 ? 'right' : 'left', SMALL);
                label(ctx, target.name, clamp(P[0], 8, w - 60), clamp(P[1] - 14, 12, h - 8), INK.mover, 'left', SMALL);
              }}
            />
          </Panel>
          <Panel title="How late the echo comes. Drag the ring." tone={INK.light}>
            <Stage
              label="Extra delay in microseconds against days from alignment"
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const p = plot(w, h);
                label(ctx, 'microseconds late', 8, 13, INK.dim, 'left', SMALL);
                for (const v of [0, 100, 200, 300]) {
                  line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                  label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
                }
                for (const d of [-40, -20, 0, 20, 40]) label(ctx, d === 0 ? '0' : d > 0 ? `+${d}` : `−${-d}`, p.x(d), p.top + p.height + 12, INK.dim, 'center', SMALL);
                label(ctx, 'days from the day they line up', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
                const curve = (s: number) => Array.from({ length: 241 }, (_, i) => {
                  const d = -SPAN + i * 0.5;
                  return [p.x(d), p.y(delay(d, s))] as [number, number];
                });
                polyline(ctx, curve(1), INK.exact, 1.8, [5, 4]);
                polyline(ctx, curve(space), INK.light, 2.6);
              }}
              overlay={(w, h) => {
                const p = plot(w, h);
                return (
                  <Grip
                    x={p.x(day)}
                    y={p.y(now)}
                    colour={exact ? INK.exact : INK.light}
                    size={18}
                    name="Day and lateness of the echo"
                    value={`day ${fmt(day, 1)}, ${fmt(now, 0)} microseconds late`}
                    onMove={(x, y) => {
                      const d = clamp(p.xInv(x), -SPAN, SPAN);
                      const late = ((p.top + p.height - y) / p.height) * 320;
                      setRunning(false);
                      setDay(d);
                      bend((2 * late) / delay(d, 1) - 1);
                    }}
                    onNudge={(a, b) => { setRunning(false); setDay(clamp(day + a, -SPAN, SPAN)); setSpace(clamp(space + 0.02 * b, 0, 1.5)); }}
                  />
                );
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>signal, and your delay</Key>
          <Key colour={INK.old} dot>the same signal if the Sun did not slow it, its lead greatly exaggerated</Key>
          <Key colour={INK.exact} dashed>Einstein, and what is measured</Key>
        </Legend>
        <OptionGroup aria-label="Target" value={id} onValueChange={setId} options={ECHOES.map((e) => ({ value: e.id, label: e.name }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Day" value={day} min={-SPAN} max={SPAN} step={0.1} displayValue={`${day < 0 ? '−' : '+'}${fmt(Math.abs(day), 1)}`} onValueChange={(v) => { setRunning(false); setDay(v); }} />
          <LabeledSlider label="Curved space: none at 0, Einstein’s at 1" value={space} min={0} max={1.5} step={0.01} displayValue={fmt(space, 2)} onValueChange={setSpace} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { setRunning(false); setDay(0); }}>Line them up</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(now, 0)} μs`} label={`late, on a trip of ${fmt(trip, 0)} minutes`} />
          <DemoStat value={`${fmt((now * C) / 1e9, 0)} km`} label="as if the way were longer by" />
        </div>
        <Callout>
          {exact ? (
            id === 'cassini' ? (
              <>That fits. In June 2002 radio signals to and from the Cassini spacecraft passed 1.6 solar radii from the Sun’s centre, and gave a share of curved space of 1.00002, give or take 0.00002.</>
            ) : (
              <>That fits. Irwin Shapiro proposed this test in 1964. The first radar echoes from Mercury and Venus agreed to within about a fifth, and by 1971 to a twentieth.</>
            )
          ) : space < 0.05 ? (
            <>With curved time alone, the signal is late, but only by half of what is measured. Pull the ring up, adding curved space, until the two curves agree.</>
          ) : (
            <>Your echo is {space < 1 ? 'not late enough' : 'too late'}. {Math.abs(day) > 20 ? 'Move closer to the day they line up, where the difference shows best.' : `The measured delay today would be ${fmt(delay(day, 1), 0)} μs.`}</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}

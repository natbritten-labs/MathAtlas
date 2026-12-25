'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { R_EARTH } from '@/lib/relativity/constants';
import { EARTH_SPIN, HAFELE_KEATING, roundTheWorldGain } from '@/lib/relativity/experiments';
import { arrow, Callout, clamp, disc, drawClock, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const signed = (v: number) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v), 0)}`;
/** Fly a clock round the world, with the Earth's turning or against it. */
export function HafeleKeatingDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [way, setWay] = useState<'east' | 'west'>('west');
  const [kmh, setKmh] = useState(830);
  const [alt, setAlt] = useState(9.2);
  const [lat, setLat] = useState(30);
  const [t, setT] = useState(0.62);
  const [running] = useRunning();
  useSimLoop((dt) => setT((v) => (v > 1.25 ? 0 : v + 0.09 * dt)), running, box);
  const sign = way === 'east' ? 1 : -1;
  const flight = { speed: (sign * kmh) / 3.6, altitude: alt * 1000, latitude: lat };
  const g = roundTheWorldGain(flight);
  const real = HAFELE_KEATING[way];
  const f = Math.min(1, t);
  const rows = useMemo(() => [['height', g.height, INK.mass, real.height], ['motion', g.motion, INK.home, real.motion], ['both', g.total, INK.mover, real.predicted]] as const, [g.height, g.motion, g.total, real]);
  const ground = EARTH_SPIN * R_EARTH * Math.cos((lat * Math.PI) / 180) * 3.6;
  const air = ground + sign * kmh;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Seen from above the North Pole, by someone who does not turn with the Earth">
            <Stage
              label="An aeroplane circling the turning Earth"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) * 0.33;
                const [cx, cy] = [w / 2, h / 2];
                const at = (a: number, r: number): [number, number] => [cx + r * Math.cos(a), cy - r * Math.sin(a)];
                const turned = (2 * Math.PI * g.hours * f) / 23.934;
                disc(ctx, cx, cy, R, '#0c3b57');
                for (let k = 0; k < 12; k++) line(ctx, cx, cy, ...at(turned + (k * Math.PI) / 6, R), 'rgba(125,211,252,0.22)');
                for (const q of [0.33, 0.66]) {
                  ctx.strokeStyle = 'rgba(125,211,252,0.22)';
                  ctx.beginPath();
                  ctx.arc(cx, cy, R * q, 0, 2 * Math.PI);
                  ctx.stroke();
                }
                const home = Math.PI / 2 + turned;
                const plane = home + sign * 2 * Math.PI * f;
                const track = Array.from({ length: 121 }, (_, i) => {
                  const q = (f * i) / 120;
                  return at(Math.PI / 2 + (2 * Math.PI * g.hours * q) / 23.934 + sign * 2 * Math.PI * q, R * (1.13 + 0.05 * q));
                });
                polyline(ctx, track, INK.moverSoft, 3);
                disc(ctx, ...at(home, R), 5, INK.home);
                drawClock(ctx, ...at(home, R * 0.74), 14, f * 3, INK.home);
                const p = at(plane, R * (1.13 + 0.05 * f));
                drawClock(ctx, ...p, 14, f * 3 + clamp(g.total / 1400, -0.45, 0.45) * f, INK.mover);
                const d = Math.sign(air) || 1;
                const nose = at(plane + d * 0.34, R * 1.3);
                if (Math.abs(air) > 30) arrow(ctx, ...at(plane + d * 0.16, R * 1.3), ...nose, INK.mover, 2);
                arrow(ctx, ...at(home + 0.12, R * 0.92), ...at(home + 0.42, R * 0.92), INK.home, 2);
              }}
            />
          </Panel>
          <Panel title="Gained on the clock at home, in nanoseconds" tone={INK.mover}>
            <Stage
              label="Gain from height, from motion and in total, with the measurement of 1971"
              height={(w) => clamp(w * 0.85, 290, 380)}
              draw={(ctx, w, h) => {
                const p = makePlot(w, h, [-400, 400], [0, 4], { left: 12, right: 12, top: 16, bottom: 28 });
                for (const v of [-400, -200, 0, 200, 400]) {
                  line(ctx, p.x(v), p.top, p.x(v), p.top + p.height, v ? INK.grid : INK.axis);
                  label(ctx, v === 0 ? '0' : signed(v), clamp(p.x(v), 22, w - 22), p.top + p.height + 13, INK.dim, 'center', SMALL);
                }
                rows.forEach(([name, v, colour], i) => {
                  const y = p.y(3.35 - i);
                  const x = p.x(clamp(v * f, -400, 400));
                  ctx.fillStyle = colour;
                  ctx.globalAlpha = 0.75;
                  ctx.fillRect(Math.min(p.x(0), x), y - 11, Math.abs(x - p.x(0)), 22);
                  ctx.globalAlpha = 1;
                  label(ctx, `${name}: ${signed(v * f)}`, p.x(0) + (v < 0 ? 8 : -8), y, INK.text, v < 0 ? 'left' : 'right', SMALL);
                });
                const y = p.y(0.35);
                const [m, e] = real.observed;
                line(ctx, p.x(m - e), y, p.x(m + e), y, INK.data, 3);
                disc(ctx, p.x(m), y, 5.5, INK.data);
                label(ctx, `measured in 1971: ${signed(m)} ± ${e}`, m < 0 ? p.x(m) + 12 : p.x(m) - 14, y, INK.data, m < 0 ? 'left' : 'right', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home} dot>clock left at home</Key>
          <Key colour={INK.mover} dot>clock that flies</Key>
          <Key colour={INK.data} dot>measured</Key>
        </Legend>
        <OptionGroup aria-label="Direction" value={way} onValueChange={(v) => { setWay(v); setT(running ? 0 : 1); }} options={[{ value: 'east', label: 'Fly east' }, { value: 'west', label: 'Fly west' }]} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Ground speed" value={kmh} min={300} max={2200} step={10} displayValue={`${kmh} km/h`} onValueChange={setKmh} />
          <LabeledSlider label="Altitude" value={alt} min={0} max={18} step={0.1} displayValue={`${fmt(alt, 1)} km`} onValueChange={setAlt} />
          <LabeledSlider label="Latitude" value={lat} min={0} max={60} step={1} displayValue={`${lat}°`} onValueChange={setLat} />
        </div>
        <ActionButton onClick={() => { setKmh(830); setAlt(9.2); setLat(30); }}>Roughly the flights of 1971</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${signed(g.total)} ns`} label={`after ${fmt(g.hours, 0)} hours in the air`} />
          <DemoStat value={`${fmt(Math.abs(air), 0)} km/h`} label={air >= 0 ? 'true speed, still eastwards' : 'true speed, westwards'} />
        </div>
        <Callout>
          {way === 'east' ? (
            <>Flying east, the plane’s speed adds to the Earth’s, so the clock moves {fmt(air - ground, 0)} km/h faster than the one at home, and that costs it {fmt(Math.abs(g.motion), 0)} ns. Height gives {fmt(g.height, 0)} ns back. {g.total < 0 ? 'It comes home younger.' : 'On this flight height wins, and it comes home older.'}</>
          ) : air > 0 ? (
            <>Flying west, the plane undoes part of the Earth’s turning. Seen from above the pole it still drifts east, only more slowly than the airport does. So the clock at home is the fast traveller, and the one in the plane gains {alt > 0 ? 'twice: from height and from motion' : 'from motion alone, with no height to help'}.</>
          ) : (
            <>At this speed the plane beats the Earth’s rotation and really moves west. {g.motion < 0 ? 'It is now the faster traveller of the two, and motion costs it time.' : 'It is still slower than the airport, so motion gains it time.'}</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Measured: J. C. Hafele and R. E. Keating, Science 177 (1972), 166 and 168. They took four caesium clocks on ordinary airliners with many stops, so your steady flight matches theirs only roughly. From the real flight logs they predicted {signed(real.predicted[0])} ± {real.predicted[1]} ns for this direction.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

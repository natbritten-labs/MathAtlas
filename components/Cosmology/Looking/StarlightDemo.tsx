'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { NEAR_STARS } from '@/lib/cosmology/data/near-stars';
import { LY } from '@/lib/cosmology/universe';
import { BOLD, Callout, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, PlayButtons, Stage, tags, useRunning, useSimLoop } from '../shared/kit';

const RAD = Math.PI / 180;
const STARS = NEAR_STARS.map(([ra, dec, parallax, error, magnitude, colour, name]) => {
  const d = (1000 / parallax) * LY;
  return { x: d * Math.cos(dec * RAD) * Math.cos(ra * RAD), y: d * Math.cos(dec * RAD) * Math.sin(ra * RAD), z: d * Math.sin(dec * RAD), d, error: (d * error) / parallax, magnitude, colour, name };
}).sort((a, b) => a.d - b.d);
const tint = (bv: number) => (bv < 0.1 ? '#bfd4ff' : bv < 0.45 ? '#f1f5ff' : bv < 0.9 ? '#fff3cf' : bv < 1.3 ? '#ffd9a0' : '#ffb98a');

/** The stars whose light left in a chosen year, and those our own news has reached. */
export function StarlightDemo() {
  const [today] = useState(() => new Date().getFullYear() + new Date().getMonth() / 12);
  const thisYear = Math.floor(today);
  const [year, setYear] = useState(1990);
  const [turn, setTurn] = useState(0.7);
  const [tilt, setTilt] = useState(0.45);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTurn((v) => (v + dt * 0.12) % (2 * Math.PI)), running, box);
  const radius = Math.max(0, today - year - 0.5);
  const reached = STARS.filter((s) => s.d < radius).length;
  const named = useMemo(() => {
    const c = STARS.filter((s) => s.name).map((s) => ({ s, off: Math.abs(s.d - radius) })).sort((a, b) => a.off - b.off);
    return c[0];
  }, [radius]);
  const star = named.s;
  const left = today - star.d;
  const good = named.off < Math.max(1.5, star.error * 1.5);
  // Zoomed so that the ball of light stays easy to see.
  const wide = clamp(radius * 1.7, 24, 172);

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage<{ t: number; l: number; x: number; y: number }>
          label={`The stars around the Sun, with a sphere ${Math.round(radius)} light years in radius`}
          height={(w) => clamp(w * 0.8, 330, 520)}
          pointer={{
            start: (x, y) => {
              setRunning(false);
              return { t: turn, l: tilt, x, y };
            },
            move: (x, y, s) => {
              setTurn(s.t + (x - s.x) * 0.008);
              setTilt(clamp(s.l + (y - s.y) * 0.006, -1.4, 1.4));
            },
          }}
          onKeyDown={(e) => {
            const d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
            if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            setTurn((v) => v + d[0]);
            setTilt((v) => clamp(v + d[1], -1.4, 1.4));
          }}
          draw={(ctx, w, h) => {
            const k = (Math.min(w, h) / 2 - 8) / wide;
            const [cx, cy] = [w / 2, h / 2];
            const [ct, st, cl, sl] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
            const view = (x: number, y: number, z: number) => {
              const a = x * ct - y * st;
              const b = x * st + y * ct;
              const depth = b * cl - z * sl;
              const m = 1 / (1 + depth / (4 * wide + 20));
              return [cx + a * k * m, cy - (b * sl + z * cl) * k * m, depth] as const;
            };
            const R = radius * k;
            if (R > 0.5) {
              const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
              g.addColorStop(0, 'rgba(253, 224, 71, 0.02)');
              g.addColorStop(0.85, 'rgba(253, 224, 71, 0.07)');
              g.addColorStop(1, 'rgba(253, 224, 71, 0.2)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(cx, cy, R, 0, 2 * Math.PI);
              ctx.fill();
              ctx.strokeStyle = INK.light;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }
            const seen = STARS.map((s) => ({ s, p: view(s.x, s.y, s.z) })).filter(({ p }) => p[2] > -3 * wide).sort((a, b) => b.p[2] - a.p[2]);
            for (const { s, p } of seen) {
              const inside = s.d < radius;
              ctx.globalAlpha = inside ? 1 : 0.5;
              disc(ctx, p[0], p[1], clamp(3.6 - 0.55 * s.magnitude, 1.1, 5) * clamp(1 - p[2] / (5 * wide), 0.4, 1.8), inside ? tint(s.colour) : '#64748b');
              ctx.globalAlpha = 1;
            }
            const p = view(star.x, star.y, star.z);
            ctx.strokeStyle = INK.model;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p[0], p[1], 9, 0, 2 * Math.PI);
            ctx.stroke();
            const tag = tags(ctx, w);
            tag(star.name!, p[0], p[1] - 18, INK.model, 'center', BOLD);
            disc(ctx, cx, cy, 4, INK.light);
            tag('Sun', cx + 8, cy + 10, INK.light);
            for (const { s, p: q } of [...seen].sort((a, b) => a.s.magnitude - b.s.magnitude)) if (s.name && s !== star && s.d < radius) tag(s.name, q[0] + 7, q[1] - 7);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>light that left the Sun in {year}</Key>
          <Key colour={INK.model}>star whose light set out about then</Key>
        </Legend>
        <LabeledSlider label="A year that matters to you" value={year} min={thisYear - 150} max={thisYear - 1} step={1} displayValue={String(year)} onValueChange={setYear} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={star.name} label="look for this one tonight, if it rises where you live" />
          <DemoStat value={`${fmt(star.d, 1)} ± ${fmt(Math.max(0.1, star.error), 1)}`} label="light years away" />
          <DemoStat value={`${reached} of ${STARS.length}`} label="of these stars could have seen the Earth of that year" />
        </div>
        <Callout>
          {good ? <>The light of {star.name} that enters your eye tonight left the star in about {Math.floor(left)}. Nothing has touched it since.</> : <>No named star here is quite right for {year}. The nearest match is {star.name}, whose light left in about {Math.floor(left)}.</>}{' '}
          It works both ways: news of {year} travels outwards at the speed of light, and {reached === 0 ? 'has not reached any of these stars yet.' : `has passed ${reached === 1 ? 'one' : reached} of these ${STARS.length} stars.`}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Drag to turn the map. These are {STARS.length} real stars within 163 light years, bright enough to see without a telescope, at the distances measured by ESA’s Hipparcos satellite (F. van Leeuwen, 2007).</p>
      </DemoControls>
    </DemoFrame>
  );
}

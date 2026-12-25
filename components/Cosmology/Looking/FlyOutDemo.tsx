'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { coordinate, placeAt, STOPS, type Stop } from '@/lib/cosmology/journey';
import { gaussians } from '@/lib/cosmology/nbody';
import { OURS, timeline } from '@/lib/cosmology/universe';
import { BOLD, Callout, clamp, fmt, INK, label, LabeledSlider, line, PlayButtons, SMALL, Stage, tags, useRunning, useSimLoop, years } from '../shared/kit';

const T = timeline(OURS)!;
const WHERE = STOPS.map((s) => coordinate(T, s));
const FIRST = WHERE[0] - 0.15;
const LAST = WHERE[WHERE.length - 1];
/** How far ahead, in the flight's coordinate, things come into view. */
const SIGHT = 2.2;
const SPECKS = (() => {
  const g = gaussians(8);
  return Array.from({ length: 900 }, (_, i) => {
    const angle = g() * 7;
    return { x: Math.cos(angle) * (0.15 + 1.6 * ((i * 0.7548777) % 1)), y: Math.sin(angle) * (0.15 + 1.6 * ((i * 0.7548777) % 1)), at: ((i * 0.61803399) % 1) * SIGHT, size: 0.6 + Math.abs(g()) * 0.7, turn: g(), warm: g() };
  });
})();
/** The colour of white light after its waves have been stretched 1 + z times, as a picture of the idea. */
const reddened = (z: number, warm: number): [number, number, number] => {
  const k = Math.min(1, Math.log10(1 + z) * 1.25);
  return [255, Math.round(clamp(236 - 26 * Math.max(0, warm) - 170 * k, 40, 255)), Math.round(clamp(225 - 60 * Math.max(0, warm) + 25 * Math.min(0, warm) - 215 * k, 20, 255))];
};
const rgba = (c: readonly number[], a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${clamp(a, 0, 1)})`;

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: readonly number[], a: number) {
  if (!(r > 0.2)) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a));
  g.addColorStop(0.35, rgba(c, a * 0.45));
  g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
/** A two-armed spiral of dots, tilted. */
function spiral(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: readonly number[], a: number, tilt: number, turn: number) {
  glow(ctx, x, y, r * 0.55, c, a);
  const n = Math.round(clamp(r * 5, 20, 420));
  const [ct, st] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i < n; i++) {
    const s = Math.sqrt((i + 0.5) / n);
    const q = 5.2 * s + (i % 2) * Math.PI + 0.5 * Math.sin(i * 12.9898);
    const px = r * s * Math.cos(q) * (1 + 0.1 * Math.sin(i * 7.7));
    const py = r * s * Math.sin(q) * tilt;
    ctx.fillStyle = rgba(c, a * (1.05 - 0.75 * s));
    const d = Math.max(0.7, r / 70);
    ctx.fillRect(x + px * ct - py * st, y + px * st + py * ct, d, d);
  }
}
function paintStop(ctx: CanvasRenderingContext2D, s: Stop, x: number, y: number, r: number, alpha: number, z: number, i: number) {
  const c = reddened(z, 0);
  const ball = (light: string, darkSide: string) => {
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, light);
    g.addColorStop(1, darkSide);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  ctx.save();
  if (s.kind === 'moon') {
    ball('#e2e8f0', '#475569');
    ctx.fillStyle = 'rgba(71, 85, 105, 0.5)';
    for (const [a, b, q] of [[-0.3, -0.2, 0.2], [0.25, 0.1, 0.26], [-0.1, 0.45, 0.16], [0.4, -0.45, 0.12], [-0.55, 0.2, 0.1]]) {
      ctx.beginPath();
      ctx.arc(x + a * r, y + b * r, q * r, 0, 2 * Math.PI);
      ctx.fill();
    }
  } else if (s.kind === 'planet') ball('#93c5fd', '#1e3a8a');
  else if (s.kind === 'sun' || s.kind === 'star') {
    glow(ctx, x, y, r * 3, i === 1 ? [255, 214, 120] : [205, 222, 255], alpha);
    ball('#ffffff', i === 1 ? '#fbbf24' : '#bfdbfe');
  } else if (s.kind === 'cloud') {
    for (let k = 0; k < 9; k++) glow(ctx, x + r * 0.9 * Math.cos(k * 2.4) * (0.3 + 0.08 * k), y + r * 0.7 * Math.sin(k * 2.4) * (0.3 + 0.08 * k), r * (0.9 - 0.05 * k), k % 3 ? [244, 114, 182] : [125, 170, 255], alpha * 0.32);
    for (let k = 0; k < 14; k++) glow(ctx, x + r * Math.cos(k * 2.4) * Math.sqrt(k / 14), y + r * 0.8 * Math.sin(k * 2.4) * Math.sqrt(k / 14), 3 + r * 0.05, [230, 240, 255], alpha);
  } else if (s.kind === 'centre') {
    glow(ctx, x, y, r * 1.6, [255, 224, 170], alpha);
    spiral(ctx, x, y, r * 1.9, [255, 226, 190], alpha, 0.32, -0.3);
  } else if (s.kind === 'galaxy') spiral(ctx, x, y, r * 1.5, c, alpha, i % 2 ? 0.42 : 0.7, 0.6 * i);
  else if (s.kind === 'cluster') for (let k = 0; k < 16; k++) {
    const q = Math.sqrt(k / 16) * r * 1.9;
    if (k % 3) glow(ctx, x + q * Math.cos(k * 2.4 + i), y + q * 0.8 * Math.sin(k * 2.4 + i), r * (0.42 - 0.012 * k), c, alpha);
    else spiral(ctx, x + q * Math.cos(k * 2.4 + i), y + q * 0.8 * Math.sin(k * 2.4 + i), r * (0.5 - 0.015 * k), c, alpha, 0.5, k);
  } else if (s.kind === 'quasar') {
    glow(ctx, x, y, r * 2.4, c, alpha);
    ctx.globalAlpha = alpha * 0.7;
    ctx.translate(x, y);
    ctx.rotate(-0.7);
    const g = ctx.createLinearGradient(0, 0, r * 3, 0);
    g.addColorStop(0, rgba(c, 0.9));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, -r * 0.07, r * 3, r * 0.14);
  } else if (s.kind === 'infant') {
    glow(ctx, x, y, r * 1.1, c, alpha);
    glow(ctx, x + r * 0.35, y - r * 0.2, r * 0.6, c, alpha);
  }
  ctx.restore();
}

/** Fly outwards from the Earth: farther is longer ago, and past a point the two part company. */
export function FlyOutDemo() {
  const [q, setQ] = useState(WHERE[9] - 0.3);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setQ((v) => {
      // Slower past the stops, faster in between.
      const near = Math.min(...WHERE.map((x) => Math.abs(x - 0.12 - v)));
      const next = v + dt * (0.12 + Math.min(0.75, near * 2));
      if (next >= LAST) {
        setRunning(false);
        return LAST;
      }
      return next;
    });
  }, running, box);
  const here = useMemo(() => placeAt(T, q), [q]);
  // The stop just ahead, or the one just reached.
  const next = Math.max(0, WHERE.findIndex((w) => w >= q - 0.12));
  const stop = STOPS[next];
  const at = useMemo(() => placeAt(T, WHERE[next]), [next]);
  const far = at.z > 0.02;
  const ly = (d: number) => {
    const v = d * 1e9;
    if (v < 1e-3) {
      const s = v * 3.15576e7;
      return s < 90 ? `${fmt(s, 1)} light seconds` : s < 5400 ? `${fmt(s / 60, 1)} light minutes` : `${fmt(s / 3600, 1)} light hours`;
    }
    return years(v).replace(/years$/, 'light years');
  };
  const beyond = here.z;

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`Flying outwards from the Earth, looking ahead. Next: ${stop.name}.`}
          height={(w) => clamp(w * 0.62, 330, 500)}
          onKeyDown={(e) => {
            const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key];
            if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            setRunning(false);
            setQ((v) => clamp(v + d, FIRST, LAST));
          }}
          draw={(ctx, w, h) => {
            const cx = w / 2;
            const cy = h * 0.46;
            const size = Math.min(w, h * 1.5);
            // The oldest light glows behind everything, faint from here and overwhelming when near.
            const fog = clamp(1 - (LAST - q) / 1.6, 0, 1);
            if (fog > 0) {
              const cells = 26;
              for (let i = 0; i < cells; i++)
                for (let j = 0; j < cells * 0.62; j++) {
                  const v = Math.sin(i * 1.7 + 3 * Math.sin(j * 0.9)) + Math.sin(j * 2.1 + 2 * Math.sin(i * 0.7)) + Math.sin(i * 0.6 - j * 1.1);
                  ctx.fillStyle = rgba([255, 150 + 18 * v, 60 + 20 * v], fog * fog * (0.5 + 0.07 * v));
                  ctx.fillRect((i * w) / cells, (j * h) / (cells * 0.62), w / cells + 1, h / (cells * 0.62) + 1);
                }
            }
            // Specks: stars near by, galaxies beyond the Milky Way, nothing between the first galaxies and the glow.
            for (const s of SPECKS) {
              const depth = (((s.at - q) % SIGHT) + SIGHT) % SIGHT;
              const where = q + depth;
              const place = where > 9 ? 10 ** ((where - 9.0) / 1.15) : 0;
              if (place > 26 || where < 0.3) continue;
              const k = 0.24 / (depth + 0.05);
              const x = cx + s.x * size * k;
              const y = cy + s.y * size * k;
              if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
              const alpha = Math.min(1, (SIGHT - depth) * 1.2, depth * 9) * (place > 9 ? 0.45 : 0.9);
              const c = reddened(place, s.warm);
              const r = clamp(s.size * k * 2.1, 0.7, 11);
              if (where < 4.9 || r < 1.6) {
                ctx.fillStyle = rgba(c, alpha);
                ctx.fillRect(x - r / 2, y - r / 2, r, r);
              } else {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(s.turn * 3);
                ctx.fillStyle = rgba(c, alpha * 0.5);
                ctx.beginPath();
                ctx.ellipse(0, 0, r * 1.5, r * 0.6, 0, 0, 2 * Math.PI);
                ctx.fill();
                ctx.fillStyle = rgba(c, alpha);
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.45, 0, 2 * Math.PI);
                ctx.fill();
                ctx.restore();
              }
            }
            // The stops, farthest first.
            const names: [string, number, number, boolean][] = [];
            for (let i = STOPS.length - 1; i >= 0; i--) {
              const depth = WHERE[i] - q;
              if (depth < -0.12 || depth > SIGHT || STOPS[i].kind === 'glow') continue;
              const k = 0.16 / (depth + 0.17);
              const side = i % 2 ? 1 : -1;
              // Each stop starts near the middle and slides past.
              const x = cx + side * size * 0.13 * k * (0.35 + 0.3 * (i % 3));
              const y = cy + ((i % 3) - 1) * size * 0.07 * k;
              const alpha = Math.min(1, (SIGHT - depth) * 1.6, (depth + 0.12) * 12);
              const r = size * 0.19 * k;
              paintStop(ctx, STOPS[i], x, y, r, alpha, placeAt(T, WHERE[i]).z, i);
              if (i === next || i === next + 1) names.push([STOPS[i].name, x, Math.min(h - 52, y + r * 1.3 + 12), i === next]);
            }
            const tag = tags(ctx, w);
            for (const [name, x, y, chosen] of names.sort((a, b) => Number(b[3]) - Number(a[3]))) tag(name, x, y, chosen ? INK.here : INK.dim, 'center', chosen ? BOLD : SMALL);
            if (stop.kind === 'glow') label(ctx, stop.name, cx, cy, INK.here, 'center', BOLD);
            // A strip of the whole journey.
            const X = (v: number) => 14 + ((v - FIRST) / (LAST - FIRST)) * (w - 28);
            const y = h - 20;
            ctx.fillStyle = 'rgba(10, 10, 26, 0.72)';
            ctx.fillRect(0, h - 38, w, 38);
            line(ctx, X(FIRST), y, X(LAST), y, INK.axis, 1.5);
            WHERE.forEach((v, i) => line(ctx, X(v), y - (i === next ? 9 : 5), X(v), y + 5, i === next ? INK.here : INK.dim, i === next ? 2 : 1));
            ctx.fillStyle = INK.model;
            ctx.beginPath();
            ctx.arc(X(q), y, 6, 0, 2 * Math.PI);
            ctx.fill();
          }}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Fly outwards" value={q} min={Number(FIRST.toFixed(2))} max={Number((LAST + 0.01).toFixed(2))} step={0.01} displayValue={ly(here.travel) + (beyond > 0.02 ? ' of travelling' : '')} onValueChange={(v) => { setRunning(false); setQ(clamp(v, FIRST, LAST)); }} />
        <PlayButtons running={running} onToggle={() => { if (!running && q >= LAST - 0.01) setQ(FIRST); setRunning(!running); }}>
          <ActionButton disabled={WHERE[0] - 0.02 >= q} onClick={() => { setRunning(false); const back = WHERE.filter((v) => v - 0.1 < q - 0.03); setQ(clamp((back[back.length - 1] ?? FIRST + 0.1) - 0.1, FIRST, LAST)); }}>Last stop</ActionButton>
          <ActionButton disabled={q >= LAST - 0.01} onClick={() => { setRunning(false); setQ(clamp((WHERE.find((v) => v - 0.1 > q + 0.03) ?? LAST + 0.1) - 0.1, FIRST, LAST)); }}>Next stop</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={years(at.travel * 1e9).replace(/^.*seconds$/, `${fmt(at.travel * 1e9 * 3.15576e7, 1)} seconds`)} label={`ago: when the light from ${stop.name} set out`} />
          <DemoStat value={ly(at.then)} label="how far away it was then" />
          <DemoStat value={ly(at.now)} label="how far away it is now" />
        </div>
        <Callout>
          <strong>{stop.name[0].toUpperCase() + stop.name.slice(1)}.</strong> {stop.then}{' '}
          {far && (at.now - at.then > 0.02) ? <>The light was under way for {years(at.travel * 1e9)}. Space grew {fmt(1 + at.z, at.z < 10 ? 2 : 0)} times larger on the way, so the place it came from is now {ly(at.now)} off, though it was only {ly(at.then)} away then.</> : <>{at.now > 0.02 ? 'The three numbers have only just begun to differ.' : 'This close, all three numbers agree.'}</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Each step along the strip multiplies the distance; near the end it multiplies the stretching of light instead. The objects are sketches. Distances beyond the Virgo cluster are worked out from redshifts with Planck’s 2018 cosmology.</p>
      </DemoControls>
    </DemoFrame>
  );
}

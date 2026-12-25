'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { gamma } from '@/lib/relativity/minkowski';
import { aberrate, blackBodyRgb, brightStars, dot, magnitudeShift, norm, travellerDoppler, unit, type Vec3 } from '@/lib/relativity/seeing';
import { BOLD, Callout, clamp, disc, fmt, INK, Keep, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

/** Harvard Revised numbers in the Bright Star Catalogue. */
const NAMED: Record<number, string> = { 2061: 'Betelgeuse', 1713: 'Rigel', 2491: 'Sirius', 1457: 'Aldebaran', 1708: 'Capella', 2943: 'Procyon', 2990: 'Pollux', 424: 'Polaris', 7001: 'Vega', 7924: 'Deneb', 5340: 'Arcturus', 5056: 'Spica', 6134: 'Antares', 2326: 'Canopus', 3982: 'Regulus', 8728: 'Fomalhaut', 472: 'Achernar', 7557: 'Altair' };
const FIGURES = [
  [2061, 1948, 2004, 1713, 1852, 1790, 2061],
  [1852, 1903, 1948],
  [5191, 5054, 4905, 4660, 4554, 4295, 4301, 4660],
  [4730, 4763],
  [4853, 4656],
  [21, 168, 264, 403, 542],
];
const HEADINGS = { betelgeuse: 2061, polaris: 424, cross: 4853 };
const EYE = 5;
type Box = [left: number, top: number, right: number, bottom: number];
/** A free box for a name beside, under or over its star, or null when all four are taken or off the picture. */
export function placeName([x, y]: readonly [number, number], width: number, taken: readonly Box[], w: number, h: number): Box | null {
  for (const [l, t] of [[x + 11, y - 5], [x - 11 - width, y - 5], [x - width / 2, y + 10], [x - width / 2, y - 24]]) {
    const b: Box = [l, t, l + width, t + 14];
    if (b[0] >= 2 && b[2] <= w - 2 && b[1] >= 2 && b[3] <= h - 2 && !taken.some((q) => b[0] < q[2] + 4 && q[0] < b[2] + 4 && b[1] < q[3] + 1 && q[1] < b[3] + 1)) return b;
  }
  return null;
}
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The real night sky from a starship: stars crowd ahead, change colour, and appear out of the infrared. */
export function StarshipSkyDemo() {
  const [beta, setBeta] = useState(0.5);
  const [to, setTo] = useState<keyof typeof HEADINGS>('betelgeuse');
  const [look, setLook] = useState({ yaw: 0, pitch: 0 });
  const [names, setNames] = useState(true);
  const stars = useMemo(() => brightStars(), []);
  const sky = useMemo(() => {
    const ahead = stars.find((s) => s.hr === HEADINGS[to])!.dir;
    const right = unit(cross(ahead, [0, 0, 1]));
    const up = cross(right, ahead);
    return stars.map((s) => {
      const theta = Math.acos(clamp(dot(s.dir, ahead), -1, 1));
      const seen = aberrate(theta, beta);
      const D = travellerDoppler(seen, beta);
      const flat: Vec3 = [dot(s.dir, right), dot(s.dir, up), 0];
      const k = Math.sin(seen) / (norm(flat) || 1);
      return { hr: s.hr, theta, seen, dir: [flat[0] * k, flat[1] * k, Math.cos(seen)] as Vec3, mag: s.mag + magnitudeShift(s.kelvin, D), kelvin: s.kelvin * D, was: s.mag };
    });
  }, [stars, to, beta]);
  const cone = (30 * Math.PI) / 180;
  const before = sky.filter((s) => s.theta < cone && s.was < EYE).length;
  const after = sky.filter((s) => s.seen < cone && s.mag < EYE).length;
  const seen = sky.filter((s) => s.mag < EYE).length;
  const best = sky.reduce((a, b) => (a.mag < b.mag ? a : b));
  const goal = sky.find((s) => s.hr === HEADINGS[to])!;
  const half = (aberrate(Math.PI / 2, beta) * 180) / Math.PI;
  const [cy, sy, cp, sp] = [Math.cos(look.yaw), Math.sin(look.yaw), Math.cos(look.pitch), Math.sin(look.pitch)];
  const back = Math.abs(look.yaw) > Math.PI / 2;
  const aim = (yaw: number, pitch: number) => setLook({ yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: clamp(pitch, -1.4, 1.4) });

  return (
    <DemoFrame>
      <Stage
        label="The sky as seen from the ship, with real bright stars"
        height={(w) => (w < 560 ? 360 : 500)}
        draw={(ctx, w, h) => {
          const R = Math.max(w, h) * 0.52;
          // Stereographic, about 100° across the longer side.
          const P = (d: Vec3): [number, number] | null => {
            const x = cy * d[0] - sy * d[2];
            const z0 = cy * d[2] + sy * d[0];
            const y = cp * d[1] - sp * z0;
            const z = cp * z0 + sp * d[1];
            return z < -0.35 ? null : [w / 2 + (1.55 * R * x) / (1 + z), h / 2 - (1.55 * R * y) / (1 + z)];
          };
          const place = new Map(sky.map((s) => [s.hr, P(s.dir)]));
          // Circle that the whole forward half of the sky has shrunk into.
          let last: [number, number] | null = null;
          for (let i = 0; i <= 90; i++) {
            const a = (i * Math.PI) / 45;
            const t = (half * Math.PI) / 180;
            const p = P([Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]);
            if (p && last && i % 2) line(ctx, ...last, ...p, 'rgba(56,189,248,0.55)', 1.4);
            last = p;
          }
          if (names) for (const f of FIGURES) for (let i = 1; i < f.length; i++) {
            const [a, b] = [place.get(f[i - 1]), place.get(f[i])];
            if (a && b) line(ctx, ...a, ...b, 'rgba(148,163,184,0.45)', 1);
          }
          for (const s of sky) {
            const p = place.get(s.hr);
            if (!p || !(s.mag < 6) || p[0] < -20 || p[0] > w + 20 || p[1] < -20 || p[1] > h + 20) continue;
            const r = clamp(0.8 + 0.62 * (EYE - s.mag), 0.6, 9);
            const [a, b, c] = blackBodyRgb(s.kelvin).map((v) => Math.round(255 * v));
            if (r > 2.4) disc(ctx, p[0], p[1], r * 2.1, `rgba(${a}, ${b}, ${c}, 0.16)`);
            disc(ctx, p[0], p[1], r, `rgba(${a}, ${b}, ${c}, ${s.mag > EYE ? 0.45 : 1})`);
          }
          if (names) {
            // Brightest first; a name goes where it covers no other name, or is left out.
            const taken: Box[] = [[0, 0, 100, 26]];
            const named = sky.filter((s) => NAMED[s.hr] && s.mag < EYE).sort((a, b) => a.mag - b.mag);
            ctx.font = SMALL;
            for (const s of named) {
              const p = place.get(s.hr);
              if (!p || p[0] < 4 || p[0] > w - 4 || p[1] < 4 || p[1] > h - 4) continue;
              const spot = placeName(p, ctx.measureText(NAMED[s.hr]).width, taken, w, h);
              if (!spot) continue;
              taken.push(spot);
              label(ctx, NAMED[s.hr], spot[0], (spot[1] + spot[3]) / 2, INK.text, 'left', SMALL);
            }
          }
          const f = P([0, 0, 1]);
          if (f) for (const [a, b] of [[-14, 0], [0, -14], [0, 14]]) line(ctx, f[0] + a, f[1] + b, f[0] + a * 1.8, f[1] + b * 1.8, INK.mover, 2);
          label(ctx, back ? 'looking back' : 'looking ahead', 8, 14, INK.mover, 'left', BOLD);
        }}
        pointer={{ start: (x, y) => ({ x, y, ...look }), move: (x, y, s, w) => aim(s.yaw - ((x - s.x) * 1.7) / w, s.pitch + ((y - s.y) * 1.7) / w) }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [0.12, 0], ArrowLeft: [-0.12, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
          if (!d) return;
          e.preventDefault();
          aim(look.yaw + d[0], look.pitch + d[1]);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>straight ahead</Key>
          <Key colour={INK.home} dashed>holds the whole half of the sky that was ahead at rest</Key>
        </Legend>
        <LabeledSlider label="Speed" value={beta} min={0} max={0.995} step={0.005} displayValue={`${fmt(beta, 3)} c`} onValueChange={setBeta} />
        <OptionGroup aria-label="Heading" value={to} onValueChange={(v) => { setTo(v); aim(0, 0); }} options={[{ value: 'betelgeuse', label: 'Towards Orion' }, { value: 'polaris', label: 'Towards Polaris' }, { value: 'cross', label: 'Towards the Southern Cross' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => aim(back ? 0 : Math.PI, 0)}>{back ? 'Look ahead' : 'Look back'}</ActionButton>
          <ToggleButton aria-label="Show names and figures" pressed={names} onPressedChange={setNames}>Names and figures</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={after} label={`bright stars within 30° of ahead, ${before} at rest`} />
          <DemoStat value={seen} label="bright stars in the whole sky" />
          <DemoStat value={`${fmt(half, 0)}°`} label="where stars at 90° have moved to" />
          <DemoStat value={fmt(gamma(beta), 2)} label="γ" />
        </div>
        <Callout>
          {beta < 0.01 ? (
            <>This is the sky from Earth. Put on speed and keep an eye on the dashed circle.</>
          ) : back ? (
            <>Behind you the sky empties. Stars there are spread out, reddened and dimmed; at {fmt(beta, 2)} c a star straight behind has its light stretched {fmt(1 / travellerDoppler(Math.PI, beta), 1)} times.</>
          ) : (
            <>
              Half the sky now fits within {fmt(half, 0)}° of straight ahead. {to === 'betelgeuse' ? `Betelgeuse, a cool red star that shines mostly in the infrared, has gone from magnitude ${fmt(goal.was, 1)} to ${fmt(goal.mag, 1)}, and its colour is that of a star at ${Math.round(goal.kelvin / 100) * 100} K. ` : ''}
              {NAMED[best.hr] ? `The brightest star in view of the ship is ${NAMED[best.hr]}. ` : ''}Lower magnitude means brighter.
            </>
          )}
        </Callout>
        <DemoNote>
          {stars.length.toLocaleString('en-US')} stars from the Bright Star Catalogue, 5th edition (Hoffleit and Warren, 1991), each treated as a black body at the temperature of its colour. Faint cool stars missing from the list would appear too, so the real view ahead would be richer. Bright here means magnitude 5 or better.
        </DemoNote>
      </DemoControls>
      <Keep name="look yaw" value={look.yaw} min={-4} max={4} onRestore={(yaw) => setLook((o) => ({ ...o, yaw }))} />
      <Keep name="look pitch" value={look.pitch} min={-1.4} max={1.4} onRestore={(pitch) => setLook((o) => ({ ...o, pitch }))} />
    </DemoFrame>
  );
}

'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { horizonThen, lookAt, ourTimeline, sizeIn } from '@/lib/cosmology/future';
import { gaussians } from '@/lib/cosmology/nbody';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, Pair, Panel, PlayButtons, SMALL, Stage, useRunning, useSimLoop, years } from '../shared/kit';

const LAST = 150;
const VIEW = 38; // half-width of the map, billions of light years
const COUNT = 460;
const GALAXIES = (() => {
  const g = gaussians(21);
  const even = () => Math.exp(-(g() ** 2 + g() ** 2) / 2);
  return Array.from({ length: COUNT }, (_, i) => {
    const angle = 2 * Math.PI * even();
    // A few close ones, so that the sky empties step by step.
    const now = i < 24 ? 0.05 * 20 ** even() : 26 * Math.sqrt(0.002 + 0.998 * even());
    return { now, x: Math.cos(angle), y: Math.sin(angle), sx: even(), sy: even(), tilt: Math.PI * even(), flat: 0.35 + 0.6 * even(), big: 0.6 + 0.9 * even() };
  });
})();
/** Faintest light that shows with today's best telescopes, on the scale of `lookAt`. */
const LIMIT = -7.4;
/** Colour of light from Sun-like stars, stretched by 1 + z. */
const tint = (z: number) => {
  const t = clamp(Math.log2(1 + z) / 3, 0, 1);
  return [255, Math.round(240 - 175 * t), Math.round(215 - 185 * t)] as const;
};
/** What is left to see when dark energy has carried the other galaxies away. */
export function LonelySkyDemo() {
  const [t, setT] = useState(0);
  const [boost, setBoost] = useState(0);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  useSimLoop((dt) => {
    if (t < LAST) return setT((v) => Math.min(LAST, v + dt * (3 + v / 9)));
    rest.current += dt;
    if (rest.current > 3) {
      rest.current = 0;
      setT(0);
    }
  }, running, box);
  const T = ourTimeline();
  const a = sizeIn(T, t);
  const edge = horizonThen(T, a);
  const views = useMemo(() => GALAXIES.map((g) => {
    const s = lookAt(T, g.now, a);
    return { ...s, shown: s.arrived ? clamp((Math.log10(Math.max(1e-300, s.light)) + boost - LIMIT) / 3.2, 0, 1) : 0 };
  }), [T, a, boost]);
  const seen = views.filter((v) => v.shown > 0.03).length;
  const inside = GALAXIES.filter((g) => g.now * a < edge).length;
  const wave = 1.063 * a; // peak wavelength of the background now, millimetres
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The map, with us in the middle">
            <Stage
              label={`Galaxies around us in ${fmt(t, 0)} billion years; ${inside} of ${COUNT} are inside the horizon`}
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                const k = Math.min(w, h) / 2 / VIEW;
                const [cx, cy] = [w / 2, h / 2];
                ctx.fillStyle = 'rgba(34, 211, 238, 0.07)';
                ctx.beginPath();
                ctx.arc(cx, cy, edge * k, 0, 7);
                ctx.fill();
                ctx.strokeStyle = INK.model;
                ctx.setLineDash([5, 4]);
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.setLineDash([]);
                GALAXIES.forEach((g) => {
                  const r = g.now * a;
                  if (r * k > w) return;
                  disc(ctx, cx + g.x * r * k, cy + g.y * r * k, 2.3, r < edge ? INK.light : 'rgba(232, 121, 249, 0.75)');
                });
                disc(ctx, cx, cy, 5, INK.here);
                label(ctx, 'horizon: 17 billion light years', cx, clamp(cy + edge * k + 13, 0, h - 10), INK.model, 'center', SMALL);
              }}
            />
          </Panel>
          <Panel title="The sky as it looks from here">
            <Stage
              label={`The night sky in ${fmt(t, 0)} billion years with ${seen} galaxies still visible`}
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                // Our own galaxy stays, whatever has become of it by then.
                const glow = ctx.createLinearGradient(0, h, 0, h * 0.72);
                glow.addColorStop(0, `rgba(253, 186, 116, ${0.34 - 0.14 * clamp(t / LAST, 0, 1)})`);
                glow.addColorStop(1, 'rgba(253, 186, 116, 0)');
                ctx.fillStyle = glow;
                ctx.fillRect(0, h * 0.72, w, h * 0.28);
                views.forEach((v, i) => {
                  if (v.shown <= 0.03) return;
                  const g = GALAXIES[i];
                  const r = clamp(0.045 * w * Math.sqrt(v.size) * g.big, 1.3, 0.05 * w);
                  const [R, G, B] = tint(v.z);
                  ctx.save();
                  ctx.translate(8 + g.sx * (w - 16), 30 + g.sy * (h - 60));
                  ctx.rotate(g.tilt);
                  ctx.scale(1, g.flat);
                  const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
                  fill.addColorStop(0, `rgba(${R}, ${G}, ${B}, ${0.25 + 0.75 * v.shown})`);
                  fill.addColorStop(0.35, `rgba(${R}, ${G}, ${B}, ${0.55 * v.shown})`);
                  fill.addColorStop(1, `rgba(${R}, ${G}, ${B}, 0)`);
                  ctx.fillStyle = fill;
                  ctx.beginPath();
                  ctx.arc(0, 0, r, 0, 7);
                  ctx.fill();
                  ctx.restore();
                });
                label(ctx, 'our own galaxy', w / 2, h - 12, INK.text, 'center', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light} dot>galaxies we can still reach</Key>
          <Key colour={INK.energy} dot>beyond reach: light they send now never arrives</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Time from now" value={t} min={0} max={LAST} step={0.5} displayValue={t ? years(t * 1e9, 0) : 'today'} onValueChange={(v) => { setRunning(false); setT(v); }} />
          <LabeledSlider label="Better telescopes" value={boost} min={0} max={9} step={0.5} displayValue={boost ? `10^${fmt(boost, boost % 1 ? 1 : 0)} times` : 'as today'} onValueChange={setBoost} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && t >= LAST) setT(0); setRunning(!running); }}>
          <ActionButton onClick={() => setT(0)}>Today</ActionButton>
          <ActionButton onClick={() => { setRunning(false); setT(100); }}>100 billion years</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${inside} of ${COUNT}`} label="galaxies inside the horizon" />
          <DemoStat value={`${seen} of ${COUNT}`} label="galaxies we can see" />
          <DemoStat value={`${a < 100 ? fmt(a, 1) : Number(a.toPrecision(2)).toLocaleString('en-GB')} times`} label="today’s distances" />
          <DemoStat value={wave < 10 ? `${fmt(wave, 1)} mm` : wave < 1000 ? `${fmt(wave / 10, 0)} cm` : `${fmt(wave / 1000, 1)} m`} label="wavelength of the oldest light" />
        </div>
        <Callout>
          {inside === 0 && seen === 0 ? <>Nothing is left but our own galaxy. An astronomer born now would find a single island of stars in an empty, unchanging space, and no trace of a beginning.</>
            : inside === 0 ? <>All of them are beyond reach, and yet {seen} can still be seen. We see them as they were before they crossed the horizon. Their light gets redder and fainter, without a last flash.</>
              : t < 1 ? <>Many of the galaxies we see today are out of reach already: {COUNT - inside} of these {COUNT}. The light by which we see them left long ago.</>
                : <>Distances double about every 12 billion years once dark energy rules. One galaxy after another is carried across the horizon.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Computed for a constant dark energy. The galaxies are made up, each the same in brightness and never growing older, and are all drawn larger than they are. Our own group of galaxies holds together and is not on the map.</p>
      </DemoControls>
    </DemoFrame>
  );
}

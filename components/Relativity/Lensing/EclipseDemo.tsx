'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { ECLIPSE_STARS, PUBLISHED_1919 } from '@/lib/relativity/data/eclipse1919';
import { bestLimb, displaced, plateMiss, sunCentre, SUN_RADIUS } from '@/lib/relativity/eclipse';
import { arrow, Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, polyline, SMALL, Stage } from '../shared/kit';

const ALL = ECLIPSE_STARS.filter((s) => s.seen).map((s) => s.no);
const SUN = sunCentre();
/** Plate units drawn for one arcsecond of displacement. */
const GAIN = 0.48;

/** Measure the 1919 eclipse plates again. */
export function EclipseDemo() {
  const [limb, setLimb] = useState(0.87);
  const [use, setUse] = useState<number[]>(ALL);
  const best = bestLimb(SUN, use);
  const miss = plateMiss(limb, SUN, use);
  const curve = useMemo(() => Array.from({ length: 101 }, (_, i) => [i * 0.03, plateMiss(i * 0.03, SUN, use)] as [number, number]), [use]);
  const flip = (no: number) => setUse((u) => (u.includes(no) ? (u.length > 1 ? u.filter((k) => k !== no) : u) : [...u, no]));
  const geo = (w: number, h: number) => {
    const u = Math.min(w / 3.5, h / 3.5);
    return { u, X: (x: number) => w / 2 + (x + 0.05) * u, Y: (y: number) => h / 2 - y * u };
  };

  return (
    <DemoFrame>
      <Pair>
        <Panel title="Stars round the hidden Sun, Sobral, 29 May 1919">
          <Stage
            label="The eclipse plate with measured and predicted shifts of the stars"
            height={(w) => clamp(w, 330, 430)}
            draw={(ctx, w, h) => {
              const { u, X, Y } = geo(w, h);
              const glow = ctx.createRadialGradient(X(SUN[0]), Y(SUN[1]), SUN_RADIUS * u, X(SUN[0]), Y(SUN[1]), 2.6 * SUN_RADIUS * u);
              glow.addColorStop(0, 'rgba(226,232,240,0.42)');
              glow.addColorStop(1, 'rgba(226,232,240,0)');
              ctx.fillStyle = glow;
              ctx.fillRect(0, 0, w, h);
              disc(ctx, X(SUN[0]), Y(SUN[1]), SUN_RADIUS * u, '#000');
              for (const s of ECLIPSE_STARS) {
                const on = s.seen && use.includes(s.no);
                const [x, y] = [X(s.x), Y(s.y)];
                if (on) {
                  const [a, b] = displaced(s.x, s.y, limb, SUN);
                  arrow(ctx, x, y, x + a * GAIN * u, y - b * GAIN * u, INK.exact, 3.4, 9);
                  arrow(ctx, x, y, x + s.seen![0] * GAIN * u, y - s.seen![1] * GAIN * u, INK.data, 1.8, 8);
                }
                disc(ctx, x, y, 5.4 - 0.5 * s.magnitude, on ? INK.event : 'rgba(148,163,184,0.55)');
              }
              const y = h - 14;
              line(ctx, 14, y, 14 + GAIN * u, y, INK.data, 2);
              label(ctx, '1″ of shift', 14, y - 10, INK.data, 'left', SMALL);
            }}
            overlay={(w, h) => {
              const { X, Y } = geo(w, h);
              return ECLIPSE_STARS.filter((s) => s.seen).map((s) => (
                <button
                  key={s.no}
                  type="button"
                  aria-pressed={use.includes(s.no)}
                  aria-label={`${s.name}: ${use.includes(s.no) ? 'counted' : 'left out'}`}
                  title={s.name}
                  onClick={() => flip(s.no)}
                  className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none hover:ring-1 hover:ring-white/40 focus-visible:ring-2 focus-visible:ring-white"
                  style={{ left: X(s.x), top: Y(s.y) }}
                />
              ));
            }}
          />
        </Panel>
        <Panel title="How badly each answer misses the plates" tone={INK.data}>
          <Stage
            label="Typical miss against the bending at the Sun's edge"
            height={(w) => clamp(w, 330, 430)}
            draw={(ctx, w, h) => {
              const p = makePlot(w, h, [0, 3], [0, 0.72], { left: 44, right: 14, top: 40, bottom: 40 });
              label(ctx, 'typical miss, arcseconds', 8, 13, INK.dim, 'left', SMALL);
              for (const v of [0, 0.2, 0.4, 0.6]) {
                line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v ? INK.grid : INK.axis);
                label(ctx, `${v}″`, p.left - 6, p.y(v), INK.dim, 'right', SMALL);
              }
              for (const v of [0, 1, 2, 3]) label(ctx, `${v}″`, p.x(v), p.y(0) + 12, INK.dim, 'center', SMALL);
              label(ctx, 'bending of light at the Sun’s edge', p.left + p.width / 2, h - 9, INK.dim, 'center', SMALL);
              line(ctx, p.x(0.87), p.top, p.x(0.87), p.y(0), INK.old, 1.6, [5, 4]);
              label(ctx, 'half, 0.87″', p.x(0.87), p.top - 9, INK.old, 'center', SMALL);
              line(ctx, p.x(1.75), p.top, p.x(1.75), p.y(0), INK.exact, 1.6, [5, 4]);
              label(ctx, 'Einstein, 1.75″', p.x(1.75), p.top - 9, INK.exact, 'center', SMALL);
              polyline(ctx, curve.map(([x, y]) => [p.x(x), p.y(y)]), INK.data, 2.4);
              disc(ctx, p.x(limb), p.y(miss), 6.5, INK.event);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.data}>shift measured on the plates</Key>
          <Key colour={INK.exact}>shift for your bending</Key>
          <Key colour={INK.event} dot>star (tap to leave it out)</Key>
        </Legend>
        <LabeledSlider label="Bending at the Sun’s edge" value={limb} min={0} max={3} step={0.01} displayValue={`${fmt(limb, 2)}″`} onValueChange={setLimb} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLimb(0)}>No bending</ActionButton>
          <ActionButton onClick={() => setLimb(0.87)}>Light with Newton’s weight</ActionButton>
          <ActionButton onClick={() => setLimb(1.75)}>Einstein, 1915</ActionButton>
          <ActionButton onClick={() => setUse(ALL)}>All seven stars</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(miss, 3)}″`} label="typical miss of your answer" />
          <DemoStat value={`${fmt(best, 2)}″`} label={`best fit to ${use.length} ${use.length === 1 ? 'star' : 'stars'}`} />
        </div>
        <Callout>
          {use.length < 4 ? (
            <>With only {use.length} {use.length === 1 ? 'star' : 'stars'} the best answer is {fmt(best, 2)}″. Leave out others and see how much a single star can move the result. That is why the astronomers wanted as many as they could get.</>
          ) : Math.abs(limb - best) < 0.06 ? (
            <>This is the best these {use.length} stars can do: {fmt(best, 2)}″. With all seven the paper itself gave 1.98″, give or take 0.12″. That is nearer to Einstein’s 1.75″ than to half of it, though on the high side.</>
          ) : limb < 0.1 ? (
            <>If light did not bend, there would be no shifts at all. All seven stars moved outwards.</>
          ) : (
            <>Your arrows are too {limb < best ? 'short' : 'long'}. The stars nearest the Sun shift most, so they decide. Move the slider until the two sets agree.</>
          )}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Measurements: F. W. Dyson, A. S. Eddington and C. Davidson, Philosophical Transactions A 220 (1920), page 309, mean of seven plates. Published results: {PUBLISHED_1919.map((q) => `${q.place}, ${q.value.toFixed(2)}″${q.error ? ` ± ${q.error.toFixed(2)}″` : ''}`).join('; ')}. The shifts are drawn about {Math.round((GAIN * 3000) / 100) * 100} times too large.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

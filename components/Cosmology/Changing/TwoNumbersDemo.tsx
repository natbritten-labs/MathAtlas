'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { BURN, misfit, preference, universeOf } from '@/lib/cosmology/fits';
import { Callout, chart, clamp, disc, fmt, INK, Key, label, layout, Legend, line, Pair, Panel, PlayButtons, SMALL, Stage, type Axes } from '../shared/kit';
import { drawWalk, MOST, useWalk } from '../shared/walk';

const EVIDENCE = {
  sn: { supernovae: true, rulers: false, cmb: false },
  bao: { supernovae: false, rulers: true, cmb: true },
  all: { supernovae: true, rulers: true, cmb: true },
} as const;
const CHOICES = [{ value: 'all', label: 'Everything' }, { value: 'bao', label: 'Sound ruler and oldest light' }, { value: 'sn', label: 'Supernovae only' }] as const;
const ACROSS = [0, -1.8, 0.4] as const;
const UP = [1, -4, 2] as const;
const PLANE: Axes = { x: [-1.8, 0.4], y: [-4, 2], xTicks: [-1.5, -1, -0.5, 0], yTicks: [-4, -3, -2, -1, 0, 1, 2], xName: 'w₀: pressure against density, today', yName: 'wₐ: how much it has changed', left: 34 };
const SIZES = Array.from({ length: 41 }, (_, i) => 0.3 + (0.7 * i) / 40);
const minus = (v: number, d: number) => fmt(v, d).replace('-', '−');
/** Is dark energy constant? A random walk through universes in which it may change. */
export function TwoNumbersDemo() {
  const [choice, setChoice] = useState<keyof typeof EVIDENCE>('all');
  const [at, setAt] = useState<[number, number]>([-1, 0]);
  const box = useRef<HTMLDivElement>(null);
  const e = EVIDENCE[choice];
  const walk = useWalk('evolving', e, ACROSS, UP, box);
  const best = useMemo(() => preference(e), [e]);
  // The reader's universe with the amount of matter that suits it best.
  const mine = useMemo(() => {
    let [lo, hi] = [0.1, 0.6];
    const f = (m: number) => misfit(universeOf('evolving', [at[0], at[1], m]), e);
    for (let i = 0; i < 26; i++) {
      const [a, b] = [lo + (hi - lo) * 0.382, lo + (hi - lo) * 0.618];
      if (f(a) < f(b)) hi = b;
      else lo = a;
    }
    return { matter: (lo + hi) / 2, chi: f((lo + hi) / 2) };
  }, [at, e]);
  const floor = useMemo(() => misfit(universeOf('evolving', best.at), e), [best, e]);
  const excess = Math.max(0, mine.chi - floor);
  // Spread of w at each size of the universe over the walk.
  const band = useMemo(() => {
    if (!walk.walk || !walk.found) return null;
    const { trail } = walk.walk;
    return SIZES.map((a) => {
      const v: number[] = [];
      for (let i = 3 * BURN; i < trail.length; i += 21) v.push(trail[i] + trail[i + 1] * (1 - a));
      v.sort((p, q) => p - q);
      return [a, v[Math.floor(v.length * 0.16)], v[Math.floor(v.length * 0.84)], v[Math.floor(v.length / 2)]] as const;
    });
  }, [walk.walk, walk.found]);
  const place = (x: number, y: number, w: number, h: number) => { const c = layout(w, h, PLANE); setAt([clamp(Number(c.atX(x).toFixed(2)), -1.8, 0.4), clamp(Number(c.atY(y).toFixed(2)), -4, 2)]); };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Universes that fit">
            <Stage<true>
              label="Plane of the two numbers that describe a changing dark energy, with the regions that fit. Drag to choose."
              height={(w) => clamp(w, 320, 420)}
              pointer={{ start: (x, y, w, h) => (place(x, y, w, h), true), move: (x, y, _s, w, h) => place(x, y, w, h) }}
              onKeyDown={(ev) => {
                const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[ev.key];
                if (!d) return;
                ev.preventDefault();
                setAt(([a, b]) => [clamp(Number((a + d[0]).toFixed(2)), -1.8, 0.4), clamp(Number((b + d[1]).toFixed(2)), -4, 2)]);
              }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, PLANE);
                line(ctx, c.X(-1), c.top, c.X(-1), c.bottom, 'rgba(52, 211, 153, 0.5)', 1.2, [4, 4]);
                line(ctx, c.left, c.Y(0), c.right, c.Y(0), 'rgba(52, 211, 153, 0.5)', 1.2, [4, 4]);
                drawWalk(ctx, c, walk, ACROSS, UP, '232, 121, 249');
                disc(ctx, c.X(-1), c.Y(0), 5, INK.standard);
                label(ctx, 'constant', c.X(-1) - 8, c.Y(0) - 12, INK.standard, 'right', SMALL);
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = INK.model;
                ctx.beginPath();
                ctx.arc(c.X(at[0]), c.Y(at[1]), 9, 0, 2 * Math.PI);
                ctx.stroke();
              }}
            />
          </Panel>
          <Panel title="What this means for the past">
            <Stage
              label="Pressure of dark energy against the size of the universe"
              height={(w) => clamp(w, 320, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0.3, 1], y: [-3, 0.2], xTicks: [0.4, 0.6, 0.8, 1], yTicks: [-3, -2, -1, 0], xName: 'size of the universe, today = 1', yName: 'w, pressure against density', left: 34 });
                if (band) {
                  ctx.save();
                  ctx.beginPath();
                  ctx.rect(c.left, c.top, c.right - c.left, c.bottom - c.top);
                  ctx.clip();
                  ctx.fillStyle = 'rgba(232, 121, 249, 0.3)';
                  ctx.beginPath();
                  band.forEach(([a, lo], i) => (i ? ctx.lineTo(c.X(a), c.Y(lo)) : ctx.moveTo(c.X(a), c.Y(lo))));
                  [...band].reverse().forEach(([a, , hi]) => ctx.lineTo(c.X(a), c.Y(hi)));
                  ctx.fill();
                  ctx.restore();
                  c.curve(band.filter((b) => b[3] > -3).map((b) => [b[0], b[3]]), INK.energy, 2.4);
                }
                c.level(-1, INK.standard, [4, 4], 1.4);
                const mineAt = SIZES.map((a) => [a, at[0] + at[1] * (1 - a)] as [number, number]).filter((p) => p[1] > -3 && p[1] < 0.2);
                if (mineAt.length > 1) c.curve(mineAt, INK.model, 2.2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.energy} dot>universes that fit: 68% and 95%</Key>
          <Key colour={INK.standard} dashed>constant dark energy, w = −1</Key>
          <Key colour={INK.model}>your choice</Key>
        </Legend>
        <OptionGroup aria-label="Evidence" value={choice} onValueChange={setChoice} options={CHOICES} />
        <PlayButtons running={walk.running} onToggle={walk.toggle}>
          <ActionButton onClick={walk.again}>Start the walk again</ActionButton>
          <ActionButton onClick={() => setAt([-1, 0])}>Constant</ActionButton>
          <ActionButton onClick={() => setAt([Number(best.at[0].toFixed(2)), Number(clamp(best.at[1], -4, 2).toFixed(2))])}>Best fit</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${minus(at[0], 2)}, ${minus(at[1], 2)}`} label="your w_{0} and w_{a}" />
          <DemoStat value={fmt(excess, 1)} label="your misfit χ² above the best" alarming={excess > 6} />
          <DemoStat value={`${fmt(best.sigmas, 1)} σ`} label="evidence here against a constant" />
          <DemoStat value={walk.count.toLocaleString('en-US')} label={`universes tried, of ${MOST.toLocaleString('en-US')}`} />
        </div>
        <Callout>
          {choice === 'sn' ? <>Supernovae alone say little about change: the region is long and wide.</> : choice === 'bao' && at[0] === -1 && at[1] === 0 ? <>Here a constant fits almost as well as any change: {fmt(best.sigmas, 1)} standard errors. This demo takes only one angle from the oldest light. With all that Planck measured, DESI’s team gets 3.1.</> : at[0] === -1 && at[1] === 0 ? <>The green point is Einstein’s constant. It lies {best.sigmas > 2.5 ? 'outside most of the region that fits' : 'near the edge of the region that fits'}, by {fmt(best.sigmas, 1)} standard errors. For a discovery physicists ask for five.</> : excess < 2.3 ? <>This one fits well. In it, dark energy {at[0] + at[1] * 0.5 < -1 && at[0] > -1 ? 'was growing in the past and is fading now, a strange thing that simple theories do not allow' : 'changes with time'}.</> : <>This one fits worse. The ring should be in the coloured region.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">w(a) = w<sub>0</sub> + w<sub>a</sub>(1 − a), a simple rule and no theory. Data: Union3, DESI DR2 and only the angle of the spots from Planck. DESI’s own analysis uses all of the microwave background and gets 3.1σ with rulers and that light, and 2.8 to 4.2σ with supernovae, depending on the collection. Later work on the supernovae brought the largest of these down to about 3.2σ.</p>
      </DemoControls>
    </DemoFrame>
  );
}

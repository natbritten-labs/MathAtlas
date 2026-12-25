'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { lifeOf, momentAt } from '@/lib/cosmology/build';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const TOP = 2.2;
/** The size of the universe as a ball on a hill: why the expansion slowed down and then sped up. */
export function HillDemo() {
  const [matter, setMatter] = useState(0.315);
  const [dark, setDark] = useState(0.685);
  const [running, setRunning] = useRunning();
  const [t, setT] = useState(-11);
  const box = useRef<HTMLDivElement>(null);
  const life = useMemo(() => lifeOf({ matter, radiation: 9.2e-5, dark, w0: -1, wa: 0, h0: 67.4 }), [matter, dark]);
  // Energy per mass of a ball at a: ȧ²/2 + V(a) = constant, in units of H0².
  const V = (a: number) => -(matter / a + dark * a * a) / 2;
  const total = (1 - matter - dark) / 2;
  const crest = dark > 0 ? Math.cbrt(matter / (2 * dark)) : Infinity;
  const lastIndex = (() => { let i = life.now; while (i < life.a.length - 1 && life.a[i + 1] < TOP && life.t[i + 1] > life.t[i]) i++; return i; })();
  const [t0, t1] = [life.t[0], life.history.ending === 'crunch' ? life.t[life.t.length - 1] : life.t[lastIndex]];
  useSimLoop((dt) => setT((v) => (v + dt * 3 > t1 ? t0 : v + dt * 3)), running, box);
  const i = momentAt(life, clamp(t, t0, t1));
  const a = life.a[i];
  const speed = Math.sqrt(Math.max(0, 2 * (total - V(Math.max(0.02, a)))));
  const turnTime = Number.isFinite(crest) && crest < TOP ? life.t[life.a.findIndex((v) => v >= crest)] : NaN;
  const low = -2.6;
  const high = Math.max(0.35, total + 0.3);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A ball on a hill">
            <Stage
              label="The size of the universe as the place of a ball on a hill"
              height={(w) => clamp(w * 0.92, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, TOP], y: [low, high], xTicks: [0, 0.5, 1, 1.5, 2], yTicks: [], xName: 'size of the universe, today = 1', yName: 'height of the hill', left: 16 });
                const pts = Array.from({ length: 120 }, (_, j) => { const x = 0.03 + (j / 119) * (TOP - 0.03); return [x, Math.max(low, V(x))] as [number, number]; });
                c.fill(pts, 'rgba(148, 163, 184, 0.14)');
                c.curve(pts, INK.old, 2.4);
                c.level(total, INK.light, [5, 4], 1.4);
                const y = Math.max(low, V(Math.max(0.03, a)));
                disc(ctx, c.X(a), c.Y(y) - 9, 9, INK.model);
                // Speed as a bar: the gap between the hill and the ball's energy.
                ctx.strokeStyle = INK.energy;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(c.X(a), c.Y(y));
                ctx.lineTo(c.X(a), c.Y(Math.min(high, total)));
                ctx.stroke();
              }}
            />
          </Panel>
          <Panel title="Its way through time">
            <Stage
              label="Size of the universe against time"
              height={(w) => clamp(w * 0.92, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [Math.min(-14, t0), Math.max(12, Math.min(30, t1))], y: [0, TOP], xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 0.5, 1, 1.5, 2], xText: (v) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : 'now'), xName: 'billions of years', yName: 'size', left: 34 });
                c.curve(life.a.map((v, j) => [life.t[j], v] as [number, number]).filter((p, j) => j <= Math.max(lastIndex, life.history.ending === 'crunch' ? life.a.length : 0)), INK.model, 2.6);
                if (Number.isFinite(turnTime)) c.dot(turnTime, crest, INK.light, 5);
                c.dot(clamp(t, t0, t1), a, INK.here, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.model} dot>the universe</Key>
          <Key colour={INK.light} dashed>its energy, which never changes</Key>
          <Key colour={INK.energy}>energy of motion</Key>
          <Key colour={INK.light} dot>slowing turns to speeding up</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter: a steep climb out of the pit" value={matter} min={0.05} max={2} step={0.005} displayValue={`${fmt(100 * matter, 1)}%`} onValueChange={setMatter} />
          <LabeledSlider label="Dark energy: a slope down the other side" value={dark} min={0} max={0.95} step={0.005} displayValue={`${fmt(100 * dark, 1)}%`} onValueChange={setDark} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setMatter(0.315); setDark(0.685); }}>Our universe</ActionButton>
          <ActionButton onClick={() => { setMatter(1); setDark(0); }}>All matter, flat</ActionButton>
          <ActionButton onClick={() => { setMatter(2); setDark(0); }}>Twice as much</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(a, 2)}`} label="size now shown" />
          <DemoStat value={fmt(speed, 2)} label="its growth per year, today = 1" />
          <DemoStat value={Number.isFinite(turnTime) ? (turnTime < 0 ? `${fmt(-turnTime, 1)} bn` : `${fmt(turnTime, 1)} bn`) : 'never'} label={Number.isFinite(turnTime) ? (turnTime < 0 ? 'years ago the expansion began to speed up' : 'years from now it will begin to speed up') : 'does it speed up while on this chart'} />
        </div>
        <Callout>
          {life.history.ending === 'crunch' ? <>Not enough push for this hill. The ball rolls back, and the universe falls together again.</> : dark === 0 ? <>No far side: the hill rises for ever, and the ball slows down for ever. Until 1998 nearly everybody expected this.</> : a < crest ? <>Going up. Matter pulls everything together, and the growth slows down.</> : <>Over the top and down the other side. As space grows, matter thins out and dark energy does not, so from now on it wins, and the ball gets faster and faster.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Friedmann’s equation has the same form as the energy of a ball: (da/dt)²/2 + height = constant. The picture is exact for matter and a constant dark energy. Today’s expansion rate is kept at 67.4 km/s/Mpc.</p>
      </DemoControls>
    </DemoFrame>
  );
}

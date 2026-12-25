'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { ballPull, restBall, stepBall, volume, type Ball, type Filling } from '@/lib/relativity/stars';
import { arrow, Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, makePlot, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const DENSITY = 3 / (4 * Math.PI) / 3;
const FILL = { nothing: [0, 0], dust: [1, 0], light: [1, 1 / 3], vacuum: [1, -1] } as const;
type Fill = keyof typeof FILL;
const NAMES: Record<Fill, string> = { nothing: 'Empty space', dust: 'Matter', light: 'Light', vacuum: 'Vacuum energy' };
const END = 2.6;
/** Points spread evenly over a ball. */
const DOTS = Array.from({ length: 420 }, (_, i) => {
  const z = 1 - (2 * (i + 0.5)) / 420;
  const a = i * 2.399963;
  const s = Math.sqrt(1 - z * z);
  const r = Math.cbrt(((i * 7) % 20 + 6) / 26);
  return [r * s * Math.cos(a), r * s * Math.sin(a), r * z];
});
const run = (f: Filling) => {
  const out: Ball[] = [restBall()];
  for (let i = 0; i < END * 200; i++) {
    const b = stepBall(out[out.length - 1], f, 0.005);
    if (Math.min(...b.axes) < 0.04) break;
    out.push(b);
  }
  return out;
};

/** Let go of a ball of dust and watch its volume: that is all Einstein's equations say. */
export function StressEnergyVisualizer() {
  const box = useRef<HTMLDivElement>(null);
  const [fill, setFill] = useState<Fill>('dust');
  const [w, setW] = useState(0);
  const [amount, setAmount] = useState(1);
  const [tide, setTide] = useState(0.35);
  const [t, setT] = useState(0.75);
  const [running, setRunning] = useRunning();
  const f = useMemo<Filling>(() => ({ density: fill === 'nothing' ? 0 : DENSITY * amount, w, tide }), [fill, amount, w, tide]);
  const balls = useMemo(() => run(f), [f]);
  useSimLoop((dt) => setT((v) => (v > balls.length * 0.005 + 0.5 ? 0 : v + 0.5 * dt)), running, box);
  const b = balls[Math.min(balls.length - 1, Math.floor(t / 0.005))];
  const pull = ballPull(f);
  const inward = -(pull[0] + pull[1] + pull[2]);
  const V = volume(b);
  const collapsed = balls.length < END * 200;

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A ball of floating dust, let go at rest">
            <Stage
              label="A ball of dust changing shape"
              height={(q) => clamp(q * 0.8, 290, 360)}
              draw={(ctx, W, H) => {
                const u = Math.min(W / 5.2, H / 3.6);
                if (fill !== 'nothing') {
                  ctx.fillStyle = fill === 'light' ? 'rgba(253,224,71,0.09)' : fill === 'dust' ? 'rgba(251,146,60,0.12)' : 'rgba(45,212,191,0.1)';
                  ctx.globalAlpha = clamp(amount, 0.2, 1.6) / 1.6;
                  ctx.fillRect(0, 0, W, H);
                  ctx.globalAlpha = 1;
                }
                const [cx, cy] = [W / 2, H / 2];
                ctx.setLineDash([4, 4]);
                ctx.strokeStyle = INK.old;
                ctx.beginPath();
                ctx.arc(cx, cy, u, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.setLineDash([]);
                for (const [x, y, z] of DOTS) {
                  const s = 1 + 0.25 * z * b.axes[2];
                  ctx.globalAlpha = clamp(0.55 + 0.4 * z, 0.2, 1);
                  disc(ctx, cx + x * b.axes[0] * u, cy - y * b.axes[1] * u, 1.7 * s, INK.home);
                }
                ctx.globalAlpha = 1;
                // Which way each side starts to move.
                const k = (v: number) => clamp(30 * v, -44, 44);
                if (Math.abs(pull[0]) > 0.02) for (const s of [-1, 1]) arrow(ctx, cx + s * u * 1.12, cy, cx + s * (u * 1.12 + k(pull[0])), cy, INK.event, 2);
                if (Math.abs(pull[1]) > 0.02) for (const s of [-1, 1]) arrow(ctx, cx, cy + s * u * 1.12, cx, cy + s * (u * 1.12 + k(pull[1])), INK.event, 2);
                if (tide > 0.01) label(ctx, 'distant star →', W - 8, H - 12, INK.mass, 'right', SMALL);
              }}
            />
          </Panel>
          <Panel title="Its volume as time goes on" tone={INK.home}>
            <Stage
              label="Volume of the ball against time"
              height={(q) => clamp(q * 0.8, 290, 360)}
              draw={(ctx, W, H) => {
                const p = makePlot(W, H, [0, END], [0, 3], { left: 40, right: 12, top: 28, bottom: 38 });
                label(ctx, 'volume, 1 at the start', 8, 13, INK.dim, 'left', SMALL);
                for (const v of [0, 1, 2, 3]) {
                  line(ctx, p.left, p.y(v), p.left + p.width, p.y(v), v === 1 || !v ? INK.axis : INK.grid);
                  label(ctx, String(v), p.left - 6, p.y(v), INK.dim, 'right', SMALL);
                }
                label(ctx, 'time →', p.left + p.width / 2, H - 14, INK.dim, 'center', SMALL);
                ctx.save();
                ctx.beginPath();
                ctx.rect(p.left, p.top, p.width, p.height);
                ctx.clip();
                polyline(ctx, balls.map((q, i) => [p.x(i * 0.005), p.y(Math.min(4, volume(q)))]), INK.home, 2.6);
                // The curvature at the start: V = 1 − ½ (pull) t².
                polyline(ctx, Array.from({ length: 60 }, (_, i) => {
                  const q = (i / 59) * 1.1;
                  return [p.x(q), p.y(1 - 0.5 * inward * q * q)] as [number, number];
                }), INK.exact, 2, [5, 4]);
                ctx.restore();
                if (V < 3) disc(ctx, p.x(Math.min(t, (balls.length - 1) * 0.005)), p.y(V), 6, INK.event);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.home}>the dust, and its volume</Key>
          <Key colour={INK.exact} dashed>Einstein’s equation at the first moment</Key>
          <Key colour={INK.event}>first pull on each side</Key>
        </Legend>
        <OptionGroup aria-label="What fills the space" value={fill} onValueChange={(v) => { setFill(v); setW(FILL[v][1]); setT(running ? 0 : 0.75); }} options={(Object.keys(FILL) as Fill[]).map((k) => ({ value: k, label: NAMES[k] }))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Energy density ρ" value={fill === 'nothing' ? 0 : amount} min={0} max={2} step={0.01} displayValue={fmt(fill === 'nothing' ? 0 : amount, 2)} onValueChange={(v) => { if (fill === 'nothing') setFill('dust'); setAmount(v); }} />
          <LabeledSlider label="Pressure p, as a share of ρ" value={w} min={-1} max={1} step={0.01} displayValue={fmt(w, 2)} onValueChange={setW} />
          <LabeledSlider label="Tide of a distant star" value={tide} min={0} max={1} step={0.01} displayValue={fmt(tide, 2)} onValueChange={setTide} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} resetLabel="Let go again" />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(V, 2)} label="volume now" />
          <DemoStat value={fmt(f.density ? 1 + 3 * w : 0, 2)} label="pull of each unit of energy: 1 + 3p/ρ" />
        </div>
        <Callout>
          {f.density === 0 || Math.abs(1 + 3 * w) < 0.02 ? (
            f.density === 0 ? (
              <>Nothing inside, so the volume starts out steady. {tide > 0.02 ? 'The star’s tide stretches the ball one way and squeezes it the other two, and at first these cancel exactly. That is all that gravity can do in empty space.' : 'Turn up the tide.'}</>
            ) : (
              <>With p = −ρ/3, the pressure cancels the pull of the energy exactly, and the volume is steady at first.</>
            )
          ) : inward > 0 ? (
            <>{w > 0.02 ? 'Pressure pulls too, on top of the energy. ' : ''}The ball shrinks{collapsed ? ' until its dust collides' : ''}. {tide > 0.02 ? 'The tide changes its shape, but at the start it is only what is inside that changes its volume.' : 'It stays round, because nothing singles out a direction.'}</>
          ) : (
            <>The ball grows. Negative pressure counts three times, once for each direction, and here it outweighs the energy. The expansion of the universe is speeding up, and something like this must be behind it.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}

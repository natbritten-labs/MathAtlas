'use client';

import { useRef, useState } from 'react';
import { emptyAfter, leak, leakRate } from '@/lib/diff-equations/one';
import { BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, Pair, Panel, PlayButtons, polyline, SMALL, Stage, Stats, trace, useSimLoop } from '../shared/kit';

const FULL = 0.2;
const RADIUS = 0.12;
const BACK = 20;
const length = (m: number) => (m >= 0.01 ? `${fmt(100 * m, 1)} cm` : m >= 1e-3 ? `${fmt(1000 * m, 1)} mm` : m >= 1e-6 ? `${fmt(1e6 * m, 1)} µm` : m > 0 ? `${fmt(1e9 * m, 2)} nm` : '0');
/** An empty bucket cannot say when it ran dry; a bucket with a seeping plug always can. */
export function LeakingBucketDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [way, setWay] = useState<'hole' | 'plug'>('hole');
  const [ago, setAgo] = useState(14);
  const [hole, setHole] = useState(3);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  useSimLoop((dt) => setTime((t) => {
    const next = t + dt * 2.6;
    if (next < 0) return next;
    setRunning(false);
    return 0;
  }), running, box);
  const k = leakRate(hole / 1000, RADIUS) * 60; // per minute
  const empties = emptyAfter(FULL, k);
  // The plug lets through an amount in proportion to the depth, and starts out as fast as the hole.
  const seep = k / Math.sqrt(FULL);
  const level = (since: number) => (since < 0 ? FULL : way === 'hole' ? leak(FULL, k, since) : FULL * Math.exp(-seep * since));
  const now = level(ago);
  const shown = level(ago + time);
  const pasts = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
  const dry = way === 'hole' && ago > empties;
  const alike = pasts.filter((p) => p > empties).length;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={time < 0 ? `The bucket ${fmt(-time, 1)} minutes ago` : 'The bucket now'}>
            <Stage
              label={`A leaking bucket with ${length(shown)} of water`}
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const [cx, top, low] = [w / 2, 46, h - 66];
                const half = Math.min(w * 0.26, 96);
                const Y = low - (shown / FULL) * (low - top - 14);
                ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
                ctx.fillRect(cx - half, Y, 2 * half, low - Y);
                line(ctx, cx - half, Y, cx + half, Y, INK.path, 2);
                polyline(ctx, [[cx - half, top], [cx - half, low], [cx - 5, low]], INK.wall, 4);
                polyline(ctx, [[cx + half, top], [cx + half, low], [cx + 5, low]], INK.wall, 4);
                if (way === 'plug') {
                  ctx.fillStyle = '#8a6a44';
                  ctx.fillRect(cx - 9, low - 5, 18, 11);
                }
                const flow = way === 'hole' ? Math.sqrt(shown / FULL) : shown / FULL;
                if (flow > 0.004) line(ctx, cx, low + 3, cx, h - 8, INK.path, Math.max(0.6, (way === 'hole' ? 4 : 2.4) * flow), way === 'hole' ? [] : [3, 7]);
                ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
                ctx.beginPath();
                ctx.ellipse(cx, h - 8, 26 + 60 * (1 - shown / FULL), 5, 0, 0, 2 * Math.PI);
                ctx.fill();
                label(ctx, shown > 0 ? length(shown) : 'empty', cx, clamp(Y - 13, top - 12, low - 12), INK.exact, 'center', BOLD);
              }}
            />
          </Panel>
          <Panel title="Pasts that the law allows, all ending in today">
            <Stage
              label="Depth of water over the last twenty minutes for many different pasts"
              height={(w) => clamp(w * 0.8, 260, 340)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-BACK, 1.5], y: [0, 22], xTicks: [-20, -15, -10, -5, 0], yTicks: [0, 5, 10, 15, 20], xText: (v) => (v ? String(-v) : 'now'), xName: 'minutes ago', yName: 'depth in cm' });
                for (const p of pasts) c.curve(trace((t) => 100 * level(p + t), -BACK, 1.5, 200), 'rgba(192, 132, 252, 0.55)', 1.4);
                c.curve(trace((t) => 100 * level(ago + t), -BACK, 0, 300), INK.path, 3);
                c.upright(0, INK.exact, [3, 3]);
                c.dot(time, 100 * shown, INK.start, 6);
                label(ctx, 'full until then', c.X(-19.5), c.Y(20) - 9, INK.dim, 'left', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>the past you chose</Key>
          <Key colour={INK.other}>other pasts</Key>
        </Legend>
        <OptionGroup aria-label="How the water gets out" options={[{ value: 'hole', label: 'An open hole' }, { value: 'plug', label: 'A plug that seeps' }]} value={way} onValueChange={setWay} />
        <LabeledSlider label="The bucket was unplugged, 20 cm full, this long ago" value={ago} min={0} max={BACK} step={0.5} displayValue={`${fmt(ago, 1)} min`} onValueChange={(v) => { setAgo(v); setTime(0); setRunning(false); }} />
        <LabeledSlider label="Radius of the hole" value={hole} min={2} max={5} step={0.5} displayValue={`${fmt(hole, 1)} mm`} onValueChange={setHole} />
        <PlayButtons running={running} onToggle={() => { if (!running && time >= 0) setTime(-BACK); setRunning(!running); }} onReset={() => { setTime(0); setRunning(false); }} resetLabel="Back to now" />
        <Stats>
          <DemoStat value={now > 0 ? length(now) : 'empty'} label="depth today" />
          <DemoStat value={way === 'hole' ? `${fmt(empties, 1)} min` : 'never'} label="time to run dry from 20 cm" />
        </Stats>
        <Callout>
          {way === 'plug'
            ? `Through a plug that seeps, the flow is in proportion to the depth, and the water is never quite gone. ${now < 1e-9 ? 'The formula leaves less than a nanometre, where water has long stopped being a smooth fluid, but as mathematics the' : 'The'} depth today is different for every past, so a perfect ruler could still tell them apart.`
            : dry
              ? `Empty, and it has been for ${fmt(ago - empties, 1)} minutes. But the bucket cannot tell you that. ${alike > 1 ? `${alike} of the ${pasts.length} violet pasts end in this same empty bucket` : 'Every past that began early enough ends in this same empty bucket'}, and there are infinitely many between them. Knowing the present and the law is not enough to know the past.`
              : `There is water left, ${length(now)} of it. From that one number you can work out the past: exactly one curve passes through today at this height. Unplug it earlier than ${fmt(empties, 1)} minutes ago and that ends.`}
        </Callout>
        <DemoNote>Hole: h′ = −k√h, Torricelli’s law, for a bucket {fmt(200 * RADIUS, 0)} cm wide; the stream narrows to about 0.62 of the hole. Plug: h′ = −c·h, with c chosen so that both begin at the same speed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

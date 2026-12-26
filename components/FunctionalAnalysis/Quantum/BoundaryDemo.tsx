'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { inner } from '@/lib/functional-analysis/curves';
import { momentumParts, packetIn, slide } from '@/lib/functional-analysis/calculus';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, pointsOf, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const START = packetIn(0.35, 0.075, 20);
const REACH = 9;
export function BoundaryDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [rule, setRule] = useState<'join' | 'wall'>('join');
  const [share, setShare] = useState(0.35);
  const [running, setRunning] = useRunning();
  const [t, setT] = useState(0.45);
  useSimLoop((dt) => setT((v) => (v + 0.22 * dt) % 6), running, box);
  const theta = 2 * Math.PI * share;
  const psi = useMemo(() => slide(START, t, rule === 'join' ? theta : null), [t, rule, theta]);
  const left = inner(psi.re, psi.re) + inner(psi.im, psi.im);
  const parts = useMemo(() => momentumParts(START.re, START.im, theta, REACH), [theta]);
  const all = parts.reduce((s, q) => s + q.weight, 0);
  const mean = parts.reduce((s, q) => s + q.weight * q.p, 0) / all;
  const tall = Math.max(...parts.map((q) => q.weight));
  const size = psi.re.map((v, i) => Math.hypot(v, psi.im[i]));
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`The wave after sliding by ${fmt(t, 2)}; ${fmt(100 * left, 0)}% of it is left`}
          height={(w) => clamp(w * 0.42, 210, 290)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, 1], y: [-2.6, 2.6], xTicks: [0, 0.5, 1], yTicks: [-2, 0, 2], yName: 'the wave on a line of length 1', left: 34, bottom: 30 });
            c.level(0, INK.axis, []);
            c.curve(pointsOf(size), INK.old, 1.4, [4, 3]);
            c.curve(pointsOf(size.map((v) => -v)), INK.old, 1.4, [4, 3]);
            c.curve(pointsOf(psi.im), INK.two, 1.4);
            c.curve(pointsOf(psi.re), INK.one, 2.4);
            const tone = rule === 'join' ? INK.aid : INK.gap;
            line(ctx, c.left, c.top, c.left, c.bottom, tone, 3);
            line(ctx, c.right, c.top, c.right, c.bottom, tone, 3);
            label(ctx, rule === 'join' ? `leaves here, comes back at 0 turned by ${fmt(-360 * share, 0)}°` : 'leaves here, and is gone', c.right - 8, c.bottom - 10, tone, 'right', SMALL);
          }}
        />
      </div>
      <Stage
        label="The momenta allowed by the rule at the ends"
        height={(w) => clamp(w * 0.28, 150, 200)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [-REACH, REACH + 1], y: [0, 1.1], xTicks: [-8, -4, 0, 4, 8], yTicks: [], yName: rule === 'join' ? 'allowed momenta, and how much of the wave is in each' : 'no list of momenta: no eigenvector, nothing to measure', xName: 'momentum ⁄ 2π' });
          if (rule === 'wall') return;
          for (const q of parts) {
            const x = c.X(q.p / (2 * Math.PI));
            line(ctx, x, c.bottom, x, c.top + 6, INK.aidSoft, 1.4);
            line(ctx, x, c.bottom, x, c.Y(q.weight / tall), INK.aid, 5);
          }
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>real part</Key>
          <Key colour={INK.two}>imaginary part</Key>
          <Key colour={INK.old} dashed>size</Key>
          <Key colour={INK.aid}>allowed momenta</Key>
        </Legend>
        <OptionGroup aria-label="Rule at the ends" value={rule} onValueChange={setRule} options={[{ value: 'join', label: 'Join the ends, with a turn' }, { value: 'wall', label: 'Hold both ends at 0' }]} />
        <LabeledSlider label="The turn θ" value={share} min={0} max={1} step={0.01} onValueChange={setShare} disabled={rule === 'wall'} displayValue={rule === 'wall' ? 'not used' : `${fmt(360 * share, 0)}°`} />
        <LabeledSlider label="Distance slid" value={t} min={0} max={6} step={0.01} onValueChange={(v) => { setRunning(false); setT(v); }} displayValue={fmt(t, 2)} />
        <ActionButton primary onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Slide'}</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(100 * left, 0)}%`} label="of the wave is left" alarming={left < 0.99} />
          <DemoStat value={rule === 'join' ? `2π (n + ${fmt(share, 2)})` : 'none'} label="allowed momenta, n any whole number" />
          <DemoStat value={rule === 'join' ? fmt(mean, 1) : '—'} label="average momentum of this wave" />
        </div>
        <Callout tone={rule === 'wall' ? 'orange' : 'teal'}>
          {rule === 'join'
            ? <>Momentum is what makes a wave slide. Whatever leaves at 1 comes back at 0, turned by a fixed angle, so nothing is lost. Each θ gives a genuine momentum operator, and each has its own list of allowed values. The formula −i d ⁄ dx is the same for all of them; the rule at the ends makes the difference.</>
            : <>Same formula, stricter rule. The operator still passes the test ⟨Pf, g⟩ = ⟨f, Pg⟩, and it still isn’t good enough: waves run off the end and are lost, so it can’t govern anything that has to last. It is symmetric but not self-adjoint.</>}
        </Callout>
        <DemoNote>The wave starts as a packet centred at 0.35, near enough 0 at the ends. After one lap the θ rule turns it by −θ. Momenta beyond 2π × {REACH + 1} are left out of the picture and hold less than {fmt(Math.max(0.01, 100 * (1 - all)) + 0.005, 2)}% of the wave.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

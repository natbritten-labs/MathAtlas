'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { makeCluster, observe, stepCluster, virialMass } from '@/lib/cosmology/gravity';
import { arrow, Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const CORE = 0.6;
/** Mass of the galaxies' stars and of the hot gas between them in every run, suns. */
const LIGHT = 1.5e13;
const GAS = 1.3e14;
/** A cluster like Coma: weigh it by the speeds of its galaxies, as Zwicky did. */
export function WeighClusterDemo() {
  const [logm, setLogm] = useState(15);
  const [n, setN] = useState(120);
  const [seed, setSeed] = useState(3);
  const [gas, setGas] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const mass = 10 ** logm;
  const c = useMemo(() => makeCluster(n, mass, CORE, seed), [n, mass, seed]);
  useSimLoop((dt) => {
    stepCluster(c, removed ? LIGHT + GAS : mass, dt * 0.35);
    tick((k) => (k + 1) % 1e6);
  }, running, box);
  const o = observe(c);
  const weighed = virialMass(o.sigma, o.radius);
  const visible = LIGHT + (gas ? GAS : 0);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The cluster on the sky">
            <Stage
              label="Galaxies moving in a cluster"
              height={(w) => clamp(w * 0.86, 290, 400)}
              draw={(ctx, w, h) => {
                const k = Math.min(w, h) / 6;
                const [cx, cy] = [w / 2, h / 2];
                if (gas) {
                  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1.9 * k);
                  g.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
                  g.addColorStop(1, 'rgba(251, 146, 60, 0)');
                  ctx.fillStyle = g;
                  ctx.fillRect(0, 0, w, h);
                }
                for (let i = 0; i < n; i++) {
                  const [x, y] = [cx + c.x[3 * i] * k, cy - c.x[3 * i + 1] * k];
                  const v = c.v[3 * i + 2];
                  const f = 0.0075 * k;
                  arrow(ctx, x, y, x + (c.v[3 * i] * f) / 10, y - (c.v[3 * i + 1] * f) / 10, 'rgba(148, 163, 184, 0.5)', 1, 4);
                  disc(ctx, x, y, 3.2, v > 0 ? '#fca5a5' : '#93c5fd');
                }
              }}
            />
          </Panel>
          <Panel title="Their speeds along our line of sight">
            <Stage
              label="Histogram of galaxy speeds"
              height={(w) => clamp(w * 0.86, 290, 400)}
              draw={(ctx, w, h) => {
                const bins = new Array<number>(30).fill(0);
                for (let i = 0; i < n; i++) bins[clamp(Math.floor((c.v[3 * i + 2] + 4500) / 300), 0, 29)]++;
                const most = Math.max(...bins, 4);
                const q = chart(ctx, w, h, { x: [-4500, 4500], y: [0, most * 1.15], xTicks: [-3000, 0, 3000], xName: 'towards us ← km/s → away from us', yName: 'galaxies', yTicks: [], left: 14 });
                bins.forEach((b, i) => {
                  ctx.fillStyle = i < 15 ? '#93c5fd' : '#fca5a5';
                  ctx.globalAlpha = 0.75;
                  ctx.fillRect(q.X(-4500 + 300 * i) + 0.5, q.Y(b), q.X(300) - q.X(0) - 1, q.bottom - q.Y(b));
                  ctx.globalAlpha = 1;
                });
                q.curve(Array.from({ length: 121 }, (_, i) => { const v = -4500 + 75 * i; return [v, ((n * 300) / (o.sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-((v / o.sigma) ** 2) / 2)]; }), INK.model, 2.2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#fca5a5" dot>moving away</Key>
          <Key colour="#93c5fd" dot>coming towards us</Key>
          {gas && <Key colour={INK.gas} dot>hot gas, seen in X-rays</Key>}
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="True mass of the cluster" value={logm} min={14.2} max={15.5} step={0.05} displayValue={`${Number((mass / 1e12).toPrecision(3)).toLocaleString('en-US')} trillion suns`} onValueChange={(x) => { setLogm(x); setRemoved(false); }} />
          <LabeledSlider label="Galaxies measured" value={n} min={8} max={400} step={1} onValueChange={(x) => { setN(x); setRemoved(false); }} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setSeed((s) => (s % 999) + 1); setRemoved(false); }}>Another cluster</ActionButton>
          <ToggleButton pressed={gas} onPressedChange={setGas}>X-ray eyes</ToggleButton>
          <ToggleButton pressed={removed} onPressedChange={(x) => { setRemoved(x); if (x) setRunning(true); else setSeed((s) => (s % 999) + 1); }}>Take the dark matter away</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(o.sigma, 0)} km/s`} label="scatter of the speeds, σ" />
          <DemoStat value={`${fmt(o.radius, 2)} Mpc`} label="half of the galaxies are within" />
          <DemoStat value={removed ? '—' : `${fmt(weighed / 1e14, 1)} × 10^{14}`} label="suns: the mass these two demand" />
          <DemoStat value={`${fmt(visible / 1e14, 2)} × 10^{14}`} label={gas ? 'suns: stars and hot gas' : 'suns: all the stars'} />
        </div>
        <Callout>
          {removed ? (o.inside < 0.75 ? <>It is falling apart. The visible matter cannot hold galaxies this fast. Clusters have existed for billions of years, so something else holds them.</> : <>The dark matter is gone. Give it a few billion years and watch: {fmt(c.t, 1)} have gone by.</>) : <>Speeds like these need {fmt(weighed / visible, 0)} times the mass of the {gas ? 'stars and gas together' : 'stars'}. {n < 25 ? `With only ${n} galaxies the answer is rough: the true mass is ${fmt(mass / 1e14, 1)} × 10^{14} suns. Zwicky had about eight speeds.` : gas ? 'There is far more hot gas than stars, and Zwicky could not know that. It is still not enough.' : 'Fritz Zwicky found this for the Coma cluster in 1933 and wrote of “dunkle Materie”, dark matter.'}</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Galaxies move in a smooth cloud of matter (H. C. Plummer’s profile of 1911). The amounts of stars and gas are typical of a rich cluster and stay the same in every run.</p>
      </DemoControls>
    </DemoFrame>
  );
}

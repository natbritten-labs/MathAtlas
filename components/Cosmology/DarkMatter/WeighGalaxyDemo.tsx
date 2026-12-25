'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { GALAXIES } from '@/lib/cosmology/data/sparc';
import { bestHalo, haloMass, haloSpeed2, misfitOf, speed, visible2, visibleMass, type Halo } from '@/lib/cosmology/halo';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sci, Stage, ticks, useRunning, useSimLoop } from '../shared/kit';

const KINDS = [
  { value: 'none', label: 'Nothing dark' },
  { value: 'cusp', label: 'Halo with a dense middle' },
  { value: 'core', label: 'Halo with a soft middle' },
  { value: 'mond', label: 'Other laws of gravity' },
] as const;
const DOTS = Array.from({ length: 700 }, (_, i) => ({ s: Math.sqrt((i + 0.5) / 700), q: i * 2.39996, b: 0.5 + 0.5 * Math.abs(Math.sin(i * 7.31)) }));
/** Real rotation curves: how fast the gas goes round, and what it takes to hold it. */
export function WeighGalaxyDemo() {
  const [which, setWhich] = useState('0');
  const [kind, setKind] = useState<Halo['kind']>('none');
  const [v, setV] = useState(100);
  const [r, setR] = useState(12);
  const [ratio, setRatio] = useState(0.5);
  const [running, setRunning] = useRunning();
  const [spin, setSpin] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setSpin((s) => s + dt), running, box);
  const g = GALAXIES[Number(which)];
  const h: Halo = useMemo(() => ({ kind, speed: v, radius: r }), [kind, v, r]);
  const miss = useMemo(() => misfitOf(g, ratio, h), [g, ratio, h]);
  const end = g.curve[g.curve.length - 1];
  const out = end[0];
  const top = Math.max(...g.curve.map((q) => q[1] + q[2])) * 1.18;
  const hidden = kind === 'cusp' || kind === 'core';
  const dark = hidden ? haloMass(h, out) : 0;
  const seen = visibleMass(g, ratio);
  const good = miss < (Number(which) === 7 ? 9 : 3);
  // Speed at any radius, read between the measured rows.
  const model = useMemo(() => g.curve.map((row) => [row[0], speed(row, ratio, h)] as [number, number]), [g, ratio, h]);
  const at = (x: number, curve: readonly (readonly number[])[], col: number) => {
    let i = 0;
    while (i < curve.length - 2 && curve[i + 1][0] < x) i++;
    const [a, b] = [curve[i], curve[i + 1]];
    if (x < a[0]) return (a[col] * x) / a[0];
    return a[col] + ((b[col] - a[col]) * Math.min(1, (x - a[0]) / (b[0] - a[0])));
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`${g.name}: how fast its gas goes round`}>
            <Stage
              label="Rotation speed against distance from the middle of the galaxy"
              height={(w) => clamp(w * 0.86, 290, 400)}
              draw={(ctx, w, hh) => {
                const c = chart(ctx, w, hh, { x: [0, out * 1.05], y: [0, top], xTicks: ticks(0, out * 1.05, 5), yTicks: ticks(0, top, 5), xName: 'distance from the middle, thousands of parsecs', yName: 'speed, km/s', left: 36 });
                if (hidden) c.curve(Array.from({ length: 80 }, (_, i) => [((i + 0.5) / 79.5) * out, Math.sqrt(haloSpeed2(h, ((i + 0.5) / 79.5) * out))]), INK.dark, 2, [6, 4]);
                g.curve.forEach((q) => c.dot(q[0], q[1], INK.data, 3.2, q[2]));
                c.curve(model, INK.model, 3);
                // On top: with nothing dark the two curves are one, and both colours should show.
                c.curve(g.curve.map((q) => [q[0], Math.sqrt(Math.max(0, visible2(q, ratio)))]), INK.gas, 2.4, [6, 6]);
              }}
            />
          </Panel>
          <Panel title="Seen from above: measured, and by your recipe">
            <Stage
              label="The galaxy turning, with one marked ring of gas at its measured speed and at the speed of your model"
              height={(w) => clamp(w * 0.86, 290, 400)}
              draw={(ctx, w, hh) => {
                const R = Math.min(w, hh) / 2 - 14;
                const [cx, cy] = [w / 2, hh / 2];
                if (hidden) {
                  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25);
                  const deep = clamp(dark / (dark + seen), 0, 1);
                  grad.addColorStop(0, `rgba(167, 139, 250, ${0.5 * deep})`);
                  grad.addColorStop(1, 'rgba(167, 139, 250, 0)');
                  ctx.fillStyle = grad;
                  ctx.fillRect(0, 0, w, hh);
                }
                // One second on screen is 25 million years: 1 km/s for a billion years is 1.02 kpc.
                const turn = (x: number, s: number) => (0.0256 * s * spin) / x;
                for (const d of DOTS) {
                  const x = Math.max(0.04, d.s) * out;
                  const q = d.q - turn(x, at(x, g.curve, 1));
                  ctx.globalAlpha = d.b * (1.05 - 0.75 * d.s);
                  disc(ctx, cx + R * d.s * Math.cos(q), cy + R * d.s * Math.sin(q), 1.5, '#dbeafe');
                }
                ctx.globalAlpha = 1;
                for (const share of [0.45, 0.7, 0.97]) {
                  const x = share * out;
                  const [m, y] = [turn(x, at(x, g.curve, 1)), turn(x, at(x, model, 1))];
                  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
                  ctx.beginPath();
                  ctx.arc(cx, cy, R * share, 0, 2 * Math.PI);
                  ctx.stroke();
                  disc(ctx, cx + R * share * Math.cos(-m), cy + R * share * Math.sin(-m), 6, INK.data);
                  disc(ctx, cx + R * share * Math.cos(-y), cy + R * share * Math.sin(-y), 4, INK.model);
                }
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>measured</Key>
          <Key colour={INK.model}>your model</Key>
          <Key colour={INK.gas} dashed>gas and stars alone</Key>
          {hidden && <Key colour={INK.dark} dashed>halo alone</Key>}
        </Legend>
        <OptionGroup aria-label="Galaxy" value={which} onValueChange={(x) => { setWhich(x); setSpin(0); }} options={GALAXIES.map((q, i) => ({ value: String(i), label: q.name }))} />
        <OptionGroup aria-label="What holds it together" value={kind} onValueChange={setKind} options={KINDS} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Weight of the stars" value={ratio} min={0.1} max={1.2} step={0.01} displayValue={`${fmt(ratio, 2)} suns per sunlight`} onValueChange={setRatio} />
          <LabeledSlider label="Halo: speed it adds" value={v} min={0} max={500} step={1} disabled={!hidden} displayValue={hidden ? `${v} km/s` : '—'} onValueChange={setV} />
          <LabeledSlider label="Halo: size" value={r} min={0.3} max={100} step={0.1} disabled={!hidden} displayValue={hidden ? `${fmt(r, 1)} kpc` : '—'} onValueChange={setR} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton disabled={!hidden} onClick={() => { const b = bestHalo(g, ratio, kind === 'core' ? 'core' : 'cusp'); setV(clamp(Math.round(b.speed), 0, 500)); setR(clamp(Number(b.radius.toFixed(1)), 0.3, 100)); }}>Find the best halo</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sci(seen, 1)} label="suns: gas and stars" />
          <DemoStat value={hidden ? sci(dark, 1) : '—'} label={`suns: halo, within ${fmt(out, 0)} kpc`} />
          <DemoStat value={fmt(miss, 1)} label="misfit: about 1 is as good as the errors" alarming={!good} />
        </div>
        <Callout>
          {kind === 'none' ? (good ? <>The visible matter does it here, with stars this heavy.</> : <>The gas at the edge goes round at {fmt(end[1], 0)} km/s. What we can see there would hold it at {fmt(speed(end, ratio, h), 0)}. {speed(end, ratio, h) < end[1] * 0.9 ? 'Without something more, it should have flown off long ago.' : 'Heavier stars raise the curve everywhere, and then it is too high inside.'} Add a halo.</>) : kind === 'mond' ? <>No dark matter here. Following Mordehai Milgrom’s idea of 1983, gravity is stronger than Newton’s where it is very weak, by one rule with one number for all galaxies. {good ? 'It fits, and with no halo to adjust. Any theory of galaxies has to explain that.' : 'Here the fit is not perfect; changing the weight of the stars may help.'} The rule fails for clusters of galaxies and has no good account of the microwave background.</> : good ? <>That holds it. There is {dark > seen ? `${fmt(dark / seen, 1)} times as much` : 'less'} dark matter {dark > seen ? 'as' : 'than'} gas and stars inside the last measured ring, and the halo goes on beyond it.</> : miss > 20 ? <>Far off. Match the outer part first, with the speed, and then the inner part with the size.</> : <>Getting there. The cyan curve should run through the red points.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">SPARC, F. Lelli, S. McGaugh and J. Schombert, 2016, CC BY 4.0. A kiloparsec (kpc) is 3,262 light years. The misfit allows for swirls of 3 km/s. In the second picture a second lasts 25 million years.</p>
      </DemoControls>
    </DemoFrame>
  );
}

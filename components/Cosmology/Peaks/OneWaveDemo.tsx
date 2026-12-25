'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { evolve } from '@/lib/cosmology/boltzmann';
import { PLANCK_TT } from '@/lib/cosmology/data/planck';
import { PLANCK, thermal } from '@/lib/cosmology/recombination';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const AXES = { x: [2, 1200] as [number, number], y: [0, 6600] as [number, number], xTicks: [200, 400, 600, 800, 1000], xText: (l: number) => `${fmt(180 / l, l > 500 ? 2 : 1)}°`, yTicks: [0, 2000, 4000, 6000], xName: 'size on the sky', yName: 'strength of the spots, μK²', left: 42 };
const STEPS = 160;
const NAMED = [
  { l: 220, name: 'First peak' },
  { l: 412, name: 'First valley' },
  { l: 536, name: 'Second peak' },
  { l: 810, name: 'Third peak' },
] as const;
/** One sound wave of the early universe, from the start until the light was set free. */
export function OneWaveDemo() {
  const [l, setL] = useState(220);
  const [baryons, setBaryons] = useState(PLANCK.baryons);
  const [now, setNow] = useState(1);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const t = useMemo(() => thermal({ ...PLANCK, tau: 0, baryons }), [baryons]);
  const far = t.now - t.last.eta;
  const k = l / far;
  const wave = useMemo(() => {
    const times = Array.from({ length: STEPS }, (_, i) => (t.last.eta * (i + 1)) / STEPS);
    const s = evolve(t, k, times);
    // The solver starts from a thin place. A dense one, where gravity is a hollow, is its mirror image.
    const heat = s.map((v) => -(v.photon / 4 + v.psi));
    const hollow = s.map((v) => -v.psi);
    return { heat, hollow, swing: Math.max(...heat.map(Math.abs)), top: Math.max(...heat.map(Math.abs), ...hollow.map(Math.abs)) };
  }, [t, k]);
  useSimLoop((dt) => setNow((v) => (v + dt / 5 > 1.35 ? 0 : v + dt / 5)), running, box);
  const share = Math.min(1, now);
  const i = clamp(Math.round(share * STEPS) - 1, 0, STEPS - 1);
  const value = wave.heat[i];
  const end = wave.heat[STEPS - 1];
  // Turning points of the wave before the light is set free, the last moment included if it is one.
  const turns = wave.heat.reduce((n, v, j, a) => n + (j > 3 && j < STEPS - 1 && (a[j] - a[j - 1]) * (a[j + 1] - a[j]) < 0 ? 1 : 0), 0);
  const strong = Math.abs(end) / wave.swing;
  const drag = (x: number, w: number, h: number) => setL(clamp(Math.round(layout(w, h, AXES).atX(x)), 30, 1190));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="One wave of hot gas, and its heat so far">
            <Stage
              label="A standing sound wave, and the temperature in one dense place against time"
              height={(w) => clamp(w * 0.95, 320, 420)}
              draw={(ctx, w, h) => {
                const strip = h * 0.34;
                // The strip shows 600 Mpc of today's space.
                for (let x = 0; x < w; x += 2) {
                  const q = Math.cos((k * 600 * (x - w / 2)) / w) * clamp(value / wave.swing, -1, 1);
                  ctx.fillStyle = q > 0 ? `rgba(251, 146, 60, ${0.08 + 0.85 * q})` : `rgba(56, 150, 248, ${0.08 - 0.85 * q})`;
                  ctx.fillRect(x, 8, 2, strip - 16);
                }
                ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
                ctx.lineWidth = 1.5;
                const grains = Array.from({ length: 121 }, (_, j) => {
                  const x = (j / 120) * w;
                  return [x, strip / 2 - ((strip / 2 - 14) * Math.cos((k * 600 * (x - w / 2)) / w) * value) / wave.swing] as [number, number];
                });
                polyline(ctx, grains, 'rgba(248, 250, 252, 0.8)', 1.6);
                ctx.save();
                ctx.translate(0, strip);
                const c = chart(ctx, w, h - strip, { x: [0, 1], y: [-1.12, 1.12], xTicks: [0, 1], xText: (v) => (v ? 'light set free' : 'the start'), yTicks: [0], yText: () => '', yName: 'warmer ↑   colder ↓', left: 14 });
                c.level(0, INK.axis);
                c.curve(wave.hollow.map((v, j) => [(j + 1) / STEPS, v / wave.top]), INK.dark, 2, [6, 4]);
                c.curve(wave.heat.map((v, j) => [(j + 1) / STEPS, v / wave.top]), INK.model, 2.6);
                c.dot(share, value / wave.top, INK.here, 5);
                ctx.restore();
              }}
            />
          </Panel>
          <Panel title="Where this wave ends up in the sky">
            <Stage<true>
              label="Measured strength of the spots by size, with the chosen wave marked"
              height={(w) => clamp(w * 0.95, 320, 420)}
              pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                const pts = PLANCK_TT.filter((b) => b[0] < 1200);
                c.curve(pts.map((b) => [b[0], b[1]]), INK.dataSoft, 1.5);
                pts.forEach(([x, y, e]) => c.dot(x, y, INK.data, 2.6, e));
                c.upright(l, INK.model, [], 1.8);
                label(ctx, 'this wave', c.X(l) + (l > 800 ? -7 : 7), c.top + 12, INK.model, l > 800 ? 'right' : 'left', SMALL);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#fb923c" dot>squeezed and hot</Key>
          <Key colour="#3896f8" dot>thin and cool</Key>
          <Key colour={INK.model}>temperature in a dense place</Key>
          <Key colour={INK.dark} dashed>gravity there</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">{NAMED.map((n) => <ActionButton key={n.l} onClick={() => { setL(n.l); setNow(0); }}>{n.name}</ActionButton>)}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size on the sky" value={l} min={30} max={1190} step={1} displayValue={`${fmt(180 / l, 2)}°`} onValueChange={setL} />
          <LabeledSlider label="Ordinary matter in the gas" value={baryons} min={0.005} max={0.05} step={0.0005} displayValue={`${fmt(baryons / PLANCK.baryons, 2)} × real`} onValueChange={setBaryons} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt((2 * Math.PI * 3.2616) / k, 0)} m ly`} label="wavelength, in today’s lengths" />
          <DemoStat value={turns} label="turns before the light was set free" />
          <DemoStat value={`${fmt(100 * strong, 0)}%`} label="of its full swing at the end" />
        </div>
        <Callout>
          {strong > 0.7 ? <>Caught near a turning point. In the dense places the gas is {end > 0 ? 'squeezed as far as it will go' : 'thinned out as far as it will go'}, and this wave leaves strong spots.</> : strong < 0.3 ? <>Caught in the middle of its swing, with hardly any difference of temperature. This wave leaves weak spots. The valley is not empty, though: gas rushing towards us or away from us shifts the light a little as well.</> : <>Caught on its way.</>} {l > 700 && 'Waves as short as this fade, because light leaks out of their crests before the end.'}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Solved in your browser for this one wavelength. The strip shows 2 billion light years of today’s space. The line drawn across it is the same temperature once more. A wave of one length makes spots of several sizes; the marker shows the main one.</p>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { FIRAS } from '@/lib/cosmology/data/firas';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, layout, Legend, Pair, Panel, Stage } from '../shared/kit';

/** Planck's law in MJy/sr for waves per centimetre v. */
const planck = (v: number, T: number) => (39.7289 * v ** 3) / Math.expm1((1.438777 * v) / T);
const AXES = { x: [0, 22] as [number, number], y: [0, 470] as [number, number], xTicks: [0, 5, 10, 15, 20], yTicks: [0, 100, 200, 300, 400], xName: 'waves per centimetre', yName: 'brightness, MJy/sr', left: 38 };
/** The best black body ever measured in nature. */
export function FirasDemo() {
  const [T, setT] = useState(2.9);
  const [logZoom, setLogZoom] = useState(0);
  const zoom = 10 ** logZoom;
  const misfit = useMemo(() => FIRAS.reduce((s, [v, y, e]) => s + ((y - planck(v, T)) / (e / 1000)) ** 2, 0) / (FIRAS.length - 1), [T]);
  const best = Math.abs(T - 2.725) < 0.0006;
  const worst = Math.max(...FIRAS.map(([v, y]) => Math.abs(y - planck(v, T)))) / 383.5;
  // The peak of the curve is where v = 1.961 T.
  const drag = (x: number, w: number, h: number) => setT(clamp(Number((layout(w, h, AXES).atX(x) / 1.961).toFixed(3)), 2.2, 3.4));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Light from the empty sky, by colour">
          <Stage<true>
            label="Measured spectrum of the microwave background and a black body"
            height={(w) => clamp(w * 0.9, 300, 400)}
            pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              c.curve(Array.from({ length: 160 }, (_, i) => [0.05 + (21.95 * i) / 159, planck(0.05 + (21.95 * i) / 159, T)]), INK.model, 2.6);
              FIRAS.forEach(([v, y]) => c.dot(v, y, INK.data, 3));
            }}
          />
        </Panel>
        <Panel title={`Measured minus curve, ${fmt(zoom, 0)} times enlarged`}>
          <Stage
            label="Differences between the measurement and the black body"
            height={(w) => clamp(w * 0.9, 300, 400)}
            draw={(ctx, w, h) => {
              const top = 100 / zoom;
              const c = chart(ctx, w, h, { x: [0, 22], y: [-top, top], xTicks: AXES.xTicks, yTicks: [-top * 0.8, -top * 0.4, 0, top * 0.4, top * 0.8], yText: (v) => fmt(v, Math.max(0, Math.ceil(logZoom - 0.95))), xName: AXES.xName, yName: 'difference, MJy/sr', left: 48 });
              c.level(0, INK.model, [], 1.6);
              FIRAS.forEach(([v, y, e]) => { const d = y - planck(v, T); if (Math.abs(d) < top) c.dot(v, d, INK.data, 3, e / 1000); });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>measured by COBE</Key>
          <Key colour={INK.model}>a black body at your temperature</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={T} min={2.2} max={3.4} step={0.001} displayValue={`${T.toFixed(3)} K`} onValueChange={setT} />
          <LabeledSlider label="Enlarge the differences" value={logZoom} min={0} max={3} step={0.1} displayValue={`${fmt(zoom, 0)}×`} onValueChange={setLogZoom} />
        </div>
        <ActionButton onClick={() => { setT(2.725); setLogZoom(3); }}>Best fit, enlarged 1,000 times</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(T - 273.15, 2)} °C`} label="your temperature" />
          <DemoStat value={misfit > 1000 ? '> 1,000' : fmt(misfit, 1)} label="misfit: about 1 is perfect" alarming={misfit > 3} />
          <DemoStat value={`${fmt(100 * worst, worst < 0.01 ? 3 : 1)}%`} label="largest difference, of the peak" />
        </div>
        <Callout>
          {best ? <>One number fits all {FIRAS.length} points, to a few parts in a hundred thousand of the peak at most frequencies. Even enlarged 1,000 times there is hardly anything left. Only something opaque and all at one temperature glows like this, and empty space today is neither. It must have been, once.</> : misfit < 100 ? <>Very close. The errors of this measurement are so small that a few thousandths of a degree still show in the second picture.</> : <>{T > 2.725 ? 'Too warm: your curve is too bright.' : 'Too cold: your curve is too dim.'} Move the peak onto the points.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">COBE’s FIRAS instrument, D. Fixsen and colleagues, 1996. In the first picture the error bars would be thinner than the line. Points outside the second picture are left out.</p>
      </DemoControls>
    </DemoFrame>
  );
}

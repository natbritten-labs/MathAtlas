'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { sigma8 } from '@/lib/cosmology/structure';
import { flatUniverse, growth, OURS } from '@/lib/cosmology/universe';
import { ripplesOf } from '@/lib/cosmology/web';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sci, Stage } from '../shared/kit';
import { paintBox } from '../Web/paintBox';
import { Growing } from '../Web/Growing';
import { useBox } from '../Web/useBox';

const MIX = { matter: 0.315, baryons: 0.049, h: 0.674, streaming: 0 };
/** A universe already ruled by its dark energy, in which gentle ripples have all but stopped growing. */
const LATE = flatUniverse(0.03);
const RATIO = 0.6849 / 0.315;
/** Growth of gentle ripples for ever after, if dark energy were `x` times ours. Growth starts out equal to a. */
const lasting = (x: number) => 1.4373 / Math.cbrt(RATIO * x);
function erfc(x: number): number {
  const t = 1 / (1 + 0.5 * x);
  return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}
/** What would the sky look like if there were more dark energy? */
export function HowLargeDemo() {
  const [log, setLog] = useState(0);
  const x = 10 ** log;
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<{ v: number; cv: HTMLCanvasElement } | null>(null);
  const today = useMemo(() => growth(OURS, [1])[0].d, []);
  // Roughness on the scale of a large galaxy, a thousand billion suns, when it has stopped growing.
  const galaxy = useMemo(() => sigma8(ripplesOf(OURS, MIX), 1.4), []);
  const share = (v: number) => erfc((1.686 / Math.SQRT2 / galaxy) * (today / lasting(v)));
  const loud = (lasting(x) / today) ** 2;
  const sim = useBox(() => [{ dim: 2, side: 128, mesh: 256, width: 60, u: LATE, from: OURS, mix: MIX, loud, seed: 6 }], String(log), box);
  const f = share(x);
  return (
    <DemoFrame>
      <div ref={box} className="relative">
        <Growing progress={sim.progress} ready={sim.ready} />
        <Pair>
          <Panel title="The far future with this much dark energy">
            <Stage
              label="The web of matter when it has stopped growing"
              height={(w) => clamp(w * 0.92, 310, 400)}
              draw={(ctx, w, h) => {
                const b = sim.boxes[0];
                if (!b) return;
                if (picture.current?.v !== sim.version) {
                  const cv = picture.current?.cv ?? document.createElement('canvas');
                  paintBox(b, cv);
                  picture.current = { v: sim.version, cv };
                }
                const side = Math.max(w, h);
                ctx.drawImage(picture.current!.cv, (w - side) / 2, (h - side) / 2, side, side);
              }}
            />
          </Panel>
          <Panel title="Matter that ever gets into large galaxies">
            <Stage
              label="Share of matter in large galaxies against the amount of dark energy"
              height={(w) => clamp(w * 0.92, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0.01, 1e4], y: [0, 1], logX: true, xTicks: [0.01, 1, 100, 1e4], xText: (v) => (v === 0.01 ? '1/100' : v.toLocaleString('en-US')), yTicks: [0, 0.25, 0.5, 0.75, 1], yText: (v) => `${100 * v}%`, xName: 'dark energy, ours = 1', yName: 'share of all matter', left: 42 });
                const pts = Array.from({ length: 121 }, (_, i) => { const v = 10 ** (-2 + (6 * i) / 120); return [v, share(v)] as [number, number]; });
                c.fill(pts, INK.modelSoft);
                c.curve(pts, INK.model, 2.6);
                c.upright(1, INK.standard, [4, 4], 1.4);
                c.upright(x, INK.here, [], 1.4);
                c.dot(x, f, INK.here, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>share in large galaxies</Key>
          <Key colour={INK.standard} dashed>measured dark energy</Key>
          <Key colour={INK.here}>your choice</Key>
        </Legend>
        <LabeledSlider label="Dark energy, compared with ours" value={log} min={-2} max={4} step={0.05} displayValue={`${x >= 100 ? sci(x, 0) : fmt(x, x < 1 ? 2 : 1)} times`} onValueChange={setLog} />
        <div className="flex flex-wrap gap-2">
          {([[0, 'As measured'], [1, '10 times'], [2, '100 times'], [3, '1,000 times']] as const).map(([v, name]) => <ActionButton key={v} onClick={() => setLog(v)}>{name}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={f > 0.001 ? `${fmt(100 * f, f < 0.1 ? 1 : 0)}%` : f > 1e-12 ? sci(f, 0) : 'nothing'} label="of all matter ends up in large galaxies" />
          <DemoStat value={`${fmt(13.8 * 0.75 / Math.sqrt(x), x > 30 ? 2 : 1)} bn years`} label="roughly when dark energy takes over" />
        </div>
        <Callout>
          {log < -0.3 ? <>Less dark energy would have been fine for galaxies, too.</> : log < 0.5 ? <>Our amount leaves plenty of time for galaxies to form before it drives everything apart.</> : f > 0.02 ? <>It takes over earlier, and the web stops growing while it is still thin.</> : <>Space tears matter apart before it can gather. Hardly any large galaxies, so hardly any stars and planets, ever.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The first picture shows 290 million light years of today’s space in a flat world. The share follows the rule of W. Press and P. Schechter (1974) for halos of more than a thousand billion suns. All else is kept as in our universe.</p>
      </DemoControls>
    </DemoFrame>
  );
}

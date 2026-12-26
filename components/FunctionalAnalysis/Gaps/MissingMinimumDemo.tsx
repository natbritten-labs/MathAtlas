'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { N, type Curve } from '@/lib/functional-analysis/curves';
import { relaxWeierstrass, weierstrassCurve, weierstrassEnergy, weierstrassExact } from '@/lib/functional-analysis/spaces';
import { Callout, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, SketchPad, SMALL, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const STRAIGHT = (): Curve => Float64Array.from({ length: N }, (_, i) => -1 + (2 * (i + 1)) / (N + 1));
export function MissingMinimumDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [u, setU] = useState<Curve>(STRAIGHT);
  const [running, setRunning] = useRunning(false);
  const [e, setE] = useState(7);
  const eps = 10 ** (-e / 10);
  const energy = weierstrassEnergy(u);
  const [best, setBest] = useState(2 / 3);
  if (energy < best - 1e-12) setBest(energy);
  useSimLoop(() => setU((v) => relaxWeierstrass(v, 2)), running, box);
  const target = weierstrassExact(eps);
  return (
    <DemoFrame>
      <div ref={box}>
        <SketchPad
          f={u}
          onDraw={(c) => setU(c)}
          name="A curve from the lower corner to the upper one"
          axes={{ x: [-1, 1], xTicks: [-1, 0, 1], y: [-1.3, 1.3] }}
          height={(w) => clamp(w * 0.5, 220, 340)}
          under={(ctx, c) => {
            const zone = ctx.createLinearGradient(c.left, 0, c.right, 0);
            zone.addColorStop(0, 'rgba(251, 146, 60, 0.28)');
            zone.addColorStop(0.5, 'rgba(251, 146, 60, 0)');
            zone.addColorStop(1, 'rgba(251, 146, 60, 0.28)');
            ctx.fillStyle = zone;
            ctx.fillRect(c.left, c.top, c.right - c.left, c.bottom - c.top);
            c.curve(trace((x) => Math.atan(x / eps) / Math.atan(1 / eps), -1, 1, 600), INK.two, 1.8, [6, 4]);
            c.dot(-1, -1, INK.exact, 6);
            c.dot(1, 1, INK.exact, 6);
          }}
        />
        <Stage
          label={`Cost of your curve: ${fmt(energy, 3)}`}
          height={() => 70}
          draw={(ctx, w) => {
            const [l, r] = [14, w - 14];
            const X = (v: number) => l + clamp(Math.sqrt(v / 2), 0, 1) * (r - l);
            line(ctx, l, 34, r, 34, INK.axis, 3);
            for (const [v, c, n] of [[target, INK.two, 'his'], [energy, INK.one, 'yours']] as const) {
              line(ctx, X(v), 22, X(v), 46, c, 4);
              label(ctx, n, X(v), n === 'his' ? 12 : 58, c, 'center', SMALL);
            }
            label(ctx, '0: never reached', l + 4, 58, INK.dim, 'left', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>yours</Key>
          <Key colour={INK.two} dashed>Weierstrass’s curve with ε = {fmt(eps, 3)}</Key>
          <Key colour={INK.gap}>where climbing is dear</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => setRunning(!running)}>{running ? 'Stop' : 'Slide downhill'}</ActionButton>
          <ActionButton onClick={() => { setU(STRAIGHT()); setBest(2 / 3); }}>Straight line</ActionButton>
          <ActionButton onClick={() => setU(weierstrassCurve(eps))}>Take his curve</ActionButton>
        </div>
        <LabeledSlider label="ε in Weierstrass’s curve" value={e} min={1} max={30} onValueChange={setE} displayValue={fmt(eps, 3)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(energy, energy < 0.1 ? 4 : 2)} label="cost of your curve" />
          <DemoStat value={fmt(best, best < 0.1 ? 4 : 2)} label="your best so far" />
          <DemoStat value={fmt(target, target < 0.1 ? 4 : 2)} label="cost of his" />
        </div>
        <Callout tone={energy < 0.02 ? 'orange' : undefined}>
          {energy < 0.02
            ? <>Almost free, and almost a jump. A cost of 0 would need a curve that never climbs except at the very middle, and no continuous curve can do that and still get from −1 to 1.</>
            : <>The cost is slope² × position², added up along the way. Climbing in the middle is cheap, so do it all there. However good your curve is, a steeper one is better, so there is a lowest price that nobody ever pays.</>}
        </Callout>
        <DemoNote>The cost is ∫ x² u′(x)² dx for u(−1) = −1 and u(1) = 1. Your curve is joined up from {N} points, so on this grid sliding downhill does come to rest; the finer the grid, the lower. The marker for cost runs on a stretched scale.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

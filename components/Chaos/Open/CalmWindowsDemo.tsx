'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { henonFate } from '@/lib/chaos/open';
import { henon } from '@/lib/chaos/stretch';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Panel, sci, Stage, useTask } from '../shared/kit';

const N = 480;
const MIDDLE = 1.4;
/** Hénon's map at its famous setting looks chaotic for ever. Right beside it there are settings where it is not. */
export function CalmWindowsDemo() {
  const [centre, setCentre] = useState(1.32);
  const [zoom, setZoom] = useState(0.85);
  const [pick, setPick] = useState(0.5);
  const width = 10 ** -zoom;
  const [lo, hi] = [centre - width / 2, Math.min(1.44, centre + width / 2)];
  const { result, busy, fresh } = useTask('windows', { lo, hi, n: N }, `${lo}-${hi}`);
  const kinds = fresh && result ? result : [];
  const dial = lo + (hi - lo) * pick;
  const digits = Math.max(4, Math.ceil(zoom) + 4);
  const fate = useMemo(() => henonFate(dial), [dial]);
  const dust = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < 360; i++) {
      const a = lo + ((hi - lo) * (i + 0.5)) / 360;
      let [x, y] = [0, 0];
      for (let k = 0; k < 1200 && Math.abs(x) < 50; k++) {
        [x, y] = henon(a, x, y);
        if (k >= 1130 && Math.abs(x) < 2) out.push([a, x]);
      }
    }
    return out;
  }, [lo, hi]);
  const calm = kinds.filter((k) => k > 0).length;
  const lengths = [...new Set(kinds.filter((k) => k > 0))].sort((a, b) => a - b);
  const go = (c: number, z: number) => {
    setCentre(c);
    setZoom(z);
    setPick(0.5);
  };
  return (
    <DemoFrame>
      <Panel title="Values that come up at each setting, and below them what kind of motion it is">
        <Stage
          label="Values of Hénon's map against its dial, with a strip that marks cycles"
          height={(w) => clamp(w * 0.45, 260, 380)}
          pointer={{ start: (x, _y, w) => { setPick(clamp((x - 34) / (w - 46), 0, 1)); return {}; }, move: (x, _y, _s, w) => setPick(clamp((x - 34) / (w - 46), 0, 1)) }}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
            if (!d) return;
            e.preventDefault();
            setPick(clamp(pick + d / N, 0, 1));
          }}
          draw={(ctx, w, h) => {
            const ticks = [0.1, 0.5, 0.9].map((s) => lo + (hi - lo) * s);
            const c = chart(ctx, w, h, { x: [lo, hi], y: [-2.1, 1.5], xTicks: ticks, xText: (v) => v.toFixed(Math.min(7, digits - 1)), yTicks: [-1, 0, 1], xName: 'dial a', yName: 'x', left: 34, right: 12 });
            ctx.fillStyle = INK.crowd;
            for (const [a, x] of dust) ctx.fillRect(c.X(a), c.Y(x), 1.2, 1.2);
            const [y0, y1] = [c.Y(-1.6), c.Y(-2.05)];
            kinds.forEach((k, i) => {
              ctx.fillStyle = k > 0 ? INK.calm : k === 0 ? 'rgba(232,121,249,0.55)' : 'rgba(251,146,60,0.7)';
              const inset = k > 0 ? 0 : (y1 - y0) * 0.3;
              ctx.fillRect(c.X(lo + ((hi - lo) * i) / N), y0 + inset, (c.right - c.left) / N + 0.6, y1 - y0 - 2 * inset);
            });
            c.upright(dial, INK.theory, [4, 4]);
          }}
        />
      </Panel>
      <DemoControls>
        <Legend>
          <Key colour={INK.calm}>settles into a cycle (tall)</Key>
          <Key colour={INK.one}>no cycle found (short)</Key>
          <Key colour={INK.limit}>flies away (short)</Key>
          <Key colour={INK.theory} dashed>your dial</Key>
        </Legend>
        <LabeledSlider label="Dial" value={pick} min={0} max={1} step={1 / N} displayValue={dial.toFixed(digits)} onValueChange={setPick} />
        <LabeledSlider label="Width of the picture" value={zoom} min={0.6} max={6} step={0.05} displayValue={withMath(sci(width, 1))} onValueChange={(z) => { setCentre(clamp(dial, 1, 1.43)); setPick(0.5); setZoom(z); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(1.32, 0.85)}>Wide view</ActionButton>
          <ActionButton onClick={() => go(MIDDLE, 2)}>Around 1.4</ActionButton>
          <ActionButton onClick={() => go(1.4028, 3.2)}>A window beside 1.4</ActionButton>
          <ActionButton onClick={() => go(1.39945, 4.5)}>Closer still</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fate.kind === 'cycle' ? `cycle of ${fate.length}` : fate.kind === 'gone' ? 'flies away' : 'no cycle found'} label={fate.kind === 'wild' ? `at your dial; exponent ${fmt(fate.rate, 2)}` : 'at your dial'} />
          <DemoStat value={busy || !kinds.length ? '…' : `${calm} of ${N}`} label="settings here with a cycle" />
        </div>
        <Callout>
          {busy || !kinds.length
            ? 'Testing every setting in the picture.'
            : calm
              ? `Calm windows turn up among the chaotic settings. The cycles found here have ${lengths.length > 6 ? `between ${lengths[0]} and ${lengths[lengths.length - 1]}` : lengths.join(', ')} steps. Zoom in on a purple stretch, and more teal may appear.`
              : `None of the ${N} settings tested here has a cycle of up to 200 steps that draws the start (0, 0) in. That does not show that there is none in between.`}
        </Callout>
        <DemoNote>Hénon’s map with b = 0.3 from (0, 0), tested after 6,000 steps in ordinary double precision for cycles of up to 200 steps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

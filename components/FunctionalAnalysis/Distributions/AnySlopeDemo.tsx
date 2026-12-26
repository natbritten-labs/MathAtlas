'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { sample, shape, type Curve } from '@/lib/functional-analysis/curves';
import { askPieces, askSlope, bump, bumpSlope, slopeAndJumps } from '@/lib/functional-analysis/calculus';
import { arrow, Callout, chart, clamp, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, pointsOf, SketchPad, SMALL, Stage, trace } from '../shared/kit';

const JUMP = 0.2;
const PRESETS: Record<string, () => Curve> = {
  'One step': () => sample((x) => (x < 0.45 ? -0.5 : 0.6)),
  'Two steps and a ramp': () => sample((x) => (x < 0.25 ? 0.5 : x < 0.7 ? -0.6 + 1.6 * (x - 0.25) : -0.3)),
  Corner: () => sample((x) => 0.8 - 2.6 * Math.abs(x - 0.5)),
  Smooth: () => shape('wave'),
};
const PAD = { x: [0, 1] as const, y: [-1.2, 1.2] as const, left: 34, right: 12, top: 24, bottom: 30 };
export function AnySlopeDemo() {
  const [f, setF] = useState<Curve>(PRESETS['Two steps and a ramp']);
  const [c, setC] = useState(0.33);
  const [w, setW] = useState(0.16);
  const { slope, jumps } = useMemo(() => slopeAndJumps(f, JUMP), [f]);
  const round = askSlope(f, c, w);
  const parts = askPieces(f, JUMP, c, w);
  const most = Math.max(3, ...slope.map(Math.abs)) * 1.15;
  const lone = bumpPeak(w);
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={setF}
        name="A function, jumps allowed, with a test bump"
        axes={{ yName: 'f. Draw it, breaks and all' }}
        height={(q) => clamp(q * 0.4, 200, 270)}
        over={(_, v) => v.curve(trace((x) => bump(x, c, w), 0, 1, 300), INK.aid, 2)}
        overlay={(W, H) => <Grip x={layout(W, H, PAD).X(c)} y={layout(W, H, PAD).Y(1)} colour={INK.aid} name="The middle of the test bump" value={fmt(c, 2)} onMove={(x) => setC(clamp(layout(W, H, PAD).atX(x), w, 1 - w))} onNudge={(dx) => setC((v) => clamp(v + 0.02 * dx, w, 1 - w))} />}
      />
      <Stage
        label="The slope of f: an ordinary curve and a needle at each jump"
        height={(q) => clamp(q * 0.34, 180, 240)}
        draw={(ctx, W, H) => {
          const v = chart(ctx, W, H, { ...PAD, y: [-most, most], xTicks: [0, 0.5, 1], yTicks: [0], yName: `f′: a curve, plus a needle for every jump (${jumps.length})` });
          v.curve(pointsOf(slope, 0.5 / f.length, 1 - 0.5 / f.length), INK.one, 2.2);
          for (const j of jumps) {
            const y = clamp(j.size / 1.6, -1, 1) * most * 0.82;
            arrow(ctx, v.X(j.at), v.Y(0), v.X(j.at), v.Y(y), INK.gap, 3, 11);
            if (jumps.length < 7) label(ctx, `${fmt(j.size, 2)} δ`, v.X(j.at) + (j.at > 0.8 ? -8 : 8), v.Y(0) + (y > 0 ? -1 : 1) * Math.max(16, Math.abs(v.Y(y) - v.Y(0)) - 8), INK.gap, j.at > 0.8 ? 'right' : 'left', SMALL);
          }
        }}
      />
      <Stage
        label="The slope of the bump against f: the only thing the definition needs"
        height={(q) => clamp(q * 0.26, 140, 180)}
        draw={(ctx, W, H) => {
          const v = chart(ctx, W, H, { ...PAD, y: [-1.15 * lone, 1.15 * lone], xTicks: [0, 0.5, 1], yTicks: [0], yName: 'φ′, and −f φ′ filled: its area is the answer' });
          const area = Float64Array.from(f, (q, i) => -q * bumpSlope((i + 0.5) / f.length, c, w));
          v.inside(() => area.forEach((q, i) => { ctx.fillStyle = q > 0 ? INK.outSoft : INK.gapSoft; const x = v.X(i / f.length); ctx.fillRect(x, Math.min(v.Y(0), v.Y(q)), v.X((i + 1) / f.length) - x + 0.5, Math.abs(v.Y(q) - v.Y(0))); }));
          v.curve(trace((x) => bumpSlope(x, c, w), 0, 1, 400), INK.aid, 2);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>f, and its ordinary slope</Key>
          <Key colour={INK.aid}>φ, a smooth bump</Key>
          <Key colour={INK.gap}>jumps, as needles</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PRESETS).map(([name, make]) => <ActionButton key={name} onClick={() => setF(make())}>{name}</ActionButton>)}
        </div>
        <LabeledSlider label="Half-width of the bump" value={w} min={0.06} max={0.4} step={0.01} onValueChange={(v) => { setW(v); setC((q) => clamp(q, v, 1 - v)); }} displayValue={fmt(w, 2)} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(round, 3)} label="−∫ f φ′, by definition f′ asked about φ" />
          <DemoStat value={fmt(parts.smooth, 3)} label="from the ordinary slope" />
          <DemoStat value={fmt(parts.jumps, 3)} label="from the needles" />
          <DemoStat value={fmt(parts.smooth + parts.jumps, 3)} label="the two together" />
        </div>
        <Callout>
          {jumps.length
            ? <>The ordinary slope alone gives {fmt(parts.smooth, 3)}; the needles add {fmt(parts.jumps, 3)}, which is the size of each jump times the height of the bump there. Together they give the same number as the definition, which never asked f for a slope.</>
            : <>f has no jumps, so its slope is an ordinary function and the first two numbers agree. Draw a sudden step to make a needle appear.</>}
        </Callout>
        <DemoNote>Between neighbouring samples a step of more than {JUMP} counts as a jump, and any smaller one as part of the slope.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
/** The steepest slope of the test bump. */
const bumpPeak = (w: number) => Math.max(...trace((x) => bumpSlope(x, 0, w), -w, 0, 200).map((p) => p[1]));

'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { covered, lookAround, scatterSuns, SUN_RADIUS } from '@/lib/cosmology/night';
import { Callout, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, SMALL, Stage } from '../shared/kit';

const RAYS = 720;
const FARTHEST = 1000;
/** Light from every direction: in an endless and ageless forest of suns there is no gap to see through. */
export function DarkNightDemo() {
  const [age, setAge] = useState(120);
  const [density, setDensity] = useState(30);
  const [seed, setSeed] = useState(5);
  const suns = useMemo(() => scatterSuns(density, FARTHEST, seed), [density, seed]);
  const hits = useMemo(() => lookAround(suns, age, RAYS), [suns, age]);
  const share = hits.reduce((s, d) => s + (d < Infinity ? 1 : 0), 0) / RAYS;
  const expected = covered(density, age);

  return (
    <DemoFrame>
      <Stage
        label="Suns seen from above, with the lines of sight of an eye in the middle, and the ring of sky that it sees"
        height={(w) => clamp(w * 0.86, 330, 520)}
        draw={(ctx, w, h) => {
          const strip = 46;
          const R = (h - strip - 16) / 2;
          const [cx, cy] = [w / 2, R + 8];
          const view = clamp(age * 1.15, 60, FARTHEST);
          const k = R / view;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, w, h - strip - 4);
          ctx.clip();
          for (const s of suns) {
            const d = Math.hypot(s.x, s.y);
            if (d * k > Math.hypot(w, h)) continue;
            disc(ctx, cx + s.x * k, cy - s.y * k, Math.max(0.8, SUN_RADIUS * k), d < age ? INK.light : 'rgba(148, 163, 184, 0.35)');
          }
          const every = 4;
          for (let i = 0; i < RAYS; i += every) {
            const q = (2 * Math.PI * i) / RAYS;
            const d = Math.min(hits[i], age);
            line(ctx, cx, cy, cx + d * k * Math.cos(q), cy - d * k * Math.sin(q), hits[i] < Infinity ? 'rgba(253, 224, 71, 0.5)' : 'rgba(100, 116, 139, 0.16)', 1);
          }
          ctx.strokeStyle = INK.model;
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, age * k, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
          disc(ctx, cx, cy, 5, INK.here);
          ctx.restore();
          // The sky, unrolled.
          label(ctx, 'the whole sky, unrolled:', 8, h - strip + 2, INK.dim, 'left', SMALL);
          const top = h - strip + 12;
          ctx.fillStyle = '#02030a';
          ctx.fillRect(8, top, w - 16, 26);
          ctx.fillStyle = INK.light;
          for (let i = 0; i < RAYS; i++) if (hits[i] < Infinity) ctx.fillRect(8 + (i / RAYS) * (w - 16), top, (w - 16) / RAYS + 0.6, 26);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.model} dashed>how far light has had time to come</Key>
          <Key colour={INK.light} dot>suns we can see</Key>
          <Key colour="#64748b" dot>suns whose light is still on its way</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Age of this universe" value={age} min={20} max={FARTHEST} step={10} displayValue={age === FARTHEST ? '1,000 years, the most shown' : `${age} years`} onValueChange={setAge} />
          <LabeledSlider label="Suns in a patch 100 light years square" value={density} min={2} max={80} step={1} onValueChange={setDensity} />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Scatter again</ActionButton>
          <DemoStat value={`${fmt(100 * share, 0)}%`} label={`of the sky is as bright as a sun (${fmt(100 * expected, 0)}% expected)`} />
        </div>
        <Callout>
          {share > 0.97 ? <>Nearly every line of sight ends on a sun, so the whole sky blazes. It does not help that far suns look small: there are more of them, and the two effects cancel. A dark night tells you that this is not our universe.</> : share > 0.5 ? <>Most of the sky is alight already. Give the light more time and the gaps will close.</> : <>There are gaps. Light has had only {age} years to arrive, so suns beyond the dashed ring are still invisible. The night is dark because the suns have not been shining for ever.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">This land is flat and far more crowded than real space, or the picture would be empty. In our universe a line of sight would have to run for something like 10<sup>24</sup> light years to end on a star.</p>
      </DemoControls>
    </DemoFrame>
  );
}

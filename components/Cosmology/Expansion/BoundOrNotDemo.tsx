'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { balanceRadius, pairPath } from '@/lib/cosmology/gravity';
import { LY } from '@/lib/cosmology/universe';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Stage } from '../shared/kit';

const H0 = 67.4;
const DARK = 0.685;
const PRESETS = [
  { value: 'local', label: 'Milky Way and Andromeda', mass: 12.6, gap: 0.77, v: -110 },
  { value: 'edge', label: 'On the brink', mass: 13, gap: 3, v: 60 },
  { value: 'virgo', label: 'The Virgo cluster and us', mass: 14.8, gap: 16.5, v: 1000 },
  { value: 'far', label: 'Two far galaxies', mass: 12.3, gap: 12, v: 809 },
] as const;
/** Gravity against expansion: which pairs fall together and which drift apart for ever. */
export function BoundOrNotDemo() {
  const [mass, setMass] = useState<number>(PRESETS[0].mass);
  const [gap, setGap] = useState<number>(PRESETS[0].gap);
  const [v, setV] = useState<number>(PRESETS[0].v);
  const until = 40;
  const path = useMemo(() => pairPath(10 ** mass, gap, v, DARK, H0, until), [mass, gap, v]);
  // The first time they come close, after which real galaxies merge and do not swing on.
  const met = path.findIndex((p, i) => i > 3 && p.r < Math.min(0.12, 0.4 * gap));
  const shown = met > 0 ? path.slice(0, met + 1) : path;
  const flow = path.map((p) => [p.t, gap * Math.exp((p.t * H0) / 977.792)] as [number, number]);
  const balance = balanceRadius(10 ** mass, DARK, H0);
  const end = shown[shown.length - 1];
  const top = Math.max(gap * 1.6, Math.min(gap * 6, Math.max(...shown.map((p) => p.r)) * 1.15));
  const lost = end.r > balance;
  const turned = shown.findIndex((p, i) => i > 0 && p.r < shown[i - 1].r) > 0;
  const preset = PRESETS.find((p) => p.mass === mass && p.gap === gap && p.v === v)?.value ?? 'own';
  const step = [0.2, 0.5, 1, 2, 5, 10, 20, 50].find((s) => top / s <= 5) ?? 50;
  return (
    <DemoFrame>
      <Stage
        label="Distance between two galaxies through future time"
        height={(w) => clamp(w * 0.6, 300, 420)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, until], y: [0, top], xTicks: [0, 10, 20, 30, 40], yTicks: Array.from({ length: 6 }, (_, i) => i * step).filter((x) => x <= top), xName: 'billions of years from now', yName: 'distance apart, millions of parsecs', xText: (x) => (x ? String(x) : 'now') });
          if (balance < top) c.level(balance, INK.energy, [6, 4], 1.6);
          c.curve(flow, INK.old, 1.6, [5, 4]);
          c.curve(shown.map((p) => [p.t, p.r]), INK.model, 3);
          c.dot(0, gap, INK.here, 5);
          if (met > 0) c.dot(end.t, end.r, INK.gas, 7);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>their distance</Key>
          <Key colour={INK.old} dashed>if they only went with the flow</Key>
          <Key colour={INK.energy} dashed>where dark energy’s push equals their pull</Key>
        </Legend>
        <OptionGroup aria-label="Pair" value={preset} onValueChange={(x) => { const p = PRESETS.find((q) => q.value === x); if (p) { setMass(p.mass); setGap(p.gap); setV(p.v); } }} options={[...PRESETS.map(({ value, label }) => ({ value: value as string, label })), { value: 'own', label: 'Your own' }]} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass of both" value={mass} min={11} max={15.5} step={0.1} displayValue={`${fmt(10 ** (mass - 12), mass < 12 ? 1 : 0)} trillion suns`} onValueChange={setMass} />
          <LabeledSlider label="Distance now" value={gap} min={0.3} max={20} step={0.01} displayValue={`${fmt(gap, 2)} Mpc, ${fmt(gap * LY, 0)} million ly`} onValueChange={setGap} />
          <LabeledSlider label="Moving apart at" value={v} min={-300} max={1500} step={1} displayValue={`${fmt(v, 0)} km/s`} onValueChange={setV} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(balance, 1)} Mpc`} label="pull and push cancel at this distance" />
          <DemoStat value={met > 0 ? `in ${fmt(end.t, 0)} bn years` : 'not in 40 bn years'} label="they meet, if they move straight along the line between them" />
        </div>
        <Callout>
          {met > 0 ? <>Gravity wins.{turned && v > 0 ? ' They drift apart for a while, stop, and fall back.' : ''} Such pairs have left the expansion behind. The same goes, far more strongly, for everything smaller: galaxies, the solar system, the Earth and you do not grow with the universe.</> : lost ? <>They get past the pink line, where the push of dark energy overcomes their pull, and from then on part ever faster. Whatever is not held together by gravity today probably never will be.</> : <>They have neither met nor escaped within 40 billion years. Close to the pink line, pull and push nearly cancel, and small changes decide.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Two point masses on a straight line, with the rest of the universe’s matter left out. Real galaxies also move sideways: whether the Milky Way and Andromeda will ever merge is uncertain, about even odds within ten billion years by one estimate of 2025 (T. Sawala and colleagues).</p>
      </DemoControls>
    </DemoFrame>
  );
}

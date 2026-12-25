'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { NO_CHANGE, outcome, speedAt, speedsSeen, type Change } from '@/lib/cosmology/tension';
import { HUBBLE_VALUES } from '@/lib/relativity/data/hubble';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, Stage, trace } from '../shared/kit';

const BEFORE = outcome(NO_CHANGE);
const LADDER = HUBBLE_VALUES.find((v) => v.name === 'Distance Network')!;
/** How much larger than life the changes are drawn in the first picture. */
const BIGGER = 5;
const PRESETS: readonly { name: string; change: Change }[] = [
  { name: 'Standard model', change: NO_CHANGE },
  { name: 'A burst of early energy', change: { early: 0.107, extra: 0, dark: 1.083, w: -1 } },
  { name: 'A fourth neutrino', change: { early: 0, extra: 1, dark: 1.13, w: -1 } },
  { name: 'Stranger dark energy', change: { early: 0, extra: 0, dark: 1, w: -1.2 } },
];
/** Change the physics of the young or the old universe, hold the angle of the spots, and see what the Hubble constant does. */
export function ShorterRulerDemo() {
  const [change, setChange] = useState<Change>(PRESETS[1].change);
  const set = (part: Partial<Change>) => setChange((c) => ({ ...c, ...part }));
  const now = useMemo(() => outcome(change), [change]);
  const seen = useMemo(() => speedsSeen(now.ruler), [now]);
  const curve = useMemo(() => trace((z) => speedAt(now.universe, z), 0, 2.6, 90), [now]);
  const old = useMemo(() => trace((z) => speedAt(BEFORE.universe, z), 0, 2.6, 90), []);
  const gap = (now.h0 - LADDER.value) / LADDER.error;
  const meets = Math.abs(gap) < 2;
  // Best that any flat universe with a constant does is about 10 for these 13 distances.
  const fits = now.galaxies < 20;
  const shorter = now.ruler < BEFORE.ruler - 0.3;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The same angle in the oldest light">
          <Stage
            label="Two rulers of different length seen at the same angle, so the shorter one is nearer"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const eye = [w / 2, h - 34] as const;
              const full = h - 110;
              const wide = Math.min(0.42 * w, 170) / full;
              const draw = (share: number, colour: string, dash: number[]) => {
                const far = full * (1 + BIGGER * (share - 1));
                const half = far * wide;
                line(ctx, eye[0], eye[1], eye[0] - half, eye[1] - far, colour, 1.4, dash);
                line(ctx, eye[0], eye[1], eye[0] + half, eye[1] - far, colour, 1.4, dash);
                line(ctx, eye[0] - half, eye[1] - far, eye[0] + half, eye[1] - far, colour, dash.length ? 2 : 5, dash);
                return eye[1] - far;
              };
              const y0 = draw(1, INK.standard, [5, 4]);
              const y1 = draw(now.distance / BEFORE.distance, INK.model, []);
              const same = Math.abs(y0 - y1) < 30;
              if (!same) label(ctx, `standard ruler: ${fmt(BEFORE.ruler, 0)} Mpc`, w / 2, y0 - 12, INK.standard, 'center');
              label(ctx, `your ruler: ${fmt(now.ruler, 0)} Mpc`, w / 2, y1 + (y1 > y0 || same ? 18 : -12), INK.model, 'center');
              label(ctx, 'us', eye[0], eye[1] + 14, INK.here, 'center');
              ctx.fillStyle = INK.here;
              ctx.beginPath();
              ctx.arc(eye[0], eye[1], 4, 0, 7);
              ctx.fill();
            }}
          />
        </Panel>
        <Panel title="How fast space has grown">
          <Stage
            label="Speed of expansion against redshift, with the values from galaxies and from the local ladder"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-0.08, 2.6], y: [54, 82], xTicks: [0, 0.5, 1, 1.5, 2, 2.5], yTicks: [55, 60, 65, 70, 75, 80], xName: 'redshift: earlier →', yName: 'speed, km/s for what is a megaparsec now', left: 30 });
              c.curve(old, INK.standard, 1.6, [5, 4]);
              c.curve(curve, INK.model, 2.6);
              seen.forEach((p) => c.dot(p.z, p.v, INK.light, 4, p.error));
              c.dot(0, LADDER.value, INK.data, 5, LADDER.error);
              label(ctx, 'ladder', c.X(0) + 9, c.Y(LADDER.value) - 8, INK.data, 'left');
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>your universe</Key>
          <Key colour={INK.standard} dashed>standard model</Key>
          <Key colour={INK.light} dot>DESI’s galaxies, if your ruler is right</Key>
          <Key colour={INK.data} dot>local measurements, 2026</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setChange(p.change)}>{p.name}</ActionButton>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Extra energy in the first 100,000 years" value={change.early} min={0} max={0.15} step={0.001} displayValue={`${fmt(100 * change.early, 1)}% at most`} onValueChange={(early) => set({ early })} />
          <LabeledSlider label="Extra kinds of neutrino" value={change.extra} min={0} max={1.2} step={0.05} displayValue={fmt(change.extra, 2)} onValueChange={(extra) => set({ extra })} />
          <LabeledSlider label="Dark matter, against the standard" value={change.dark} min={0.94} max={1.16} step={0.001} displayValue={`${change.dark >= 1 ? '+' : '−'}${fmt(Math.abs(100 * (change.dark - 1)), 1)}%`} onValueChange={(dark) => set({ dark })} />
          <LabeledSlider label="Pressure of dark energy, w" value={change.w} min={-1.3} max={-0.85} step={0.01} displayValue={fmt(change.w, 2)} onValueChange={(w) => set({ w })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(now.h0, 1)} label="Hubble constant that keeps the angle" tone={meets ? undefined : 'rose'} />
          <DemoStat value={`${fmt(Math.abs(gap), 1)} σ`} label={`from the ladder’s ${LADDER.value} ± ${LADDER.error}`} tone={meets ? undefined : 'rose'} />
          <DemoStat value={fmt(now.galaxies, 0)} label="misfit χ² to 13 distances of galaxies; 10 is good" tone={fits ? undefined : 'rose'} />
          <DemoStat value={`${fmt(now.ruler, 1)} Mpc`} label="length of the sound ruler" />
        </div>
        <Callout>
          {meets && fits && shorter ? <>This meets the ladder and fits the galaxies. The ruler is {fmt(100 * (1 - now.ruler / BEFORE.ruler), 1)}% shorter, so everything measured with it is nearer. What is not tested here: such a change also alters the small spots in the microwave background, and they leave little room for it.</>
            : meets && !fits ? <>This meets the ladder and misses the galaxies. {shorter ? 'The curve has the wrong shape for them. Try a little more or less dark matter.' : 'The ruler has kept its length, so their points stay where they were, and the curve can only bend up at the very end.'}</>
              : fits ? <>The galaxies are content with this, but the ladder is still {fmt(Math.abs(gap), 1)} standard errors away.</>
                : <>Neither the ladder nor the galaxies like this one. The standard model is somewhat off for both, too.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Everything is computed with the expansion alone. The extra energy peaks at redshift 3,500 and then thins out faster than light does. The first picture shows changes {BIGGER} times too large, and its angle, really 0.6°, much too wide. Galaxies: DESI DR2; the pictures show those of its distances that lie along the line of sight. Local value: {LADDER.source}.</p>
      </DemoControls>
    </DemoFrame>
  );
}

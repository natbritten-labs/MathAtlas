'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { census } from '@/lib/cosmology/nbody';
import { sigma8 } from '@/lib/cosmology/structure';
import { flatUniverse, yearsAt } from '@/lib/cosmology/universe';
import { Callout, clamp, fmt, INK, Key, label, LabeledSlider, Legend, PlayButtons, SMALL, Stage, years } from '../shared/kit';
import { ripplesOf } from '@/lib/cosmology/web';
import { Growing } from './Growing';
import { useBox } from './useBox';
import { paintBox } from './paintBox';

const SIDE = 100;
const OURS = { dark: 0.265, energy: 0.685, loud: 1 };
/** Gravity turns tiny ripples into a web: a particle simulation of a slab of universe. */
export function GrowWebDemo() {
  const [mix, setMix] = useState({ dark: OURS.dark, loud: 1 });
  const [seed, setSeed] = useState(12);
  const box = useRef<HTMLDivElement>(null);
  const picture = useRef<{ v: number; cv: HTMLCanvasElement } | null>(null);
  const matter = mix.dark + 0.049;
  const u = useMemo(() => flatUniverse(matter), [matter]);
  const recipe = useMemo(() => ({ matter, baryons: 0.049, h: 0.674, streaming: 0 }), [matter]);
  const rough = useMemo(() => sigma8(ripplesOf(u, recipe)) * Math.sqrt(mix.loud), [u, recipe, mix.loud]);
  const sim = useBox(() => [{ dim: 2, side: 256, mesh: 512, width: SIDE, u, mix: recipe, loud: mix.loud, seed }], `${mix.dark}|${mix.loud}|${seed}`, box);
  const b = sim.boxes[0];
  const count = useMemo(() => (b ? census(b, 10, 0.2) : null), [b]);
  const set = (part: Partial<typeof mix>) => setMix((m) => ({ ...m, ...part }));
  return (
    <DemoFrame>
      <div ref={box} className="relative">
        <Growing progress={sim.progress} ready={sim.ready} />
        <Stage
          label="Matter in a slab of the universe, drawn together by gravity into threads and knots"
          height={(w) => clamp(w * 0.62, 340, 520)}
          draw={(ctx, w, h) => {
            if (!b) return;
            if (picture.current?.v !== sim.version) {
              const cv = picture.current?.cv ?? document.createElement('canvas');
              paintBox(b, cv);
              picture.current = { v: sim.version, cv };
            }
            // The box repeats itself, so a wide stage shows part of it twice.
            const side = Math.round(Math.max(h, w / 1.6));
            ctx.imageSmoothingEnabled = true;
            for (let x = 0; x < w; x += side) ctx.drawImage(picture.current!.cv, x, (h - side) / 2, side, side);
            const bar = (side * 20) / SIDE;
            ctx.fillStyle = INK.here;
            ctx.fillRect(14, h - 14, bar, 2);
            label(ctx, `${fmt((20 / 0.674) * 3.2616, 0)} million light years${sim.a < 0.95 ? ' today' : ''}`, 14, h - 25, INK.here, 'left', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour="#2d1b69" dot>nearly empty</Key>
          <Key colour="#7e3abe" dot>average</Key>
          <Key colour="#f47264" dot>ten times as dense</Key>
          <Key colour="#fdf6d8" dot>a hundred times</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Dark matter; dark energy fills up the rest" value={mix.dark} min={0} max={0.95} step={0.005} displayValue={`${fmt(100 * mix.dark, 1)}%`} onValueChange={(dark) => set({ dark })} />
          <LabeledSlider label="Strength of the first ripples" value={Math.log10(mix.loud)} min={-1} max={1} step={0.05} displayValue={`${fmt(mix.loud, mix.loud < 1 ? 2 : 1)} × real`} onValueChange={(v) => set({ loud: Number((10 ** v).toPrecision(3)) })} />
        </div>
        <PlayButtons running={sim.playing} onToggle={sim.toggle}>
          <ActionButton onClick={sim.replay}>Grow it from the start</ActionButton>
          <ActionButton onClick={sim.finish}>Jump to today</ActionButton>
        </PlayButtons>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMix({ dark: OURS.dark, loud: 1 })}>Our universe</ActionButton>
          <ActionButton onClick={() => setMix({ dark: 0, loud: 1 })}>No dark matter</ActionButton>
          <ActionButton onClick={() => setMix({ dark: 0.95, loud: 1 })}>No dark energy</ActionButton>
          <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Another corner of space</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sim.ready ? years(yearsAt(u, sim.a)).replace(' years', '') : '…'} label="years after the bang" />
          <DemoStat value={count ? `${fmt(100 * count.clumped, 0)}%` : '…'} label="of the matter is in knots, over ten times the average" />
          <DemoStat value={count ? `${fmt(100 * count.void, 0)}%` : '…'} label="of space is nearly empty" />
          <DemoStat value={fmt(rough, 2)} label="roughness σ_{8} today; measured: about 0.81" />
        </div>
        <Callout>
          {!sim.ready ? <>The computer starts from the tiny ripples of the young universe and lets gravity do the rest.</> : sim.a < 0.12 ? <>Almost smooth. Places with a little more matter pull a little harder, and so they get more.</> : mix.dark < 0.03 ? <>Without dark matter the ripples were kept small by the pressure of light until the fog cleared, and what is left has had too little weight and time. Almost nothing has formed. No galaxies, and nobody to look at them.</> : mix.dark > 0.8 ? <>With matter only, gravity never lets go. The knots are larger and the web is coarser than in the real sky, and the galaxies in it would move much too fast.</> : mix.loud > 2.5 ? <>Strong ripples collapse early into heavy clumps.</> : mix.loud < 0.4 ? <>Weak ripples: the web comes late, and it stays thin.</> : sim.a > 0.95 ? <>Threads, knots and great voids. Maps of real galaxies look like this too. Dark energy has nearly stopped the growth by now: things that are not yet falling together never will.</> : <>First sheets and threads, then knots where threads meet. Matter flows along the threads, and the voids empty.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">65,536 particles that move live in your browser, with the ripples that Planck measured as their start. The world here is flat, so its particles are long rods seen from the end. This makes the threads finer than in space, and the numbers in the second and third box larger. Stars and gas pressure are left out. The roughness comes from a simple formula for the ripples and is good to about 4%.</p>
      </DemoControls>
    </DemoFrame>
  );
}

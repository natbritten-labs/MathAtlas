'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { rulerMisfit, rulerModel } from '@/lib/cosmology/ruler';
import { flatUniverse } from '@/lib/cosmology/universe';
import { rulerChi2 } from '@/lib/relativity/cosmology';
import { CMB_ANGLE, DESI_DR2 } from '@/lib/relativity/data/desi-dr2';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, tags } from '../shared/kit';

const DEG = 180 / Math.PI;
const H0 = 67.4;
/** c/H0 in Mpc: divided by the ruler's length it sets every distance. */
const REACH = 299792.458 / H0;
const ZS = Array.from({ length: 90 }, (_, i) => 0.2 * (1500 / 0.2) ** (i / 89));
const ACROSS = DESI_DR2.filter((d) => d.kind === 'DM');
/** One ruler, seen at eight distances: DESI's galaxies and the microwave background. */
export function RulerSkyDemo() {
  const [matter, setMatter] = useState(0.6);
  const [ruler, setRuler] = useState(147);
  const u = useMemo(() => flatUniverse(matter), [matter]);
  const curve = useMemo(() => rulerModel(u, REACH / ruler, ZS).map((m, i) => [ZS[i], DEG / m.DM] as [number, number]), [u, ruler]);
  const at = useMemo(() => rulerModel(u, REACH / ruler, DESI_DR2.map((d) => d.z)), [u, ruler]);
  const miss = useMemo(() => rulerMisfit(u, REACH / ruler), [u, ruler]);
  const all = miss.galaxies + miss.background;
  const fit = () => {
    let best = { m: 0.3, s: 30, c: Infinity };
    for (let m = 0.2; m < 0.45; m += 0.0005) {
      const { chi2, scale } = rulerChi2(flatUniverse(m), true);
      if (chi2 < best.c) best = { m, s: scale, c: chi2 };
    }
    setMatter(Number(best.m.toFixed(4)));
    setRuler(Number((REACH / best.s).toFixed(1)));
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="How large the ruler looks">
          <Stage
            label="Angle of the ruler on the sky against redshift"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.2, 1500], y: [0.4, 12], logX: true, logY: true, xTicks: [0.5, 2, 10, 100, 1000], yTicks: [0.5, 1, 2, 5, 10], yText: (v) => `${v}°`, xName: 'redshift', yName: 'angle on the sky', left: 38 });
              c.curve(curve, INK.model, 2.6);
              ACROSS.forEach((d) => c.dot(d.z, DEG / d.value, INK.data, 4.5, (DEG * Math.sqrt(d.variance)) / d.value ** 2));
              c.dot(CMB_ANGLE.z, DEG / CMB_ANGLE.value, INK.light, 5.5);
              const tag = tags(ctx, w);
              tag('galaxies', c.X(1.1), c.Y(3.6), INK.data);
              tag('microwave background', c.X(CMB_ANGLE.z) - 10, c.Y(DEG / CMB_ANGLE.value), INK.light, 'right');
            }}
          />
        </Panel>
        <Panel title="Measured distances, compared with your universe">
          <Stage
            label="Differences between measured and computed distances, in percent"
            height={(w) => clamp(w * 0.95, 320, 410)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.2, 2.8], y: [-22, 22], logX: true, xTicks: [0.3, 0.5, 1, 2], yTicks: [-20, -10, 0, 10, 20], yText: (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`, xName: 'redshift', yName: 'farther than computed ↑', left: 42 });
              c.level(0, INK.model, [], 1.8);
              DESI_DR2.forEach((d, i) => {
                const m = at[i][d.kind];
                const y = 100 * (d.value / m - 1);
                if (Math.abs(y) < 22) c.dot(d.z * (d.kind === 'DH' ? 1.03 : 0.985), y, d.kind === 'DH' ? INK.energy : INK.data, 4, (100 * Math.sqrt(d.variance)) / m);
              });
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>your universe</Key>
          <Key colour={INK.data} dot>ruler across the line of sight</Key>
          <Key colour={INK.energy} dot>ruler along it</Key>
          <Key colour={INK.light} dot>spots in the oldest light</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Matter; the rest is dark energy" value={matter} min={0.1} max={1} step={0.0005} displayValue={`${fmt(100 * matter, 1)}%`} onValueChange={setMatter} />
          <LabeledSlider label="Length of the ruler" value={ruler} min={110} max={190} step={0.1} displayValue={`${fmt(ruler, 1)} Mpc`} onValueChange={setRuler} />
        </div>
        <ActionButton onClick={fit}>Best fit</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(miss.galaxies, 0)} label="misfit χ² of 13 distances from galaxies" alarming={miss.galaxies > 30} />
          <DemoStat value={fmt(miss.background, 0)} label="misfit χ² of the oldest light" alarming={miss.background > 9} />
          <DemoStat value={fmt((H0 * ruler) / 147.1, 1)} label="Hubble constant, if the ruler is really 147.1 Mpc" />
        </div>
        <Callout>
          {all < 25 ? <>One curve goes through a ruler seen in galaxies a few billion light years away and through the same ruler seen on the oldest light there is. It takes {fmt(100 * matter, 0)}% matter. Only the product of the ruler and the Hubble constant is measured. The physics of the young universe says that the ruler is 147 Mpc long, and then the Hubble constant must be about {fmt((H0 * ruler) / 147.1, 0)}.</> : matter > 0.45 ? <>With this much matter the universe has been slowing down hard, and its distances come out too short beside each other. No length of the ruler repairs this. Try less matter.</> : matter < 0.24 ? <>Too little matter: now the far distances are too long.</> : <>The mix is about right. Now change the length of the ruler, or press “Best fit”.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">DESI, second data release, 2025, and the Planck satellite, 2018. Points outside the second picture are left out. The Hubble constant is held at 67.4 km/s/Mpc for the slider of the ruler. The length at which sound stopped for the light is 2% shorter than for the gas, and this is allowed for.</p>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { PLANCK_EE, PLANCK_TE, PLANCK_TT, type Band } from '@/lib/cosmology/data/planck';
import { PLANCK, type Recipe } from '@/lib/cosmology/recombination';
import { FIT_TOP, skyMisfit } from '@/lib/cosmology/skyfit';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sci, Stage, useTask, type Axes } from '../shared/kit';

const WRONG: Recipe = { ...PLANCK, h: 0.55, baryons: 0.034, dark: 0.2, tilt: 1.05, strength: 2.8e-9 };
const X = { x: [30, FIT_TOP] as [number, number], xTicks: [200, 400, 600, 800], xText: (l: number) => `${fmt(180 / l, l > 500 ? 2 : 1)}°`, xName: 'size on the sky', left: 42 };
const TT: Axes = { ...X, y: [0, 9000], yTicks: [0, 2000, 4000, 6000, 8000], yName: 'temperature, μK²' };
const TE: Axes = { ...X, y: [-190, 190], yTicks: [-100, 0, 100], yName: 'temperature with polarisation, μK²' };
const EE: Axes = { ...X, y: [0, 48], yTicks: [0, 20, 40], yName: 'polarisation, μK²' };
/** Fit the recipe of the universe to Planck's measurements, by hand or by the computer. */
export function FitPeaksDemo() {
  const [recipe, setRecipe] = useState<Recipe>(WRONG);
  const [fitting, setFitting] = useState(false);
  const [rounds, setRounds] = useState(0);
  const [settled, setSettled] = useState(false);
  const key = JSON.stringify(recipe);
  const { result: sky } = useTask('sky', { recipe, top: 900 }, key);
  const step = useTask('improve', { recipe }, key, fitting);
  const miss = useMemo(() => (sky ? skyMisfit(sky) : null), [sky]);
  const { result: better, busy: waiting } = step;
  useEffect(() => {
    if (!fitting || waiting || !better) return;
    setRounds((r) => r + 1);
    if (better.before - better.chi2 < 1 || rounds > 10) {
      setFitting(false);
      setSettled(true);
    } else setRecipe(better.recipe);
    // `rounds` only counts; a new answer is what sets this off.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [better, waiting, fitting]);
  const set = (part: Partial<Recipe>) => {
    setFitting(false);
    setSettled(false);
    setRecipe((r) => ({ ...r, ...part }));
  };
  const plot = (axes: Axes, data: readonly Band[], line: 'tt' | 'te' | 'ee') => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const c = chart(ctx, w, h, axes);
    if (line === 'te') c.level(0, INK.axis);
    data.filter((b) => b[0] < FIT_TOP).forEach(([l, p, e]) => c.dot(l, p, INK.data, 2.8, e));
    if (sky) c.curve(Array.from({ length: FIT_TOP - 30 }, (_, i) => [i + 30, sky[line][i + 30]]), INK.model, 2.4);
  };
  const matter = (recipe.baryons + recipe.dark) / recipe.h ** 2;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Your recipe against the sky">
          <Stage label="Temperature spectrum, computed and measured" height={(w) => clamp(w * 0.95, 320, 400)} draw={plot(TT, PLANCK_TT, 'tt')} />
        </Panel>
        <Panel title="The same, in the polarisation of the light">
          <Stage label="Temperature and polarisation together, computed and measured" height={(w) => clamp(w * 0.475, 160, 200)} draw={plot(TE, PLANCK_TE, 'te')} />
          <Stage label="Polarisation spectrum, computed and measured" height={(w) => clamp(w * 0.475, 160, 200)} draw={plot(EE, PLANCK_EE, 'ee')} />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>computed from your recipe</Key>
          <Key colour={INK.data} dot>measured by Planck</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Ordinary matter, Ω_{b}h^{2}" value={recipe.baryons} min={0.008} max={0.05} step={0.0002} displayValue={recipe.baryons.toFixed(4)} onValueChange={(baryons) => set({ baryons })} />
          <LabeledSlider label="Dark matter, Ω_{c}h^{2}" value={recipe.dark} min={0.03} max={0.3} step={0.001} displayValue={recipe.dark.toFixed(3)} onValueChange={(dark) => set({ dark })} />
          <LabeledSlider label="Hubble constant" value={recipe.h * 100} min={40} max={100} step={0.5} displayValue={`${fmt(recipe.h * 100, 1)} km/s/Mpc`} onValueChange={(v) => set({ h: v / 100 })} />
          <LabeledSlider label="Tilt: ripples large against small" value={recipe.tilt} min={0.75} max={1.2} step={0.005} displayValue={recipe.tilt.toFixed(3)} onValueChange={(tilt) => set({ tilt })} />
          <LabeledSlider label="Strength of the first ripples" value={recipe.strength * 1e9} min={1} max={4} step={0.02} displayValue={`${fmt(recipe.strength * 1e9, 2)} billionths`} onValueChange={(v) => set({ strength: v * 1e-9 })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setRounds(0); setSettled(false); setFitting(!fitting); }}>{fitting ? 'Stop' : 'Let the computer fit it'}</ActionButton>
          <ActionButton onClick={() => { setRecipe(WRONG); setFitting(false); setSettled(false); }}>Back to a bad guess</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={miss ? (miss.chi2 > 1e5 ? sci(miss.chi2, 1) : fmt(miss.chi2, 0)) : '…'} label={`misfit χ², for ${miss?.points ?? 81} points`} alarming={!!miss && miss.chi2 > 600} />
          <DemoStat value={`${fmt((100 * recipe.baryons) / recipe.h ** 2, 1)}%`} label="ordinary matter" />
          <DemoStat value={`${fmt((100 * recipe.dark) / recipe.h ** 2, 0)}%`} label="dark matter" />
          <DemoStat value={`${fmt(100 * (1 - matter), 0)}%`} label={matter > 1 ? 'dark energy: impossible to fill' : 'dark energy, if space is flat'} alarming={matter > 1} />
        </div>
        <Callout>
          {fitting ? <>Round {rounds + 1}. The computer nudges each of the five numbers in turn, sees how the curves react, and works out the best next step.</> : settled && better ? <>Settled. The light alone says: ordinary matter {fmt((100 * recipe.baryons) / recipe.h ** 2, 1)}%, dark matter {fmt((100 * recipe.dark) / recipe.h ** 2, 0)}%, Hubble constant {fmt(recipe.h * 100, 1)} ± {fmt(better.errors.h * 100, 1)}, tilt {recipe.tilt.toFixed(3)}. Planck’s own full analysis gave 4.9%, 26%, 67.4 ± 0.5 and 0.965.</> : miss && miss.chi2 < 600 ? <>You are close. With five numbers you match {miss.points} measurements.</> : <>Not this universe. Try to get the first peak right, then the others. Every number moves several things at once, which is what makes the fit hard, and its answer trustworthy.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Only spots larger than a fifth of a degree are used. The solver itself is off by a percent or so in places, several times Planck’s errors, so the misfit cannot get down to about 76 as it would for perfect theory. Points are treated as independent. The share of light scattered again by the first stars is held fixed.</p>
      </DemoControls>
    </DemoFrame>
  );
}

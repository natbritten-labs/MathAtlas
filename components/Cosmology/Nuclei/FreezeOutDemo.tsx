'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { balance, cook, race, STANDARD_NUCLEI } from '@/lib/cosmology/nuclei';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, tags } from '../shared/kit';

const X = { x: [0.01, 1000] as [number, number], logX: true, xTicks: [0.01, 0.1, 1, 10, 100, 1000], xText: (t: number) => (t === 1 ? '1 s' : t === 100 ? '100 s' : t === 0.01 ? '0.01 s' : ''), xName: 'time since the bang' };
const ZERO = Math.log10(STANDARD_NUCLEI.lifetime);
/** Neutrons and protons change into each other until space grows faster than they can. */
export function FreezeOutDemo() {
  const [logLife, setLogLife] = useState(ZERO);
  const [families, setFamilies] = useState(3);
  const lifetime = 10 ** logLife;
  const weak = STANDARD_NUCLEI.lifetime / lifetime;
  const h = useMemo(() => cook({ ...STANDARD_NUCLEI, lifetime, families }), [lifetime, families]);
  const run = useMemo(() => race(h, lifetime), [h, lifetime]);
  const last = run.find((r) => r.weak < r.growth) ?? run[run.length - 1];
  const seen = useMemo(() => h.steps.filter((s, i) => i % 3 === 0 && s.t > 0.006 && s.t < 1300), [h]);
  const kept = h.steps.find((s) => s.t >= last.t) ?? h.steps[0];
  const helium = h.final.helium;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The race, in events per second">
          <Stage
            label="Rate at which neutrons and protons change kind, and expansion rate, against time"
            height={(w) => clamp(w * 0.85, 290, 390)}
            draw={(ctx, w, hh) => {
              const c = chart(ctx, w, hh, { ...X, y: [1e-4, 1e4], logY: true, yTicks: [1e-4, 1e-2, 1, 100, 1e4], yText: (v) => ({ '-4': '0.0001', '-2': '0.01', '0': '1', '2': '100', '4': '10⁴' })[String(Math.round(Math.log10(v)))] ?? '', yName: 'per second', left: 46 });
              c.curve(run.map((r) => [r.t, r.growth]), INK.light, 2.6);
              c.curve(run.map((r) => [r.t, r.weak]), INK.model, 2.6);
              c.upright(last.t, INK.here, [4, 4], 1.2);
              tags(ctx, w)('left behind', c.X(last.t) + 6, c.top + 12, INK.here);
            }}
          />
        </Panel>
        <Panel title="Neutrons, out of all protons and neutrons">
          <Stage
            label="Share of free neutrons, and the share there would be in balance"
            height={(w) => clamp(w * 0.85, 290, 390)}
            draw={(ctx, w, hh) => {
              const c = chart(ctx, w, hh, { ...X, y: [0, 0.55], yTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], yText: (v) => `${Math.round(100 * v)}%`, left: 40 });
              c.curve(seen.map((s) => [s.t, balance(s.T9) / (1 + balance(s.T9))]), INK.old, 2, [6, 4]);
              c.curve(seen.map((s) => [s.t, s.y[0]]), INK.model, 2.8);
              c.upright(last.t, INK.here, [4, 4], 1.2);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>neutrons ⇄ protons, and the free neutrons</Key>
          <Key colour={INK.light}>growth of space</Key>
          <Key colour={INK.old} dashed>neutrons if they kept up</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Strength of the weak force" value={-logLife} min={-ZERO - 2} max={-ZERO + 1} step={0.01} displayValue={`${fmt(weak, weak < 0.095 ? 2 : 1)} × real`} onValueChange={(v) => setLogLife(-v)} />
          <LabeledSlider label="Kinds of neutrino: more of them, faster growth" value={families} min={0} max={12} step={1} onValueChange={setFamilies} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setLogLife(ZERO); setFamilies(3); }}>As it is</ActionButton>
          <ActionButton onClick={() => setLogLife(ZERO + 1.8)}>Much too weak</ActionButton>
          <ActionButton onClick={() => setLogLife(ZERO - 0.9)}>Eight times stronger</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={last.t > 300 ? 'too late' : `${fmt(last.t, last.t < 1 ? 2 : 1)} s`} label={last.t > 300 ? 'growth wins only after helium has formed' : 'growth overtakes the change'} />
          <DemoStat value={`${fmt(100 * kept.y[0], 0)}%`} label="neutrons at that moment" />
          <DemoStat value={`${fmt(100 * helium, 0)}%`} label="helium in the end, by mass" alarming={helium > 0.5 || helium < 0.1} />
        </div>
        <Callout>
          {helium > 0.6 ? <>The change stops so early that nearly half of all particles are still neutrons, and they last long enough to be used. Most of the universe turns to helium at once. Little hydrogen is left for water or for stars that burn for billions of years.</> : helium < 0.1 ? <>Now the balance holds for longer, and free neutrons also decay sooner. Few are left when helium can form. The universe starts as almost pure hydrogen.</> : Math.abs(weak - 1) < 0.02 && families === 3 ? <>A neutron is a little heavier than a proton, so as it gets colder fewer of them should be left. But the growth of space overtakes the reactions after a second or two, and roughly one particle in five or six remains a neutron. Slow decay does the rest until helium forms.</> : <>Helium in the end: {fmt(100 * helium, 0)}%. It measures the speed of the expansion in the first seconds.{families !== 3 && ` With ${families} kinds of neutrino it is ${helium > 0.2468 ? 'more' : 'less'} than with three.`}</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { EARLY_HOLES } from '@/lib/cosmology/data/early-holes';
import { foldTime, grown, timeAtRedshift } from '@/lib/cosmology/unknowns';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, Legend, PlayButtons, SMALL, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const HOLES = EARLY_HOLES.map((h) => ({ ...h, t: timeAtRedshift(h.z) / 1e6 }));
const LAST = 900;
const SEEDS = [{ name: 'A dead star', mass: 2 }, { name: 'A runaway star cluster', mass: 3.5 }, { name: 'A cloud that fell in whole', mass: 5 }] as const;
const inSuns = (m: number) => (m >= 9 ? `${Number((10 ** (m - 9)).toPrecision(2))} billion` : m >= 6 ? `${Number((10 ** (m - 6)).toPrecision(2))} million` : Number((10 ** m).toPrecision(2)).toLocaleString('en-GB'));
const TOP = 11;
/** Can a black hole grow this fast? Feed one from the first stars on and try to catch the real ones. */
export function TooEarlyDemo() {
  const [seed, setSeed] = useState(2);
  const [start, setStart] = useState(180);
  const [pace, setPace] = useState(1);
  const [t, setT] = useState(180);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  useSimLoop((dt) => {
    if (t < LAST) return setT((v) => Math.min(LAST, Math.max(v, start) + 90 * dt));
    rest.current += dt;
    if (rest.current > 3) {
      rest.current = 0;
      setT(start);
    }
  }, running, box);
  const at = (q: number) => grown(seed, start * 1e6, q * 1e6, pace);
  const curve = useMemo(() => trace((q) => grown(seed, start * 1e6, q * 1e6, pace), start, LAST, 120).filter(([, m]) => m < TOP + 1), [seed, start, pace]);
  const caught = HOLES.map((h) => at(h.t) >= h.mass - h.error);
  const n = caught.filter(Boolean).length;
  const hardest = HOLES.map((h) => ({ h, pace: ((h.mass - seed) * Math.LN10 * foldTime(0.1)) / Math.max(1, (h.t - start) * 1e6) })).reduce((a, b) => (b.pace > a.pace ? b : a));
  const m = at(t);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`Mass of a growing black hole against time, and four real ones; ${n} of 4 can be reached`}
          height={(w) => clamp(w * 0.5, 330, 430)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [100, LAST], y: [1, TOP], xTicks: [200, 400, 600, 800], yTicks: [2, 4, 6, 8, 10], yText: (v) => `10${String(v).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`, xName: 'millions of years after the Big Bang', yName: 'mass, Suns', left: 38 });
            c.curve(curve, 'rgba(148, 163, 184, 0.45)', 1.8, [5, 4]);
            c.curve(curve.filter(([q]) => q <= t), INK.model, 3);
            HOLES.forEach((b, i) => {
              c.dot(b.t, b.mass, caught[i] ? INK.standard : INK.data, 5.5, b.error);
              const late = b.name.startsWith('J0313');
              label(ctx, b.name, c.X(b.t) + (b.name === 'UHZ1' ? -10 : late ? 0 : 10), c.Y(b.mass) + (late ? -22 : 0), caught[i] ? INK.standard : INK.data, b.name === 'UHZ1' ? 'right' : late ? 'center' : 'left', SMALL);
            });
            if (t >= start && m < TOP) {
              const r = clamp(2 + 1.25 * m, 4, 15);
              c.dot(t, m, INK.gasSoft, r + 5);
              c.dot(t, m, INK.gas, r);
              c.dot(t, m, '#000', r - 3);
            }
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>your black hole</Key>
          <Key colour={INK.data} dot>real ones, out of reach</Key>
          <Key colour={INK.standard} dot>real ones you can explain</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {SEEDS.map((s) => <ActionButton key={s.name} onClick={() => { setSeed(s.mass); setT(start); setRunning(true); }}>{s.name}</ActionButton>)}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass at birth, Suns" value={seed} min={1} max={6} step={0.1} displayValue={inSuns(seed)} onValueChange={setSeed} />
          <LabeledSlider label="Birth, million years after the bang" value={start} min={100} max={400} step={5} displayValue={fmt(start, 0)} onValueChange={(v) => { setStart(v); setT((q) => Math.max(q, v)); }} />
          <LabeledSlider label="Feeding, against the steady limit" value={pace} min={0.1} max={3} step={0.05} displayValue={`${fmt(pace, 2)} ×`} onValueChange={setPace} />
        </div>
        <PlayButtons running={running} onToggle={() => { if (!running && t >= LAST) setT(start); setRunning(!running); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m > 12 ? 'over a trillion' : inSuns(m)} label={`Suns at ${fmt(t, 0)} million years`} />
          <DemoStat value={`${n} of ${HOLES.length}`} label="real black holes within reach" />
          <DemoStat value={`${fmt((foldTime(0.1) * Math.LN2) / pace / 1e6, 0)} m years`} label="to double its mass" />
          <DemoStat value={`${fmt(hardest.pace, 1)} ×`} label={`pace that ${hardest.h.name} would need`} />
        </div>
        <Callout>
          {n === HOLES.length ? (pace > 1.02 ? <>All four explained, at a price. It has to eat {fmt(pace, 2)} times as fast as its own light should allow, without a break for hundreds of millions of years.</> : <>All four explained without breaking the limit. But it has to be born with {inSuns(seed)} Suns, and never stop eating at {fmt(100 * pace, 0)}% of the limit. How such a giant is born has never been seen.</>)
            : n === 0 ? <>Not one is within reach. Black holes this heavy should not exist so soon, if they began like this.</>
              : <>Some can be explained, others not. {hardest.h.name} would need {fmt(hardest.pace, 1)} times the steady limit from this start.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">The steady limit, named after Arthur Eddington, is the pace at which the light of the falling gas holds back the rest. At one tenth of the mass turned into light it allows doubling every 35 million years. Mergers are left out. Masses are the published estimates, and those from the James Webb telescope are still debated.</p>
      </DemoControls>
    </DemoFrame>
  );
}

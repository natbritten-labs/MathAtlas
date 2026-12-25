'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { preference, pretendSupernovae, universeOf } from '@/lib/cosmology/fits';
import { gaussians } from '@/lib/cosmology/nbody';
import { pretendRulers } from '@/lib/cosmology/ruler';
import { sigmasForTwo } from '@/lib/relativity/cosmology';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, tags, useRunning, useSimLoop } from '../shared/kit';

const ALL = { supernovae: true, rulers: true, cmb: true } as const;
const REAL = preference(ALL);
const TRUTH = { same: [-1, 0, REAL.constant], change: [REAL.at[0], REAL.at[1], REAL.at[2]] } as const;
const CHOICES = [{ value: 'same', label: 'It is constant' }, { value: 'change', label: 'It changes, as in the best fit' }] as const;
const MOST = 4000;
const BINS = 28;
interface Pile { bins: number[]; above: number; n: number; last: { at: readonly number[]; sigmas: number }[] }
const empty = (): Pile => ({ bins: new Array<number>(BINS).fill(0), above: 0, n: 0, last: [] });
/** Measure thousands of made-up universes and see how often luck alone looks like changing dark energy. */
export function FakeSkiesDemo() {
  const [truth, setTruth] = useState<keyof typeof TRUTH>('same');
  const [bar, setBar] = useState(Math.round(REAL.sigmas * 20) / 20);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const normal = useRef(gaussians(11));
  const all = useRef<Record<string, { drops: number[]; pile: Pile }>>({ same: { drops: [], pile: empty() }, change: { drops: [], pile: empty() } });
  const [, tick] = useState(0);
  const mine = all.current[truth];
  useSimLoop(() => {
    if (mine.drops.length >= MOST) return setRunning(false);
    const u = universeOf('evolving', TRUTH[truth]);
    const until = performance.now() + 14;
    do {
      const p = preference(ALL, pretendSupernovae(u, normal.current), pretendRulers(u, 30.2, normal.current));
      mine.drops.push(p.sigmas);
      const { pile } = mine;
      pile.bins[Math.min(BINS - 1, Math.floor(p.sigmas / 0.25))]++;
      pile.n++;
      pile.last = [...pile.last.slice(-160), { at: p.at, sigmas: p.sigmas }];
    } while (performance.now() < until);
    tick((k) => k + 1);
  }, running, box);
  const { drops, pile } = mine;
  const above = drops.reduce((s, v) => s + (v >= bar ? 1 : 0), 0);
  const n = drops.length;
  // Chance by the bell curve in two directions: a drop in χ² beyond x happens with probability e^{−x/2}.
  const theory = (s: number) => { let [lo, hi] = [0, 60]; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (sigmasForTwo(m) < s) lo = m; else hi = m; } return Math.exp(-lo / 2); };
  const most = Math.max(4, ...pile.bins);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Evidence for change, sky after sky">
            <Stage
              label="Histogram of the strength of evidence in made-up skies"
              height={(w) => clamp(w * 0.95, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 7], y: [0, most * 1.12], xTicks: [0, 1, 2, 3, 4, 5, 6, 7], yTicks: [], xName: 'evidence that dark energy changes, σ', yName: 'number of skies', left: 14 });
                pile.bins.forEach((b, i) => {
                  if (!b) return;
                  const x = i * 0.25;
                  ctx.fillStyle = x + 0.125 >= bar ? INK.energy : INK.old;
                  ctx.fillRect(c.X(x) + 0.5, c.Y(b), c.X(0.25) - c.X(0) - 1, Math.max(1, c.bottom - c.Y(b)));
                });
                c.upright(bar, INK.data, [], 1.8);
                tags(ctx, w)(Math.abs(bar - REAL.sigmas) < 0.03 ? 'the real sky' : 'your bar', c.X(bar) + 6, c.top + 12, INK.data);
              }}
            />
          </Panel>
          <Panel title="Best fits of the latest skies">
            <Stage
              label="Best values of the two numbers for the latest made-up skies"
              height={(w) => clamp(w * 0.95, 310, 400)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-1.8, 0.4], y: [-4, 2], xTicks: [-1.5, -1, -0.5, 0], yTicks: [-4, -2, 0, 2], xName: 'w₀', yName: 'wₐ', left: 30 });
                pile.last.forEach((p, i) => { if (p.at[0] > -1.8 && p.at[0] < 0.4 && p.at[1] > -4 && p.at[1] < 2) { ctx.globalAlpha = 0.25 + (0.6 * i) / pile.last.length; c.dot(p.at[0], p.at[1], p.sigmas >= bar ? INK.energy : INK.old, 2.6); } });
                ctx.globalAlpha = 1;
                c.dot(-1, 0, INK.standard, 5.5);
                c.dot(REAL.at[0], REAL.at[1], INK.data, 5.5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.old} dot>made-up skies</Key>
          <Key colour={INK.energy} dot>those above the bar</Key>
          <Key colour={INK.data} dot>the real sky</Key>
          <Key colour={INK.standard} dot>constant</Key>
        </Legend>
        <OptionGroup aria-label="Truth in the made-up skies" value={truth} onValueChange={(v) => { setTruth(v); setRunning(true); }} options={CHOICES} />
        <LabeledSlider label="Bar" value={bar} min={0} max={6} step={0.05} displayValue={`${fmt(bar, 2)} σ`} onValueChange={setBar} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { all.current[truth] = { drops: [], pile: empty() }; setRunning(true); }}>Start over</ActionButton>
          <ActionButton onClick={() => setBar(Math.round(REAL.sigmas * 20) / 20)}>Bar at the real sky</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={n.toLocaleString('en-US')} label="skies made and fitted" />
          <DemoStat value={above.toLocaleString('en-US')} label={`at ${fmt(bar, 2)}σ or more`} />
          <DemoStat value={truth === 'same' ? fmt(theory(bar) * Math.max(1, n), theory(bar) * n < 10 ? 1 : 0) : `${fmt((100 * above) / Math.max(1, n), 0)}%`} label={truth === 'same' ? 'expected by the bell curve' : 'of these skies reach the bar'} />
        </div>
        <Callout>
          {n < 40 ? <>Each made-up sky has 22 groups of supernovae, 13 distances from the sound ruler and one angle, with random errors of the real size. Each is fitted twice, once with constant dark energy and once with one that may change.</> : truth === 'same' ? (theory(bar) * n < 3 ? <>{above === 0 ? 'None' : above.toLocaleString('en-US')} in {n.toLocaleString('en-US')} skies so far. The bell curve expects one in {Number((1 / theory(bar)).toPrecision(2)).toLocaleString('en-US')} to get this far by luck, so {theory(bar) * MOST < 3 ? `even the ${MOST.toLocaleString('en-US')} skies made here are too few to judge` : 'let more skies come in before you judge'}.</> : above === 0 ? <>None in {n.toLocaleString('en-US')} skies.</> : <>{above.toLocaleString('en-US')} of {n.toLocaleString('en-US')} constant universes look at least this much as if they changed, by luck alone: {above > 0.2 * n ? `${fmt((100 * above) / n, 0)}%` : `about one in ${Number((n / above).toPrecision(2)).toLocaleString('en-US')}`}.{Math.abs(bar - REAL.sigmas) < 0.06 ? ' So the real sky would be rare luck, but not impossible luck. Otherwise it is new physics, or an error that nobody has found.' : ''}</>) : <>If dark energy really changes like this, {fmt((100 * above) / n, 0)}% of skies reach the bar with today’s data. {above / n < 0.7 ? 'So even then we could easily have seen less.' : ''}</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Data and errors as in Union3, DESI DR2 and Planck’s angle. The trials assume that the stated errors are right and complete. High scores come up somewhat more often than the bell curve says, because the best fit does not follow the data in a straight line. Counting skies takes care of that.</p>
      </DemoControls>
    </DemoFrame>
  );
}

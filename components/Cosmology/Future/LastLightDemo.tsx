'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { evaporates, makeStars } from '@/lib/cosmology/future';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const STARS = makeStars(1500, 8);
const N = STARS.length;
const [L0, L1] = [10.14, 102];
/** The clock shows powers of ten, and runs through the first of them slowly. */
const timeOf = (v: number) => L0 + (L1 - L0) * v ** 2.4;
const placeOf = (L: number) => ((L - L0) / (L1 - L0)) ** (1 / 2.4);
/** The hole in the middle, once it has swallowed a share of the galaxy, in Suns. */
const MIDDLE = 1e10;
const GONE = Math.log10(evaporates(MIDDLE));
/** Nobody knows whether protons decay. If so, it takes longer than 10³⁴ years. */
const DECAY = 36;
const colour = (m: number) => (m < 0.45 ? '255, 140, 90' : m < 0.8 ? '255, 190, 120' : m < 1.4 ? '255, 240, 190' : m < 3 ? '235, 240, 255' : '160, 190, 255');
const holeEnds = (m: number) => Math.log10(evaporates(Math.max(5, m / 3)));
type State = 'unborn' | 'shining' | 'dark' | 'hole' | 'gone';
function stateOf(s: (typeof STARS)[number], L: number, decay: boolean): State {
  if (L < s.born) return 'unborn';
  if (L < s.dies) return 'shining';
  if (s.falls && L > s.leaves) return 'gone';
  if (s.left === 'hole') return L < holeEnds(s.mass) ? 'hole' : 'gone';
  return decay && L > DECAY ? 'gone' : 'dark';
}
const count = (L: number, decay: boolean) => {
  const c = { unborn: 0, shining: 0, dark: 0, hole: 0, gone: 0 };
  for (const s of STARS) c[stateOf(s, L, decay)]++;
  return c;
};
const power = (L: number) => <>10<sup>{fmt(L, L < 20 ? 1 : 0)}</sup></>;
/** One galaxy from today until its last black hole has evaporated. */
export function LastLightDemo() {
  const [v, setV] = useState(0);
  const [protons, setProtons] = useState<'last' | 'decay'>('decay');
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const decay = protons === 'decay';
  useSimLoop((dt) => {
    if (v < 1) return setV((q) => Math.min(1, q + dt / 32));
    rest.current += dt;
    if (rest.current > 3) {
      rest.current = 0;
      setV(0);
    }
  }, running, box);
  const L = timeOf(v);
  const c = count(L, decay);
  const curves = useMemo(() => {
    const at = Array.from({ length: 150 }, (_, i) => i / 149);
    const all = at.map((q) => count(timeOf(q), decay));
    return { shining: at.map((q, i) => [q, (100 * all[i].shining) / N] as [number, number]), dark: at.map((q, i) => [q, (100 * all[i].dark) / N] as [number, number]), hole: at.map((q, i) => [q, (100 * all[i].hole) / N] as [number, number]) };
  }, [decay]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A galaxy, or what is left of it">
            <Stage
              label={`The galaxy after ten to the ${fmt(L, 1)} years: ${c.shining} stars shine, ${c.dark} are burnt out`}
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                const R = 0.45 * w;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                for (const s of STARS) {
                  const state = stateOf(s, L, decay);
                  if (state === 'unborn' || (state === 'gone' && s.left !== 'hole')) continue;
                  // Thrown out one by one: they drift off into the dark around.
                  const out = s.falls ? -0.98 * clamp((L - s.leaves + 0.6) / 0.6, 0, 1) : 0.7 * clamp((L - s.leaves) / 1.5, 0, 1);
                  const r = s.r * (1 + Math.min(0, out)) + Math.max(0, out);
                  const [x, y] = [w / 2 + R * r * Math.cos(s.angle), h / 2 + R * r * (0.5 + 0.35 * clamp(out, 0, 1)) * Math.sin(s.angle)];
                  if (state === 'shining') {
                    const size = clamp(1 + 0.75 * Math.log2(1 + s.mass), 1, 4);
                    disc(ctx, x, y, size * 2.6, `rgba(${colour(s.mass)}, 0.1)`);
                    disc(ctx, x, y, size, `rgba(${colour(s.mass)}, 0.95)`);
                  } else if (state === 'dark') {
                    // White dwarfs glow for a while longer.
                    const warm = clamp(1 - (L - s.dies) / 1.6, 0, 1);
                    disc(ctx, x, y, 1.3, `rgba(${Math.round(110 + 90 * warm)}, ${Math.round(125 + 95 * warm)}, ${Math.round(150 + 105 * warm)}, ${0.5 + 0.4 * warm})`);
                  } else if (state === 'hole') {
                    disc(ctx, x, y, 2.6, INK.energy);
                  } else {
                    const age = L - holeEnds(s.mass);
                    if (age < 1.2) disc(ctx, x, y, 3 + 9 * (1 - age / 1.2), `rgba(253, 224, 71, ${0.8 * (1 - age / 1.2)})`);
                  }
                }
                ctx.restore();
                if (L < GONE) {
                  disc(ctx, w / 2, h / 2, L > 19 ? 9 : 5, '#000');
                  ctx.strokeStyle = INK.energy;
                  ctx.lineWidth = 1.8;
                  ctx.stroke();
                } else if (L < GONE + 2) disc(ctx, w / 2, h / 2, 12 + 30 * (1 - (L - GONE) / 2), `rgba(253, 224, 71, ${0.9 * (1 - (L - GONE) / 2)})`);
              }}
            />
          </Panel>
          <Panel title="What it is made of">
            <Stage
              label="Shares of shining stars, burnt-out stars and black holes against time in powers of ten"
              height={(w) => clamp(w, 300, 420)}
              draw={(ctx, w, h) => {
                const g = chart(ctx, w, h, { x: [0, 1], y: [0.05, 160], logY: true, xTicks: [12, 14, 20, 36, 70, 100].map(placeOf), yTicks: [0.1, 1, 10, 100], xText: (q) => `10${String(Math.round(timeOf(q))).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`, yText: (q) => `${q}%`, xName: 'years, in powers of ten', yName: 'share of all stars', left: 38 });
                g.curve(curves.shining, INK.light, 2.8);
                g.curve(curves.dark, INK.old, 2.8);
                g.curve(curves.hole, INK.energy, 2.8);
                g.upright(v, INK.model, [], 1.6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>shining stars</Key>
          <Key colour={INK.old}>burnt-out stars</Key>
          <Key colour={INK.energy}>black holes, without the one in the middle</Key>
        </Legend>
        <OptionGroup aria-label="Do protons last for ever?" value={protons} onValueChange={setProtons} options={[{ value: 'decay', label: 'Protons decay in the end' }, { value: 'last', label: 'Protons last for ever' }]} />
        <LabeledSlider label="Years after the Big Bang" value={v} min={0} max={1} step={0.002} displayValue={`10^${fmt(L, 1)}`} onValueChange={(q) => { setRunning(false); setV(q); }} />
        <PlayButtons running={running} onToggle={() => { if (!running && v >= 1) setV(0); setRunning(!running); }}>
          {[{ n: 'Now', L: L0 }, { n: 'Last stars', L: 13.2 }, { n: 'Thrown out', L: 19.6 }, { n: 'Black holes', L: 60 }].map((b) => <ActionButton key={b.n} onClick={() => { setRunning(false); setV(placeOf(b.L)); }}>{b.n}</ActionButton>)}
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={<>{power(L)} years</>} label="after the Big Bang" />
          <DemoStat value={c.shining.toLocaleString('en-GB')} label={`stars shine, of ${N.toLocaleString('en-GB')}`} />
          <DemoStat value={c.dark.toLocaleString('en-GB')} label="burnt-out stars" />
          <DemoStat value={(c.hole + (L < GONE ? 1 : 0)).toLocaleString('en-GB')} label="black holes, with the one in the middle" />
        </div>
        <Callout>
          {c.shining > 0.6 * N ? <>Blue stars live fast and die first. The small red ones have hardly begun: they last for trillions of years.</>
            : c.shining > 0 ? <>Gas for new stars is running out. Only small, dim, red stars are left, and they go out one by one.</>
              : L < 18.4 ? <>The last star has gone out. Now and then two dead stars meet by chance and light up for a moment.</>
                : L < 21 ? <>In rare close meetings stars are thrown out of the galaxy, one after another. A few fall to the middle, into the black hole.</>
                  : c.dark > 0 && L < DECAY ? <>Dead stars, alone in the dark, each so far from the next that no light will ever pass between them.</>
                    : c.hole > 0 ? <>{decay ? 'Ordinary matter has crumbled into light and light particles. ' : 'Dead stars drift on for ever. '}Black holes are left. By Stephen Hawking’s calculation of 1974 they evaporate too, very slowly.</>
                      : L < GONE ? <>The small black holes have ended in flashes. Only the giant in the middle is left, and it needs another {fmt(GONE - L, 0)} powers of ten.</>
                        : <>The last black hole has gone. {decay ? 'Some light, some light particles, ever thinner and colder.' : 'Cold dead stars, each alone.'} Nothing will ever happen here again, as far as anybody knows.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">One dot stands for some hundred million stars. Stars follow the rule: life = 10 billion years × mass<sup>−2.5</sup>. Later times are rough and follow F. Adams and G. Laughlin (1997). Decay of protons has never been seen; experiments say that it takes longer than 10<sup>34</sup> years. The demo uses 10<sup>{DECAY}</sup>.</p>
      </DemoControls>
    </DemoFrame>
  );
}

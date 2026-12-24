'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { moranRun, takeover } from '@/lib/game-theory/evolution';
import { Axes, Board, Key, PixelSvg, linear, pathThrough, percent, plain, plural, useSimulation } from '../shared/Kit';
import { INK } from '../shared/palette';

const GAMES = {
  better: { name: 'Always a little better', a: [[1.1, 1.1], [1, 1]], who: 'a newcomer who earns a tenth more than everybody else' },
  worse: { name: 'Always a little worse', a: [[0.9, 0.9], [1, 1]], who: 'a newcomer who earns a tenth less than everybody else' },
  stag: { name: 'Better only when common', a: [[4, 0], [2, 2]], who: 'a stag hunter among hare hunters' },
} as const;
type Name = keyof typeof GAMES;
const RUNS = 4000;
interface Tally { runs: number; won: number; unfinished: number; shown: { path: number[]; won: boolean }[] }

/** One newcomer in a small population: the exact chance of taking over, beside simulated histories. */
export function LuckInSmallGroups() {
  const ref = useRef<HTMLDivElement>(null);
  const [name, setName] = useState<Name>('stag');
  const [n, setN] = useState(10);
  const [strength, setStrength] = useState(10);
  const { a, who } = GAMES[name];
  const w = strength / 10;
  const exact = takeover(a, n, w);
  const rng = useRef(makeRng(1));
  const key = `${name}/${n}/${strength}`;
  const tally = useSimulation<Tally>(ref, key, () => { rng.current = makeRng(31); return { runs: 0, won: 0, unfinished: 0, shown: [] }; }, (t) => {
    const r = moranRun(a, n, w, rng.current, 1, 20000);
    t.runs++;
    if (r.won) t.won++;
    if (r.won === null) t.unfinished++;
    // Keep a few losers and every early winner for the picture.
    if (t.shown.length < 24 || (r.won && t.shown.filter((s) => s.won).length < 4 && t.shown.length < 40)) t.shown.push({ path: r.path.slice(0, 400), won: r.won === true });
  }, (t) => t.runs >= RUNS);
  const longest = Math.max(12, ...tally.shown.map((s) => s.path.length));
  const spread = Math.sqrt(Math.max(exact * (1 - exact), 1e-9) / Math.max(1, tally.runs));

  return (
    <DemoFrame>
      <Board boardRef={ref}>
        <PixelSvg height={240} label={`${tally.won} of ${tally.runs} newcomers took over.`}>
          {(width, h) => {
            const box = { left: 34, right: width - 12, top: 26, bottom: h - 34 };
            const x = linear(0, longest - 1, box.left, box.right);
            const y = linear(0, n, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, Math.round((longest - 1) / 2), longest - 1]} yTicks={[0, n / 2, n]} xLabel="changes in the population" yLabel="how many are of the new kind" formatY={(v) => plain(v, 1)} />
                {tally.shown.map(({ path, won }, i) => <path key={i} d={pathThrough(path.map((v, k) => [x(k), y(v)]))} fill="none" stroke={won ? INK.good : INK.bad} strokeWidth={won ? 2.5 : 1.2} opacity={won ? 0.95 : 0.55} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'histories in which the new kind took over'], [INK.bad, 'histories in which it did not']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Newcomer" value={name} onValueChange={setName} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Population" value={n} min={2} max={40} onValueChange={setN} />
          <LabeledSlider label="How much payoffs matter to breeding" value={strength} displayValue={plain(w)} min={0} max={20} onValueChange={setStrength} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(exact)} label="exact chance of taking over" tone="amber" />
          <DemoStat value={tally.won === 0 ? `0 in ${tally.runs.toLocaleString('en-US')}` : percent(tally.won / tally.runs)} label={`in ${plural(tally.runs, 'simulated history', 'simulated histories')}`} tone="emerald" />
          <DemoStat value={percent(1 / n)} label="if payoffs did not matter at all" />
        </div>
        <DemoCallout tone={exact > 1 / n + 1e-9 ? 'emerald' : exact < 1 / n - 1e-9 ? 'rose' : undefined}>
          One newcomer: {who}. {strength === 0 ? `Payoffs do not matter here, so everybody alive now has the same chance, 1 in ${n}, of being the ancestor of all.` : exact > 1 / n ? `Selection helps it, since ${percent(exact)} beats 1 in ${n}.${exact < 0.5 ? ' It still usually dies out, because luck rules while it is rare.' : ''}` : `Selection works against it, since ${percent(exact)} is below 1 in ${n}. ${name === 'stag' ? 'Yet it can happen, and if it does the new custom holds itself up. In an endless population a single stag hunter would have no chance.' : 'Yet in a small population even a worse kind can win by luck.'}`}
        </DemoCallout>
        <DemoNote>The Moran process: one member breeds, in proportion to e to the power of strength times payoff, and its offspring replaces a random member. Steps in which nothing changes are not drawn. With {tally.runs.toLocaleString('en-US')} histories the simulated share should be within about {percent(2 * spread)} of the exact one.{tally.unfinished > 0 ? ` ${plural(tally.unfinished, 'history', 'histories')} had not ended after 20,000 changes and count as not taking over.` : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

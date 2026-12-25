'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Plot } from '@/components/Goldbach/shared/Plot';
import { useJob } from '../shared/useJob';
import type { PhasePoint } from '../shared/jobs';
import { wilson } from '@/lib/logic/puzzles';
import { Board, Caption, INK, Key, plural } from '../shared/kit';

const RATIOS = [1, 2, 3, 3.4, 3.6, 3.8, 4, 4.1, 4.2, 4.3, 4.4, 4.5, 4.7, 5, 5.5, 6, 7, 8];
const ROUNDS = 80;
const PREDICTED = 4.267;
const TINTS: Record<number, string> = { 20: '#94a3b8', 40: '#60a5fa', 60: '#34d399', 80: '#fde047', 100: '#f4a261', 120: '#fb7185', 140: '#f0abfc' };
const median = (xs: readonly number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
const settled = (p: PhasePoint) => p.tried - p.gaveUp;

export function HardnessPeak() {
  const [n, setN] = useState(60);
  const [runs, setRuns] = useState<Record<number, PhasePoint[]>>({});
  const [at, setAt] = useState(4.3);
  const { state, start, stop } = useJob('phase');
  useEffect(() => start('60', { n: 60, ratios: RATIOS, rounds: ROUNDS, seed: 1 }), [start]);
  const live = state?.value;
  useEffect(() => {
    if (live && state) setRuns((r) => ({ ...r, [Number(state.key)]: live }));
  }, [live, state]);
  const busy = state?.status === 'running';
  const shown = Object.keys(runs).map(Number).sort((a, b) => a - b);
  const now = runs[n];
  const i = RATIOS.reduce((b, r, k) => (Math.abs(r - at) < Math.abs(RATIOS[b] - at) ? k : b), 0);
  const here = now?.[i];
  const range = here && settled(here) ? wilson(here.yes, settled(here)).map((v) => Math.round(100 * v)).join(' and ') : '';
  const most = Math.max(10, ...shown.flatMap((k) => runs[k].map((p) => median(p.effort))));
  const peak = useMemo(() => (now ? now.reduce((a, b) => (median(b.effort) > median(a.effort) ? b : a)) : null), [now]);
  const line = (points: readonly PhasePoint[], y: (p: PhasePoint) => number, X: (v: number) => number, Y: (v: number) => number) => points.filter((p) => settled(p)).map((p, k) => `${k ? 'L' : 'M'}${X(p.ratio)},${Y(y(p))}`).join('');
  const nudge = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    setAt(RATIOS[Math.max(0, Math.min(RATIOS.length - 1, i + d))]);
  };
  return (
    <DemoFrame>
      <Board>
        <div tabIndex={0} data-keyboard-scope role="group" aria-label="Two charts sharing one scale of demands per letter. Left and right arrows move the marker." onKeyDown={nudge} className="space-y-1 rounded focus-visible:outline-2 focus-visible:outline-yellow-300">
          {(['chance', 'work'] as const).map((kind) => (
            <Plot key={kind} height={210} label={kind === 'chance' ? 'Share of random problems that have a solution' : 'Median work to settle a random problem'} x={[1, 8]} y={kind === 'chance' ? [0, 1] : [0, most * 1.08]} xLabel={kind === 'work' ? 'demands per letter' : undefined} yLabel={kind === 'chance' ? 'share that can be solved' : 'median work: choices and clashes'} formatY={kind === 'chance' ? (v) => `${Math.round(v * 100)}%` : undefined} onPoint={(x) => setAt(x)}>
              {({ x, y, box }) => (
                <>
                  <line x1={x(PREDICTED)} x2={x(PREDICTED)} y1={box.top} y2={box.bottom} stroke={INK.violet} strokeDasharray="5 4" strokeWidth={1.5} />
                  {kind === 'chance' && <text x={x(PREDICTED) + 6} y={box.top + 13} fontSize={11.5} fill={INK.violet} stroke={INK.background} strokeWidth={4} paintOrder="stroke">about 4.267, predicted</text>}
                  <line x1={x(RATIOS[i])} x2={x(RATIOS[i])} y1={box.top} y2={box.bottom} stroke={INK.picked} strokeWidth={2} />
                  {shown.map((k) => <path key={k} d={line(runs[k], (p) => (kind === 'chance' ? p.yes / settled(p) : median(p.effort)), x, y)} fill="none" stroke={TINTS[k]} strokeWidth={k === n ? 3 : 1.6} opacity={k === n ? 1 : 0.6} strokeLinejoin="round" />)}
                  {kind === 'chance' && now?.filter((p) => settled(p)).map((p) => { const [lo, hi] = wilson(p.yes, settled(p)); return <path key={p.ratio} d={`M${x(p.ratio)},${y(lo)}V${y(hi)}M${x(p.ratio) - 4},${y(lo)}h8M${x(p.ratio) - 4},${y(hi)}h8`} stroke={TINTS[n]} strokeWidth={1.6} opacity={0.8} />; })}
                  {now?.filter((p) => settled(p)).map((p) => <circle key={p.ratio} cx={x(p.ratio)} cy={y(kind === 'chance' ? p.yes / settled(p) : median(p.effort))} r={p === here ? 6 : 3.2} fill={TINTS[n]} stroke={p === here ? INK.picked : 'none'} strokeWidth={2} />)}
                </>
              )}
            </Plot>
          ))}
        </div>
        <Key items={shown.map((k) => [TINTS[k], `${k} letters`] as const)} />
        <Caption>{now ? `${plural(now[0].tried, 'random problem')} at each dot. The upright bars show how far the true share could be off: 95% ranges.` : 'No measurement for this number of letters yet.'}</Caption>
      </Board>
      <DemoControls>
        <LabeledSlider label="Letters" value={n} min={20} max={140} step={20} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={busy} onClick={() => start(String(n), { n, ratios: RATIOS, rounds: ROUNDS, seed: 1 })}>{runs[n] ? `Measure ${n} letters again` : `Measure ${n} letters`}</ActionButton>
          <ActionButton disabled={!busy} onClick={stop}>Stop</ActionButton>
          <ActionButton disabled={busy || shown.length < 1} onClick={() => setRuns({})}>Clear the charts</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={RATIOS[i]} label="demands per letter at the marker" />
          <DemoStat value={here && settled(here) ? `${here.yes} of ${settled(here)}` : '–'} label="had a solution" />
          <DemoStat value={here && settled(here) ? median(here.effort).toLocaleString('en-US') : '–'} label="median work there" />
        </div>
        <DemoCallout>
          {busy && !live ? <>Making random problems and solving them …</> : !now ? <>Nothing has been measured for {n} letters yet. Press the button to make {ROUNDS} random problems at each of {RATIOS.length} ratios.</> : here && settled(here) ? (
            <>
              With {RATIOS[i]} demands per letter, {here.yes === settled(here) ? 'every problem tried had a solution' : here.yes === 0 ? `none of ${settled(here)} had a solution` : `${here.yes} of ${settled(here)} had a solution`}. The true share is probably between {range} percent. {here === peak ? 'This is the hardest spot measured so far. ' : median(here.effort) * 3 < median(peak!.effort) ? 'Problems here are easy compared with the peak: ' : ''}
              {here !== peak && median(here.effort) * 1.5 > median(peak!.effort) ? 'This is close to the hardest spot.' : here === peak ? 'Few enough demands to look promising, enough to disappoint.' : here.ratio < PREDICTED ? 'With few demands, there is plenty of room for a solution.' : 'With many demands, contradictions turn up quickly.'}
            </>
          ) : <>No problem has been settled at this ratio yet.</>}
          {state?.status === 'failed' ? ' The measurement broke down. Please try again.' : ''}
        </DemoCallout>
        <DemoNote>
          Each demand has three different letters, each negated with chance one half. {here ? `At the marker, ${plural(here.tried, 'problem')} tried${here.gaveUp ? `, and ${here.gaveUp} given up after 20,000 clashes and left out` : ''}. ` : ''}Work is counted in choices and clashes, so it does not depend on your computer. Running {state?.where === 'page' ? 'on the page' : 'in a background worker'}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { climb, ladderErrors } from '@/lib/cosmology/ladder';
import { arrow, Callout, chart, clamp, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, SMALL, Stage } from '../shared/kit';

const TRUTH = 70;
const TRIALS = 1500;
const RUNGS = [
  { name: 'geometry', from: 1, to: 8, colour: INK.standard, what: 'parallaxes, eclipsing stars' },
  { name: 'pulsating stars', from: 3.4, to: 8.1, colour: INK.gas, what: 'to nearby galaxies' },
  { name: 'supernovae', from: 7.3, to: 9.7, colour: INK.data, what: 'to the far universe' },
] as const;
/** Build the three rungs, climb them 1,500 times, and see how the errors of each reach the top. */
export function LadderDemo() {
  const [anchor, setAnchor] = useState(3);
  const [hosts, setHosts] = useState(8);
  const [mistake, setMistake] = useState(0);
  const [seed, setSeed] = useState(1);
  const l = useMemo(() => ({ anchor: anchor / 100, hosts, mistake }), [anchor, hosts, mistake]);
  const runs = useMemo(() => climb(l, TRUTH, TRIALS, seed), [l, seed]);
  const mean = runs.reduce((s, v) => s + v, 0) / TRIALS;
  const spread = Math.sqrt(runs.reduce((s, v) => s + (v - mean) ** 2, 0) / TRIALS);
  const parts = ladderErrors(l);
  const worst = parts[0] > parts[1] ? 0 : 1;
  const bins = useMemo(() => {
    const n = new Array<number>(50).fill(0);
    runs.forEach((v) => n[clamp(Math.floor(v - 45), 0, 49)]++);
    return n;
  }, [runs]);
  const off = Math.abs(mean - TRUTH) / spread;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Three rungs, each set by the one below">
          <Stage
            label="The reach in distance of three methods"
            height={(w) => clamp(w * 0.75, 260, 330)}
            draw={(ctx, w, h) => {
              const X = (v: number) => 16 + ((v - 0.6) / 9.4) * (w - 32);
              for (const v of [1, 3, 5, 7, 9]) {
                line(ctx, X(v), 20, X(v), h - 34, INK.grid);
                label(ctx, ['10', '1,000', '100,000', '10 m', '1 bn'][(v - 1) / 2], X(v), h - 24, INK.dim, 'center', SMALL);
              }
              label(ctx, 'distance, light years', w / 2, h - 9, INK.dim, 'center', SMALL);
              // What each rung adds to the error at the top, and the hidden mistake on the rung that has it.
              const adds = [`adds ${fmt(46.05 * parts[0], 1)}%`, `adds ${fmt(46.05 * parts[1], 1)}%${Math.abs(mistake) > 0.005 ? ' and a mistake' : ''}`, ''];
              RUNGS.forEach((r, i) => {
                const y = h - 70 - i * ((h - 110) / 3);
                ctx.fillStyle = r.colour;
                ctx.globalAlpha = 0.28;
                ctx.fillRect(X(r.from), y - 12, X(r.to) - X(r.from), 24);
                ctx.globalAlpha = 1;
                line(ctx, X(r.from), y - 12, X(r.from), y + 12, r.colour, 2.5);
                line(ctx, X(r.to), y - 12, X(r.to), y + 12, r.colour, 2.5);
                label(ctx, r.name, Math.min(X(r.from), w - 190), y - 22, r.colour, 'left');
                if (adds[i]) label(ctx, adds[i], Math.min(X(r.from), w - 190), y + 21, i === worst ? INK.here : INK.dim, 'left', SMALL);
                label(ctx, r.what, Math.min(X(r.from) + 7, w - 125), y, INK.text, 'left', SMALL);
              });
            }}
          />
        </Panel>
        <Panel title={`The answer, ${TRIALS.toLocaleString('en-GB')} times over`}>
          <Stage
            label="Histogram of the Hubble constant found by many pretend ladders"
            height={(w) => clamp(w * 0.75, 260, 330)}
            draw={(ctx, w, h) => {
              const most = Math.max(...bins);
              const c = chart(ctx, w, h, { x: [45, 95], y: [0, most * 1.12], xTicks: [50, 60, 70, 80, 90], xName: 'Hubble constant found, km/s/Mpc', left: 14 });
              c.inside(() =>
                bins.forEach((n, i) => {
                  ctx.fillStyle = INK.model;
                  ctx.globalAlpha = 0.65;
                  ctx.fillRect(c.X(45 + i) + 0.5, c.Y(n), c.X(1) - c.X(0) - 1, c.bottom - c.Y(n));
                  ctx.globalAlpha = 1;
                }),
              );
              c.upright(TRUTH, INK.here, [5, 4], 2);
              disc(ctx, c.X(clamp(mean, 45, 95)), c.bottom, 5, INK.model);
              label(ctx, 'true value', c.X(TRUTH) + 6, c.top + 8, INK.here, 'left', SMALL);
              if (Math.abs(mean - TRUTH) > 1.5) arrow(ctx, c.X(TRUTH), c.bottom - 14, c.X(clamp(mean, 45, 95)), c.bottom - 14, INK.data, 2.2, 8);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>1,500 research teams’ answers</Key>
          <Key colour={INK.here} dashed>70, the truth in this pretend universe</Key>
          {Math.abs(mean - TRUTH) > 1.5 && <Key colour={INK.data}>how far the teams are off together</Key>}
        </Legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Error of the geometric rung" value={anchor} min={0.5} max={12} step={0.5} displayValue={`${fmt(anchor, 1)}%`} onValueChange={setAnchor} />
          <LabeledSlider label="Galaxies with both pulsating stars and a supernova" value={hosts} min={1} max={42} step={1} onValueChange={setHosts} />
          <LabeledSlider label="A mistake nobody knows of, in the pulsating stars" value={mistake} min={-0.3} max={0.3} step={0.01} displayValue={`${fmt(mistake, 2)} mag`} onValueChange={setMistake} />
        </div>
        <ActionButton onClick={() => setSeed((s) => (s % 999) + 1)}>Do it all again</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(mean, 1)} ± ${fmt(spread, 1)}`} label="mean and spread of the answers" />
          <DemoStat value={`${fmt(46.05 * Math.hypot(...parts), 1)}%`} label="error expected" />
          <DemoStat value={['the geometry', 'the few galaxies'][worst]} label="weakest link among the honest errors" />
        </div>
        <Callout>
          {Math.abs(mistake) > 0.005 && off > 1 ? <>The teams agree with each other and most of them are wrong. More galaxies make the peak narrower and leave it in the wrong place. No amount of data shows a mistake that all data share. Only a different method can.</> : worst === 0 ? <>Most of the error comes from the bottom rung. More supernovae would not help. Better parallaxes would.</> : <>The bottleneck is the middle: supernovae near enough for their galaxy’s pulsating stars to be seen are rare, about one a year. Raise their number and the peak sharpens.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Assumed scatter: 0.07 magnitudes for the stars of one galaxy, 0.13 for one supernova, and 300 supernovae far away. The SH0ES team had 42 such supernovae in 37 galaxies in 2022.</p>
      </DemoControls>
    </DemoFrame>
  );
}

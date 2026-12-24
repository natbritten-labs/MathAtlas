'use client';

import React, { useEffect, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, LabeledSlider } from '@/components/shared/DemoControls';
import { KUHN, LEDUC, publicTree, type Method } from '@/lib/game-theory/poker';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useTraining } from '../shared/useTraining';

const PASSES = [30, 100, 300, 1000, 3000, 10000];
const power = (e: number) => (e === 0 ? '1' : e === 1 ? '10' : `0.${'0'.repeat(-e - 1)}1`);

/** Counterfactual regret minimisation running in the reader's browser, with its exploitability measured exactly. */
export function TrainASolver() {
  const [game, setGame] = useState<'kuhn' | 'leduc'>('leduc');
  const [method, setMethod] = useState<Method>('plain');
  const [size, setSize] = useState(3);
  const { progress, running, start, stop } = useTraining();
  const [job, setJob] = useState({ game: 'leduc' as 'kuhn' | 'leduc', method: 'plain' as Method, passes: 1000 });
  const run = (over: Partial<typeof job> = {}) => {
    const next = { game, method, passes: PASSES[size], ...over };
    setJob(next);
    start(next);
  };
  useEffect(() => { start({ game: 'leduc', method: 'plain', passes: 1000 }); }, [start]);
  const points = progress?.points ?? [];
  const last = points[points.length - 1];
  const rules = job.game === 'kuhn' ? KUHN : LEDUC;
  const nodes = publicTree(rules).nodes;
  const spots = nodes.length * rules.ranks.length;
  // Jack, queen and king at the first decision.
  const first = progress?.policy[0];

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={270} label={last ? `After ${last.passes} passes a perfect opponent wins ${plain(last.average, 5)} chips a hand from the average strategy.` : 'Training has not started.'}>
          {(w, h) => {
            const box = { left: 52, right: w - 14, top: 26, bottom: h - 34 };
            const small = Math.min(...points.map((p) => Math.min(p.average, p.latest)).filter((v) => v > 0), 0.1);
            const low = Math.max(-6, Math.floor(Math.log10(small)));
            const x = linear(0, Math.log10(job.passes), box.left, box.right);
            const y = linear(low, 1, box.bottom, box.top);
            const at = (v: number) => y(Math.max(low, Math.log10(Math.max(1e-9, v))));
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 1, 2, 3, 4].filter((e) => 10 ** e <= job.passes)} yTicks={Array.from({ length: 2 - low }, (_, i) => low + i)} xLabel="passes through the game" yLabel="chips a hand a perfect opponent wins" formatX={(e) => (10 ** e).toLocaleString('en-US')} formatY={power} />
                <path d={pathThrough(points.map((p) => [x(Math.log10(p.passes)), at(p.latest)]))} fill="none" stroke={INK.third} strokeWidth={1.8} />
                <path d={pathThrough(points.map((p) => [x(Math.log10(p.passes)), at(p.average)]))} fill="none" stroke={INK.solved} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.solved, 'the average of every strategy so far'], [INK.third, 'the strategy of the latest pass']]} />
        <Caption>What it has learned for the first decision: how often to bet</Caption>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {['jack', 'queen', 'king'].map((n, k) => <div key={n} className="rounded p-1.5" style={{ background: INK.panel }}>{n}<div className="font-mono text-sm font-semibold" style={{ color: INK.solved }}>{first ? percent(first[k][1]) : '–'}</div></div>)}
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Game" value={game} onValueChange={(g) => { setGame(g); run({ game: g }); }} options={[{ value: 'kuhn', label: 'Kuhn poker' }, { value: 'leduc', label: 'Leduc hold’em' }]} />
          <OptionGroup aria-label="Method" value={method} onValueChange={(m) => { setMethod(m); run({ method: m }); }} options={[{ value: 'plain', label: 'CFR (2007)' }, { value: 'plus', label: 'CFR+ (2014)' }]} />
        </div>
        <LabeledSlider label="Passes" value={size} displayValue={PASSES[size].toLocaleString('en-US')} min={0} max={PASSES.length - 1} onValueChange={setSize} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run()}>Train from nothing</ActionButton>
          <ActionButton disabled={!running} onClick={stop}>Stop</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={last ? last.passes.toLocaleString('en-US') : '0'} label={running ? 'passes so far' : 'passes done'} />
          <DemoStat value={last ? plain(last.average, 5) : '–'} label="exploitability, chips a hand" tone="amber" />
          <DemoStat value={last ? plain(last.value, 4) : '–'} label="value to the first player" />
        </div>
        <DemoCallout tone={last && last.average < 0.01 ? 'amber' : undefined}>
          {!last
            ? 'Preparing the first pass.'
            : `Nobody told the program how to play ${rules.name}. It dealt itself every hand, kept a running regret for every choice, and after ${last.passes.toLocaleString('en-US')} ${last.passes === 1 ? 'pass' : 'passes'} the best possible opponent takes ${plain(last.average, 5)} chips a hand from its average strategy${last.latest > 3 * last.average ? `, but ${plain(last.latest, 3)} from its latest one` : ''}. ${first && first[0][1] > 0.02 ? `It has found bluffing by itself: it bets a jack ${percent(first[0][1])} of the time.` : 'So far it does not open with a bluff.'}`}
        </DemoCallout>
        <DemoNote>{rules.name} has {spots} situations to decide here, counting a card and the betting so far. Exploitability is exact: the page works out the best reply to the whole strategy and averages the two seats. {job.game === 'leduc' ? 'Leduc uses six cards, two of each rank, a shared card and two rounds with bets of 2 and 4.' : 'The exact value of Kuhn poker is −1/18, about −0.0556.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

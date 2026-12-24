'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fitness, replicatorPath } from '@/lib/game-theory/evolution';
import { Axes, Board, Key, Panels, PixelSvg, linear, pathThrough, percent, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Hawks and doves: the share of hawks moves to where fighting and yielding pay the same. */
export function EvolutionaryDynamicsDemo() {
  const [prize, setPrize] = useState(4);
  const [injury, setInjury] = useState(10);
  const [begin, setBegin] = useState(5);
  const a = useMemo(() => [[(prize - injury) / 2, prize], [0, prize / 2]], [prize, injury]);
  const rest = Math.min(1, prize / injury);
  const path = useMemo(() => replicatorPath(a, [begin / 100, 1 - begin / 100], 12, 240), [a, begin]);
  const f = fitness(a, [begin / 100, 1 - begin / 100]);
  const average = rest * fitness(a, [rest, 1 - rest])[0] + (1 - rest) * fitness(a, [rest, 1 - rest])[1];
  const stuck = begin === 0 || begin === 100;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <PixelSvg height={240} label={`From ${begin}% hawks the population moves towards ${percent(rest)}.`}>
            {(w, h) => {
              const box = { left: 42, right: w - 16, top: 26, bottom: h - 34 };
              const x = linear(0, 12, box.left, box.right);
              const y = linear(0, 1, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, 4, 8, 12]} yTicks={[0, 0.5, 1]} xLabel="time" yLabel="share of hawks" formatY={(v) => `${v * 100}%`} />
                  <line x1={box.left} x2={box.right} y1={y(rest)} y2={y(rest)} stroke={INK.solved} strokeDasharray="6 4" />
                  {[0.02, 0.25, 0.75, 0.98].map((s) => <path key={s} d={pathThrough(replicatorPath(a, [s, 1 - s], 12, 60).map((p, i) => [x((i / 60) * 12), y(p[0])]))} fill="none" stroke={INK.dim} opacity={0.5} />)}
                  <path d={pathThrough(path.map((p, i) => [x((i / 240) * 12), y(p[0])]))} fill="none" stroke={INK.bad} strokeWidth={3} />
                </>
              );
            }}
          </PixelSvg>
          <PixelSvg height={240} label={`At ${begin}% hawks a hawk earns ${plain(f[0])} and a dove ${plain(f[1])}.`}>
            {(w, h) => {
              const box = { left: 36, right: w - 16, top: 26, bottom: h - 34 };
              const all = a.flat();
              const [lo, hi] = [Math.min(...all), Math.max(...all)];
              const x = linear(0, 1, box.left, box.right);
              const y = linear(lo, hi, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[lo, hi]} xLabel="share of hawks" yLabel="average payoff" formatX={(v) => `${v * 100}%`} formatY={(v) => plain(v, 1)} />
                  <line x1={x(0)} x2={x(1)} y1={y(a[0][1])} y2={y(a[0][0])} stroke={INK.bad} strokeWidth={2.5} />
                  <line x1={x(0)} x2={x(1)} y1={y(a[1][1])} y2={y(a[1][0])} stroke={INK.you} strokeWidth={2.5} />
                  <circle cx={x(rest)} cy={y(fitness(a, [rest, 1 - rest])[0])} r={6} fill={INK.solved} />
                  <line x1={x(begin / 100)} x2={x(begin / 100)} y1={box.top} y2={box.bottom} stroke={INK.text} strokeDasharray="3 3" />
                </>
              );
            }}
          </PixelSvg>
        </Panels>
        <Key items={[[INK.bad, 'hawks: fight until hurt'], [INK.you, 'doves: give way'], [INK.solved, 'balance'], [INK.text, 'where you start']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Value of the prize" value={prize} min={1} max={12} onValueChange={setPrize} />
          <LabeledSlider label="Cost of an injury" value={injury} min={1} max={20} onValueChange={setInjury} />
          <LabeledSlider label="Hawks at the start" value={begin} displayValue={`${begin}%`} min={0} max={100} onValueChange={setBegin} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(rest)} label="hawks at the stable balance" tone="amber" />
          <DemoStat value={plain(average)} label="average payoff there" />
          <DemoStat value={signed(prize / 2)} label="average if all were doves" tone="blue" />
        </div>
        <DemoCallout tone={rest === 1 ? 'rose' : 'amber'}>
          {stuck
            ? `With ${begin === 0 ? 'no hawks' : 'only hawks'} there is nobody of the other kind to breed, so nothing changes. Add one per cent and see.`
            : rest === 1
              ? 'The prize is worth at least as much as an injury costs, so being a hawk always pays and hawks take over. Everybody then does worse than a population of doves would.'
              : begin / 100 < rest - 0.01 ? 'Hawks are rarer than at the balance, mostly meet doves, and do better. Their share grows.' : begin / 100 > rest + 0.01 ? 'Hawks are commoner than at the balance, keep meeting each other, and pay for it. Their share falls.' : 'You started at the balance, where both kinds do equally well.'}{' '}
          {rest < 1 ? `The balance sits at prize ÷ injury = ${prize}/${injury}. Nobody chose it, and it is not what would be best for the population.` : ''}
        </DemoCallout>
        <DemoNote>John Maynard Smith and George Price introduced this game in 1973. The curves follow the replicator equation: a kind grows at the rate by which it beats the average. The balance is evolutionarily stable, which asks more than a Nash equilibrium: small groups that behave differently must do worse.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

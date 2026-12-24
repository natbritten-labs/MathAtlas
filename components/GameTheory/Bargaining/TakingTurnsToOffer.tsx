'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { finiteOffers, rubinstein } from '@/lib/game-theory/bargaining';
import { Axes, Board, Key, PixelSvg, linear, pathThrough, percent, plain, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOST = 30;

/** Alternating offers over a pie that shrinks while the two disagree. */
export function TakingTurnsToOffer() {
  const [you, setYou] = useState(90);
  const [them, setThem] = useState(80);
  const [rounds, setRounds] = useState(4);
  const [d, e] = [you / 100, them / 100];
  const forever = rubinstein(d, e);
  const opening = Array.from({ length: MOST }, (_, i) => finiteOffers(d, e, i + 1)[i]);
  const steps = finiteOffers(d, e, rounds);
  const mine = steps[rounds - 1];

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={240} label={`With ${rounds} rounds your opening offer keeps ${percent(mine)}.`}>
          {(w, h) => {
            const box = { left: 42, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(1, MOST, box.left + 8, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[1, 10, 20, 30]} yTicks={[0, 0.5, 1]} xLabel="most rounds allowed" yLabel="your share when you make the first offer" formatY={(v) => `${v * 100}%`} />
                <line x1={box.left} x2={box.right} y1={y(forever)} y2={y(forever)} stroke={INK.solved} strokeWidth={2} strokeDasharray="6 4" />
                <path d={pathThrough(opening.map((v, i) => [x(i + 1), y(v)]))} fill="none" stroke={INK.you} strokeWidth={1.5} opacity={0.6} />
                {opening.map((v, i) => <circle key={i} cx={x(i + 1)} cy={y(v)} r={i + 1 === rounds ? 7 : 3} fill={INK.you} stroke={i + 1 === rounds ? INK.text : 'none'} strokeWidth={2} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'worked back from the last round'], [INK.solved, 'with no last round']]} />
        <ol className="space-y-1 text-xs">
          {Array.from({ length: Math.min(4, rounds) }, (_, k) => {
            const left = rounds - k;
            const share = steps[left - 1];
            const who = k % 2 === 0;
            return <li key={k} className="rounded px-2 py-1" style={{ background: INK.panel }}>Round {k + 1}: <span style={{ color: who ? INK.you : INK.other }}>{who ? 'you' : 'they'}</span> would keep {percent(share)} of what is left and offer {percent(1 - share)}{left === 1 ? ', because the other side has no later round to wait for' : ', just enough to stop the other side waiting'}.</li>;
          })}
        </ol>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Your patience" value={you} displayValue={`${you}%`} min={0} max={99} onValueChange={setYou} />
          <LabeledSlider label="Their patience" value={them} displayValue={`${them}%`} min={0} max={99} onValueChange={setThem} />
          <LabeledSlider label="Rounds" value={rounds} min={1} max={MOST} onValueChange={setRounds} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(mine)} label={`your share with ${plural(rounds, 'round')}`} tone="blue" />
          <DemoStat value={percent(forever)} label="your share with no last round" tone="amber" />
        </div>
        <DemoCallout tone="amber">
          Patience is what a pie is still worth to you after waiting one more round. {rounds === 1 ? 'With a single round your offer is take it or leave it, and on paper you could keep everything.' : `Whoever makes the last offer is in the stronger place, so the share jumps between odd and even numbers of rounds${rounds > 10 ? ', though less and less' : ''}.`}{' '}
          {you > them ? 'You are the more patient side, and patience pays.' : you < them ? 'They are more patient than you, and it costs you.' : `You are equally patient. Going first is worth ${plain(100 * (2 * forever - 1), 1)} points in a hundred.`}
        </DemoCallout>
        <DemoNote>Ariel Rubinstein solved the version with no last round in 1982: the first offer is (1 − their patience) ÷ (1 − yours × theirs), and it is accepted at once. Both sides are assumed to know each other’s patience. When they do not, delay and strikes come back.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

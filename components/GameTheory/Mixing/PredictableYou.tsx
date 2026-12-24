'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { guessNext } from '@/lib/game-theory/learning';
import { Axes, Board, Key, PixelSvg, Tile, linear, pathThrough, plain, plural, signed } from '../shared/Kit';
import { INK, TRIO } from '../shared/palette';

const NAMES = ['rock', 'paper', 'scissors'];
const beats = (m: number) => (m + 1) % 3;
interface Round { you: number; it: number; why: { seen: number; matched: number; guess: number } }
const start = (): { rounds: Round[] } => ({ rounds: [] });

/** Rock, paper, scissors against a program that looks for habits in the finished rounds. */
export function PredictableYou() {
  const [state, setState] = useState(start);
  const [depth, setDepth] = useState(3);
  const { rounds } = state;
  /** The program's move depends only on rounds already played, so it is settled before the next choice. */
  const commit = (past: readonly Round[]) => {
    const why = guessNext(past.map((r) => r.you), 3, depth, makeRng(1000 + past.length));
    return { it: beats(why.guess), why };
  };
  const play = (choose: (n: number) => number, times: number) => setState((s) => {
    const next = [...s.rounds];
    for (let k = 0; k < times; k++) next.push({ ...commit(next), you: choose(next.length) });
    return { rounds: next.slice(0, 600) };
  });
  const outcome = (r: Round) => (r.you === r.it ? 0 : beats(r.it) === r.you ? 1 : -1);
  const lead = rounds.reduce<number[]>((l, r) => [...l, l[l.length - 1] + outcome(r)], [0]);
  const n = rounds.length;
  const now = lead[n];
  const last = rounds[n - 1];
  // With chance moves each round adds +1, 0 or −1 equally often: a variance of 2/3.
  const spread = Math.sqrt((2 * n) / 3);
  const reach = Math.max(6, 2 * Math.sqrt((2 * Math.max(20, n)) / 3), ...lead.map(Math.abs));

  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded p-2" style={{ background: INK.panel }}><div className="text-xs" style={{ color: INK.dim }}>you played</div><div className="text-lg font-semibold" style={{ color: last ? TRIO[last.you] : INK.dim }}>{last ? NAMES[last.you] : 'nothing yet'}</div></div>
          <div className="rounded p-2" style={{ background: INK.panel }}><div className="text-xs" style={{ color: INK.dim }}>it had already chosen</div><div className="text-lg font-semibold" style={{ color: last ? TRIO[last.it] : INK.dim }}>{last ? NAMES[last.it] : 'something'}</div></div>
        </div>
        <PixelSvg height={190} label={`Your lead after ${n} rounds is ${now}.`}>
          {(w, h) => {
            const box = { left: 36, right: w - 16, top: 26, bottom: h - 34 };
            const x = linear(0, Math.max(20, n), box.left, box.right);
            const y = linear(-reach, reach, box.bottom, box.top);
            const cone = Array.from({ length: 31 }, (_, i) => (i / 30) * Math.max(20, n));
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, Math.round(Math.max(20, n) / 2), Math.max(20, n)]} yTicks={[-Math.floor(reach / 2) - 1, 0, Math.floor(reach / 2) + 1]} xLabel="rounds" yLabel="wins minus losses" formatY={(v) => plain(v, 0)} />
                <path d={`${pathThrough(cone.map((t) => [x(t), y(2 * Math.sqrt((2 * t) / 3))]))}${[...cone].reverse().map((t) => `L${x(t)},${y(-2 * Math.sqrt((2 * t) / 3))}`).join('')}Z`} fill={INK.dim} opacity={0.16} />
                <path d={pathThrough(lead.map((v, i) => [x(i), y(v)]))} fill="none" stroke={INK.you} strokeWidth={2.5} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'your wins minus losses'], ['#475569', 'where pure chance stays about 95% of the time']]} />
      </Board>
      <DemoControls>
        <div className="grid grid-cols-3 gap-2">
          {NAMES.map((name, i) => <Tile key={name} colour={TRIO[i]} disabled={n >= 600} onClick={() => play(() => i, 1)}>{name}</Tile>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={n >= 600} onClick={() => { const rng = makeRng(77 + n); play(() => Math.floor(rng() * 3), 50); }}>Let a die play 50 rounds for you</ActionButton>
          <ActionButton disabled={n >= 600} onClick={() => play((k) => k % 3, 20)}>Play rock, paper, scissors in turn, 20 times</ActionButton>
          <ActionButton disabled={n === 0} onClick={() => setState(start())}>Start again</ActionButton>
        </div>
        <LabeledSlider label="How many of your last moves it matches" value={depth} min={0} max={5} onValueChange={setDepth} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="rounds" />
          <DemoStat value={signed(now)} label="your wins minus losses" />
          <DemoStat value={n ? signed(now / n) : '–'} label="for each round" />
        </div>
        <DemoCallout tone={n === 0 ? undefined : now < -2 * spread ? 'rose' : now > 2 * spread ? 'emerald' : 'violet'}>
          {last && (last.why.seen === 0
            ? 'It had nothing to go on and chose at random. '
            : `It expected ${NAMES[last.why.guess]} because of ${last.why.matched === 0 ? 'what you have played most' : `${plural(last.why.seen, 'earlier time')} when your last ${last.why.matched === 1 ? 'move was' : `${last.why.matched} moves were`} the same`}. `)}
          {n < 20
            ? `Play ${n === 0 ? '30 or more rounds quickly' : `${20 - n} or more rounds`} before reading anything into the score.`
            : now < -2 * spread ? 'You are further behind than luck usually explains. It has found a habit.' : now > 2 * spread ? 'You are further ahead than luck usually explains. You are predicting its predictions.' : 'So far the score is within what luck alone produces.'}
        </DemoCallout>
        <DemoNote>Its choice uses only rounds that are finished, and is fixed before you press. Against the die it can do no better than chance, however long it looks: a random third each guarantees an average of zero against anybody.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

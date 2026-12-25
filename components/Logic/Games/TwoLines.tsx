'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Game, linesLookAlike, matches, orderWorld, type Pairs } from '@/lib/logic/ef';
import { Board, Caption, INK, Key, PixelSvg, plural, pressable, reduced } from '../shared/kit';

const LETTERS = 'ABCDE';
type Side = 'a' | 'b';

export function TwoLines() {
  const [m, setM] = useState(6);
  const [n, setN] = useState(7);
  const [k, setK] = useState(3);
  const [role, setRole] = useState<'spoiler' | 'copier'>('spoiler');
  const [pairs, setPairs] = useState<Pairs>([]);
  const [half, setHalf] = useState<{ side: Side; thing: number } | null>(null);
  const game = useMemo(() => new Game({ a: orderWorld(m), b: orderWorld(n), words: [['<', 2]] }), [m, n]);
  const good = matches(game.board, pairs);
  const left = k - pairs.length;
  const over = !good || left === 0;
  const spoilerCan = !linesLookAlike(m, n, k);
  // Before the first pair the known rule answers; after it the small rest of the game is searched.
  const lost = !over && (pairs.length ? !game.copierWins(pairs, left) : spoilerCan);
  const reset = () => {
    setPairs([]);
    setHalf(null);
  };
  const put = (h: { side: Side; thing: number }, answer: number) => {
    setPairs([...pairs, h.side === 'a' ? [h.thing, answer] : [answer, h.thing]]);
    setHalf(null);
  };
  const computerActs = !over && (role === 'spoiler' ? !!half : !half);
  useEffect(() => {
    if (!computerActs) return;
    const t = setTimeout(() => {
      if (half) put(half, game.reply(pairs, left, half.side, half.thing));
      else setHalf(game.attack(pairs, left) ?? { side: pairs.length % 2 ? 'b' : 'a', thing: Math.floor((pairs.length % 2 ? n : m) / 2) });
    }, reduced() ? 250 : 750);
    return () => clearTimeout(t);
  });
  const press = (side: Side, thing: number) => {
    if (over || computerActs) return;
    if (role === 'spoiler') setHalf({ side, thing });
    else if (half && side !== half.side) put(half, thing);
  };
  const clash = !good
    ? pairs.slice(0, -1).findIndex((p) => {
        const q = pairs[pairs.length - 1];
        return Math.sign(p[0] - q[0]) !== Math.sign(p[1] - q[1]);
      })
    : -1;
  return (
    <DemoFrame>
      <Board>
        <Caption>{role === 'spoiler' ? 'You are the spoiler. Pick any bead in either row. The computer answers in the other row.' : 'You are the copier. The computer picks a bead, and you answer in the other row.'} The order must stay the same in both rows.</Caption>
        <PixelSvg height={210} label={`Two rows of ${m} and ${n} beads, with ${plural(pairs.length, 'pair')} matched`}>
          {(w) => {
            const most = Math.max(m, n);
            const step = Math.min(62, (w - 24) / most);
            const r = Math.min(18, step * 0.42);
            const X = (side: Side, i: number) => w / 2 + (i - ((side === 'a' ? m : n) - 1) / 2) * step;
            const Y = { a: 58, b: 152 };
            return (
              <>
                {(['a', 'b'] as const).map((s) => <line key={s} x1={X(s, 0)} x2={X(s, (s === 'a' ? m : n) - 1)} y1={Y[s]} y2={Y[s]} stroke={INK.slate} strokeWidth={2} />)}
                {pairs.map(([p, q], i) => <line key={i} x1={X('a', p)} y1={Y.a} x2={X('b', q)} y2={Y.b} stroke={!good && (i === clash || i === pairs.length - 1) ? INK.bad : INK.good} strokeWidth={4} strokeDasharray={!good && (i === clash || i === pairs.length - 1) ? '7 5' : undefined} opacity={0.8} />)}
                {(['a', 'b'] as const).flatMap((s) =>
                  Array.from({ length: s === 'a' ? m : n }, (_, i) => {
                    const tags = pairs.flatMap((p, j) => (p[s === 'a' ? 0 : 1] === i ? [LETTERS[j]] : []));
                    const waiting = half?.side === s && half.thing === i;
                    return (
                      <g key={s + i} {...pressable(`${s === 'a' ? 'First' : 'Second'} row, bead ${i + 1}${tags.length ? `, marked ${tags.join(' ')}` : ''}`, () => press(s, i))}>
                        <rect x={X(s, i) - step / 2} y={Y[s] - 26} width={step} height={52} fill="transparent" />
                        <circle cx={X(s, i)} cy={Y[s]} r={r} fill={waiting ? INK.picked : tags.length ? (good ? INK.good : '#fda4af') : s === 'a' ? INK.blue : INK.violet} />
                        {tags.length > 0 && <text x={X(s, i)} y={Y[s] + (s === 'a' ? -r - 8 : r + 19)} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK.text}>{tags.join('')}</text>}
                      </g>
                    );
                  }),
                )}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.blue, `first row: ${m}`], [INK.violet, `second row: ${n}`], [INK.good, 'matched, order kept'], [INK.bad, 'dashed: order broken']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Your role" value={role} onValueChange={(r) => { setRole(r); reset(); }} options={[{ value: 'spoiler', label: 'Play the spoiler' }, { value: 'copier', label: 'Play the copier' }]} />
          <ActionButton disabled={!pairs.length && !half} onClick={reset}>New game</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Beads in the first row" value={m} min={1} max={12} onValueChange={(x) => { setM(x); reset(); }} />
          <LabeledSlider label="Beads in the second row" value={n} min={1} max={12} onValueChange={(x) => { setN(x); reset(); }} />
          <LabeledSlider label="Rounds" value={k} min={1} max={4} onValueChange={(x) => { setK(x); reset(); }} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={Math.max(0, left)} label="rounds left" />
          <DemoStat value={2 ** k - 1} label={`beads after which ${plural(k, 'round')} cannot tell lengths apart`} />
        </div>
        <DemoCallout tone={over ? ((role === 'spoiler') === !good ? 'emerald' : 'rose') : undefined}>
          {!good ? <>The order is broken: {clash >= 0 ? `${LETTERS[clash]} and ${LETTERS[pairs.length - 1]} do not lie the same way round in both rows` : 'the last pair does not fit'}. The spoiler wins after {plural(pairs.length, 'round')}.{spoilerCan ? '' : ' With better answers the copier would have held out.'}</> : left === 0 ? <>All rounds are played and the order still matches. The copier wins. {spoilerCan ? 'The spoiler could have won with better choices.' : 'It could not have gone otherwise.'}</> : computerActs ? <>The computer is choosing …</> : role === 'spoiler' ? (
            lost ? <>You can win {pairs.length ? <>from here, with {plural(left, 'round')} left</> : <>this in {plural(k, 'round')}</>}. {pairs.length ? 'Look for a gap that is smaller in one row than in the other.' : 'Start near the middle: each move should cut the rows into pieces that differ.'}</> : pairs.length ? <>From here no spoiler can win in the {plural(left, 'round')} left, if the copier answers well.{spoilerCan ? ' There was a way to win at the start. New game?' : ''}</> : <>With {m === n ? 'equal rows' : `at least ${2 ** k - 1} beads in both rows`}, no spoiler can win in {plural(k, 'round')}. Take away beads or add a round.</>
          ) : half ? lost ? <>Your answer? No answer holds out to the end from here, but you can make the spoiler use every round.</> : <>Your answer? Keep the gaps on both sides alike, or at least large in both.</> : <>Watch what the spoiler does.</>}
        </DemoCallout>
        <DemoNote>A sentence with {k} nested quantifiers about “comes before” is a plan for the spoiler in {plural(k, 'round')}. If the copier can always win, no such sentence tells the rows apart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

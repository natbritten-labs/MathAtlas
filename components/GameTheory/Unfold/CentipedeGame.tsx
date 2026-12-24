'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CENTIPEDE, CENTIPEDE_PILES } from '@/lib/game-theory/data/experiments';
import { quantalResponse } from '@/lib/game-theory/tree';
import { bestFit, centipede, endings } from '@/lib/game-theory/unfold';
import { Axes, Board, Caption, Key, PixelSvg, linear, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The centipede game: what working backwards says, what people did, and a model of careful but fallible players. */
export function CentipedeGame() {
  const [length, setLength] = useState<4 | 6>(4);
  const [sharp, setSharp] = useState(10);
  const best = useMemo(() => bestFit(length), [length]);
  const seen = CENTIPEDE[length].ended;
  const model = endings(length, quantalResponse(centipede(length), sharp / 10).behaviour);
  const money = (v: number) => `$${v.toFixed(2)}`;
  const piles = (k: number) => CENTIPEDE_PILES.map((p) => p * 2 ** k);
  const off = seen.reduce((s, v, i) => s + Math.abs(v - model[i]), 0) / 2;

  return (
    <DemoFrame>
      <Board>
        <Caption>Two players take turns. Whoever’s turn it is may take the larger pile, which ends the game, or pass, which doubles both piles and hands them over.</Caption>
        <div className="grid gap-1 text-center text-[11px] leading-tight" style={{ gridTemplateColumns: `repeat(${length + 1}, minmax(0, 1fr))` }}>
          {seen.map((_, k) => (
            <div key={k} className="rounded px-0.5 py-1" style={{ background: INK.panel, borderTop: `3px solid ${k === length ? INK.dim : k % 2 === 0 ? INK.you : INK.other}` }}>
              <div style={{ color: INK.dim }}>{k === length ? 'end' : `turn ${k + 1}`}</div>
              <div className="font-mono" style={{ color: INK.text }}>{piles(k)[0].toFixed(2)}</div>
              <div className="font-mono" style={{ color: INK.dim }}>{piles(k)[1].toFixed(2)}</div>
            </div>
          ))}
        </div>
        <PixelSvg height={220} label={`Share of ${CENTIPEDE[length].games} games ending at each point: ${seen.map((v) => percent(v)).join(', ')}.`}>
          {(w, h) => {
            const box = { left: 38, right: w - 8, top: 26, bottom: h - 34 };
            const step = (box.right - box.left) / (length + 1);
            const mid = (k: number) => box.left + step * (k + 0.5);
            const y = linear(0, 1, box.bottom, box.top);
            const bar = Math.min(20, step / 4);
            return (
              <>
                <Axes box={box} x={mid} y={y} xTicks={[]} yTicks={[0, 0.5, 1]} xLabel="where the game ended" yLabel="share of games" formatY={(v) => `${v * 100}%`} />
                {seen.map((v, k) => (
                  <g key={k}>
                    <rect x={mid(k) - bar - 1} y={y(v)} width={bar} height={box.bottom - y(v)} fill={INK.good} />
                    <rect x={mid(k) + 1} y={y(model[k])} width={bar} height={box.bottom - y(model[k])} fill={INK.third} />
                    <text x={mid(k)} y={box.bottom + 14} textAnchor="middle" fontSize={11} fill={INK.dim}>{k === length ? 'never' : k + 1}</text>
                  </g>
                ))}
                <path d={`M${mid(0) - bar - 4},${y(1)}h${2 * bar + 8}V${box.bottom}h${-2 * bar - 8}Z`} fill="none" stroke={INK.solved} strokeWidth={2} strokeDasharray="5 4" />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, `what happened in ${CENTIPEDE[length].games} games`], [INK.third, 'the model below'], [INK.solved, 'working backwards: take at once, always']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Length" value={length} onValueChange={(v) => setLength(v)} options={[{ value: 4, label: 'Four turns' }, { value: 6, label: 'Six turns' }]} />
        <LabeledSlider label="Sharpness of the model’s players" value={sharp} displayValue={plain(sharp / 10)} min={0} max={100} onValueChange={setSharp} />
        <ActionButton onClick={() => setSharp(Math.round(best * 10))}>Fit the model to the games</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(seen[0])} label="of real games ended at the first turn" tone="emerald" />
          <DemoStat value={percent(off)} label="of games the model puts in the wrong place" tone="violet" />
        </div>
        <DemoCallout tone="violet">
          The last player should take, so the one before should take, and so on back to turn 1, for {money(0.4)}. Real players mostly passed for a while: only {percent(seen[0])} stopped at once, and by passing they could reach {money(piles(length)[0])}.{' '}
          {sharp === 0
            ? 'At sharpness 0 the model’s players toss coins.'
            : sharp === Math.round(best * 10)
              ? `This is the best fit, ${plain(best)}. Better moves are likelier but not certain, and everybody allows for that. It catches part of the pattern and misses the rest.`
              : sharp > 60 ? 'Very sharp players come close to the backwards argument.' : 'The model’s players pick better moves more often, and know that others do the same.'}
        </DemoCallout>
        <DemoNote>Games: McKelvey and Palfrey, Econometrica 60 (1992), 803–836, Table II, with students playing for these dollar amounts. The model is their later idea, quantal response. The original paper explained the data by a few players who are generous and many who allow for that.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

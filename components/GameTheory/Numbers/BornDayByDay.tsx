'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { birthday, bornBy, dyadic, simplest } from '@/lib/game-theory/numbers';
import { Board, Key, PixelSvg, linear, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Conway's numbers appear one day after another, each the simplest between its neighbours. */
export function BornDayByDay() {
  const [day, setDay] = useState(3);
  const [low, setLow] = useState(10);
  const [high, setHigh] = useState(24);
  const [a, b] = [low / 16, high / 16];
  const all = bornBy(day);
  const fits = a < b;
  const found = fits ? simplest(a, b) : null;
  const born = found === null ? 0 : birthday(found);
  // A picture that covers every number born so far, but never less than the two bounds.
  const reach = Math.max(day, Math.abs(a), Math.abs(b), 2) + 0.25;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={64 + 34 * 6} label={`The ${all.length} numbers born by day ${day}.`}>
          {(w, h) => {
            const x = linear(-reach, reach, 26, w - 10);
            const y = (d: number) => 26 + d * ((h - 62) / 5);
            return (
              <>
                {fits && <rect x={x(a)} y={14} width={Math.max(1, x(b) - x(a))} height={h - 40} fill={INK.solved} opacity={0.13} />}
                {Array.from({ length: 6 }, (_, d) => <g key={d}><line x1={26} x2={w - 10} y1={y(d)} y2={y(d)} stroke={d <= day ? INK.grid : 'transparent'} /><text x={4} y={y(d) + 4} fontSize={11} fill={d <= day ? INK.dim : INK.faint}>{d}</text></g>)}
                {all.map((v) => {
                  const d = birthday(v);
                  const sign = v > 0 ? 1 : -1;
                  // The parent is the last number born before it among its two neighbours of that day.
                  const older = bornBy(Math.max(0, d - 1));
                  const parent = d === 0 ? null : older.filter((u) => birthday(u) === d - 1).reduce((p, u) => (Math.abs(u - v) < Math.abs(p - v) ? u : p), sign * (d - 1));
                  return (
                    <g key={v}>
                      {parent !== null && <line x1={x(v)} y1={y(d)} x2={x(parent)} y2={y(d - 1)} stroke={INK.axis} />}
                      <circle cx={x(v)} cy={y(d)} r={v === found ? 7 : 4} fill={v === found ? INK.solved : d === day ? INK.you : INK.dim} />
                      {(d <= 2 || (d === 3 && w > 560) || v === found) && <text x={x(v)} y={y(d) + (v === found ? 20 : 17)} textAnchor="middle" fontSize={11} fill={v === found ? INK.solved : INK.text}>{dyadic(v)}</text>}
                    </g>
                  );
                })}
                {found !== null && born > day && born <= 5 && <circle cx={x(found)} cy={y(born)} r={7} fill="none" stroke={INK.solved} strokeWidth={2} strokeDasharray="3 3" />}
                {[-Math.floor(reach), 0, Math.floor(reach)].map((v) => <text key={v} x={x(v)} y={h - 6} textAnchor="middle" fontSize={11} fill={INK.dim}>{dyadic(v)}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'born on the last day shown'], [INK.dim, 'born earlier'], [INK.solved, 'the gap you chose, and the first number born in it']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Days" value={day} min={0} max={5} onValueChange={setDay} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Blue can move to" value={low} displayValue={dyadic(a)} min={-48} max={48} onValueChange={setLow} />
          <LabeledSlider label="Red can move to" value={high} displayValue={dyadic(b)} min={-48} max={48} onValueChange={setHigh} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={all.length} label={`numbers by day ${day}`} />
          <DemoStat value={found === null ? 'not a number' : dyadic(found)} label="value of your game" tone="amber" />
          <DemoStat value={found === null ? '–' : born} label="day it was born" />
        </div>
        <DemoCallout tone={found === null ? 'rose' : 'amber'}>
          {found === null
            ? `Blue’s move leaves at least as much as red’s, so both sides are eager to go first. No number lies strictly between ${dyadic(a)} and ${dyadic(b)}. This is a hot game, not a number.`
            : `A game in which blue’s best move leaves ${dyadic(a)} and red’s leaves ${dyadic(b)} is worth ${dyadic(found)}. That is the first number to be born strictly between them, on day ${born}. ${found === (a + b) / 2 ? 'Here it happens to be the middle.' : 'It is not the middle of the gap.'}`}{' '}
          {day > 0 ? `Day ${day} added ${plural(all.length - bornBy(day - 1).length, 'number')}: one in every gap and one beyond each end.` : 'On day 0 there is only 0, the game in which nobody can move.'}
        </DemoCallout>
        <DemoNote>Every fraction with 2, 4, 8 and so on underneath is born on some finite day. Conway let the days run on past every whole number. The fraction 1/3, √2, π, and numbers larger than every whole number all appear on the first day after those.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

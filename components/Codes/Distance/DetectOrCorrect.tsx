'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomialTail } from '@/lib/codes/channel';
import { Board, Key, PixelSvg, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Two codewords d apart, and the choice between repairing and refusing. */
export function DetectOrCorrect() {
  const [d, setD] = useState(7);
  const [radius, setRadius] = useState(2);
  const [flips, setFlips] = useState(4);
  const [noise, setNoise] = useState(10);
  const most = Math.floor((d - 1) / 2);
  const t = Math.min(radius, most);
  const e = Math.min(flips, d);
  const p = noise / 100;
  const right = 1 - binomialTail(d, p, t);
  const wrong = binomialTail(d, p, d - t - 1);
  const refused = Math.max(0, 1 - right - wrong);
  const outcome = e <= t ? 'right' : e >= d - t ? 'wrong' : 'refused';
  const outcomeColour = { right: INK.fixed, wrong: INK.fooled, refused: INK.hit }[outcome];

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={170} label={`Two codewords ${d} flips apart. The received word is ${e} flips from the one that was sent and is ${outcome === 'right' ? 'repaired correctly' : outcome === 'wrong' ? 'repaired to the wrong word' : 'refused'}.`}>
          {(w) => {
            const left = 34;
            const right0 = w - 34;
            const x = (i: number) => left + ((right0 - left) * i) / d;
            const step = (right0 - left) / d;
            const y = 82;
            return (
              <>
                <rect x={0} y={y - 34} width={x(t) + step * 0.42} height={68} rx={34} fill={INK.fixed} opacity={0.16} />
                <rect x={x(d - t) - step * 0.42} y={y - 34} width={w - x(d - t) + step * 0.42} height={68} rx={34} fill={INK.fooled} opacity={0.16} />
                <line x1={x(0)} x2={x(d)} y1={y} y2={y} stroke={INK.faint} strokeWidth={2} />
                {Array.from({ length: d + 1 }, (_, i) => {
                  const c = i <= t ? INK.fixed : i >= d - t ? INK.fooled : INK.hit;
                  const word = i === 0 || i === d;
                  return <circle key={i} cx={x(i)} cy={y} r={word ? 11 : 6} fill={c} stroke={i === e ? INK.picked : 'none'} strokeWidth={3} />;
                })}
                <text x={x(0)} y={y - 42} fontSize={12} textAnchor="start" dx={-22} fill={INK.fixed}>word sent</text>
                <text x={x(d)} y={y - 42} fontSize={12} textAnchor="end" dx={22} fill={INK.fooled}>another word</text>
                <text x={Math.min(w - 62, Math.max(62, x(e)))} y={y + 52} fontSize={12} textAnchor="middle" fill={INK.picked}>{e === 0 ? 'arrives intact' : `arrives here: ${plural(e, 'flip')}`}</text>
              </>
            );
          }}
        </PixelSvg>
        <div>
          <div className="flex h-6 overflow-hidden rounded" role="img" aria-label={`Right ${percent(right)}, refused ${percent(refused)}, wrong ${percent(wrong)}`}>
            {([[right, INK.fixed], [refused, INK.hit], [wrong, INK.fooled]] as const).map(([v, c]) => <div key={c} style={{ width: `${100 * v}%`, background: c }} />)}
          </div>
          <p className="mt-1 text-xs" style={{ color: INK.dim }}>how often each happens when every bit flips with chance {noise}%</p>
        </div>
        <Key items={[[INK.fixed, 'repaired to the word sent'], [INK.hit, 'refused: ask again'], [INK.fooled, 'repaired to the wrong word']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance between the two words" value={d} min={1} max={11} onValueChange={setD} />
          <LabeledSlider label="Repair words up to this many flips away" value={t} min={0} max={Math.max(1, most)} disabled={most === 0} onValueChange={setRadius} />
          <LabeledSlider label="Flips on the way" value={e} min={0} max={d} onValueChange={setFlips} />
          <LabeledSlider label="Chance of each flip" value={noise} displayValue={`${noise}%`} min={1} max={40} onValueChange={setNoise} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(right)} label="right" tone="emerald" />
          <DemoStat value={percent(refused)} label="refused" tone="rose" />
          <DemoStat value={percent(wrong)} label="wrong, unnoticed" tone="amber" />
        </div>
        <DemoCallout tone={outcome === 'right' ? 'emerald' : outcome === 'refused' ? 'rose' : 'amber'}>
          <span style={{ color: outcomeColour }} aria-hidden>● </span>
          {outcome === 'right'
            ? `${e === 0 ? 'Nothing was flipped' : `${plural(e, 'flip')} still ${e === 1 ? 'leaves' : 'leave'} the word inside the repair zone of the one that was sent`}, so the decoder is right.`
            : outcome === 'refused'
              ? `${plural(e, 'flip')} left the word in between. The decoder knows that something is wrong and refuses to guess.${t < most ? ' A larger repair zone would accept some of these, at the price of more wrong answers.' : ''}`
              : `${plural(e, 'flip')} pushed the word into the repair zone of the other one. The decoder is confident, and wrong.`}{' '}
          {t === 0 ? 'With a repair zone of 0 the code only detects.' : ''}
        </DemoCallout>
        <DemoNote>The bar is exact, not simulated: it is the case of the two words 00…0 and 11…1 of length {d}, sent through a line that flips bits independently.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

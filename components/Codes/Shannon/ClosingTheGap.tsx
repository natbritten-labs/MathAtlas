'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { shannonEbN0 } from '@/lib/codes/channel';
import { gapToWall, milestones } from '@/lib/codes/limits';
import { Axes, Board, Key, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

/** Half a century of codes creeping up on the limit for energy and bandwidth. */
export function ClosingTheGap() {
  const list = useMemo(() => milestones(), []);
  const [pick, setPick] = useState(4);
  const [eta100, setEta] = useState(100);
  const mine = list[pick];
  const gap = gapToWall(mine);
  const eta = eta100 / 100;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={340} label={`Bandwidth efficiency against energy. ${mine.name} needs ${mine.db.toFixed(1)} dB and is ${gap.toFixed(1)} dB from the limit.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 12, top: 26, bottom: h - 36 };
            const x = linear(-2, 11, box.left, box.right);
            const y = linear(0, 2.4, box.bottom, box.top);
            const wall = Array.from({ length: 81 }, (_, i) => (2.4 * i) / 80).map((e) => [x(shannonEbN0(e)), y(e)] as const);
            return (
              <>
                <path d={`${pathThrough(wall)}H${box.left}V${box.bottom}Z`} fill={INK.hit} opacity={0.12} />
                <Axes box={box} x={x} y={y} xTicks={[-1.6, 0, 2, 4, 6, 8, 10]} yTicks={[0, 0.5, 1, 1.5, 2]} xLabel="energy per message bit against the noise (dB)" yLabel="bits per second per hertz" formatX={(v) => (v < 0 ? '−1.6' : String(v))} formatY={(v) => String(v)} />
                <path d={pathThrough(wall)} fill="none" stroke={INK.hit} strokeWidth={3} />
                <path d={`M${box.left},${y(eta)}H${x(shannonEbN0(eta))}`} stroke={INK.text} strokeDasharray="3 4" />
                <circle cx={x(shannonEbN0(eta))} cy={y(eta)} r={5} fill={INK.text} />
                <path d={`M${x(mine.db)},${y(mine.eta)}H${x(shannonEbN0(mine.eta))}`} stroke={INK.picked} strokeWidth={2} strokeDasharray="4 3" />
                {list.map((m, i) => (
                  <g key={m.name} onClick={() => setPick(i)} style={{ cursor: 'pointer' }}>
                    <circle cx={x(m.db)} cy={y(m.eta)} r={i === pick ? 8 : 6} fill={m.computed ? SERIES[1] : SERIES[2]} stroke={i === pick ? INK.picked : 'none'} strokeWidth={2.5} />
                    <text x={x(m.db)} y={y(m.eta) + (i === list.length - 1 ? 21 : -12)} textAnchor="middle" fontSize={11} fill={INK.text}>{i + 1}</text>
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.hit, 'Shannon’s wall'], [SERIES[1], 'computed on this page'], [SERIES[2], 'published result'], [INK.picked, 'your choice, and its gap'], [INK.text, 'least energy at your speed']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Scheme" value={pick} onValueChange={setPick} options={list.map((m, i) => ({ value: i, label: `${i + 1}. ${m.name}${m.year ? `, ${m.year}` : ''}` }))} />
        <LabeledSlider label="Speed, in bits per second for each hertz of bandwidth" value={eta100} displayValue={eta.toFixed(2)} min={1} max={240} onValueChange={setEta} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${mine.db.toFixed(mine.computed ? 1 : 2)} dB`} label="energy it needs" />
          <DemoStat value={`${gap.toFixed(gap < 1 ? 2 : 1)} dB`} label="more than the limit" tone="amber" />
          <DemoStat value={`${shannonEbN0(eta).toFixed(2)} dB`} label={`least possible at speed ${eta.toFixed(2)}`} tone="rose" />
        </div>
        <DemoCallout>
          {[
            'With no code, two bits per hertz cost 9.6 dB. That is a long way from the wall, and the starting point for everything else.',
            'Mariner’s code saves 3.5 dB but is slow, using 32 pulses for 6 bits.',
            'The convolutional code spends half its pulses on checks and gets within 4.2 dB of the limit for its speed.',
            'A Reed–Solomon code cleans up after the Viterbi decoder. This pair flew on Voyager.',
            'In 1993 a French team reported a code 0.7 dB from the limit. Some listeners assumed that they had made a mistake.',
            'By 2001 a very long LDPC code came within a quarter of a decibel here, and within 0.04 dB of the slightly higher limit for signals that are only ever plus or minus one.',
          ][pick]}{' '}
          {eta <= 0.05 ? 'Slow down as much as you like: the least energy never falls below −1.59 dB.' : ''}
        </DemoCallout>
        <DemoNote>Each scheme is placed where one message bit in 100,000 is wrong, or one in a million for the last. Source for this one: {mine.source}. Speeds count two pulses for each second and hertz, the most that bandwidth allows.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

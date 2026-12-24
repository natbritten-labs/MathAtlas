'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bscCapacity, bscLimit } from '@/lib/codes/channel';
import { BLOCK_CODES, noiseBorne, type BlockCode } from '@/lib/codes/limits';
import { Axes, Board, Key, PixelSvg, linear, pathThrough, percent } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const COLOUR: Record<BlockCode['family'], string> = { repetition: SERIES[1], Hamming: SERIES[2], Golay: SERIES[3], BCH: SERIES[4] };
/** Wide enough for nine-fold repetition at the slackest target. */
const WIDEST = 0.35;

/** Real codes against the capacity of a line that flips bits. */
export function CodesAtTheWall() {
  const [power, setPower] = useState(3);
  const [pick, setPick] = useState('BCH 255');
  const target = 10 ** -power;
  const points = useMemo(() => BLOCK_CODES.map((c) => ({ ...c, p: noiseBorne(c, target), rate: c.k / c.n })), [target]);
  const mine = points.find((c) => c.name === pick)!;
  const limit = bscLimit(mine.rate);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={340} label={`Data share against noise. ${mine.name} carries ${percent(mine.rate)} data and bears ${percent(mine.p)} flips; the limit for that rate is ${percent(limit)}.`}>
          {(w, h) => {
            const box = { left: 44, right: w - 12, top: 12, bottom: h - 36 };
            const x = linear(0, WIDEST, box.left, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            const wall = Array.from({ length: 121 }, (_, i) => (WIDEST * (i / 120) ** 2)).map((p) => [x(p), y(bscCapacity(p))] as const);
            return (
              <>
                <path d={`${pathThrough(wall)}L${box.right},${box.top}Z`} fill={INK.hit} opacity={0.12} />
                <Axes box={box} x={x} y={y} xTicks={[0, 0.1, 0.2, 0.3]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="chance that each bit flips" yLabel="share that is data" formatX={(v) => `${Math.round(100 * v)}%`} formatY={(v) => `${Math.round(100 * v)}%`} />
                <path d={pathThrough(wall)} fill="none" stroke={INK.hit} strokeWidth={3} />
                <text x={box.right - 8} y={box.top + 34} textAnchor="end" fontSize={13} fill={INK.hit}>impossible</text>
                <path d={`M${x(mine.p)},${y(mine.rate)}H${x(limit)}`} stroke={INK.picked} strokeWidth={2} strokeDasharray="4 3" />
                {points.map((c) => <circle key={c.name} cx={x(c.p)} cy={y(c.rate)} r={c.name === pick ? 8 : 5.5} fill={COLOUR[c.family]} stroke={c.name === pick ? INK.picked : 'none'} strokeWidth={2.5} onClick={() => setPick(c.name)} style={{ cursor: 'pointer' }} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.hit, 'Shannon’s wall'], [COLOUR.repetition, 'repetition'], [COLOUR.Hamming, 'Hamming'], [COLOUR.Golay, 'Golay'], [COLOUR.BCH, 'BCH'], [INK.picked, 'your choice, and its distance from the wall']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Code" value={pick} onValueChange={setPick} options={points.map((c) => ({ value: c.name, label: c.name }))} />
        <LabeledSlider label="Words you are willing to lose" value={power} displayValue={`1 in ${(10 ** power).toLocaleString('en-US')}`} min={1} max={9} onValueChange={setPower} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(mine.rate)} label={`of the line carries data (${mine.k} bits of ${mine.n})`} />
          <DemoStat value={percent(mine.p)} label="flips it can bear" tone="amber" />
          <DemoStat value={percent(limit)} label="flips the best possible code of this rate could bear" tone="rose" />
        </div>
        <DemoCallout>
          {`${mine.name} repairs ${mine.t} wrong ${mine.t === 1 ? 'bit' : 'bits'} in ${mine.n}. Ask for fewer lost words and every dot retreats to a quieter line, but the wall stays where it is. ${mine.n < 100 ? 'Short codes are far from it, because in a short word bad luck is common.' : 'Longer codes come closer, because over a long word the number of flips is more predictable.'}`}
        </DemoCallout>
        <DemoNote>For each code this is the noise at which more than its guaranteed number of flips happens just as often as you allow, from the exact binomial formula. The wall is 1 − H(p), the capacity of the line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

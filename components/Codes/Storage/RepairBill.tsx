'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { copies, localCode, lossChance, raid, readsToRepair, reedSolomonStorage } from '@/lib/codes/storage';
import { Axes, Board, Caption, Key, PixelSvg, WRAP_STAT, linear, scientific } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const K = 12;
const SCHEMES = [
  { ...copies(K, 2), short: 'Two copies' },
  { ...copies(K, 3), short: 'Three copies' },
  { ...raid(K, 6), short: 'RAID 6' },
  { ...reedSolomonStorage(K, 4), short: 'Reed–Solomon 12 + 4' },
  { ...localCode(K), short: 'Local groups 12 + 2 + 2' },
].map((s, i) => ({ ...s, colour: SERIES[i + 1] }));
const RATES = [0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1];
const chance = (x: number) => (x >= 0.01 ? `${(100 * x).toFixed(1)}%` : scientific(x));

/** What each way of storing twelve disks' worth of data costs in space, in repair traffic and in risk. */
export function RepairBill() {
  const [id, setId] = useState('lrc-12');
  const [rate, setRate] = useState(6);
  const [size, setSize] = useState(20);
  const p = RATES[rate];
  const all = useMemo(() => SCHEMES.map((s) => ({ ...s, space: s.rows.length / K, reads: readsToRepair(s, 0), loss: lossChance(s, p) })), [p]);
  const mine = all.find((s) => s.id === id)!;
  const rs = all.find((s) => s.id === 'rs-12-4')!;

  return (
    <DemoFrame>
      <Board>
        <Caption>Each dot is a way to store twelve disks’ worth of data. Lower and nearer the start is cheaper.</Caption>
        <PixelSvg height={270} label={all.map((s) => `${s.short}: ${s.space.toFixed(2)} times the space, reads ${s.reads}`).join('. ')}>
          {(w, h) => {
            const box = { left: 34, right: w - 14, top: 26, bottom: h - 36 };
            const x = linear(1, 3.2, box.left, box.right);
            const y = linear(0, 14, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[1, 1.5, 2, 2.5, 3]} yTicks={[0, 2, 4, 6, 8, 10, 12, 14]} xLabel="disks needed, per disk of data" yLabel="disks read to rebuild one" />
                {all.map((s) => <circle key={s.id} cx={x(s.space)} cy={y(s.reads)} r={s.id === id ? 9 : 6} fill={s.colour} stroke={s.id === id ? INK.picked : 'none'} strokeWidth={2.5} onClick={() => setId(s.id)} style={{ cursor: 'pointer' }} />)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[...all.map((s) => [s.colour, s.short] as const), [INK.picked, 'your choice'] as const]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Scheme" value={id} onValueChange={setId} options={all.map((s) => ({ value: s.id, label: s.short }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Chance that a disk is out of action" value={rate} displayValue={`1 in ${Math.round(1 / p).toLocaleString('en-US')}`} min={0} max={RATES.length - 1} onValueChange={setRate} />
          <LabeledSlider label="Size of one disk" value={size} displayValue={`${size} TB`} min={1} max={40} onValueChange={setSize} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat className={WRAP_STAT} value={`${mine.space.toFixed(2)} ×`} label="the space of the data" />
          <DemoStat className={WRAP_STAT} value={`${mine.reads * size} TB`} label="read to rebuild one lost data disk" tone="amber" />
          <DemoStat className={WRAP_STAT} value={chance(mine.loss)} label="chance that data is lost" tone="rose" />
        </div>
        <DemoCallout>
          {id === 'copy-2'
            ? 'Repair is as cheap as it can be: read the other copy. But two unlucky disks are enough to lose data, and the space is doubled.'
            : id === 'copy-3'
              ? 'Easy to repair, and safer than two copies, but it takes three disks to store one. For a large data centre that is a great deal of money and power.'
              : id === 'raid-6'
                ? `Hardly any extra space and it survives any two losses. With disks this unreliable a third loss has a real chance: ${chance(mine.loss)}.`
                : id === 'rs-12-4'
                  ? `Any four losses can be repaired. The price is traffic: to rebuild one disk, twelve must be read in full, ${12 * size} TB for a single failure.`
                  : `The same space as Reed–Solomon with four checks, but a lost data disk is rebuilt from its own group of seven, so only ${mine.reads} disks are read and not ${rs.reads}. In exchange the chance of losing data is ${mine.loss / rs.loss >= 1.05 ? `${(mine.loss / rs.loss).toFixed(mine.loss / rs.loss >= 10 ? 0 : 1)} times as high` : 'about the same'}, because some losses of four disks are fatal.`}
        </DemoCallout>
        <DemoNote>In the scheme with local groups, only the two checks that cover everything need twelve reads. Chances are exact if disks are out of action independently, which real ones are not: they share power, buildings and faulty batches. That is why the pieces are placed far apart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

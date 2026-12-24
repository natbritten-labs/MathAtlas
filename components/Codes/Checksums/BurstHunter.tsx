'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { estimate } from '@/lib/codes/channel';
import { CRC_POLYNOMIALS, burstMissRate, remainderOf } from '@/lib/codes/crc';
import { makeRng, type Rng } from '@/lib/codes/random';
import { Board, Cells, Key, percent } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const PACKET = 48;
const LIMIT = 200_000;
type Kind = 'burst' | 'pair';

function burst(length: number, rng: Rng): { from: number; damage: number[] } {
  const damage = new Array<number>(PACKET).fill(0);
  const from = Math.floor(rng() * (PACKET - length + 1));
  for (let i = 0; i < length; i++) damage[from + i] = i === 0 || i === length - 1 ? 1 : rng() < 0.5 ? 1 : 0;
  return { from, damage };
}
const clean = (damage: readonly number[], divisor: readonly number[]) => remainderOf(damage, divisor).every((b) => b === 0);

/** Throw bursts of damage at a checksum and count the ones it misses. */
export function BurstHunter() {
  const board = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<string>('crc5');
  const [kind, setKind] = useState<Kind>('burst');
  const [length, setLength] = useState(9);
  const [gap, setGap] = useState(12);
  const [seed, setSeed] = useState(2);
  const poly = CRC_POLYNOMIALS.find((p) => p.id === id)!;
  const divisor = useMemo(() => Array.from(poly.bits, Number), [poly]);
  const r = divisor.length - 1;
  const damage = useMemo(() => {
    if (kind === 'burst') return burst(length, makeRng(seed)).damage;
    const d = new Array<number>(PACKET).fill(0);
    d[4] = 1;
    d[4 + gap] = 1;
    return d;
  }, [gap, kind, length, seed]);
  const missedThis = clean(damage, divisor);
  const badGaps = useMemo(() => Array.from({ length: PACKET - 5 }, (_, i) => i + 1).filter((g) => {
    const d = new Array<number>(PACKET).fill(0);
    d[0] = 1;
    d[g] = 1;
    return clean(d, divisor);
  }), [divisor]);
  const tally = useSimulation(
    board, `${id}/${length}`,
    () => ({ rng: makeRng(length * 31 + r), trials: 0, missed: 0 }),
    (t) => {
      for (let k = 0; k < 100; k++) if (clean(burst(length, t.rng).damage, divisor)) t.missed++;
      t.trials += 100;
    },
    (t) => kind !== 'burst' || t.trials >= LIMIT,
  );
  const seen = estimate(tally.missed, tally.trials);
  const theory = burstMissRate(length, r);
  const huntMiss = () => {
    for (let s = seed + 1; s < seed + 5000; s++) if (clean(burst(length, makeRng(s)).damage, divisor)) return setSeed(s);
    setSeed(seed + 1);
  };

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <p className="text-xs" style={{ color: INK.dim }}>A packet of {PACKET} bits, checksum included. Filled squares were flipped.</p>
        <Cells
          label="Packet with its damage" size={26} columns={12}
          cells={damage.map((b, i) => ({ text: b ? '×' : '', fill: b ? (missedThis ? INK.fooled : INK.hit) : undefined, colour: i < PACKET - r ? INK.data : INK.check, label: `Bit ${i + 1}${b ? ' flipped' : ''}` }))}
        />
        <p className="font-mono text-base" style={{ color: missedThis ? INK.fooled : INK.fixed }}>{missedThis ? 'remainder zero: MISSED' : `remainder ${remainderOf(damage, divisor).join('')}: caught`}</p>
        <Key items={[[INK.data, 'data'], [INK.check, 'checksum'], [INK.hit, 'flipped, and noticed'], [INK.fooled, 'flipped, and missed']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Checksum" value={id} onValueChange={setId} options={CRC_POLYNOMIALS.map((p) => ({ value: p.id as string, label: `${p.name} (${p.bits.length - 1} bits)` }))} />
        <OptionGroup aria-label="Kind of damage" value={kind} onValueChange={setKind} options={[{ value: 'burst', label: 'One burst' }, { value: 'pair', label: 'Two single flips' }]} />
        {kind === 'burst' ? (
          <>
            <LabeledSlider label="Length of the burst" value={length} min={2} max={16} onValueChange={setLength} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Another burst</ActionButton>
              <ActionButton onClick={huntMiss} disabled={theory === 0}>Find one that slips through</ActionButton>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={theory === 0 ? 'none' : percent(theory)} label="should be missed, in theory" tone="blue" />
              <DemoStat value={tally.trials === 0 ? '…' : tally.missed === 0 ? 'none seen' : percent(seen.rate)} label="missed in the simulation" tone="amber" />
              <DemoStat value={tally.trials.toLocaleString('en-US')} label="bursts tried" />
            </div>
          </>
        ) : (
          <LabeledSlider label="Distance between the two flips" value={gap} min={1} max={PACKET - 5} onValueChange={setGap} />
        )}
        <DemoCallout tone={missedThis ? 'amber' : theory === 0 && kind === 'burst' ? 'emerald' : undefined}>
          {kind === 'pair'
            ? missedThis
              ? `Two flips ${gap} places apart leave no trace. This divisor repeats itself after ${badGaps[0]} steps, so flips that far apart cancel. A designer picks a divisor whose cycle is longer than the packet.`
              : badGaps.length
                ? `Caught. But try a distance of ${badGaps.slice(0, 3).join(', ')}: this checksum has a blind spot there.`
                : `Caught, as is every pair in a packet of ${PACKET} bits. The cycle of this divisor is longer than the packet.`
            : theory === 0
              ? `A burst of ${length} is no longer than the ${r}-bit checksum, and those are caught without exception: a multiple of the divisor cannot fit in so short a space.`
              : `A burst of ${length} is longer than the ${r}-bit checksum, so a few match a multiple of the divisor by luck: about one in ${Math.round(1 / theory)}. CRC-32, used by Ethernet, misses about one long burst in four thousand million.`}
        </DemoCallout>
        <DemoNote>A burst starts and ends with a flipped bit, and each bit between is flipped with an even chance. Whether damage is noticed does not depend on the data, only on which bits were flipped.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

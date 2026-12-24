'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { estimate, noisyVoltages, sigmaFor, uncodedBer, type Estimate } from '@/lib/codes/channel';
import { NASA_CODE, SMALL_CODE, convBound, convEncode, detourBits, hardValues, viterbi } from '@/lib/codes/convolutional';
import { decodePixel, encodePixel, pixelErrorRate } from '@/lib/codes/hadamard';
import { makeRng, randomBits, type Rng } from '@/lib/codes/random';
import { Board, Key } from '../shared/Kit';
import { RateChart, type RateSeries } from '../shared/RateChart';
import { INK, SERIES } from '../shared/palette';
import { useSimulation } from '../shared/simulation';

const POINTS = [0, 1, 2, 3, 4, 5, 6];
const BITS = 120;
/** Stop measuring a point after this many wrong bits or this many bits. */
const ENOUGH_ERRORS = 300;
const ENOUGH_BITS = 120_000;
type Id = 'mariner' | 'small' | 'hard' | 'soft';
const CODES: { id: Id; name: string; colour: string }[] = [
  { id: 'mariner', name: 'Mariner’s 32-bit code', colour: SERIES[2] },
  { id: 'small', name: 'Four-state Viterbi', colour: SERIES[1] },
  { id: 'hard', name: '64-state Viterbi, bits rounded', colour: SERIES[4] },
  { id: 'soft', name: '64-state Viterbi, voltages kept', colour: SERIES[3] },
];

/** Send one block and count wrong message bits. */
function block(id: Id, db: number, rng: Rng): { bits: number; errors: number } {
  if (id === 'mariner') {
    let errors = 0;
    for (let i = 0; i < 20; i++) {
      const v = Math.floor(rng() * 64);
      let x = v ^ decodePixel(noisyVoltages(encodePixel(v), sigmaFor(db, 6 / 32), rng)).value;
      for (; x; x &= x - 1) errors++;
    }
    return { bits: BITS, errors };
  }
  const code = id === 'small' ? SMALL_CODE : NASA_CODE;
  const message = randomBits(BITS, rng);
  const received = noisyVoltages(convEncode(code, message), sigmaFor(db, 1 / 2), rng);
  const out = viterbi(code, id === 'hard' ? hardValues(received) : received);
  return { bits: BITS, errors: out.reduce((n, b, i) => n + (b ^ message[i]), 0) };
}

/** Average number of wrong bits when a block goes wrong, assumed where none was seen. */
const CLUMP = 6;
/** Wrong bits come in clumps, so the interval is worked out from the number of wrong blocks and then scaled to bits. */
function measured(c: { blocks: number; badBlocks: number; bits: number; errors: number }): Estimate {
  const b = estimate(c.badBlocks, c.blocks);
  if (c.errors === 0) return { ...estimate(0, c.bits), high: Math.min(1, (b.high * CLUMP) / BITS) };
  const rate = c.errors / c.bits;
  return { errors: c.errors, trials: c.bits, rate, low: (b.low * rate) / b.rate, high: (b.high * rate) / b.rate };
}

/** Where a falling simulated curve crosses the target, by straight lines on the logarithmic scale. */
function crossing(points: readonly { x: number; rate: number }[], target: number): number | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a.rate > target && b.rate <= target && b.rate > 0) return a.x + ((b.x - a.x) * Math.log(a.rate / target)) / Math.log(a.rate / b.rate);
  }
  return null;
}

/** Error rate against energy for real decoders, measured while you watch. */
export function WorthInDecibels() {
  const board = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<ReadonlySet<Id>>(new Set<Id>(['mariner', 'soft']));
  const spectrum = useMemo(() => detourBits(NASA_CODE, 16), []);
  const key = CODES.filter((c) => shown.has(c.id)).map((c) => c.id).join();
  const tally = useSimulation(
    board, key,
    () => ({ rng: makeRng(9), turn: 0, cells: key ? key.split(',').flatMap((id) => POINTS.map((x) => ({ id: id as Id, x, bits: 0, errors: 0, blocks: 0, badBlocks: 0 }))) : [] }),
    (t) => {
      for (let tries = 0; tries < t.cells.length; tries++) {
        const c = t.cells[t.turn++ % t.cells.length];
        if (c.errors >= ENOUGH_ERRORS || c.bits >= ENOUGH_BITS) continue;
        const r = block(c.id, c.x, t.rng);
        c.bits += r.bits;
        c.errors += r.errors;
        c.blocks++;
        if (r.errors) c.badBlocks++;
        return;
      }
    },
    (t) => t.cells.every((c) => c.errors >= ENOUGH_ERRORS || c.bits >= ENOUGH_BITS),
  );
  const target = 1e-3;
  const fine = Array.from({ length: 91 }, (_, i) => i / 10);
  const needPlain = fine.find((d) => uncodedBer(d) <= target)!;
  const gains = CODES.filter((c) => shown.has(c.id)).map((c) => {
    const at = crossing(tally.cells.filter((x) => x.id === c.id && x.bits > 0).map((x) => ({ x: x.x, rate: x.errors / x.bits })), target);
    return { ...c, gain: at === null ? null : needPlain - at };
  });
  const series: RateSeries[] = [
    { name: 'No code', colour: SERIES[0], line: fine.map((d) => [d, uncodedBer(d)] as const) },
    ...CODES.filter((c) => shown.has(c.id)).map((c) => ({
      name: c.name, colour: c.colour, dashed: true,
      line: c.id === 'mariner' ? fine.map((d) => [d, (32 / 63) * pixelErrorRate(d)] as const) : c.id === 'soft' ? fine.filter((d) => d >= 3).map((d) => [d, convBound(spectrum, d)] as const) : undefined,
      points: tally.cells.filter((x) => x.id === c.id).map((x) => ({ x: x.x, seen: measured(x) })),
    })),
  ];
  const sent = tally.cells.reduce((n, c) => n + c.bits, 0);
  const top = gains.filter((g) => g.gain !== null).sort((a, b) => b.gain! - a.gain!)[0];

  return (
    <DemoFrame>
      <Board boardRef={board}>
        <RateChart series={series} x={[0, 9]} xTicks={[0, 2, 4, 6, 8]} xLabel="energy per message bit against the noise (dB)" yLabel="bits wrong" label={`Share of wrong bits against energy. ${gains.map((g) => `${g.name}: ${g.gain === null ? 'not measured yet' : `${g.gain.toFixed(1)} dB better than no code`}`).join('. ')}.`} height={330} />
        <Key items={[[SERIES[0], 'no code, exact'], ...CODES.filter((c) => shown.has(c.id)).map((c) => [c.colour, c.name] as const)]} />
        <p className="text-xs" style={{ color: INK.dim }}>Dots with bars are simulations, with 95% intervals. A hollow triangle means that no error was seen, and marks what can be ruled out. Dashed lines are theory.</p>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {CODES.map((c) => <ToggleButton key={c.id} pressed={shown.has(c.id)} onPressedChange={(on) => setShown((s) => { const next = new Set(s); if (on) next.add(c.id); else next.delete(c.id); return next; })}>{c.name}</ToggleButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gains.map((g) => <DemoStat key={g.id} value={g.gain === null ? '…' : `${g.gain.toFixed(1)} dB`} label={`saved by ${g.name}`} tone="emerald" />)}
          <DemoStat value={sent.toLocaleString('en-US')} label="bits simulated" />
        </div>
        <DemoCallout>
          {top
            ? `To get one bit in a thousand wrong, no code needs ${needPlain.toFixed(1)} dB. ${top.name} needs ${(needPlain - top.gain!).toFixed(1)} dB. Saving ${top.gain!.toFixed(1)} dB means sending with ${(100 / 10 ** (top.gain! / 10)).toFixed(0)}% of the power, or being heard from ${(10 ** (top.gain! / 20)).toFixed(1)} times as far away.`
            : 'Switch on a code and wait for its dots to appear.'}
        </DemoCallout>
        <DemoNote>Each point stops at {ENOUGH_ERRORS} wrong bits or {ENOUGH_BITS.toLocaleString('en-US')} bits sent. The dashed line for the 64-state code is an upper bound that hugs the truth once errors are rare. Every scheme is given the same energy for each message bit, so a longer code must use weaker pulses. The few pulses that bring a Viterbi block to its end are not counted, which flatters those codes by up to 0.2 dB. Decoding mistakes come in clumps, so the intervals count wrong blocks of {BITS} bits.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

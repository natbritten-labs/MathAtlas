'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { BITS_PER_FRAME, MM_PER_FRAME, playThroughScratch } from '@/lib/codes/interleave';
import { makeRng } from '@/lib/codes/random';
import { tuneSample } from '@/lib/codes/tune';
import { Board, Caption, Key, PixelSvg, linear } from '../shared/Kit';
import { INK } from '../shared/palette';

const FRAMES = 200;
const LENGTH = FRAMES * 6;
const SAMPLES = Array.from({ length: LENGTH }, (_, i) => tuneSample(i + 11500));
const START = 90;
const COLOUR = { read: INK.data, bridged: INK.check, muted: INK.hit };

/** One scratch through the compact disc's own code, and the sound that comes out. */
export function ScratchTheDisc() {
  const [length, setLength] = useState(24);
  const slow = useDeferredValue(length);
  const out = useMemo(() => playThroughScratch(SAMPLES, START, slow, makeRng(slow + 1)), [slow]);
  const count = { read: 0, bridged: 0, muted: 0 };
  out.state.forEach((s) => count[s]++);
  const wrong = out.samples.filter((v, i) => out.state[i] === 'read' && v !== SAMPLES[i]).length;
  const mm = length * MM_PER_FRAME;

  return (
    <DemoFrame>
      <Board>
        <Caption>First picture: the track. Each upright line is one frame of 32 bytes.</Caption>
        <PixelSvg height={44} label={`Track with a scratch across ${length} frames.`}>
          {(w) => {
            const x = linear(0, FRAMES + 108, 0, w);
            return (
              <>
                <rect x={0} y={4} width={w} height={34} fill={INK.data} opacity={0.35} />
                <rect x={x(START)} y={0} width={Math.max(0, x(START + length) - x(START))} height={42} fill={INK.hit} />
              </>
            );
          }}
        </PixelSvg>
        <Caption>Second picture: the sound that comes out, {(LENGTH / 44.1).toFixed(0)} thousandths of a second of it</Caption>
        <PixelSvg height={190} label={`${count.read} samples read, ${count.bridged} bridged, ${count.muted} muted.`}>
          {(w) => {
            const x = linear(0, LENGTH, 0, w);
            const y = linear(-20000, 20000, 170, 6);
            const paths = { read: '', bridged: '', muted: '' };
            out.samples.forEach((v, i) => { if (i > 0) paths[out.state[i]] += `M${x(i - 1).toFixed(1)},${y(out.samples[i - 1]).toFixed(1)}L${x(i).toFixed(1)},${y(v).toFixed(1)}`; });
            const ticks = { bridged: '', muted: '' };
            out.state.forEach((s, i) => { if (s !== 'read') ticks[s] += `M${x(i).toFixed(1)},176v10`; });
            return (
              <>
                {(['read', 'bridged', 'muted'] as const).map((s) => <path key={s} d={paths[s]} fill="none" stroke={COLOUR[s]} strokeWidth={s === 'read' ? 1.5 : 2.5} />)}
                <path d={ticks.bridged} stroke={INK.check} strokeWidth={1.2} />
                <path d={ticks.muted} stroke={INK.hit} strokeWidth={1.2} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'read, or repaired exactly'], [INK.check, 'lost, and bridged by averaging its two neighbours'], [INK.hit, 'lost, with a lost neighbour: silenced']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Length of the scratch along the track" value={length} displayValue={`${length} frames, ${mm.toFixed(1)} mm`} min={0} max={70} onValueChange={setLength} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={(length * BITS_PER_FRAME).toLocaleString('en-US')} label="bits of music under the scratch" tone="rose" />
          <DemoStat value={count.bridged} label="samples bridged" tone="amber" />
          <DemoStat value={count.muted} label="samples silenced" tone="rose" />
          <DemoStat value={wrong} label="samples wrong and unnoticed" />
        </div>
        <DemoCallout tone={count.muted ? 'rose' : count.bridged ? 'amber' : 'emerald'}>
          {length === 0
            ? 'No scratch. Move the slider.'
            : count.muted
              ? `A scratch of ${mm.toFixed(1)} mm is too long to hide. ${count.muted} samples have no good neighbour on one side, so the player goes quiet instead of making a loud click.`
              : count.bridged
                ? `Too long to repair, but not to disguise. Neighbouring samples were recorded far apart, so each lost one still has good ones on both sides, and an average of the two is hard to hear. This is concealment, not correction: the numbers are not the original ones.`
                : `${(length * BITS_PER_FRAME).toLocaleString('en-US')} bits of music were wiped out in one stretch, and every one of them has been restored exactly.`}
        </DemoCallout>
        <DemoNote>
          Real audio samples are encoded, spoiled with random bytes and decoded here. Our disc turns at 1.3 metres a second; the standard allows 1.2 to 1.4. Two details that do not change the outcome are left out: the disc inverts its check bytes, and delays alternate bytes by one more frame.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

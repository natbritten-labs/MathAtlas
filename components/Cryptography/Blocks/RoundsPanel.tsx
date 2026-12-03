'use client';

import React, { useMemo, useState } from 'react';
import { avalancheByRounds, constantBitPositions, counterOutputs, onesFraction, xorAll } from '@/lib/crypto/block-ciphers';
import { toHex } from '@/lib/crypto/bytes';
import { freshSeed, randomBytes, seededRng } from '@/lib/crypto/random';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Reduced-round AES-128. The plot: how many output bits one flipped input bit changes, on average,
 * for 1 to 10 rounds. The picture: the counters 0, 1, …, 127 encrypted, one row per counter and one
 * pixel per output bit. With one or two rounds most columns never change; from three rounds the
 * picture looks like noise, though the XOR of 256 outputs still gives three rounds away.
 */

const PICTURE_ROWS = 128;
const DEFAULT_KEY = randomBytes(seededRng(0x0ae5), 16);

export function RoundsPanel() {
  const [rounds, setRounds] = useState(1);
  const [key, setKey] = useState<Uint8Array>(DEFAULT_KEY);
  const byRounds = useMemo(() => avalancheByRounds(seededRng(2001), 100), []);
  const outputs = useMemo(() => counterOutputs(key, rounds, 256), [key, rounds]);
  const picture = useMemo(() => outputs.slice(0, PICTURE_ROWS), [outputs]);
  const constant = useMemo(() => constantBitPositions(picture), [picture]);
  const ones = useMemo(() => onesFraction(picture), [picture]);
  const sum = useMemo(() => xorAll(outputs), [outputs]);
  const balanced = sum.every((b) => b === 0);

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const p = makePlot(width, height, [0.5, 10.5], [0, 80], { left: 40, right: 12, top: 14, bottom: 40 });
      drawAxes(ctx, p, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [0, 16, 32, 48, 64, 80], {
        xLabel: 'rounds',
        yLabel: 'bits changed',
      });
      drawCurve(ctx, p, [[0.5, 64], [10.5, 64]], INK.measured, 1.5, [6, 5]);
      label(ctx, 'random: 64', p.left + p.width - 4, p.y(64) - 9, INK.measured, 'right');
      drawCurve(ctx, p, byRounds.map((v, i) => [i + 1, v] as [number, number]), INK.changed, 2);
      byRounds.forEach((v, i) => disc(ctx, p.x(i + 1), p.y(v), i + 1 === rounds ? 6 : 3, i + 1 === rounds ? INK.accent : INK.changed));
      label(ctx, byRounds[rounds - 1].toFixed(1), p.x(rounds), p.y(byRounds[rounds - 1]) + 16, INK.accent, 'center');
    },
    [byRounds, rounds],
  );

  const pictureRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.max(128, Math.min(width - 32, height - 40));
      const x0 = Math.floor((width - side) / 2);
      const y0 = 24;
      const px = side / 128;
      const py = side / PICTURE_ROWS;
      label(ctx, `counters 0 to ${PICTURE_ROWS - 1} through ${rounds} round${rounds === 1 ? '' : 's'}: one row each`, width / 2, 12, INK.text, 'center');
      ctx.fillStyle = INK.bitOff;
      ctx.fillRect(x0, y0, side, side);
      ctx.fillStyle = INK.cipher;
      picture.forEach((block, row) => {
        for (let i = 0; i < 128; i++) {
          if ((block[i >> 3] >> (7 - (i & 7))) & 1) ctx.fillRect(x0 + i * px, y0 + row * py, Math.ceil(px), Math.ceil(py));
        }
      });
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(x0 + 0.5, y0 + 0.5, side - 1, side - 1);
      label(ctx, 'output bit 0 → 127', width / 2, y0 + side + 10, INK.dim, 'center');
    },
    [picture, rounds],
  );

  return (
    <>
      <canvas ref={plotRef} className="block h-[220px] w-full" aria-label="Average output bits changed by one input bit, against rounds" />
      <canvas ref={pictureRef} className="block h-[340px] w-full border-t" aria-label="Encrypted counters drawn as rows of bits" />
      <DemoControls>
        <LabeledSlider label="Rounds of AES-128" value={rounds} min={1} max={10} displayValue={rounds === 10 ? '10 (full AES)' : rounds} onValueChange={setRounds} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={byRounds[rounds - 1].toFixed(1)} label="output bits changed by one flipped input bit (mean of 100; random: 64)" />
          <DemoStat value={`${constant} / 128`} label="output bit positions that never change in the picture" alarming={constant > 0} />
          <DemoStat value={ones === null ? '—' : `${(100 * ones).toFixed(1)}%`} label="share of 1 bits in the picture (random: about 50%)" />
          <DemoStat value={balanced ? 'zero' : 'not zero'} label="XOR of all 256 outputs (counters 0 to 255)" alarming={balanced} />
        </div>
        <DemoCallout tone={balanced ? 'rose' : undefined}>
          {rounds <= 2
            ? `With ${rounds} round${rounds === 1 ? '' : 's'}, the counters change only one byte of input, and that change has reached only ${rounds === 1 ? 'one byte' : 'four bytes'} of the output: the unchanging columns are plain to see.`
            : rounds === 3
              ? 'Three rounds look like noise, but they are not: XOR the outputs for all 256 values of the last byte and every bit cancels to zero, for any key. Random blocks would do that with probability 2^{−128}. This “integral” pattern is the start of the best attacks on reduced AES.'
              : `With ${rounds} rounds the outputs pass these simple tests. Passing tests is not a proof of security, which is why AES keeps a margin of rounds beyond the best known attacks.`}
          <span className="mt-1 block font-mono text-xs break-all">XOR of the 256 outputs: {toHex(sum, 4)}</span>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setKey(randomBytes(seededRng(freshSeed()), 16))}>New random key</ActionButton>
        </div>
        <DemoNote>
          Rose pixels are 1 bits of ciphertext. Reduced rounds use the first r round keys of the real key schedule, and the last round
          leaves out MixColumns, as round 10 of real AES does.
        </DemoNote>
      </DemoControls>
    </>
  );
}

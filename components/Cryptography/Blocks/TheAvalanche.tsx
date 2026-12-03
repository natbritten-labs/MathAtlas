'use client';

import React, { useMemo, useRef, useState } from 'react';
import { avalanche, binomialHalf, mean } from '@/lib/crypto/block-ciphers';
import { flipBit, xorBytes } from '@/lib/crypto/bytes';
import { freshSeed, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { FIPS_KEY, FIPS_PLAIN, STEP_NAMES, drawBitGrid, hitBitGrid } from './shared';

/**
 * The avalanche: the same block encrypted twice, once with one bit flipped, and the bits that differ
 * after every step drawn in yellow. With MixColumns the difference fills the block in two rounds and
 * settles near 64 of 128 bits; without it, it never leaves one byte. A batch of 200 random flips
 * builds the histogram of final differences against the binomial curve a random output would give.
 */

const STEP_SECONDS = 0.35;
const TRIALS = 200;

type Target = 'block' | 'key';

function inputLayout(width: number) {
  const cell = Math.max(36, Math.min(56, Math.floor((width - 32) / 4)));
  return { cell, x: (width - 4 * cell) / 2, y: 30 };
}

export function TheAvalanche() {
  const [block, setBlock] = useState<Uint8Array>(FIPS_PLAIN);
  const [key, setKey] = useState<Uint8Array>(FIPS_KEY);
  const [target, setTarget] = useState<Target>('block');
  const [bit, setBit] = useState(0);
  const [skipMix, setSkipMix] = useState(false);
  const [running, setRunning] = useState(false);
  const [trials, setTrials] = useState<number[] | null>(null);

  const result = useMemo(
    () => avalanche(block, key, bit, { flipKey: target === 'key', skipMixColumns: skipMix })!,
    [block, key, bit, target, skipMix],
  );
  const last = result.diffs.length - 1;
  const [index, setIndex] = useState(1000);
  const at = Math.min(index, last);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < STEP_SECONDS) return;
    clock.current = 0;
    if (at >= last) setRunning(false);
    else setIndex(at + 1);
  }, running);

  const toggle = () => {
    if (!running && at >= last) setIndex(0);
    clock.current = 0;
    setRunning((r) => !r);
  };

  const flipAt = (b: number) => {
    setBit(b);
    setIndex(0);
    clock.current = 0;
    setRunning(true);
  };

  const shownInput = target === 'block' ? block : key;
  const inputRef = useCanvas(
    (ctx, width) => {
      const { cell, x, y } = inputLayout(width);
      const flipped = flipBit(shownInput, bit);
      drawBitGrid(ctx, x, y, cell, flipped, {
        changed: xorBytes(flipped, shownInput),
        mark: bit,
        title: target === 'block' ? 'plaintext bits: tap one to flip it' : 'key bits: tap one to flip it',
        titleColour: target === 'block' ? INK.plain : INK.key,
      });
    },
    [shownInput, bit, target],
  );

  const onInputTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, x, y } = inputLayout(e.currentTarget.clientWidth);
    const b = hitBitGrid(px, py, x, y, cell);
    if (b !== null) flipAt(b);
  };

  const a = result.original[at];
  const b = result.flipped[at];
  const statesRef = useCanvas(
    (ctx, width, height) => {
      const stacked = height > 350;
      const cell = stacked
        ? Math.max(30, Math.min(52, Math.floor((height - 90) / 8)))
        : Math.max(30, Math.min(52, Math.floor((width - 72) / 8)));
      const size = 4 * cell;
      const diff = xorBytes(a.state, b.state);
      const titleA = 'original';
      const titleB = target === 'block' ? 'plaintext bit flipped' : 'key bit flipped';
      if (stacked) {
        const x = (width - size) / 2;
        drawBitGrid(ctx, x, 30, cell, a.state, { changed: diff, title: titleA });
        drawBitGrid(ctx, x, 30 + size + 34, cell, b.state, { changed: diff, title: titleB });
      } else {
        const gap = Math.max(24, width - 32 - 2 * size) / 2;
        const x0 = Math.max(16, (width - 2 * size - gap) / 2);
        drawBitGrid(ctx, x0, 30, cell, a.state, { changed: diff, title: titleA });
        drawBitGrid(ctx, x0 + size + gap, 30, cell, b.state, { changed: diff, title: titleB });
      }
      const where = at === 0 ? 'input' : `round ${a.round} · ${STEP_NAMES[a.step]}`;
      label(ctx, `${where}: ${result.diffs[at]} of 128 bits differ`, width / 2, height - 14, INK.changed, 'center');
    },
    [a, b, at, result, target],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const p = makePlot(width, height, [0, last], [0, 128], { left: 40, right: 12, top: 14, bottom: 40 });
      const roundEnds = result.original.flatMap((e, i) => (e.step === 'AddRoundKey' && e.round > 0 && (e.round % 2 === 0 || width > 500) ? [i] : []));
      drawAxes(ctx, p, roundEnds, [0, 32, 64, 96, 128], {
        xLabel: 'after each step (ticks: end of each round)',
        fmtX: (v) => `R${result.original[v].round}`,
      });
      drawCurve(ctx, p, [[0, 64], [last, 64]], INK.measured, 1.5, [6, 5]);
      label(ctx, 'random: 64', p.left + p.width - 4, p.y(64) - 9, INK.measured, 'right');
      drawCurve(ctx, p, result.diffs.map((d, i) => [i, d] as [number, number]), 'rgba(250, 204, 21, 0.25)', 1.5);
      drawCurve(ctx, p, result.diffs.slice(0, at + 1).map((d, i) => [i, d] as [number, number]), INK.changed, 2.5);
      ctx.fillStyle = INK.changed;
      ctx.beginPath();
      ctx.arc(p.x(at), p.y(result.diffs[at]), 4.5, 0, 2 * Math.PI);
      ctx.fill();
    },
    [result, at, last],
  );

  const histRef = useCanvas(
    (ctx, width, height) => {
      const p = makePlot(width, height, [0, 128], [0, 1], { left: 40, right: 12, top: 14, bottom: 40 });
      if (!trials) {
        drawAxes(ctx, p, [0, 32, 64, 96, 128], [], { xLabel: 'bits differing in the ciphertext' });
        label(ctx, `Press “Flip a random bit ${TRIALS} times” to fill this in`, p.left + p.width / 2, p.top + p.height / 2, INK.dim, 'center');
        return;
      }
      const counts = new Array<number>(129).fill(0);
      for (const d of trials) counts[d]++;
      const expected = counts.map((_, k) => binomialHalf(128, k) * trials.length);
      const top = Math.max(4, ...counts, ...expected) * 1.1;
      const q = makePlot(width, height, [0, 128], [0, top], { left: 40, right: 12, top: 14, bottom: 40 });
      const step = top > 40 ? 20 : top > 16 ? 5 : 2;
      const yTicks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
      drawAxes(ctx, q, [0, 32, 64, 96, 128], yTicks, { xLabel: 'bits differing in the ciphertext' });
      const w = Math.max(1, q.width / 129 - 0.5);
      ctx.fillStyle = INK.changed;
      counts.forEach((c, k) => {
        if (c > 0) ctx.fillRect(q.x(k) - w / 2, q.y(c), w, q.y(0) - q.y(c));
      });
      drawCurve(ctx, q, expected.map((e, k) => [k, e] as [number, number]), INK.measured, 1.5, [5, 4]);
    },
    [trials],
  );

  const runTrials = () => {
    const rng = seededRng(freshSeed());
    const out: number[] = [];
    for (let t = 0; t < TRIALS; t++) {
      const r = avalanche(randomBytes(rng, 16), randomBytes(rng, 16), randomInt(rng, 128), {
        flipKey: target === 'key',
        skipMixColumns: skipMix,
      });
      if (r) out.push(r.diffs[r.diffs.length - 1]);
    }
    setTrials(out);
  };

  const newBlockAndKey = () => {
    const rng = seededRng(freshSeed());
    setBlock(randomBytes(rng, 16));
    setKey(randomBytes(rng, 16));
    setIndex(1000);
    setRunning(false);
  };

  const trialMean = trials ? mean(trials) : null;
  const final = result.diffs[last];

  return (
    <DemoFrame>
      <canvas ref={inputRef} onPointerDown={onInputTap} className="block h-[260px] w-full cursor-pointer" aria-label="The 128 input bits; tap one to flip it" />
      <canvas ref={statesRef} className="block h-[470px] w-full sm:h-[270px]" aria-label="The two states at the current step, differing bits in yellow" />
      <canvas ref={plotRef} className="block h-[220px] w-full" aria-label="Differing bits after every step" />
      <DemoControls>
        <SimButtons running={running} onToggle={toggle} onStep={() => setIndex(Math.min(last, at + 1))} onReset={() => setIndex(0)} />
        <LabeledSlider
          label="Step"
          value={at}
          min={0}
          max={last}
          displayValue={at === 0 ? 'input' : `round ${a.round} · ${STEP_NAMES[a.step]}`}
          onValueChange={(v) => {
            setRunning(false);
            setIndex(v);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<Target>
            aria-label="Flip a bit of"
            options={[
              { value: 'block', label: 'Flip a plaintext bit' },
              { value: 'key', label: 'Flip a key bit' },
            ]}
            value={target}
            onValueChange={(v) => {
              setTarget(v);
              setTrials(null);
              setIndex(1000);
            }}
          />
          <ToggleButton
            pressed={skipMix}
            onPressedChange={(v) => {
              setSkipMix(v);
              setTrials(null);
              setIndex(1000);
            }}
            tone="rose"
          >
            Skip MixColumns
          </ToggleButton>
          <ActionButton onClick={newBlockAndKey}>New random block and key</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${result.diffs[at]} / 128`} label="bits differing now" />
          <DemoStat value={`${final} / 128`} label="bits differing in the ciphertext" alarming={final < 40} />
          <DemoStat value={`bit ${bit}`} label={`flipped (byte ${Math.floor(bit / 8)}, ${target === 'block' ? 'plaintext' : 'key'})`} />
          <DemoStat value={result.perRound[2] !== undefined ? `${result.perRound[2]}` : '—'} label="bits differing after round 2" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-center font-mono text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="px-1 text-left font-sans font-normal">after round</th>
                {result.perRound.slice(1).map((_, r) => (
                  <th key={r} className="px-1 font-normal">
                    {r + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-1 text-left font-sans text-muted-foreground">bits differing</td>
                {result.perRound.slice(1).map((d, r) => (
                  <td key={r} className="px-1" style={{ color: d >= 40 ? INK.changed : undefined }}>
                    {d}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        {skipMix && (
          <DemoCallout tone="rose">
            Without MixColumns, nothing ever mixes bytes together: SubBytes changes a byte only into another byte, ShiftRows only moves it,
            and AddRoundKey XORs the same key into both copies. The difference stays in one byte for all ten rounds, so an attacker could
            attack each byte, and its byte of key, on its own.
          </DemoCallout>
        )}
      </DemoControls>
      <canvas ref={histRef} className="block h-[220px] w-full border-t" aria-label="Histogram of differing bits over many random flips" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={runTrials} primary>
            Flip a random bit {TRIALS} times
          </ActionButton>
          <Legend>
            <Key colour={INK.changed}>runs</Key>
            <Key colour={INK.measured} dashed>
              what random output gives (binomial, 128 coin flips)
            </Key>
          </Legend>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={trialMean === null ? '—' : trialMean.toFixed(1)} label="mean bits differing over the runs (random: 64)" />
          <DemoStat value={trials ? trials.length : '—'} label="runs (each a fresh random block, key and bit)" />
          <DemoStat value={trials ? Math.min(...trials) : '—'} label="fewest bits differing" />
          <DemoStat value={trials ? Math.max(...trials) : '—'} label="most bits differing" />
        </div>
        <DemoNote>
          Yellow marks bits that differ between the two copies; light squares are 1s and dark squares 0s. Each cell is one byte, top
          bit first, in the AES layout (byte i in row i mod 4, column ⌊i/4⌋); bit 0 is the top bit of byte 0. The runs use the options
          above.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

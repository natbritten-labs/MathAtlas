'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, superscript } from '@/components/CollatzConjecture/shared/chart';
import { fftStages, reverseBits } from '@/lib/algorithms/core/multiply';
import { seededRng } from '@/lib/algorithms/core/random';
import { fft } from '@/lib/fourier/fft';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

type Input = 'impulse' | 'constant' | 'cosine' | 'random';
const INPUTS: { value: Input; label: string }[] = [
  { value: 'impulse', label: 'Single spike' },
  { value: 'constant', label: 'Constant' },
  { value: 'cosine', label: 'Cosine wave' },
  { value: 'random', label: 'Random' },
];

function makeInput(kind: Input, n: number, seed: number): number[] {
  const rng = seededRng(seed);
  return Array.from({ length: n }, (_, i) => {
    if (kind === 'impulse') return i === 0 ? 1 : 0;
    if (kind === 'constant') return 1;
    if (kind === 'cosine') return Math.round(Math.cos((2 * Math.PI * 2 * i) / n) * 100) / 100;
    return Math.round((rng() * 2 - 1) * 10) / 10;
  });
}

const fmt = (re: number, im: number) => {
  const m = Math.hypot(re, im);
  return m < 0.005 ? '0' : m >= 9.95 ? m.toFixed(0) : m.toFixed(1);
};

/**
 * The FFT's butterfly network for 8 or 16 inputs. The inputs enter in bit-reversed order; each
 * stage combines pairs of sub-transforms with one complex multiplication per butterfly, doubling
 * their size, until one transform of the full length remains after log₂ n stages.
 */
export function ButterflyDemo() {
  const [n, setN] = useState<8 | 16>(8);
  const [kind, setKind] = useState<Input>('cosine');
  const [seed, setSeed] = useState(1);
  const input = useMemo(() => makeInput(kind, n, seed), [kind, n, seed]);
  const stages = useMemo(() => fftStages(input), [input]);
  const reference = useMemo(() => fft(input), [input]);
  const levels = stages.length - 1;
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, levels, stages, 1);
  const s = stepper.step;
  const bits = Math.round(Math.log2(n));
  const done = s === levels;
  const agrees = stages[levels].re.every((v, k) => Math.abs(v - reference.re[k]) < 1e-9 && Math.abs(stages[levels].im[k] - reference.im[k]) < 1e-9);
  const butterflies = (n / 2) * s;

  let callout: string;
  if (s === 0)
    callout = `The ${n} inputs are first put in bit-reversed order (input ${reverseBits(1, bits)} sits in row 1, since ${(1).toString(2).padStart(bits, '0')} reversed is ${reverseBits(1, bits).toString(2).padStart(bits, '0')}), so that each stage combines neighbours. Each row is a transform of length 1: the value itself. Press Step.`;
  else if (!done)
    callout = `Stage ${s}: ${n / 2} butterflies, each taking two values a and b and producing a + ωᵏb and a − ωᵏb. That merges pairs of transforms of length ${2 ** (s - 1)} into transforms of length ${2 ** s}.`;
  else
    callout = `${levels} stages of ${n / 2} butterflies, ${butterflies} in all, instead of the ${n * n} multiplications of the direct sum. The numbers are the sizes |X[k]| of the output. ${kind === 'cosine' ? `A cosine with 2 cycles shows up in just two outputs, k = 2 and k = ${n - 2}.` : kind === 'impulse' ? 'A single spike contains every frequency equally.' : kind === 'constant' ? 'A constant has only frequency 0.' : ''} ${agrees ? 'It matches the library FFT exactly.' : ''}`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={n === 8 ? 300 : 460} label={`Butterfly network for ${n} inputs, stage ${s} of ${levels}`}>
          {(w, h) => {
            const top = 18;
            const rowH = (h - top - 12) / n;
            const left = 40;
            const right = 34;
            const colW = (w - left - right) / Math.max(1, levels);
            const X = (stage: number) => left + stage * colW;
            const Y = (row: number) => top + rowH * (row + 0.5);
            return (
              <g>
                {Array.from({ length: n }, (_, r) => (
                  <g key={`row${r}`}>
                    <line x1={X(0)} x2={X(levels)} y1={Y(r)} y2={Y(r)} stroke={INK.grid} />
                    <text x={4} y={Y(r) + 4} fontSize={10} fill={INK.dim}>
                      x[{reverseBits(r, bits)}]
                    </text>
                    <text x={w - 2} y={Y(r) + 4} textAnchor="end" fontSize={10} fill={done ? INK.done : INK.faint}>
                      X[{r}]
                    </text>
                  </g>
                ))}
                {stages.slice(1).map((st, i) =>
                  st.pairs.map(([t, b, k]) => {
                    const active = i + 1 === s;
                    const past = i + 1 < s;
                    const colour = active ? INK.current : past ? INK.item : INK.faint;
                    return (
                      <g key={`${i}-${t}-${b}`} strokeOpacity={past || active ? 0.9 : 0.25}>
                        <line x1={X(i)} y1={Y(t)} x2={X(i + 1)} y2={Y(b)} stroke={colour} strokeWidth={active ? 1.6 : 1} />
                        <line x1={X(i)} y1={Y(b)} x2={X(i + 1)} y2={Y(t)} stroke={colour} strokeWidth={active ? 1.6 : 1} />
                        {active && n === 8 && k > 0 && (
                          <text x={X(i) + 4} y={Y(b) + 13} fontSize={10} fill={INK.moving}>
                            ω{k === 1 ? '' : superscript(k)}
                          </text>
                        )}
                      </g>
                    );
                  }),
                )}
                {stages.map((st, i) =>
                  i <= s
                    ? st.re.map((re, r) => (
                        <g key={`v${i}-${r}`}>
                          <circle cx={X(i)} cy={Y(r)} r={i === s ? 9 : 3} fill={i === s ? INK.panelLight : INK.itemDim} stroke={i === s ? (done ? INK.done : INK.current) : 'none'} />
                          {i === s && (
                            <text x={X(i)} y={Y(r) + 3.5} textAnchor="middle" fontSize={n === 8 ? FONT.tick - 1 : 9} fill={INK.text}>
                              {fmt(re, st.im[r])}
                            </text>
                          )}
                        </g>
                      ))
                    : null,
                )}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Input" options={INPUTS} value={kind} onValueChange={setKind} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Length"
            options={[
              { value: 8, label: '8 inputs' },
              { value: 16, label: '16 inputs' },
            ]}
            value={n}
            onValueChange={(v) => setN(v as 8 | 16)}
          />
          {kind === 'random' && <ActionButton onClick={() => setSeed((x) => x + 1)}>New random input</ActionButton>}
        </div>
        <StepControls stepper={stepper} label="stages" showSpeed={false} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${s} / ${levels}`} label="stages" />
          <DemoStat value={butterflies} label="butterflies so far" />
          <DemoStat value={n * n} label="direct sum’s multiplications" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each X shape is a butterfly. Numbers in the circles are sizes of the complex values held on each row after the current stage. Labels on the left are input positions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

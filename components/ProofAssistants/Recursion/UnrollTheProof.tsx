'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, checkFile, readTerm } from '@/lib/proof-assistants/session';
import { size } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Key, PixelSvg, Stat, Stats } from '../shared/Kit';
import { INK } from '../shared/palette';

const SOURCE = `axiom P : Nat → Prop
axiom base : P 0
axiom step : ∀ k : Nat, P k → P (Nat.succ k)
theorem all (n : Nat) : P n := match n with
  | zero => base
  | succ k ih => step k ih`;
const MAX = 12;

export function UnrollTheProof() {
  const [n, setN] = useState(5);
  const [hasBase, setBase] = useState(true);
  const [broken, setBroken] = useState(-1);
  const kernel = useMemo(() => checkFile(SOURCE, arithmeticKernel()).kernel, []);
  const proof = useMemo(() => run(readTerm(`all ${n}`, kernel).term, kernel, 2000).result, [kernel, n]);
  const stops = !hasBase ? 0 : broken >= 0 ? broken + 1 : Infinity; // the first number without a proof
  const whole = hasBase && broken < 0;
  const reached = n < stops;
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={150} label={`Dominoes for the numbers 0 to ${MAX}. ${whole ? 'All fall.' : stops === 0 ? 'None falls.' : `Those below ${stops} fall.`}`}>
          {(w) => {
            const gap = (w - 80) / MAX; // room for the last one to fall
            const X = (i: number) => 18 + i * gap;
            return (
              <>
                <line x1={6} x2={w - 6} y1={118} y2={118} stroke={INK.slate} />
                {Array.from({ length: MAX + 1 }, (_, i) => {
                  const down = i < stops;
                  const last = down && (i + 1 >= stops || i === MAX);
                  const tone = i === n ? INK.picked : down ? INK.good : INK.slate;
                  return (
                    <g key={i}>
                      <rect x={X(i)} y={48} width={Math.max(5, gap * 0.22)} height={70} rx={2} fill={tone} transform={down ? `rotate(${last && !whole ? 72 : 48} ${X(i) + 4} 118)` : undefined} opacity={0.9} />
                      <text x={X(i) + 3} y={136} fontSize={11} textAnchor="middle" fill={i === n ? INK.picked : INK.dim}>{i}</text>
                    </g>
                  );
                })}
                {broken >= 0 && <text x={X(broken) + gap * 0.6} y={24} fontSize={12} textAnchor={broken > 9 ? 'end' : 'middle'} fill={INK.bad}>no step from {broken} to {broken + 1}</text>}
                {!hasBase && <text x={10} y={24} fontSize={12} fill={INK.bad}>nothing pushes the first one</text>}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'proved'], [INK.slate, 'not reached'], [INK.picked, `the number ${n}`]]} />
        <Box tone={INK.type} title="The proof for all numbers"><Code text={SOURCE.slice(SOURCE.indexOf('theorem'))} small /></Box>
        <Box tone={reached ? INK.good : INK.bad} title={reached ? `Unrolled for n = ${n}` : `No proof for n = ${n}`}><Code text={reached ? print(proof) : 'The chain is broken before it gets here.'} /></Box>
        {reached && <Stats><Stat value={size(proof)} label="symbols in the unrolled proof" tone={INK.good} /><Stat value={n} label={n === 1 ? 'step used' : 'steps used'} /></Stats>}
      </Board>
      <DemoControls>
        <LabeledSlider label="Unroll for n" value={n} min={0} max={MAX} onValueChange={setN} />
        <ToggleButton pressed={hasBase} onPressedChange={setBase}>Prove the first case</ToggleButton>
        <OptionGroup aria-label="Leave out a step" options={[{ value: -1, label: 'All steps proved' }, { value: 3, label: 'No step from 3' }, { value: 8, label: 'No step from 8' }]} value={broken} onValueChange={setBroken} />
        <DemoCallout tone={reached ? (whole ? 'emerald' : undefined) : 'rose'}>
          {whole ? `The short proof is a recipe. For ${n} it makes “base” and then ${n === 0 ? 'no steps' : n === 1 ? 'one step' : `${n} steps`}. It works for every n, and it was written once.`
            : reached ? `You still get a proof for ${n}, but there is no theorem about all numbers: the recipe fails from ${stops} on.`
              : !hasBase ? 'Every step is in place, and still nothing is proved. Steps only pass a proof along. Somebody has to supply the first one.' : `One missing step cuts off every number from ${stops} on.`}
        </DemoCallout>
        <DemoNote>P stands for any property of numbers. “base” is a proof of P 0, and “step k” turns a proof of P k into a proof for the next number.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

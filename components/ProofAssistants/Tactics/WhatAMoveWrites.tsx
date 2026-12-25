'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { LOGIC_GOALS, NUMBER_GOALS } from '@/lib/proof-assistants/exercises';
import { Position } from '@/lib/proof-assistants/game';
import { Kernel } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { size } from '@/lib/proof-assistants/term';
import { Axes, Board, Box, Code, PixelSvg, Stat, Stats, linear, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const PROOFS = [...NUMBER_GOALS.filter((g) => ['comm', 'nofix', 'zero'].includes(g.id)), ...LOGIC_GOALS.filter((g) => ['swap', 'nn'].includes(g.id))];

export function WhatAMoveWrites() {
  const [id, setId] = useState('comm');
  const [at, setAt] = useState(4);
  const proof = PROOFS.find((p) => p.id === id)!;
  const { path, steps } = useMemo(() => {
    const out = [Position.start(proof.goal, arithmeticKernel())];
    proof.solution.forEach((m) => out.push(out.at(-1)!.playAll([m])));
    let count = 0;
    const k: Kernel = arithmeticKernel().fork({}, () => count++);
    k.add(out.at(-1)!.submit().decl);
    return { path: out, steps: count };
  }, [proof]);
  const n = Math.min(at, path.length - 1);
  const sizes = path.map((p) => size(p.term()));
  const typed = proof.solution.slice(0, n).join('').length;
  const grew = n ? sizes[n] - sizes[n - 1] : 0;
  const text = print(path[n].term());
  const top = Math.max(...sizes);
  return (
    <DemoFrame>
      <Board>
        <Code text={`theorem example : ${proof.goal} := by`} small />
        <PixelSvg height={210} label={`Size of the proof after each move: ${sizes.join(', ')}`}>
          {(w, h) => {
            const box = { left: 40, right: w - 12, top: 28, bottom: h - 34 };
            const x = linear(0, path.length - 1, box.left + 14, box.right - 14);
            const y = linear(0, top, box.bottom, box.top);
            const bar = Math.min(30, (box.right - box.left) / path.length - 6);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={path.map((_, i) => i)} yTicks={[0, Math.round(top / 2), top]} xLabel="moves played" yLabel="symbols in the proof" />
                {sizes.map((s, i) => <rect key={i} x={x(i) - bar / 2} y={y(s)} width={bar} height={box.bottom - y(s)} rx={2} fill={i === n ? INK.picked : i < n ? INK.type : INK.faint} />)}
              </>
            );
          }}
        </PixelSvg>
        <div className="grid gap-3 sm:grid-cols-2">
          <Box title="The moves"><ol className="font-mono text-xs">{proof.solution.map((m, i) => <li key={i} style={{ color: i === n - 1 ? INK.picked : i < n ? INK.text : INK.dim }}>{i + 1}. {m}</li>)}</ol></Box>
          <Box title="The proof so far"><div className="max-h-52 overflow-y-auto" tabIndex={0} role="region" aria-label="Proof so far"><Code text={text.length > 1200 ? `${text.slice(0, 1200)}…` : text} small /></div></Box>
        </div>
        <Stats>
          <Stat value={typed} label="letters typed" />
          <Stat value={sizes[n]} label="symbols in the proof" tone={INK.type} />
          <Stat value={steps.toLocaleString('en-US')} label="kernel steps for the finished proof" />
        </Stats>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Proof" options={PROOFS.map((p) => ({ value: p.id, label: p.title }))} value={id} onValueChange={(v) => { setId(v); setAt(4); }} />
        <LabeledSlider label="Moves played" value={n} min={0} max={path.length - 1} onValueChange={setAt} />
        <DemoCallout tone={path[n].done ? 'emerald' : undefined}>
          {n === 0 ? 'Before the first move the proof is one empty box.' : `${proof.solution[n - 1]} ${grew > 0 ? `added ${plural(grew, 'symbol')}` : grew < 0 ? 'made the proof shorter' : 'added nothing: the kernel can do that computation by itself'}. ${path[n].done ? 'Nothing is missing now.' : `${plural(path[n].left, 'gap')} left.`}`}
        </DemoCallout>
        <DemoNote>Moves are called tactics in Lean and Rocq. Powerful ones search, call other programs or do algebra, and may write thousands of symbols. None of them has to be trusted, because the result is checked.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

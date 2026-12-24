'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const FIRST = { fare: 3, fine: 30, cost: 2, worth: 10 };

function Crossing({ flat, slope, colour, at, was, xName, yName, flatName, slopeName }: { flat: (t: number) => number; slope: (t: number) => number; colour: string; at: number; was: number; xName: string; yName: string; flatName: string; slopeName: string }) {
  const ends = [flat(0), flat(1), slope(0), slope(1)];
  const lo = Math.min(...ends);
  const hi = Math.max(...ends);
  return (
    <div>
      <PixelSvg height={210} label={`${flatName} and ${slopeName} pay the same at ${percent(at)}.`}>
        {(w, h) => {
          const box = { left: 40, right: w - 14, top: 26, bottom: h - 34 };
          const x = linear(0, 1, box.left, box.right);
          const y = linear(lo - 0.05 * (hi - lo), hi + 0.05 * (hi - lo), box.bottom, box.top);
          return (
            <>
              <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[lo, hi]} xLabel={xName} yLabel={yName} formatX={(v) => `${v * 100}%`} formatY={(v) => plain(v, 1)} />
              <line x1={x(was)} x2={x(was)} y1={box.top} y2={box.bottom} stroke={INK.dim} strokeDasharray="3 4" />
              <line x1={x(0)} y1={y(flat(0))} x2={x(1)} y2={y(flat(1))} stroke={INK.dim} strokeWidth={2.5} />
              <line x1={x(0)} y1={y(slope(0))} x2={x(1)} y2={y(slope(1))} stroke={colour} strokeWidth={2.5} />
              <circle cx={x(at)} cy={y(slope(at))} r={6} fill={INK.solved} />
            </>
          );
        }}
      </PixelSvg>
      <Key items={[[INK.dim, flatName], [colour, slopeName], [INK.solved, `yellow dot: ${percent(at)}`]]} />
    </div>
  );
}

/** Passengers and inspectors: each side's mix is set by the other side's payoffs. */
export function MakeThemIndifferent() {
  const [fine, setFine] = useState(60);
  const [cost, setCost] = useState(FIRST.cost);
  const [worth, setWorth] = useState(FIRST.worth);
  const [keeps, setKeeps] = useState(false);
  const gain = keeps ? fine : worth;
  const checks = FIRST.fare / fine;
  const dodges = cost / gain;
  const before = { checks: FIRST.fare / FIRST.fine, dodges: FIRST.cost / FIRST.worth };
  const fineUp = fine > FIRST.fine;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>A passenger decides. The checking rate that makes paying and dodging equal:</Caption>
            <Crossing flat={() => -FIRST.fare} slope={(q) => -fine * q} colour={INK.you} at={checks} was={before.checks} xName="how often tickets are checked" yName="passenger’s average payoff" flatName="buy a ticket" slopeName="dodge" />
          </div>
          <div>
            <Caption>An inspector decides. The dodging rate that makes checking and resting equal:</Caption>
            <Crossing flat={() => 0} slope={(d) => gain * d - cost} colour={INK.other} at={dodges} was={before.dodges} xName="how many passengers dodge" yName="inspector’s average payoff" flatName="rest" slopeName="check" />
          </div>
        </Panels>
        <Caption>Dashed: where each dot stood with a fine of {FIRST.fine}, a check costing {FIRST.cost} and a catch worth {FIRST.worth}. The fare is {FIRST.fare}.</Caption>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Fine for dodging" value={fine} min={5} max={100} onValueChange={setFine} />
          <LabeledSlider label="Effort of one check" value={cost} min={1} max={4} onValueChange={setCost} />
          <LabeledSlider label="What a catch is worth to the inspector" value={worth} min={5} max={40} disabled={keeps} onValueChange={setWorth} />
        </div>
        <ToggleButton pressed={keeps} onPressedChange={setKeeps}>Pay the inspector the fine</ToggleButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(checks)} label="chance of a check at equilibrium" tone="orange" />
          <DemoStat value={percent(dodges)} label="passengers dodging at equilibrium" tone="blue" />
        </div>
        <DemoCallout tone={keeps ? 'emerald' : 'amber'}>
          {keeps
            ? `Now the fine is part of the inspector’s payoff. A catch is worth ${fine}, so checking pays even when dodgers are rare, and dodging settles at ${percent(dodges)}.`
            : fine === FIRST.fine
              ? 'Move the fine and see which of the two percentages changes.'
              : `${fineUp ? 'Raising' : 'Cutting'} the fine from ${FIRST.fine} to ${fine} moved checks from ${percent(before.checks)} to ${percent(checks)}. It did nothing to dodging, which is fixed by the inspector’s payoffs: ${cost} ÷ ${worth} = ${percent(dodges)}.`}
        </DemoCallout>
        <DemoNote>This is what the equilibrium says when passengers and inspectors care only about these numbers. George Tsebelis made the argument about penalties and crime in 1989, and it remains disputed: real people also respond to habit, conscience and their own stakes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

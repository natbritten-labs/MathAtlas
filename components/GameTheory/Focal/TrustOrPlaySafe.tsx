'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, pathThrough, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const STAG = 10;
const PEOPLE = 300;
const ROUNDS = 25;

/** The stag hunt for two or more: hunting pays only if everybody in the group does it. */
export function TrustOrPlaySafe() {
  const [hare, setHare] = useState(6);
  const [size, setSize] = useState(2);
  const [begin, setBegin] = useState(70);
  const edge = (hare / STAG) ** (1 / (size - 1));
  const pays = (s: number) => STAG * s ** (size - 1);
  const share = useMemo(() => {
    const rng = makeRng(91);
    let hunts = Array.from({ length: PEOPLE }, (_, i) => i < Math.round((PEOPLE * begin) / 100));
    const seen = [hunts.filter(Boolean).length / PEOPLE];
    for (let t = 0; t < ROUNDS; t++) {
      const now = seen[t];
      const better = STAG * now ** (size - 1) > hare;
      // One in four thinks again each round; one in fifty of those choices is a slip.
      hunts = hunts.map((h) => (rng() < 0.25 ? (rng() < 0.02 ? rng() < 0.5 : better) : h));
      seen.push(hunts.filter(Boolean).length / PEOPLE);
    }
    return seen;
  }, [begin, size, hare]);
  const end = share[ROUNDS];
  const ups = end > 0.5;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <PixelSvg height={230} label={`Hunting stag pays more than hare once more than ${percent(edge)} of people do it.`}>
              {(w, h) => {
                const box = { left: 32, right: w - 14, top: 26, bottom: h - 34 };
                const x = linear(0, 1, box.left, box.right);
                const y = linear(0, STAG, box.bottom, box.top);
                const steps = Array.from({ length: 61 }, (_, i) => i / 60);
                const b = begin / 100;
                return (
                  <>
                    <rect x={x(0)} y={box.top} width={x(edge) - x(0)} height={box.bottom - box.top} fill={INK.you} opacity={0.1} />
                    <rect x={x(edge)} y={box.top} width={x(1) - x(edge)} height={box.bottom - box.top} fill={INK.other} opacity={0.12} />
                    <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[0, 5, 10]} xLabel="people who hunt stag" yLabel="average payoff" formatX={(v) => `${v * 100}%`} />
                    <line x1={x(0)} x2={x(1)} y1={y(hare)} y2={y(hare)} stroke={INK.you} strokeWidth={2.5} />
                    <path d={pathThrough(steps.map((s) => [x(s), y(pays(s))]))} fill="none" stroke={INK.other} strokeWidth={2.5} />
                    <circle cx={x(edge)} cy={y(hare)} r={6} fill={INK.solved} />
                    <line x1={x(b)} x2={x(b)} y1={box.top} y2={box.bottom} stroke={INK.text} strokeDasharray="3 3" />
                  </>
                );
              }}
            </PixelSvg>
            <Key items={[[INK.other, 'stag'], [INK.you, 'hare'], [INK.solved, 'the tipping point'], [INK.text, 'where this town starts']]} />
          </div>
          <div>
            <PixelSvg height={230} label={`After ${ROUNDS} rounds ${percent(end)} hunt stag.`}>
              {(w, h) => {
                const box = { left: 40, right: w - 14, top: 26, bottom: h - 34 };
                const x = linear(0, ROUNDS, box.left, box.right);
                const y = linear(0, 1, box.bottom, box.top);
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[0, 10, 20]} yTicks={[0, 0.5, 1]} xLabel="rounds" yLabel="people who hunt stag" formatY={(v) => `${v * 100}%`} />
                    <line x1={box.left} x2={box.right} y1={y(edge)} y2={y(edge)} stroke={INK.solved} strokeDasharray="5 4" />
                    <path d={pathThrough(share.map((v, i) => [x(i), y(v)]))} fill="none" stroke={ups ? INK.other : INK.you} strokeWidth={3} />
                  </>
                );
              }}
            </PixelSvg>
            <Caption>One simulated town of {PEOPLE}. Each round about a quarter think again and answer what they last saw.</Caption>
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Safe payoff for hare" value={hare} min={1} max={9} onValueChange={setHare} />
          <LabeledSlider label="Hunters needed, all of them" value={size} min={2} max={15} onValueChange={setSize} />
          <LabeledSlider label="Hunting stag at the start" value={begin} displayValue={`${begin}%`} min={0} max={100} onValueChange={setBegin} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(edge)} label="must hunt stag before it pays to join" tone="amber" />
          <DemoStat value={percent(end)} label={`hunt stag after ${ROUNDS} rounds`} />
        </div>
        <DemoCallout tone={ups ? 'orange' : 'blue'}>
          A stag shared by everyone is worth {STAG} to each, and a hare only {hare}, so all-stag is best for all. {Math.abs(begin / 100 - edge) < 0.03 ? 'This town starts right at the tipping point, where chance decides.' : ups ? 'This town started above the tipping point, and hunting stag took over.' : 'This town started below the tipping point, and trust drained away.'}{' '}
          {size === 2
            ? edge > 0.5 ? 'If you had no idea what your partner would do, hare would be the better bet: it is the risk-dominant choice.' : edge < 0.5 ? 'Even if you gave your partner only an even chance of hunting stag, stag would be the better bet.' : 'At an even chance the two choices pay the same.'
            : `With ${plural(size, 'hunter')}, each must believe that all ${size - 1} others will turn up.`}
        </DemoCallout>
        <DemoNote>In experiments by Van Huyck, Battalio and Beil (1990), groups of 14 to 16 played a game of this kind for money. Within a few rounds somebody in every group had fallen to the safest choice, and the groups did not recover. Fixed pairs did much better.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

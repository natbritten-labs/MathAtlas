'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { HEIR_SHADE, heirGain, machineGain } from '@/lib/game-theory/design';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The revelation principle: build the bending into the rule, and nobody has a reason to bend the truth. */
export function TheHeirloom() {
  const [rule, setRule] = useState<'plain' | 'machine'>('plain');
  const [value, setValue] = useState(60);
  const [say, setSay] = useState(60);
  const v = value / 100;
  const gain = useMemo(() => (s: number) => 100 * (rule === 'plain' ? heirGain(v, s / 100) : machineGain(v, s / 100)), [rule, v]);
  const best = rule === 'plain' ? HEIR_SHADE * value : value;
  const written = rule === 'plain' ? say : HEIR_SHADE * say;
  const near = Math.abs(say - best) < 2.5;

  return (
    <DemoFrame>
      <Board>
        <Caption>You and your sister inherit one piano. {rule === 'plain' ? 'Each writes down a price in secret. The higher one keeps the piano and pays the other half of their own price.' : 'Each tells the lawyer what the piano is worth to them. The lawyer writes down two thirds of it, and the higher price keeps the piano and pays the other half of it.'}</Caption>
        <PixelSvg height={240} label={`You say ${say}. Your average gain is ${plain(gain(say), 1)}; the best is ${plain(gain(best), 1)}.`}>
          {(w, h) => {
            const box = { left: 38, right: w - 14, top: 26, bottom: h - 34 };
            const pts = Array.from({ length: 101 }, (_, i) => [i, gain(i)] as const);
            const lo = Math.min(...pts.map((p) => p[1]), 0);
            const hi = Math.max(...pts.map((p) => p[1])) * 1.05;
            const x = linear(0, 100, box.left, box.right);
            const y = linear(lo, hi, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 50, 100]} yTicks={[lo, hi / 2, hi].filter((t, i, l) => l.indexOf(t) === i)} xLabel={rule === 'plain' ? 'price you write down' : 'worth you report'} yLabel="your gain on average" formatY={(t) => plain(t, 0)} />
                <path d={pathThrough(pts.map((p) => [x(p[0]), y(p[1])]))} fill="none" stroke={INK.you} strokeWidth={3} />
                <line x1={x(value)} x2={x(value)} y1={box.top} y2={box.bottom} stroke={INK.solved} strokeWidth={2} strokeDasharray="6 4" />
                <circle cx={x(best)} cy={y(gain(best))} r={6} fill={INK.good} />
                <circle cx={x(say)} cy={y(gain(say))} r={9} fill="none" stroke={INK.text} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.solved, 'what the piano is really worth to you'], [INK.good, 'what serves you best'], [INK.text, 'ring: what you say']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={[{ value: 'plain', label: 'Write a price yourself' }, { value: 'machine', label: 'Let the lawyer do the bending' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Really worth to you" value={value} min={5} max={100} onValueChange={setValue} />
          <LabeledSlider label={rule === 'plain' ? 'Price you write' : 'Worth you report'} aria-label="What you say" value={say} min={0} max={100} onValueChange={setSay} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plain(written, 1)} label="price that ends up on paper" />
          <DemoStat value={plain(gain(say), 1)} label="your gain on average" tone="blue" />
          <DemoStat value={plain(gain(best), 1)} label="best you can do" tone="emerald" />
        </div>
        <DemoCallout tone={near ? 'emerald' : 'rose'}>
          {rule === 'plain'
            ? `The truth is ${value}, but what serves you best is to write ${plain(best, 0)}, two thirds of it. If you win you pay out half of what you wrote, so an honest price is too dear.`
            : `Now the truth serves you best. The rule already shades your report by a third, so shading it yourself would do it twice.`}{' '}
          {rule === 'machine' ? 'Everybody ends up with exactly the same piano and the same payment as when both bent their prices skilfully.' : 'Switch the rule and look at the green dot.'}
        </DemoCallout>
        <DemoNote>This is the revelation principle: whatever people achieve in equilibrium under some rule, another rule achieves with everybody telling the truth. It lets designers search among truthful rules only. Averages here assume that your sister’s value is equally likely to be anything from 0 to 100, that you both know this, and that she plays the equilibrium.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

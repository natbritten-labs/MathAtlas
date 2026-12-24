'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { project, projectGain, type ProjectRule } from '@/lib/game-theory/design';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const OTHERS = [20, 35, 10];
const TOP = 100;
const RULES: Record<ProjectRule, { name: string; story: string }> = {
  say: { name: 'Pay what you say', story: 'If the claims cover the cost, build, and share the cost in proportion to the claims.' },
  equal: { name: 'Equal shares', story: 'If the claims cover the cost, build, and everybody pays a quarter.' },
  pivot: { name: 'Pay for changing the answer', story: 'As with equal shares, but anyone whose claim changes the decision also pays what the change costs the others.' },
};

/** Four neighbours and a footbridge: say what it is worth to you, and see which rules reward the truth. */
export function PayForTheBridge() {
  const [rule, setRule] = useState<ProjectRule>('say');
  const [value, setValue] = useState(60);
  const [claim, setClaim] = useState(60);
  const [cost, setCost] = useState(100);
  const gain = (r: number) => projectGain(rule, value, r, OTHERS, cost);
  const now = project(rule, [claim, ...OTHERS], cost);
  const mine = gain(claim);
  const honest = gain(value);
  const best = Math.max(...Array.from({ length: TOP + 1 }, (_, r) => gain(r)));
  const bestAt = Array.from({ length: TOP + 1 }, (_, r) => r).find((r) => gain(r) > best - 1e-9)!;
  const worthIt = value + OTHERS.reduce((s, v) => s + v, 0) >= cost;
  const tempted = best > honest + 0.01;

  return (
    <DemoFrame>
      <Board>
        <Caption>A footbridge costs {cost}. Your three neighbours truthfully claim that it is worth {OTHERS.join(', ')} to them. {RULES[rule].story}</Caption>
        <PixelSvg height={240} label={`Claiming ${claim} leaves you ${plain(mine)} better off; the truth, ${value}, leaves you ${plain(honest)} better off.`}>
          {(w, h) => {
            const box = { left: 38, right: w - 14, top: 26, bottom: h - 34 };
            const pts = Array.from({ length: 2 * TOP + 1 }, (_, i) => i / 2).map((r) => [r, gain(r)] as const);
            const lo = Math.min(-10, ...pts.map((p) => p[1]));
            const hi = Math.max(10, ...pts.map((p) => p[1]));
            const x = linear(0, TOP, box.left, box.right);
            const y = linear(lo, hi, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 50, 100]} yTicks={[lo, 0, hi]} xLabel="what you claim" yLabel="what you gain in the end" formatY={(v) => plain(v, 0)} />
                <path d={pathThrough(pts.map((p) => [x(p[0]), y(p[1])]))} fill="none" stroke={INK.you} strokeWidth={3} />
                <line x1={x(value)} x2={x(value)} y1={box.top} y2={box.bottom} stroke={INK.solved} strokeWidth={2} strokeDasharray="6 4" />
                <circle cx={x(claim)} cy={y(mine)} r={8} fill="none" stroke={INK.text} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'your gain for every possible claim'], [INK.solved, 'the truth'], [INK.text, 'ring: your claim']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={(Object.keys(RULES) as ProjectRule[]).map((k) => ({ value: k, label: RULES[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Truly worth to you" value={value} min={0} max={TOP} onValueChange={setValue} />
          <LabeledSlider label="What you claim" value={claim} min={0} max={TOP} onValueChange={setClaim} />
          <LabeledSlider label="Cost of the bridge" value={cost} min={40} max={160} onValueChange={setCost} />
        </div>
        <ActionButton onClick={() => setClaim(value)}>Tell the truth</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={now.build ? 'yes' : 'no'} label="built?" tone={now.build ? 'emerald' : 'rose'} />
          <DemoStat value={plain(now.pays[0], 1)} label={now.tax[0] > 0 ? `you pay, ${plain(now.tax[0], 1)} of it for changing the answer` : 'you pay'} />
          <DemoStat value={signed(mine, 1)} label="you gain" tone="blue" />
        </div>
        <DemoCallout tone={tempted ? 'rose' : 'emerald'}>
          {tempted
            ? `The truth would leave you ${signed(honest, 1)}, and claiming ${bestAt} would leave you ${signed(best, 1)}. This rule pays you to ${bestAt < value ? 'understate' : 'exaggerate'}.`
            : 'With these numbers no claim does better for you than the truth.'}{' '}
          {rule === 'pivot' ? 'Under this rule that holds for every value you might have and whatever the others claim.' : ''}{' '}
          {now.build !== worthIt ? (worthIt ? 'The bridge is worth more than it costs, and your claim has stopped it being built.' : 'The bridge costs more than it is worth to the four of you, and your claim gets it built.') : ''}
        </DemoCallout>
        <DemoNote>The third rule is Edward Clarke’s, from 1971. Honesty has a price: the extra payments cannot be handed back to the group without bringing the temptation back, and someone who does not want the bridge can end up worse off.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

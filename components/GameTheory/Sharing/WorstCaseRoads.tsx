'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { worstRatio } from '@/lib/game-theory/roads';
import { Axes, Board, Key, Panels, PixelSvg, linear, pathThrough, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Two roads side by side are already the worst case: how much selfish choice can cost, by how sharply a road jams. */
export function WorstCaseRoads() {
  const [power, setPower] = useState(1);
  const [share, setShare] = useState(100);
  const s = share / 100;
  const cost = (u: number) => u * u ** power + (1 - u);
  const best = (1 / (power + 1)) ** (1 / power);
  const narrow = s ** power;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <PixelSvg height={250} label={`With ${share}% on the narrow road the average trip is ${plain(cost(s), 3)} hours.`}>
            {(w, h) => {
              const box = { left: 36, right: w - 14, top: 26, bottom: h - 34 };
              const x = linear(0, 1, box.left, box.right);
              const y = linear(0, 1, box.bottom, box.top);
              const steps = Array.from({ length: 81 }, (_, i) => i / 80);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="drivers on the narrow road" yLabel="hours" formatX={(v) => `${v * 100}%`} />
                  <path d={pathThrough(steps.map((u) => [x(u), y(u ** power)]))} fill="none" stroke={INK.you} strokeWidth={2.5} />
                  <line x1={x(0)} x2={x(1)} y1={y(1)} y2={y(1)} stroke={INK.other} strokeWidth={2.5} />
                  <path d={pathThrough(steps.map((u) => [x(u), y(cost(u))]))} fill="none" stroke={INK.solved} strokeWidth={3} />
                  <circle cx={x(best)} cy={y(cost(best))} r={6} fill={INK.good} />
                  <circle cx={x(s)} cy={y(cost(s))} r={9} fill="none" stroke={INK.text} strokeWidth={3} />
                </>
              );
            }}
          </PixelSvg>
          <PixelSvg height={250} label={`The price of anarchy at power ${power} is ${plain(worstRatio(power), 3)}.`}>
            {(w, h) => {
              const box = { left: 30, right: w - 14, top: 26, bottom: h - 34 };
              const x = linear(1, 12, box.left + 6, box.right);
              const y = linear(1, worstRatio(12) * 1.05, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[1, 4, 8, 12]} yTicks={[1, 2, 3, 4]} xLabel="how sharply the road jams (power)" yLabel="worst price of anarchy" />
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((d) => <circle key={d} cx={x(d)} cy={y(worstRatio(d))} r={d === power ? 7 : 3.5} fill={d === power ? INK.solved : INK.dim} />)}
                </>
              );
            }}
          </PixelSvg>
        </Panels>
        <Key items={[[INK.other, 'wide road: always an hour'], [INK.you, 'narrow road: the share of drivers on it, raised to the power'], [INK.solved, 'average trip'], [INK.good, 'the best split'], [INK.text, 'your split']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Power" value={power} min={1} max={12} onValueChange={setPower} />
          <LabeledSlider label="Drivers on the narrow road" value={share} displayValue={`${share}%`} min={0} max={100} onValueChange={setShare} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plain(cost(s), 3)} label="hours, average trip at your split" />
          <DemoStat value={plain(cost(best), 3)} label="hours at the best split" tone="emerald" />
          <DemoStat value={plain(worstRatio(power), 3)} label={power === 1 ? 'price of anarchy, exactly 4/3' : 'price of anarchy'} tone="amber" />
        </div>
        <DemoCallout tone={share === 100 ? 'amber' : undefined}>
          {share === 100
            ? 'Everybody is on the narrow road and it takes the full hour. Nobody can do better by leaving, so this is where drivers settle, although the wide road is empty.'
            : `The narrow road takes ${plain(narrow, 2)} hours and the wide one a full hour, so those on the wide road want to switch. This split will not last. The best one has ${percent(best)} on the narrow road.`}{' '}
          {power > 1 ? `The sharper the jam, the more a few considerate drivers could save everybody, and the more is lost when there are none.` : ''}
        </DemoCallout>
        <DemoNote>Arthur Pigou used two roads like these in 1920. Tim Roughgarden and Éva Tardos proved that for straight-line delays no network, however large, does worse than this one. For delays that are polynomials, these two roads again give the worst case at each power.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestEffort, fineNeeded, nextStock, policedEffort, rent, selfishEffort, steadyStock } from '@/lib/game-theory/commons';
import { Axes, Board, Key, Panels, PixelSvg, linear, pathThrough, percent, plain, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const YEARS = 40;

/** A shared stock of fish: more boats, each acting sensibly, leave less for all. */
export function FishingGround() {
  const [boats, setBoats] = useState(8);
  const [cost, setCost] = useState(20);
  const [fine, setFine] = useState(0);
  const c = cost / 100;
  const best = bestEffort(c);
  const free = selfishEffort(boats, c);
  const now = policedEffort(boats, c, fine / 100);
  const needed = fineNeeded(boats, c);
  const top = rent(best, c);
  const kept = rent(now, c) / top;
  const years = useMemo(() => {
    const run = (effort: number) => { const s = [1]; for (let k = 0; k < YEARS; k++) s.push(nextStock(s[k], effort)); return s; };
    return { now: run(now), best: run(best) };
  }, [now, best]);

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <PixelSvg height={240} label={`Total profit is ${percent(kept)} of the most possible.`}>
            {(w, h) => {
              const box = { left: 40, right: w - 16, top: 26, bottom: h - 34 };
              const x = linear(0, 1, box.left, box.right);
              const low = Math.min(0, rent(1 - c + 0.1, c));
              const y = linear(low, 0.25, box.bottom, box.top);
              const steps = Array.from({ length: 81 }, (_, i) => (i / 80) * Math.min(1, 1 - c + 0.1));
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, 0.5, 1]} yTicks={[0, 0.125, 0.25]} xLabel="total fishing effort" yLabel="total profit" formatX={(v) => `${v * 100}%`} formatY={(v) => (v === 0 ? '0' : plain(v))} />
                  <path d={pathThrough(steps.map((e) => [x(e), y(rent(e, c))]))} fill="none" stroke={INK.dim} strokeWidth={2.5} />
                  <circle cx={x(best)} cy={y(top)} r={6} fill={INK.good} />
                  <circle cx={x(free)} cy={y(rent(free, c))} r={6} fill={INK.bad} />
                  <circle cx={x(now)} cy={y(rent(now, c))} r={9} fill="none" stroke={INK.solved} strokeWidth={3} />
                </>
              );
            }}
          </PixelSvg>
          <PixelSvg height={240} label={`The stock settles at ${percent(steadyStock(now))} of an untouched sea.`}>
            {(w, h) => {
              const box = { left: 42, right: w - 16, top: 26, bottom: h - 34 };
              const x = linear(0, YEARS, box.left, box.right);
              const y = linear(0, 1, box.bottom, box.top);
              return (
                <>
                  <Axes box={box} x={x} y={y} xTicks={[0, 20, 40]} yTicks={[0, 0.5, 1]} xLabel="years" yLabel="fish left, against an untouched sea" formatY={(v) => `${v * 100}%`} />
                  <path d={pathThrough(years.best.map((v, i) => [x(i), y(v)]))} fill="none" stroke={INK.good} strokeWidth={2} strokeDasharray="6 4" />
                  <path d={pathThrough(years.now.map((v, i) => [x(i), y(v)]))} fill="none" stroke={INK.solved} strokeWidth={3} />
                </>
              );
            }}
          </PixelSvg>
        </Panels>
        <Key items={[[INK.good, 'best for all together'], [INK.bad, 'every boat for itself'], [INK.solved, 'now, with the fine you set']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Boats" value={boats} min={1} max={30} onValueChange={setBoats} />
          <LabeledSlider label="Cost of fishing" value={cost} displayValue={`${cost}%`} min={5} max={60} onValueChange={setCost} />
          <LabeledSlider label="Fine for each unit beyond the agreed share" value={fine} displayValue={plain(fine / 100)} min={0} max={50} onValueChange={setFine} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(steadyStock(now))} label="of the fish remain" tone="blue" />
          <DemoStat value={percent(kept)} label="of the best total profit is earned" tone="amber" />
          <DemoStat value={plain(needed)} label="fine that would be just enough" tone="emerald" />
        </div>
        <DemoCallout tone={boats === 1 || fine / 100 >= needed - 1e-9 ? 'emerald' : 'rose'}>
          {boats === 1
            ? 'A single owner bears the whole cost of an extra trip and stops at the best point.'
            : fine / 100 >= needed - 1e-9
              ? `The agreement holds. Each of the ${boats} boats keeps to its share because going beyond it costs more than it brings. Nobody has to own the sea.`
              : `Each extra trip brings one boat its whole catch and leaves all ${plural(boats, 'boat')} fewer fish. So together they fish ${plain(now / best)} times as much as would be best for them, and keep ${percent(kept)} of the profit they could have had.`}
        </DemoCallout>
        <DemoNote>Fish grow back in proportion to their number and the room left; this is the textbook model of Gordon (1954) and Schaefer. The curve is a long-run balance. Prices and costs are fixed, and the fines are assumed to be collected at no cost, which real communities have to arrange for themselves.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

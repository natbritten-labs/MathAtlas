'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ENVY_TYPES, acceptance, bestOffer, proposerIncome, smallestAccepted } from '@/lib/game-theory/bargaining';
import { Axes, Board, Key, PixelSvg, linear, pathThrough, percent, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

/** The ultimatum game with responders who mind being treated badly, beside what people do. */
export function TakeItOrLeaveIt() {
  const [offer, setOffer] = useState(10);
  const [calm, setCalm] = useState(30);
  const types = ENVY_TYPES.map((t, i) => ({ envy: t.envy, share: i === 0 ? calm / 100 : (t.share / 0.7) * (1 - calm / 100) }));
  const s = offer / 100;
  const yes = acceptance(s, types);
  const income = proposerIncome(s, types);
  const best = bestOffer(types);
  const steps = Array.from({ length: 241 }, (_, i) => i / 400);

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={260} label={`An offer of ${offer}% is accepted ${percent(yes)} of the time in the model.`}>
          {(w, h) => {
            const box = { left: 42, right: w - 14, top: 26, bottom: h - 34 };
            const x = linear(0, 0.6, box.left, box.right);
            const y = linear(0, 1, box.bottom, box.top);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[0, 0.2, 0.4, 0.6]} yTicks={[0, 0.5, 1]} xLabel="share offered" yLabel="chance, or share of the money" formatX={(v) => `${Math.round(v * 100)}%`} formatY={(v) => `${v * 100}%`} />
                <line x1={x(0.4)} x2={x(0.4)} y1={box.top} y2={box.bottom} stroke={INK.good} strokeWidth={3} opacity={0.6} />
                <path d={pathThrough(steps.map((v) => [x(v), y(acceptance(v, types))]))} fill="none" stroke={INK.other} strokeWidth={2.5} />
                <path d={pathThrough(steps.map((v) => [x(v), y(proposerIncome(v, types))]))} fill="none" stroke={INK.you} strokeWidth={2.5} />
                <circle cx={x(best)} cy={y(proposerIncome(best, types))} r={6} fill={INK.solved} />
                <line x1={x(s)} x2={x(s)} y1={box.top} y2={box.bottom} stroke={INK.text} strokeDasharray="3 3" />
                <circle cx={x(s)} cy={y(income)} r={8} fill="none" stroke={INK.text} strokeWidth={3} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.other, 'model: chance the offer is accepted'], [INK.you, 'model: what the proposer keeps on average'], [INK.solved, 'best offer for a selfish proposer'], [INK.good, 'average offer in real experiments']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Your offer" value={offer} displayValue={`${offer}%`} min={0} max={60} onValueChange={setOffer} />
          <LabeledSlider label="Responders who take anything" value={calm} displayValue={`${calm}%`} min={0} max={100} onValueChange={setCalm} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(yes)} label="would accept" tone="orange" />
          <DemoStat value={percent(income)} label="you keep on average" tone="blue" />
          <DemoStat value={percent(best)} label="offer that keeps you most" tone="amber" />
        </div>
        <DemoCallout tone={yes > 0.95 ? 'emerald' : yes < 0.6 ? 'rose' : undefined}>
          {calm === 100
            ? 'With nobody minding, any offer is accepted and the best one is nothing at all. This is what working backwards predicts if people care only about money.'
            : yes > 0.95
              ? 'Almost everyone in this model accepts an offer this size.'
              : `At ${offer}% some would rather both get nothing: ${percent(1 - yes)} refuse. Refusing costs them money, so they must care about something else as well.`}{' '}
          {calm < 100 && best > 0.3 ? 'A selfish proposer who expects this makes a generous-looking offer out of caution.' : ''}
        </DemoCallout>
        <DemoNote>The game was first run by Güth, Schmittberger and Schwarze in 1982. Across 37 papers, Oosterbeek, Sloof and van de Kuilen (2004) found an average offer of 40% with about 16% of offers refused. The model is Fehr and Schmidt’s (1999): four types who mind being behind by different amounts and accept nothing below {types.map((t) => `${plain(100 * smallestAccepted(t.envy), 0)}%`).join(', ')}. They chose these round numbers to match such experiments, so the fit is no independent test.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

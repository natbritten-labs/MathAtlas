'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { rateWeights } from '@/lib/codes/check-digits';
import { Board, Cells, Ink, Key, percent } from '../shared/Kit';
import { INK } from '../shared/palette';

const MODULI = [7, 9, 10, 11, 13];
const PRESETS = { plain: [1, 1, 1, 1, 1, 1, 1, 1], grocery: [1, 3, 1, 3, 1, 3, 1, 3], falling: [8, 7, 6, 5, 4, 3, 2, 1] };

/** Choose a multiplier for each place and the divisor, and see exactly what the rule would catch. */
export function DesignWeights() {
  const [weights, setWeights] = useState<number[]>([...PRESETS.plain]);
  const [modulus, setModulus] = useState(10);
  const [place, setPlace] = useState(1);
  const score = rateWeights(weights, modulus);
  const perfect = score.changes === 1 && score.swaps === 1;

  return (
    <DemoFrame>
      <Board>
        <p className="text-xs" style={{ color: INK.dim }}>The multiplier for each place. Press one to choose it.</p>
        <Cells
          label="Multipliers"
          size={36}
          columns={8}
          cells={weights.map((w, i) => ({ text: w, colour: i === place ? INK.picked : score.badPlaces.includes(i) ? INK.hit : INK.data, below: score.badPairs.includes(i) ? <Ink c={INK.hit}>swap ▸</Ink> : ' ', label: `Place ${i + 1}, multiplier ${w}. Press to choose.` }))}
          onPick={setPlace}
        />
        <div className="space-y-2">
          {([['wrong digits caught', score.changes], ['swaps of neighbours caught', score.swaps]] as const).map(([name, v]) => (
            <div key={name}>
              <div className="flex justify-between text-xs"><span>{name}</span><span className="font-mono">{percent(v)}</span></div>
              <div className="mt-1 h-3 overflow-hidden rounded" style={{ background: INK.panel }}>
                <div className="h-full" style={{ width: `${100 * v}%`, background: v === 1 ? INK.fixed : INK.check }} />
              </div>
            </div>
          ))}
        </div>
        <Key items={[[INK.picked, 'chosen place'], [INK.hit, 'a place where some wrong digit is missed; “swap ▸” marks a weak pair with the next place'], [INK.fixed, 'nothing missed']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label={`Multiplier for place ${place + 1}`} value={weights[place]} min={0} max={12} onValueChange={(v) => setWeights((w) => w.map((x, i) => (i === place ? v : x)))} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">The total must divide by</p>
          <OptionGroup aria-label="Divisor" value={modulus} onValueChange={setModulus} options={MODULI.map((m) => ({ value: m, label: String(m) }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setWeights([...PRESETS.plain])}>All ones</ActionButton>
          <ActionButton onClick={() => setWeights([...PRESETS.grocery])}>1, 3, 1, 3, …</ActionButton>
          <ActionButton onClick={() => setWeights([...PRESETS.falling])}>8, 7, 6, … 1</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={score.badPlaces.length} label="places that miss a wrong digit" tone={score.badPlaces.length ? 'rose' : 'emerald'} />
          <DemoStat value={score.badPairs.length} label="pairs that miss a swap" tone={score.badPairs.length ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={perfect ? 'emerald' : 'amber'}>
          {perfect
            ? `Everything is caught. The price: the check itself must be able to take ${modulus} values, and there are only ten digits. ISBN-10 used an X for the eleventh${modulus === 13 ? '; dividing by 13 needs three extra symbols' : ''}.`
            : modulus === 10
              ? score.changes === 1
                ? score.swaps === 0 ? 'Every wrong digit is caught, and no swap ever is: with the same multiplier everywhere, order makes no difference to the total. Change some multipliers.' : 'Every wrong digit is caught, but some swaps still slip through, because two odd multipliers always differ by an even number. With 10 as the divisor you cannot have both. Try 11.'
                : 'With 10 as the divisor, a multiplier that shares a factor with 10 hides some wrong digits. The safe ones are 1, 3, 7, 9 and 11.'
              : modulus < 10
                ? `Dividing by ${modulus} can never catch everything: two digits that differ by ${modulus} look the same to it.`
                : score.badPairs.length
                  ? `Swaps are missed when neighbours have the same multiplier${modulus === 11 ? ', or two that differ by 11,' : ''} because order then makes no difference. Change one of each weak pair.`
                  : `A multiplier of 0${modulus === 11 ? ' or 11' : ''} ignores its place completely.`}
        </DemoCallout>
        <DemoNote>All 90 ways of writing one digit for another are counted at each place, and all 90 ordered pairs of different digits at each swap. No sampling is involved.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

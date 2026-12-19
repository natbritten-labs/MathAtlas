'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { US_CENSUS } from '@/lib/functions/data/census';
import { fitFamily, type FamilyId } from '@/lib/functions/fit';
import { fixed, show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const MILLIONS = US_CENSUS.map(([y, n]) => [y, n / 1e6] as const);
const KINDS: { id: FamilyId; name: string; colour: string }[] = [
  { id: 'exponential', name: 'Exponential', colour: INK.f },
  { id: 'logistic', name: 'Logistic', colour: INK.fit },
  { id: 'quadratic', name: 'Quadratic', colour: INK.g },
];
const LAST = MILLIONS[MILLIONS.length - 1];

/** Stand in a past year, fit the census so far, and see what each curve would have said about 2020. */
export function CensusForecast() {
  const [year, setYear] = useState(1860);
  const [on, setOn] = useState<FamilyId[]>(['exponential', 'logistic']);
  const known = useMemo(() => MILLIONS.filter(([y]) => y <= year), [year]);
  const fits = useMemo(() => KINDS.map((k) => ({ ...k, fit: fitFamily(k.id, known) })), [known]);
  const shown = fits.filter((k) => on.includes(k.id) && k.fit);
  const limit = fits.find((k) => k.id === 'logistic')?.fit?.params[0];
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[1780, 2040]} y={[0, 460]} xLabel="census year" yLabel="millions of people" formatX={String} label="Population of the United States with curves fitted to the early censuses">
          {(s) => (
            <>
              <rect x={s.x(1780)} width={s.x(year) - s.x(1780)} y={s.box.top} height={s.box.bottom - s.box.top} fill={INK.input} opacity={0.07} />
              <Rule s={s} x={year} colour={INK.input} />
              {shown.map((k) => k.fit && <Curve key={k.id} f={k.fit.f} s={s} colour={k.colour} />)}
              <Dots points={MILLIONS.filter(([y]) => y > year)} s={s} r={4} hollow />
              <Dots points={known} s={s} r={4} />
            </>
          )}
        </Plot>
        <Key items={[{ colour: INK.data, label: 'census counts', dot: true }, ...shown.map((k) => ({ colour: k.colour, label: k.name }))]} />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Use the censuses up to" value={year} min={1830} max={2020} step={10} displayValue={year} onValueChange={setYear} tone="amber" />
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <ToggleButton key={k.id} pressed={on.includes(k.id)} onPressedChange={(yes) => setOn(yes ? [...on, k.id] : on.filter((q) => q !== k.id))}>
              {k.name}
            </ToggleButton>
          ))}
          <ActionButton
            onClick={() => {
              setYear(1910);
              setOn(['logistic']);
            }}
          >
            The forecast of 1920
          </ActionButton>
        </div>
        <DemoCallout>
          {shown.length === 0
            ? 'Switch on a curve to see its forecast.'
            : `Fitted to the censuses up to ${year}, ${shown.map((k) => `the ${k.name.toLowerCase()} curve gives ${show(k.fit?.f(2020) ?? NaN, 3)} million for 2020`).join(', and ')}. The count was ${fixed(LAST[1], 1)} million.`}{' '}
          {year === 1910 && on.includes('logistic') && limit
            ? `This curve can never pass ${show(limit, 3)} million. Raymond Pearl and Lowell Reed published almost the same curve in 1920, with a ceiling of about 197 million. The country passed that in 1967.`
            : ''}
        </DemoCallout>
        <DemoNote>
          Data: US Census Bureau, with the counts to 1900 as listed on Wikipedia. The early censuses left out most Native Americans and counted enslaved people. Solid dots are used for the fits; hollow ones came later. The fits weigh every census equally, in millions of people.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MEN_100M, WOMEN_100M } from '@/lib/functions/data/sprint';
import { fitLine } from '@/lib/functions/fit';
import { fixed } from '@/lib/functions/format';
import { meet } from '@/lib/functions/lines';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

/** Straight lines through a century of Olympic sprints, run on into the far future. */
export function SprintForecast() {
  const [until, setUntil] = useState(2004);
  const [year, setYear] = useState(2156);
  const { men, women } = useMemo(() => ({ men: fitLine(MEN_100M.filter(([y]) => y <= until)), women: fitLine(WOMEN_100M.filter(([y]) => y <= until)) }), [until]);
  const at = (l: { m: number; c: number }, y: number) => l.m * y + l.c;
  const cross = meet(men, women);
  const [m, w] = [at(men, year), at(women, year)];
  const end = Math.max(2060, Math.min(2800, year + 40));
  const bottom = Math.min(7.5, m - 0.5, w - 0.5);
  const seconds = (v: number) => `${fixed(v, 2)} s`;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[1890, end]} y={[bottom, 12.6]} xLabel="year" yLabel="winning time, seconds" formatX={String} label="Olympic 100 metres winning times with straight lines run into the future">
          {(s) => (
            <>
              <Curve f={(y) => at(men, y)} s={s} colour={INK.g} width={2} />
              <Curve f={(y) => at(women, y)} s={s} colour={INK.f} width={2} />
              <Dots points={MEN_100M.filter(([y]) => y <= until)} s={s} colour={INK.g} r={3.5} />
              <Dots points={WOMEN_100M.filter(([y]) => y <= until)} s={s} colour={INK.f} r={3.5} />
              <Dots points={MEN_100M.filter(([y]) => y > until)} s={s} colour={INK.g} r={3.5} hollow />
              <Dots points={WOMEN_100M.filter(([y]) => y > until)} s={s} colour={INK.f} r={3.5} hollow />
              <line x1={s.x(year)} x2={s.x(year)} y1={s.box.top} y2={s.box.bottom} stroke={INK.input} strokeDasharray="4 4" />
              <Dots points={[[year, m]]} s={s} colour={INK.g} r={5} />
              <Dots points={[[year, w]]} s={s} colour={INK.f} r={5} />
              <Handle s={s} x={year} y={bottom} lock="x" step={4} xRange={[2028, 2760]} onMove={(y) => setYear(y)} label="Year to forecast" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.g, label: 'men' },
            { colour: INK.f, label: 'women' },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Run the lines on to" value={year} min={2028} max={2760} step={4} displayValue={year} onValueChange={setYear} tone="amber" />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Races used"
            options={[
              { value: 2004, label: 'Races to 2004' },
              { value: 2024, label: 'Races to 2024' },
            ]}
            value={until}
            onValueChange={setUntil}
          />
          <ActionButton onClick={() => setYear(2156)}>2156</ActionButton>
          <ActionButton onClick={() => setYear(2700)}>2700</ActionButton>
        </div>
        <DemoCallout tone={w <= 4 ? 'rose' : undefined}>
          In {year} the lines say {seconds(m)} for the men and {seconds(w)} for the women.{' '}
          {w <= 0
            ? 'A race over before it has started: the line has been run on far past anything it knows about.'
            : w <= 5
              ? 'No one has any reason to believe that. Nothing in a straight line says where it stops being true.'
              : cross.kind === 'point'
                ? `The lines cross in about ${Math.round(cross.x)}.${until === 2024 ? ' Twenty more years of races have moved the crossing, which shows how little the first answer was worth.' : ''}`
                : ''}
        </DemoCallout>
        <DemoNote>
          Data: winners of the Olympic finals as listed on Wikipedia, men from 1900 and women from 1928; early races were timed by hand. The women’s title of 2000 was later taken away, and that time is kept only because the study of 2004 used it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

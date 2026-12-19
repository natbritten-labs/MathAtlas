'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { YEAST_1913 } from '@/lib/functions/data/yeast';
import { fitFamily } from '@/lib/functions/fit';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const LAST = YEAST_1913[YEAST_1913.length - 1];

/** Growth that starts out exponential and runs out of room. */
export function YeastInAJar() {
  const [hours, setHours] = useState(5);
  const known = useMemo(() => YEAST_1913.filter(([t]) => t <= hours), [hours]);
  const free = useMemo(() => fitFamily('exponential', known), [known]);
  const capped = useMemo(() => fitFamily('logistic', known), [known]);
  const double = free ? Math.LN2 / free.params[1] : NaN;
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, 24]} y={[-30, 1000]} xLabel="hours" yLabel="amount of yeast" label="Yeast in a culture hour by hour, with an exponential and a logistic curve">
          {(s) => (
            <>
              <rect x={s.x(0)} width={s.x(hours) - s.x(0)} y={s.box.top} height={s.box.bottom - s.box.top} fill={INK.input} opacity={0.07} />
              <Rule s={s} x={hours} colour={INK.input} />
              {free && <Curve f={free.f} s={s} colour={INK.f} />}
              {capped && <Curve f={capped.f} s={s} colour={INK.fit} />}
              <Dots points={YEAST_1913.filter(([t]) => t > hours)} s={s} r={4} hollow />
              <Dots points={known} s={s} r={4.5} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.data, label: 'measured, 1913', dot: true },
            { colour: INK.f, label: 'exponential growth' },
            { colour: INK.fit, label: 'growth with a limit (logistic)' },
          ]}
        />
      </Stage>
      <DemoControls>
        <LabeledSlider label="Fit to the first" value={hours} min={3} max={18} displayValue={`${hours} hours`} onValueChange={setHours} tone="amber" />
        <DemoCallout>
          {free && `The exponential that best fits these ${hours} hours doubles every ${show(double, 3)} hours and predicts ${show(free.f(LAST[0]), 3)} at hour ${LAST[0]}. `}
          {capped && `The logistic curve levels off at ${show(capped.params[0], 4)}. `}
          The culture actually held {show(LAST[1])}.{' '}
          {hours < 8
            ? 'While there is plenty of food and room the two curves agree on the hours they were given. The early hours alone cannot say where the limit is.'
            : 'Once the growth begins to slow, the limit shows itself and the logistic forecast settles down.'}
        </DemoCallout>
        <DemoNote>
          Data: T. Carlson, Biochemische Zeitschrift 57 (1913), in the units of the original. Solid dots are used for the fits; hollow ones are kept back to check them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

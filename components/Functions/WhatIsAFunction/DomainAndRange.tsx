'use client';

import React, { useMemo } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { domainIntervals, rangeOf, sampleCurve } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Plot } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

const [LO, HI] = [-8, 8];
const round = (v: number) => show(Number(v.toFixed(3)), 4);

/** The inputs a formula accepts and the outputs it can give, read off its graph. */
export function DomainAndRange() {
  const formula = useFormula('sqrt(9 - x^2)');
  const { domain, range, breaks } = useMemo(() => {
    const curve = sampleCurve(formula.f, LO, HI, 12, 1600);
    return { domain: domainIntervals(curve), range: rangeOf(curve, formula.f), breaks: curve.breaks };
  }, [formula.f]);
  const points = breaks.filter((b) => b.kind === 'pole' || b.kind === 'hole');
  const edge = (v: number) => {
    if (v <= LO) return 'the left edge of the chart';
    if (v >= HI) return 'the right edge';
    const tidy = Number(v.toFixed(3));
    return `${round(v)}${Math.abs(tidy - v) < 1e-9 && !Number.isFinite(formula.f(tidy)) ? ' (but not itself)' : ''}`;
  };
  const pieces = domain.filter(([a, b]) => b - a > 1e-6);
  const inputs =
    pieces.length === 0
      ? `${formula.text} has no value for any input between ${round(LO)} and ${round(HI)}.`
      : pieces.length === 1 && pieces[0][0] <= LO && pieces[0][1] >= HI
        ? `Every input on this chart has an output.`
        : points.length && pieces.length <= points.length + 1 && pieces[0][0] <= LO && pieces[pieces.length - 1][1] >= HI
          ? `Every input works except ${points.length > 4 ? `${points.length} separate values, starting with ${round(points[0].from)}` : points.map((b) => round(b.from)).join(' and ')}.`
          : `It accepts inputs ${pieces.slice(0, 3).map(([a, b]) => `from ${edge(a)} to ${edge(b)}`).join(', and ')}${pieces.length > 3 ? `, and ${pieces.length - 3} more stretches` : ''}.`;
  const outputs = range
    ? ` Its outputs on this chart ${
        range.unboundedAbove && range.unboundedBelow
          ? range.intervals.length > 1
            ? `run off both ways but skip everything between ${round(range.intervals[0][1])} and ${round(range.intervals[1][0])}`
            : 'run off the chart both ways'
          : range.unboundedAbove
            ? `start at ${round(range.intervals[0][0])} and run off upwards`
            : range.unboundedBelow
              ? `run off downwards from ${round(range.intervals[range.intervals.length - 1][1])}`
              : `lie between ${round(range.intervals[0][0])} and ${round(range.intervals[range.intervals.length - 1][1])}`
      }.`
    : '';
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[LO, HI]} y={[-6, 6]} label={`Graph of ${formula.text} with its domain marked along the bottom and its range up the side`}>
          {(s) => (
            <>
              <Curve f={formula.f} s={s} />
              <g clipPath={s.clip} strokeWidth={7} strokeLinecap="butt">
                {domain.map(([a, b], i) => (
                  <line key={`d${i}`} x1={s.x(a)} x2={Math.max(s.x(b), s.x(a) + 2)} y1={s.box.bottom - 5} y2={s.box.bottom - 5} stroke={INK.input} />
                ))}
                {range?.intervals.map(([a, b], i) => (
                  <line key={`r${i}`} x1={s.box.left + 5} x2={s.box.left + 5} y1={s.y(Math.max(-7, a)) + 1} y2={s.y(Math.min(7, b)) - 1} stroke={INK.output} />
                ))}
              </g>
              {points.map((b, i) => (
                <circle key={i} cx={s.x(b.from)} cy={s.box.bottom - 5} r={5} fill={INK.background} stroke={INK.bad} strokeWidth={2} />
              ))}
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.input, label: 'domain: inputs that work' },
            { colour: INK.output, label: 'range: outputs it gives' },
            { colour: INK.bad, label: 'a single input left out', dot: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <FormulaField formula={formula} label="Formula" presets={['sqrt(9 - x^2)', '1/(x - 2)', 'x^2 - 4', 'ln(x)', '3 sin(x)', 'x + 1/x', 'sqrt(x^2 - 4)', '(x^2 - 1)/(x - 1)']} />
        <DemoCallout>{inputs + outputs}</DemoCallout>
        <DemoNote>The domain and range are measured from the curve between x = −8 and 8, so a function that carries on outside the chart may have more of both.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

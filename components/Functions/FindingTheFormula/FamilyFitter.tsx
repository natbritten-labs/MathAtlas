'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { BOYLE_1662 } from '@/lib/functions/data/boyle';
import { PLANETS } from '@/lib/functions/data/planets';
import { YEAST_1913 } from '@/lib/functions/data/yeast';
import { fitFamily, type FamilyFit, type FamilyId } from '@/lib/functions/fit';
import type { Point } from '@/lib/functions/formula';
import { show } from '@/lib/functions/format';
import { CO2_ANNUAL } from '@/lib/linear-algebra/data/co2';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';
import { FAMILIES, fitText, nameOf, signChanges } from './families';

const SETS: { id: string; name: string; points: readonly Point[]; x: [number, number]; y: [number, number]; xLabel: string; yLabel: string; source: string; remark: string }[] = [
  {
    id: 'yeast', name: 'Yeast', points: YEAST_1913, x: [-1, 19], y: [-60, 780], xLabel: 'hours', yLabel: 'amount of yeast',
    source: 'T. Carlson, Biochemische Zeitschrift 57 (1913).', remark: 'Growth with a limit has a reason behind it here: the food runs out.',
  },
  {
    id: 'air', name: 'Squeezed air', points: BOYLE_1662, x: [8, 52], y: [0, 135], xLabel: 'space', yLabel: 'pressure, inches of mercury',
    source: 'R. Boyle, 1662.', remark: 'A power of about −1 means that space times pressure stays the same.',
  },
  {
    id: 'planets', name: 'Planets', points: PLANETS.map((p) => [p.distance, p.period] as const), x: [0, 4800], y: [-5000, 66_000], xLabel: 'distance from the Sun, million km', yLabel: 'year, in days',
    source: 'NASA Planetary Fact Sheet.', remark: 'A quadratic comes close, but the inner planets give it away: its curve is hundreds of days out for a year of 88.',
  },
  {
    id: 'co2', name: 'Carbon dioxide', points: CO2_ANNUAL, x: [1955, 2030], y: [300, 440], xLabel: 'year', yLabel: 'parts per million',
    source: 'NOAA Global Monitoring Laboratory, Mauna Loa, yearly averages from 1959.', remark: 'The rise has been speeding up. A quadratic describes the past well, but nothing about the air obliges it to go on that way.',
  },
];

/** Five families, real data, and a close look at the misses. */
export function FamilyFitter() {
  const [id, setId] = useState(SETS[0].id);
  const [family, setFamily] = useState<FamilyId>('line');
  const set = SETS.find((s) => s.id === id) ?? SETS[0];
  const fits = useMemo(() => {
    const out = {} as Record<FamilyId, FamilyFit | null>;
    for (const f of FAMILIES) out[f.id] = fitFamily(f.id, set.points);
    return out;
  }, [set]);
  const fit = fits[family];
  const ranked = FAMILIES.map((f) => ({ ...f, rms: fits[f.id]?.rms ?? Infinity })).sort((a, b) => a.rms - b.rms);
  const misses = fit ? set.points.map(([x, y]) => [x, y - fit.f(x)] as const) : [];
  const reach = Math.max(1e-9, ...misses.map((m) => Math.abs(m[1]))) * 1.15;
  const turns = signChanges(misses.map((m) => m[1]));
  const patterned = turns < (set.points.length - 1) * 0.35;
  return (
    <DemoFrame>
      <Stage>
        <Plot key={`a${id}`} x={set.x} y={set.y} left={54} yLabel={set.yLabel} formatX={id === 'co2' ? String : undefined} label={`${set.name} with the best ${nameOf(family)} curve`}>
          {(s) => (
            <>
              {fit && <Curve f={fit.f} s={s} colour={INK.fit} />}
              <Dots points={set.points} s={s} r={set.points.length > 40 ? 2.6 : 4} />
            </>
          )}
        </Plot>
        {fit && (
          <Plot key={`b${id}`} x={set.x} y={[-reach, reach]} height={150} left={54} xLabel={set.xLabel} yLabel="misses" formatX={id === 'co2' ? String : undefined} label="What the curve leaves over">
            {(s) => (
              <>
                <Rule s={s} y={0} colour={INK.fit} dash="none" />
                {misses.map(([x, m]) => (
                  <line key={x} x1={s.x(x)} x2={s.x(x)} y1={s.y(0)} y2={s.y(m)} stroke={INK.bad} strokeWidth={1.4} opacity={0.8} />
                ))}
                <Dots points={misses} s={s} colour={INK.bad} r={set.points.length > 40 ? 2 : 3} />
              </>
            )}
          </Plot>
        )}
        <Key
          items={[
            { colour: INK.data, label: 'measured', dot: true },
            { colour: INK.fit, label: fit ? fitText(fit) : `no ${nameOf(family).toLowerCase()} curve fits` },
            { colour: INK.bad, label: 'measured minus curve', dot: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Data" options={SETS.map((s) => ({ value: s.id, label: s.name }))} value={id} onValueChange={setId} />
        <OptionGroup aria-label="Family of curves" options={FAMILIES.map((f) => ({ value: f.id, label: f.name }))} value={family} onValueChange={setFamily} />
        <ul className="space-y-1 text-xs">
          {ranked.map((r) => (
            <li key={r.id} className="flex items-center gap-2" style={{ fontWeight: r.id === family ? 600 : 400 }}>
              <span className="w-20 shrink-0">{r.name}</span>
              <span className="h-2 flex-1 overflow-hidden rounded bg-muted">
                <span className="block h-2 rounded" style={{ width: Number.isFinite(r.rms) ? `${Math.max(1, (r.rms / Math.max(...ranked.map((q) => (Number.isFinite(q.rms) ? q.rms : 0)))) * 100)}%` : 0, background: r.id === family ? INK.fit : INK.ghost }} />
              </span>
              <span className="w-24 shrink-0 text-right font-mono tabular-nums">{Number.isFinite(r.rms) ? `misses ${show(r.rms, 2)}` : 'cannot fit'}</span>
            </li>
          ))}
        </ul>
        <DemoCallout tone={fit && !patterned && family === ranked[0].id ? 'emerald' : undefined}>
          {!fit
            ? `This family needs positive values everywhere, and the data include a zero, so no ${nameOf(family).toLowerCase()} curve can be fitted.`
            : `${fit ? `The best ${nameOf(family).toLowerCase()}${family === 'line' ? '' : ' curve'} typically misses by ${show(fit.rms, 3)}. ` : ''}${
                patterned
                  ? 'Look at the red dots: long runs on one side of zero. The curve is missing something about the shape.'
                  : 'The red dots hop above and below zero with no long runs, so the curve has caught the overall shape.'
              }${family === ranked[0].id ? ` Of the five families this one misses least. ${set.remark}` : ''}`}
        </DemoCallout>
        <DemoNote>Data: {set.source} Each curve is chosen to make the sum of the squared misses as small as possible. The quadratic and the logistic have three adjustable numbers, the others two, which gives them an advantage.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { createSampler, KHINCHIN, LEVY, runningGeometricMean, sampleOne, type MetricSample } from '@/lib/diophantine/metric';
import { numberValue } from '@/lib/diophantine/numbers';
import { INK, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';

/**
 * Two constants that almost every number shares, tested on particular numbers expanded from 2000
 * certain digits: the running geometric mean of the partial quotients (Khinchin’s constant) and
 * (log qₙ)/n (Lévy’s constant π²/(12 log 2)). A random number and π behave typically; e, √2 and
 * the golden ratio do not.
 */

type View = 'khinchin' | 'levy';
const DIGITS = 2000;

const SERIES = [
  { id: 'random', label: 'random number', colour: INK.convergent },
  { id: 'pi', label: 'π', colour: INK.data },
  { id: 'e', label: 'e', colour: INK.semi },
  { id: 'sqrt2', label: '√2', colour: INK.muted },
] as const;

export function KhinchinLevy() {
  const [view, setView] = useState<View>('khinchin');
  const [seed, setSeed] = useState(1);
  const fixed = useMemo(
    () => ({
      pi: sampleOne(numberValue('pi', DIGITS)),
      e: sampleOne(numberValue('e', DIGITS)),
      sqrt2: sampleOne(numberValue('sqrt2', DIGITS)),
    }),
    []
  );
  const random = useMemo(() => createSampler(seed * 7919 + 13, DIGITS)(), [seed]);

  const curves = useMemo(() => {
    const samples: Record<string, MetricSample> = { ...fixed, random };
    const out: Record<string, number[]> = {};
    for (const s of SERIES) {
      const m = samples[s.id];
      out[s.id] = view === 'khinchin' ? runningGeometricMean(m.terms) : m.logQ.map((l, i) => l / (i + 1));
    }
    return out;
  }, [view, random, fixed]);

  const n = Math.max(...SERIES.map((s) => curves[s.id].length));
  const target = view === 'khinchin' ? KHINCHIN : LEVY;
  // Tall enough that e’s curve (6.5 and 2.1 after 2000 digits) stays on the chart instead of flattening at the top.
  const yRange: [number, number] = view === 'khinchin' ? [1, 7] : [0.4, 2.4];
  const final = (id: string) => curves[id][curves[id].length - 1] ?? Number.NaN;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, n], yRange, { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, n, 4).filter((v) => v >= 1), niceTicks(yRange[0], yRange[1], 4), {
        xLabel: 'number of partial quotients n',
        fmtY: (v) => v.toFixed(1),
      });
      drawCurve(
        ctx,
        plot,
        [
          [1, target],
          [n, target],
        ],
        INK.bound,
        1.5,
        [5, 4]
      );
      for (const s of SERIES) {
        const pts = curves[s.id].map((v, i) => [i + 1, Math.min(yRange[1], Math.max(yRange[0], v))] as [number, number]);
        drawCurve(ctx, plot, pts, s.colour, s.id === 'random' || s.id === 'pi' ? 2 : 1.5);
      }
      label(ctx, `${view === 'khinchin' ? 'Khinchin' : 'Lévy'} ${target.toFixed(4)}`, plot.left + plot.width - 4, plot.y(target) - 10, INK.bound, 'right');
    },
    [curves, view, n]
  );

  const piDev = Math.abs(final('pi') - target);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Running averages of continued fraction statistics" />
        <div className="grid grid-cols-2 content-start gap-3">
          {SERIES.map((s) => (
            <DemoStat key={s.id} value={Number.isFinite(final(s.id)) ? final(s.id).toFixed(4) : '—'} label={`${s.label}, after ${curves[s.id].length} terms`} />
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="statistic"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'khinchin', label: 'geometric mean (Khinchin)' },
              { value: 'levy', label: '(log qₙ)/n (Lévy)' },
            ]}
          />
          <ActionButton onClick={() => setSeed((x) => x + 1)}>New random number</ActionButton>
        </div>
        <Legend>
          {SERIES.map((s) => (
            <Key key={s.id} colour={s.colour}>
              {s.label}
            </Key>
          ))}
          <Key colour={INK.bound} dashed>
            the almost-everywhere limit
          </Key>
        </Legend>
        <DemoCallout tone="teal">
          {view === 'khinchin'
            ? `The random number and π both settle near ${KHINCHIN.toFixed(3)}; π is ${piDev.toFixed(3)} away after ${curves.pi.length} terms. Nobody has proved that π’s geometric mean tends to Khinchin’s constant, or for any explicit number at all except ones built for the purpose. e climbs without limit, because its terms 2, 4, 6, … grow, and √2 = [1; 2, 2, 2, …] sits at exactly 2: special numbers are exactly the exceptions that a measure-zero set allows.`
            : `(log qₙ)/n measures how fast the denominators grow. For almost every number it tends to π²/(12 log 2) ≈ ${LEVY.toFixed(4)}; π gives ${final('pi').toFixed(4)} here. √2 has qₙ growing like (1 + √2)ⁿ, so its line sits at log(1 + √2) ≈ 0.881, and e’s growing terms push its curve slowly upwards.`}
        </DemoCallout>
        <DemoNote>
          Each number is expanded only as far as {DIGITS} certain digits determine. The random number is a fresh uniformly random {DIGITS}-digit decimal from a
          seeded generator (number {seed}).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

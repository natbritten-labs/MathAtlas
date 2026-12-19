'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { BORTKIEWICZ_ALL, BORTKIEWICZ_TEN, EXCLUDED_CORPS, HORSE_KICKS, HORSE_KICK_YEARS } from '@/lib/probability/horse-kicks';
import { countTable } from '@/lib/probability/poisson-process';
import { mulberry32, poisson } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * Bortkiewicz's horse-kick data: deaths from horse kicks in Prussian army corps, 1875–1894. The
 * grid shows every corps-year; the chart compares how many corps-years had 0, 1, 2, … deaths with
 * the Poisson distribution of the same mean. A simulated army of the same size shows how far a
 * genuinely Poisson table strays by chance.
 */

const MAX = 4;

export function HorseKicksDemo() {
  const [which, setWhich] = useState<'all' | 'ten'>('all');
  const [simulated, setSimulated] = useState(false);
  const [seed, setSeed] = useState(1);
  const rows = useMemo(() => (which === 'all' ? HORSE_KICKS : HORSE_KICKS.filter((r) => !EXCLUDED_CORPS.includes(r.corps))), [which]);
  const real = useMemo(() => rows.flatMap((r) => r.deaths), [rows]);
  const realTable = countTable(real, MAX);

  const fake = useMemo(() => {
    const rng = mulberry32(seed * 1898 + real.length);
    return real.map(() => poisson(rng, realTable.mean));
  }, [seed, real, realTable.mean]);
  const counts = simulated ? fake : real;
  const table = countTable(counts, MAX);
  const printed = which === 'all' ? BORTKIEWICZ_ALL : BORTKIEWICZ_TEN;
  const matches = realTable.observed.every((o, k) => o === printed[k]);
  const chi = table.observed.reduce((s, o, k) => s + (o - table.expected[k]) ** 2 / table.expected[k], 0);

  let callout = simulated
    ? `This is a made-up army: ${int(counts.length)} corps-years drawn from a Poisson distribution with mean ${fix(realTable.mean, 2)}. Its counts wobble around the curve by about as much as the real ones do, which is the point: the real data look like pure chance.`
    : `${int(counts.length)} corps-years with ${int(real.reduce((a, b) => a + b, 0))} deaths, a mean of ${fix(table.mean, 3)} a year. The Poisson distribution with that mean predicts ${table.expected.map((e) => fix(e, 1)).join(', ')} corps-years with 0, 1, 2, 3 and 4 or more deaths; the records show ${table.observed.join(', ')}.`;
  callout += ` The variance is ${fix(table.variance, 3)} against a mean of ${fix(table.mean, 3)}; for a Poisson count they are equal. The chi-squared distance between observed and expected is ${fix(chi, 2)}.`;
  if (!simulated) callout += matches ? ' These counts are exactly the ones Bortkiewicz printed in 1898.' : '';

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={rows.length * 13 + 32} label={`Deaths by horse kick for ${rows.length} Prussian army corps, by year, 1875 to 1894.`}>
          {(w) => {
            const left = 34;
            const cw = (w - left - 6) / 20;
            const ch = 12;
            return (
              <>
                {rows.map((r, i) => (
                  <g key={r.corps}>
                    <text x={left - 4} y={14 + i * (ch + 1) + 9} fontSize={10} fill={INK.dim} textAnchor="end">
                      {r.corps}
                    </text>
                    {(simulated ? fake.slice(i * 20, i * 20 + 20) : r.deaths).map((d, j) => (
                      <rect
                        key={j}
                        x={left + j * cw}
                        y={14 + i * (ch + 1)}
                        width={Math.max(1, cw - 1)}
                        height={ch}
                        fill={d === 0 ? INK.panel : INK.fail}
                        fillOpacity={d === 0 ? 1 : Math.min(1, 0.3 + 0.2 * d)}
                      />
                    ))}
                  </g>
                ))}
                {[0, 5, 10, 15, 19].map((j) => (
                  <text key={j} x={left + j * cw + cw / 2} y={14 + rows.length * (ch + 1) + 12} fontSize={10} fill={INK.dim} textAnchor="middle">
                    {HORSE_KICK_YEARS[j]}
                  </text>
                ))}
              </>
            );
          }}
        </PixelSvg>
        <BarChart
          labels={['0', '1', '2', '3', '4+']}
          observed={table.observed}
          exact={table.expected}
          formatY={(v) => String(Math.round(v))}
          xLabel="deaths in a corps in a year"
          yLabel="corps-years"
          label="Number of corps-years with each count of deaths, against the Poisson prediction."
        />
        <Legend
          items={[
            { colour: INK.fail, label: 'deaths (darker = more)' },
            { colour: INK.sim, label: simulated ? 'simulated army' : 'records' },
            { colour: INK.exact, label: 'Poisson, same mean', outline: true },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup
          aria-label="Corps"
          options={[
            { value: 'all', label: 'All 14 corps' },
            { value: 'ten', label: 'Bortkiewicz’s 10 corps' },
          ]}
          value={which}
          onValueChange={setWhich}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={simulated} onPressedChange={setSimulated}>
            Simulated army
          </ToggleButton>
          {simulated && <ActionButton onClick={() => setSeed((s) => s + 1)}>Simulate again</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fix(table.mean, 3)} label="mean deaths a year" />
          <DemoStat value={fix(table.variance, 3)} label="variance" />
          <DemoStat value={fix(chi, 2)} label="chi-squared distance" tone="cyan" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Data: L. von Bortkiewicz, Das Gesetz der kleinen Zahlen (1898), from Prussian official statistics; transcribed from Peter M. Lee&rsquo;s history of statistics
          pages at the University of York. Public domain. Bortkiewicz&rsquo;s second comparison left out the Guard (G) and corps I, VI and XI, which were organised
          differently. Variance uses n − 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

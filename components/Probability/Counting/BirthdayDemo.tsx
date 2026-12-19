'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { birthdayGroup, birthdayShared, birthdayThreshold, expectedSharedPairs } from '@/lib/probability/counting';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The birthday problem. The cyan curve is the exact chance that some two of n people share a
 * birthday; amber dots are simulated rooms. Below, one room's birthdays on a strip of the year,
 * with the first shared day marked.
 */

const ROOMS = 2000;

/** The right end of the chart: about 4.2√days, 80 for a year. */
const maxPeople = (days: number) => Math.round(4.2 * Math.sqrt(days));

export function BirthdayDemo() {
  const [n, setN] = useState(23);
  const [days, setDays] = useState(365);
  const [seed, setSeed] = useState(1);
  const exact = birthdayShared(n, days);

  const sims = useMemo(() => {
    const rng = mulberry32(seed * 31 + days);
    const out: [number, number][] = [];
    const top = maxPeople(days);
    const sizes = Array.from({ length: 12 }, (_, i) => Math.round(2 + ((top - 2) * i) / 11)).filter((s, i, a) => a.indexOf(s) === i);
    for (const size of sizes) {
      let hits = 0;
      for (let r = 0; r < 400; r++) if (birthdayGroup(rng, size, days).pair) hits++;
      out.push([size, hits / 400]);
    }
    return out;
  }, [seed, days]);

  const here = useMemo(() => {
    const rng = mulberry32(seed * 7 + n + days * 3);
    let hits = 0;
    for (let r = 0; r < ROOMS; r++) if (birthdayGroup(rng, n, days).pair) hits++;
    return hits / ROOMS;
  }, [seed, n, days]);

  const room = useMemo(() => birthdayGroup(mulberry32(seed * 101 + n), n, days), [seed, n, days]);
  const sharedDay = room.pair ? room.birthdays[room.pair[0]] : -1;
  const half = birthdayThreshold(days, 0.5);
  const xMax = maxPeople(days);
  const curve = Array.from({ length: xMax + 1 }, (_, m) => [m, birthdayShared(m, days)] as [number, number]);

  const callout =
    `With ${n} people and ${days} equally likely birthdays, the chance that some pair shares one is ${pct(exact)}; in ${int(ROOMS)} simulated rooms it happened ${pct(here)} of the time. ` +
    (n < half
      ? `It passes one half at ${half} people.`
      : n === half
        ? `This is the smallest room where a match is more likely than not. The surprise is the pairs: ${n} people make C(${n}, 2) = ${int((n * (n - 1)) / 2)} pairs, each matching with chance 1/${days}.`
        : `On average there are ${expectedSharedPairs(n, days).toFixed(2)} matching pairs in a room this size.`) +
    (days !== 365 ? ` With ${days} days it takes about √(2 ln 2 · ${days}) ≈ ${Math.sqrt(2 * Math.log(2) * days).toFixed(1)} people.` : '');

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={[{ points: curve, colour: INK.exact, width: 2 }]}
          xDomain={[0, xMax]}
          yDomain={[0, 1]}
          refs={[{ y: 0.5, colour: INK.dim, label: '½' }]}
          xLabel="people in the room"
          yLabel="P(shared birthday)"
          formatY={(v) => `${Math.round(v * 100)}%`}
          label="Chance of a shared birthday against group size: exact curve and simulated rooms."
        >
          {({ x, y }) => (
            <>
              {sims.map(([s, p]) => (
                <circle key={s} cx={x(s)} cy={y(p)} r={4} fill={INK.sim} />
              ))}
              <line x1={x(n)} x2={x(n)} y1={y(0)} y2={y(1)} stroke={INK.pick} strokeDasharray="3 3" />
              <circle cx={x(n)} cy={y(exact)} r={5} fill="none" stroke={INK.pick} strokeWidth={2} />
            </>
          )}
        </LineChart>
        <PixelSvg height={56} label={`One room of ${n}: birthdays marked on the year.`}>
          {(w) => {
            const x = linear(0, days, 10, w - 10);
            return (
              <>
                <rect x={10} y={20} width={w - 20} height={14} fill="rgba(255,255,255,0.05)" />
                {room.birthdays.map((d, i) => (
                  <rect key={i} x={x(d) - 1} y={18} width={2.5} height={18} fill={d === sharedDay ? INK.event : INK.sim} />
                ))}
                <text x={10} y={12} fontSize={FONT.tick} fill={INK.dim}>
                  one room: {room.pair ? `people ${room.pair[0] + 1} and ${room.pair[1] + 1} share day ${sharedDay + 1}` : 'no shared birthday'}
                </text>
                <text x={10} y={50} fontSize={FONT.tick} fill={INK.dim}>
                  day 1
                </text>
                <text x={w - 10} y={50} fontSize={FONT.tick} fill={INK.dim} textAnchor="end">
                  day {days}
                </text>
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.exact, label: 'exact' },
            { colour: INK.sim, label: 'simulated, 400 rooms each' },
            { colour: INK.event, label: 'shared day' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <LabeledSlider label="People in the room" value={n} min={2} max={xMax} onValueChange={(v) => setN(Math.round(v))} />
        <OptionGroup
          aria-label="Days in the year"
          options={[
            { value: 365, label: '365 days' },
            { value: 100, label: '100 days' },
            { value: 12, label: '12 months' },
          ]}
          value={days}
          onValueChange={(v) => {
            setDays(v);
            setN(Math.min(maxPeople(v), Math.max(2, birthdayThreshold(v))));
          }}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New rooms</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(exact)} label="exact" tone="cyan" />
          <DemoStat value={pct(here)} label={`simulated, ${int(ROOMS)} rooms`} />
          <DemoStat value={half} label="people for a better-than-even chance" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Exact: 1 − (365/365)(364/365)⋯((365 − n + 1)/365). Birthdays are taken as equally likely and 29 February is ignored; real birthdays cluster a little, which makes a match slightly more likely.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

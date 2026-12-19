'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { headways, inspection, simulatePassengers, waitAt, type Schedule } from '@/lib/probability/poisson-process';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int } from '../shared/format';

/**
 * The waiting-time paradox. Buses come every 10 minutes on average. If you turn up at a random
 * moment, how long do you wait? Five minutes only if they keep to a perfect timetable. A random
 * arrival is more likely to land in a long gap than a short one, so the gap you experience is
 * longer than the average gap.
 */

const MEAN = 10;
const BUSES = 2000;
const VIEW = 90;
const PASSENGERS = 20_000;

const SCHEDULES: { value: Schedule; label: string }[] = [
  { value: 'regular', label: 'On timetable' },
  { value: 'bunched', label: 'In pairs' },
  { value: 'random', label: 'At random' },
];

export function BusesDemo() {
  const [schedule, setSchedule] = useState<Schedule>('random');
  const [seed, setSeed] = useState(1);
  const [arrive, setArrive] = useState(37);
  // The chart's drawing width, measured the same way PixelSvg measures it (never below 240).
  const [boxRef, boxWidth] = useWidth<HTMLDivElement>(400);
  const width = Math.max(240, boxWidth);

  const hs = useMemo(() => headways(mulberry32(seed * 911 + schedule.length), schedule, MEAN, BUSES), [seed, schedule]);
  const theory = inspection(hs);
  const sim = useMemo(() => simulatePassengers(mulberry32(seed * 31 + 7), hs, PASSENGERS), [hs, seed]);
  const you = waitAt(hs, arrive);

  const stops: number[] = [];
  let t = 0;
  for (const h of hs) {
    t += h;
    if (t > VIEW) break;
    stops.push(t);
  }

  let callout = `Buses come every ${MEAN} minutes on average. You arrived at minute ${arrive.toFixed(1)}, in a gap of ${fix(you.gap, 1)} minutes, and waited ${fix(you.wait, 1)}.`;
  callout += ` Over ${int(PASSENGERS)} passengers turning up at random, the average wait is ${fix(sim.meanWait, 2)} minutes and the average gap they land in is ${fix(sim.meanGap, 2)} minutes.`;
  if (schedule === 'regular') callout += ' With a perfect timetable every gap is 10 minutes, so the wait is half of that: the naive answer is right.';
  else if (schedule === 'bunched')
    callout += ` Pairs of buses leave gaps of 2 and 18 minutes. Most passengers land in the long gaps, so the expected wait is E[H²]/(2E[H]) = ${fix(theory.expectedWait, 2)} minutes, not 5.`;
  else
    callout += ' With buses arriving at random (exponential gaps), the expected wait is the full 10 minutes, and the gap you land in averages 20: twice the average gap. Long gaps are more likely to contain you.';

  return (
    <DemoFrame>
      <ChartPanel>
        <div ref={boxRef}>
          <PixelSvg height={92} label={`Bus arrivals over the first ${VIEW} minutes. Tap the line to choose when you arrive.`}
            onPointer={(p) => {
              if (p?.down) setArrive(Math.max(0, Math.min(VIEW, ((p.x - 10) * VIEW) / Math.max(1, width - 20))));
            }}
          >
            {(w) => {
              const x = (s: number) => 10 + ((w - 20) * s) / VIEW;
              const gapStart = arrive - (you.gap - you.wait);
              return (
                <>
                  <rect x={x(gapStart)} width={Math.max(0, x(Math.min(VIEW, gapStart + you.gap)) - x(gapStart))} y={22} height={28} fill={INK.event} fillOpacity={0.15} />
                  <line x1={x(0)} x2={x(VIEW)} y1={36} y2={36} stroke={INK.axis} />
                  {stops.map((s, i) => (
                    <rect key={i} x={x(s) - 3} y={24} width={6} height={24} rx={1.5} fill={INK.sim} />
                  ))}
                  <line x1={x(arrive)} x2={x(Math.min(VIEW, arrive + you.wait))} y1={36} y2={36} stroke={INK.event} strokeWidth={3} />
                  <circle cx={x(arrive)} cy={36} r={6} fill={INK.pick} />
                  {Array.from({ length: VIEW / 15 + 1 }, (_, i) => i * 15).map((m) => (
                    <text key={m} x={x(m)} y={74} fontSize={11} fill={INK.dim} textAnchor={m === 0 ? 'start' : m === VIEW ? 'end' : 'middle'}>
                      {m}
                    </text>
                  ))}
                  <text x={x(VIEW / 2)} y={88} fontSize={11} fill={INK.dim} textAnchor="middle">
                    minutes
                  </text>
                </>
              );
            }}
          </PixelSvg>
        </div>
        <Legend
          items={[
            { colour: INK.sim, label: 'bus' },
            { colour: INK.pick, label: 'you arrive' },
            { colour: INK.event, label: 'your wait, in your gap' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <OptionGroup aria-label="Bus schedule" options={SCHEDULES} value={schedule} onValueChange={setSchedule} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setArrive((a) => Math.max(0, a - 1))}>1 min earlier</ActionButton>
          <ActionButton onClick={() => setArrive((a) => Math.min(VIEW, a + 1))}>1 min later</ActionButton>
          <ActionButton onClick={() => setArrive(mulberry32(Math.round(arrive * 977) + seed)() * VIEW)}>Arrive at random</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New buses</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fix(theory.naiveWait, 1)} min`} label="naive wait, half the average gap" />
          <DemoStat value={`${fix(theory.expectedWait, 2)} min`} label="expected wait, E[H²]/2E[H]" tone="cyan" />
          <DemoStat value={`${fix(sim.meanWait, 2)} min`} label="simulated passengers" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Tap or drag on the time line to choose when you arrive. The expected wait is computed from the {int(BUSES)} simulated gaps H, and equals half the average gap
          only when every gap is the same.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

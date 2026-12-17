'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/Fourier/shared/kit';
import { colourOf, INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { SAN_FRANCISCO_CONSTITUENTS, SAN_FRANCISCO_PREDICTIONS, SAN_FRANCISCO_PREDICTIONS_START } from '@/lib/fourier/tide-data';
import { astronomicalAngles, constituentAngle, constituentHeight, periodHours, rms } from '@/lib/fourier/tides';

/**
 * A tide-predicting machine for San Francisco. Each constituent is a crank turning at its own
 * speed; the predicted tide is the sum of their heights. NOAA's official predictions for January
 * 2026 are drawn in orange to check against.
 */

const HOUR = 36e5;
const BY_SIZE = [...SAN_FRANCISCO_CONSTITUENTS].sort((a, b) => b.amplitude - a.amplitude);
const BIG = BY_SIZE.slice(0, 8);
const SMALL = BY_SIZE.slice(8);
const HOURS = SAN_FRANCISCO_PREDICTIONS.length;
const SPAN = 96; // hours shown
const W = 640;
const H = 230;
const FRIENDLY: Record<string, string> = {
  M2: 'Moon, twice a day',
  K1: 'Moon and Sun, daily',
  O1: 'Moon, daily',
  S2: 'Sun, twice a day',
  N2: 'Moon’s distance',
  P1: 'Sun, daily',
  SA: 'yearly (seasons)',
  Q1: 'Moon’s distance, daily',
};

/** Every constituent's height at every hour of January, computed once. */
function contributions(): Float64Array[] {
  return SAN_FRANCISCO_CONSTITUENTS.map((c) => {
    const out = new Float64Array(HOURS);
    for (let i = 0; i < HOURS; i++) {
      const t = SAN_FRANCISCO_PREDICTIONS_START + i * HOUR;
      out[i] = constituentHeight(c, t, astronomicalAngles(t));
    }
    return out;
  });
}

const dateLabel = (hour: number) => {
  const d = new Date(SAN_FRANCISCO_PREDICTIONS_START + hour * HOUR);
  return `${d.getUTCDate()} Jan`;
};

export function TidePredictor() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<Set<string>>(() => new Set(['M2']));
  const [smallOn, setSmallOn] = useState(false);
  const [startDay, setStartDay] = useState(1);
  const [cursor, setCursor] = useState(0);
  const [running, setRunning] = useState(false);
  const parts = useMemo(contributions, []);

  const used = useMemo(
    () => SAN_FRANCISCO_CONSTITUENTS.map((c, i) => [c, i] as const).filter(([c]) => on.has(c.name) || (smallOn && SMALL.includes(c))),
    [on, smallOn],
  );
  const total = useMemo(() => {
    const out = new Float64Array(HOURS);
    for (const [, i] of used) for (let h = 0; h < HOURS; h++) out[h] += parts[i][h];
    return out;
  }, [used, parts]);
  const error = rms(total, SAN_FRANCISCO_PREDICTIONS);

  const start = (startDay - 1) * 24;
  const end = Math.min(HOURS - 1, start + SPAN);
  const hours = useMemo(() => Float64Array.from({ length: end - start + 1 }, (_, k) => start + k), [start, end]);
  const frame = useMemo(() => makeFrame(W, H, [start, end], [-1.4, 1.4], { left: 38, right: 22, bottom: 24, top: 12 }), [start, end]);
  const noaa = hours.map((h) => SAN_FRANCISCO_PREDICTIONS[h]);
  const ours = hours.map((h) => total[h]);

  const at = start + cursor;
  const atMs = SAN_FRANCISCO_PREDICTIONS_START + at * HOUR;
  const angles = useMemo(() => astronomicalAngles(atMs), [atMs]);

  useLoop(ref, running, (dt) => {
    setCursor((c) => {
      const next = c + dt * 12; // twelve hours of tide per second
      if (next >= end - start) {
        setRunning(false);
        return end - start;
      }
      return next;
    });
  });

  const toggle = (name: string) => {
    const next = new Set(on);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setOn(next);
  };

  const count = used.length;
  let message: string;
  if (count === 0) message = 'Switch on a constituent: each is a cosine with its own period, set by the Moon and Sun.';
  else if (count === 1 && on.has('M2'))
    message = `M2 alone, the Moon’s twice-daily pull, is a perfectly regular wave with period ${fmt(periodHours(BIG[0].speed), 2)} hours. San Francisco’s real tide is lopsided: one high tide a day is much higher than the other. Add K1 and O1 to get it.`;
  else if (error > 0.15) message = `${count} constituents, still ${fmt(100 * error, 1)} cm off on average. The daily constituents K1 and O1 are what make successive high tides unequal here.`;
  else if (error > 0.04)
    message = `${count} constituents get within ${fmt(100 * error, 1)} cm on average. Kelvin’s first machine, built in 1872–73, summed ten; the small ones adjust the shape and the spring–neap cycle.`;
  else
    message = `${count} constituents: our sum agrees with NOAA’s official prediction to ${fmt(100 * error, 1)} cm on average over the whole month. The small remainder comes from details this machine simplifies: NOAA’s small M1 constituent is left out and the nodal corrections are approximate.`;

  const crankR = 26;
  return (
    <DemoFrame>
      <div ref={ref} className="p-3 sm:p-4">
        <svg viewBox={`0 0 ${W} 112`} width="100%" className="mb-2 block rounded" style={{ background: INK.background }} role="img" aria-label="The machine's cranks, one per constituent, each turned to its current angle; switched-off cranks are faded">
          {BIG.map((c, k) => {
            const cx = 40 + k * 80;
            const cy = 48;
            const active = on.has(c.name);
            const r = 6 + crankR * Math.sqrt(c.amplitude / BIG[0].amplitude);
            const a = (constituentAngle(c, atMs, angles) * Math.PI) / 180;
            const colour = colourOf(k);
            return (
              <g key={c.name} opacity={active ? 1 : 0.3} style={{ cursor: 'pointer' }} onClick={() => toggle(c.name)}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke={colour} strokeWidth={1.5} />
                <line x1={cx} y1={cy} x2={cx + r * Math.sin(a)} y2={cy - r * Math.cos(a)} stroke={colour} strokeWidth={2.5} strokeLinecap="round" />
                <circle cx={cx + r * Math.sin(a)} cy={cy - r * Math.cos(a)} r={3} fill={colour} />
                <text x={cx} y={94} textAnchor="middle" fontSize={11} fill={INK.text}>
                  {c.name}
                </text>
                <text x={cx} y={106} textAnchor="middle" fontSize={9} fill={INK.dim}>
                  {c.name === 'SA' ? '365 days' : `${fmt(periodHours(c.speed), 1)} h`}
                </text>
              </g>
            );
          })}
        </svg>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Tide height at San Francisco over four days: NOAA's prediction in orange and the machine's sum in violet">
          <Axes
            frame={frame}
            xTicks={Array.from({ length: 5 }, (_, d) => start + 24 * d).filter((h) => h <= end)}
            formatX={dateLabel}
            yTicks={[-1, 0, 1]}
            yLabel="metres above mean sea level"
          />
          <path d={linePath(hours, noaa, frame)} fill="none" stroke={INK.data} strokeWidth={4} opacity={0.55} />
          {count > 0 && <path d={linePath(hours, ours, frame)} fill="none" stroke={INK.signal} strokeWidth={2} />}
          <line x1={frame.x(at)} x2={frame.x(at)} y1={frame.top} y2={frame.bottom} stroke={INK.highlight} strokeDasharray="3 3" opacity={0.7} />
          <circle cx={frame.x(at)} cy={frame.y(total[Math.round(at)] ?? 0)} r={4} fill={INK.highlight} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${count} / ${SAN_FRANCISCO_CONSTITUENTS.length}`} label="constituents" />
          <DemoStat value={`${fmt(100 * error, 1)} cm`} label="rms vs NOAA, all January" tone={error < 0.04 ? 'emerald' : undefined} />
          <DemoStat value={`${fmt(total[Math.round(at)] ?? 0, 2)} m`} label={`height at ${dateLabel(at)} ${String(Math.round(at) % 24).padStart(2, '0')}:00 UTC`} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          {BIG.map((c) => (
            <ToggleButton key={c.name} pressed={on.has(c.name)} onPressedChange={() => toggle(c.name)} aria-label={`${c.name}: ${FRIENDLY[c.name]}`}>
              {c.name}
            </ToggleButton>
          ))}
          <ToggleButton pressed={smallOn} onPressedChange={setSmallOn}>
            {SMALL.length} small ones
          </ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setCursor(0);
              setRunning(true);
            }}
          >
            {running ? 'Restart the machine' : 'Turn the handle'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setOn(new Set(BIG.map((c) => c.name)));
              setSmallOn(true);
            }}
          >
            All constituents
          </ActionButton>
          <ActionButton
            onClick={() => {
              setOn(new Set(['M2']));
              setSmallOn(false);
            }}
          >
            M2 only
          </ActionButton>
        </div>
        <LabeledSlider
          label="first day shown (January 2026)"
          value={startDay}
          min={1}
          max={28}
          onValueChange={(d) => {
            setStartDay(d);
            setCursor(0);
          }}
        />
        <DemoNote>
          Constituent amplitudes and phases for station 9414290, San Francisco, and NOAA’s hourly predictions for January 2026 (heights above mean sea level,
          times in UTC), from NOAA CO-OPS, retrieved 13 December 2026 (public domain). Each crank’s size shows its amplitude; click one to switch it. The
          machine adds the nodal corrections for the Moon’s 18.6-year cycle; NOAA’s M1 constituent (1.1 cm) is left out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

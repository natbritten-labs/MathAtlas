'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { inSieve, oddSieve } from '@/lib/number-theory/landscape';
import { primeRace } from '@/lib/number-theory/progressions';
import { Axes, Board, Caption, PixelSvg, Reading, Readings, clamp, count, linear, list, niceTicks, useLoop, useStill } from '../shared/Kit';
import { INK, piece } from '../shared/palette';

const SIEVED = 3_000_000;
const WHEELS = [{ value: 4, label: '4' }, { value: 3, label: '3' }, { value: 8, label: '8' }, { value: 10, label: '10' }, { value: 5, label: '5' }, { value: 12, label: '12' }];
const LENGTHS = [{ value: 1000, label: '1,000' }, { value: 30_000, label: '30,000' }, { value: 700_000, label: '700,000' }, { value: SIEVED, label: '3 million' }];
const SAMPLES = 700;

/** Primes sorted by remainder, racing. */
export function PrimeRace() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [bits, setBits] = useState<Uint8Array | null>(null);
  useEffect(() => { const id = setTimeout(() => setBits(oddSieve(SIEVED)), 0); return () => clearTimeout(id); }, []);
  const [m, setM] = useState(4);
  const [limit, setLimit] = useState(30_000);
  const [t, setT] = useState(1);
  const [running, setRunning] = useState(false);
  useLoop(box, running && !still, (dt) => setT((v) => { if (v + dt / 9 >= 1) { setRunning(false); return 1; } return v + dt / 9; }));
  const race = useMemo(() => (bits ? primeRace((n) => inSieve(bits, n), m, limit, SAMPLES) : null), [bits, m, limit]);
  const lanes = race?.lanes ?? [];
  const i = race ? clamp(Math.round(t * (race.at.length - 1)), 0, race.at.length - 1) : 0;
  const now = race ? race.counts.map((c) => c[i]) : [];
  const front = Math.max(1, ...now);
  const average = race ? race.at.map((_, k) => race.counts.reduce((s, c) => s + c[k], 0) / lanes.length) : [];
  const spread = race ? Math.max(2, ...race.counts.flatMap((c) => c.map((v, k) => Math.abs(v - average[k])))) * 1.1 : 1;
  const leaders = lanes.filter((_, k) => now[k] === front);
  const squares = new Set(lanes.map((a) => (a * a) % m));
  const total = race ? race.ahead.reduce((a, b) => a + b, 0) : 0;
  const go = () => { if (still) setT((v) => (v >= 1 ? 0.1 : Math.min(1, v + 0.1))); else { if (t >= 1) setT(0); setRunning((r) => !r); } };
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>Each runner takes one step for every prime with its remainder on division by {m}. Runners far apart here are only a few steps apart: the front of the track is magnified.</Caption>
        <PixelSvg height={lanes.length * 40 + 8} label={`The race modulo ${m} at ${race?.at[i] ?? 0}`}>
          {(w) => {
            const back = Math.max(4, front - Math.min(...now, front));
            const x = (v: number) => w - 40 - ((front - v) / (back * 1.25)) * (w - 130);
            return lanes.map((a, k) => (
              <g key={a} transform={`translate(0 ${k * 40 + 4})`}>
                <rect x={0} y={2} width={w} height={34} rx={4} fill={INK.panel} />
                <text x={8} y={24} fontSize={14} fontWeight={600} fill={piece(k)}>{a}{squares.has(a) ? ' □' : ''}</text>
                <circle cx={x(now[k])} cy={19} r={11} fill={piece(k)} />
                <text x={x(now[k]) - 17} y={24} fontSize={13} textAnchor="end" fill={INK.text}>{count(now[k] ?? 0)}</text>
              </g>
            ));
          }}
        </PixelSvg>
        <PixelSvg height={(w) => clamp(w * 0.38, 220, 300)} label="Each runner’s distance from the average. Drag along it to move through the race." onPointer={(p) => { if (!p?.down) return; const w = box.current?.querySelector('svg')?.clientWidth ?? 600; setRunning(false); setT(clamp((p.x - 44) / (w - 56), 0, 1)); }}>
          {(w, h) => {
            const b = { left: 44, right: w - 12, top: 28, bottom: h - 34 };
            const [x, y] = [linear(0, limit, b.left, b.right), linear(-spread, spread, b.bottom, b.top)];
            return race && (
              <>
                <Axes box={b} x={x} y={y} xTicks={niceTicks(0, limit, w < 480 ? 3 : 6)} yTicks={niceTicks(-spread, spread, 5)} xLabel="numbers so far" yLabel="ahead of the average" />
                <line x1={b.left} x2={b.right} y1={y(0)} y2={y(0)} stroke={INK.axis} />
                <line x1={x(race.at[i])} x2={x(race.at[i])} y1={b.top} y2={b.bottom} stroke={INK.white} strokeOpacity={0.6} />
                {race.counts.map((c, k) => <polyline key={lanes[k]} points={c.slice(0, i + 1).map((v, j) => `${x(race.at[j]).toFixed(1)},${y(v - average[j]).toFixed(1)}`).join(' ')} fill="none" stroke={piece(k)} strokeWidth={1.7} strokeDasharray={squares.has(lanes[k]) ? '5 3' : undefined} />)}
              </>
            );
          }}
        </PixelSvg>
        <Caption>Drag along the graph to any moment of the race. Dashed, and marked □: remainders that are squares on this clock.</Caption>
        <Readings>
          <Reading name="Numbers so far">{count(race?.at[i] ?? 0)}</Reading>
          <Reading name="In front">{leaders.length === lanes.length ? 'all level' : list(leaders.slice(0, 4))}</Reading>
          {lanes.slice(0, 2).map((a, k) => <Reading key={a} name={`${a} alone in front, share of the course`} colour={piece(k)}>{total && race ? `${((100 * race.ahead[k]) / limit).toFixed(1)}%` : '—'}</Reading>)}
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Divide by" value={m} options={WHEELS} onValueChange={(v) => { setM(v); setT(1); }} />
        <OptionGroup aria-label="Length of the course" value={limit} options={LENGTHS} onValueChange={(v) => { setLimit(v); setT(1); setRunning(false); }} />
        <LabeledSlider label="Along the course" value={Math.round(t * 1000)} min={0} max={1000} displayValue={count(race?.at[i] ?? 0)} onValueChange={(v) => { setRunning(false); setT(v / 1000); }} />
        <ActionButton primary onClick={go}>{still ? 'Run on a little' : running ? 'Pause' : t >= 1 ? 'Run it from the start' : 'Run'}</ActionButton>
        <DemoCallout>
          {!race
            ? 'Sieving three million numbers…'
            : m === 4
              ? `Up to ${count(limit)}, remainder 3 is alone in front for ${((100 * race.ahead[1]) / limit).toFixed(1)}% of the way and remainder 1 for ${((100 * race.ahead[0]) / limit).toFixed(race.ahead[0] / limit < 0.01 ? 3 : 1)}%. ${limit >= 30_000 ? 'Remainder 1 first takes the lead at 26,861, and only for a moment.' : 'Remainder 1 never leads here. Try a longer course.'}`
              : `Up to ${count(limit)}, ${list(lanes.map((a, k) => [a, race.ahead[k]] as const).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([a, v]) => `${a} leads alone for ${((100 * v) / limit).toFixed(1)}%`))} of the way.`}
        </DemoCallout>
        <DemoNote>Chebyshev noticed the lean in 1853. In the long run every runner gets an equal share, yet remainders that are not squares tend to be ahead. The primes themselves are even, but the squares of primes count too, and those all land on square remainders.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

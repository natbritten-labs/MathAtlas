'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { birthdayApproximation, birthdayProbability, birthdayRoom, expectedFirstRepeat } from '@/lib/crypto/hashing';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { count } from './shared';

/**
 * The birthday problem: people walk into a room one at a time, each a dot on a 365-day ring, until
 * two share a birthday. Beside it, the exact chance of a shared birthday for k people (23 → 50.7%),
 * and a histogram of when the first match came over many simulated rooms.
 */

const DAYS = 365;
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const MAX_K = 80;
const BATCH = 1000;
const EXPECTED = expectedFirstRepeat(DAYS)!;

function Ring({ room, shown }: { room: number[]; shown: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const R = Math.min(width / 2 - 28, height / 2 - 24);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      const angle = (d: number) => -Math.PI / 2 + ((d + 0.5) / DAYS) * 2 * Math.PI;
      MONTH_STARTS.forEach((d, m) => {
        const a = -Math.PI / 2 + (d / DAYS) * 2 * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + (R - 6) * Math.cos(a), cy + (R - 6) * Math.sin(a));
        ctx.lineTo(cx + (R + 6) * Math.cos(a), cy + (R + 6) * Math.sin(a));
        ctx.stroke();
        const mid = -Math.PI / 2 + ((d + 15) / DAYS) * 2 * Math.PI;
        label(ctx, MONTHS[m], cx + (R + 16) * Math.cos(mid), cy + (R + 16) * Math.sin(mid), INK.dim, 'center');
      });
      const people = room.slice(0, shown);
      const matched = shown === room.length && room.length > 0;
      const matchDay = matched ? room[room.length - 1] : -1;
      people.forEach((d, i) => {
        const a = angle(d);
        const isMatch = d === matchDay;
        const r = isMatch && i === people.length - 1 ? R - 14 : R;
        const colour = isMatch ? INK.attack : i === people.length - 1 ? INK.accent : INK.plain;
        disc(ctx, cx + r * Math.cos(a), cy + r * Math.sin(a), isMatch ? 5 : 4, colour);
      });
      if (matched) {
        const a = angle(matchDay);
        ctx.strokeStyle = INK.attack;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + (R - 7) * Math.cos(a), cy + (R - 7) * Math.sin(a), 13, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const p = birthdayProbability(shown, DAYS) ?? 0;
      label(ctx, `${shown} ${shown === 1 ? 'person' : 'people'}`, cx, cy - 10, INK.text, 'center', '16px ui-sans-serif, system-ui, sans-serif');
      label(ctx, matched ? 'two share a birthday' : `chance of a match: ${(p * 100).toFixed(1)}%`, cx, cy + 12, matched ? INK.attack : INK.dim, 'center');
    },
    [room, shown],
  );
  return <canvas ref={ref} className="h-[300px] w-full" aria-label="A ring of 365 days with a dot for each person’s birthday" />;
}

function ChanceCurve({ k, sizes }: { k: number; sizes: number[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, MAX_K], [0, 1], { left: 44, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60, 70, 80], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'people in the room, k',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const exact: [number, number][] = [];
      const approx: [number, number][] = [];
      for (let i = 0; i <= MAX_K; i++) {
        exact.push([i, birthdayProbability(i, DAYS) ?? NaN]);
        approx.push([i, birthdayApproximation(i, DAYS) ?? NaN]);
      }
      drawCurve(ctx, plot, approx, INK.dim, 1.5, [4, 4]);
      if (sizes.length > 0) {
        // Share of simulated rooms that already had a match with k people in them.
        const sorted = sizes.slice().sort((a, b) => a - b);
        const pts: [number, number][] = [];
        let j = 0;
        for (let i = 0; i <= MAX_K; i++) {
          while (j < sorted.length && sorted[j] <= i) j++;
          pts.push([i, j / sorted.length]);
          pts.push([i + 1, j / sorted.length]);
        }
        drawCurve(ctx, plot, pts, INK.key, 2);
      }
      drawCurve(ctx, plot, exact, INK.measured, 2);
      // The classic mark: 23 people, 50.7%.
      const p23 = birthdayProbability(23, DAYS)!;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(23), plot.y(0));
      ctx.lineTo(plot.x(23), plot.y(p23));
      ctx.lineTo(plot.x(0), plot.y(p23));
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, plot.x(23), plot.y(p23), 4, INK.measured);
      label(ctx, `23 people: ${(p23 * 100).toFixed(1)}%`, plot.x(23) + 8, plot.y(p23) + 12, INK.measured);
      const pk = birthdayProbability(k, DAYS) ?? 0;
      disc(ctx, plot.x(Math.min(k, MAX_K)), plot.y(pk), 5, INK.accent);
    },
    [k, sizes],
  );
  return <canvas ref={ref} className="h-[220px] w-full" aria-label="The chance of a shared birthday against the number of people" />;
}

function Histogram({ sizes }: { sizes: number[] }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (sizes.length === 0) {
        label(ctx, 'Run 1,000 rooms to see when the first match tends to come', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const bins = new Array(MAX_K + 1).fill(0);
      for (const s of sizes) bins[Math.min(MAX_K, s)]++;
      const top = Math.max(...bins) / sizes.length;
      const plot = makePlot(width, height, [0, MAX_K], [0, top * 1.15], { left: 44, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60, 70, 80], [0, top / 2, top], {
        xLabel: 'person who made the first match',
        fmtY: (v) => `${(v * 100).toFixed(1)}%`,
      });
      const bw = plot.width / (MAX_K + 1);
      bins.forEach((b, i) => {
        if (!b) return;
        const y = plot.y(b / sizes.length);
        ctx.fillStyle = INK.keySoft;
        ctx.fillRect(plot.x(i) - bw / 2 + 0.5, y, Math.max(1, bw - 1), plot.y(0) - y);
        ctx.fillStyle = INK.key;
        ctx.fillRect(plot.x(i) - bw / 2 + 0.5, y, Math.max(1, bw - 1), 2);
      });
      // The exact distribution: P(first match at k) = P(k) − P(k − 1).
      const exact: [number, number][] = [];
      for (let i = 1; i <= MAX_K; i++) exact.push([i, (birthdayProbability(i, DAYS) ?? 0) - (birthdayProbability(i - 1, DAYS) ?? 0)]);
      drawCurve(ctx, plot, exact, INK.measured, 1.5);
      const mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
      ctx.strokeStyle = INK.accent;
      ctx.beginPath();
      ctx.moveTo(plot.x(mean), plot.top);
      ctx.lineTo(plot.x(mean), plot.y(0));
      ctx.stroke();
      label(ctx, `mean ${mean.toFixed(1)}`, plot.x(mean) + 6, plot.top + 8, INK.accent);
    },
    [sizes],
  );
  return <canvas ref={ref} className="h-[200px] w-full" aria-label="Histogram of when the first match came" />;
}

export function BirthdayRoomPanel() {
  const [seed, setSeed] = useState(2026);
  const room = useMemo(() => birthdayRoom(seededRng(seed), DAYS), [seed]);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [sizes, setSizes] = useState<number[]>([]);
  const clock = useRef(0);
  const done = shown >= room.length;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.22) return;
    clock.current = 0;
    if (shown + 1 >= room.length) {
      setShown(room.length);
      setRunning(false);
    } else setShown(shown + 1);
  }, running);

  const newRoom = () => {
    setSeed(freshSeed());
    setShown(0);
    clock.current = 0;
    setRunning(true);
  };

  const runBatch = () => {
    const rng = seededRng(freshSeed());
    const more: number[] = [];
    for (let i = 0; i < BATCH; i++) more.push(birthdayRoom(rng, DAYS).length);
    setSizes((s) => s.concat(more));
  };

  const meanSize = sizes.length ? sizes.reduce((a, b) => a + b, 0) / sizes.length : null;
  const by23 = sizes.length ? sizes.filter((s) => s <= 23).length / sizes.length : null;
  const matchDay = done ? room[room.length - 1] : null;
  const firstWith = matchDay === null ? -1 : room.indexOf(matchDay);

  return (
    <>
      <div className="grid gap-2 p-4 md:grid-cols-2">
        <Ring room={room} shown={shown} />
        <div className="space-y-2">
          <ChanceCurve k={shown} sizes={sizes} />
          <Histogram sizes={sizes} />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && done) setShown(0);
            clock.current = 0;
            setRunning(!running);
          }}
          onStep={() => setShown(Math.min(room.length, shown + 1))}
          onReset={() => {
            setRunning(false);
            setShown(0);
          }}
        >
          <ActionButton onClick={newRoom}>New room</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={runBatch}>Run {BATCH.toLocaleString('en-GB')} rooms</ActionButton>
          <ActionButton onClick={() => setSizes([])} disabled={sizes.length === 0}>
            Clear the histogram
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={shown} label="people in the room" />
          <DemoStat value={`${((birthdayProbability(shown, DAYS) ?? 0) * 100).toFixed(1)}%`} label="chance of a shared birthday by now" />
          <DemoStat value={count(sizes.length)} label="rooms simulated" tone="amber" />
          <DemoStat value={meanSize === null ? '—' : meanSize.toFixed(2)} label={`mean size at first match (exact ${EXPECTED.toFixed(2)})`} tone="amber" />
        </div>
        <DemoCallout tone={done ? 'rose' : undefined}>
          {done
            ? `Person ${room.length} shares a birthday with person ${firstWith + 1}. With ${room.length} people there are ${count((room.length * (room.length - 1)) / 2)} pairs, and each pair matches with chance 1/365: pairs grow like k², which is why the match comes so soon.`
            : by23 !== null
              ? `${(by23 * 100).toFixed(1)}% of the simulated rooms had a match by the 23rd person; the exact answer is 50.7%.`
              : 'Press Play: people walk in one at a time until two share a birthday. Most rooms need far fewer than 183 people (half of 365).'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.plain}>a person’s birthday</Key>
          <Key colour={INK.attack}>the shared day</Key>
          <Key colour={INK.measured}>exact chance</Key>
          <Key colour={INK.dim} dashed>
            approximation 1 − e<sup>−k(k−1)/730</sup>
          </Key>
          <Key colour={INK.key}>simulated rooms</Key>
        </Legend>
        <DemoNote>
          Birthdays are uniform over 365 days (no 29 February, no seasonal bias). The chance with k people is 1 − (364/365)(363/365)⋯((365 − k +
          1)/365).
        </DemoNote>
      </DemoControls>
    </>
  );
}

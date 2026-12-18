'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { HyperLogLog, hllStandardError } from '@/lib/data-structures/sketches';
import { aliceFrequencies, aliceWords } from '@/lib/data-structures/trie';
import { INK } from '../shared/palette';

const COUNTS = Array.from({ length: 25 }, (_, i) => Math.round(10 ** (2 + i / 6)));

/** Feed up to a million distinct items to a HyperLogLog sketch and watch its estimate track the truth. */
export function HyperLogLogDemo() {
  const [p, setP] = useState(10);
  const [k, setK] = useState(COUNTS.length - 1);
  const [seed, setSeed] = useState(2);
  const runs = useMemo(() => {
    const h = new HyperLogLog(p);
    const base = seed * 10_000_019;
    let next = 0;
    return COUNTS.map((n) => {
      for (; next < n; next++) h.add(base + next);
      const tally: number[] = new Array(33).fill(0);
      for (const r of h.registers) tally[r]++;
      return { n, estimate: h.estimate(), tally };
    });
  }, [p, seed]);
  const alice = useMemo(() => {
    const h = new HyperLogLog(p);
    for (const w of aliceWords()) h.add(w);
    return h.estimate();
  }, [p]);
  const m = 2 ** p;
  const se = hllStandardError(m) * 100;
  const now = runs[k];
  const error = ((now.estimate - now.n) / now.n) * 100;
  const bytes = (m * 6) / 8;
  const size = bytes >= 1024 ? `${bytes / 1024} KB` : `${bytes} bytes`;
  const top = Math.max(...now.tally);
  const last = now.tally.reduce((b, c, i) => (c ? i : b), 0);
  const limit = Math.max(3 * se, ...runs.map((r) => Math.abs((r.estimate - r.n) / r.n) * 100)) * 1.1;
  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <CountChart
          logY={false}
          xLabel="distinct items seen"
          yLabel="error of the estimate, %"
          label="Error of a HyperLogLog estimate against the number of distinct items"
          height={230}
          yRange={[-limit, limit]}
          series={[
            { label: 'this run', colour: INK.item, points: runs.map((r) => [r.n, ((r.estimate - r.n) / r.n) * 100] as [number, number]) },
            { label: '+ the standard error, 1.04/√m', colour: INK.theory, dashed: true, points: COUNTS.map((n) => [n, se] as [number, number]) },
            { label: '− the standard error', colour: INK.theory, dashed: true, points: COUNTS.map((n) => [n, -se] as [number, number]) },
            { label: 'now', colour: INK.current, dotsOnly: true, points: [[now.n, error]] },
          ]}
        />
        <PixelSvg height={130} label="How many registers hold each value">
          {(w, h) => {
            const slots = Math.max(16, last + 2);
            const bw = (w - 16) / slots;
            return (
              <g>
                <text x={8} y={13} fontSize={FONT.label} fill={INK.text}>
                  registers holding each value
                </text>
                {now.tally.slice(0, slots).map((c, v) => (
                  <g key={v}>
                    <rect x={8 + v * bw + 1} y={h - 18 - (c / top) * (h - 40)} width={bw - 2} height={(c / top) * (h - 40)} fill={INK.special} />
                    <text x={8 + (v + 0.5) * bw} y={h - 5} textAnchor="middle" fontSize={10} fill={INK.dim}>
                      {slots <= 18 || v % 2 === 0 ? v : ''}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Distinct items" value={k} min={0} max={COUNTS.length - 1} displayValue={now.n.toLocaleString('en-US')} onValueChange={setK} />
        <LabeledSlider label="Registers, m" value={p} min={4} max={14} displayValue={`${m.toLocaleString('en-US')} (${size})`} onValueChange={setP} />
        <ActionButton onClick={() => setSeed((s) => (s % 100) + 1)}>New items</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={Math.round(now.estimate).toLocaleString('en-US')} label="estimated distinct items" />
          <DemoStat value={`${error >= 0.05 ? '+' : error <= -0.05 ? '−' : ''}${Math.abs(error).toFixed(1)}%`} label="error" alarming={Math.abs(error) > 2 * se} />
          <DemoStat value={`${Math.round(alice)} / ${aliceFrequencies().length}`} label="Alice chapter one: estimate / true" tone="amber" />
        </div>
        <DemoCallout>
          {`${m.toLocaleString('en-US')} registers of six bits take ${size}; a plain list of ${now.n.toLocaleString('en-US')} 64-bit items takes ${((now.n * 8) / bytes).toLocaleString('en-US', { maximumSignificantDigits: 2 })} times as much. The estimate is off by ${Math.abs(error).toFixed(1)}%, where ${se.toFixed(1)}% is typical. Four times the registers would halve the typical error.`}
        </DemoCallout>
        <DemoNote>Each register keeps the longest run of leading zeros, plus one, among the hashes sent to it. Seeing an item twice changes nothing, because its hash is the same.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

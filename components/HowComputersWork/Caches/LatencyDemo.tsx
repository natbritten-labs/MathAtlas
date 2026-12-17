'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, linear } from '@/components/CollatzConjecture/shared/chart';
import { amat } from '@/lib/computers/cache';
import { DEAN_2009, formatNs, humanScale } from '@/lib/computers/hierarchy';
import { INK } from '../shared/palette';

/**
 * The memory hierarchy's latencies as orders of magnitude (Jeff Dean's 2009 list, cited in
 * lib/computers/hierarchy.ts), on a log scale or rescaled so an L1 hit takes one second; then the
 * average memory access time of a two-level cache, with the hit rates on sliders.
 */

type Scale = 'real' | 'human';

const LEVEL_COLOUR: Record<string, string> = {
  cache: INK.good,
  cpu: INK.machine,
  memory: INK.data,
  network: INK.selected,
  disk: INK.fault,
};

function humanDuration(seconds: number): string {
  if (seconds < 60) return `${+seconds.toPrecision(2)} s`;
  if (seconds < 3600) return `${+(seconds / 60).toPrecision(2)} min`;
  if (seconds < 86400) return `${+(seconds / 3600).toPrecision(2)} h`;
  if (seconds < 86400 * 365) return `${+(seconds / 86400).toPrecision(2)} days`;
  return `${+(seconds / (86400 * 365.25)).toPrecision(2)} years`;
}

/** Below this chart width the labels go above the bars instead of beside them. */
const STACK_BELOW = 520;
const rowH = (w: number) => (w < STACK_BELOW ? 40 : 26);

const L1 = 0.5;
const L2 = 7;
const MEM = 100;

export function LatencyDemo() {
  const [scale, setScale] = useState<Scale>('real');
  const [l1Hit, setL1Hit] = useState(95);
  const [l2Hit, setL2Hit] = useState(80);
  const t = amat(
    [
      { hitTime: L1, missRate: 1 - l1Hit / 100 },
      { hitTime: L2, missRate: 1 - l2Hit / 100 },
    ],
    MEM,
  );
  const memShare = ((1 - l1Hit / 100) * (1 - l2Hit / 100) * MEM) / t;

  const callout = (
    <>
      With {l1Hit}% of accesses hitting L1 and {l2Hit}% of the rest hitting L2, an average access takes{' '}
      <strong style={{ color: INK.one }}>
        {L1} + {(1 - l1Hit / 100).toFixed(2)} × ({L2} + {(1 - l2Hit / 100).toFixed(2)} × {MEM}) = {t.toFixed(2)} ns
      </strong>
      , {(t / L1).toFixed(1)} times an L1 hit and {(MEM / t).toFixed(1)} times faster than going to memory every time. {Math.round(memShare * 100)}% of that average is spent
      waiting on main memory
      {l1Hit < 90 ? ': a few points of L1 hit rate matter more than anything else here' : ''}.
      {scale === 'human' && (
        <>
          {' '}
          On the human scale, a main-memory reference is {humanDuration(humanScale(MEM))} and a disk seek {humanDuration(humanScale(10_000_000))}.
        </>
      )}
    </>
  );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => DEAN_2009.length * rowH(w) + 34} label="Latencies on a log scale, from an L1 cache hit to a transatlantic round trip">
          {(w) => {
            // On a phone each label gets its own line above its bar, so nothing is cut short.
            const stacked = w < STACK_BELOW;
            const rh = rowH(w);
            const textW = stacked ? 0 : Math.min(220, w * 0.5);
            const sx = linear(Math.log10(0.1), Math.log10(1e9), textW + 8, w - 8);
            return (
              <g fontSize={FONT.tick}>
                {[0, 3, 6, 9].map((p) => (
                  <g key={p}>
                    <line x1={sx(p)} x2={sx(p)} y1={18} y2={DEAN_2009.length * rh + 22} stroke={INK.grid} />
                    <text x={sx(p)} y={12} textAnchor="middle" fill={INK.dim}>
                      {scale === 'real' ? ['1 ns', '1 µs', '1 ms', '1 s'][p / 3] : ['2 s', '33 min', '23 days', '63 yr'][p / 3]}
                    </text>
                  </g>
                ))}
                {DEAN_2009.map((l, i) => {
                  const y = 22 + i * rh + (stacked ? 14 : 0);
                  const x0 = sx(Math.log10(0.1));
                  const x1 = sx(Math.log10(l.ns));
                  return (
                    <g key={l.what}>
                      <text x={stacked ? 8 : 4} y={stacked ? y - 1 : y + 14} fill={INK.text}>
                        {l.what}
                      </text>
                      <rect x={x0} y={y + 3} width={Math.max(2, x1 - x0)} height={16} rx={3} fill={LEVEL_COLOUR[l.level]} opacity={0.75} />
                      <text x={Math.min(x1 + 4, w - 4)} y={y + 15} fill={INK.text} textAnchor={x1 + 60 > w ? 'end' : 'start'}>
                        {scale === 'real' ? formatNs(l.ns) : humanDuration(humanScale(l.ns))}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Scale>
          aria-label="Scale"
          value={scale}
          onValueChange={setScale}
          options={[
            { value: 'real', label: 'Nanoseconds' },
            { value: 'human', label: 'If an L1 hit took one second' },
          ]}
        />
        <LabeledSlider label="L1 hit rate" value={l1Hit} displayValue={`${l1Hit}%`} min={50} max={100} onValueChange={(v) => setL1Hit(Math.round(v))} />
        <LabeledSlider label="L2 hit rate (of L1 misses)" value={l2Hit} displayValue={`${l2Hit}%`} min={0} max={100} onValueChange={(v) => setL2Hit(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${t.toFixed(2)} ns`} label="average memory access time" />
          <DemoStat value={`${(t / L1).toFixed(1)}×`} label="an L1 hit" />
          <DemoStat value={`${Math.round(memShare * 100)}%`} label="of it waiting for memory" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Times from Jeff Dean’s “Numbers Everyone Should Know” (LADIS keynote, October 2009): typical server figures of that year, to be read as orders of magnitude, not
          measurements of any one machine. The average uses its L1 (0.5 ns), L2 (7 ns) and main memory (100 ns) figures.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

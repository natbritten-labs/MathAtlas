'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, compact, linear, pathThrough, superscript, useInView } from '../shared/Kit';
import { INK } from '../shared/palette';
import type { SearchStart } from '../shared/search';
import { useSearch } from '../shared/useSearch';

const STARTS: readonly { id: SearchStart; label: string; from: number; record: number; recordText: string }[] = [
  { id: '444', label: '4 × 4 from 64', from: 64, record: 47, recordText: '47, modulo 2 (AlphaTensor, 2022)' },
  { id: '444s', label: '4 × 4 from Strassen’s 49', from: 49, record: 47, recordText: '47, modulo 2 (AlphaTensor, 2022)' },
  { id: '345', label: '3 × 4 × 5 from 60', from: 60, record: 47, recordText: '47 (AlphaTensor, 2022)' },
];
const LIMIT = 120;

/** The flip walk on bigger products, in a worker, against the records found by much larger searches. */
export function BigSearch() {
  const [start, setStart] = useState<SearchStart>('444');
  const [seed, setSeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box);
  const spec = STARTS.find((s) => s.id === start)!;
  const [over, setOver] = useState(false);
  const { report, where } = useSearch(start, seed, seen && !paused && !over);
  const spent = report?.seconds ?? 0;
  if (spent >= LIMIT && !over) setOver(true);
  const best = report?.best ?? spec.from;
  const steps = report?.steps ?? 0;
  const trace = report?.trace ?? [[1, spec.from]];
  const restart = (next: SearchStart, nextSeed: number) => {
    setStart(next);
    setSeed(nextSeed);
    setOver(false);
    setPaused(false);
  };
  const top = Math.max(64, spec.from);

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <Caption>
            Fewest products found so far, against flips tried, modulo 2. The dashed line is the record. The search runs in the background for up to two minutes while this demo is on screen.
          </Caption>
          <PixelSvg height={220} label={`Fewest products found: ${best} after ${steps} flips; the record is ${spec.record}`}>
            {(w, h) => {
              const b = { left: 44, right: w - 12, top: 26, bottom: h - 34 };
              const x = linear(0, 9, b.left, b.right);
              const y = linear(spec.record - 2, top, b.bottom, b.top);
              const pts: [number, number][] = [];
              trace.forEach(([s, r], t) => {
                if (t) pts.push([x(Math.log10(Math.max(1, s))), y(trace[t - 1][1])]);
                pts.push([x(Math.log10(Math.max(1, s))), y(r)]);
              });
              pts.push([x(Math.log10(Math.max(1, steps))), y(best)]);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, 3, 6, 9]} yTicks={[spec.record, 49, 56, 64].filter((t, i, a) => a.indexOf(t) === i)} formatX={(v) => (v ? `10${superscript(v)}` : '1')} xLabel="flips tried" yLabel="products" />
                  <line x1={b.left} x2={b.right} y1={y(spec.record)} y2={y(spec.record)} stroke={INK.c} strokeDasharray="5 3" />
                  <path d={pathThrough(pts)} fill="none" stroke={INK.product} strokeWidth={2.5} />
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.product, 'this search'], [INK.c, `the record: ${spec.recordText}`]]} />
        </Board>
      </div>
      <DemoControls>
        <OptionGroup aria-label="What to search" value={start} onValueChange={(v) => restart(v, seed)} options={STARTS.map((s) => ({ value: s.id, label: s.label }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPaused((p) => !p)} disabled={over}>{paused ? 'Resume' : 'Pause'}</ActionButton>
          <ActionButton onClick={() => restart(start, seed + 1)}>Start again, new random choices</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={best} label="fewest found" tone="violet" />
          <DemoStat value={compact(steps)} label="flips tried" />
          <DemoStat value={`${Math.floor(spent)} s`} label={where === 'worker' ? 'in a background worker' : 'on this page (no worker)'} />
        </div>
        <DemoCallout>
          {best <= spec.record
            ? `${best} products: this search matched the record.`
            : over
              ? `Stopped after two minutes at ${best}, ${best - spec.record} above the record. Simple walks like this one stall well before it.`
              : start === '444s'
                ? `Starting from Strassen’s scheme used inside itself, ${spec.from} products. Getting below it is far harder than getting down to it.`
                : `${best} products so far, from ${spec.from}. Watch where it stalls.`}
        </DemoCallout>
        <DemoNote>
          AlphaTensor found its 4 × 4 scheme with 47 products, which works only modulo 2, by reinforcement learning with large computing resources. Kauers and Moosbauer’s flip graphs, the idea behind this walk, soon improved some of
          AlphaTensor’s records, with long runs, smarter restarts and much more computing time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

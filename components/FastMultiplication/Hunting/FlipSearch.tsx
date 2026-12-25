'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { FlipWalk, bitCorrect, bitSchoolbook } from '@/lib/fast-multiplication/flips';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Axes, Board, Caption, Key, PixelSvg, compact, count, linear, pathThrough, superscript, useLoop } from '../shared/Kit';
import { MaskGrid } from '../shared/MaskGrid';
import { INK } from '../shared/palette';

const SIZES = [
  { id: '222', dims: [2, 2, 2] as const, best: 7 },
  { id: '223', dims: [2, 2, 3] as const, best: 11 },
  { id: '233', dims: [2, 3, 3] as const, best: 15 },
  { id: '333', dims: [3, 3, 3] as const, best: 23 },
];

/** The walk stops here: longer runs almost never help a walk this simple. */
const GIVE_UP = 30_000_000;

/** A random walk through correct schemes, modulo 2, that keeps any flip which makes a product vanish. */
export function FlipSearch() {
  const [size, setSize] = useState('333');
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(true);
  const spec = SIZES.find((s) => s.id === size)!;
  const walk = useRef<FlipWalk | null>(null);
  const trace = useRef<[number, number][]>([]);
  const made = useRef('');
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const tag = `${size}-${seed}`;
  if (made.current !== tag) {
    const [m, n, p] = spec.dims;
    walk.current = new FlipWalk(bitSchoolbook(m, n, p), makeRandom(seed * 7919 + m * 100 + n * 10 + p), 50_000);
    trace.current = [[1, m * n * p]];
    made.current = tag;
  }
  const w = walk.current!;
  const reached = w.best.rows.length <= spec.best;
  const gaveUp = !reached && w.steps >= GIVE_UP;
  useLoop(box, running && !reached && !gaveUp, () => {
    w.run(4000);
    const last = trace.current[trace.current.length - 1];
    if (w.best.rows.length < last[1]) trace.current.push([w.steps, w.best.rows.length]);
    redraw((x) => x + 1);
  });
  const [m, n, p] = spec.dims;
  const top = m * n * p;

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <Caption>Fewest products found so far, against the number of flips tried. The walk takes random flips, keeps any that make a product vanish, and occasionally splits two products into three to escape a dead end.</Caption>
          <PixelSvg height={200} label={`Fewest products found: ${w.best.rows.length} after ${w.steps} flips`}>
            {(width, h) => {
              const b = { left: 44, right: width - 12, top: 26, bottom: h - 34 };
              const x = linear(0, 8, b.left, b.right);
              const y = linear(spec.best - 1, top, b.bottom, b.top);
              const pts: [number, number][] = [];
              trace.current.forEach(([s, r], t) => {
                if (t) pts.push([x(Math.log10(Math.max(1, s))), y(trace.current[t - 1][1])]);
                pts.push([x(Math.log10(Math.max(1, s))), y(r)]);
              });
              pts.push([x(Math.log10(Math.max(1, w.steps))), y(w.best.rows.length)]);
              return (
                <>
                  <Axes box={b} x={x} y={y} xTicks={[0, 2, 4, 6, 8]} yTicks={[...new Set([spec.best, Math.round((spec.best + top) / 2), top])]} formatX={(v) => (v ? `10${superscript(v)}` : '1')} xLabel="flips tried" yLabel="products" />
                  <line x1={b.left} x2={b.right} y1={y(spec.best)} y2={y(spec.best)} stroke={INK.c} strokeDasharray="5 3" />
                  <path d={pathThrough(pts)} fill="none" stroke={INK.product} strokeWidth={2.5} />
                </>
              );
            }}
          </PixelSvg>
          <Caption>The best scheme so far, one row per product: entries of A, of B, and of C.</Caption>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-4">
            {w.best.rows.map((r, k) => (
              <div key={k} className="flex items-center gap-1.5">
                <MaskGrid mask={r[0]} rows={m} columns={n} colour={INK.a} size={6} />
                <MaskGrid mask={r[1]} rows={n} columns={p} colour={INK.b} size={6} />
                <MaskGrid mask={r[2]} rows={m} columns={p} colour={INK.c} size={6} />
              </div>
            ))}
          </div>
          <Key items={[[INK.product, 'fewest products so far'], [INK.c, 'fewest known modulo 2']]} />
        </Board>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Size of the product" value={size} onValueChange={setSize} options={SIZES.map((s) => ({ value: s.id, label: s.dims.join(' × ') }))} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>{running ? 'Pause' : 'Run'}</ToggleButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={w.best.rows.length} label="fewest products found" tone="violet" />
          <DemoStat value={compact(w.steps)} label="flips tried" />
          <DemoStat value={bitCorrect(w.best) ? 'yes' : 'no'} label="checked correct, modulo 2" tone="emerald" />
        </div>
        <DemoCallout tone={reached ? 'emerald' : undefined}>
          {reached
            ? `${w.best.rows.length} products after ${count(w.steps)} flips, as few as anyone knows modulo 2.${size === '333' ? ' For 3 × 3 that is Laderman’s 23 from 1976; preprints from 2026 with Lean proofs claim that modulo 2 nothing smaller exists.' : size === '222' ? ' This is Strassen’s count, found by blind search in a fraction of a second.' : ''}`
            : gaveUp
              ? `Stopped after ${count(w.steps)} flips at ${w.best.rows.length} products, ${w.best.rows.length - spec.best} above the fewest known. That proves nothing about smaller schemes: the walk just got stuck. Start again for new random choices.`
              : `Searching: ${w.best.rows.length} products so far, from ${top} at the start.`}
        </DemoCallout>
        <DemoNote>
          This is the flip-graph search of Manuel Kauers and Jakob Moosbauer (2022), run here on this page. Schemes found modulo 2 are exact there, but not always over ordinary numbers: turning one into an ordinary scheme means finding
          signs that work, which needs another search.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

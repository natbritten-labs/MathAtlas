'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { isSquarefree } from '@/lib/bsd/congruent';
import { congruentVerdict, tallyVerdicts, type CongruentStatus, type CongruentVerdict } from '@/lib/bsd/status';
import { INK, label, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * The congruent number problem, with and without the rank part of the conjecture. For the reader’s n: Tunnell’s counts A and B,
 * what published theorems and the search prove, and what the conjecture adds. Below, every squarefree n up to a bound fills
 * a board as it is computed: proved not congruent (A ≠ 2B), proved congruent (a triangle found by the
 * search here), or A = 2B with no triangle found here, which the rank part of the conjecture settles.
 */

const STATUS_COLOUR: Record<CongruentStatus, string> = {
  'not-congruent': '#64748b',
  congruent: INK.generator,
  pending: INK.accent,
};
const STRIP_SEARCH = 24;
const PRESETS = [1, 5, 6, 7, 34, 41, 101, 157, 219];
type Bound = 200 | 500 | 1000;

function statusText(v: CongruentVerdict): string {
  if (v.today === 'not-congruent') return 'proved not congruent: A ≠ 2B (Tunnell, with Coates–Wiles).';
  if (v.today === 'congruent') return 'proved congruent: the search found a right triangle with rational sides and this area.';
  return 'A = 2B, but this search found no triangle, so nothing here proves it congruent on its own.';
}

export function CongruentPanel() {
  const [n, setN] = useState(157);
  const [bound, setBound] = useState<Bound>(500);
  const [rows, setRows] = useState<CongruentVerdict[]>([]);
  const [running, setRunning] = useState(false);
  const cursor = useRef(1);

  const v = useMemo(() => congruentVerdict(n, 40), [n]);
  const squarefree = useMemo(() => Array.from({ length: bound }, (_, i) => i + 1).filter(isSquarefree), [bound]);
  const tally = tallyVerdicts(rows);
  const complete = rows.length === squarefree.length;

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      const batch: CongruentVerdict[] = [];
      while (cursor.current <= bound && performance.now() - t0 < budget) {
        const m = cursor.current++;
        if (!isSquarefree(m)) continue;
        const verdict = congruentVerdict(m, STRIP_SEARCH);
        if (verdict) batch.push(verdict);
      }
      if (batch.length) setRows((r) => [...r, ...batch]);
      return cursor.current <= bound;
    },
    running,
    { onDone: () => setRunning(false) },
  );

  const reset = (b: Bound = bound) => {
    setRunning(false);
    setRows([]);
    cursor.current = 1;
    setBound(b);
  };

  /** The largest square cell (at most 22 px) for which every n fits in the board. */
  const layout = (w: number, h: number) => {
    const count = Math.max(1, squarefree.length);
    let size = 22;
    while (size > 3 && Math.floor((w - 16) / size) * Math.floor((h - 16) / size) < count) size -= 0.5;
    return { c: Math.max(1, Math.floor((w - 16) / size)), size };
  };

  const ref = useCanvas(
    (ctx, w, h) => {
      const { c, size } = layout(w, h);
      squarefree.forEach((m, i) => {
        const x = 8 + (i % c) * size;
        const y = 8 + Math.floor(i / c) * size;
        const row = rows[i];
        ctx.fillStyle = row ? STATUS_COLOUR[row.today] : 'rgba(148, 163, 184, 0.08)';
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        if (m === n) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
        }
      });
      if (rows.length === 0) label(ctx, 'press Play to decide every squarefree n', w / 2, h / 2, INK.dim, 'center');
    },
    [rows, n, squarefree],
  );

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { c, size } = layout(r.width, r.height);
    const col = Math.floor((px - 8) / size);
    const i = Math.floor((py - 8) / size) * c + col;
    if (px >= 8 && py >= 8 && col < c && i >= 0 && i < squarefree.length) setN(squarefree[i]);
  };

  const height = bound === 200 ? 150 : bound === 500 ? 220 : 300;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-lg border border-slate-700 p-3" style={{ background: INK.background }}>
        <LabeledSlider label="n" value={n} min={1} max={1000} onValueChange={setN} />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <ActionButton key={p} onClick={() => setN(p)} aria-label={`Set n to ${p}`}>
              {p}
            </ActionButton>
          ))}
        </div>
        {v && (
          <div className="grid gap-3 text-sm md:grid-cols-2">
            <div className="space-y-1 font-mono text-xs text-slate-200">
              <div>
                n = {v.n}
                {v.core !== v.n ? ` = ${v.core} × ${Math.round(Math.sqrt(v.n / v.core))}², so it depends on ${v.core}` : ' (squarefree)'}
              </div>
              <div style={{ color: INK.modp }}>
                A = {v.A}, B = {v.B}, 2B = {2 * v.B} → {v.A === 2 * v.B ? 'A = 2B' : 'A ≠ 2B'}
              </div>
              <div style={{ color: INK.analytic }}>
                sign of the functional equation: {v.rootNumber === 1 ? '+1' : '−1'}
                {v.rootNumber === -1 ? ' (so L(E, 1) = 0 automatically)' : ''}
              </div>
              {v.triangle && (
                <div className="break-all" style={{ color: INK.generator }}>
                  triangle for {v.core}: sides {v.triangle.join(', ')}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <DemoCallout tone={v.today === 'pending' ? 'amber' : v.today === 'congruent' ? 'emerald' : undefined}>
                <strong>By counting and searching:</strong> {statusText(v)}
              </DemoCallout>
              <DemoCallout tone="amber">
                <strong>With the rank part of the conjecture:</strong>{' '}
                {v.ifConjecture === 'congruent'
                  ? `${v.n} is congruent, because A = 2B forces L(E, 1) = 0 and the rank part turns that into a point of infinite order. The Lean proof of December 2026 covers this step.`
                  : `${v.n} is not congruent, which was already a theorem: nothing changes.`}
              </DemoCallout>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <OptionGroup
          aria-label="How far to go"
          value={bound}
          onValueChange={(b) => reset(b)}
          options={[
            { value: 200 as Bound, label: 'n ≤ 200' },
            { value: 500 as Bound, label: 'n ≤ 500' },
            { value: 1000 as Bound, label: 'n ≤ 1000' },
          ]}
        />
        <canvas
          ref={ref}
          onPointerDown={onTap}
          className="w-full cursor-pointer rounded-lg"
          style={{ height }}
          aria-label={`Every squarefree n up to ${bound}, coloured by what is proved about it; select a square to choose that n`}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (complete) {
              reset();
              setRunning(true);
            } else setRunning((r) => !r);
          }}
          onStep={() => {
            const m = squarefree[rows.length];
            if (m === undefined) return;
            cursor.current = m + 1;
            const verdict = congruentVerdict(m, STRIP_SEARCH);
            if (verdict) setRows((r) => [...r, verdict]);
          }}
          onReset={() => reset()}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${rows.length} / ${squarefree.length}`} label={`squarefree n ≤ ${bound} decided`} />
          <DemoStat value={rows.length ? tally.notCongruent : '—'} label="proved not congruent" />
          <DemoStat value={rows.length ? tally.congruent : '—'} label="proved congruent here (triangle found)" tone="emerald" />
          <DemoStat value={rows.length ? tally.pending : '—'} label="A = 2B, no triangle found here" tone="amber" />
        </div>
        {complete && (
          <DemoCallout tone="amber">
            Of the {squarefree.length} squarefree n up to {bound}, {tally.notCongruent} are proved not congruent and {tally.congruent} have a triangle small enough for
            this search. The other {tally.pending} have A = 2B: the rank part of the conjecture makes every one of them congruent, so Tunnell’s two counts
            decide the whole question. (Many were already known to be congruent by larger searches or other methods; the Lean proof of December 2026 settles all of them at once.)
          </DemoCallout>
        )}
        <Legend>
          <Key colour={STATUS_COLOUR['not-congruent']}>proved not congruent</Key>
          <Key colour={STATUS_COLOUR.congruent}>proved congruent (triangle found)</Key>
          <Key colour={STATUS_COLOUR.pending}>A = 2B, no triangle found: congruent by the Lean proof</Key>
        </Legend>
      </div>
    </div>
  );
}

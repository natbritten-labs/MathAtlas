'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { isAdmissible } from '@/lib/twin-primes/admissible';
import { NAMED_TUPLES, narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { createTupleSearch, stepTupleSearch, type TupleSearch } from '@/lib/twin-primes/tuple-search';
import { INK, label, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * A greedy sieve hunts for a narrow admissible k-tuple: take an interval, strike out the emptiest
 * residue class mod each prime up to k, keep the tightest k survivors, and slide the interval.
 * The result is drawn as dots on a ruler against H(k), the proved minimum (OEIS A008407).
 */

const MAX_K = 120;
const POLYMATH = NAMED_TUPLES.find((t) => t.id === 'polymath-246');

export function NarrowSearch() {
  const [k, setK] = useState(20);
  const searchRef = useRef<TupleSearch | null>(null);
  const [state, setState] = useState({ version: 0, running: false });
  const [showPolymath, setShowPolymath] = useState(false);

  useEffect(() => {
    searchRef.current = createTupleSearch(k);
    setState((s) => ({ version: s.version + 1, running: true }));
  }, [k]);

  useChunkedLoop(
    (budget) => {
      const t = searchRef.current;
      if (!t) return false;
      const more = stepTupleSearch(t, budget);
      setState((s) => ({ version: s.version + 1, running: more }));
      return more;
    },
    state.running,
    { budgetMs: 12 }
  );

  const t = searchRef.current;
  const best = t?.best ?? null;
  const H = narrowestWidth(k);
  const progress = t ? t.tried / Math.max(1, t.lastShift - (-t.W) + 1) : 0;
  const polymath = showPolymath && k === 50 && POLYMATH ? POLYMATH.tuple : null;
  const ok = best ? isAdmissible(best.tuple) : false;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 20;
      const right = width - 20;
      const span = Math.max(H ?? 0, best?.width ?? 0, polymath ? polymath[polymath.length - 1] : 0, 2);
      const x = (v: number) => left + (v / span) * (right - left);
      const row = (y: number, tuple: readonly number[] | null, colour: string, text: string) => {
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        label(ctx, text, left, y - 18, colour);
        if (!tuple) return;
        ctx.fillStyle = colour;
        const r = Math.max(1.6, Math.min(5, (right - left) / span / 1.2));
        for (const h of tuple) {
          ctx.beginPath();
          ctx.arc(x(h), y, r, 0, 2 * Math.PI);
          ctx.fill();
        }
      };
      row(height * 0.38, best?.tuple ?? null, INK.twin, best ? `greedy search: width ${best.width}` : 'searching…');
      if (H !== undefined) {
        ctx.strokeStyle = INK.proved;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x(H), height * 0.2);
        ctx.lineTo(x(H), height * 0.9);
        ctx.stroke();
        ctx.lineWidth = 1;
        label(ctx, `H(${k}) = ${H}`, x(H), height * 0.94, INK.proved, 'right');
      }
      if (polymath) row(height * 0.74, polymath, INK.data, 'Polymath8b’s published tuple: width 246');
    },
    [best, H, k, polymath]
  );

  const gap = best && H !== undefined ? best.width - H : null;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[180px] w-full sm:h-[200px]" role="img" aria-label="A narrow admissible tuple found by greedy search, drawn as dots on a ruler" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={k} label="k, the number of offsets" />
          <DemoStat value={best ? best.width : '—'} label="best width found" />
          <DemoStat value={H ?? '—'} label="H(k), the proved minimum" tone="teal" />
          <DemoStat value={t ? t.tried : 0} label="interval shifts tried" />
        </div>
        <LabeledSlider label="k" min={2} max={MAX_K} step={1} value={k} displayValue={String(k)} onValueChange={(v) => setK(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setK(50);
              setShowPolymath(true);
            }}
          >
            k = 50, Polymath’s 246
          </ActionButton>
          {k === 50 && (
            <ActionButton onClick={() => setShowPolymath((v) => !v)}>{showPolymath ? 'hide' : 'show'} Polymath’s tuple</ActionButton>
          )}
        </div>
        {state.running && (
          <div className="h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${Math.min(1, progress) * 100}%` }} />
          </div>
        )}
        <Legend>
          <Key colour={INK.twin}>greedy tuple</Key>
          <Key colour={INK.proved}>H(k)</Key>
          {polymath && <Key colour={INK.data}>Polymath8b, Figure 1</Key>}
        </Legend>
        <DemoCallout tone="purple">
          {!best
            ? `Searching for ${k} numbers that miss a residue class mod every prime up to ${k}…`
            : `${state.running ? 'So far the' : 'The'} greedy sieve has found an admissible ${k}-tuple of width ${best.width}${ok ? '' : ' (failed the re-check!)'}${
                gap === null ? '.' : gap === 0 ? `, exactly H(${k}), the narrowest possible.` : `, ${gap} wider than H(${k}) = ${H}, the narrowest possible.`
              } ${
                k === 50
                  ? 'Width 246 for k = 50 is the number in Maynard’s and Polymath’s theorem: some pattern of 50 numbers inside a window of 246 contains two primes infinitely often, so gaps of at most 246 recur forever.'
                  : `Every prime above ${k} misses some class automatically, so the search only has to dodge the ${k < 3 ? 'one prime 2' : 'primes up to k'}. Widths grow like k log k, which is why a smaller k turns straight into a smaller bound on prime gaps.`
              }`}
        </DemoCallout>
        <DemoNote>
          The greedy method gives upper bounds on H(k); the exact values, proved minimal for k ≤ 342, are from Engelsma’s exhaustive search (OEIS A008407). Every tuple shown is re-checked for admissibility. OEIS data © The OEIS Foundation, CC BY-SA 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

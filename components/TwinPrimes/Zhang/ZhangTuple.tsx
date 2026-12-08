'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { MAX_ZHANG_K, createPrimeTuple, stepPrimeTuple, type PrimeTupleSearch } from '@/lib/twin-primes/gpy';
import { INK, drawAxes, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Zhang’s admissible tuple: the k₀ primes just above k₀. None of them is divisible by a prime up to
 * k₀, so the tuple misses the class 0 mod every such prime and is admissible. Its width is the gap
 * bound. The demo finds those primes live and compares the width with Zhang’s 70,000,000.
 */

const PRESETS = [
  { k: 3_500_000, text: 'Zhang, 3,500,000' },
  { k: 341_640, text: 'GPY weight at Zhang’s level, 341,640' },
  { k: 34_429, text: 'Bessel weight at Zhang’s level, 34,429' },
  { k: 632, text: 'Polymath8a, 632' },
  { k: 50, text: 'Polymath8b, 50' },
];
const ZHANG_BOUND = 70_000_000;
const MAX_LOG = Math.log10(MAX_ZHANG_K);

export function ZhangTuple() {
  const [logK, setLogK] = useState(Math.log10(3_500_000));
  const k = Math.max(2, Math.min(MAX_ZHANG_K, Math.round(10 ** logK)));
  const ref0 = useRef<PrimeTupleSearch | null>(null);
  const [state, setState] = useState({ version: 0, running: false });

  useEffect(() => {
    const id = setTimeout(() => {
      ref0.current = createPrimeTuple(k);
      setState((s) => ({ version: s.version + 1, running: true }));
    }, 150);
    return () => clearTimeout(id);
  }, [k]);

  useChunkedLoop(
    (budget) => {
      const t = ref0.current;
      if (!t) return false;
      const more = stepPrimeTuple(t, budget);
      setState((s) => ({ version: s.version + 1, running: more }));
      return more;
    },
    state.running,
    { budgetMs: 12 }
  );

  const t = ref0.current && ref0.current.k === k ? ref0.current : null;
  const done = !!t?.done;
  const width = t && t.found > 0 ? t.last - t.first : 0;
  const H = narrowestWidth(k);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 1], [1, 8.6], { left: 40, right: 16, top: 18, bottom: 38 });
      drawAxes(ctx, plot, [], [1, 2, 3, 4, 5, 6, 7, 8], { yLabel: '', fmtY: (v) => `10${superscript(v)}` });
      const bar = (y: number | null, colour: string, text: string, x0: number, x1: number) => {
        if (!y || !(y > 0)) return;
        const py = plot.y(Math.max(1, Math.log10(y)));
        ctx.fillStyle = colour;
        ctx.fillRect(plot.left + x0 * plot.width, py, (x1 - x0) * plot.width, plot.top + plot.height - py);
        label(ctx, text, plot.left + ((x0 + x1) / 2) * plot.width, py - 9, colour, 'center');
      };
      bar(ZHANG_BOUND, INK.dataSoft, 'Zhang: 7 × 10⁷', 0.05, 0.3);
      bar(width, done ? INK.twin : INK.twinSoft, width ? `${done ? '' : '≥ '}${grouped(width)}` : '', 0.375, 0.625);
      bar(H ?? null, INK.proved, H !== undefined ? `H(k) = ${grouped(H)}` : '', 0.7, 0.95);
      if (H === undefined) label(ctx, 'H(k) unknown', plot.left + 0.825 * plot.width, plot.top + plot.height - 12, INK.dim, 'center');
    },
    [width, done, H]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[260px] w-full sm:h-[300px]" role="img" aria-label="The width of the tuple of k primes above k, against Zhang’s bound and the narrowest possible width" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(k)} label="k₀" />
          <DemoStat value={t && t.found ? grouped(t.first) : '—'} label="first prime above k₀" />
          <DemoStat value={t && t.found ? grouped(t.last) : '—'} label={done ? `the k₀-th prime above k₀` : `primes found: ${grouped(t?.found ?? 0)}`} />
          <DemoStat value={width ? grouped(width) : '—'} label="width: the gap bound" />
        </div>
        <LabeledSlider label="k₀ (log scale)" min={Math.log10(2)} max={MAX_LOG} step={0.001} value={logK} displayValue={grouped(k)} onValueChange={setLogK} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.k} onClick={() => setLogK(Math.log10(p.k))}>
              {p.text}
            </ActionButton>
          ))}
        </div>
        {state.running && t && (
          <div className="h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${(t.found / t.k) * 100}%` }} />
          </div>
        )}
        <Legend>
          <Key colour={INK.twin}>k₀ primes above k₀</Key>
          <Key colour={INK.data}>Zhang’s stated bound</Key>
          <Key colour={INK.proved}>narrowest admissible width</Key>
        </Legend>
        <DemoCallout tone="purple">
          {!done
            ? `Collecting the ${grouped(k)} primes just above ${grouped(k)}…`
            : `The ${grouped(k)} primes from ${grouped(t!.first)} to ${grouped(t!.last)} form an admissible tuple of width ${grouped(width)}: none is divisible by any prime up to ${grouped(k)}, so each such prime has the class 0 free. ${
                k === 3_500_000
                  ? `This is Zhang’s tuple. He only needed to say the width is below 70 million; computed exactly it is 59,874,594, as Tim Trudgian noted within weeks of the announcement. Narrower tuples of the same size exist; Polymath8a improved both the level and the tuple, reaching k₀ = 632 and a width of 4,680.`
                  : H !== undefined
                    ? `The narrowest admissible ${grouped(k)}-tuple is ${grouped(H)} wide, so primes alone waste ${grouped(width - H)}; a bound on prime gaps uses the narrowest tuple it can find.`
                    : `${width < ZHANG_BOUND ? `That is ${(ZHANG_BOUND / width).toFixed(1)} times narrower than Zhang’s bound.` : 'That is wider than Zhang’s bound.'} The width grows like k log k, so cutting k is what drives the bound down.`
              }`}
        </DemoCallout>
        <DemoNote>
          Primes are sieved in segments up to about 9 × 10⁷, a slice per frame. The 34,429 and 341,640 presets are the k₀ that Polymath8a’s Table 3
          lists for Zhang’s level with the Bessel weight and with GPY’s original weight.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

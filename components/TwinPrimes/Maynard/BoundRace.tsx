'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { CONDITIONAL, MILESTONES, createZhangTuple, runZhangTupleFor, type Milestone, type MilestoneStatus, type ZhangTuple } from '@/lib/twin-primes/race';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * The bound on gaps that occur infinitely often, from Zhang's 70 million in 2013 to 246 in 2014 and
 * the claims of 2026, on a log scale. Click a point to read it; recompute Zhang's tuple live.
 */

const COLOUR: Record<MilestoneStatus, string> = {
  proved: INK.proved,
  preprint: INK.prediction,
  claim: INK.claim,
  conditional: INK.muted,
};

// Plot positions: the 2013–14 race is spread out, and 2026 gets its own band.
function xPos(m: Milestone): number {
  if (m.year < 2020) return (m.year - 2013.2) * 4;
  return 5.2 + (m.year - 2026.6) * 30 + (m.id === 'openai' ? 0.9 : 0);
}

const ALL = [...MILESTONES, ...CONDITIONAL];

export function BoundRace() {
  const [picked, setPicked] = useState<string>('polymath8b');
  const m = ALL.find((x) => x.id === picked)!;
  const zRef = useRef<ZhangTuple | null>(null);
  const [z, setZ] = useState<{ taken: number; first: number; last: number; done: boolean } | null>(null);
  const [running, setRunning] = useState(false);

  useChunkedLoop(
    (budget) => {
      const t = zRef.current;
      if (!t) return false;
      const more = runZhangTupleFor(t, budget);
      setZ({ taken: t.taken, first: t.first, last: t.last, done: t.done });
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.4, 7.6], [0.5, 8.2], { left: 56, right: 14, top: 16, bottom: 34 });
      drawAxes(ctx, plot, [], [1, 2, 3, 4, 5, 6, 7, 8], { fmtY: (v) => `10${'⁰¹²³⁴⁵⁶⁷⁸'[v]}`, yLabel: 'bound on the gap' });
      label(ctx, '2013–2014', plot.x(1.6), plot.y(0.5) + 14, INK.dim, 'center');
      label(ctx, '2026', plot.x(5.9), plot.y(0.5) + 14, INK.dim, 'center');
      const y2 = plot.y(Math.log10(2));
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = INK.twin;
      ctx.beginPath();
      ctx.moveTo(plot.left, y2);
      ctx.lineTo(plot.left + plot.width, y2);
      ctx.stroke();
      ctx.restore();
      label(ctx, 'twin prime conjecture: 2', plot.left + 6, y2 - 9, INK.twin);
      // Line through the proved milestones.
      const proved = MILESTONES.filter((x) => x.status === 'proved');
      ctx.strokeStyle = INK.provedSoft;
      ctx.lineWidth = 2;
      ctx.beginPath();
      proved.forEach((x, i) => {
        const px = plot.x(xPos(x));
        const py = plot.y(Math.log10(x.bound));
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.lineTo(plot.left + plot.width, plot.y(Math.log10(246)));
      ctx.stroke();
      for (const x of ALL) {
        const px = x.status === 'conditional' ? plot.x(x.id === 'eh' ? 2.8 : 4.0) : plot.x(xPos(x));
        const py = plot.y(Math.log10(x.bound));
        disc(ctx, px, py, x.id === picked ? 7 : 5, COLOUR[x.status]);
        if (x.id === picked) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (width > 420 || x.id === picked) label(ctx, grouped(x.bound), px + 9, py - 8, COLOUR[x.status]);
      }
    },
    [picked]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(rect.width, rect.height, [-0.4, 7.6], [0.5, 8.2], { left: 56, right: 14, top: 16, bottom: 34 });
    let best = picked;
    let bestD = 30 * 30;
    for (const x of ALL) {
      const cx = x.status === 'conditional' ? plot.x(x.id === 'eh' ? 2.8 : 4.0) : plot.x(xPos(x));
      const cy = plot.y(Math.log10(x.bound));
      const d = (cx - px) ** 2 + (cy - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = x.id;
      }
    }
    setPicked(best);
  };

  const H = narrowestWidth(m.k);
  const status =
    m.status === 'proved' ? 'proved and published' : m.status === 'preprint' ? 'an unrefereed preprint' : m.status === 'claim' ? 'a claim, not independently verified' : 'conditional';

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full cursor-pointer touch-none sm:h-[360px]" onPointerDown={onPointer} role="img" aria-label="The bound on prime gaps over time, log scale" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(m.bound)} label={`${m.who}, ${m.when}`} />
          <DemoStat value={grouped(m.k)} label="k, the tuple size" tone="cyan" />
          <DemoStat value={H !== undefined ? grouped(H) : '—'} label="narrowest admissible k-tuple (table)" tone="orange" />
          <DemoStat value={status} label="status on 8 December 2026" tone={m.status === 'proved' ? 'teal' : m.status === 'claim' ? 'rose' : 'amber'} />
        </div>
        <Legend>
          <Key colour={INK.proved}>proved</Key>
          <Key colour={INK.prediction}>preprint</Key>
          <Key colour={INK.claim}>claim</Key>
          <Key colour={INK.muted}>conditional</Key>
        </Legend>
        <DemoCallout tone={m.status === 'claim' ? 'rose' : m.status === 'proved' ? 'teal' : undefined}>
          {m.note}{' '}
          {m.id === 'zhang'
            ? 'Zhang did not look for the narrowest tuple. Recompute his: the 3,500,000 primes after 3,500,000.'
            : H !== undefined
              ? `DHL[${m.k}, 2] gives gaps of at most H(${m.k}) = ${grouped(H)}, the width of the narrowest admissible ${m.k}-tuple.`
              : `Polymath8a found an admissible ${m.k}-tuple of width ${grouped(m.bound)}; H(${m.k}) itself is beyond the table of proven minima.`}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={running}
            onClick={() => {
              zRef.current = createZhangTuple(3_500_000);
              setZ({ taken: 0, first: 0, last: 0, done: false });
              setRunning(true);
              setPicked('zhang');
            }}
          >
            Build Zhang’s tuple
          </ActionButton>
          {z && (
            <span className="font-mono text-xs text-muted-foreground">
              {grouped(z.taken)} primes, from {grouped(z.first)} to {grouped(z.last)}: width {grouped(Math.max(0, z.last - z.first))}
            </span>
          )}
        </div>
        {z?.done && (
          <DemoCallout tone="teal">
            The 3,500,000 consecutive primes after 3,500,000 run from {grouped(z.first)} to {grouped(z.last)}, a width of {grouped(z.last - z.first)}: under
            70,000,000, the bound in Zhang’s paper. None of them is divisible by a prime up to 3,500,000, so they cannot cover every residue class of
            any such prime, and larger primes have more classes than the tuple has members: it is admissible.
          </DemoCallout>
        )}
        <DemoNote>
          Sources: Zhang (Annals 2014), Polymath8a (Algebra &amp; Number Theory 2014), Maynard (Annals 2015), Polymath8b (Research in the Mathematical
          Sciences 2014), Stadlmann (arXiv 2608.31126), Charton et al. (draft of 3 September 2026), OpenAI (paper dated 30 August 2026). The narrowest
          widths H(k) are Engelsma’s, via OEIS A008407.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

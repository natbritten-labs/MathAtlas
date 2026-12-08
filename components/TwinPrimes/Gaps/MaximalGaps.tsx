'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { GRANVILLE_CONSTANT, gapMeasures, lnDecimal } from '@/lib/twin-primes/gaps';
import { MAXIMAL_GAPS } from '@/lib/twin-primes/maximal-gaps';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/**
 * The 85 known maximal prime gaps against Cramér's prediction (log p)² and Granville's
 * 1.1229 (log p)². Rows below 10⁸ are recomputed live and ticked off.
 */

type View = 'gap' | 'ratio';
const RECOMPUTE_TO = 1e8;

export function MaximalGaps() {
  return (
    <ClientOnly minHeight={560}>
      <MaximalGapsInner />
    </ClientOnly>
  );
}

function MaximalGapsInner() {
  const [view, setView] = useState<View>('gap');
  const [picked, setPicked] = useState(63);
  const run = useTwinScan([RECOMPUTE_TO]);
  const rows = useMemo(() => MAXIMAL_GAPS.map((r) => ({ ...r, L: lnDecimal(r.p), ...gapMeasures(r.p, r.gap) })), []);
  // The scan grows its list in place, so recompute whenever it reports progress.
  const confirmed = useMemo(() => {
    const set = new Set((run.scan?.maximalGaps ?? []).map((g) => `${g.p}:${g.gap}`));
    return rows.map((r) => set.has(`${r.p}:${r.gap}`));
  }, [run.scan, run.version, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const nConfirmed = confirmed.filter(Boolean).length;
  const row = rows[picked];

  const ref = useCanvas(
    (ctx, width, height) => {
      const Lmax = 48;
      const plot =
        view === 'gap'
          ? makePlot(width, height, [0, Lmax], [0, 2000], { left: 52, right: 14, top: 14, bottom: 36 })
          : makePlot(width, height, [0, Lmax], [0, 1.3], { left: 52, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40], view === 'gap' ? [0, 500, 1000, 1500, 2000] : [0, 0.25, 0.5, 0.75, 1, 1.25], {
        xLabel: 'log p (natural)',
        yLabel: view === 'gap' ? 'gap after p' : 'gap / (log p)²',
      });
      const pts = Array.from({ length: 200 }, (_, i) => (i / 199) * Lmax);
      if (view === 'gap') {
        drawCurve(ctx, plot, pts.map((L) => [L, L * L]), INK.prediction, 2, [6, 4]);
        drawCurve(ctx, plot, pts.map((L) => [L, GRANVILLE_CONSTANT * L * L]), INK.claim, 1.5, [2, 4]);
        label(ctx, '(log p)²', plot.x(44), plot.y(44 * 44) + 12, INK.prediction, 'right');
      } else {
        drawCurve(ctx, plot, [[0, 1], [Lmax, 1]], INK.prediction, 2, [6, 4]);
        drawCurve(ctx, plot, [[0, GRANVILLE_CONSTANT], [Lmax, GRANVILLE_CONSTANT]], INK.claim, 1.5, [2, 4]);
      }
      rows.forEach((r, i) => {
        const y = view === 'gap' ? r.gap : r.csg;
        if (view === 'ratio' && y > 1.3) return;
        const px = plot.x(r.L);
        const py = plot.y(y);
        disc(ctx, px, py, i === picked ? 6 : 3.5, confirmed[i] ? INK.proved : INK.data);
        if (i === picked) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    },
    [view, picked, confirmed, rows]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const plot =
      view === 'gap'
        ? makePlot(rect.width, rect.height, [0, 48], [0, 2000], { left: 52, right: 14, top: 14, bottom: 36 })
        : makePlot(rect.width, rect.height, [0, 48], [0, 1.3], { left: 52, right: 14, top: 14, bottom: 36 });
    let best = picked;
    let bestD = Infinity;
    rows.forEach((r, i) => {
      const y = view === 'gap' ? r.gap : Math.min(1.3, r.csg);
      const d = (plot.x(r.L) - px) ** 2 + (plot.y(y) - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    setPicked(best);
  };

  const maxLater = rows.reduce((best, r, i) => (BigInt(r.p) > BigInt(7) && r.csg > rows[best].csg ? i : best), 4);

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full cursor-pointer touch-none sm:h-[360px]" onPointerDown={onPointer} role="img" aria-label="Maximal prime gaps against Cramér's prediction" />
      <DemoControls>
        <OptionGroup
          aria-label="What to plot"
          options={[
            { value: 'gap', label: 'gap' },
            { value: 'ratio', label: 'gap ÷ (log p)²' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={row.gap} label={`maximal gap #${picked + 1}, after p = ${grouped(BigInt(row.p))}`} />
          <DemoStat value={row.merit.toFixed(2)} label="merit: gap ÷ log p" tone="cyan" />
          <DemoStat value={row.csg.toFixed(4)} label="gap ÷ (log p)²" tone="amber" />
          <DemoStat value={`${nConfirmed} of 25`} label={`rows below 10⁸ recomputed${run.running ? '…' : ''}`} tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.proved}>recomputed here</Key>
          <Key colour={INK.data}>published (OEIS)</Key>
          <Key colour={INK.prediction} dashed>
            Cramér, (log p)²
          </Key>
          <Key colour={INK.claim} dashed>
            Granville, 1.1229 (log p)²
          </Key>
        </Legend>
        <DemoCallout tone="amber">
          {`The gap of ${row.gap} after ${grouped(BigInt(row.p))} is ${row.merit.toFixed(1)} times the average gap log p there, and ${row.csg.toFixed(3)} times (log p)². `}
          {row.csg > 1
            ? 'Only the first few tiny primes exceed Cramér’s line; they are too small for the asymptotics to mean anything.'
            : picked === maxLater
              ? 'This is the record: no other maximal gap past 7 comes as close to (log p)².'
              : `Every maximal gap past 7 stays under the line; the closest is the gap of 1132, at ratio ${rows[maxLater].csg.toFixed(4)}.`}
          {' Cramér conjectured gaps are O((log p)²); Granville argued, from the way primes avoid small factors, that the ratio should exceed 1.1229 infinitely often. No known gap comes close to that, and both questions are open.'}
        </DemoCallout>
        <DemoNote>
          Published maximal gaps: OEIS A002386 and A005250 (85 rows, retrieved 8 December 2026). The teal dots are found again by sieving to 10⁸ in your
          browser. OEIS data © The OEIS Foundation, CC BY-SA 4.0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

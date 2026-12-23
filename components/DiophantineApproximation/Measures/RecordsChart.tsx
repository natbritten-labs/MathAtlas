'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { MEASURES, PI_HISTORY } from '@/lib/diophantine/measures';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The best known upper bounds on irrationality exponents. One view puts the constants side by side
 * (refereed bound as an orange bar from 2, 2026 results as sky marks); the other follows the bound for
 * π since Mahler (1953), on a logarithmic axis.
 */

type View = 'board' | 'pi';
const LOG_TICKS = [2, 3, 5, 10, 20, 40];

export function RecordsChart() {
  const [view, setView] = useState<View>('board');
  const [claims, setClaims] = useState(false);
  const [sel, setSel] = useState('pi');
  const current = MEASURES.find((m) => m.id === sel) ?? MEASURES[0];

  const ref = useCanvas(
    (ctx, width, height) => {
      if (view === 'board') {
        const rows = MEASURES.length;
        const plot = makePlot(width, height, [2, 8.4], [0, rows], { left: 48, right: 16, top: 10, bottom: 36 });
        drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7, 8], [], { xLabel: 'upper bound on μ', fmtX: (v) => String(v) });
        MEASURES.forEach((m, i) => {
          const yc = plot.top + ((i + 0.5) / rows) * plot.height;
          label(ctx, m.label, plot.left - 6, yc, m.id === sel ? INK.target : INK.dim, 'right');
          const x0 = plot.x(2);
          const x1 = plot.x(m.refereed);
          ctx.fillStyle = m.id === sel ? INK.data : 'rgba(251, 146, 60, 0.55)';
          ctx.fillRect(x0, yc - 7, Math.max(3, x1 - x0), 14);
          if (!m.exact) label(ctx, String(Number(m.refereed.toFixed(4))), x1 + 5, yc, INK.data);
          else label(ctx, 'exactly 2', x0 + 8, yc, INK.data);
          if (claims && m.claim) {
            const cx = plot.x(m.claim.value);
            ctx.strokeStyle = INK.claim;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, yc - 10);
            ctx.lineTo(cx, yc + 10);
            ctx.stroke();
          }
        });
      } else {
        const plot = makePlot(width, height, [1950, 2030], [Math.log10(1.8), Math.log10(50)], { left: 44, right: 16, top: 14, bottom: 36 });
        drawAxes(
          ctx,
          plot,
          [1960, 1980, 2000, 2020],
          LOG_TICKS.map((t) => Math.log10(t)),
          { xLabel: 'year', fmtX: (v) => String(v), fmtY: (v) => String(Math.round(10 ** v)) }
        );
        const pts: [number, number][] = [];
        PI_HISTORY.forEach(([y, b], i) => {
          if (i > 0) pts.push([y, Math.log10(PI_HISTORY[i - 1][1])]);
          pts.push([y, Math.log10(b)]);
        });
        pts.push([2030, Math.log10(PI_HISTORY[PI_HISTORY.length - 1][1])]);
        drawCurve(ctx, plot, pts, INK.data, 2.5);
        PI_HISTORY.forEach(([y, b], i) => {
          disc(ctx, plot.x(y), plot.y(Math.log10(b)), 4, INK.data);
          label(ctx, String(Number(b.toFixed(3))), plot.x(y), plot.y(Math.log10(b)) + (i % 2 === 0 ? -12 : 14), INK.text, 'center');
        });
        ctx.save();
        ctx.strokeStyle = INK.bound;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(Math.log10(2)));
        ctx.lineTo(plot.left + plot.width, plot.y(Math.log10(2)));
        ctx.stroke();
        ctx.restore();
        if (claims) {
          disc(ctx, plot.x(2026.7), plot.y(Math.log10(2)), 5, INK.claim);
          label(ctx, '2026: 2, Lean-checked', plot.x(2026.7) - 8, plot.y(Math.log10(2)) - 12, INK.claim, 'right');
        }
      }
    },
    [view, claims, sel]
  );

  return (
    <DemoFrame>
      <div className="p-4">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Best known irrationality measures" />
        {view === 'pi' && (
          <p className="mt-2 text-xs text-muted-foreground">
            {PI_HISTORY.map(([y, b, who]) => `${y} ${who} ${Number(b.toFixed(4))}`).join(' · ')}
          </p>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="view"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'board', label: 'all constants' },
              { value: 'pi', label: 'π since 1953' },
            ]}
          />
          <ToggleButton pressed={claims} onPressedChange={setClaims} tone="cyan">
            Show 2026 work
          </ToggleButton>
        </div>
        {view === 'board' && (
          <OptionGroup aria-label="constant" value={sel} onValueChange={setSel} options={MEASURES.map((m) => ({ value: m.id, label: m.label }))} />
        )}
        <Legend>
          <Key colour={INK.data}>refereed upper bound</Key>
          <Key colour={INK.claim}>2026 result, not yet refereed</Key>
          {view === 'pi' && (
            <Key colour={INK.bound} dashed>
              μ = 2, the least possible
            </Key>
          )}
        </Legend>
        {view === 'board' ? (
          <DemoCallout tone={claims && current.claim ? 'cyan' : undefined}>
            {current.exact
              ? `μ(${current.label}) = 2 exactly (${current.refereedWho}): the partial quotients follow a pattern that can be proved.`
              : `μ(${current.label}) ≤ ${current.refereed} (${current.refereedWho}, ${current.refereedYear}). `}
            {!current.exact && claims && current.claim
              ? `2026: ${current.claim.exact ? 'μ = 2' : `μ ≤ ${current.claim.value}`} (${current.claim.who}, ${current.claim.date}). ${current.claim.note}`
              : !current.exact && current.claim
                ? 'Switch on the 2026 work to see what was announced this year.'
                : null}
          </DemoCallout>
        ) : (
          <DemoCallout tone={claims ? 'cyan' : undefined}>
            {claims
              ? 'OpenAI’s manuscript dated 24 September 2026 proves μ(π) = 2, for all sufficiently large q, with a complete Lean proof that MathVet and Toledo checked independently in October. It is machine-checked but has not yet appeared in a refereed journal.'
              : 'Each step down needed a new construction of auxiliary integrals or rational functions, from Mahler’s 42 (1953) to Zeilberger and Zudilin’s 7.103 (2020). Every bound in a refereed journal is still far from the 2 that almost every number has.'}
          </DemoCallout>
        )}
        <DemoNote>
          Sources, read 8 and 23 December 2026: Zeilberger and Zudilin (2020), Zudilin (2014), Marcovecchio (2009), Bondareva, Luchin and Salikhov (2018), Rhin and
          Viola (2001); π’s history as listed by MathWorld; the 2026 work from OpenAI’s github.com/openai/math (entry 017, with the MathVet and Toledo checks, and entry 382, with Sutherland’s) and arXiv:2610.10192,
          2609.26980 and 2610.02912.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

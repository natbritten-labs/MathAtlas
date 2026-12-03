'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { DISTRICTS, PLAN_PRESETS, VOTERS, districtShares, districtTallies, seatsAtVoteShare } from '@/lib/economics/social-choice/districts';
import { CANDIDATE, SMALL_FONT, TINY_FONT } from '../shared/palette';
import { drawPlan, gridGeometry } from './grid';

/**
 * The seats–votes curve. Swing the statewide vote up and down by the same
 * amount in every district (uniform swing) and count the seats each party
 * would win. A fair map gives the parties equal seats at equal votes; a
 * gerrymander shifts the whole curve, so one party needs far more than
 * half the votes to win half the seats.
 */

const HEIGHT = 380;
const BASE = VOTERS.filter((v) => v === 0).length / VOTERS.length;
const CURVE_COLOUR: Record<string, string> = { blocks: '#e2e8f0', stripes: '#a78bfa', 'favour-a': CANDIDATE[0], 'favour-b': CANDIDATE[1] };

export function SeatsVotesCurve() {
  const [planId, setPlanId] = useState('favour-b');
  const [vote, setVote] = useState(BASE);
  const curves = useMemo(
    () => PLAN_PRESETS.map((p) => ({ id: p.id, shares: districtShares(districtTallies(VOTERS, p.plan)) })),
    []
  );
  const chosen = curves.find((c) => c.id === planId)!;
  const plan = PLAN_PRESETS.find((p) => p.id === planId)!;
  const seatsNow = seatsAtVoteShare(chosen.shares, BASE, vote);
  const seatsAtHalf = seatsAtVoteShare(chosen.shares, BASE, 0.5);
  // vote share A needs for a majority of seats
  const needed = useMemo(() => {
    for (let v = 0.3; v <= 0.7001; v += 0.0025) if (seatsAtVoteShare(chosen.shares, BASE, v) > DISTRICTS / 2) return v;
    return NaN;
  }, [chosen]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 600;
      const thumb = wide ? Math.min(180, height - 40) : 0;
      const left = 46;
      const right = width - (wide ? thumb + 40 : 16);
      const top = 26;
      const bottom = height - 34;
      const vMin = 0.3;
      const vMax = 0.7;
      const X = (v: number) => left + ((v - vMin) / (vMax - vMin)) * (right - left);
      const Y = (s: number) => bottom - (s / DISTRICTS) * (bottom - top);
      // grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let s = 0; s <= DISTRICTS; s++) {
        ctx.moveTo(left, Y(s));
        ctx.lineTo(right, Y(s));
      }
      for (let v = 0.3; v <= 0.7001; v += 0.1) {
        ctx.moveTo(X(v), top);
        ctx.lineTo(X(v), bottom);
      }
      ctx.stroke();
      for (let s = 0; s <= DISTRICTS; s++) drawScreenText(ctx, String(s), left - 8, Y(s), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      for (let v = 0.3; v <= 0.7001; v += 0.1) drawScreenText(ctx, `${Math.round(v * 100)}%`, X(v), bottom + 6, { color: ECON.muted, align: 'center', font: TINY_FONT });
      drawScreenText(ctx, 'party A’s statewide vote', right, bottom + 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, 'seats for party A', left, top - 18, { color: ECON.muted, font: TINY_FONT });
      // proportional representation and the 50–50 point
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(vMin), Y(vMin * DISTRICTS));
      ctx.lineTo(X(vMax), Y(vMax * DISTRICTS));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.beginPath();
      ctx.moveTo(X(0.5), top);
      ctx.lineTo(X(0.5), bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'proportional', X(0.66), Y(0.66 * DISTRICTS) + 6, { color: ECON.equilibrium, align: 'center', font: TINY_FONT });
      // every plan's step curve, the chosen one bright
      const draw = (shares: number[], colour: string, w: number, alpha: number) => {
        ctx.strokeStyle = colour;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = w;
        ctx.beginPath();
        let prev = seatsAtVoteShare(shares, BASE, vMin);
        ctx.moveTo(X(vMin), Y(prev));
        for (let v = vMin; v <= vMax; v += 0.001) {
          const s = seatsAtVoteShare(shares, BASE, v);
          if (s !== prev) {
            ctx.lineTo(X(v), Y(prev));
            ctx.lineTo(X(v), Y(s));
            prev = s;
          }
        }
        ctx.lineTo(X(vMax), Y(prev));
        ctx.stroke();
        ctx.globalAlpha = 1;
      };
      curves.filter((c) => c.id !== planId).forEach((c) => draw(c.shares, CURVE_COLOUR[c.id], 1.25, 0.35));
      ctx.save();
      ctx.shadowColor = CURVE_COLOUR[planId];
      ctx.shadowBlur = 10;
      draw(chosen.shares, CURVE_COLOUR[planId], 3, 1);
      ctx.restore();
      // the current vote
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(X(vote), Y(seatsNow), 6, 0, 2 * Math.PI);
      ctx.fill();
      drawScreenText(ctx, `${Math.round(vote * 100)}% → ${seatsNow} ${seatsNow === 1 ? 'seat' : 'seats'}`, X(vote) + 10, Y(seatsNow) - 18, { color: ECON.text, font: SMALL_FONT });
      if (wide) {
        const g = gridGeometry(thumb, thumb, 0);
        ctx.save();
        ctx.translate(width - thumb - 16, top + 6);
        drawPlan(ctx, g, plan.plan, { labels: false });
        ctx.restore();
        drawScreenText(ctx, plan.name, width - 16 - thumb / 2, top + thumb + 12, { color: CURVE_COLOUR[planId], align: 'center', font: SMALL_FONT });
      }
    },
    [planId, vote, curves, chosen, plan, seatsNow]
  );

  const bias = seatsAtHalf - DISTRICTS / 2;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Seats–votes curve for ${plan.name}. At ${Math.round(vote * 100)} percent of the vote party A wins ${seatsNow} seats; it needs ${Number.isNaN(needed) ? 'more than 70' : Math.round(needed * 100)} percent for a majority.`}
      />
      <DemoControls>
        <OptionGroup aria-label="Map" options={PLAN_PRESETS.map((p) => ({ value: p.id, label: p.name }))} value={planId} onValueChange={setPlanId} />
        <LabeledSlider label="Party A’s statewide vote (uniform swing)" value={vote} displayValue={`${(vote * 100).toFixed(1)}%`} min={0.3} max={0.7} step={0.005} tone="amber" onValueChange={setVote} />
        <DemoCallout tone={Math.abs(bias) >= 1 ? 'rose' : 'indigo'}>
          With an even 50–50 vote, this map gives party A {seatsAtHalf} of {DISTRICTS} seats
          {bias > 0 ? ', a head start for A' : bias < 0 ? ', a head start for B' : ''}. Party A needs{' '}
          {Number.isNaN(needed) ? 'more than 70%' : `about ${Math.round(needed * 100)}%`} of the vote to win a majority of seats. On a symmetric map
          each party would need just over half.
        </DemoCallout>
        <DemoNote>
          Uniform swing adds the same number of percentage points to party A in every district. It is the standard simple model for
          “what if the vote had been different?” and the basis of the partisan symmetry tests used by political scientists.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

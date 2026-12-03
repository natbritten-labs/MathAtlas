'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { maxIntervals, partition, shoot } from '@/lib/economics/lemons-and-signals/cheap-talk';
import { FONT, TINY } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, MONEY, intervalColor } from '../shared/colors';

/**
 * Build an equilibrium by hand. Drag the first boundary; each later boundary
 * is forced by the adviser’s indifference: at a boundary, his favourite
 * action (the state plus his bias, in coral) must lie exactly halfway
 * between the two zone midpoints (cyan). Only some starting points make the
 * last boundary land exactly on 1.
 */

const HEIGHT = 300;
const SPAN = 1.6;

export function ShootingForEquilibrium() {
  const [bias, setBias] = useState(0.04);
  const [a1, setA1] = useState(0.2);
  const lineRef = useRef<{ x0: number; x1: number } | null>(null);
  const seq = shoot(a1, bias);
  const end = seq[seq.length - 1];
  const zones = seq.length - 1;
  const hit = Math.abs(end - 1) < 0.004;
  const most = maxIntervals(bias, 12);

  const drag = useCanvasDrag((px) => {
    const l = lineRef.current;
    if (!l) return;
    setA1(Math.round(Math.min(1, Math.max(0.002, ((px - l.x0) / (l.x1 - l.x0)) * SPAN)) * 1000) / 1000);
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const x0 = 24;
      const x1 = width - 24;
      lineRef.current = { x0, x1 };
      const sx = (v: number) => x0 + (v / SPAN) * (x1 - x0);
      const lineY = 130;
      // states beyond 1 do not exist
      ctx.fillStyle = 'rgba(244, 63, 94, 0.07)';
      ctx.fillRect(sx(1), 30, sx(SPAN) - sx(1), height - 60);
      drawScreenText(ctx, 'no such states', (sx(1) + sx(SPAN)) / 2, 36, { color: 'rgba(244, 63, 94, 0.7)', align: 'center', font: TINY });
      for (let i = 0; i < zones; i++) {
        ctx.fillStyle = intervalColor(i);
        ctx.globalAlpha = 0.3;
        ctx.fillRect(sx(seq[i]), lineY - 20, sx(seq[i + 1]) - sx(seq[i]), 40);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
      ctx.beginPath();
      ctx.moveTo(sx(0), lineY);
      ctx.lineTo(sx(SPAN), lineY);
      ctx.stroke();
      // the boundary at 1, where the sequence must land
      ctx.strokeStyle = hit ? GOOD_TYPE : MONEY;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx(1), lineY - 50);
      ctx.lineTo(sx(1), lineY + 50);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, '1', sx(1), lineY + 54, { color: ECON.text, align: 'center', font: FONT });
      drawScreenText(ctx, '0', sx(0), lineY + 54, { color: ECON.text, align: 'center', font: FONT });
      // midpoints and the indifference arcs at each interior boundary
      const mids = seq.slice(1).map((a, i) => (seq[i] + a) / 2);
      mids.forEach((mid, i) => {
        ctx.fillStyle = GOOD_TYPE;
        ctx.beginPath();
        ctx.arc(sx(mid), lineY + 30, 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (i === 0) drawScreenText(ctx, 'your action in each zone', sx(mid), lineY + 38, { color: GOOD_TYPE, align: 'left', font: TINY });
      });
      for (let i = 1; i < seq.length - 1; i++) {
        const want = seq[i] + bias;
        // both neighbouring actions are the same distance from what he wants
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const r = sx(want) - sx(mids[i - 1]);
        ctx.arc(sx(want), lineY + 30, Math.abs(r), Math.PI * 0.05, Math.PI * 0.95);
        ctx.stroke();
        ctx.fillStyle = BAD_TYPE;
        ctx.beginPath();
        ctx.moveTo(sx(want), lineY + 24);
        ctx.lineTo(sx(want) - 4, lineY + 16);
        ctx.lineTo(sx(want) + 4, lineY + 16);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 1; i < seq.length; i++) {
        const isFirst = i === 1;
        ctx.strokeStyle = isFirst ? MONEY : '#f8fafc';
        ctx.lineWidth = isFirst ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(sx(seq[i]), lineY - 26);
        ctx.lineTo(sx(seq[i]), lineY + 20);
        ctx.stroke();
      }
      ctx.fillStyle = MONEY;
      ctx.beginPath();
      ctx.roundRect(sx(a1) - 7, lineY - 40, 14, 16, 4);
      ctx.fill();
      drawScreenText(ctx, 'drag the first boundary', sx(a1), lineY - 44, { color: MONEY, align: 'center', baseline: 'bottom', font: TINY });
      drawScreenText(
        ctx,
        hit ? `Lands on 1: an equilibrium with ${zones} zones` : end > 1 ? `Overshoots: last boundary at ${end.toFixed(3)}` : `Falls short at ${end.toFixed(3)}`,
        x0,
        14,
        { color: hit ? GOOD_TYPE : MONEY, font: 'bold 13px ui-sans-serif, system-ui, sans-serif' }
      );
    },
    [a1, bias]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-ew-resize"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`First boundary ${a1.toFixed(3)}, bias ${bias.toFixed(3)}: boundaries ${seq.map((v) => v.toFixed(3)).join(', ')}. ${hit ? 'This is an equilibrium.' : 'Not an equilibrium.'}`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={a1.toFixed(3)} label="first boundary" tone="amber" />
          <DemoStat value={end.toFixed(3)} label="where the last boundary lands" alarming={!hit} />
          <DemoStat value={most} label="most zones possible" tone="cyan" />
        </div>
        <DemoCallout>
          {hit ? (
            <>
              Every boundary is a state where the adviser is torn: the coral marker (the truth plus his bias) sits exactly midway
              between the two neighbouring actions. And the zones fill the line exactly. This is an equilibrium.
            </>
          ) : (
            <>
              Each zone must be 4 × {bias.toFixed(3)} = {(4 * bias).toFixed(3)} wider than the one before, or the adviser at the boundary
              would rather point to one side. {end > 1 ? 'This start makes the zones run past 1, so the last zone is cut short and its midpoint moves.' : ''} Drag the first boundary
              until the sequence lands exactly on 1.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="First boundary (or drag on the line)" value={a1} displayValue={a1.toFixed(3)} min={0.002} max={1} step={0.001} onValueChange={setA1} tone="amber" />
          <LabeledSlider label="Adviser’s bias" value={bias} displayValue={bias.toFixed(3)} min={0} max={0.12} step={0.002} onValueChange={setBias} tone="rose" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Snap to the equilibrium with</span>
          {Array.from({ length: Math.min(most, 8) }, (_, i) => i + 1).map((k) => (
            <ActionButton key={k} onClick={() => setA1(partition(k, bias)[1])}>
              {k} {k === 1 ? 'zone' : 'zones'}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          At a boundary aᵢ the adviser wants aᵢ + b and the actions on either side are the midpoints of the neighbouring zones.
          Equal distance gives aᵢ₊₁ = 2aᵢ − aᵢ₋₁ + 4b: each zone is 4b longer than the last. With N zones filling [0, 1], the
          first one has length 1/N − 2b(N − 1), which must be positive.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

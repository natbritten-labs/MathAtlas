'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawAxes, drawLabel, drawPoint, drawScreenText, drawSegment, makeView, useAnimationFrame, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { requirementChoices, separatingRange, type SpenceModel } from '@/lib/economics/lemons-and-signals/signaling';
import { FONT, TINY, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, GOOD_SOFT, MONEY } from '../shared/colors';

/**
 * Employers announce: a diploma that takes e* years earns the high wage.
 * Drag the requirement and watch each type’s net payoff (wage minus the cost
 * of the years in school) and the crowd of graduates. Only requirements in
 * the separating range sort the able from the rest, and only there do the
 * employers’ beliefs come true.
 */

const HEIGHT = 440;
const X_MAX = 4;
const Y_MAX = 100;
const CROWD = 30;
const ABLE = 12;

export function DiplomaRequirement() {
  const [eStar, setEStar] = useState(1.5);
  const [costHigh, setCostHigh] = useState(20);
  const m: SpenceModel = { low: 40, high: 80, costLow: 40, costHigh, shareHigh: ABLE / CROWD };
  const [eMin, eMax] = separatingRange(m);
  const choice = requirementChoices(m, eStar);
  const viewRef = useRef<{ view: PlotView; w: number; h: number } | null>(null);
  const posRef = useRef<number[]>(Array(CROWD).fill(0));
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const targets = Array.from({ length: CROWD }, (_, i) => ((i < ABLE ? choice.high : choice.low) ? 1 : 0));
  const moving = posRef.current.some((p, i) => Math.abs(p - targets[i]) > 0.003);

  useAnimationFrame((dt) => {
    let still = true;
    posRef.current = posRef.current.map((p, i) => {
      const n = p + (targets[i] - p) * Math.min(1, dt * (3 + (i % 5)));
      if (Math.abs(n - targets[i]) > 0.003) still = false;
      return Math.abs(n - targets[i]) > 0.003 ? n : targets[i];
    });
    redraw();
    if (still) setVersion((v) => v + 1);
  }, moving && visible);

  const drag = useCanvasDrag(
    (px) => {
      const v = viewRef.current;
      if (!v) return;
      setEStar(Math.round(Math.min(X_MAX - 0.05, Math.max(0.05, v.view.wx(px))) * 20) / 20);
    },
    (px, py) => !!viewRef.current && px < viewRef.current.w && py < viewRef.current.h
  );

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 640;
      const cw = wide ? Math.round(width * 0.6) : width;
      const ch = wide ? height : 270;
      const view = makeView({ xMin: -0.35, xMax: X_MAX, yMin: -9, yMax: Y_MAX }, cw, ch);
      viewRef.current = { view, w: cw, h: ch };
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.clip();
      // separating range on the axis
      ctx.fillStyle = GOOD_SOFT;
      ctx.fillRect(view.sx(eMin), view.sy(Y_MAX), view.sx(eMax) - view.sx(eMin), view.sy(0) - view.sy(Y_MAX));
      drawLabel(ctx, view, 'separating range', (eMin + eMax) / 2, Y_MAX - 2, { color: GOOD_TYPE, align: 'center', baseline: 'top', dx: 0, dy: 4, font: TINY });
      drawAxes(ctx, view, { xLabel: 'years of education', yLabel: '$ thousand a year', xStep: 1, yStep: 20 });
      // the wage schedule
      drawSegment(ctx, view, 0, m.low, eStar, m.low, { color: MONEY, width: 2.5 });
      drawSegment(ctx, view, eStar, m.high, X_MAX, m.high, { color: MONEY, width: 2.5 });
      drawSegment(ctx, view, eStar, m.low, eStar, m.high, { color: MONEY, width: 1, dash: [3, 4] });
      drawLabel(ctx, view, 'wage', X_MAX, m.high, { color: MONEY, align: 'right', dx: -4, dy: -6 });
      // net payoff of each type
      for (const [cost, color, chooses] of [
        [m.costLow, BAD_TYPE, choice.low],
        [m.costHigh, GOOD_TYPE, choice.high],
      ] as const) {
        drawSegment(ctx, view, 0, m.low, eStar, m.low - cost * eStar, { color, width: 2, dash: [6, 4] });
        drawSegment(ctx, view, eStar, m.high - cost * eStar, X_MAX, m.high - cost * X_MAX, { color, width: 2, dash: [6, 4] });
        const e = chooses ? eStar : 0;
        drawPoint(ctx, view, e, chooses ? m.high - cost * eStar : m.low, { color, r: 6 });
      }
      drawLabel(ctx, view, 'able: wage − cost', X_MAX, m.high - m.costHigh * X_MAX, { color: GOOD_TYPE, align: 'right', dx: -4, dy: -6, font: TINY });
      // handle
      const hx = view.sx(eStar);
      ctx.fillStyle = MONEY;
      ctx.beginPath();
      ctx.roundRect(hx - 6, view.sy(0) - 10, 12, 20, 4);
      ctx.fill();
      drawScreenText(ctx, `diploma: ${eStar.toFixed(2)} yrs`, hx, view.sy(0) + 14, { color: MONEY, align: 'center', font: FONT });
      ctx.restore();
      // the crowd
      const crowd = wide ? { x: cw + 16, y: 14, w: width - cw - 26, h: height - 28 } : { x: 10, y: ch + 10, w: width - 20, h: height - ch - 20 };
      const zoneH = crowd.h / 2 - 6;
      const zones = [
        { y: crowd.y + zoneH + 12, label: `no diploma: paid $${m.low}k`, color: ECON.muted },
        { y: crowd.y, label: `diploma: paid $${m.high}k`, color: MONEY },
      ];
      zones.forEach((z) => {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.beginPath();
        ctx.roundRect(crowd.x, z.y, crowd.w, zoneH, 8);
        ctx.fill();
        ctx.stroke();
        drawScreenText(ctx, z.label, crowd.x + 8, z.y + 6, { color: z.color, font: FONT });
      });
      const perRow = 10;
      const sp = Math.min(crowd.w / (perRow + 1), (zoneH - 26) / 3.4);
      posRef.current.forEach((p, i) => {
        const col = i % perRow;
        const row = Math.floor(i / perRow);
        const x = crowd.x + (col + 1) * (crowd.w / (perRow + 1));
        const yNo = zones[0].y + 30 + row * sp * 1.1;
        const yYes = zones[1].y + 30 + row * sp * 1.1;
        const y = yNo + (yYes - yNo) * p;
        const color = i < ABLE ? GOOD_TYPE : BAD_TYPE;
        const r = Math.max(2.5, sp * 0.18);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x - r * 1.2, y + r * 1.25, r * 2.4, r * 2.4, r);
        ctx.fill();
        if (p > 0.95) {
          // a mortarboard for each graduate
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(x - r * 1.3, y - r * 1.25, r * 2.6, r * 0.45);
        }
      });
      const verdict =
        choice.outcome === 'separating' ? 'beliefs confirmed: every graduate is able' : choice.outcome === 'everyone' ? 'beliefs wrong: employers overpay half the graduates' : 'nobody graduates: the diploma tells nothing';
      drawScreenText(ctx, verdict, crowd.x + crowd.w / 2, crowd.y + crowd.h - 4, {
        color: choice.outcome === 'separating' ? GOOD_TYPE : BAD_TYPE,
        align: 'center',
        baseline: 'bottom',
        font: TINY,
      });
    },
    [eStar, costHigh]
  );

  // average schooling cost across the whole crowd
  const wasted =
    choice.outcome === 'separating'
      ? (m.costHigh * eStar * ABLE) / CROWD
      : choice.outcome === 'everyone'
        ? ((m.costHigh * ABLE + m.costLow * (CROWD - ABLE)) * eStar) / CROWD
        : 0;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-ew-resize"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Diploma requirement ${eStar.toFixed(2)} years. Separating range ${eMin.toFixed(2)} to ${eMax.toFixed(2)} years. ${choice.high ? 'Able workers graduate' : 'Able workers skip school'}; ${choice.low ? 'others graduate too' : 'others do not'}.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${eMin.toFixed(2)}–${eMax.toFixed(2)}`} label="years that separate the types" tone="cyan" />
          <DemoStat value={choice.outcome === 'separating' ? 'separating' : choice.outcome === 'everyone' ? 'everyone' : 'nobody'} label="who earns the diploma" alarming={choice.outcome !== 'separating'} />
          <DemoStat value={`$${wasted.toFixed(0)}k`} label="schooling cost per worker, on average" />
        </div>
        <DemoCallout>
          {choice.outcome === 'everyone' ? (
            <>
              The diploma is so easy that it pays even for the less able: $40k of extra wage costs them only ${(m.costLow * eStar).toFixed(0)}k.
              Everyone graduates, so the diploma says nothing, and employers can’t keep paying $80k to all of them.
            </>
          ) : choice.outcome === 'nobody' ? (
            <>
              The requirement is so demanding that even able workers, at ${costHigh}k a year, would spend more than the $40k raise. Nobody
              graduates.
            </>
          ) : (
            <>
              Separation. For the less able, {eStar.toFixed(2)} years cost ${(m.costLow * eStar).toFixed(0)}k, at least the $40k raise, so they
              skip it. The able pay ${(costHigh * eStar).toFixed(0)}k and come out ahead. The diploma is believed because it is too
              expensive to fake. {eStar > eMin + 0.01 ? `A requirement of ${eMin.toFixed(2)} years would sort them just as well, more cheaply.` : 'This is the cheapest requirement that works.'}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Diploma requirement (or drag on the chart)" value={eStar} displayValue={`${eStar.toFixed(2)} years`} min={0.05} max={3.95} step={0.05} onValueChange={setEStar} />
          <LabeledSlider label="Cost of a year of school for an able worker" value={costHigh} displayValue={`$${costHigh}k`} min={10} max={38} step={1} onValueChange={setCostHigh} tone="cyan" />
        </div>
        <DemoNote>
          Able workers (cyan) produce $80k a year, the rest (coral) $40k. A year of school costs the less able $40k in effort and
          forgone pay. Education teaches nothing here; it only sorts. The dashed lines are wage minus schooling cost for each type,
          and the dots mark each type’s best choice: no school, or exactly the requirement.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

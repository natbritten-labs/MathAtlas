'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawFunction, drawLabel, drawPoint, drawScreenText, drawSegment, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  BAKERY,
  marginalProductRate,
  peakTotalProduct,
  totalProduct,
  withOvens,
} from '@/lib/economics/firms-and-markets/production';
import { CHART_HEIGHT, PRODUCT, SMALL_FONT, econView, num, useCanvasDrag } from '../shared/chart';

/**
 * The short run versus the long run. With the number of ovens fixed, adding
 * bakers runs into diminishing returns. Buying more ovens shifts the whole
 * total product curve up and pushes the point of diminishing returns
 * further out; doubling ovens and bakers together doubles output, because
 * this bakery has constant returns to scale.
 */

const L_MAX = 20;
const OVEN_CHOICES = [1, 2, 3, 4];

export function MoreOvens() {
  const [ovens, setOvens] = useState(2);
  const [L, setL] = useState(6);
  const viewRef = useRef<PlotView | null>(null);

  const f = withOvens(BAKERY, ovens);
  const tp = totalProduct(f, L);
  const mp = marginalProductRate(f, L);
  const half = withOvens(BAKERY, ovens / 2);
  const halfTp = totalProduct(half, L / 2);

  const { canvasRef: tpRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: L_MAX, yMax: 560 }, { xLabel: 'bakers L', yLabel: 'loaves per day' });
      viewRef.current = view;
      for (const k of OVEN_CHOICES) {
        const g = withOvens(BAKERY, k);
        const top = Math.min(L_MAX, peakTotalProduct(g) * 1.15);
        const active = k === ovens;
        drawFunction(ctx, view, (x) => totalProduct(g, x), {
          from: 0, to: top, color: active ? PRODUCT.total : 'rgba(148, 163, 184, 0.35)', width: active ? 2.75 : 1.5,
        });
        const peak = peakTotalProduct(g);
        drawLabel(ctx, view, `${k} oven${k > 1 ? 's' : ''}`, peak, totalProduct(g, peak), {
          color: active ? PRODUCT.total : ECON.muted, align: 'center', dx: 0, dy: -6, font: SMALL_FONT,
        });
      }
      drawSegment(ctx, view, L, 0, L, tp, { color: 'rgba(226, 232, 240, 0.3)', dash: [3, 4], width: 1 });
      drawPoint(ctx, view, L, tp, { color: PRODUCT.total, r: 6 });
      drawScreenText(ctx, 'drag to change the number of bakers', width - 10, height - 18, { color: ECON.muted, align: 'right', font: SMALL_FONT });
    },
    [ovens, L, tp]
  );

  const { canvasRef: mpRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: L_MAX, yMax: 32, yMin: -12 }, { xLabel: 'bakers L', yLabel: 'marginal product' });
      for (const k of OVEN_CHOICES) {
        const g = withOvens(BAKERY, k);
        const active = k === ovens;
        drawFunction(ctx, view, (x) => marginalProductRate(g, x), {
          from: 0, to: L_MAX, color: active ? PRODUCT.marginal : 'rgba(148, 163, 184, 0.3)', width: active ? 2.5 : 1.25,
        });
        const peakL = 2 * k;
        drawLabel(ctx, view, `${k}`, peakL, marginalProductRate(g, peakL), { color: active ? PRODUCT.marginal : ECON.muted, align: 'center', dx: 0, dy: -6, font: SMALL_FONT });
      }
      drawSegment(ctx, view, L, view.yMin, L, view.yMax, { color: 'rgba(226, 232, 240, 0.3)', width: 1 });
      drawPoint(ctx, view, L, mp, { color: PRODUCT.marginal, r: 5 });
      drawScreenText(ctx, 'marginal product curves, labelled by ovens', 10, 8, { color: PRODUCT.marginal, font: SMALL_FONT });
    },
    [ovens, L, mp]
  );

  const drag = useCanvasDrag((px) => viewRef.current && setL(Math.round(clamp(viewRef.current.wx(px), 0, L_MAX))));

  const canDouble = ovens * 2 <= 4 && L * 2 <= L_MAX;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={tpRef}
          className="block w-full cursor-ew-resize"
          style={{ height: CHART_HEIGHT, touchAction: 'none' }}
          role="img"
          aria-label={`Total product curves for one to four ovens; with ${ovens} ovens and ${L} bakers the bakery makes ${num(tp)} loaves.`}
          {...drag}
        />
        <canvas
          ref={mpRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label="Marginal product curves for one to four ovens."
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(tp)} label="loaves per day" />
          <DemoStat value={num(mp)} label="marginal product of one more baker" alarming={mp < 0} />
          <DemoStat value={L > 0 ? num(tp / L) : '—'} label="loaves per baker" tone="amber" />
          <DemoStat value={num(tp / ovens)} label="loaves per oven" />
        </div>
        <DemoCallout>
          {ovens % 2 === 0 && L % 2 === 0 && L > 0 ? (
            <>
              With {ovens} ovens and {L} bakers the bakery makes {num(tp)} loaves. Half of everything, {ovens / 2} oven
              {ovens / 2 > 1 ? 's' : ''} and {L / 2} bakers, makes {num(halfTp)}: exactly half. Scaling every input together
              scales output in proportion, so the long run has <strong>constant returns to scale</strong> even though the
              short run has diminishing returns.
            </>
          ) : (
            <>
              With the ovens fixed, the {L === 0 ? 'first' : `next`} baker adds about {num(mp)} loaves. More ovens shift the
              whole curve up and push diminishing returns further out: each oven can keep about two bakers fully busy.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Ovens (fixed in the short run)" value={ovens} min={1} max={4} step={1} onValueChange={setOvens} tone="orange" />
          <LabeledSlider label="Bakers" value={L} min={0} max={L_MAX} step={1} onValueChange={setL} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            disabled={!canDouble}
            onClick={() => {
              setOvens((k) => k * 2);
              setL((l) => l * 2);
            }}
          >
            Double ovens and bakers
          </ActionButton>
          <ActionButton
            disabled={ovens % 2 !== 0 || L % 2 !== 0}
            onClick={() => {
              setOvens((k) => k / 2);
              setL((l) => l / 2);
            }}
          >
            Halve both
          </ActionButton>
        </div>
        <DemoNote>
          The short run is any period in which at least one input (here, the ovens) cannot be changed. In the long run every
          input is variable, so the firm can choose the size of its kitchen as well as its staff.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

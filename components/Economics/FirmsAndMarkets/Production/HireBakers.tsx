'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawLabel, drawPoint, drawScreenText, drawSegment, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { BAKERY, averageProduct, marginalProduct, totalProduct } from '@/lib/economics/firms-and-markets/production';
import { CHART_HEIGHT, PRODUCT, SMALL_FONT, econView, fillRect, num } from '../shared/chart';

/**
 * A bakery with two ovens hires bakers one at a time. Each baker walks a
 * loop between the work table and an oven; once the ovens are busy the
 * newcomers queue and everyone slows down, so output per baker falls. The
 * bar chart records the marginal product of every hire: rising while the
 * bakers can specialise, then falling as they crowd the fixed ovens.
 */

const MAX_WORKERS = 10;
/** seconds of animation per working day */
const DAY = 6;
const OVENS = 2;

export function HireBakers() {
  const [workers, setWorkers] = useState(0);
  const animRef = useRef({ t: 0, loaves: 0, day: 0 });

  const tp = totalProduct(BAKERY, workers);
  const mp = workers > 0 ? marginalProduct(BAKERY, workers) : 0;
  const ap = workers > 0 ? averageProduct(BAKERY, workers) : 0;
  const bestAp = averageProduct(BAKERY, 6);

  const { canvasRef: kitchenRef, redraw } = useCanvas(
    (ctx, width, height) => drawKitchen(ctx, width, height, workers, animRef.current, tp, bestAp),
    [workers]
  );

  useAnimationFrame((dt) => {
    const a = animRef.current;
    a.t += dt;
    a.day += dt / DAY;
    if (a.day >= 1) {
      a.day -= 1;
      a.loaves = 0;
    }
    a.loaves = tp * a.day;
    redraw();
  }, true);

  const { canvasRef: barsRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: MAX_WORKERS + 0.8, yMax: 30, yMin: -10, xMin: -0.6 }, {
        xLabel: 'baker number', yLabel: 'loaves per day', xStep: 1, yStep: 5,
      });
      for (let L = 1; L <= workers; L++) {
        const m = marginalProduct(BAKERY, L);
        fillRect(ctx, view, L - 0.35, 0, L + 0.35, m, m >= 0 ? (L === workers ? PRODUCT.marginal : PRODUCT.marginalSoft) : PRODUCT.negative);
      }
      // average product, joined dots
      for (let L = 1; L <= workers; L++) {
        if (L > 1) drawSegment(ctx, view, L - 1, averageProduct(BAKERY, L - 1), L, averageProduct(BAKERY, L), { color: PRODUCT.average, width: 2 });
      }
      for (let L = 1; L <= workers; L++) drawPoint(ctx, view, L, averageProduct(BAKERY, L), { color: PRODUCT.average, r: 3.5 });
      if (workers > 0) drawLabel(ctx, view, `+${num(mp)}`, workers, Math.max(mp, 0), { color: mp >= 0 ? PRODUCT.marginal : PRODUCT.negative, align: 'center', dx: 0, dy: -4 });
      drawScreenText(ctx, 'bars: marginal product of each baker', 10, 8, { color: PRODUCT.marginal, font: SMALL_FONT });
      drawScreenText(ctx, 'dots: average product (output per baker)', 10, 24, { color: PRODUCT.average, font: SMALL_FONT });
      if (workers === 0) drawScreenText(ctx, 'hire the first baker', width / 2, height / 2, { color: ECON.muted, align: 'center' });
    },
    [workers]
  );

  const previousMp = workers > 1 ? marginalProduct(BAKERY, workers - 1) : 0;
  const message =
    workers === 0
      ? 'An empty bakery: two ovens, a work table, no bakers and no bread. Hire someone.'
      : workers === 1
        ? `The first baker makes ${num(mp)} loaves alone, doing every job and walking back and forth to the ovens. Hire another.`
        : mp > previousMp
          ? `Baker ${workers} adds ${num(mp)} loaves, more than the one before: with more hands, one can knead while another shapes and another minds the ovens. Marginal product is rising.`
          : mp === previousMp
            ? `Baker ${workers} adds ${num(mp)} loaves, the same as the one before. Marginal product has reached its peak: the ovens are nearly full, and from here each hire will add less.`
            : mp > 0
              ? `Baker ${workers} still adds bread (${num(mp)} loaves), but less than the one before. The two ovens are now the bottleneck, so each extra pair of hands helps less. This is diminishing marginal returns.`
              : `Baker ${workers} gets in everyone’s way: output falls by ${num(-mp)} loaves. Marginal product is negative. No sensible bakery hires this far.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={kitchenRef}
          className="block w-full"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`A bakery with two ovens and ${workers} bakers, producing ${num(tp)} loaves a day.`}
        />
        <canvas
          ref={barsRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: CHART_HEIGHT }}
          role="img"
          aria-label={`Bar chart of marginal product for bakers 1 to ${workers}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={workers} label="bakers" />
          <DemoStat value={num(tp)} label="total product, loaves per day" />
          <DemoStat value={workers ? num(mp) : '—'} label="marginal product of the last baker" alarming={workers > 0 && mp < 0} />
          <DemoStat value={workers ? num(ap) : '—'} label="average product, loaves per baker" tone="amber" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={workers >= MAX_WORKERS} onClick={() => setWorkers((w) => Math.min(MAX_WORKERS, w + 1))}>
            Hire a baker
          </ActionButton>
          <ActionButton disabled={workers === 0} onClick={() => setWorkers((w) => Math.max(0, w - 1))}>
            Let one go
          </ActionButton>
          <ActionButton disabled={workers === 0} onClick={() => setWorkers(0)}>
            Start over
          </ActionButton>
        </div>
        <DemoNote>
          Output is TP(L) = 6L² − 0.5L³ loaves a day with two ovens. The basket fills over each working day; bakers slow
          down as the kitchen gets crowded.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawKitchen(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  workers: number,
  anim: { t: number; loaves: number; day: number },
  tp: number,
  bestAp: number
) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
  const floorTop = height * 0.12;
  const floorBottom = height * 0.86;
  const left = width * 0.05;
  const right = width * 0.74;
  // floor
  ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.fillRect(left, floorTop, right - left, floorBottom - floorTop);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeRect(left + 0.5, floorTop + 0.5, right - left, floorBottom - floorTop);

  // the ovens along the top wall
  const ovenW = (right - left) * 0.2;
  const ovenH = height * 0.13;
  const ovenXs = [left + (right - left) * 0.25, left + (right - left) * 0.68];
  // speed falls as the kitchen crowds: proportional to output per baker
  const speed = workers > 0 ? (0.35 * averageProduct(BAKERY, workers)) / bestAp : 0;
  const positions: { x: number; y: number; atOven: number | null }[] = [];
  for (let i = 0; i < workers; i++) {
    const tableX = left + ((right - left) * (i + 0.5)) / MAX_WORKERS;
    const tableY = floorBottom - height * 0.16;
    const oven = i % OVENS;
    const ovenX = ovenXs[oven];
    const ovenY = floorTop + ovenH + 14;
    // queue: bakers beyond the second per oven wait in line below it
    const slot = Math.floor(i / OVENS);
    const s = (anim.t * speed + i * 0.37) % 1;
    // out and back: 0 → 1 → 0
    const u = s < 0.5 ? s * 2 : 2 - s * 2;
    const ease = u * u * (3 - 2 * u);
    const targetY = ovenY + Math.min(slot, 3) * 14;
    const x = tableX + (ovenX - tableX) * ease;
    const y = tableY + (targetY - tableY) * ease;
    positions.push({ x, y, atOven: ease > 0.92 ? oven : null });
  }
  ovenXs.forEach((x, k) => {
    const busy = positions.some((p) => p.atOven === k);
    ctx.fillStyle = busy ? 'rgba(251, 146, 60, 0.85)' : 'rgba(251, 146, 60, 0.35)';
    ctx.shadowColor = '#fb923c';
    ctx.shadowBlur = busy ? 18 : 0;
    ctx.fillRect(x - ovenW / 2, floorTop + 4, ovenW, ovenH);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(15, 15, 36, 0.9)';
    ctx.strokeRect(x - ovenW / 2 + 6, floorTop + 10, ovenW - 12, ovenH - 12);
    drawScreenText(ctx, `oven ${k + 1}`, x, floorTop + ovenH + 6, { color: ECON.muted, align: 'center', font: SMALL_FONT, baseline: 'top' });
  });

  // the work table
  ctx.fillStyle = 'rgba(217, 199, 163, 0.35)';
  ctx.fillRect(left + 8, floorBottom - height * 0.1, right - left - 16, height * 0.06);
  drawScreenText(ctx, 'work table', (left + right) / 2, floorBottom + 6, { color: ECON.muted, align: 'center', font: SMALL_FONT });

  // bakers
  for (const p of positions) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // hat
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(p.x - 5, p.y - 15, 10, 6);
  }

  // the basket of today's loaves
  const bx = width * 0.87;
  const loaves = Math.floor(anim.loaves / 4);
  const perRow = 4;
  for (let i = 0; i < Math.min(loaves, 40); i++) {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    ctx.beginPath();
    ctx.ellipse(bx - 24 + c * 16, floorBottom - 8 - r * 8, 7, 4, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#d6a15b';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(217, 199, 163, 0.6)';
  ctx.strokeRect(bx - 34, floorBottom - 2, 68, 6);
  drawScreenText(ctx, `${Math.round(anim.loaves)} loaves`, bx, floorTop, { color: ECON.text, align: 'center' });
  drawScreenText(ctx, `of ${num(tp)} today`, bx, floorTop + 16, { color: ECON.muted, align: 'center', font: SMALL_FONT });
  // day progress
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fillRect(bx - 34, floorTop + 36, 68, 4);
  ctx.fillStyle = ECON.price;
  ctx.fillRect(bx - 34, floorTop + 36, 68 * anim.day, 4);
  drawScreenText(ctx, 'each loaf icon = 4 loaves', bx, floorBottom + 6, { color: ECON.muted, align: 'center', font: SMALL_FONT });
}

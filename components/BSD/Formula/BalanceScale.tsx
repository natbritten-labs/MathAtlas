'use client';

import React from 'react';
import { beamAngle, formatFixed } from '@/lib/bsd/formula-display';
import { INK, label, useCanvas } from '../shared/canvas';

/**
 * A balance: Ω, ∏c and tors² stacked on the first pan, whose combined weight
 * is Ω · ∏c / tors², and the shared value L(E, 1) on the second. The beam
 * tilts by the log of the ratio of the two (beamAngle), so it is level exactly
 * when the formula balances.
 */

export interface PanWeights {
  omega: number;
  c: number;
  torsion: number;
}

export function BalanceScale({ weights, lValue, curveLabel }: { weights: PanWeights | null; lValue: number | null; curveLabel: string }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = 96;
      const L = Math.max(90, Math.min(width * 0.3, 230));
      const panHalf = Math.max(48, Math.min(L * 0.75, cx - L - 6, 120));
      const leftWeight = weights ? (weights.omega * weights.c) / (weights.torsion * weights.torsion) : NaN;
      const theta = weights && lValue !== null ? beamAngle(leftWeight, lValue) : 0;

      // Stand.
      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 34, height - 18);
      ctx.lineTo(cx + 34, height - 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(cx - 70, height - 18, 140, 8);
      ctx.restore();

      // Level marks and the pointer.
      ctx.save();
      ctx.strokeStyle = INK.dim;
      ctx.beginPath();
      ctx.arc(cx, cy, 40, -Math.PI / 2 - 0.4, -Math.PI / 2 + 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 36);
      ctx.lineTo(cx, cy - 46);
      ctx.stroke();
      const level = Math.abs(theta) < 1e-3;
      ctx.strokeStyle = level ? INK.generator : INK.sha;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 44 * Math.sin(theta), cy - 44 * Math.cos(theta));
      ctx.stroke();
      ctx.restore();
      label(ctx, level ? 'level' : theta > 0 ? 'tips to the first pan' : 'tips to the second pan', cx, cy - 58, level ? INK.generator : INK.sha, 'center');

      // Beam.
      const lx = cx - L * Math.cos(theta);
      const ly = cy + L * Math.sin(theta);
      const rx = cx + L * Math.cos(theta);
      const ry = cy - L * Math.sin(theta);
      ctx.save();
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.fillStyle = INK.text;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();

      const blockH = 24;
      const drawPan = (x: number, y: number, blocks: { text: string; colour: string }[], caption: string, captionColour: string) => {
        const panY = y + 96;
        ctx.save();
        ctx.strokeStyle = INK.chord;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - panHalf + 6, panY);
        ctx.moveTo(x, y);
        ctx.lineTo(x + panHalf - 6, panY);
        ctx.stroke();
        ctx.strokeStyle = INK.measured;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - panHalf, panY);
        ctx.quadraticCurveTo(x, panY + 18, x + panHalf, panY);
        ctx.stroke();
        ctx.restore();
        blocks.forEach((blk, i) => {
          const by = panY - (blocks.length - i) * (blockH + 3);
          ctx.save();
          ctx.fillStyle = blk.colour + '33';
          ctx.strokeStyle = blk.colour;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(x - panHalf + 8, by, 2 * panHalf - 16, blockH, 4);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          label(ctx, blk.text, x, by + blockH / 2, blk.colour, 'center', '11px ui-monospace, monospace');
        });
        label(ctx, caption, x, panY + 24, captionColour, 'center');
      };

      if (weights && lValue !== null) {
        drawPan(
          lx,
          ly,
          [
            { text: `Ω = ${formatFixed(weights.omega, 4)}`, colour: INK.period },
            { text: `× ∏c = ${formatFixed(weights.c, weights.c % 1 === 0 ? 0 : 2)}`, colour: INK.tamagawa },
            { text: `÷ tors² = ${formatFixed(weights.torsion * weights.torsion, Number.isInteger(weights.torsion) ? 0 : 2)}`, colour: INK.torsion },
          ],
          `= ${formatFixed(leftWeight, 6)}`,
          INK.measured,
        );
        drawPan(rx, ry, [{ text: `L(E, 1) = ${formatFixed(lValue, 6)}`, colour: INK.analytic }], 'the same for all three', INK.analytic);
        label(ctx, curveLabel, 12, 14, INK.accent);
      } else {
        label(ctx, 'computing the three curves…', cx, height / 2, INK.dim, 'center');
      }
    },
    [weights, lValue, curveLabel],
  );
  return (
    <canvas
      ref={ref}
      className="h-[330px] w-full rounded-lg"
      aria-label="A balance with the real period, the Tamagawa product and the torsion squared on one pan and the shared value of L of E at 1 on the other; it stays level for all three curves."
    />
  );
}

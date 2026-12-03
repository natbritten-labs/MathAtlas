'use client';

import React from 'react';
import { fmt } from '@/lib/linear-algebra/dense';
import type { Chain } from '@/lib/linear-algebra/quadratic-forms';
import { INK, MONO, SERIES, label, useCanvas } from '../shared/canvas';

/**
 * One row per normal mode, slowest first: its shape (the eigenvector of K, as bars, one per mass),
 * its frequency ω, how much of it is in the motion right now (qₖ = vₖ·x, a dot swinging inside the
 * fixed band ±|cₖ|), and its share of the energy (a bar that never moves while the chain does).
 */

const ROW = 34;
const HEAD = 24;

export function ModesPanel({
  chain,
  amounts,
  current,
  energies,
  highlight,
}: {
  chain: Chain;
  /** The amplitude cₖ of each mode (from the starting displacement). */
  amounts: readonly number[];
  /** The current coordinate qₖ(t) = vₖ·x(t) of each mode. */
  current: readonly number[];
  /** The current energy in each mode. */
  energies: readonly number[];
  /** A pure mode being shown, if any. */
  highlight: number | null;
}) {
  const n = chain.n;
  const height = HEAD + ROW * n + 6;
  const ref = useCanvas(
    (ctx, width) => {
      const total = energies.reduce((s, e) => s + e, 0);
      const reach = Math.max(1e-9, ...amounts.map(Math.abs));
      const col = { name: 4, shape: width * 0.19, meter: width * 0.46, energy: width * 0.78 };
      const shapeW = width * 0.24;
      const meterW = width * 0.29;
      const energyW = width - col.energy - 6;
      const small = width < 460 ? '10px' : '11px';
      label(ctx, 'mode, ω', col.name, 12, INK.muted, 'left', `${small} ${MONO}`);
      label(ctx, 'shape', col.shape, 12, INK.muted, 'left', `${small} ${MONO}`);
      label(ctx, 'amount now, q_k', col.meter, 12, INK.muted, 'left', `${small} ${MONO}`);
      label(ctx, 'energy share', col.energy, 12, INK.muted, 'left', `${small} ${MONO}`);

      chain.modes.forEach((mode, k) => {
        const top = HEAD + k * ROW;
        const mid = top + ROW / 2;
        const colour = SERIES[k % SERIES.length];
        if (highlight === k) {
          ctx.fillStyle = 'rgba(129, 140, 248, 0.14)';
          ctx.fillRect(0, top + 1, width, ROW - 2);
        }
        label(ctx, `${k + 1}`, col.name, mid - 6, colour, 'left', `bold 12px ${MONO}`);
        label(ctx, `ω ${fmt(mode.omega, 2)}`, col.name, mid + 8, INK.text, 'left', `${small} ${MONO}`);

        // The mode shape as bars about a baseline.
        const barW = shapeW / n;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(col.shape, mid);
        ctx.lineTo(col.shape + shapeW, mid);
        ctx.stroke();
        const peak = Math.max(...mode.shape.map(Math.abs));
        ctx.fillStyle = colour;
        mode.shape.forEach((v, i) => {
          const h = (v / peak) * (ROW / 2 - 4);
          ctx.fillRect(col.shape + i * barW + barW * 0.15, Math.min(mid, mid - h), barW * 0.7, Math.max(1, Math.abs(h)));
        });

        // The swinging coordinate inside its fixed band.
        const x0 = col.meter;
        const cx = x0 + meterW / 2;
        const toX = (q: number) => cx + (q / reach) * (meterW / 2 - 4);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(x0, mid - 3, meterW, 6);
        const band = Math.abs(amounts[k]);
        if (band > 1e-9 * reach) {
          ctx.fillStyle = colour;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(toX(-band), mid - 6, toX(band) - toX(-band), 12);
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(toX(current[k]), mid, 4.5, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.beginPath();
        ctx.moveTo(cx, mid - 8);
        ctx.lineTo(cx, mid + 8);
        ctx.stroke();

        // The energy share: constant in time.
        const share = total > 0 ? Math.max(0, energies[k] / total) : 0;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(col.energy, mid - 6, energyW, 12);
        ctx.fillStyle = colour;
        ctx.fillRect(col.energy, mid - 6, energyW * share, 12);
        label(ctx, total > 0 ? `${fmt(100 * share, share < 0.1 ? 1 : 0)}%` : '—', col.energy + energyW - 2, mid, INK.text, 'right', `${small} ${MONO}`);
      });
    },
    [chain, amounts, current, energies, highlight],
  );
  return (
    <canvas
      ref={ref}
      className="w-full bg-[#0a0a1a]"
      style={{ height }}
      aria-label={`The ${n} normal modes: each one's shape, frequency, current amount and share of the energy.`}
    />
  );
}


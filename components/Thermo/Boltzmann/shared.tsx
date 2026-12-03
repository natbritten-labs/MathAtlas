'use client';

import React, { useState } from 'react';
import { DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { INK, type makePlot } from '../shared/canvas';

/** Small pieces shared by the three "The Boltzmann Distribution" demos. */

type Plot = ReturnType<typeof makePlot>;

/** A demo of several experiments, one shown at a time. */
export function Tabs({ label, panels }: { label: string; panels: readonly { name: string; panel: React.ComponentType }[] }) {
  const [which, setWhich] = useState(panels[0].name);
  const Panel = (panels.find((p) => p.name === which) ?? panels[0]).panel;
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={panels.map((p) => ({ value: p.name, label: p.name }))} value={which} onValueChange={setWhich} aria-label={label} />
      </div>
      <Panel />
    </DemoFrame>
  );
}

/** A tick label for a power of ten on a logarithmic axis. */
export function power(exponent: number): string {
  if (exponent === 0) return '1';
  if (exponent === 1) return '10';
  return `10^{${exponent < 0 ? '−' : ''}${Math.abs(exponent)}}`;
}

/** Draw only inside a plot's frame. */
export function clipped(ctx: CanvasRenderingContext2D, plot: Plot, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** A round handle that can be dragged, filled in white while it is held. */
export function grip(ctx: CanvasRenderingContext2D, x: number, y: number, colour: string, held = false): void {
  ctx.fillStyle = held ? INK.text : colour;
  ctx.strokeStyle = INK.background;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}

/** A measured value and its standard error, once there is one. */
export function withError(mean: number, error: number, format: (v: number) => string): string {
  if (!Number.isFinite(mean)) return '—';
  return Number.isFinite(error) ? `${format(mean)} ± ${format(error)}` : format(mean);
}

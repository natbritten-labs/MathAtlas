'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { BOUND_STEPS, PARITY_BARRIER, bestBound, type Assumption, type BoundKind } from '@/lib/twin-primes/status';
import { INK, label, superscript, useCanvas } from '../shared/canvas';

/**
 * Every bound on H₁ on a log scale from 2 to 10⁸: proved, preprint, claimed, conditional and the
 * target. Choose what to assume and see the best bound it gives, and where the parity barrier sits.
 */

const COLOUR: Record<BoundKind, string> = {
  proved: INK.proved,
  preprint: INK.prediction,
  claimed: INK.claim,
  conditional: INK.twin,
  target: '#f87171',
};

const CLAIM_STEPS = BOUND_STEPS.filter((s) => s.kind === 'preprint' || s.kind === 'claimed')
  .map((s) => `${s.k} for ${s.bound}`)
  .join(', ');

const LOG_MIN = Math.log10(1.5);
const LOG_MAX = 8;

export function BoundLadder() {
  const [assume, setAssume] = useState<Assumption>('none');
  const best = bestBound(assume);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const axisY = height - 34;
      const x = (v: number) => left + ((Math.log10(v) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (right - left);
      // Parity barrier: sieve methods alone cannot go left of 6.
      ctx.fillStyle = 'rgba(248, 113, 113, 0.10)';
      ctx.fillRect(left, 10, x(PARITY_BARRIER) - left, axisY - 10);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, axisY);
      ctx.lineTo(right, axisY);
      ctx.stroke();
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      for (const t of [2, 10, 100, 1000, 1e4, 1e5, 1e6, 1e7, 1e8]) {
        ctx.fillRect(x(t) - 0.5, axisY, 1, 5);
        ctx.fillText(t >= 1e4 ? `10${superscript(Math.round(Math.log10(t)))}` : String(t), x(t), axisY + 17);
      }
      const rows = BOUND_STEPS.length;
      const rowH = (axisY - 20) / rows;
      BOUND_STEPS.forEach((s, i) => {
        const y = 18 + i * rowH + rowH / 2;
        const px = x(s.bound);
        const active = s === best;
        ctx.strokeStyle = active ? COLOUR[s.kind] : 'rgba(148,163,184,0.25)';
        ctx.setLineDash(s.kind === 'claimed' || s.kind === 'conditional' ? [4, 3] : []);
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, axisY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = COLOUR[s.kind];
        ctx.beginPath();
        ctx.arc(px, y, active ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        const text = `${grouped(s.bound)} · ${s.who}`;
        const onLeft = px > width * 0.62;
        label(ctx, text, px + (onLeft ? -10 : 10), y, active ? INK.text : INK.dim, onLeft ? 'right' : 'left', '11px ui-sans-serif, system-ui');
      });
      label(ctx, 'parity barrier', left + 2, 12, '#f87171', 'left', '10px ui-sans-serif, system-ui');
    },
    [best]
  );

  const width = best.k ? narrowestWidth(best.k) : undefined;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[360px] w-full" role="img" aria-label="Bounds on the smallest gap that occurs infinitely often, on a log scale" />
      <DemoControls>
        <OptionGroup
          aria-label="Assume"
          options={[
            { value: 'none', label: 'only what is proved', tone: 'teal' },
            { value: 'claims', label: 'the 2026 claims', tone: 'rose' },
            { value: 'eh', label: 'Elliott–Halberstam', tone: 'purple' },
            { value: 'geh', label: 'generalised EH', tone: 'purple' },
          ]}
          value={assume}
          onValueChange={setAssume}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={grouped(best.bound)} label="best bound on H₁" />
          <DemoStat value={best.k ? grouped(best.k) : '—'} label="tuple size k behind it" />
          <DemoStat value={width !== undefined ? grouped(width) : best.k ? 'k too large to tabulate' : '—'} label="narrowest admissible k-tuple, H(k)" />
        </div>
        <DemoCallout tone={assume === 'claims' ? 'rose' : assume === 'none' ? 'teal' : 'purple'}>
          {assume === 'none' &&
            `Proved and refereed: some gap of at most 246 occurs infinitely often. Every bound here is H(k) for the smallest k the method handles: Maynard–Tao sieves show that any admissible k-tuple contains two primes infinitely often, and H(50) = 246.`}
          {assume === 'claims' &&
            `If the 2026 claims hold up, the bound is ${best.bound}, from ${best.who}. Each comes from proving the sieve works for a smaller k: ${CLAIM_STEPS}. None has been independently verified.`}
          {assume === 'eh' &&
            'Assuming Elliott–Halberstam, Maynard showed that k = 5 suffices, and H(5) = 12: some gap of at most 12 repeats forever.'}
          {assume === 'geh' &&
            'Assuming the generalised Elliott–Halberstam conjecture, Polymath8b got k = 3, and H(3) = 6. That is the parity barrier: sieve methods alone cannot reach 4 or 2, even with every conjecture about distribution in progressions.'}
        </DemoCallout>
        <DemoNote>
          Zhang’s k = 3,500,000 gave 70 million, a bound he did not optimise; the narrowest admissible tuple of that size is much narrower. H(k) is tabulated here for k ≤ 342.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

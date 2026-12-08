'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { nearestFraction, sweep } from '@/lib/diophantine/approx';
import { numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, label, useCanvas } from '../shared/canvas';

/**
 * One denominator at a time. The fractions k/q cut the line into steps of 1/q, so the nearest one is
 * within 1/(2q). The lower strip zooms in by a factor of q, measuring in units of 1/q²: the rose
 * band is Dirichlet’s target |α − p/q| < 1/q².
 */

const OPTIONS: readonly NumberId[] = ['pi', 'sqrt2', 'phi', 'e', 'cbrt2'];
const Q_MAX = 400;
const ZOOM = 4; // the lower strip shows ±4 units of 1/q²

export function OneDenominator() {
  const [id, setId] = useState<NumberId>('pi');
  const [q, setQ] = useState(7);
  const alpha = useMemo(() => numberValue(id, 60), [id]);
  const near = nearestFraction(alpha, q);
  const inside = near.scaled < 1;
  const passed = useMemo(() => sweep(alpha, q).filter((p) => p.scaled < 1).map((p) => p.q), [alpha, q]);
  const a = useMemo(() => Number(alpha.lo) / Number(alpha.scale), [alpha]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const w = right - left;
      const mid = left + w / 2;
      // Upper strip: α ± 1.6/q in units of 1/q.
      const yTop = 46;
      const span = 1.6;
      const xTop = (u: number) => mid + (u / span) * (w / 2);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, yTop);
      ctx.lineTo(right, yTop);
      ctx.stroke();
      const aq = a * q;
      for (let k = Math.ceil(aq - span); k <= Math.floor(aq + span); k++) {
        const x = xTop(k - aq);
        const isNear = BigInt(k) === near.p;
        ctx.strokeStyle = isNear ? (inside ? INK.convergent : INK.text) : INK.muted;
        ctx.lineWidth = isNear ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x, yTop - 10);
        ctx.lineTo(x, yTop + 10);
        ctx.stroke();
        label(ctx, `${k}/${q}`, x, yTop + 22, isNear ? (inside ? INK.convergent : INK.text) : INK.dim, 'center');
      }
      ctx.strokeStyle = INK.target;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mid, yTop - 20);
      ctx.lineTo(mid, yTop + 10);
      ctx.stroke();
      label(ctx, NUMBERS[id].label, mid, yTop - 28, INK.target, 'center');
      label(ctx, 'steps of 1/q', left, 12, INK.dim);

      // Lower strip: zoomed by q, units of 1/q².
      const yBot = height - 46;
      const xBot = (u: number) => mid + (u / ZOOM) * (w / 2);
      ctx.fillStyle = INK.boundSoft;
      ctx.fillRect(xBot(-1), yBot - 16, xBot(1) - xBot(-1), 32);
      ctx.strokeStyle = INK.bound;
      ctx.lineWidth = 1.5;
      for (const u of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(xBot(u), yBot - 16);
        ctx.lineTo(xBot(u), yBot + 16);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, yBot);
      ctx.lineTo(right, yBot);
      ctx.stroke();
      const marks = w < 500 ? [-ZOOM, -1, 0, 1, ZOOM] : Array.from({ length: 2 * ZOOM + 1 }, (_, i) => i - ZOOM);
      for (const u of marks) label(ctx, u === 0 ? '0' : `${u > 0 ? '+' : '−'}${Math.abs(u)}/q²`, xBot(u), yBot + 28, INK.dim, 'center');
      ctx.strokeStyle = INK.target;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mid, yBot - 20);
      ctx.lineTo(mid, yBot + 6);
      ctx.stroke();
      // p/q − α in units of 1/q²
      const u = -near.signed * q * q;
      const colour = inside ? INK.convergent : INK.text;
      if (Math.abs(u) <= ZOOM) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(xBot(u), yBot, 5, 0, 2 * Math.PI);
        ctx.fill();
        label(ctx, `${short(near.p)}/${q}`, xBot(u), yBot - 26, colour, 'center');
      } else {
        const sx = u > 0 ? right - 4 : left + 4;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(sx, yBot);
        ctx.lineTo(sx + (u > 0 ? -10 : 10), yBot - 6);
        ctx.lineTo(sx + (u > 0 ? -10 : 10), yBot + 6);
        ctx.fill();
        label(ctx, `${short(near.p)}/${q} is ${Math.abs(u).toFixed(1)}/q² away`, u > 0 ? right - 16 : left + 16, yBot - 26, colour, u > 0 ? 'right' : 'left');
      }
      label(ctx, 'zoomed ×q: units of 1/q²', left, yBot - 46, INK.dim);
    },
    [a, q, near, inside, id]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[230px] w-full rounded" role="img" aria-label={`The fractions with denominator ${q} near ${NUMBERS[id].name}`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${short(near.p)}/${q}`} label="nearest fraction" tone={inside ? 'teal' : undefined} />
          <DemoStat value={near.scaled.toFixed(4)} label="q²·|α − p/q|" tone={inside ? 'teal' : 'rose'} />
          <DemoStat value={Math.abs(near.signed).toExponential(2)} label="|α − p/q|" />
          <DemoStat value={passed.length} label={`q ≤ ${q} inside the band`} />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="denominator q" min={1} max={Q_MAX} step={1} value={q} onValueChange={setQ} />
        <Legend>
          <Key colour={INK.target}>{NUMBERS[id].label}</Key>
          <Key colour={INK.convergent}>nearest p/q, inside the band</Key>
          <Key colour={INK.bound}>|α − p/q| &lt; 1/q²</Key>
        </Legend>
        <OneCallout id={id} q={q} inside={inside} scaled={near.scaled} passed={passed} />
        <DemoNote>
          The upper strip shows the fractions k/q around {NUMBERS[id].label}, one step of 1/q apart. The lower strip magnifies the same picture q times, so
          its band of half-width 1/q² looks the same size at every q, while the nearest fraction is usually far outside it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function OneCallout({ id, q, inside, scaled, passed }: { id: NumberId; q: number; inside: boolean; scaled: number; passed: number[] }) {
  const list = passed.slice(-6).join(', ');
  if (inside) {
    return (
      <DemoCallout tone="teal">
        q = {q} works: the nearest fraction is only {scaled.toFixed(3)}/q² from {NUMBERS[id].label}. The denominators up to {q} that land in the band are{' '}
        {passed.length > 6 ? '…, ' : ''}
        {list}. They are rare, and they keep coming, as Dirichlet promised.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      q = {q} misses: the nearest fraction is {scaled.toFixed(1)} units of 1/q² away. Any q puts a fraction within 1/(2q), which is q/2 units here, and
      a typical q lands about q/4 units out. Try {passed.length > 1 ? `q = ${passed[passed.length - 1]}, the last hit so far` : 'other denominators'}.
    </DemoCallout>
  );
}

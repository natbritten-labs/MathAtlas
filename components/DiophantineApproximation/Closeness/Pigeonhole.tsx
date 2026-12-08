'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { MAX_PIGEON_Q, pigeonhole } from '@/lib/diophantine/approx';
import { numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, disc, label, useCanvas } from '../shared/canvas';

/**
 * Dirichlet’s pigeonhole argument, run live. The Q + 1 fractional parts {0·α}, {1·α}, …, {Q·α}
 * fall into Q boxes of width 1/Q, so two land in the same box; their difference q = j − i has
 * ‖qα‖ < 1/Q, which gives |α − p/q| < 1/(qQ) ≤ 1/q².
 */

const OPTIONS: readonly NumberId[] = ['pi', 'sqrt2', 'phi', 'e', 'log2'];

export function Pigeonhole() {
  const [id, setId] = useState<NumberId>('sqrt2');
  const [Q, setQ] = useState(10);
  const alpha = useMemo(() => numberValue(id, 60), [id]);
  const r = useMemo(() => pigeonhole(alpha, Q), [alpha, Q]);
  const [i, j] = r.pair;
  const scaled = r.q * r.dist;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const w = right - left;
      const x = (f: number) => left + f * w;
      const yBox = 40;
      const hBox = height - 110;
      const boxW = w / Q;
      // boxes
      for (let b = 0; b < Q; b++) {
        const shared = b === r.boxes[i];
        ctx.fillStyle = shared ? INK.convergentSoft : b % 2 ? 'rgba(148,163,184,0.06)' : 'rgba(148,163,184,0.12)';
        ctx.fillRect(x(b / Q), yBox, boxW, hBox);
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(left, yBox, w, hBox);
      // points: k·α mod 1, stacked by k so they don't overlap
      const n = r.parts.length;
      r.parts.forEach((f, k) => {
        const y = yBox + 8 + ((hBox - 16) * k) / Math.max(1, n - 1);
        const hit = k === i || k === j;
        disc(ctx, x(f), y, hit ? 5 : Q > 80 ? 1.6 : 3, hit ? INK.convergent : INK.target);
        if (hit) label(ctx, `${k}·${NUMBERS[id].label}`, x(f) + (f > 0.7 ? -9 : 9), y, INK.convergent, f > 0.7 ? 'right' : 'left');
      });
      label(ctx, '0', left, yBox + hBox + 14, INK.dim, 'center');
      label(ctx, '1', right, yBox + hBox + 14, INK.dim, 'center');
      label(ctx, `${Q} boxes of width 1/${Q}, ${Q + 1} points`, left, 18, INK.dim);
      // the distance
      const fi = r.parts[i];
      const fj = r.parts[j];
      const yd = yBox + hBox + 36;
      ctx.strokeStyle = INK.convergent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x(Math.min(fi, fj)), yd);
      ctx.lineTo(x(Math.max(fi, fj)), yd);
      ctx.stroke();
      const cx = x((fi + fj) / 2);
      label(ctx, `‖${r.q}·${NUMBERS[id].label}‖ < 1/${Q}`, Math.max(left + 50, Math.min(right - 50, cx)), yd + 16, INK.convergent, 'center');
    },
    [r, Q, id, i, j]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`${Q + 1} fractional parts of multiples of ${NUMBERS[id].name} in ${Q} boxes`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${i} and ${j}`} label="multiples sharing a box" />
          <DemoStat value={`q = ${r.q}`} label="their difference" tone="teal" />
          <DemoStat value={`${short(r.p)}/${r.q}`} label="the fraction it gives" />
          <DemoStat value={scaled.toFixed(3)} label="q²·|α − p/q|, below 1" tone="teal" />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="number of boxes Q" min={1} max={MAX_PIGEON_Q} step={1} value={Q} onValueChange={setQ} />
        <Legend>
          <Key colour={INK.target}>fractional part of k·α, k = 0 … Q (row k)</Key>
          <Key colour={INK.convergent}>the first two in one box</Key>
        </Legend>
        <PigeonCallout id={id} Q={Q} i={i} j={j} q={r.q} p={r.p} dist={r.dist} />
        <DemoNote>
          The fractional parts are computed from 60 certain digits of α. The proof is Dirichlet’s, from 1842; the pigeonhole principle is still often
          called Dirichlet’s box principle.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function PigeonCallout({ id, Q, i, j, q, p, dist }: { id: NumberId; Q: number; i: number; j: number; q: number; p: bigint; dist: number }) {
  return (
    <DemoCallout tone="teal">
      {j}·{NUMBERS[id].label} and {i}·{NUMBERS[id].label} have fractional parts in the same box, so {q}·{NUMBERS[id].label} is within {dist.toFixed(5)} of the
      whole number {short(p)}, less than 1/{Q} = {(1 / Q).toFixed(5)}. Dividing by {q}: |{NUMBERS[id].label} − {short(p)}/{q}| &lt; 1/({q}·{Q}) ≤ 1/{q}².
      {Q >= 20 ? ' The argument never says which pair; it only says one must exist, for every Q, and that forces infinitely many good fractions.' : ' Raise Q: each new Q forces a fraction at least that good.'}
    </DemoCallout>
  );
}

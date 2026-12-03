'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, drawScreenText, pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { closedLabel, layoutHeight } from '@/lib/schemes/spec-zx';
import { fibreOver, MONOGENIC_RINGS, splitTypeFast, sumOfTwoSquares, type Fibre, type SplitType } from '@/lib/schemes/splitting';

/**
 * Spec Z[x]/(f) → Spec Z, fibre by fibre. Over each prime p the fibre is
 * Spec F_p[x]/(f mod p): split into deg f points, inert as one bigger point,
 * or ramified into a fat point where two sheets touch. The tally below counts
 * split types among primes up to a bound and compares with the densities
 * Chebotarev's theorem predicts.
 */

const HEIGHT = 340;
const SHOWN = sieveOfEratosthenes(60);
const TYPE_COLOR: Record<SplitType, string> = {
  split: '#34d399',
  inert: '#fbbf24',
  ramified: '#fb7185',
  partial: '#38bdf8',
};
const TYPE_TEXT: Record<SplitType, string> = {
  split: 'split',
  inert: 'inert',
  ramified: 'ramified',
  partial: 'partly split',
};

/** Chebotarev densities: quadratic rings split half the time; Z[∛2] has Galois group S₃. */
function expected(ringId: string): Partial<Record<SplitType, number>> {
  if (ringId === 'cubic') return { split: 1 / 6, partial: 1 / 2, inert: 1 / 3 };
  return { split: 1 / 2, inert: 1 / 2 };
}

const sub = (n: number) => String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[Number(c)]).join('');

export function PrimeSplitting() {
  const [ringId, setRingId] = useState('zi');
  const [picked, setPicked] = useState(5);
  const [bound, setBound] = useState(1000);
  const hitRef = useRef<{ p: number; x: number }[]>([]);

  const ring = MONOGENIC_RINGS.find((r) => r.id === ringId)!;
  const fibres = useMemo(() => SHOWN.map((p) => fibreOver(ring.f, p)), [ring]);
  const fibre = fibres.find((f) => f.p === picked) ?? fibreOver(ring.f, picked);

  const tally = useMemo(() => {
    const counts: Record<SplitType, number> = { split: 0, inert: 0, ramified: 0, partial: 0 };
    let total = 0;
    for (const p of sieveOfEratosthenes(bound)) {
      const t = splitTypeFast(ring.f, p);
      counts[t]++;
      if (t !== 'ramified') total++;
    }
    return { counts, total };
  }, [ring, bound]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const left = 30;
      const right = width - 70;
      const baseY = height - 46;
      const top = 30;
      const bottom = baseY - 46;
      const mid = (top + bottom) / 2;
      const half = (bottom - top) / 2;
      const step = (right - left) / (SHOWN.length - 1);
      const xs = SHOWN.map((_, i) => left + i * step);
      hitRef.current = SHOWN.map((p, i) => ({ p, x: xs[i] }));

      // Spec Z
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left - 14, baseY);
      ctx.lineTo(width - 20, baseY);
      ctx.stroke();
      const genX = width - 36;
      const g = ctx.createRadialGradient(genX, baseY, 0, genX, baseY, 14);
      g.addColorStop(0, 'rgba(251, 113, 133, 0.9)');
      g.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(genX, baseY, 14, 0, Math.PI * 2);
      ctx.fill();
      drawScreenText(ctx, '(0)', genX, baseY + 12, { align: 'center', color: '#fda4af', font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, `Spec ${ring.label.replace('Z', 'ℤ')}`, left - 14, top - 22, { color: INK.text, font: '600 13px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'Spec ℤ', left - 14, baseY + 26, { color: INK.muted, font: '12px ui-sans-serif, system-ui, sans-serif' });

      // positions of fibre points: average of roots / p, so conjugate roots sit symmetrically
      const pos = (f: Fibre, i: number) =>
        f.points.map(({ g: poly }) => {
          const h = layoutHeight(poly, f.p);
          // over 2 the residues are 0 and 1 = −1; centre the lone point rather than pin it to an edge
          const y = 2 * Math.abs(h) === f.p ? 0 : h / f.p;
          return { x: xs[i], y: mid - y * 2 * half };
        });

      // sheets: deg f strands through the points, sorted by height
      const deg = ring.f.length - 1;
      const strands: { x: number; y: number }[][] = Array.from({ length: deg }, () => []);
      fibres.forEach((f, i) => {
        const ps = pos(f, i);
        const slots: { x: number; y: number }[] = [];
        f.points.forEach((pt, k) => {
          for (let m = 0; m < pt.residueDegree * pt.multiplicity; m++) slots.push(ps[k]);
        });
        slots.sort((a, b) => a.y - b.y);
        slots.forEach((s, k) => strands[k].push(s));
      });
      const genericY = mid;
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.55)';
      ctx.lineWidth = 2;
      for (const st of strands) {
        ctx.beginPath();
        st.forEach((pt, k) => {
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else {
            const prev = st[k - 1];
            const cx = (prev.x + pt.x) / 2;
            ctx.bezierCurveTo(cx, prev.y, cx, pt.y, pt.x, pt.y);
          }
        });
        const last = st[st.length - 1];
        ctx.bezierCurveTo((last.x + genX) / 2, last.y, (last.x + genX) / 2, genericY, genX, genericY);
        ctx.stroke();
      }
      // the generic fibre: one point, Spec of the number field
      ctx.beginPath();
      ctx.arc(genX, genericY, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#a78bfa';
      ctx.fill();
      drawScreenText(ctx, 'generic fibre', genX, genericY + 12, { align: 'center', color: '#c4b5fd', font: '10px ui-sans-serif, system-ui, sans-serif' });

      fibres.forEach((f, i) => {
        const x = xs[i];
        const sel = f.p === picked;
        if (sel) {
          ctx.fillStyle = 'rgba(253, 230, 138, 0.08)';
          ctx.fillRect(x - step / 2, top - 6, step, baseY - top + 30);
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, baseY);
        ctx.stroke();
        ctx.setLineDash([]);
        const color = TYPE_COLOR[f.type];
        pos(f, i).forEach(({ y }, k) => {
          const pt = f.points[k];
          const r = 3.5 + 2.5 * (pt.residueDegree - 1);
          if (pt.multiplicity > 1) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(x, y, r + 5, r + 1.5, Math.PI / 2, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        });
        ctx.beginPath();
        ctx.arc(x, baseY, sel ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = sel ? '#fde68a' : INK.text;
        ctx.fill();
        if (step > 22 || i % 2 === 0) drawScreenText(ctx, String(f.p), x, baseY + 9, { align: 'center', color: sel ? '#fde68a' : INK.muted, font: '11px ui-sans-serif, system-ui, sans-serif' });
      });
    },
    [fibres, picked, ring]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x] = pointerPos(e);
    let best = hitRef.current[0];
    for (const h of hitRef.current) if (Math.abs(h.x - x) < Math.abs(best.x - x)) best = h;
    if (best) setPicked(best.p);
  };

  const exp = expected(ringId);
  const pct = (k: number) => (tally.total ? `${((100 * k) / tally.total).toFixed(1)}%` : '—');
  const two = ringId === 'zi' && fibre.type === 'split' ? sumOfTwoSquares(fibre.p) : null;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full cursor-pointer touch-none" style={{ height: HEIGHT }} onPointerDown={onPointerDown} role="img" aria-label={`Fibres of Spec ${ring.label} over the primes up to 59`} />
      <DemoControls>
        <OptionGroup aria-label="Ring" value={ringId} onValueChange={setRingId} options={MONOGENIC_RINGS.map((r) => ({ value: r.id, label: r.label.replace('Z', 'ℤ') }))} />
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {(Object.keys(TYPE_COLOR) as SplitType[])
            .filter((t) => t !== 'partial' || ringId === 'cubic')
            .map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: TYPE_COLOR[t] }} />
                {TYPE_TEXT[t]}
              </span>
            ))}
        </div>
        <DemoCallout>
          <p>
            <strong>
              Over p = {fibre.p}: {TYPE_TEXT[fibre.type]}.
            </strong>{' '}
            The fibre is Spec of {fibre.ring}
            {fibre.points.length > 1 ? `, ${fibre.points.length} points` : ', one point'}
            {fibre.points.some((x) => x.residueDegree > 1)
              ? ` with residue field${fibre.points.length > 1 ? 's' : ''} ${fibre.points.map((x) => `𝔽${sub(fibre.p)}${x.residueDegree > 1 ? '²³'[x.residueDegree - 2] : ''}`).join(', ')}`
              : ''}
            . {fibre.type === 'ramified' && 'The repeated factor makes the fibre non-reduced: a fat point, where two sheets of the cover touch. '}
            {two && `So p splits in ℤ[i] as (${two[1]} + ${two[0] === 1 ? '' : two[0]}i)(${two[1]} − ${two[0] === 1 ? '' : two[0]}i), and ${fibre.p} = ${two[1]}² + ${two[0]}². `}
            {fibre.type === 'split' && `The two points are ${fibre.points.map((x) => closedLabel(x.g, fibre.p)).join(' and ')}. `}
            {ring.rule}
          </p>
        </DemoCallout>
        <LabeledSlider label="Count primes up to" value={bound} min={100} max={10000} step={100} onValueChange={setBound} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(tally.counts.split)} label={`split (Chebotarev: ${((exp.split ?? 0) * 100).toFixed(1)}%)`} tone="emerald" />
          {ringId === 'cubic' && <DemoStat value={pct(tally.counts.partial)} label="partly split (Chebotarev: 50%)" tone="blue" />}
          <DemoStat value={pct(tally.counts.inert)} label={`inert (Chebotarev: ${((exp.inert ?? 0) * 100).toFixed(1)}%)`} tone="amber" />
          <DemoStat value={tally.counts.ramified} label="ramified primes" tone="rose" />
        </div>
        <DemoNote>
          Click a prime to read its fibre. Points sit at the average of their roots divided by p, so conjugate roots appear
          symmetrically; bigger dots have bigger residue fields. Percentages exclude the finitely many ramified primes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

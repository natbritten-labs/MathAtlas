'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { convergents } from '@/lib/diophantine/cf';
import { log10Error } from '@/lib/diophantine/real';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, label, superscript, useCanvas } from '../shared/canvas';

/**
 * Ford circles (Lester Ford, 1938): on each reduced p/q stands a circle of radius 1/(2q²) tangent to the
 * line. Two circles touch exactly when the fractions are Farey neighbours and never overlap. A vertical
 * line at α passes through the circle of p/q exactly when |α − p/q| < 1/(2q²), and by Legendre’s
 * criterion those are all convergents of α.
 */

const OPTIONS: readonly NumberId[] = ['phi', 'sqrt2', 'pi', 'e', 'cbrt2'];
const ZOOM_MAX = 5;
/** Hard cap on the circles drawn per frame. */
const MAX_CIRCLES = 4000;

interface Circle {
  p: number;
  q: number;
  hit: boolean;
}

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

export function FordCircles() {
  const [id, setId] = useState<NumberId>('phi');
  const [z, setZ] = useState(1);
  const alpha = useMemo(() => numberValue(id, 80), [id]);
  const a = useMemo(() => Number(alpha.lo) / Number(alpha.scale), [alpha]);
  const frac = a - Math.floor(a);
  const conv = useMemo(() => {
    const set = new Set<string>();
    for (const c of convergents(numberCF(id, 80))) set.add(`${c.p}/${c.q}`);
    return set;
  }, [id]);
  const zoom = 10 ** z;
  const half = 0.5 / zoom;
  // Window in absolute coordinates, centred on α.
  const x0 = a - half;
  const x1 = a + half;

  const circles = useMemo(() => {
    // Draw circles down to about a pixel at a nominal 800 px width.
    const scale = 800 / (x1 - x0);
    const qMax = Math.max(1, Math.min(20_000, Math.floor(Math.sqrt(scale))));
    const out: Circle[] = [];
    for (let q = 1; q <= qMax && out.length < MAX_CIRCLES; q++) {
      const r = 1 / (2 * q * q);
      for (let p = Math.ceil((x0 - r) * q); p <= Math.floor((x1 + r) * q); p++) {
        if (gcd(p, q) !== 1) continue;
        // Exact test from 80 certain digits: is |α − p/q| < 1/(2q²)?
        const hit = Math.abs(a - p / q) < 2 * r && log10Error(alpha, BigInt(p), BigInt(q)) < Math.log10(r);
        out.push({ p, q, hit });
        if (out.length >= MAX_CIRCLES) break;
      }
    }
    return out;
  }, [alpha, a, x0, x1]);

  const hits = circles.filter((c) => c.hit).sort((u, v) => u.q - v.q);
  const allConvergents = hits.every((h) => conv.has(`${h.p}/${h.q}`));

  const ref = useCanvas(
    (ctx, width, height) => {
      const base = height - 28;
      const scale = width / (x1 - x0);
      const X = (v: number) => (v - x0) * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, base + 1);
      ctx.clip();
      for (const c of circles) {
        const r = scale / (2 * c.q * c.q);
        if (r < 0.4) continue;
        const cx = X(c.p / c.q);
        ctx.beginPath();
        ctx.arc(cx, base - r, r, 0, 2 * Math.PI);
        if (c.hit) {
          ctx.fillStyle = INK.convergentSoft;
          ctx.fill();
          ctx.strokeStyle = INK.convergent;
          ctx.lineWidth = 1.6;
        } else {
          ctx.strokeStyle = INK.muted;
          ctx.lineWidth = 0.8;
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, base);
      ctx.lineTo(width, base);
      ctx.stroke();
      ctx.strokeStyle = INK.target;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(a), 0);
      ctx.lineTo(X(a), base);
      ctx.stroke();
      label(ctx, NUMBERS[id].label, X(a) + 6, 12, INK.target);
      // label the visible hit circles that are large enough
      let lastX = -Infinity;
      for (const h of hits) {
        const r = scale / (2 * h.q * h.q);
        if (r < 9) continue;
        const cx = X(h.p / h.q);
        if (Math.abs(cx - lastX) < 50 && lastX !== -Infinity) continue;
        if (base - 2 * r < 20) continue;
        label(ctx, `${h.p}/${h.q}`, cx, base - 2 * r - 9, INK.convergent, 'center');
        lastX = cx;
      }
      label(ctx, x0.toFixed(Math.min(12, z + 3)), 4, base + 14, INK.dim, 'left');
      label(ctx, x1.toFixed(Math.min(12, z + 3)), width - 4, base + 14, INK.dim, 'right');
    },
    [circles, hits, x0, x1, a, id, z]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`Ford circles near ${NUMBERS[id].name}, magnified ${Math.round(zoom)} times`} />
        <div className="flex flex-wrap gap-1 font-mono text-xs" aria-label="circles the line passes through">
          {hits.slice(-12).map((h) => (
            <span key={`${h.p}/${h.q}`} className="rounded bg-teal-500/15 px-1.5 py-0.5 text-teal-700 dark:text-teal-200">
              {short(h.p)}/{short(h.q)}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={circles.length.toLocaleString('en-US')} label="circles in view" />
          <DemoStat value={hits.length} label="pierced by the line" tone="teal" />
          <DemoStat value={allConvergents ? 'all of them' : 'not all'} label="pierced circles that are convergents" tone={allConvergents ? 'emerald' : undefined} alarming={!allConvergents} />
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="magnification" min={0} max={ZOOM_MAX} step={0.05} value={z} displayValue={`×${zoom < 100 ? zoom.toFixed(1) : `10${superscript(Math.floor(z))}`}`} onValueChange={setZ} />
        <Legend>
          <Key colour={INK.target}>the line x = {NUMBERS[id].label}</Key>
          <Key colour={INK.convergent}>circles it passes through</Key>
          <Key colour={INK.muted}>other Ford circles</Key>
        </Legend>
        <FordCallout id={id} hits={hits} zoom={zoom} frac={frac} />
        <DemoNote>
          Each circle sits on p/q with radius 1/(2q²); circles too small to see at this magnification are skipped, and at most{' '}
          {MAX_CIRCLES.toLocaleString('en-US')} are drawn. Whether the line passes through a circle is decided from {NUMBERS[id].label} to 80 certain digits, and
          each pierced circle is checked against the convergents of the continued fraction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function FordCallout({ id, hits, zoom, frac }: { id: NumberId; hits: Circle[]; zoom: number; frac: number }) {
  const name = NUMBERS[id].label;
  const last = hits[hits.length - 1];
  if (zoom < 3) {
    return (
      <DemoCallout tone="teal">
        Every circle touches its Farey neighbours and none overlap. The line at {name} (fractional part {frac.toFixed(4)}) passes through {hits.length} circles in
        view. Magnify: however far you go, it keeps finding smaller circles, one for each of infinitely many convergents.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      At ×{zoom < 1000 ? zoom.toFixed(0) : zoom.toExponential(0)} the line has passed through {hits.length} circles, the latest at{' '}
      {last ? `${short(last.p)}/${short(last.q)}` : '—'}, and every one is a convergent of {name}: a line meets the circle of p/q exactly when |{name} − p/q| &lt;
      1/(2q²), and Legendre showed those fractions are convergents.{' '}
      {id === 'phi' ? 'For φ they are the ratios of consecutive Fibonacci numbers, from 2/1 on.' : ''}
    </DemoCallout>
  );
}

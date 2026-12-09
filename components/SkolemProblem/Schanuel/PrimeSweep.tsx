'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { CertificateSearch, leafCounts, strassmannSummary } from '@/lib/skolem/certificate';
import { EXAMPLES } from '@/lib/skolem/data';
import { PADIC_PRIMES } from '@/lib/skolem/padic';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { formatRecurrence } from '../shared/format';

/**
 * One sequence, every small prime. For each p: the period T, the total of Strassmann’s bounds over
 * the classes mod T against the zeros found (the excess is room for p-adic zeros that are not
 * integers), and whether splitting and moduli then complete a certificate.
 */

const SEQUENCES = ['berstel', 'tribonacci', 'fibonacci', 'order-five-wall', 'bavencoffe-4'];
const OPTS = { maxDepth: 4, moduliUpTo: 60, maxD: 20000, maxLeaves: 600 };

export function PrimeSweep() {
  const [id, setId] = useState('berstel');
  const [, setTick] = useState(0);
  const ex = EXAMPLES.find((e) => e.id === id) ?? EXAMPLES[0];
  const rec = useMemo(() => makeRecurrence(ex.coeffs, ex.init), [ex]);
  const searches = useMemo(() => PADIC_PRIMES.map((p) => new CertificateSearch(rec, p, OPTS)), [rec]);
  const running = searches.some((s) => s.state === 'running');

  useChunkedLoop(
    (budget) => {
      const s = searches.find((x) => x.state === 'running');
      if (!s) return false;
      s.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      return searches.some((x) => x.state === 'running');
    },
    running,
    { budgetMs: 10 }
  );

  const rows = searches.map((s) => ({ s, sum: s.state === 'done' ? strassmannSummary(s) : null }));
  const maxBar = Math.max(4, ...rows.map((r) => r.sum?.total ?? r.sum?.found ?? 0));
  const certified = rows.filter((r) => r.s.certified).map((r) => r.s.p);
  const done = rows.filter((r) => r.s.state !== 'running').length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 30;
      const bottom = height - 40;
      const top = 18;
      const slot = (width - left - 8) / rows.length;
      const bw = Math.min(34, slot * 0.6);
      // Narrow canvases (phones) get short labels so neighbouring slots do not run together.
      const compact = slot < 60;
      const step = maxBar > 20 ? 10 : maxBar > 8 ? 4 : 2;
      const yTop = Math.ceil(maxBar / step) * step;
      const y = (v: number) => bottom - ((bottom - top) * v) / yTop;
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let v = 0; v <= yTop; v += step) {
        ctx.beginPath();
        ctx.moveTo(left, y(v));
        ctx.lineTo(width - 8, y(v));
        ctx.stroke();
        label(ctx, String(v), left - 6, y(v), INK.dim, 'right');
      }
      rows.forEach(({ s, sum }, i) => {
        const cx = left + slot * (i + 0.5);
        label(ctx, compact ? String(s.p) : `p = ${s.p}`, cx, bottom + 12, INK.text, 'center');
        if (s.state === 'unusable') {
          label(ctx, compact ? 'p|a' : 'p | a_k', cx, bottom - 10, INK.dim, 'center');
          return;
        }
        if (s.state === 'too-long') {
          label(ctx, compact ? 'T?' : 'T too long', cx, bottom - 10, INK.dim, 'center');
          return;
        }
        if (!sum) {
          label(ctx, '…', cx, bottom - 10, INK.dim, 'center');
          return;
        }
        // Found zeros (emerald) and the excess of the bound (violet), stacked.
        ctx.fillStyle = INK.proved;
        ctx.fillRect(cx - bw / 2, y(sum.found), bw, bottom - y(sum.found));
        if (sum.total !== null && sum.total > sum.found) {
          ctx.fillStyle = INK.open;
          ctx.fillRect(cx - bw / 2, y(sum.total), bw, y(sum.found) - y(sum.total));
        }
        if (sum.total === null) label(ctx, '?', cx, y(sum.found) - 10, INK.open, 'center');
        label(ctx, s.certified ? (compact ? '✓' : 'certified') : 'open', cx, bottom + 28, s.certified ? INK.proved : INK.open, 'center', '11px ui-sans-serif, system-ui, sans-serif');
      });
      if (compact) label(ctx, 'p', left - 6, bottom + 12, INK.dim, 'right');
      label(ctx, compact ? 'zeros allowed by Strassmann' : 'zeros allowed by Strassmann, over the classes mod T', left, 8, INK.dim);
    },
    [rows.map((r) => `${r.s.state}${r.sum?.total}`).join('|'), maxBar]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="font-mono text-xs text-muted-foreground">{formatRecurrence(ex.coeffs)}</div>
        <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label="For each prime, the zeros found and the excess of Strassmann’s bound" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-medium">p</th>
                <th className="py-1 pr-2 font-medium">T</th>
                <th className="py-1 pr-2 font-medium">bound</th>
                <th className="py-1 pr-2 font-medium">found</th>
                <th className="py-1 pr-2 font-medium">leaves</th>
                <th className="py-1 font-medium">certificate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, sum }) => {
                const c = leafCounts(s.leaves);
                return (
                  <tr key={s.p} className="border-t border-border/50">
                    <td className="py-1 pr-2 font-mono">{s.p}</td>
                    <td className="py-1 pr-2">{s.T === null ? '–' : s.T.toLocaleString('en-US')}</td>
                    <td className="py-1 pr-2">{sum ? (sum.total ?? '?') : '–'}</td>
                    <td className="py-1 pr-2">{sum ? sum.found : '–'}</td>
                    <td className="py-1 pr-2">{s.state === 'done' ? `${s.leaves.length} (${c.excluded} ruled out)` : '–'}</td>
                    <td className="py-1" style={{ color: s.certified ? INK.proved : undefined }}>
                      {s.state === 'unusable' ? 'p divides a_k' : s.state === 'too-long' ? 'period too long' : s.state === 'running' ? 'building…' : s.certified ? 'certified' : `${c.open} open`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Sequence" options={SEQUENCES.map((s) => ({ value: s, label: EXAMPLES.find((e) => e.id === s)?.label ?? s }))} value={id} onValueChange={setId} />
        <Legend>
          <Key colour={INK.proved}>zeros found (n ≥ −200)</Key>
          <Key colour={INK.open}>bound minus zeros: room for stray p-adic zeros</Key>
        </Legend>
        <SweepCallout running={running} done={done} total={rows.length} certified={certified} perfect={rows.filter((r) => r.sum && r.sum.excess === 0).map((r) => r.s.p)} />
        <DemoNote>
          “Bound” is the sum of Strassmann’s bounds over the classes mod T that do not vanish identically; “?” means some class needed more precision than p²⁵.
          The certificate then allows {OPTS.maxDepth} splits by p and moduli 2 to {OPTS.moduliUpTo}, with D up to {OPTS.maxD.toLocaleString('en-US')}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SweepCallout({ running, done, total, certified, perfect }: { running: boolean; done: number; total: number; certified: number[]; perfect: number[] }) {
  if (running) return <DemoCallout>Working through the primes: {done} of {total} done.</DemoCallout>;
  if (!certified.length) {
    return (
      <DemoCallout tone="violet">
        No prime completes a certificate within these limits. Every prime leaves classes where Strassmann’s bound has room for a p-adic zero that is not an
        integer, and no modulus up to {OPTS.moduliUpTo} rules them out. The full algorithm would keep splitting and trying larger moduli.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      Certified with p = {certified.join(', ')}.{' '}
      {perfect.length
        ? `For p = ${perfect.join(', ')} the bounds already match the zeros, so Strassmann alone proves the list complete. `
        : 'No prime gives bounds that match the zeros exactly. '}
      Where the bound is larger, the extra p-adic zeros are not integers, and the certificate has to corner each one in a small class and rule that class out
      with a modulus. A prime where that never succeeds leaves the class open.
    </DemoCallout>
  );
}

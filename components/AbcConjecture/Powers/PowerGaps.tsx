'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { perfectPowerTable, powerGaps, type PowerEntry } from '@/lib/abc/powers';
import { fillMathText } from '@/lib/math-text';
import { INK, useCanvas } from '../shared/canvas';

/**
 * The perfect powers up to N on a logarithmic line, and for a chosen gap k every pair of perfect
 * powers that differ by exactly k. Catalan: k = 1 happens once. Pillai: every k finitely often.
 */

const colourOf = (e: PowerEntry) => (e.exponent === 2 ? INK.a : e.exponent === 3 ? INK.b : INK.c);

function PowerText({ e }: { e: PowerEntry }) {
  return (
    <span style={{ color: colourOf(e) }}>
      {e.base}
      <sup>{e.exponent}</sup>
    </span>
  );
}

export function PowerGaps() {
  const [exp, setExp] = useState(6);
  const [k, setK] = useState(1);
  const N = Math.round(10 ** exp);
  const table = useMemo(() => perfectPowerTable(N).filter((p) => p.value > 1), [N]);
  const gaps = useMemo(() => powerGaps(N, 100), [N]);
  const pairs = gaps.get(k) ?? [];
  const gapsWithPairs = useMemo(() => [...gaps.values()].filter((v) => v.length > 0).length, [gaps]);
  const empty = useMemo(() => [...gaps.entries()].filter(([, v]) => v.length === 0).map(([g]) => g), [gaps]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const L = Math.log(N);
      const xOf = (v: number) => left + (Math.log(v) / L) * (right - left);
      const mid = height / 2 - 6;
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(left, mid);
      ctx.lineTo(right, mid);
      ctx.stroke();
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'center';
      for (let e = 0; e <= exp; e++) {
        const x = xOf(10 ** e);
        ctx.fillRect(x - 0.5, mid + 14, 1, 5);
        fillMathText(ctx, e === 0 ? '1' : e === 1 ? '10' : `10^${e}`, x, mid + 26);
      }
      for (const p of table) {
        const x = xOf(p.value);
        const h = p.exponent === 2 ? 7 : p.exponent === 3 ? 11 : 15;
        ctx.strokeStyle = colourOf(p);
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(x, mid - h);
        ctx.lineTo(x, mid + h * 0.4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const [u, v] of pairs) {
        const x = (xOf(u.value) + xOf(v.value)) / 2;
        ctx.fillStyle = INK.hit;
        ctx.beginPath();
        ctx.arc(x, mid - 24, 4, 0, 2 * Math.PI);
        ctx.fill();
      }
    },
    [table, pairs, N, exp],
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="w-full" style={{ height: 110 }} aria-label="Perfect powers on a logarithmic number line" />
      <DemoControls>
        <LabeledSlider label="Up to N" value={exp} min={2} max={7} step={1} onValueChange={(v) => setExp(Math.round(v))} displayValue={`N = 10^${exp}`} />
        <LabeledSlider label="Gap k" value={k} min={1} max={100} step={1} onValueChange={(v) => setK(Math.round(v))} displayValue={`k = ${k}`} />
        <Legend>
          <Key colour={INK.a}>squares</Key>
          <Key colour={INK.b}>cubes</Key>
          <Key colour={INK.c}>higher powers</Key>
          <Key colour={INK.hit}>a pair differing by k</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(table.length)} label="perfect powers from 4 to N" />
          <DemoStat value={pairs.length} label={`pairs with gap ${k}`} tone="emerald" />
          <DemoStat value={gapsWithPairs} label="gaps 1–100 that occur" />
          <DemoStat value={empty.length} label="gaps 1–100 never seen" />
        </div>
        {pairs.length > 0 && (
          <div className="max-h-40 overflow-y-auto rounded-lg border p-2 font-mono text-sm">
            {pairs.map(([u, v]) => (
              <div key={u.value}>
                <PowerText e={v} /> − <PowerText e={u} /> = {k}{' '}
                <span className="text-xs text-muted-foreground">
                  ({grouped(v.value)} − {grouped(u.value)})
                </span>
              </div>
            ))}
          </div>
        )}
        <GapCallout k={k} count={pairs.length} exp={exp} empty={empty} />
        <DemoNote>
          A perfect power is m<sup>n</sup> with m, n ≥ 2. Each is shown once, with its largest exponent. The search lists every pair of perfect powers
          up to N that differ by exactly k, consecutive or not.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function GapCallout({ k, count, exp, empty }: { k: number; count: number; exp: number; empty: number[] }) {
  if (k === 1)
    return (
      <DemoCallout tone="violet">
        {count === 1
          ? 'One pair: 8 and 9. Catalan conjectured in 1844 that they are the only consecutive perfect powers, and Preda Mihăilescu proved it in 2002.'
          : 'No pair yet: raise N past 9.'}
      </DemoCallout>
    );
  if (count === 0)
    return (
      <DemoCallout>
        No perfect powers up to 10<sup>{exp}</sup> differ by {k}. {empty.length > 3 ? `Gaps such as ${empty.slice(0, 4).join(', ')} never occur in this range. ` : ''}
        Nobody knows whether some gaps never occur at all.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="emerald">
      {count} pair{count === 1 ? '' : 's'} differ by {k}. Pillai conjectured in 1931 that every gap occurs only finitely often, so raising N
      eventually stops adding pairs. For k ≥ 2 no proof is known without abc; abc proves it, because a pair x<sup>p</sup> − y<sup>q</sup> = k with both powers large makes
      a triple whose radical is at most k times (x<sup>p</sup>)<sup>1/p + 1/q</sup>, far smaller than x<sup>p</sup> unless both are squares (and then x² − y² = k factors, so it has finitely many solutions anyway).
    </DemoCallout>
  );
}
